// What is said about each thing that may happen to a historic city, and what
// really happened there between 1810 and 1852. The sources, and what is still in
// doubt, are in docs/ciudades.md: nothing here may say more than that.

export const [FAMINE, EPIDEMIC, MUTINY, FAIR] = [1, 2, 3, 4];

/** `soon` and `now` are titles, `text` says what is going on, `away` where the
 * defenders are, `ruler` what whoever rules it notices, and `plea` what helps. */
export const TROUBLES = [
  null,
  {
    name: "Hambruna",
    soon: (city) => `Va a faltar pan en ${city}`,
    now: (city) => `Hambruna en ${city}`,
    over: (city) => `Terminó la hambruna en ${city}`,
    text: "Se perdieron cosechas en la campaña, y la gente llega a la ciudad a buscar qué comer.",
    away: "Parte de la guarnición salió a buscar comida.",
    ruler: (share) =>
      `Las chacras de la ciudad rinden el ${Math.round(share * 100)} %. Lo de tu galpón sigue siendo tuyo.`,
    plea: "Mandar alimento",
    what: "de alimento",
  },
  {
    name: "Epidemia",
    soon: (city) => `Primeros enfermos en ${city}`,
    now: (city) => `Epidemia en ${city}`,
    over: (city) => `Terminó la epidemia en ${city}`,
    text: "Hay muchos enfermos. Las familias se quedan en sus casas y los hospitales piden alimento.",
    away: "Parte de la guarnición está enferma o cuidando a los suyos.",
    ruler: (_, share) =>
      `La ciudad produce un ${Math.round((1 - share) * 100)} % menos y no llega gente nueva.`,
    plea: "Mandar alimento",
    what: "de alimento",
  },
  {
    name: "Motín",
    soon: (city) => `Descontento en los cuarteles de ${city}`,
    now: (city) => `Motín en ${city}`,
    over: (city) => `Terminó el motín en ${city}`,
    text: "Una parte de la guarnición reclama pagas viejas, de antes de esta campaña.",
    away: "Los amotinados no salen del cuartel ni para pelear.",
    ruler: () => "Lo que les pagás hoy está al día. Esta deuda viene de antes.",
    plea: "Mandar oro",
    what: "de oro",
  },
  {
    name: "Feria",
    soon: (city) => `Se prepara una feria en ${city}`,
    now: (city) => `Feria en ${city}`,
    over: (city) => `Terminó la feria en ${city}`,
    text: "Llegan carretas y arrieros de todos lados. Hay de todo y se cambia bien.",
    away: "",
    ruler: () => "En el mercado de la ciudad se cambia al precio de la feria.",
    plea: "Cambiar en la feria",
    what: "",
  },
];

/** One line, only where something like it is documented. City, by its number. */
export const HISTORY = {
  [FAMINE]: {
    1: "Entre 1827 y 1832 hubo una gran sequía, el «gran seco». Fue muy dura en el norte de la provincia.",
    2: "Entre 1827 y 1832 hubo una gran sequía, el «gran seco». Fue muy dura en el sur de la provincia.",
    14: "En 1814, después de más de un año de sitio, faltaban alimentos frescos y avanzaba el escorbuto.",
    23: "En 1822, después de años de guerra, una carta de la época calculó 700 muertos de hambre.",
    24: "En 1837, con la ciudad sitiada, el precio del charque se duplicó.",
  },
  [EPIDEMIC]: {
    14: "En mayo de 1814, con la ciudad sitiada, un cronista contó 28 entierros en un solo día.",
    15: "Hubo una gran epidemia de viruela entre 1843 y 1845. En febrero de 1844 se suspendió el carnaval.",
    22: "En 1832 hubo escarlatina, que golpeó sobre todo a los chicos.",
    23: "La escarlatina llegó en julio de 1832.",
    31: "La escarlatina apareció en octubre de 1831 y se extendió sobre todo entre los pobres.",
    34: "La viruela mató a 1.983 personas entre 1844 y 1845.",
  },
  [MUTINY]: {
    11: "En enero de 1820 se sublevó acá un batallón de Cazadores de los Andes.",
    14: "En junio de 1814, mientras se negociaba la rendición, se amotinaron los cuerpos de vecinos.",
    16: "El 24 de diciembre de 1827 se sublevó acá un batallón que llevaba meses sin paga.",
    18: "El 18 de abril de 1828 se sublevó la tropa de un cuartel, y el presidente Sucre fue herido.",
  },
  [FAIR]: {
    8: "En Sumalao, cerca de la ciudad, se hacía una de las ferias de mulas más grandes de América.",
    25: "En Sorocaba, en la misma provincia, se vendían cada año miles de mulas traídas del sur.",
  },
};
