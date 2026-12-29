// The report of a field gun, made from nothing: a crack, a deep thud and its
// echo over the plain.
//   node tools/canonazo.mjs        (needs ffmpeg)
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const RATE = 22050,
  LONG = 1.7,
  out = new Float32Array(RATE * LONG);
let seed = 7;
const noise = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2147483648 - 1;
};
let low = 0,
  mid = 0,
  far = 0,
  turn = 0;
for (let n = 0; n < out.length; n++) {
  const t = n / RATE,
    hiss = noise();
  low += (hiss - low) * 0.035;
  mid += (hiss - mid) * 0.3;
  far += (low - far) * 0.06;
  // The pitch of the thud falls as it dies.
  turn += (2 * Math.PI * (34 + 70 * Math.exp(-t * 16))) / RATE;
  const crack = mid * Math.exp(-t * 60) * 0.9,
    thud = Math.sin(turn) * Math.exp(-t * 7.5) * 1.1,
    body = low * Math.exp(-t * 6) * 3.4,
    echo = t > 0.16 ? far * Math.exp(-(t - 0.16) * 2.6) * 4.2 : 0;
  out[n] =
    Math.tanh((crack + thud + body + echo) * 1.5) *
    Math.min(1, t * 900) *
    Math.min(1, (LONG - t) * 5);
}
const file = fileURLToPath(new URL("../art/sound/canon.mp3", import.meta.url));
const { status, stderr } = spawnSync(
  "ffmpeg",
  `-v error -y -f f32le -ar ${RATE} -ac 1 -i - -b:a 48k`
    .split(" ")
    .concat(file),
  { input: Buffer.from(out.buffer) },
);
if (status) throw new Error(String(stderr));
