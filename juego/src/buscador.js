// Finding a place on the map: by its column and row, X and Y, or by its name.
// The numbers are the ones of the server: X grows to the east and Y to the south.

/** Without accents or capitals, as people type when they are in a hurry. */
export const plain = (text) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** What a place is called everywhere, in a shape that can be searched too. */
export const spell = (x, y) => `${x}, ${y}`;

const PAIR =
  /^[\s([]*(?:x[\s:=]*)?(\d{1,4})(?:[\s,;|/.:=·-]|y)+(\d{1,4})[\s)\]]*$/i;
/** Two numbers written in any of the usual ways: 120, 85 or (120|85) or
 * X 120 · Y 85. Null when it is something else. */
export function pair(text) {
  const found = PAIR.exec(text);
  return found && [Number(found[1]), Number(found[2])];
}
/** The places that a text could mean, the likeliest first. Among those that
 * match alike, the order they come in decides. */
export function matches(text, places) {
  const want = plain(text);
  if (!want) return [];
  return places
    .map((place, n) => {
      const name = plain(place.name);
      const worth =
        name === want
          ? 0
          : name.startsWith(want)
            ? 1
            : ` ${name}`.includes(` ${want}`)
              ? 2
              : name.includes(want)
                ? 3
                : 9;
      return { place, n, worth };
    })
    .filter(({ worth }) => worth < 9)
    .sort((a, b) => a.worth - b.worth || a.n - b.n)
    .map(({ place }) => place);
}
/** Where to go for what somebody wrote, or why there is no such place. */
export function seek(text, places, [cols, rows]) {
  const cell = pair(text);
  if (cell) {
    const [x, y] = cell;
    return x < cols && y < rows
      ? { x, y, cell: true }
      : {
          error: `El mapa va de X 0 a ${cols - 1} y de Y 0 a ${rows - 1}.`,
        };
  }
  return (
    matches(text, places)[0] ?? {
      error: plain(text)
        ? "No encontré ese lugar entre los que conocés. También podés poner X e Y, como 120, 85."
        : "Poné un nombre, o X e Y, como 120, 85.",
    }
  );
}
/** One of how many columns, or rows, gets its number, for them to have room. */
export const every = (scale, room) =>
  [1, 2, 5, 10, 20, 50].find((n) => n * scale >= room) ?? 100;
