// The missions, convents and sanctuaries of the map: their names and what is
// known about each one. Where they are and what each thing does is in
// reglas/iglesia.blood; where every line comes from, in docs/iglesia.md.

/** By number, as in the rules: name, short name, who they are, what is known. */
export const MISSIONS = [
  null,
  {
    name: "Convento de San Carlos",
    short: "San Carlos",
    who: "Franciscanos, en San Lorenzo.",
    text: "Los frailes se mudaron acá en 1796. En febrero de 1813, después del combate de San Lorenzo, el comedor del convento fue hospital de sangre. En abril de 1819 se firmó en el lugar un armisticio entre Buenos Aires y Santa Fe.",
  },
  {
    name: "Santuario de Luján",
    short: "Luján",
    who: "Parroquia de Buenos Aires.",
    text: "Empezó como una capilla chica y es parroquia desde 1730. El templo de estos años se abrió en diciembre de 1763. La basílica de hoy es muy posterior.",
  },
  {
    name: "Santuario de Sumampa",
    short: "Sumampa",
    who: "Santuario del sur santiagueño.",
    text: "Es una capilla de tejas del siglo XVII. En 1817 un terremoto tiró muchas casas e iglesias de Santiago del Estero. Esta quedó en pie.",
  },
  {
    name: "Santuario de Renca",
    short: "Renca",
    who: "Parroquia puntana, a orillas del Conlara.",
    text: "Entre 1817 y 1824 tuvo confinados a prisioneros realistas. En 1834, cuando llegaron los ranqueles de Yanquetruz, los vecinos escondieron la imagen del Señor de Renca.",
  },
  {
    name: "Iglesia de Yavi",
    short: "Yavi",
    who: "En la Puna, junto a la casa de los marqueses de Tojo.",
    text: "La empezó Bernardo de Ovando en 1690 y la terminó el primer marqués del Valle de Tojo en 1708.",
  },
  {
    name: "Pueblo de Itatí",
    short: "Itatí",
    who: "Franciscanos, sobre el Paraná.",
    text: "Es un pueblo guaraní fundado como reducción en diciembre de 1615. Lo atienden frailes franciscanos.",
  },
  {
    name: "Iglesia de Yaguarón",
    short: "Yaguarón",
    who: "Pueblo guaraní del Paraguay.",
    text: "Nació como reducción franciscana a fines del siglo XVI. Es conocido por su iglesia de San Buenaventura.",
  },
  {
    name: "San Javier",
    short: "San Javier",
    who: "Pueblo moqoit, con franciscanos desde 1812.",
    text: "Es un pueblo de familias moqoit. Empezó como misión jesuita en 1743. Después de la expulsión pasó a los mercedarios y más tarde a los franciscanos.",
  },
  {
    name: "Misión de Salinas",
    short: "Salinas",
    who: "Franciscanos de Tarija.",
    text: "Depende del colegio de Tarija. La guerra de la independencia terminó con casi todas las misiones del colegio entre los ava guaraní. Los frailes volvieron a organizarse en la década de 1830.",
  },
  {
    name: "Santuario de Andacollo",
    short: "Andacollo",
    who: "En los cerros de Coquimbo.",
    text: "Hay peregrinos desde el siglo XVII. Llegan cofradías que bailan para la Virgen: las más antiguas son las de los chinos. El templo chico es de fines del siglo XVIII.",
  },
  {
    name: "San José de Chiquitos",
    short: "San José",
    who: "Pueblo chiquitano, con curas del clero secular.",
    text: "Fue misión jesuita hasta 1767 y es famoso por su iglesia de piedra. Desde la expulsión lo atienden curas seculares.",
  },
  {
    name: "Santuario de Copacabana",
    short: "Copacabana",
    who: "A orillas del lago Titicaca.",
    text: "Los agustinos están desde 1589. En 1826 el gobierno de Sucre hizo fundir las joyas del santuario para acuñar moneda.",
  },
  {
    name: "Santo Domingo Soriano",
    short: "Soriano",
    who: "Parroquia de la Banda Oriental, sobre el río Negro.",
    text: "Empezó en 1662 como pueblo de chanás y charrúas. Está en este lugar desde 1718 y la iglesia se comenzó en 1751.",
  },
  {
    name: "Ruinas de San Ignacio Miní",
    short: "San Ignacio Miní",
    who: "Antiguo pueblo guaraní.",
    text: "Acá vivieron familias guaraníes en un pueblo levantado por ellas, con los jesuitas. Se deterioró después de la expulsión de 1767 y lo destruyeron en 1817, durante la guerra.",
  },
  {
    name: "Ruinas de San Miguel",
    short: "San Miguel",
    who: "Antiguo pueblo guaraní, bajo dominio portugués desde 1801.",
    text: "El pueblo se construyó entre 1735 y 1745, en tiempos de los jesuitas. Los portugueses lo ocuparon en 1801 y hoy quedan las ruinas.",
  },
];
/** What there is of the Jesuits, by the month of the world. */
export const JESUITS = [
  "No hay jesuitas en estas tierras: el rey los expulsó en 1767.",
  "En agosto de 1836 volvieron seis jesuitas a Buenos Aires, con permiso de Rosas. A este lugar no volvieron.",
  "Los jesuitas volvieron a Buenos Aires en 1836. Rosas rompió con ellos y en 1843 los echó.",
];
export const STANCES = [
  "Ofendida",
  "Distante",
  "Cordial",
  "Cercana",
  "Muy cercana",
];

/** Factions with chapels around a city, the most first, and who leads. */
export function standing(counts = []) {
  const list = counts
    .map((n, faction) => ({ n, faction }))
    .filter(({ n }) => n > 0)
    .sort((a, b) => b.n - a.n);
  const first = list.length && list[0].n > (list[1]?.n ?? 0) ? list[0] : null;
  return { list, first: first?.faction ?? -1 };
}
/** How a chapel is: 0 there is none, 1 they are at it, 2 it is up. */
export const phase = (chapel, now) => (!chapel ? 0 : chapel.done > now ? 1 : 2);
