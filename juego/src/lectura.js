// How a page of the chronicle is read: when each word comes in, with a voice or
// without one.
export const words = (text) => text.split(/\s+/);

/** When each word comes in without a voice, in seconds, and when the page ends.
 * Long words take longer and there is a breath at each full stop. */
export function readingPace(text) {
  let t = 0.5;
  const at = words(text).map((word) => {
    const now = t;
    t += 0.17 + word.length * 0.026;
    if (/[.?!:]»?$/.test(word)) t += 0.5;
    else if (/[,;]»?$/.test(word)) t += 0.2;
    return now;
  });
  return { at, end: t + 1.6 };
}
/** The voice of a page, if the chapter has one and it says these very words. */
export function voiceOf(chapter, page, index) {
  const voice = index[chapter.id],
    part = voice?.paginas?.[page];
  if (part?.palabras?.length !== words(chapter.paginas[page].texto).length)
    return null;
  return {
    file: "caudillos/historia/voz/" + voice.archivo,
    from: part.desde,
    to: part.hasta,
    at: part.palabras.map((t) => t - part.desde),
    end: part.hasta - part.desde + 0.5,
  };
}
/** The last word that has already come in. */
export function reached(at, t) {
  let n = 0;
  while (n < at.length && at[n] <= t) n++;
  return n;
}
