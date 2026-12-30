// El cuero, el papel, el hilo y el lacre de la interfaz, hechos con ruido:
//   node tools/hud.mjs
// No usa fotos ni material de otros. Con la misma semilla sale siempre igual.
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ARTE = path.join(path.dirname(fileURLToPath(import.meta.url)), "../art");
const { PI, abs, atan2, cos, exp, floor, hypot, max, min, round, sin, sqrt } =
  Math;
const entre = (v, a = 0, b = 1) => min(b, max(a, v));

let semilla = 1810;
const azar = () => {
  semilla = (semilla + 0x6d2b79f5) | 0;
  let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const normal = () => sqrt(-2 * Math.log(1 - azar())) * cos(2 * PI * azar());
const campo = (W, H, f) => {
  const a = new Float32Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) a[y * W + x] = f(x, y);
  return a;
};
const parejo = (a) => {
  let m = 0,
    d = 0;
  for (const v of a) m += v / a.length;
  for (const v of a) d += (v - m) ** 2 / a.length;
  return a.map((v) => (v - m) / sqrt(d));
};
/** Ruido que cierra en los bordes. Cuanto más alto `p`, más suave. */
const ruido = (W, H, p) => {
  const suma = new Float32Array(W * H);
  for (let n = 2, k = 1; n < min(W, H) / 1.5; n *= 2, k *= 2 ** (1 - p)) {
    const g = campo(n, n, normal);
    for (let y = 0; y < H; y++) {
      const v = (y / H) * n,
        j = floor(v),
        b = (v - j) ** 2 * (3 - 2 * (v - j));
      for (let x = 0; x < W; x++) {
        const u = (x / W) * n,
          i = floor(u),
          a = (u - i) ** 2 * (3 - 2 * (u - i)),
          at = (q, r) => g[(r % n) * n + (q % n)];
        suma[y * W + x] +=
          k *
          ((at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) +
            (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b);
      }
    }
  }
  return parejo(suma);
};
const suave = (a, W, H, sx, sy = sx) => {
  const pasar = (s, paso) => {
    if (!s) return a;
    const r = Math.ceil(s * 3),
      w = Array.from({ length: 2 * r + 1 }, (_, i) =>
        exp(-((i - r) ** 2) / (2 * s * s)),
      ),
      t = w.reduce((x, y) => x + y);
    return campo(W, H, (x, y) => {
      let v = 0;
      for (let i = -r; i <= r; i++)
        v +=
          w[i + r] *
          (paso
            ? a[y * W + ((((x + i) % W) + W) % W)]
            : a[((((y + i) % H) + H) % H) * W + x]);
      return v / t;
    });
  };
  a = pasar(sx, true);
  return (a = pasar(sy, false));
};
/** La luz viene de arriba a la izquierda, como en el pueblo. */
const luz = (h, W, H, k) =>
  campo(W, H, (x, y) => {
    const at = (i, j) => h[((j + H) % H) * W + ((i + W) % W)];
    return (
      -(at(x + 1, y) - at(x - 1, y) + (at(x, y + 1) - at(x, y - 1)) * 1.3) * k
    );
  });
const guardar = async (nombre, W, H, punto, calidad, achicar = 1) => {
  const datos = Buffer.alloc(W * H * 4);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      punto(x, y).forEach((v, i) => {
        datos[(y * W + x) * 4 + i] = round(
          entre(i === 3 ? v * 255 : v, 0, 255),
        );
      });
  const { size } = await sharp(datos, {
    raw: { width: W, height: H, channels: 4 },
  })
    .resize(W / achicar, H / achicar)
    .webp({ quality: calidad, effort: 6 })
    .toFile(path.join(ARTE, `hud-${nombre}.webp`));
  console.log(nombre, `${(size / 1024).toFixed(1)} KB`);
};

// Cuero: celdas irregulares con un surco entre una y otra.
{
  const n = 384,
    lado = 12,
    c = n / lado,
    puntos = Array.from({ length: lado ** 2 }, () => []);
  for (let i = 0; i < 2600; i++) {
    const p = [azar() * n, azar() * n];
    puntos[floor(p[1] / c) * lado + floor(p[0] / c)].push(p);
  }
  const wx = ruido(n, n, 1.8),
    wy = ruido(n, n, 1.8);
  const poro = campo(n, n, (x, y) => {
    const u = (x + wx[y * n + x] * 2.2 + n) % n,
      v = (y + wy[y * n + x] * 2.2 + n) % n;
    let [a, b] = [1e9, 1e9];
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++)
        for (const [p, q] of puntos[
          ((floor(v / c) + j + lado) % lado) * lado +
            ((floor(u / c) + i + lado) % lado)
        ]) {
          const dx = min(abs(p - u), n - abs(p - u)),
            dy = min(abs(q - v), n - abs(q - v)),
            d = hypot(dx, dy);
          if (d < a) [a, b] = [d, a];
          else if (d < b) b = d;
        }
    return min(b - a, 2.6) / 2.6;
  });
  const h = suave(poro, n, n, 0.6),
    l = luz(h, n, n, 0.17),
    m = ruido(n, n, 1.6),
    t = ruido(n, n, 2.2);
  await guardar(
    "cuero",
    n,
    n,
    (x, y) => {
      const i = y * n + x,
        s = 1 + l[i] + m[i] * 0.07 - (1 - h[i]) * 0.12;
      return [78 * s + t[i] * 3, 47 * s + t[i] * 2, 27 * s + t[i], 1];
    },
    80,
  );
}

// Papel de hilo, gastado en los bordes. `doblez` lo pliega en cuatro, como una carta.
// `orilla` es lo que gana o pierde cada color en el borde: de día está quemado y
// de noche lo alumbra el candil. `trama` hace que el hilo se note más.
async function papel(
  nombre,
  W,
  H,
  b,
  color,
  doblez,
  { orilla = [-0.24, -0.35, -0.52], trama = 1 } = {},
) {
  const g = ruido(W, H, 1.1),
    m = ruido(W, H, 2),
    q = suave(ruido(W, H, 1.25), W, H, 0.9),
    f1 = suave(campo(W, H, normal), W, H, 4, 0.5),
    f2 = suave(campo(W, H, normal), W, H, 0.5, 4);
  const borde = campo(W, H, (x, y) => min(x, y, W - 1 - x, H - 1 - y));
  const a = borde.map((v, i) => entre((v - b * 0.34 - q[i] * b * 0.1) / 1.7)),
    l = luz(suave(a, W, H, 1), W, H, 0.4),
    s = suave(a, W, H, b * 0.17);
  const oxido = new Float32Array(W * H);
  for (let k = 0; doblez && k < 46; k++) {
    const [cx, cy, r, z] = [
      azar() * W,
      azar() * H,
      0.7 + azar() * 2.5,
      0.1 + azar() * 0.24,
    ];
    for (let y = max(0, floor(cy - 10)); y < min(H, cy + 10); y++)
      for (let x = max(0, floor(cx - 10)); x < min(W, cx + 10); x++)
        oxido[y * W + x] = max(
          oxido[y * W + x],
          z * exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * r * r)),
        );
  }
  const pliegue = (d) =>
    exp(-((d + 3) ** 2) / 6.8) * 0.045 -
    exp(-(d * d) / 1.2) * 0.1 -
    exp(-((d - 7) ** 2) / 49) * 0.028;
  await guardar(
    nombre,
    W,
    H,
    (x, y) => {
      const i = y * W + x,
        tostado = exp(-max(borde[i] - b * 0.34, 0) / (b * 0.5));
      let k = 1 + g[i] * 0.013 + (f1[i] + f2[i]) * 0.039 + m[i] * 0.026;
      if (doblez)
        k += pliegue(x - W / 2 + q[i] * 0.5) + pliegue(y - H / 2 + q[i] * 0.5);
      k = (1 + (k - 1) * trama) * (1 + entre(l[i], -0.25, 0.22));
      const sombra = s[max(0, y - round(b * 0.09)) * W + x] * 0.66,
        alfa = a[i] + (1 - a[i]) * sombra;
      return [
        ...color.map(
          (v, j) =>
            (v *
              k *
              (1 - oxido[i] * [0.28, 0.45, 0.62][j]) *
              (1 + tostado * orilla[j]) *
              a[i]) /
            max(alfa, 1e-3),
        ),
        alfa,
      ];
    },
    82,
  );
}
await papel("hoja", 620, 620, 40, [231, 214, 174], true);
await papel("tira", 260, 72, 14, [224, 205, 162], false);

// Hilo encerado y tachas de plata, dibujados al cuádruple y achicados.
const E = 4;
function lienzo(w, h) {
  const capa = Array.from({ length: w * h * E * E }, () => [0, 0, 0, 0]);
  const poner = (color) => {
    for (let y = 0; y < h * E; y++)
      for (let x = 0; x < w * E; x++) {
        const [r, g, b, a] = color(x / E, y / E),
          p = capa[y * w * E + x],
          t = a + p[3] * (1 - a);
        if (t > 0 && a > 0)
          capa[y * w * E + x] = [r, g, b]
            .map((v, i) => (v * a + p[i] * p[3] * (1 - a)) / t)
            .concat(t);
      }
  };
  const puntada = (x0, y0, parada) => {
    const L = 7.5,
      g = 2.7,
      girar = (x, y) => (parada ? [y - y0, x - x0] : [x - x0, y - y0]);
    const lejos = (u, v) => hypot(u - entre(u, -L, L), v);
    poner((x, y) => {
      const [u, v] = girar(x, y);
      return [20, 9, 4, 0.8 * entre(3.4 - hypot(abs(u) - L - 1.2, v))];
    });
    poner((x, y) => {
      const [u, v] = girar(x - 0.8, y - 1.9);
      return [14, 6, 2, 0.7 * entre((g + 1.7 - lejos(u, v)) / 2.4)];
    });
    poner((x, y) => {
      const [u, v] = girar(x, y),
        d = entre(v / g, -1, 1),
        k =
          (1 - 0.34 * d - 0.42 * d * d) * (1 + 0.17 * sin(u * 2.1 + v * 1.25));
      return [226 * k, 199 * k, 146 * k, entre((g - lejos(u, v)) * 2)];
    });
  };
  const tacha = (cx, cy, r) => {
    poner((x, y) => [
      10,
      5,
      2,
      0.75 * entre((1.32 - hypot(x - cx - 1, y - cy - 2) / r) / 0.4),
    ]);
    poner((x, y) => {
      const [u, v] = [(x - cx) / r, (y - cy) / r],
        d = hypot(u, v),
        z = sqrt(max(0, 1 - d * d)),
        k =
          (0.26 + 0.86 * entre(-0.45 * u - 0.62 * v + 0.64 * z)) *
          (d > 0.74 ? 0.72 : 1),
        brillo = entre(-0.27 * u - 0.36 * v + 0.89 * z) ** 26 * 120;
      return [
        196 * k + brillo,
        188 * k + brillo,
        168 * k + brillo,
        entre((1 - d) * r * 2),
      ];
    });
  };
  const listo = (nombre) =>
    guardar(nombre, w * E, h * E, (x, y) => capa[y * w * E + x], 92, E);
  return { puntada, tacha, listo };
}
{
  // Un marco en nueve partes: esquinas de 28 y dos puntadas por lado.
  const marco = lienzo(112, 112);
  for (const k of [42, 70])
    for (const borde of [13, 97]) {
      marco.puntada(k, borde, false);
      marco.puntada(borde, k, true);
    }
  for (const x of [14, 98]) for (const y of [14, 98]) marco.tacha(x, y, 7.4);
  await marco.listo("costura");
  const una = lienzo(28, 16);
  una.puntada(14, 7, false);
  await una.listo("puntada");
}

// Lacre: el borde derramado y un aro hundido por el sello.
// Los apagados salen del mismo molde que el suyo: es la obra que no alcanza.
// El rojo es solo para avisos: las obras hechas van en lacre castaño.
const moldes = {};
async function sello(nombre, color, molde) {
  if (molde) semilla = moldes[molde];
  moldes[nombre] = semilla;
  const n = 128,
    ondas = [2, 3, 4, 5, 7].map((k) => [k, normal() * 0.022, azar() * 2 * PI]),
    grano = ruido(n, n, 1.7);
  const radio = (x, y) => hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2),
    orilla = (x, y) => {
      const t = atan2(y - n / 2 + 0.5, x - n / 2 + 0.5);
      return ondas.reduce((s, [k, w, f]) => s + w * cos(k * t + f), 0.9);
    };
  const alto = campo(n, n, (x, y) => {
    const r = radio(x, y);
    return (
      sqrt(entre((orilla(x, y) - r) / 0.12)) * 7 -
      exp(-(((r - 0.66) / 0.035) ** 2)) * 2.2 -
      (r < 0.66 ? 1.6 : 0) +
      grano[y * n + x] * 0.16
    );
  });
  const l = luz(suave(alto, n, n, 1), n, n, 0.42);
  await guardar(
    nombre,
    n,
    n,
    (x, y) => {
      const v = l[y * n + x];
      return [
        ...color.map(
          (c) => c * (1 + entre(v, -0.55, 0.75)) + entre(v - 0.42) * 150,
        ),
        entre(((orilla(x, y) - radio(x, y)) * n) / 3),
      ];
    },
    90,
  );
}
await sello("lacre", [150, 30, 24]);
await sello("lacre-verde", [52, 84, 46]);
await sello("lacre-gris", [92, 80, 66]);
await sello("lacre-verde-apagado", [44, 50, 38], "lacre-verde");

// Los mismos papeles, ahumados, para la interfaz de noche. Van al final: así los
// de arriba salen iguales que siempre.
const CANDIL = { orilla: [1.3, 1, 0.5], trama: 2 };
await papel("hoja-noche", 620, 620, 40, [56, 46, 35], true, CANDIL);
await papel("tira-noche", 260, 72, 14, [62, 50, 37], false, CANDIL);
await sello("lacre-castano", [158, 98, 26]);
await sello("lacre-castano-apagado", [74, 52, 34], "lacre-castano");
