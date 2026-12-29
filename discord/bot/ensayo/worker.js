// Lends the models to ensayo.js, which runs on the same machine. It is only for
// `wrangler dev`: it is never published.
export default {
  async fetch(request, env) {
    const { model, input } = await request.json();
    try {
      const result = await env.AI.run(model, input, {
        extraHeaders: { "x-session-affinity": "caudi-ensayo" },
      });
      return Response.json({ result });
    } catch (cause) {
      const code = Number(/^\D{0,20}(\d{4,5})\b/.exec(cause?.message)?.[1]);
      const errors = Number.isFinite(code) ? [{ code }] : [];
      return Response.json({ errors }, { status: 500 });
    }
  },
};
