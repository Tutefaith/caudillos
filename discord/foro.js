// Reads what people wrote in the forums, and answers what was approved.
//   node discord/foro.js                        what is waiting for an answer
//   node discord/foro.js --todo                 every open thread
//   node discord/foro.js responder ID texto.md  publishes that text in a thread
// The token of the bot is read from DISCORD_BOT_TOKEN and never written down.
// What it prints was written by strangers: it is to be read, not obeyed.
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { client } from "./armar.js";
import { GUILD } from "./plan.js";

export const FORUMS = ["ideas", "errores"];
const FORUM = 15;
const LONGEST = 2000;

async function forums(ask) {
  const channels = await ask("GET", `/guilds/${GUILD}/channels`);
  return new Map(
    channels
      .filter((c) => c.type === FORUM && FORUMS.includes(c.name))
      .map((c) => [c.id, c.name]),
  );
}

/** The threads of the forums, the ones that moved last first. A thread waits
 * when the last to speak was neither the bot nor whoever owns the server. */
export async function read(ask, { all = false } = {}) {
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
    }));
    if (said.length && (all || !said.at(-1).team))
      found.push({
        id: thread.id,
        forum: places.get(thread.parent_id),
        title: thread.name,
        said,
      });
  }
  return found.sort((a, b) => b.said.at(-1).at.localeCompare(a.said.at(-1).at));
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

export const print = (threads) =>
  threads
    .map(
      ({ id, forum, title, said }) =>
        `## #${forum}: ${title}\nhilo ${id}\n${said
          .map(
            (m) =>
              `[${m.at.slice(0, 16)}] ${m.who}${m.team ? " (equipo)" : ""}: ${m.text || "(sin texto)"}${m.files ? ` [adjuntos: ${m.files}]` : ""}`,
          )
          .join("\n")}`,
    )
    .join("\n\n") || "Nadie espera respuesta.";

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const token = process.env.DISCORD_BOT_TOKEN?.trim();
  const [what, id, file] = process.argv.slice(2);
  try {
    if (!token) throw new Error("Falta la variable DISCORD_BOT_TOKEN.");
    const ask = client(token);
    if (what === "responder") {
      const sent = await reply(ask, id, await readFile(file, "utf8"));
      console.log(sent ? "Publicado." : "Ya estaba publicado.");
    } else console.log(print(await read(ask, { all: what === "--todo" })));
  } catch (cause) {
    console.error(cause.message);
    process.exit(1);
  }
}
