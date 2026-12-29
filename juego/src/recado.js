/** What goes to the world: an order, and what this page can show and is looking
 * at. An order that calls something of its own by one of those names loses it. */
export const envelope = (order, { pedidos, mapa, en }) => ({
  ...order,
  pedidos,
  minas: true,
  tropa: true,
  mapa,
  en,
});
