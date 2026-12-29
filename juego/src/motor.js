// The rules, ready to be used. Some browsers refuse to start an engine of this
// size at once in the page (Chrome did for years, over 4 KB), and only do it
// little by little. A match, a town or a sum of the people each want their own,
// at once, so a few are always kept started.
const SPARE = 5;
const shelves = new WeakMap();

async function fill(module) {
  const shelf = shelves.get(module);
  while (shelf.length + shelf.coming < SPARE) {
    shelf.coming++;
    try {
      shelf.push(await WebAssembly.instantiate(module));
    } finally {
      shelf.coming--;
    }
  }
}
/** Gets some engines ready. Whoever opens the game waits for it. */
export async function stock(module) {
  if (!shelves.has(module))
    shelves.set(module, Object.assign([], { coming: 0 }));
  await fill(module);
  return module;
}
/** An engine that nobody else uses. */
export function start(module) {
  const shelf = shelves.get(module),
    ready = shelf?.pop();
  // If it fails, the next one who asks finds the shelf empty and says so.
  if (shelf) fill(module).catch(() => {});
  return (ready ?? new WebAssembly.Instance(module)).exports;
}
