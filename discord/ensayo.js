// Asks the models what players ask, with the same words the bot would use, to
// read the answers before anybody else does. It says nothing in Discord.
//   node discord/ensayo.js            every model
//   node discord/ensayo.js glm        those with that in the name
// CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN   an account with Workers AI
// What it prints can be read by anybody: of a failure it only tells the numbers.
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import {
  MODELS,
  briefing,
  clean,
  guess,
  request,
  think,
} from "./bot/pensar.js";
import { SAY } from "./bot/ronda.js";

/** Neurons for the whole rehearsal. */
const TOP = 6000;
/** Some models allow 20 questions a minute. */
const PAUSE = 3200;
const ME = "0";

const local = (name) => readFile(new URL(name, import.meta.url), "utf8");

/** The models, through the public API. */
export const remote = (account, token, get = fetch) =>
  async function run(model, input) {
    const url = `https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${model}`;
    const res = await get(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "x-session-affinity": "caudi-ensayo",
      },
      body: JSON.stringify(input),
    }).catch(() => {
      throw new Error("no hubo conexión");
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.result) return data.result;
    const codes = (data?.errors ?? [])
      .map((e) => Number(e.code))
      .filter(Number.isFinite);
    const failure = new Error(
      `HTTP ${res.status}, código ${codes.join(", ") || "ninguno"}`,
    );
    failure.denied = res.status === 401 || res.status === 403;
    // Nothing free is left today.
    failure.over = codes.includes(4006);
    throw failure;
  };

/** Asks each question to each model, and stops before going over `top`. */
export async function rehearse({
  run,
  guide,
  questions,
  models = Object.keys(MODELS),
  top = TOP,
  pause = PAUSE,
  now = Date.now(),
  say = console.log,
}) {
  let spent = 0;
  let worked = false;
  for (const model of models) {
    let sum = 0;
    let given = 0;
    let bad = 0;
    say(`\n# ${model}`);
    for (const { dice, lugar = "#general", antes = [] } of questions) {
      const said = [...antes, `<@${ME}> ${dice}`];
      const messages = said.map((content, n) => ({
        id: String(n),
        author: { id: "1" },
        content,
      }));
      const input = request(
        model,
        guide,
        briefing({ place: lugar, messages, me: ME, now }),
      );
      const most = guess(model, input);
      if (spent + most > top) {
        say(`\nSe corta acá: con otra pregunta podría pasar de ${top}.`);
        say(`Total: ${spent.toFixed(1)} neuronas.`);
        return { spent, whole: false };
      }
      const from = performance.now();
      let cost = most;
      let result;
      try {
        const { neurons, read } = await think(run, model, input);
        cost = neurons ?? most;
        const { answers, knows, text } = read();
        const last = knows
          ? ""
          : ` ${lugar === "#general" ? SAY.noted : SAY.stays}`;
        result = answers ? clean(text) + last : "(no contesta)";
        given++;
        worked = true;
      } catch (cause) {
        if (cause.denied && !worked)
          throw new Error(
            `El token no tiene permiso para usar Workers AI en esta cuenta (${cause.message}).`,
          );
        // The token is good for the others: it is this one that asks for more.
        if (cause.denied) {
          say(
            `\nEste modelo no está disponible en esta cuenta (${cause.message}).`,
          );
          break;
        }
        if (cause.over)
          throw new Error(
            `La cuenta ya usó las neuronas gratis de hoy (${cause.message}).`,
          );
        result = `(falló: ${cause.message})`;
        bad++;
      }
      spent += cost;
      sum += cost;
      const seconds = ((performance.now() - from) / 1000).toFixed(1);
      // The marks at the start keep any line from being an order for GitHub.
      say(`\nP: ${dice}`);
      say(`R: ${result.replaceAll(/\s*[\r\n]+\s*/g, " / ")}`);
      say(`   ${cost.toFixed(1)} neuronas, ${seconds} s`);
      await new Promise((done) => setTimeout(done, pause));
    }
    say(
      `\n${model}: ${given} respuestas, ${bad} fallas, ${sum.toFixed(1)} neuronas.`,
    );
  }
  say(`\nTotal: ${spent.toFixed(1)} neuronas.`);
  return { spent, whole: true };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const account = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const token = process.env.CLOUDFLARE_API_TOKEN?.trim();
  const only = process.argv[2] ?? "";
  try {
    if (!account || !token)
      throw new Error("Faltan CLOUDFLARE_ACCOUNT_ID o CLOUDFLARE_API_TOKEN.");
    const models = Object.keys(MODELS).filter((name) => name.includes(only));
    if (!models.length) throw new Error("No conozco ese modelo.");
    const [guide, questions] = await Promise.all([
      local("./bot/guia.md"),
      local("./bot/preguntas.json").then(JSON.parse),
    ]);
    await rehearse({ run: remote(account, token), guide, questions, models });
  } catch (cause) {
    console.error(cause.message);
    process.exit(1);
  }
}
