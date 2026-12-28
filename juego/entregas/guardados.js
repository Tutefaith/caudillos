// Capítulos ya escritos, con su voz y sus láminas, que esperan su entrega. El
// juego no los carga ni los publica: la primera entrega termina en Caseros.
//
// `entrega` es la que los va a contar: 2, la organización (1852 a 1870); 3, la
// frontera y la Patagonia; 0, los que siguen hasta 1983, sin entrega pensada.
// Para sumar uno vuelve a src/capitulos.js, con su día en reglas/mundo.blood, y
// sus archivos a public/caudillos/historia/.

export const GUARDADOS = [
  {
    id: "constitucion",
    entrega: 2,
    titulo: "La Constitución",
    fecha: [1853, 5, 1],
    epoca: "1 de mayo de 1853",
    lugar: "Santa Fe",
    paginas: [
      {
        obra: "fredricks-jura",
        texto:
          "Urquiza reunió a los gobernadores en San Nicolás, y acordaron un congreso. Buenos Aires no quiso: perdía la aduana y el mando. En septiembre de mil ochocientos cincuenta y dos se levantó, y se quedó aparte, como si fuera otro país.",
      },
      {
        obra: "pellegrini-alberdi",
        texto:
          "Los demás siguieron igual. En Santa Fe, con los escritos de Juan Bautista Alberdi sobre la mesa, el primero de mayo de mil ochocientos cincuenta y tres sancionaron la Constitución. Aseguraba la libertad «para todos los hombres del mundo que quieran habitar en el suelo argentino».",
      },
      {
        obra: "constitucion-1853",
        texto:
          "«En la Confederación Argentina no hay esclavos», decía también. La revolución había tardado más de cuarenta años en escribirlo. A los indígenas les prometía un trato pacífico. No todo lo escrito se cumplió, pero desde ese día hubo algo que reclamar.",
      },
    ],
  },
  {
    id: "pavon",
    entrega: 2,
    titulo: "Cepeda y Pavón",
    fecha: [1861, 9, 17],
    epoca: "1859 y 1861",
    lugar: "Arroyo Pavón, Santa Fe",
    paginas: [
      {
        obra: "page-urquiza",
        texto:
          "Durante casi diez años hubo dos gobiernos. La Confederación tenía trece provincias, la capital en Paraná y poca plata. Buenos Aires estaba sola y tenía el puerto. En mil ochocientos cincuenta y nueve, Urquiza venció a Bartolomé Mitre en Cepeda, y Buenos Aires aceptó volver.",
      },
      {
        obra: "palliere-pavon",
        texto:
          "Duró poco. En septiembre de mil ochocientos sesenta y uno chocaron de nuevo, en Pavón. La caballería de Urquiza iba ganando, y él se retiró del campo con sus entrerrianos. Nunca quedó claro por qué.",
      },
      {
        obra: "lopez-mitre",
        texto:
          "Mitre se quedó con el triunfo, y al año siguiente era presidente de todo el país. Por primera vez había un solo gobierno. Para que las provincias lo aceptaran, mandó regimientos al interior. A los que resistieron los persiguieron como a bandidos.",
      },
    ],
  },
  {
    id: "chacho",
    entrega: 2,
    titulo: "El Chacho y Varela",
    fecha: [1863, 11, 12],
    epoca: "1863 a 1867",
    lugar: "Olta, La Rioja",
    paginas: [
      {
        obra: "morel-armas",
        recorte: [0.04, 0.03, 0.92, 0.94],
        texto:
          "Ángel Vicente Peñaloza, el Chacho, pasaba los sesenta años y mandaba en los Llanos de La Rioja. Se alzó con sus lanceros contra los regimientos de Buenos Aires. «No trate de economizar sangre de gauchos», le había escrito Sarmiento a Mitre.",
      },
      {
        obra: "prisioneros-chacho",
        texto:
          "El doce de noviembre de mil ochocientos sesenta y tres, en Olta, el Chacho ya se había rendido. El mayor Irrazábal entró en la casa y lo atravesó con una lanza, delante de su familia. La cabeza la clavaron en un palo, en la plaza del pueblo.",
      },
      {
        obra: "varela",
        texto:
          "Tres años después se levantó Felipe Varela, catamarqueño, contra la guerra del Paraguay y por la unión de los pueblos de América. Perdió en Pozo de Vargas, y murió tísico y desterrado en Chile. Los paisanos lo siguieron cantando.",
      },
    ],
  },
  {
    id: "triple-alianza",
    entrega: 2,
    titulo: "La Triple Alianza",
    fecha: [1865, 5, 1],
    epoca: "1865 y 1866",
    lugar: "Curupaytí, Paraguay",
    paginas: [
      {
        obra: "solano-lopez",
        texto:
          "El Brasil invadió el Uruguay, y el presidente del Paraguay, Francisco Solano López, entró en guerra. Mitre le negó el paso, y él ocupó Corrientes. En mayo de mil ochocientos sesenta y cinco, Argentina, Brasil y Uruguay firmaron una alianza, con el texto en secreto.",
      },
      {
        obra: "candido-santa-lucia",
        texto:
          "A Mitre le atribuyen haber prometido Asunción en tres meses. Fueron casi cinco años. En muchas provincias no la quería nadie: a los hombres los llevaban por la fuerza, y en Basualdo los entrerrianos se volvieron a sus casas.",
      },
      {
        obra: "candido-curupayti",
        texto:
          "En Curupaytí, en septiembre de mil ochocientos sesenta y seis, los aliados cargaron de frente contra las trincheras. Tuvieron unas cuatro mil bajas; los paraguayos, menos de cien muertos. Ahí perdió la mano derecha Cándido López. Aprendió a pintar con la izquierda, y pintó la guerra.",
      },
    ],
  },
  {
    id: "cerro-cora",
    entrega: 2,
    titulo: "Cerro Corá",
    fecha: [1870, 3, 1],
    epoca: "1869 y 1870",
    lugar: "Cerro Corá, Paraguay",
    paginas: [
      {
        obra: "asuncion-ocupada",
        texto:
          "En enero de mil ochocientos sesenta y nueve los aliados entraron en Asunción, y la saquearon. Para los paraguayos la guerra siguió un año más, monte adentro, con hambre. Las mujeres caminaban detrás del ejército, cargando lo que quedaba.",
      },
      {
        obra: "soldado-paraguayo",
        texto:
          "En agosto, en Acosta Ñu, una retaguardia le hizo frente a un ejército varias veces mayor. Muchos de los que peleaban eran chicos de doce a quince años. El primero de marzo de mil ochocientos setenta alcanzaron a López en Cerro Corá, y lo mataron. Ahí terminó la guerra.",
      },
      {
        obra: "blanes-paraguaya",
        texto:
          "Los números se discuten; varios estudios calculan que murió más de la mitad de los paraguayos. Hombres adultos quedaron muy pocos. El país perdió tierras, y lo levantaron las mujeres. A la Argentina le costó miles de muertos, y una deuda enorme.",
      },
    ],
  },
  {
    id: "lopez-jordan",
    entrega: 2,
    titulo: "López Jordán",
    fecha: [1870, 4, 11],
    epoca: "1870 a 1876",
    lugar: "Palacio San José, Entre Ríos",
    paginas: [
      {
        obra: "page-san-jose",
        texto:
          "Urquiza se había amigado con Sarmiento, su viejo enemigo, que ahora era presidente. Muchos federales no se lo perdonaron. El once de abril de mil ochocientos setenta, al caer la tarde, una partida entró a los gritos en su palacio de San José. Lo mataron delante de su familia.",
      },
      {
        obra: "lopez-jordan",
        texto:
          "La Legislatura eligió gobernador a Ricardo López Jordán, el jefe del alzamiento. Nunca se probó que hubiera mandado matar a Urquiza. Sarmiento no lo reconoció, y mandó contra Entre Ríos al ejército de línea.",
      },
      {
        obra: "blanes-palenque",
        texto:
          "Se levantó tres veces, y perdió las tres: contra los cañones Krupp y los fusiles Remington ya no alcanzaban las lanzas. En la primera anduvo con él un periodista que escribía versos, José Hernández. Se terminaba el tiempo de las montoneras.",
      },
    ],
  },
  {
    id: "frontera",
    entrega: 3,
    titulo: "La frontera",
    fecha: [1872, 3, 1],
    epoca: "Marzo de 1872",
    lugar: "San Carlos, Buenos Aires",
    paginas: [
      {
        obra: "morel-cacique",
        recorte: [0.14, 0.12, 0.72, 0.7],
        texto:
          "Al sur y al oeste había otro mundo, y tenía dueños. Desde Salinas Grandes, el cacique Calfucurá, mapuche, condujo durante décadas una gran alianza de pueblos. Se carteaba con los gobiernos, firmaba tratados, recibía raciones. Cuando no le cumplían, salía el malón. Otras veces era guerra, o negocio.",
      },
      {
        obra: "valle-malon",
        texto:
          "Los malones arreaban miles de vacas y se llevaban cautivos. Las tropas entraban en las tolderías: mataban, quemaban y se llevaban gente. En marzo de mil ochocientos setenta y dos, Calfucurá perdió en San Carlos. Con el ejército peleaban los lanceros de Catriel y Coliqueo.",
      },
      {
        obra: "palliere-pulperia",
        texto:
          "A los fortines mandaban gauchos levantados en la pulpería, por vagos o por votar mal. Pasaban años, casi siempre sin cobrar. Ese año José Hernández lo contó en verso, en un folleto barato: «El gaucho Martín Fierro».",
      },
    ],
  },
  {
    id: "desierto",
    entrega: 3,
    titulo: "La Campaña del Desierto",
    fecha: [1879, 5, 25],
    epoca: "1878 a 1885",
    lugar: "Choele Choel, Río Negro",
    paginas: [
      {
        obra: "blanes-rio-negro",
        texto:
          "La llamaron Campaña del Desierto, y ahí vivía gente: mapuches, pehuenches, rankülches o ranqueles, günün a küna o tehuelches. La expedición se pagó vendiendo esa tierra por adelantado. El veinticinco de mayo de mil ochocientos setenta y nueve, Julio Argentino Roca formó sus tropas en Choele Choel.",
      },
      {
        obra: "pozzo-campania",
        texto:
          "Los números son del ministerio: más de mil trescientos hombres de lanza muertos, y más de diez mil prisioneros, mujeres, chicos y viejos. A muchos los encerraron en la isla Martín García. Separaron a las familias para repartirlas como sirvientes y peones.",
      },
      {
        obra: "pincen",
        texto:
          "Epumer y Pincén cayeron presos. Baigorrita murió peleando. Namuncurá resistió cinco años; Sayhueque, casi seis. Inacayal murió en el Museo de La Plata, donde lo estudiaban. Los descendientes y muchos historiadores lo llaman genocidio. La tierra quedó en pocas manos.",
      },
    ],
  },
  {
    id: "ochenta",
    entrega: 3,
    titulo: "Ochenta",
    fecha: [1880, 9, 20],
    epoca: "1880",
    lugar: "Buenos Aires",
    paginas: [
      {
        obra: "dulin-pajaro",
        texto:
          "Faltaba resolver lo mismo que en mil ochocientos diez: de quién eran Buenos Aires y su puerto. El gobernador Carlos Tejedor armó a la provincia. El presidente Avellaneda sacó el gobierno al pueblo de Belgrano, y llamó al ejército.",
      },
      {
        obra: "clerice-corrales",
        texto:
          "En junio de mil ochocientos ochenta pelearon en Barracas, en Puente Alsina, en los Corrales. Fueron dos días, y murieron más de mil hombres. Buenos Aires se rindió. En septiembre, una ley la separó de su provincia y la hizo capital de todos.",
      },
      {
        obra: "roca",
        texto:
          "En octubre, el general Roca asumió la presidencia con dos palabras: paz y administración. Habían pasado setenta años desde aquel viernes de mayo. Se terminaban los caudillos a caballo, y empezaba un país con un gobierno, un ejército y una capital. Quedaba por ver para quiénes.",
      },
    ],
  },
  {
    id: "barcos",
    entrega: 0,
    titulo: "Los barcos",
    fecha: [1889, 1, 1],
    epoca: "1880 a 1914",
    lugar: "Puerto de Buenos Aires",
    paginas: [
      {
        obra: "tranvia-inmigrantes",
        texto:
          "Después vinieron los barcos. En poco más de treinta años entraron unos cuatro millones de personas: italianos, españoles, sirios, rusos, judíos que escapaban de la persecución. Muchos buscaban tierra, y la tierra ya tenía dueño. Se quedaron en los conventillos, una familia por pieza.",
      },
      {
        obra: "ibanez-inmigrantes",
        texto:
          "De esa mezcla salieron el lunfardo, el tango, los sindicatos y las huelgas. En mil novecientos catorce, casi uno de cada tres habitantes había nacido en otro país.",
      },
    ],
  },
  {
    id: "voto",
    entrega: 0,
    titulo: "El voto",
    fecha: [1912, 2, 13],
    epoca: "1912 a 1951",
    lugar: "Buenos Aires",
    paginas: [
      {
        obra: "manifestacion-salta",
        texto:
          "Se votaba a la vista del patrón y del comisario, y ganaban siempre los mismos. Hubo revoluciones para cambiarlo. En mil novecientos doce, la ley Sáenz Peña hizo el voto secreto y obligatorio. Para los hombres.",
      },
      {
        obra: "elecciones-1916",
        texto:
          "Cuatro años después eligieron presidente a Hipólito Yrigoyen, y la multitud le desenganchó los caballos para llevar el coche a pulso. Las mujeres tuvieron que esperar: la ley les llegó en mil novecientos cuarenta y siete, y la urna, en mil novecientos cincuenta y uno.",
      },
    ],
  },
  {
    id: "golpe",
    entrega: 0,
    titulo: "El primer golpe",
    fecha: [1930, 9, 6],
    epoca: "6 de septiembre de 1930",
    lugar: "Buenos Aires",
    paginas: [
      {
        obra: "aviones-1930",
        texto:
          "El seis de septiembre de mil novecientos treinta, el general José Félix Uriburu marchó sobre la Casa Rosada con los cadetes del Colegio Militar, y echó a Yrigoyen, que ya estaba viejo y enfermo. La Corte Suprema lo dio por bueno.",
      },
      {
        obra: "disolucion-1930",
        texto:
          "Esa puerta quedó abierta. Hubo otros golpes en el cuarenta y tres, el cincuenta y cinco, el sesenta y dos, el sesenta y seis y el setenta y seis. Durante medio siglo, muy pocos gobiernos elegidos terminaron su mandato.",
      },
    ],
  },
  {
    id: "peronismo",
    entrega: 0,
    titulo: "El peronismo",
    fecha: [1945, 10, 17],
    epoca: "1945 a 1955",
    lugar: "Plaza de Mayo",
    paginas: [
      {
        obra: "pies-fuente",
        texto:
          "El diecisiete de octubre de mil novecientos cuarenta y cinco, los obreros cruzaron el Riachuelo y llenaron la Plaza de Mayo. Pedían por Juan Domingo Perón, que estaba detenido. Esa noche les habló desde el balcón.",
      },
      {
        obra: "afiche-lealtad",
        texto:
          "Lo eligieron presidente. Hubo derechos para los trabajadores, y el voto de las mujeres, que impulsó Eva Perón. Hubo también opositores presos y diarios cerrados. El país se partió en dos amores y en dos odios.",
      },
      {
        obra: "bombardeo-1955",
        texto:
          "En junio de mil novecientos cincuenta y cinco, aviones de la Marina bombardearon la plaza y mataron a más de trescientas personas. En septiembre, un golpe lo echó. Por años estuvo prohibido hasta nombrarlo.",
      },
    ],
  },
  {
    id: "dictadura",
    entrega: 0,
    titulo: "La dictadura",
    fecha: [1976, 3, 24],
    epoca: "1976 a 1983",
    lugar: "Todo el país",
    paginas: [
      {
        obra: "esma-columnas",
        texto:
          "El veinticuatro de marzo de mil novecientos setenta y seis, los militares tomaron el poder. Violencia política ya había. Lo que vino fue el Estado secuestrando, torturando y matando en secreto, en cientos de centros clandestinos.",
      },
      {
        obra: "esma-fachada",
        texto:
          "A los que se llevaban no los nombraban: eran los desaparecidos. La comisión oficial documentó casi nueve mil, y avisó que la lista quedaba abierta. Los organismos de derechos humanos dicen treinta mil. A unos quinientos bebés les robaron el nombre y la familia.",
      },
      {
        obra: "paniuelo",
        texto:
          "En abril de mil novecientos setenta y siete, catorce madres fueron a la Plaza de Mayo a preguntar por sus hijos. Las obligaron a circular, y ellas caminaron alrededor de la Pirámide. Después se pusieron un pañuelo blanco. Las Abuelas todavía buscan a sus nietos.",
      },
    ],
  },
  {
    id: "malvinas",
    entrega: 0,
    titulo: "Malvinas",
    fecha: [1982, 4, 2],
    epoca: "2 de abril a 14 de junio de 1982",
    lugar: "Islas Malvinas",
    paginas: [
      {
        obra: "bellin-malvinas",
        texto:
          "El dos de abril de mil novecientos ochenta y dos, la dictadura desembarcó en las Malvinas, que la Argentina reclama desde la ocupación británica de mil ochocientos treinta y tres. La plaza se llenó. A las islas mandaron a miles de conscriptos, chicos de dieciocho y diecinueve años.",
      },
      {
        obra: "darwin",
        texto:
          "El catorce de junio se rindieron. Murieron seiscientos cuarenta y nueve argentinos; casi la mitad, en el hundimiento del crucero General Belgrano. Murieron doscientos cincuenta y cinco británicos, y tres mujeres de las islas. Muchos soldados pasaron más de treinta años en una tumba sin nombre.",
      },
    ],
  },
  {
    id: "volver-a-votar",
    entrega: 0,
    titulo: "Volver a votar",
    fecha: [1983, 12, 10],
    epoca: "10 de diciembre de 1983",
    lugar: "Buenos Aires",
    paginas: [
      {
        obra: "banda-baston",
        texto:
          "El treinta de octubre de mil novecientos ochenta y tres se volvió a votar. En los actos, Raúl Alfonsín recitaba el preámbulo de la Constitución, aquel de Santa Fe, y la gente lo decía con él. Asumió el diez de diciembre, y a los pocos días ordenó juzgar a los jefes de la dictadura.",
      },
      {
        obra: "congreso",
        texto:
          "Acá se cierra el libro. De aquel mayo a este diciembre pasaron ciento setenta y tres años, casi todos discutiendo lo mismo: quién manda, y en nombre de quién. Lo que sigue lo está escribiendo la gente que está viva.",
      },
    ],
  },
];

const PD = "Dominio público";
const o = (archivo, autor, titulo, fecha, mas = {}) => ({
  archivo,
  autor,
  titulo,
  fecha,
  licencia: PD,
  ...mas,
});

/** Las obras de estos capítulos. */
export const OBRAS_GUARDADAS = {
  "fredricks-jura": o(
    "Buenos Aires-Jura de la Constitución (1854).jpg",
    "Charles DeForest Fredricks",
    "Buenos Aires jura su propia Constitución",
    "1854",
  ),
  "pellegrini-alberdi": o(
    "JuanBautistaAlberdi.jpg",
    "Carlos Enrique Pellegrini",
    "Juan Bautista Alberdi",
    "1832",
  ),
  "constitucion-1853": o(
    "Constitución Nacional Argentina 1853 - página 1.jpeg",
    "Congreso General Constituyente",
    "Primera página de la Constitución",
    "1853",
  ),
  "page-urquiza": o(
    "Justo J. Urquiza. Presidente of the Argentine Confederation.jpg",
    "En el libro de Thomas Jefferson Page",
    "Urquiza, presidente de la Confederación",
    "1859",
  ),
  "palliere-pavon": o(
    "Partida Guardia Nacional Pavón León Palière.jpg",
    "Juan León Pallière",
    "Partida de la Guardia Nacional a Pavón",
    "1861",
  ),
  "lopez-mitre": o(
    "Mitre por Candido Lopez.jpg",
    "Cándido López",
    "Bartolomé Mitre",
    "1862",
  ),
  "morel-armas": o(
    "Gaucho y sus armas - Carol Morel.jpg",
    "Carlos Morel",
    "Gaucho y sus armas",
    "siglo XIX",
  ),
  "prisioneros-chacho": o(
    "Argentina - Soldados del Chacho Peñaloza tomados prisioneros por Irrazabal.jpg",
    "Autor desconocido",
    "Soldados del Chacho prisioneros de Irrazábal",
    "1863",
  ),
  varela: o(
    "Felipe Varela.JPG",
    "Autor desconocido",
    "Felipe Varela",
    "hacia 1865",
  ),
  "solano-lopez": o(
    "F. Solano Lopez.jpg",
    "Carlos Descalzo e Hijos",
    "Francisco Solano López",
    "hacia 1862",
  ),
  "candido-santa-lucia": o(
    "Pasaje del río Santa Lucía.jpg",
    "Cándido López",
    "Pasaje del río Santa Lucía",
    "hacia 1880",
  ),
  "candido-curupayti": o(
    "Trinchera de Curupaytí - Cándido López, 1899.jpg",
    "Cándido López",
    "Trinchera de Curupaytí",
    "1899",
  ),
  "asuncion-ocupada": o(
    "PARAGUAY. — La ville de l'Assomption occupée par l'armée alliée.jpeg",
    "Autor desconocido",
    "Asunción ocupada por los aliados",
    "1869",
  ),
  "soldado-paraguayo": o(
    "Brazilian officer and Paraguayan soldier.jpg",
    "Autor desconocido",
    "Oficial brasileño y soldado paraguayo",
    "hacia 1866",
  ),
  "blanes-paraguaya": o(
    "Juan Manuel Blanes - La Paraguaya.png",
    "Juan Manuel Blanes",
    "La Paraguaya",
    "hacia 1879",
  ),
  "page-san-jose": o(
    "San José, the estancia of Urquiza.jpg",
    "En el libro de Thomas Jefferson Page",
    "San José, la estancia de Urquiza",
    "1859",
  ),
  "lopez-jordan": o(
    "Ricardo López Jordán hijo.jpg",
    "Autor desconocido",
    "Ricardo López Jordán",
    "siglo XIX",
  ),
  "blanes-palenque": o(
    "Dos gauchos en el palenque, sin marco.jpg",
    "Juan Manuel Blanes",
    "Dos gauchos en el palenque",
    "1878",
  ),
  "morel-cacique": o(
    "Cacique Pampa y su mujer - Carlos Morel.jpg",
    "Carlos Morel",
    "Cacique pampa y su mujer",
    "siglo XIX",
  ),
  "valle-malon": o(
    "Ángel DELLA Valle - La vuelta del malón - Google Art Project (cropped).jpg",
    "Ángel Della Valle",
    "La vuelta del malón",
    "1892",
  ),
  "palliere-pulperia": o(
    "Pulpería de campaña - Buenos Aires, según Pallière.tif",
    "Juan León Pallière",
    "Pulpería de campaña",
    "1858",
  ),
  "blanes-rio-negro": o(
    "Blanes - La revista de Río Negro, 25 de Mayo de 1879.jpg",
    "Juan Manuel Blanes",
    "La revista de Río Negro",
    "1896",
  ),
  "pozzo-campania": o(
    "Campaña del Desierto 1879.JPG",
    "Antonio Pozzo",
    "Campaña del Desierto",
    "1879",
  ),
  pincen: o(
    "Cacique Pincén.jpg",
    "Antonio Pozzo",
    "El cacique Pincén, prisionero",
    "1878",
  ),
  "dulin-pajaro": o(
    'Museo del Bicentenario - "Buenos Aires a vista de pájaro".jpg',
    "Jean Désiré Dulin",
    "Buenos Aires a vista de pájaro",
    "hacia 1865",
  ),
  "clerice-corrales": o(
    "Bataille du 21 juin. — Attaque, par les troupes nationales, des hauteurs des Corrales (abattoirs), défendues par la garde nationale de Buénos-Ayres.jpg",
    "Clérice",
    "Ataque a los altos de los Corrales",
    "1880",
  ),
  roca: o(
    "General Julio A. Roca.jpg",
    "Autor desconocido",
    "Julio Argentino Roca",
    "hacia 1878",
  ),
  "tranvia-inmigrantes": o(
    "Buenos Aires - Retiro - Tranvía de Inmigrantes.jpg",
    "Autor desconocido",
    "Tranvía de inmigrantes en Retiro",
    "1912",
  ),
  "ibanez-inmigrantes": o(
    "Argentina y sus grandezas (Vicente Blasco Ibáñez) (page 31 crop).jpg",
    "En el libro de Vicente Blasco Ibáñez",
    "Argentina y sus grandezas",
    "1910",
  ),
  "manifestacion-salta": o(
    "Manifestación radical en pro del voto secreto en Salta, 1905.png",
    "Fray Mocho",
    "Manifestación por el voto secreto en Salta",
    "1905",
  ),
  "elecciones-1916": o(
    "Yrigoyen en coche presidencial 1916.jpg",
    "Autor desconocido",
    "Yrigoyen en el coche presidencial",
    "1916",
  ),
  "aviones-1930": o(
    "Aviones del bando golpista sobrevolando Buenos Aires el 6 de septiembre de 1930.png",
    "Plus Ultra",
    "Aviones del bando golpista sobre Buenos Aires",
    "1930",
  ),
  "disolucion-1930": o(
    "Disolución del Congreso tras el golpe de Estado de Uriburu.png",
    "Plus Ultra",
    "Disolución del Congreso",
    "1930",
  ),
  "pies-fuente": o(
    "Archivo General de la Nación Argentina 1945 Buenos Aires Plaza de Mayo el 17 de octubre, pies en el agua.jpg",
    "Autor desconocido",
    "Plaza de Mayo, 17 de octubre",
    "1945",
  ),
  "afiche-lealtad": o(
    "Afiche primer aniversario del Día de la Lealtad.jpg",
    "Autor desconocido",
    "Afiche del Día de la Lealtad",
    "1946",
  ),
  "bombardeo-1955": o(
    "Bombardeo de Plaza de Mayo vista.jpg",
    "José Elías Sánchez",
    "Bombardeo de Plaza de Mayo",
    "1955",
  ),
  "esma-columnas": o(
    "Espacio Memoria y DDHH - Edificio Cuatro Columnas 2.JPG",
    "Espacio Memoria y Derechos Humanos",
    "La Escuela de Mecánica de la Armada",
    "2013",
    { licencia: "CC BY-SA 3.0" },
  ),
  "esma-fachada": o(
    "Sótano Casino ESMA 2.JPG",
    "Lahi",
    "El sótano del Casino de Oficiales de la ESMA",
    "2013",
    { licencia: "CC BY-SA 3.0" },
  ),
  paniuelo: o(
    "Museo del Bicentenario - Pañuelo de las Madres de Plaza de Mayo.jpg",
    "Museo del Bicentenario",
    "Pañuelo de las Madres de Plaza de Mayo",
    "2011",
    { licencia: "CC BY-SA 3.0" },
  ),
  "bellin-malvinas": o(
    "Falkland Islands map 1771 by Bellin.jpg",
    "Jacques-Nicolas Bellin",
    "Carta de las islas Malvinas",
    "1771",
  ),
  darwin: o(
    "Cementerio Argentino de Puerto Darwin.jpg",
    "Tomás Terroba",
    "Cementerio argentino de Darwin",
    "2007",
    { licencia: "CC BY-SA 3.0" },
  ),
  "banda-baston": o(
    "Banda y bastón Raúl Alfonsín.jpg",
    "Roberto Fiadone",
    "Banda y bastón presidenciales de Raúl Alfonsín",
    "2011",
    { licencia: "CC BY-SA 3.0" },
  ),
  congreso: o(
    "Congreso Nacional Buenos Aires.jpg",
    "Jacobo Tarrío",
    "El Congreso de la Nación",
    "2008",
    { licencia: "CC BY 2.0" },
  ),
};
