// Builds the Discord server from plan.js.
//   node discord/armar.js             shows what is missing, changes nothing
//   node discord/armar.js --aplicar   does it
// The token of the bot is read from DISCORD_BOT_TOKEN and never written down.
// It may be run again: it only adds or corrects, and never deletes anything.
import { pathToFileURL } from "node:url";
import * as PLAN from "./plan.js";

const API = "https://discord.com/api/v10";
const KINDS = { texto: 0, voz: 2, avisos: 5, foro: 15 };
const CATEGORY = 4;
const VIEW = 1n << 10n;
const SEND = 1n << 11n;
const PIN = 1n << 51n;
const THREADS = (1n << 35n) | (1n << 36n) | (1n << 38n);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/** Asks Discord, and waits when it says so. */
export function client(token, get = fetch) {
  return async function ask(method, path, body) {
    for (let tries = 0; ; tries++) {
      const res = await get(API + path, {
        method,
        headers: {
          Authorization: `Bot ${token}`,
          "User-Agent": "DiscordBot (https://discord.com, 1.0)",
          ...(body && { "Content-Type": "application/json" }),
        },
        body: body && JSON.stringify(body),
      });
      const text = await res.text();
      const data = text ? JSON.parse(text) : null;
      if (res.status === 429 && tries < 6) {
        await wait(1000 * data.retry_after + 100);
        continue;
      }
      if (!res.ok) {
        const why = JSON.stringify(data?.errors ?? data?.message ?? "");
        const failure = new Error(`${method} ${path}: ${res.status} ${why}`);
        failure.status = res.status;
        throw failure;
      }
      return data;
    }
  };
}

export async function build(ask, { apply = false, say = console.log } = {}) {
  const guild = `/guilds/${PLAN.GUILD}`;
  const notes = [];
  let changes = 0;
  const change = async (what, method, path, body) => {
    changes++;
    say(`${apply ? "✔" : "·"} ${what}`);
    return apply ? ask(method, path, body) : null;
  };

  const me = await ask("GET", "/users/@me");
  let [channels, roles, filters] = await Promise.all([
    ask("GET", `${guild}/channels`),
    ask("GET", `${guild}/roles`),
    ask("GET", `${guild}/auto-moderation/rules`),
  ]);

  // Roles ---------------------------------------------------------------------
  for (const [name, color] of [PLAN.FOUNDER, ...PLAN.FACTIONS]) {
    if (roles.some((r) => r.name === name)) continue;
    const role = await change(`Rol ${name}`, "POST", `${guild}/roles`, {
      name,
      color,
      permissions: "0",
      hoist: name === PLAN.FOUNDER[0],
      mentionable: false,
    });
    if (role) roles = [...roles, role];
  }

  // Channels ------------------------------------------------------------------
  const ids = new Map();
  const find = (name, type) =>
    channels.find((c) =>
      PLAN.KNOWN[name] && type !== KINDS.voz
        ? c.id === PLAN.KNOWN[name]
        : c.name === name &&
          // A text channel can already be one of news.
          (c.type === type || (type === 5 && c.type === 0)),
    );
  // A bot may only take away what it has, and it has all that everybody has.
  const common = BigInt(
    roles.find((r) => r.id === PLAN.GUILD)?.permissions ?? 0,
  );
  /** Everybody reads, only the team writes. */
  const closed = () => [
    {
      id: PLAN.GUILD,
      type: 0,
      allow: "0",
      deny: String(SEND | (THREADS & common)),
    },
    { id: me.id, type: 1, allow: String(VIEW | SEND | PIN), deny: "0" },
  ];
  /** Only one side sees it, besides whoever runs the server. */
  const reserved = (name) => {
    const side = roles.find((r) => r.name === name);
    return [
      { id: PLAN.GUILD, type: 0, allow: "0", deny: String(VIEW) },
      { id: me.id, type: 1, allow: String(VIEW | SEND | PIN), deny: "0" },
      ...(side
        ? [{ id: side.id, type: 0, allow: String(VIEW), deny: "0" }]
        : []),
    ];
  };
  const isReserved = (c, name) =>
    reserved(name).every(({ id, allow, deny }) => {
      const rule = c.permission_overwrites?.find((o) => o.id === id);
      const has = (bits, all) => (BigInt(bits ?? 0) & all) === all;
      return (
        has(rule?.allow, BigInt(allow) & VIEW) && has(rule?.deny, BigInt(deny))
      );
    });
  const isClosed = (c) => {
    const rule = (id) => c.permission_overwrites?.find((o) => o.id === id);
    return (
      (BigInt(rule(PLAN.GUILD)?.deny ?? 0) & SEND) === SEND &&
      (BigInt(rule(me.id)?.allow ?? 0) & SEND) === SEND
    );
  };
  for (const [position, group] of PLAN.CATEGORIES.entries()) {
    let parent = find(group.name, CATEGORY);
    if (!parent) {
      parent = await change(
        `Categoría ${group.name}`,
        "POST",
        `${guild}/channels`,
        { name: group.name, type: CATEGORY, position },
      );
    }
    for (const [at, want] of group.channels.entries()) {
      const type = KINDS[want.kind];
      const old = find(want.name, type);
      const mark = want.kind === "voz" ? "🔊 " : "#";
      if (!old && PLAN.KNOWN[want.name]) {
        notes.push(`No veo #${want.name}: agregá el bot a ese canal.`);
        continue;
      }
      if (!old) {
        const made = await change(
          `Canal ${mark}${want.name}`,
          "POST",
          `${guild}/channels`,
          {
            name: want.name,
            type,
            position: at,
            parent_id: parent?.id,
            topic: want.topic,
            ...(want.closed && { permission_overwrites: closed() }),
            ...(want.of && { permission_overwrites: reserved(want.of) }),
            ...(want.kind === "foro" && {
              available_tags: [
                ...want.tags.map((name) => ({ name, moderated: false })),
                ...want.status.map((name) => ({ name, moderated: true })),
              ],
              default_reaction_emoji: { emoji_name: want.react },
            }),
          },
        );
        if (made) ids.set(want.name, made.id);
        continue;
      }
      if (want.kind !== "voz") ids.set(want.name, old.id);
      const fix = {};
      if (!parent || old.parent_id !== parent.id) fix.parent_id = parent?.id;
      if (want.topic && old.topic !== want.topic) fix.topic = want.topic;
      if (
        (want.closed && !isClosed(old)) ||
        (want.of && !isReserved(old, want.of))
      ) {
        const mine = want.of ? reserved(want.of) : closed();
        fix.permission_overwrites = [
          ...(old.permission_overwrites ?? []).filter(
            (o) => !mine.some((m) => m.id === o.id),
          ),
          ...mine,
        ];
      }
      if (Object.keys(fix).length)
        await change(
          `Acomoda ${mark}${want.name}`,
          "PATCH",
          `/channels/${old.id}`,
          fix,
        );
    }
  }

  // Texts ---------------------------------------------------------------------
  const linked = (text) =>
    text.replace(/<#([^>]+)>/g, (_, name) =>
      ids.has(name) ? `<#${ids.get(name)}>` : `#${name}`,
    );
  for (const [name, text] of Object.entries(PLAN.TEXTS)) {
    const id = ids.get(name);
    const content = linked(text);
    const said = id
      ? (await ask("GET", `/channels/${id}/messages?limit=50`)).filter(
          (m) => m.author.id === me.id && m.type === 0,
        )
      : [];
    const mine = said.at(-1);
    if (mine?.content === content) continue;
    const quiet = { content, allowed_mentions: { parse: [] } };
    if (mine)
      await change(
        `Actualiza el texto de #${name}`,
        "PATCH",
        `/channels/${id}/messages/${mine.id}`,
        quiet,
      );
    else
      await change(
        `Texto de #${name}`,
        "POST",
        `/channels/${id}/messages`,
        quiet,
      );
  }

  // Moderation ----------------------------------------------------------------
  const alerts = ids.get("moderación");
  for (const filter of PLAN.FILTERS) {
    const old = filters.some((f) =>
      // Discord allows one of each, except for lists of words.
      filter.trigger_type === 1
        ? f.name === filter.name
        : f.trigger_type === filter.trigger_type,
    );
    if (old) continue;
    await change(
      `Filtro: ${filter.name}`,
      "POST",
      `${guild}/auto-moderation/rules`,
      {
        ...filter,
        event_type: 1,
        enabled: true,
        actions: [
          { type: 1 },
          ...(alerts ? [{ type: 2, metadata: { channel_id: alerts } }] : []),
        ],
      },
    );
  }

  // Questions for newcomers ---------------------------------------------------
  const door = await ask("GET", `${guild}/onboarding`);
  const { question } = PLAN.WELCOME;
  if (!door.prompts.some((p) => p.title === question)) {
    const role = (name) => roles.find((r) => r.name === name)?.id;
    // New ones need an id too: Discord replaces it with its own.
    await change(`Pregunta: ${question}`, "PUT", `${guild}/onboarding`, {
      enabled: true,
      mode: 0,
      default_channel_ids: [
        ...new Set([
          ...door.default_channel_ids,
          ...PLAN.DEFAULTS.map((name) => ids.get(name)).filter(Boolean),
        ]),
      ],
      prompts: [
        ...door.prompts,
        {
          id: "0",
          type: 0,
          title: question,
          single_select: true,
          required: false,
          in_onboarding: true,
          options: PLAN.FACTIONS.map(([title, , emoji_name, description]) => ({
            title,
            description,
            emoji_name,
            role_ids: [role(title)].filter(Boolean),
            channel_ids: [],
          })),
        },
      ],
    });
  }

  for (const note of notes) say(`! ${note}`);
  say(
    changes
      ? apply
        ? `Listo: ${changes} cambios.`
        : `${changes} cambios por hacer. Para hacerlos: --aplicar`
      : "Está todo como en el plan.",
  );
  return { changes, notes };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) {
    console.error("Falta la variable de entorno DISCORD_BOT_TOKEN.");
    process.exit(1);
  }
  try {
    await build(client(token), { apply: process.argv.includes("--aplicar") });
  } catch (cause) {
    console.error(cause.message);
    process.exit(1);
  }
}
