// Music, the noises of the place and its voices. Nothing downloads before the
// first tap, and every group can be silenced on its own.
import index from "../art/sonido.json" with { type: "json" };
import clickSrc from "../art/sound/select.wav";
import buildSrc from "../art/sound/build.wav";
import battleSrc from "../art/sound/battle.wav";
import gunSrc from "../art/sound/canon.mp3";
import { Calm } from "./calma.js";
import { Downpour, patter, thunder } from "./goteo.js";

const FOLDER = "caudillos/",
  KEY = "caudillos-sonido",
  LEVEL = { musica: 0.2, ambiente: 0.62, voces: 0.6 };
// What plays where. Pieces alternate, with a while of silence between them.
const SCORE = {
  campo: ["milonga", "estilo"],
  pueblo: ["zamba", "milonga", "estilo"],
  batalla: ["malambo"],
};
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

export const wanted = {
  musica: true,
  ambiente: true,
  voces: true,
  volumen: 100,
  // Heard even with the switch of an iPhone on silent.
  llave: false,
};
/** Only iPhones and iPads silence a page with a switch, and let it say so. */
export const switched =
  Boolean(navigator.audioSession) && navigator.maxTouchPoints > 1;
try {
  Object.assign(wanted, JSON.parse(localStorage.getItem(KEY)));
} catch {}
wanted.volumen = clamp(+wanted.volumen || 0, 0, 100);
// The ear hears halfway well below half.
const master = () => (wanted.volumen / 100) ** 2;

let ctx,
  bus = {},
  out, // everything, at the volume of the menu
  under, // the music, which makes way
  mood = null,
  player, // one <audio> for all the music: iPhones unlock each one by touch
  volume,
  tune = null, // name of the piece on the player
  url = "",
  tuneTimer,
  lastTune = "",
  live = 0,
  spoke = 0,
  beat = [0, 0]; // the clock of the sound at the last tap, and when that was
const bank = {}; // decoded files, on demand

/** Either leaves alone what the person is already listening to, and is silent
 * when the phone is, or sounds in any case. */
function session() {
  if (navigator.audioSession)
    navigator.audioSession.type =
      switched && wanted.llave ? "playback" : "ambient";
}
/** Browsers allow sound only after a tap or a key. */
function wake() {
  if (!ctx) {
    if (location.protocol === "file:" || !window.AudioContext) return;
    try {
      ctx = new AudioContext({ sampleRate: 32000, latencyHint: "balanced" });
    } catch {
      return;
    }
    out = ctx.createGain();
    out.gain.value = master();
    out.connect(ctx.destination);
    for (const k of Object.keys(LEVEL)) {
      bus[k] = ctx.createGain();
      bus[k].gain.value = wanted[k] ? LEVEL[k] : 0;
    }
    // Takes the edge off strokes and calls, as distance does.
    const soft = ctx.createBiquadFilter();
    soft.type = "highshelf";
    soft.frequency.value = 3200;
    soft.gain.value = -6;
    bus.ambiente.connect(soft).connect(out);
    bus.voces.connect(out);
    under = ctx.createGain();
    bus.musica.connect(under).connect(out);
    session();
    player = new Audio(clickSrc);
    volume = ctx.createGain();
    volume.gain.value = 0;
    ctx.createMediaElementSource(player).connect(volume).connect(bus.musica);
    player.play().catch(() => {});
    begin();
  }
  if (document.hidden) return;
  // After a call or a locked screen an iPhone says "interrupted", or says it is
  // running with its clock stopped.
  const t = performance.now(),
    stuck =
      ctx.state === "running" &&
      beat[1] &&
      t - beat[1] > 1500 &&
      ctx.currentTime === beat[0];
  beat = [ctx.currentTime, t];
  if (stuck)
    ctx
      .suspend()
      .then(() => ctx.resume())
      .catch(() => {});
  else if (ctx.state !== "running") ctx.resume().catch(() => {});
  else if (tune && wanted.musica && player.paused && !player.ended)
    player.play().catch(() => {});
}
for (const e of ["pointerup", "touchend", "click", "keydown"])
  addEventListener(e, wake, { capture: true, passive: true });
document.addEventListener("visibilitychange", () => {
  if (!ctx) return;
  if (document.hidden) {
    player.pause();
    ctx.suspend().catch(() => {});
  } else {
    ctx.resume().catch(() => {});
    if (tune && wanted.musica) player.play().catch(() => {});
  }
});

function keep() {
  try {
    localStorage.setItem(KEY, JSON.stringify(wanted));
  } catch {}
}
/** From 0 to 100, for all of it. */
export function setVolume(v) {
  wanted.volumen = clamp(v, 0, 100);
  keep();
  if (ctx) out.gain.setTargetAtTime(master(), ctx.currentTime, 0.05);
}
export function toggle(k) {
  wanted[k] = !wanted[k];
  keep();
  if (k === "llave") return session();
  if (!ctx) return;
  bus[k].gain.setTargetAtTime(wanted[k] ? LEVEL[k] : 0, ctx.currentTime, 0.12);
  if (k === "musica") wanted[k] ? begin() : hush(0.4);
}
/** The music steps back while something is being heard. */
function yieldFor(seconds, to) {
  const t = ctx.currentTime,
    { gain } = under;
  gain.cancelScheduledValues(t);
  gain.setTargetAtTime(to, t, 0.12);
  gain.setTargetAtTime(1, t + seconds, 0.9);
}

// Short sounds ----------------------------------------------------------------
function load(file) {
  bank[file] ??= fetch(FOLDER + file + ".mp3")
    .then((r) => {
      if (!r.ok) throw Error(r.status);
      return r.arrayBuffer();
    })
    .then((data) => ctx.decodeAudioData(data))
    .then((buffer) => {
      bank[file].buffer = buffer;
    })
    .catch(() => {
      // Tries again in a while. A silent village is still a village.
      setTimeout(() => delete bank[file], 60_000);
    });
  return bank[file].buffer;
}
/** Returns how many seconds it lasts, or nothing if it is not heard. */
function sound(group, name, gain, pan = 0, pitch = 1, delay = 0) {
  const file = group === "voces" ? "voces" : "ruidos",
    clip = index[file][name];
  if (!clip || !ctx || ctx.state !== "running" || !wanted[group]) return;
  const buffer = load(file);
  if (!buffer || live > 7 || gain < 0.015) return;
  const source = ctx.createBufferSource(),
    volume = ctx.createGain(),
    side = ctx.createStereoPanner();
  source.buffer = buffer;
  source.playbackRate.value = pitch;
  volume.gain.value = gain;
  side.pan.value = clamp(pan, -0.8, 0.8);
  source.connect(volume).connect(side).connect(bus[group]);
  source.start(ctx.currentTime + delay, clip[0], clip[1]);
  live++;
  source.onended = () => {
    live--;
    side.disconnect();
  };
  if (group === "voces") yieldFor(clip[1], 0.6);
  return clip[1] / pitch;
}
const EFFECTS = [clickSrc, buildSrc, battleSrc, gunSrc],
  LOUD = [0.17, 0.26, 0.15, 0.34];
const effects = EFFECTS.map((src) => new Audio(src)),
  clips = [];
let quietUntil = 0,
  fired = 0;
/**
 * Buttons, works, clashes and guns. `near` tells a clash that just happens somewhere,
 * from 0 to 1, from one the player asked for.
 */
export function play(i = 0, near) {
  if (!wanted.ambiente) return;
  const t = performance.now(),
    clash = i === 2,
    gun = i === 3;
  // Several guns at once are heard as one.
  if (gun) {
    if (t < fired) return;
    fired = t + 260;
  }
  if (clash) {
    if (t < quietUntil) return;
    // Volleys come and go: some close together, then a breath.
    quietUntil =
      t +
      (Math.random() < 0.3 ? 450 : 1100 + Math.random() * 1900) +
      (near === undefined ? 900 : 0);
  }
  const gain =
      LOUD[i] *
      (clash || gun
        ? (0.35 + 0.65 * (near ?? 1)) * (0.7 + Math.random() * 0.4)
        : 1),
    pitch =
      clash || gun ? 0.78 + Math.random() * 0.4 : 0.97 + Math.random() * 0.06;
  if (ctx?.state === "running") {
    if (clash || gun) yieldFor(1.4, 0.55);
    clips[i] ??= fetch(EFFECTS[i])
      .then((r) => r.arrayBuffer())
      .then((data) => ctx.decodeAudioData(data))
      .then((buffer) => (clips[i].buffer = buffer))
      .catch(() => {});
    if (clips[i].buffer) {
      const source = ctx.createBufferSource(),
        volume = ctx.createGain(),
        tone = ctx.createBiquadFilter();
      source.buffer = clips[i].buffer;
      source.playbackRate.value = pitch;
      volume.gain.value = gain;
      // Far away only the thud arrives.
      tone.frequency.value =
        clash || gun ? 1100 + 5200 * (near ?? 1) ** 2 : 9000;
      source.connect(tone).connect(volume).connect(out);
      source.start();
      source.onended = () => volume.disconnect();
      return;
    }
  }
  const a = effects[i];
  a.volume = gain * master();
  a.preservesPitch = false;
  a.playbackRate = pitch;
  a.currentTime = 0;
  a.play().catch(() => {});
}
/** Somebody says something, unless another is still talking. */
export function say(what, gain = 0.62, pan = 0, wait = 4000) {
  const t = performance.now();
  if (t - spoke < wait) return;
  const takes = Object.keys(index.voces).filter(
    (k) => k.replace(/\d$/, "") === what || k === what,
  );
  if (takes.length && sound("voces", pick(takes), gain, pan)) {
    spoke = t;
    calm.hold(8);
  }
}

/**
 * A long voice, such as a chapter read aloud. It goes with the voices of the
 * menu, at their volume, and all the rest steps back while it talks. `play`
 * says whether it is heard: before the first tap the browser lets nothing sound.
 */
export async function reader(url, signal) {
  const answer = await fetch(url, { signal });
  if (!answer.ok) throw Error(answer.status);
  const data = await answer.arrayBuffer();
  let buffer,
    source,
    volume,
    from,
    since,
    turn = 0;
  const voice = {
    get time() {
      return source ? from + Math.max(0, ctx.currentTime - since) : -1;
    },
    async play(at, until) {
      voice.stop();
      const mine = turn;
      if (!ctx) return false;
      // Right after the first tap it is still waking up.
      if (ctx.state !== "running")
        await Promise.race([
          ctx.resume(),
          new Promise((r) => setTimeout(r, 400)),
        ]);
      if (ctx.state !== "running") return false;
      buffer ??= await ctx.decodeAudioData(data.slice(0));
      if (signal?.aborted || mine !== turn) return false;
      source = ctx.createBufferSource();
      volume = ctx.createGain();
      source.buffer = buffer;
      volume.gain.value = 1.45;
      source.connect(volume).connect(bus.voces);
      from = at;
      since = ctx.currentTime;
      source.start(since, at, until - at);
      yieldFor(until - at, 0.22);
      spoke = performance.now() + (until - at) * 1000;
      calm.hold(until - at + 6);
      return true;
    },
    stop() {
      turn++;
      if (!source) return;
      source.stop();
      volume.disconnect();
      source = null;
      spoke = 0;
      yieldFor(0, 1);
    },
  };
  return voice;
}

// Music -------------------------------------------------------------------------
/** "campo", "pueblo", "batalla", or nothing. */
export function setMood(to) {
  if (to === mood) return;
  // From village to city the piece that is playing may finish.
  const sudden = to === "batalla" || mood === "batalla" || !to || !mood;
  mood = to;
  if (ctx && to === "batalla") load("ruidos");
  if (ctx && to && wanted.voces) load("voces");
  if (!ctx || !sudden) return;
  hush(1.4);
  begin();
}
function hush(s) {
  clearTimeout(tuneTimer);
  if (!tune) return;
  tune = null;
  volume.gain.setTargetAtTime(0, ctx.currentTime, s / 4);
  setTimeout(() => tune || player.pause(), s * 1000);
}
function begin() {
  clearTimeout(tuneTimer);
  if (!ctx || !mood || !wanted.musica || tune) return;
  tuneTimer = setTimeout(next, mood === "batalla" ? 1500 : 6000);
}
async function next() {
  if (!mood || !wanted.musica || tune) return;
  const list = SCORE[mood],
    name = pick(list.length > 1 ? list.filter((n) => n !== lastTune) : list),
    wait = (s) => {
      tune = null;
      clearTimeout(tuneTimer);
      tuneTimer = setTimeout(next, s * 1000);
    };
  tune = lastTune = name;
  try {
    // Whole, because Safari only streams from servers that send pieces.
    const r = await fetch(FOLDER + name + ".mp3");
    if (!r.ok) throw Error(r.status);
    const piece = await r.blob();
    if (tune !== name) return;
    URL.revokeObjectURL(url);
    player.src = url = URL.createObjectURL(piece);
  } catch {
    if (tune === name) wait(120);
    return;
  }
  player.loop = false;
  // Silence is part of the piece.
  player.onended = () =>
    tune === name &&
    wait(
      mood === "batalla" ? 20 + Math.random() * 25 : 70 + Math.random() * 80,
    );
  volume.gain.cancelScheduledValues(ctx.currentTime);
  volume.gain.setTargetAtTime(1, ctx.currentTime, 0.05);
  if (!document.hidden) player.play().catch(() => {});
}

// The rain --------------------------------------------------------------------
const downpour = new Downpour(),
  made = {}; // drops and thunder, once somebody hears them
// The rain is only seen until somebody listens to it and says that it stays.
const HEARD = false;
let dripping; // what plays the drops, while they are heard
function clip(name, make) {
  if (made[name]) return made[name];
  // Nothing in it goes over 2 kHz, so half the samples are enough.
  const data = make(16000);
  made[name] = ctx.createBuffer(1, data.length, 16000);
  made[name].copyToChannel(data, 0);
  return made[name];
}
/** The drops and some thunder, with the switch of the noises. Call it a few
 * times a second, also when it does not rain or nobody is there to hear it. */
export function rainfall(rain, dt) {
  if (!HEARD || !ctx || ctx.state !== "running") return;
  const { gain, thunders } = downpour.turn(dt, wanted.ambiente ? rain : 0);
  if (gain > 0 && !dripping) {
    const source = ctx.createBufferSource(),
      volume = ctx.createGain();
    source.buffer = clip("drops", patter);
    source.loop = true;
    volume.gain.value = 0;
    source.connect(volume).connect(bus.ambiente);
    source.start();
    dripping = { source, volume };
  }
  if (dripping) {
    const { source, volume } = dripping;
    volume.gain.setTargetAtTime(gain * 0.3, ctx.currentTime, 1.4);
    if (gain) dripping.dry = 0;
    else if ((dripping.dry = (dripping.dry ?? 0) + dt) > 5) {
      source.stop();
      volume.disconnect();
      dripping = null;
    }
  }
  if (!thunders) return;
  const source = ctx.createBufferSource(),
    volume = ctx.createGain(),
    side = ctx.createStereoPanner();
  source.buffer = clip("thunder", thunder);
  source.playbackRate.value = 0.85 + Math.random() * 0.3;
  volume.gain.value = 0.16 + Math.random() * 0.12;
  side.pan.value = Math.random() - 0.5;
  source.connect(volume).connect(side).connect(bus.ambiente);
  source.start();
  source.onended = () => side.disconnect();
  calm.hold(6);
}

// The settlement ------------------------------------------------------------------
const CALLS = {
  // kind: sounds, gain, odds of being the one heard, seconds until the next
  vaca: [["vaca"], 0.26, 2, 70],
  oveja: [["oveja1", "oveja2", "oveja3"], 0.2, 2, 60],
  gallina: [["gallina1", "gallina2", "gallina3"], 0.16, 1.5, 60],
  caballo: [["caballo"], 0.2, 1, 110],
  perro: [["perro"], 0.17, 0.7, 120],
  carro: [["carro"], 0.2, 1.5, 50],
  jinete: [["galope"], 0.18, 1.5, 50],
};
const BIRDS = ["chingolo1", "chingolo2", "tero", "hornero", "benteveo"];
const CRIES = ["pregon1", "pregon2", "pregon3", "pregon4", "pregon5"];
// Tools: seconds between strokes and gain. A few strokes, then a long rest.
const HITS = { pico: [0.78, 0.13], cincel: [0.56, 0.1], obra: [0.62, 0.14] };
const calm = new Calm();
/**
 * What is heard from where one is looking. Call it a few times a second.
 * `eye` is { x, z, reach }: the middle of the screen and half its width.
 */
export function ambience(life, eye, dt) {
  if (!ctx || ctx.state !== "running") return;
  const near = (x, z) =>
      clamp(1.15 - Math.hypot(x - eye.x, (z - eye.z) * 1.2) / eye.reach, 0, 1),
    side = (x) => ((x - eye.x) / eye.reach) * 0.6,
    { stage } = life;
  // Nothing sounds without a pause: wind, fire and murmur were like static.
  if (wanted.ambiente) load("ruidos");
  if (wanted.voces) load("voces");
  const offers = () => {
    const list = [],
      offer = (kind, clips, gain, odds, rest, x, more) =>
        list.push({ kind, clips, gain, odds, rest, pan: side(x), ...more });
    if (wanted.ambiente) {
      for (const s of life.sources) {
        const g = near(s.x, s.z) * s.gain,
          hit = HITS[s.kind];
        if (s.kind === "sierra")
          offer("sierra", ["sierra"], g * 0.13, 1, 70, s.x);
        if (!hit) continue;
        const tool = s.kind === "obra" ? "martillo" : s.kind;
        offer(
          s.kind,
          [1, 2, 3].map((n) => tool + n),
          g * hit[1],
          1.6,
          40,
          s.x,
          {
            every: hit[0],
          },
        );
      }
      for (const a of life.agents) {
        const call = CALLS[a.kind];
        if (!call) continue;
        if ((a.kind === "carro" || a.kind === "jinete") && a.state !== "walk")
          continue;
        offer(a.kind, call[0], call[1] * near(a.x, a.z), call[2], call[3], a.x);
      }
      const far = eye.x + (Math.random() - 0.5) * 2 * eye.reach;
      offer(
        "ave",
        BIRDS,
        0.12 - stage * 0.015,
        (3 - stage * 0.4) * (1 - 0.85 * life.rain),
        20,
        far,
      );
      if (stage < 4) offer("gallo", ["gallo1", "gallo2"], 0.1, 0.5, 200, far);
      if (life.church) {
        const [x, z] = life.church;
        offer("campana", ["campana"], 0.07 + 0.12 * near(x, z), 0.5, 320, x);
      }
      if (life.levels[7] > 2) {
        const [x, z] = life.yard;
        offer("yunque", ["yunque"], 0.08 * near(x, z), 0.8, 150, x);
      }
    }
    if (wanted.voces)
      for (const a of life.agents) {
        const g = near(a.x, a.z),
          talk = (kind, clips, gain, odds, rest) =>
            offer(kind, clips, gain * g, odds, rest, a.x, { voice: true });
        if (a.kind === "peon") talk("peon", ["obra1", "obra2"], 0.24, 0.7, 110);
        if (a.inside || !/errand|play/.test(a.go)) continue;
        if (a.child) talk("chicos", ["chicos"], 0.2, 0.7, 130);
        else {
          talk("saludo", ["saludo1", "saludo2", "saludo3"], 0.22, 0.8, 90);
          if (stage) talk("pregon", CRIES, 0.27, 0.5 + stage * 0.2, 110);
        }
      }
    return list;
  };
  const heard = calm.turn(dt, offers);
  if (!heard) return;
  const { clips, gain, pan, every, voice } = heard,
    strokes = every ? 3 + Math.floor(Math.random() * 3) : 1;
  let at = 0,
    took = 0;
  for (let i = 0; i < strokes; i++) {
    took = sound(
      voice ? "voces" : "ambiente",
      pick(clips),
      gain * (0.75 + Math.random() * 0.4),
      pan,
      0.94 + Math.random() * 0.12,
      at,
    );
    if (!took) return;
    if (every) at += every * (0.85 + Math.random() * 0.3);
  }
  calm.took(at + took);
}
