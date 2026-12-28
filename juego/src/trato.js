// What each historic city sold between 1810 and 1852, by its own name, and one
// line about it. In the game it is one of the five goods there are. The sources,
// and what is still in doubt, are in docs/comercio.md: nothing here may say more
// than that.

/** How well somebody is known in a city, from the first rung up. */
export const RUNGS = [
  "Desconocido",
  "Conocido",
  "De confianza",
  "Vecino ilustre",
];

/** City, by its number: the name of the thing and what is known about it. */
export const TYPICAL = [
  null,
  [
    "cueros",
    "Hacia 1850 salían por su puerto más de dos millones de cueros por año.",
  ],
  [
    "carbón de leña",
    "Casi todo el carbón que llegaba por el río a Buenos Aires venía de Santa Fe.",
  ],
  [
    "cal",
    "Casi toda la cal que llegaba por el río a Buenos Aires venía de Entre Ríos.",
  ],
  ["maderas", "Bajaban por el río maderas, cueros y suelas."],
  ["cueros", "Mandaba sobre todo cueros y lana a Buenos Aires."],
  ["trigo", "Su tierra daba cosechas muy grandes de trigo."],
  ["maderas", "Vendía al Litoral maderas, suelas y carretas."],
  [
    "azúcar",
    "En sus valles se daban el azúcar, el tabaco, el trigo y el maíz.",
  ],
  ["ají", "Mandaba ají colorado a Buenos Aires."],
  ["plata de Famatina", "La plata salía del cerro Famatina."],
  ["vinos y aguardientes", "Vivía de sus viñas y de sus cereales."],
  [
    "harina y frutas secas",
    "Sacaba harina, frutas secas, vino y aguardiente en carretas y mulas.",
  ],
  ["cueros", "Su campo era de estancias de ganado."],
  ["cueros", "En 1829 salieron por su puerto más de 300.000 cueros."],
  ["maderas", "Bajaba por el río maderas, yerba y tabaco."],
  ["quina", "En 1846 la quina era de lo que más exportaba el departamento."],
  ["trigo y maíz", "Su trigo y su maíz iban a La Paz y a Oruro."],
  ["ají y vinos", "Vendía ají, vinos y aguardiente de sus valles."],
  ["plata del Cerro Rico", "Su plata se acuñaba en la Casa de Moneda."],
  ["azúcar", "Su azúcar iba a casi toda Bolivia."],
  ["cobre", "Desde 1825 su cobre se embarcaba para Gran Bretaña."],
  ["trigo", "El valle central de Chile vivía del trigo."],
  [
    "harina",
    "Los molinos de Tomé, ahí cerca, hacían harina para vender afuera.",
  ],
  ["cueros", "Bajaban cueros de las estancias de Rio Grande."],
  ["azúcar", "Su azúcar salía por el puerto de Santos."],
  ["oro", "Nació por el oro, que en estos años ya rendía menos."],
  ["oro de La Rinconada", "El oro se sacaba en la Puna, en La Rinconada."],
  ["maíz", "En 1846 se elogiaba su maíz, y vendía carne salada."],
  ["sal", "La sal de sus lagunas se usaba en la mayoría de los pueblos."],
  [
    "leña",
    "De la Banda Oriental venía la mayor parte de la leña que llegaba por el río a Buenos Aires.",
  ],
  ["harina", "Por su puerto salían el trigo y la harina de Chile."],
  [
    "cueros",
    "Hacia 1850 Entre Ríos mandaba 260.000 cueros por año a Buenos Aires.",
  ],
  ["cueros", "Era campo de ganado, en la frontera sur de Córdoba."],
  ["yerba", "En los montes de la zona se juntaba yerba mate."],
  ["plata de Chañarcillo", "En 1832 se descubrió la plata de Chañarcillo."],
  ["charque", "El charque del sur del Brasil salía por su puerto."],
];
