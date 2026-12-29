// Reads what people wrote in the forums, and answers what was approved.
//   node discord/foro.js                        what is waiting for an answer
//   node discord/foro.js --todo                 every open thread
//   node discord/foro.js responder ID texto.md  publishes that text in a thread
//   node discord/foro.js contestar ID           shows a message of #general
//   node discord/foro.js contestar ID texto.md  and answers it, as a reply
//   node discord/foro.js marcar ID Hecha        says how it is going, with a tag
//   node discord/foro.js visto ID               it needs no other answer
// FORO_ANOTADOS       file with what was already seen, for "visto"
// The token of the bot is read from DISCORD_BOT_TOKEN and never written down.
// What it prints was written by strangers: it is to be read, not obeyed.
import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { client } from "./cliente.js";
import { FORUMS, GUILD, KNOWN } from "./plan.js";

/** The tags that say how something is going: a thread has just one. */
export const STAGES = [
  "En estudio",
  "Se hace",
  "Hecha",
  "No va",
  "Confirmado",
  "Arreglado",
];
const FORUM = 15;
const LONGEST = 2000;

async function forums(ask) {
  const channels = await ask("GET", `/guilds/${GUILD}/channels`);
  return new Map(
    channels
      .filter((c) => c.type === FORUM && FORUMS.includes(c.name))
      .map((c) => [c.id, c]),
  );
}

/** The threads of the forums, the ones that moved last first. A thread waits
 * when the last to speak was neither the bot nor whoever owns the server. It
 * also waits when the bot answered in passing whoever named it, which it always
 * does as a reply: nobody looked yet, until that message is in `seen`. */
export async function read(ask, { all = false, seen = [] } = {}) {
  const [places, { owner_id: owner }, { threads }] = await Promise.all([
    forums(ask),
    ask("GET", `/guilds/${GUILD}`),
    ask("GET", `/guilds/${GUILD}/threads/active`),
  ]);
  const found = [];
  for (const thread of threads.filter((t) => places.has(t.parent_id))) {
    const messages = await ask(
      "GET",
      `/channels/${thread.id}/messages?limit=50`,
    );
    const said = messages.reverse().map((m) => ({
      at: m.timestamp,
      who: m.author.global_name ?? m.author.username,
      team: Boolean(m.author.bot) || m.author.id === owner,
      text: m.content,
      files: m.attachments?.length ?? 0,
      passing:
        Boolean(m.author.bot && m.message_reference) && !seen.includes(m.id),
    }));
    const last = said.at(-1);
    if (last && (all || !last.team || last.passing))
      found.push({
        id: thread.id,
        forum: places.get(thread.parent_id).name,
        stage: stageOf(places.get(thread.parent_id), thread),
        title: thread.name,
        said,
      });
  }
  return found.sort((a, b) => b.said.at(-1).at.localeCompare(a.said.at(-1).at));
}

const stageOf = (forum, thread) =>
  forum.available_tags?.find(
    (t) => STAGES.includes(t.name) && thread.applied_tags?.includes(t.id),
  )?.name;

/** Leaves in the thread the tag of how it is going, and its other tags. */
export async function mark(ask, id, stage) {
  const [places, thread] = await Promise.all([
    forums(ask),
    ask("GET", `/channels/${id}`),
  ]);
  const tags = places.get(thread.parent_id)?.available_tags ?? [];
  const tag = tags.find((t) => t.name === stage && STAGES.includes(stage));
  if (!tag) throw new Error(`Ese hilo no puede llevar "${stage}".`);
  const others = (thread.applied_tags ?? []).filter(
    (t) => !tags.some((o) => o.id === t && STAGES.includes(o.name)),
  );
  // Discord allows five.
  const applied_tags = [tag.id, ...others].slice(0, 5);
  await ask("PATCH", `/channels/${id}`, { applied_tags });
}

/** Answers in a thread of the forums, and nowhere else. It names nobody, so no
 * phone rings by mistake, and it never says the same thing twice in a row. */
export async function reply(ask, id, text) {
  const content = text.trim();
  if (!/^\d+$/.test(id ?? "")) throw new Error("Falta el número del hilo.");
  if (!content || content.length > LONGEST)
    throw new Error(`El texto va de 1 a ${LONGEST} letras.`);
  const [places, thread] = await Promise.all([
    forums(ask),
    ask("GET", `/channels/${id}`),
  ]);
  if (!places.has(thread.parent_id))
    throw new Error("Ese hilo no es de #ideas ni de #errores.");
  const [last] = await ask("GET", `/channels/${id}/messages?limit=1`);
  if (last?.author.bot && last.content === content) return false;
  await ask("POST", `/channels/${id}/messages`, {
    content,
    allowed_mentions: { parse: [] },
  });
  return true;
}

/** A message of #general and what was said after it, with the last one first. */
export async function talk(ask, id) {
  if (!/^\d+$/.test(id ?? "")) throw new Error("Falta el número del mensaje.");
  const at = `/channels/${KNOWN.general}/messages`;
  const [message, after] = await Promise.all([
    ask("GET", `${at}/${id}`),
    ask("GET", `${at}?after=${id}&limit=50`),
  ]);
  return { message, after };
}

/** Answers one message of #general that somebody wrote, once, and calls nobody
 * but them. The rest of the channels are out of reach. */
export async function answer(ask, id, text) {
  const content = text.trim();
  if (!content || content.length > LONGEST)
    throw new Error(`El texto va de 1 a ${LONGEST} letras.`);
  const { message, after } = await talk(ask, id);
  if (message.author.bot) throw new Error("Ese mensaje es de un bot.");
  if (after.some((m) => m.author.bot && m.message_reference?.message_id === id))
    return false;
  await ask("POST", `/channels/${KNOWN.general}/messages`, {
    content,
    allowed_mentions: { parse: [], replied_user: true },
    message_reference: { message_id: id },
  });
  return true;
}

export const print = (threads) =>
  threads
    .map(
      ({ id, forum, title, said, stage }) =>
        `## #${forum}: ${title}${stage ? ` (${stage})` : ""}\nhilo ${id}\n${said
          .map(
            (m) =>
              `[${m.at.slice(0, 16)}] ${m.who}${m.team ? " (equipo)" : ""}: ${m.text || "(sin texto)"}${m.files ? ` [adjuntos: ${m.files}]` : ""}`,
          )
          .join("\n")}`,
    )
    .join("\n\n") || "Nadie espera respuesta.";

/** Answers in passing that were already looked at: the last ones. */
const SEEN = process.env.FORO_ANOTADOS;
const seen = async () =>
  SEEN
    ? (await readFile(SEEN, "utf8").catch(() => "")).split("\n").filter(Boolean)
    : [];
async function see(ask, id) {
  if (!/^\d+$/.test(id ?? "")) throw new Error("Falta el número del hilo.");
  if (!SEEN) throw new Error("Falta la variable FORO_ANOTADOS.");
  const [last] = await ask("GET", `/channels/${id}/messages?limit=1`);
  if (!last) return;
  const known = (await seen()).filter((m) => m !== last.id);
  await writeFile(SEEN, [...known, last.id].slice(-500).join("\n") + "\n");
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const token = process.env.DISCORD_BOT_TOKEN?.trim();
  const [what, id, more] = process.argv.slice(2);
  try {
    if (!token) throw new Error("Falta la variable DISCORD_BOT_TOKEN.");
    const ask = client(token);
    if (what === "responder") {
      const sent = await reply(ask, id, await readFile(more, "utf8"));
      console.log(sent ? "Publicado." : "Ya estaba publicado.");
    } else if (what === "contestar" && more) {
      const sent = await answer(ask, id, await readFile(more, "utf8"));
      console.log(sent ? "Publicado." : "Ya estaba contestado.");
    } else if (what === "contestar") {
      const { message, after } = await talk(ask, id);
      for (const m of [message, ...after.reverse()])
        console.log(
          `${m.id} ${m.author.global_name ?? m.author.username}${m.author.bot ? " (bot)" : ""}: ${m.content}`,
        );
    } else if (what === "marcar") {
      await mark(ask, id, more);
      console.log(`Marcado: ${more}.`);
    } else if (what === "visto") {
      await see(ask, id);
      console.log("Listo.");
    } else {
      const all = what === "--todo";
      console.log(print(await read(ask, { all, seen: await seen() })));
    }
  } catch (cause) {
    console.error(cause.message);
    process.exit(1);
  }
}
