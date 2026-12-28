import { createCipheriv, createECDH, hkdfSync, randomBytes } from "node:crypto";

// What a browser needs to believe that a notice is ours, and how it is closed
// so that only that browser can read it: RFC 8291 and RFC 8292. Neither Google
// nor Apple nor Mozilla, who carry it, know what it says.

/** Where a device is told things, as its browser says it. */
export interface Device {
  auth: string;
  endpoint: string;
  p256dh: string;
}

const CURVE = "prime256v1";
/** Most that a record holds. What we say is much shorter. */
const RECORD = 4096;
const HALF_DAY = 43_200;

const derive = (
  key: Uint8Array,
  salt: Uint8Array,
  info: string | Uint8Array,
  size: number
) => Buffer.from(hkdfSync("sha256", key, salt, info, size));

/** Closes a text for a device. The salt and the key are new every time, and only
 * the tests choose them. */
export function seal(
  { auth, p256dh }: Pick<Device, "auth" | "p256dh">,
  text: string,
  { key, salt }: { key?: Uint8Array; salt?: Uint8Array } = {}
): Buffer {
  const theirs = Buffer.from(p256dh, "base64url");
  const pair = createECDH(CURVE);
  if (key) {
    pair.setPrivateKey(key);
  } else {
    pair.generateKeys();
  }
  const ours = pair.getPublicKey();
  const seed = salt ?? randomBytes(16);
  const secret = derive(
    pair.computeSecret(theirs),
    Buffer.from(auth, "base64url"),
    Buffer.concat([Buffer.from("WebPush: info\0"), theirs, ours]),
    32
  );
  const lock = createCipheriv(
    "aes-128-gcm",
    derive(secret, seed, "Content-Encoding: aes128gcm\0", 16),
    derive(secret, seed, "Content-Encoding: nonce\0", 12)
  );
  const size = Buffer.alloc(5);
  size.writeUInt32BE(RECORD);
  size[4] = ours.length;
  return Buffer.concat([
    seed,
    size,
    ours,
    // A 2 marks the last record, which is also the first.
    lock.update(Buffer.concat([Buffer.from(text), Buffer.from([2])])),
    lock.final(),
    lock.getAuthTag(),
  ]);
}

/** The key that signs comes from the secret of the accounts, so there is no
 * other one to keep. If that one changes, devices ask again by themselves. */
function identity(secret: string) {
  const pair = createECDH(CURVE);
  pair.setPrivateKey(
    derive(Buffer.from(secret), new Uint8Array(), "caudillos avisos", 32)
  );
  return pair;
}
/** What browsers ask for to accept notices from us, and from nobody else. */
export const publicKey = (secret: string) =>
  identity(secret).getPublicKey("base64url");

const passes = new Map<string, { pass: string; until: number }>();
/** Says who we are to the one who carries the notices of a browser. */
export async function passFor(
  endpoint: string,
  secret: string,
  now = Date.now()
) {
  const { origin: aud } = new URL(endpoint);
  const pair = identity(secret);
  const mine = pair.getPublicKey();
  const known = passes.get(aud + mine.toString("base64url"));
  if (known && known.until > now) {
    return known.pass;
  }
  const part = (from: number, to?: number) =>
    mine.subarray(from, to).toString("base64url");
  const key = await crypto.subtle.importKey(
    "jwk",
    {
      crv: "P-256",
      d: pair.getPrivateKey("base64url"),
      kty: "EC",
      x: part(1, 33),
      y: part(33),
    },
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"]
  );
  const text = (data: object) =>
    Buffer.from(JSON.stringify(data)).toString("base64url");
  const exp = Math.floor(now / 1000) + HALF_DAY;
  const claim = `${text({ alg: "ES256", typ: "JWT" })}.${text({ aud, exp, sub: "https://caudillos.xyz" })}`;
  const sign = await crypto.subtle.sign(
    { hash: "SHA-256", name: "ECDSA" },
    key,
    new TextEncoder().encode(claim)
  );
  const pass = `vapid t=${claim}.${Buffer.from(sign).toString("base64url")}, k=${part(0)}`;
  passes.set(aud + part(0), { pass, until: now + (HALF_DAY * 1000) / 2 });
  return pass;
}
