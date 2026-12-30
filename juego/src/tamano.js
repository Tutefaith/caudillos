/** How big the interface is drawn, 1 being as it was made. What is measured in
 * its own pixels has to be multiplied by this to know what it takes on screen. */
export const size = { now: 1 };

/** The most that fits, in hundredths: past this the header loses its menu. A
 * phone was drawn down to 320 pixels, and a computer down to 861. */
export const mostSize = (w, h) =>
  Math.min(
    130,
    Math.max(
      100,
      Math.floor(Math.min(w / (w > 860 ? 861 : 320), h / 320) * 20) * 5,
    ),
  );

let rules;
/** A bigger interface runs out of room before the screen does. The styles for
 * less wide computers and for narrow phones come in earlier, or later if it is
 * smaller. What sets a phone apart from a computer stays where it is. */
export function rearrange(sheets) {
  // What dresses the interface has its own inside of another one.
  const within = (r) =>
    r.media ? [r, ...[...(r.cssRules ?? [])].flatMap(within)] : [];
  rules ??= [...(sheets ?? document.styleSheets)]
    .flatMap((s) => {
      try {
        return [...s.cssRules].flatMap(within);
      } catch {
        return []; // of another site, put there by an extension
      }
    })
    .filter(
      (r) => r.media && scaledQuery(r.media.mediaText, 2) !== r.media.mediaText,
    )
    .map((r) => [r, r.media.mediaText]);
  for (const [r, text] of rules) {
    const next = scaledQuery(text, size.now);
    if (r.media.mediaText !== next) r.media.mediaText = next;
  }
}
/** Never under the 861 of a computer: a phone is drawn on top of all of them. */
export const scaledQuery = (text, by) =>
  text.replace(/\([^()]*width[^()]*\)/g, (range) =>
    range.replace(/([\d.]+)px/g, (all, n) => {
      if (n > 900) return `${Math.max(861, Math.round(n * by))}px`;
      return n < 500 ? `${Math.round(n * by)}px` : all;
    }),
  );
