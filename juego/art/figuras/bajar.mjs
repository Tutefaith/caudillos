// Downloads the public sources of the figures: node bajar.mjs <dir>
// MakeHuman/MPFB assets are CC0; the CMU motion capture database is free for any use.
import { mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
const out = process.argv[2]; if (!out) throw new Error('usage: node bajar.mjs <dir>');
const MH = 'https://raw.githubusercontent.com/makehumancommunity/mpfb2/30c159e4632ce72a6c0c6ec9650987cf432608cc/';
const CMU = 'https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/09a07f54f3bbb58797325f009282d0b2048a2871/';
const D = 'src/mpfb/data/', T = D + 'targets/', M = T + 'macrodetails/';
const files = [['LICENSE.ASSETS.md'], [D + '3dobjs/base.obj'], [D + 'rigs/standard/rig.game_engine.json'], [D + 'rigs/standard/weights.game_engine.json'], [D + 'mesh_metadata/basemesh_vertex_groups.json'],
  ...['face', 'lips', 'eyelids', 'ears', 'fingernails', 'inside-mouth'].map(n => [D + `textures/mpfb_${n}.jpg`]),
  ...['male', 'female'].flatMap(s => ['young', 'old'].flatMap(a => [
    M + `caucasian-${s}-${a}.target.gz`,
    ...['averagemuscle', 'maxmuscle', 'minmuscle'].flatMap(m => ['averageweight', 'maxweight', 'minweight'].map(w => M + `universal-${s}-${a}-${m}-${w}.target.gz`)),
    M + `proportions/${s}-${a}-averagemuscle-averageweight-idealproportions.target.gz`])).map(f => [f]),
  ...['nose/nose-hump-incr', 'nose/nose-scale-depth-incr', 'nose/nose-scale-vert-incr', 'nose/nose-point-down', 'chin/chin-prominent-incr', 'chin/chin-width-incr', 'chin/chin-bones-incr', 'cheek/l-cheek-bones-incr', 'cheek/r-cheek-bones-incr', 'cheek/l-cheek-volume-decr', 'cheek/r-cheek-volume-decr', 'head/head-rectangular', 'head/head-oval', 'head/head-fat-incr', 'stomach/stomach-pregnant-incr', 'stomach/stomach-tone-decr'].map(f => [T + f + '.target.gz'])].map(([f]) => [MH + f, 'mh/' + f.replace(D, '')]);
const clips = process.argv[3]?.split(',') ?? ['02_01', '02_03', '07_01', '07_02', '08_01', '35_01', '35_17', '40_10', '40_11', '77_02', '90_18', '111_28', '113_21', '137_28'];
for (const c of clips) { const [s, n] = c.split('_'); files.push([CMU + `data/${s.padStart(3, '0')}/${s}_${n}.bvh`, `cmu/${c}.bvh`]); }
let i = 0, bad = 0;
await Promise.all(Array.from({ length: 8 }, async () => {
  while (i < files.length) {
    const [url, name] = files[i++], path = join(out, name); if (existsSync(path)) continue;
    const r = await fetch(url, { signal: AbortSignal.timeout(60000) }).catch(e => ({ status: e.message }));
    if (!r.ok) { bad++; console.log(r.status, name); continue; }
    mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, Buffer.from(await r.arrayBuffer()));
  }
}));
console.log(files.length, 'files,', bad, 'missing');
