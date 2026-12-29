const API = "https://discord.com/api/v10";
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/** Asks Discord, and waits when it says so. With `patience` 0 it does not wait:
 * it fails at once, and `retry` tells for how many seconds. */
export function client(token, get = fetch, { patience = 6 } = {}) {
  return async function ask(method, path, body) {
    for (let tries = 0; ; tries++) {
      const res = await get(API + path, {
        method,
        headers: {
          Authorization: `Bot ${token}`,
          "User-Agent": "DiscordBot (https://discord.com, 1.0)",
          ...(body && { "Content-Type": "application/json" }),
        },
        body: body && JSON.stringify(body),
      });
      const data = parse(await res.text());
      const retry =
        res.status === 429
          ? Number(data?.retry_after ?? res.headers?.get("Retry-After")) || 5
          : 0;
      if (retry && tries < patience) {
        await wait(1000 * retry + 100);
        continue;
      }
      if (!res.ok) {
        const why = JSON.stringify(data?.errors ?? data?.message ?? "");
        const failure = new Error(`${method} ${path}: ${res.status} ${why}`);
        failure.status = res.status;
        if (retry) failure.retry = retry;
        throw failure;
      }
      return data;
    }
  };
}

/** What is in front of Discord answers with a page when it fails. */
function parse(text) {
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}
