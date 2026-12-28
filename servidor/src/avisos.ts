import type { D1Database } from "@cloudflare/workers-types";
import { stumble } from "./metricas";
import { type Device, passFor, publicKey, seal } from "./sobre";

// What reaches a phone while nobody is looking at the game. Each device is asked
// first, and chooses what it wants to hear about. Nothing here is part of the
// world: it says what happened and goes on, whether somebody hears it or not.

/** What one can be told about. They are also columns of the table. */
export const KINDS = ["ataque", "obra", "galpon"] as const;
export type Kind = (typeof KINDS)[number];
type Wants = Record<Kind, boolean>;
interface Bindings {
  DOMINIOS_AUTH_SECRET: string;
  DOMINIOS_DB: D1Database;
}

export interface Notice {
  /** A moment that goes where the text says {hora}, in the time of the phone. */
  at?: number;
  body: string;
  kind: Kind;
  owner: string;
  /** Another one with the same tag takes its place. */
  tag: string;
  title: string;
}
interface Message extends Omit<Notice, "kind" | "owner"> {
  /** The world to open, if it is not the first. */
  world?: string;
}

/** Who carries the notices of each browser. The address comes from the page, and
 * the server must not call wherever it is told to. */
const CARRIERS = [
  "fcm.googleapis.com",
  "jmt17.google.com",
  ".push.services.mozilla.com",
  ".push.apple.com",
  ".notify.windows.com",
];
/** Devices of an account. The oldest one leaves its place. */
const DEVICES = 8;
/** After this, what was built is no longer news. */
const FRESH = 12 * 3600;
const LONGEST = 1000;
const GONE = new Set([404, 410]);

const carried = (endpoint: string) => {
  const url = URL.canParse(endpoint) ? new URL(endpoint) : undefined;
  return (
    url?.protocol === "https:" &&
    !url.port &&
    CARRIERS.some((c) =>
      c.startsWith(".") ? url.hostname.endsWith(c) : url.hostname === c
    )
  );
};

/** The device a page describes, or nothing if it makes no sense. */
export function readDevice(value: unknown): Device | null {
  const { auth, endpoint, p256dh } = (value ?? {}) as Partial<Device>;
  if (
    !(
      [auth, endpoint, p256dh].every(
        (v) => typeof v === "string" && v.length <= LONGEST
      ) && carried(endpoint as string)
    ) ||
    Buffer.from(auth as string, "base64url").length !== 16
  ) {
    return null;
  }
  const device = { auth, endpoint, p256dh } as Device;
  try {
    // A key that is not one is found out here and not when there is an attack.
    seal(device, "");
    return device;
  } catch {
    return null;
  }
}

/** Takes a message to a device. Says whether the device is still there. */
async function deliver(
  env: Bindings,
  device: Device,
  message: Message,
  kind?: Kind
) {
  const { DOMINIOS_AUTH_SECRET: secret, DOMINIOS_DB: db } = env;
  const attack = kind === "ataque";
  // Nobody wants to hear about an attack once it is over.
  const left = Math.ceil(((message.at ?? 0) - Date.now()) / 1000);
  const response = await fetch(device.endpoint, {
    body: new Uint8Array(seal(device, JSON.stringify(message))),
    headers: {
      Authorization: await passFor(device.endpoint, secret),
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      TTL: String(attack ? Math.max(60, left) : FRESH),
      Urgency: attack ? "high" : "normal",
    },
    method: "POST",
    redirect: "manual",
    signal: AbortSignal.timeout(10_000),
  });
  await response.body?.cancel();
  if (GONE.has(response.status)) {
    await db
      .prepare("DELETE FROM aviso WHERE endpoint=?")
      .bind(device.endpoint)
      .run();
    return false;
  }
  if (!response.ok) {
    const { hostname } = new URL(device.endpoint);
    throw new Error(`${hostname} respondió ${response.status}`);
  }
  return true;
}

/** Tells everybody what happened to them, on the devices that want to know. */
export async function notify(
  env: Bindings,
  notices: Notice[],
  world?: { id: string; name: string }
) {
  const { DOMINIOS_DB: db } = env;
  const owners = [...new Set(notices.map((n) => n.owner))];
  const { results } = await db
    .prepare(
      "SELECT * FROM aviso WHERE user_id IN (SELECT value FROM json_each(?))"
    )
    .bind(JSON.stringify(owners))
    .all<Device & Record<Kind, number> & { user_id: string }>();
  const sent = notices.flatMap(({ kind, owner, ...message }) =>
    results
      .filter((d) => d.user_id === owner && d[kind])
      .map((d) =>
        deliver(
          env,
          d,
          world
            ? {
                ...message,
                tag: `${world.id}-${message.tag}`,
                title: `${world.name}: ${message.title}`,
                world: world.id,
              }
            : message,
          kind
        )
      )
  );
  const failed = (await Promise.allSettled(sent)).find(
    (r) => r.status === "rejected"
  );
  if (failed) {
    await stumble(db, `Avisos: ${failed.reason?.message ?? failed.reason}`);
  }
}

/** Who wants to know about their stores. */
export async function keepers({ DOMINIOS_DB: db }: Bindings) {
  const { results } = await db
    .prepare("SELECT DISTINCT user_id AS id FROM aviso WHERE galpon=1")
    .all<{ id: string }>();
  return results.map((r) => r.id);
}

const readWants = (value: unknown) =>
  Object.fromEntries(
    KINDS.map((k) => [k, (value as Partial<Wants> | null)?.[k] === true])
  ) as Wants;

/** What a device of an account was told to hear about, and how to change it. */
export async function settings(
  env: Bindings,
  user: string,
  { act, device, wants }: { act?: string; device?: unknown; wants?: unknown }
) {
  const { DOMINIOS_AUTH_SECRET: secret, DOMINIOS_DB: db } = env;
  const endpoint = String((device as Partial<Device> | null)?.endpoint ?? "");
  const row = await db
    .prepare("SELECT * FROM aviso WHERE endpoint=? AND user_id=?")
    .bind(endpoint, user)
    .first<Device & Record<Kind, number>>();
  const known = row
    ? (Object.fromEntries(KINDS.map((k) => [k, row[k] === 1])) as Wants)
    : null;
  const state = (now: Wants | null) => ({ key: publicKey(secret), wants: now });
  if (act === "quitar") {
    await db
      .prepare("DELETE FROM aviso WHERE endpoint=? AND user_id=?")
      .bind(endpoint, user)
      .run();
    return state(null);
  }
  if (act === "probar" && row) {
    const there = await deliver(env, row, {
      body: "Así te van a llegar.",
      tag: "prueba",
      title: "Los avisos funcionan",
    });
    return state(there ? known : null);
  }
  if (act !== "guardar") {
    return state(known);
  }
  const good = readDevice(device);
  if (!good) {
    return null;
  }
  const chosen = readWants(wants);
  // A phone that changes hands goes with whoever uses it now.
  await db.batch([
    db
      .prepare(
        "INSERT INTO aviso (endpoint,user_id,p256dh,auth,ataque,obra,galpon,at) VALUES (?1,?2,?3,?4,?5,?6,?7,?8) ON CONFLICT(endpoint) DO UPDATE SET user_id=?2, p256dh=?3, auth=?4, ataque=?5, obra=?6, galpon=?7"
      )
      .bind(
        good.endpoint,
        user,
        good.p256dh,
        good.auth,
        ...KINDS.map((k) => Number(chosen[k])),
        Date.now()
      ),
    db
      .prepare(
        "DELETE FROM aviso WHERE user_id=?1 AND endpoint NOT IN (SELECT endpoint FROM aviso WHERE user_id=?1 ORDER BY at DESC LIMIT ?2)"
      )
      .bind(user, DEVICES),
  ]);
  return state(chosen);
}
