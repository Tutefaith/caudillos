// La historia que cuenta la crónica: treinta y ocho capítulos, del Virreinato
// a 1983. Este archivo se baja recién cuando se abre el libro.
//
// Los textos se escriben para leerlos en voz alta: números y años en letras,
// frases que se puedan respirar. Cada fecha, cada nombre y cada cita están
// revisados contra las fuentes que lista docs/historia.md; si se cambia un
// texto hay que volver a correr tools/narrar.mjs.
//
// `dia` es el día de temporada en que empieza el capítulo. La misma tabla está
// en reglas/mundo.blood (operaciones 70 a 74), que es la que manda;
// tests/capitulos.test.js revisa que coincidan. Los del epílogo no tienen día:
// se abren todos juntos cuando termina la temporada.
//
// Cada página nombra la obra que la ilustra y, si hace falta, el recorte:
// [x, y, ancho, alto] en partes de uno. tools/laminas.mjs arma las imágenes.

export const CAPITULOS = [
  {
    id: "virreinato",
    titulo: "El Virreinato",
    fecha: [1776, 8, 1],
    epoca: "1776",
    lugar: "Buenos Aires",
    dia: 0,
    paginas: [
      {
        obra: "vidal-fuerte",
        texto:
          "Antes de todo esto, Buenos Aires era una ciudad chata y pobre, al borde de un río ancho y marrón. Vivía de los cueros, de las mulas y del contrabando. El rey de España quedaba a meses de barco.",
      },
      {
        obra: "lastarria-mapa",
        luz: 1.24,
        texto:
          "En mil setecientos setenta y seis, ese rey la hizo capital de un virreinato enorme. Le tocaban el Paraguay, la Banda Oriental, el Tucumán, Cuyo y el Alto Perú, con la plata de Potosí, que sacaban quechuas y aymaras obligados a trabajar por turnos.",
      },
      {
        obra: "bacle-tortas",
        texto:
          "En los mismos barcos que traían géneros llegaban personas esclavizadas. Dos años después, casi una de cada tres personas de la ciudad era africana o descendía de africanos. Y pasando el río Salado, la tierra seguía siendo de los pueblos que la habitaban desde mucho antes.",
      },
    ],
  },
  {
    id: "invasiones",
    titulo: "Las invasiones inglesas",
    fecha: [1806, 6, 27],
    epoca: "1806 y 1807",
    lugar: "Buenos Aires",
    dia: 0,
    paginas: [
      {
        obra: "beechey-beresford",
        texto:
          "En junio de mil ochocientos seis, más de mil quinientos soldados británicos bajaron en la playa de Quilmes. A los dos días la ciudad era de ellos. El virrey Sobremonte se había ido para Córdoba, y en el Fuerte flameaba una bandera ajena.",
      },
      {
        obra: "liniers",
        texto:
          "Santiago de Liniers cruzó el río desde la Banda Oriental con una tropa chica. Se le fueron sumando vecinos, y el doce de agosto el general inglés se rindió. Enseguida se armaron milicias: criollos, españoles, pardos, morenos.",
      },
      {
        obra: "martinez-ataque",
        texto:
          "Al año siguiente volvieron, muchos más. Entraron en columnas por calles angostas, y les tiraron desde las azoteas. Del aceite hirviendo habla la leyenda; de los fusiles hablan los partes. Buenos Aires había aprendido dos cosas: que podía defenderse sola, y que a un virrey se lo podía cambiar.",
      },
    ],
  },
  {
    id: "mayo",
    titulo: "Mayo",
    fecha: [1810, 5, 25],
    epoca: "25 de mayo de 1810",
    lugar: "Buenos Aires",
    dia: 0,
    paginas: [
      {
        obra: "goya-fernando",
        texto:
          "En mayo de mil ochocientos diez, un barco trajo la noticia: en España había caído el último gobierno que hablaba por el rey. Fernando Séptimo estaba preso de Napoleón. ¿A quién había que obedecer, entonces?",
      },
      {
        obra: "blanes-cabildo",
        texto:
          "El veintidós se juntaron en el Cabildo los vecinos principales. Unos querían que el virrey siguiera. Juan José Castelli contestó que, sin rey, el poder volvía al pueblo. En los cuarteles, las milicias ya habían elegido de qué lado estaban.",
      },
      {
        obra: "fortuny-mayo",
        texto:
          "El viernes veinticinco juró la Primera Junta. Cornelio Saavedra la presidía; Mariano Moreno y Juan José Paso eran los secretarios. Juraron en nombre del rey Fernando. Nadie sabía qué país empezaba, ni hasta dónde llegaba. Averiguarlo iba a costar setenta años de guerra.",
      },
    ],
  },
  {
    id: "alto-peru",
    titulo: "La revolución sale al camino",
    fecha: [1810, 11, 7],
    epoca: "1810 y 1811",
    lugar: "Suipacha, Alto Perú",
    dia: 3,
    paginas: [
      {
        obra: "rivera-moreno",
        texto:
          "La Junta tenía una ciudad y decía gobernar un virreinato. Al resto había que convencerlo, y mandaron un ejército. En Córdoba se alzó por el rey Santiago de Liniers, el héroe de las invasiones. La Junta lo hizo fusilar.",
      },
      {
        obra: "grondona-suipacha",
        texto:
          "En noviembre, la tropa ganó en Suipacha y entró al Alto Perú. En las ruinas de Tiahuanaco, Castelli les anunció a los pueblos indígenas que eran iguales a los demás. Un mes después, junto al lago Titicaca, el ejército se deshizo en Huaqui.",
      },
      {
        obra: "ibanez-mapa",
        recorte: [0.03, 0.04, 0.94, 0.93],
        texto:
          "Al Paraguay fue Manuel Belgrano, un abogado al que le dieron una tropa. Lo vencieron en Paraguarí y en Tacuarí. A los dos meses, los paraguayos hicieron su propia revolución: ni con el rey, ni con Buenos Aires. El virreinato ya se estaba partiendo.",
      },
    ],
  },
  {
    id: "exodo",
    titulo: "El Éxodo Jujeño",
    fecha: [1812, 8, 23],
    epoca: "23 de agosto de 1812",
    lugar: "Jujuy",
    dia: 6,
    paginas: [
      {
        obra: "carbonnier-belgrano",
        texto:
          "En febrero de mil ochocientos doce, a orillas del Paraná, Belgrano levantó una bandera celeste y blanca. El gobierno le ordenó que la guardara. Y a él lo mandó al norte, con un ejército enfermo, mal armado y sin paga.",
      },
      {
        obra: "morel-carretas",
        texto:
          "Los realistas bajaban del Alto Perú. Belgrano mandó dejarles la tierra pelada; el que no obedeciera sería un traidor. El veintitrés de agosto Jujuy se puso en marcha: familias enteras, a pie y en carretas, con la hacienda por delante. Lo que no se podía llevar, se quemaba.",
      },
      {
        obra: "fortuny-tucuman",
        texto:
          "Tenía orden de seguir hasta Córdoba. En Tucumán la gente le pidió que no los dejara, y él desobedeció. Ganó ahí, en septiembre, y volvió a ganar en Salta, en febrero. El norte se sostuvo gracias a los que habían dejado todo.",
      },
    ],
  },
  {
    id: "san-lorenzo",
    titulo: "San Lorenzo y la Asamblea",
    fecha: [1813, 2, 3],
    epoca: "3 de febrero de 1813",
    lugar: "San Lorenzo, Santa Fe",
    dia: 9,
    paginas: [
      {
        obra: "san-martin-1828",
        texto:
          "José de San Martín había nacido en Yapeyú y se había hecho soldado en España. Volvió en mil ochocientos doce, y armó sus granaderos a caballo. En febrero los escondió detrás del convento de San Lorenzo, a esperar que desembarcaran los realistas.",
      },
      {
        obra: "villanueva-san-lorenzo",
        texto:
          "El combate duró un cuarto de hora. Le mataron el caballo y quedó apretado. Lo salvaron dos de los suyos: el puntano Baigorria y el correntino Juan Bautista Cabral, hijo de una mujer esclavizada. Cabral murió ahí.",
      },
      {
        obra: "bacle-morenos",
        texto:
          "Ese mismo verano, en Buenos Aires, una Asamblea declaró libres a los hijos que nacieran de madres esclavas, y confirmó el fin de los tributos y del trabajo forzado de los indígenas. La esclavitud quedó en pie. A muchos hombres les ofrecieron la libertad a cambio de ir a la guerra.",
      },
    ],
  },
  {
    id: "artigas",
    titulo: "Artigas y los Pueblos Libres",
    fecha: [1815, 6, 29],
    epoca: "1811 a 1815",
    lugar: "Concepción del Uruguay",
    dia: 12,
    paginas: [
      {
        obra: "magarinos-exodo",
        texto:
          "En la Banda Oriental mandaba José Artigas. Cuando Buenos Aires pactó con los realistas de Montevideo, miles de familias cargaron lo que pudieron y se fueron con él, al otro lado del río Uruguay. A esa marcha la llamaron la redota: la derrota.",
      },
      {
        obra: "blanes-artigas",
        texto:
          "Artigas quería independencia, y provincias iguales entre sí, con la capital en cualquier parte menos en Buenos Aires. El gobierno puso precio a su cabeza. En mil ochocientos quince ya lo seguían Entre Ríos, Corrientes, Santa Fe, las Misiones y, por un tiempo, Córdoba.",
      },
      {
        obra: "viale-artigas",
        texto:
          "Mandó repartir las tierras de los enemigos de la revolución, y dejó escrito para quiénes: «que los más infelices serán los más privilegiados». Los negros libres, los zambos, los indios, los criollos pobres. En las dos orillas, más de un hacendado tomó nota.",
      },
    ],
  },
  {
    id: "tucuman",
    titulo: "La independencia",
    fecha: [1816, 7, 9],
    epoca: "9 de julio de 1816",
    lugar: "San Miguel de Tucumán",
    dia: 15,
    paginas: [
      {
        obra: "paganelli-casa",
        texto:
          "A principios de mil ochocientos dieciséis, todo salía mal. El rey Fernando había vuelto al trono, Chile estaba perdido y el Ejército del Norte venía deshecho de Sipe-Sipe. Justo entonces se reunió un congreso en Tucumán, en la casa de doña Francisca Bazán de Laguna.",
      },
      {
        obra: "fortuny-congreso",
        texto:
          "El martes nueve de julio, los diputados declararon la independencia. Diez días más tarde agregaron unas palabras, por las dudas: libres del rey de España, «y de toda otra dominación extranjera». El acta se imprimió en castellano, en quechua y en aymara.",
      },
      {
        obra: "vidal-plaza",
        texto:
          "Faltaba gente. La Banda Oriental, Entre Ríos, Corrientes y Santa Fe no mandaron diputados: iban con Artigas. Y quedó sin respuesta la pregunta más difícil. Eran un país libre. ¿Cómo se gobernaba, y desde dónde?",
      },
    ],
  },
  {
    id: "andes",
    titulo: "El cruce de los Andes",
    fecha: [1817, 2, 12],
    epoca: "12 de febrero de 1817",
    lugar: "Chacabuco, Chile",
    dia: 18,
    paginas: [
      {
        obra: "bouchet-ejercito",
        texto:
          "San Martín gobernaba Cuyo, y su plan necesitaba a Cuyo entero. La provincia puso hombres, mulas, ponchos, cueros y plata. Una parte la dio con ganas; otra, por decreto. Había que cruzar la cordillera y, del otro lado, pelear.",
      },
      {
        obra: "prades-cruce",
        texto:
          "En enero de mil ochocientos diecisiete salieron más de cinco mil, por seis pasos distintos. Llevaban charqui, y ajo y cebolla para el mal de altura. De unas diez mil mulas, llegó menos de la mitad.",
      },
      {
        obra: "rugendas-maipu",
        texto:
          "El doce de febrero ganaron en Chacabuco, y al año siguiente en Maipú. Buena parte de los infantes habían sido esclavos, y pelearon por una libertad que muchos no llegaron a usar. Chile era libre. Quedaban el mar, y Lima.",
      },
    ],
  },
  {
    id: "anio-veinte",
    titulo: "Cepeda y el año veinte",
    fecha: [1820, 2, 1],
    epoca: "1 de febrero de 1820",
    lugar: "Cañada de Cepeda",
    dia: 21,
    paginas: [
      {
        obra: "morel-gaucha",
        recorte: [0.02, 0.04, 0.96, 0.92],
        texto:
          "Un congreso reunido en Buenos Aires escribió una Constitución que juntaba todo el poder en el centro. Las provincias la rechazaron. El gobierno llamó al Ejército del Norte para someterlas, y la tropa se plantó en Arequito: no quería pelear contra paisanos.",
      },
      {
        obra: "pellegrini-lopez",
        texto:
          "El primero de febrero de mil ochocientos veinte, Estanislao López, de Santa Fe, y Francisco Ramírez, de Entre Ríos, cargaron en Cepeda. La llaman la batalla de los diez minutos. Cayeron el Director y el Congreso. Cuenta la tradición que ataron los caballos a la reja de la Pirámide de Mayo.",
      },
      {
        obra: "demersay-artigas",
        texto:
          "Desde entonces no hubo gobierno nacional. Cada provincia quedó con su caudillo, y Buenos Aires con la aduana. Artigas, vencido por los portugueses y después por el propio Ramírez, se fue al Paraguay. No volvió nunca.",
      },
    ],
  },
  {
    id: "guemes",
    titulo: "Güemes",
    fecha: [1821, 6, 17],
    epoca: "17 de junio de 1821",
    lugar: "Cañada de la Horqueta, Salta",
    dia: 24,
    paginas: [
      {
        obra: "azurduy",
        texto:
          "En Salta la guerra era de sorpresas. Martín Miguel de Güemes y sus gauchos salían del monte, golpeaban y desaparecían. Con él anduvo Juana Azurduy, que en el Alto Perú había cargado al frente de su propia tropa y lo había perdido casi todo.",
      },
      {
        obra: "vidal-soldado",
        texto:
          "Güemes dispuso que sus gauchos, mientras pelearan, no pagaran arriendo. Los ricos de la ciudad, que ponían la plata, no se lo perdonaron. En junio de mil ochocientos veintiuno, una partida realista entró a Salta de noche, con ayuda de adentro.",
      },
      {
        obra: "alice-guemes",
        texto:
          "Una bala lo alcanzó a caballo. Llegó a salir de la ciudad, y aguantó diez días en el monte. Tenía treinta y seis años. En esas semanas, San Martín estaba a las puertas de Lima. La espalda se la había cuidado Güemes.",
      },
    ],
  },
  {
    id: "rivadavia",
    titulo: "Rivadavia",
    fecha: [1826, 2, 8],
    epoca: "8 de febrero de 1826",
    lugar: "Buenos Aires",
    dia: 27,
    paginas: [
      {
        obra: "rivadavia",
        texto:
          "Bernardino Rivadavia quería un país como los de Europa, y lo quería ya. Siendo ministro en Buenos Aires, fundó la universidad. En esos años también se le pidió a Londres un millón de libras. Se terminaron de pagar ochenta años después.",
      },
      {
        obra: "pellegrini-cabildo",
        texto:
          "En febrero de mil ochocientos veintiséis, un congreso lo hizo presidente: el primero. Le sacó a la provincia su ciudad y su puerto, y tuvo en contra a los estancieros. Sostuvo una Constitución con todo el poder en el centro, y tuvo en contra al interior.",
      },
      {
        obra: "bacle-quiroga",
        texto:
          "En La Rioja, Facundo Quiroga alzó una bandera que decía «Religión o Muerte». De un lado quedaron los unitarios; del otro, los federales. Rivadavia duró un año y medio. Después de él, el país pasó más de veinticinco años sin presidente.",
      },
    ],
  },
  {
    id: "brasil",
    titulo: "La guerra con el Brasil",
    fecha: [1827, 2, 20],
    epoca: "20 de febrero de 1827",
    lugar: "Ituzaingó",
    dia: 30,
    paginas: [
      {
        obra: "blanes-orientales",
        texto:
          "La Banda Oriental estaba en manos del Imperio del Brasil. En mil ochocientos veinticinco cruzó el río Juan Antonio Lavalleja, con los que la historia llama los Treinta y Tres Orientales. El campo se levantó con ellos, y el Imperio declaró la guerra.",
      },
      {
        obra: "murature-juncal",
        texto:
          "Guillermo Brown, marino irlandés, salió a pelear el bloqueo con los barcos que pudo juntar. En tierra, el ejército de Carlos de Alvear ganó en Ituzaingó, en febrero de mil ochocientos veintisiete. Se ganaban batallas, y no había plata para ganar la guerra.",
      },
      {
        obra: "morel-partir",
        recorte: [0.15, 0.16, 0.71, 0.66],
        texto:
          "Muchos soldados iban a la fuerza, sacados del rancho por la leva. Al final medió Inglaterra. En agosto de mil ochocientos veintiocho se firmó la paz, y la Banda Oriental no quedó para ninguno: nacía la República Oriental del Uruguay.",
      },
    ],
  },
  {
    id: "dorrego",
    titulo: "Dorrego y Lavalle",
    fecha: [1828, 12, 13],
    epoca: "13 de diciembre de 1828",
    lugar: "Navarro, Buenos Aires",
    dia: 33,
    paginas: [
      {
        obra: "lavalle",
        texto:
          "Manuel Dorrego, federal, gobernaba Buenos Aires y había firmado la paz con el Brasil. Los oficiales volvieron convencidos de que les habían regalado el triunfo. El primero de diciembre de mil ochocientos veintiocho, el general Juan Lavalle lo volteó.",
      },
      {
        obra: "coppini-dorrego",
        texto:
          "Lo alcanzaron cerca de Navarro. Los amigos unitarios le escribieron a Lavalle pidiéndole la cabeza del gobernador. El trece de diciembre, sin juicio, a Dorrego le dieron una hora. «Ignoro por qué», le escribió a su mujer, Ángela Baudrix.",
      },
      {
        obra: "bacle-traslado",
        texto:
          "Lo fusilaron ese mismo día, y desde entonces cada muerto pidió otro. El campo se levantó contra Lavalle. Al frente apareció un estanciero que sabía mandar, y al que los peones seguían: Juan Manuel de Rosas. Al año siguiente ya era gobernador.",
      },
    ],
  },
  {
    id: "paz-quiroga",
    titulo: "Paz y Quiroga",
    fecha: [1830, 2, 25],
    epoca: "1829 y 1830",
    lugar: "Oncativo, Córdoba",
    dia: 36,
    paginas: [
      {
        obra: "paz",
        texto:
          "El general José María Paz era cordobés, unitario, y peleaba como quien juega al ajedrez. Tenía el brazo derecho inútil desde la guerra del norte: lo llamaban el Manco. Con un ejército chico volvió del Brasil y tomó Córdoba.",
      },
      {
        obra: "morel-combate",
        texto:
          "A Facundo Quiroga, riojano y federal, le decían el Tigre de los Llanos. Los suyos juraban que adivinaba el pensamiento. Se cruzaron en La Tablada, dos días enteros, y otra vez en Oncativo, en febrero de mil ochocientos treinta. Las dos veces ganó Paz.",
      },
      {
        obra: "morel-carga",
        texto:
          "Después de las batallas se fusilaba a los prisioneros. Lo hicieron los unos y lo hicieron los otros. Nueve provincias quedaron con Paz, en una Liga del Interior. Enfrente estaban el litoral y Buenos Aires. Eran dos países, y los dos estaban armados.",
      },
    ],
  },
  {
    id: "pacto",
    titulo: "El Pacto Federal",
    fecha: [1831, 1, 4],
    epoca: "4 de enero de 1831",
    lugar: "Santa Fe",
    dia: 39,
    paginas: [
      {
        obra: "morel-partida",
        recorte: [0.07, 0.07, 0.86, 0.56],
        texto:
          "El cuatro de enero de mil ochocientos treinta y uno, Buenos Aires, Santa Fe y Entre Ríos firmaron el Pacto Federal. Corrientes se sumó más tarde. Prometían defenderse juntas y, cuando hubiera paz, sentarse a organizar el país.",
      },
      {
        obra: "fortuny-captura",
        texto:
          "En mayo, el general Paz se adelantó con poca gente a mirar el frente, y se topó con una partida federal. Un tiro de bolas le trabó las patas al caballo. Así cayó preso el mejor general de los unitarios. En noviembre, en Tucumán, Quiroga deshizo lo que quedaba de su ejército.",
      },
      {
        obra: "vidal-aduana",
        texto:
          "Habían ganado los federales. Corrientes pidió entonces lo prometido: un congreso, y que la plata de la aduana se repartiera. Rosas contestó que todavía no, que las provincias no estaban listas. Ese todavía no iba a durar veinte años.",
      },
    ],
  },
  {
    id: "barranca-yaco",
    titulo: "Barranca Yaco",
    fecha: [1835, 2, 16],
    epoca: "16 de febrero de 1835",
    lugar: "Barranca Yaco, Córdoba",
    dia: 42,
    paginas: [
      {
        obra: "vidal-coche",
        texto:
          "Facundo Quiroga vivía ahora en Buenos Aires, enfermo de reuma. A fines de mil ochocientos treinta y cuatro lo mandaron al norte, a calmar una pelea entre gobernadores. En el camino le avisaron que lo iban a matar.",
      },
      {
        obra: "descalzi-barranca",
        texto:
          "Volvió por el mismo camino. El dieciséis de febrero, en Barranca Yaco, Córdoba, una partida le cerró el paso a la galera. Quiroga se asomó a preguntar quién mandaba, y le tiraron a la cara. Mataron también a los que iban con él.",
      },
      {
        obra: "bacle-reinafe",
        texto:
          "Fusilaron a Santos Pérez, el capitán de la partida, y a dos de los hermanos Reinafé, que gobernaban Córdoba. Quién más lo sabía se discute todavía. Con el país espantado, la Legislatura porteña le dio a Rosas la suma del poder público, por el tiempo que él creyera necesario.",
      },
    ],
  },
  {
    id: "bloqueo",
    titulo: "El bloqueo francés",
    fecha: [1838, 3, 28],
    epoca: "1838 a 1840",
    lugar: "Río de la Plata",
    dia: 45,
    paginas: [
      {
        obra: "hastrel-martin-garcia",
        texto:
          "En marzo de mil ochocientos treinta y ocho, una escuadra francesa cerró el río. Francia pedía para su gente el mismo trato que tenían los ingleses; entre otras cosas, no servir en la milicia. Rosas se negó a negociar con los cañones a la vista.",
      },
      {
        obra: "blanes-pago-largo",
        texto:
          "Sin barcos no había aduana, y sin aduana no había sueldos. Corrientes se alzó contra Rosas y la aplastaron en Pago Largo. Murió su gobernador, Berón de Astrada, y degollaron a cientos de prisioneros. Al sur de Buenos Aires se levantaron los estancieros, y también perdieron.",
      },
      {
        obra: "hastrel-azoteas",
        texto:
          "En Montevideo, muchos unitarios desterrados habían apostado a los franceses. En octubre de mil ochocientos cuarenta, Francia arregló con Rosas y levantó el bloqueo. Los que contaban con ella se quedaron solos.",
      },
    ],
  },
  {
    id: "mazorca",
    titulo: "Rosas y la Mazorca",
    fecha: [1840, 10, 1],
    epoca: "1840 a 1842",
    lugar: "Buenos Aires",
    dia: 48,
    paginas: [
      {
        obra: "plot-morenos",
        texto:
          "En la Buenos Aires de Rosas se usaba rojo: la divisa en el pecho, los moños, las puertas. Los papeles públicos empezaban pidiendo la muerte de los salvajes unitarios. Para mucha gente del campo, y para muchos negros de la ciudad, aquel era el primer gobierno que los miraba.",
      },
      {
        obra: "monvoisin-rosas",
        texto:
          "Para otros fue el miedo. La Mazorca, brazo armado de los adictos al gobierno, entraba de noche en las casas. En octubre de mil ochocientos cuarenta, y otra vez en abril del cuarenta y dos, amanecieron degollados en las calles. El que pudo se fue.",
      },
      {
        obra: "hastrel-soldado",
        texto:
          "Los dos bandos degollaban prisioneros. Lavalle, que había invadido con apoyo francés, retrocedió hasta Jujuy, y lo mató un tiro. Sus hombres cargaron el cuerpo hasta Potosí, en Bolivia, para que nadie le cortara la cabeza.",
      },
    ],
  },
  {
    id: "guerra-grande",
    titulo: "La Guerra Grande",
    fecha: [1843, 2, 16],
    epoca: "1843 a 1851",
    lugar: "Montevideo",
    dia: 51,
    paginas: [
      {
        obra: "blanes-cerro",
        texto:
          "La pelea cruzó el río. En el Uruguay, los blancos de Manuel Oribe iban con Rosas, y los colorados de Fructuoso Rivera con los unitarios. Oribe ganó en Arroyo Grande y, en febrero de mil ochocientos cuarenta y tres, puso sitio a Montevideo.",
      },
      {
        obra: "plano-sitio",
        texto:
          "El sitio duró más de ocho años. La defensa la organizó el general Paz, que se le había escapado a Rosas. Pelearon legiones de franceses y de italianos; a estos los mandaba Giuseppe Garibaldi. El gobierno abolió la esclavitud, y a los libertos los puso en las filas.",
      },
      {
        obra: "doumic-oribe",
        texto:
          "En la ciudad había más extranjeros que orientales. Muy cerca, en el Cerrito, Oribe tenía su propio gobierno, con sus leyes y su puerto. Alejandro Dumas llamó a Montevideo la nueva Troya. Adentro y afuera eran vecinos.",
      },
    ],
  },
  {
    id: "obligado",
    titulo: "La Vuelta de Obligado",
    fecha: [1845, 11, 20],
    epoca: "20 de noviembre de 1845",
    lugar: "Río Paraná",
    dia: 54,
    paginas: [
      {
        obra: "barry-obligado",
        texto:
          "Inglaterra y Francia querían comerciar río arriba sin pedirle permiso a Rosas. En noviembre de mil ochocientos cuarenta y cinco su escuadra entró en el Paraná, con los mejores cañones de la época. Detrás venía un convoy de barcos mercantes.",
      },
      {
        obra: "bicentenario-obligado",
        texto:
          "Donde el río se angosta y dobla, Lucio Mansilla cruzó tres cadenas sobre veinticuatro lanchones, y puso sus baterías en la barranca. El día veinte resistieron más de siete horas, hasta quedarse sin munición. Entonces la escuadra cortó las cadenas y pasó.",
      },
      {
        obra: "san-martin-1848",
        texto:
          "Pasó, y el negocio fue malo; a la vuelta la tirotearon desde las barrancas. Unos años después, las dos potencias firmaron que la navegación del Paraná era asunto de la Confederación. San Martín, viejo y en Francia, ya había dejado escrito que su sable fuera para Rosas.",
      },
    ],
  },
  {
    id: "caseros",
    titulo: "Caseros",
    fecha: [1852, 2, 3],
    epoca: "3 de febrero de 1852",
    lugar: "Caseros, Buenos Aires",
    dia: 57,
    paginas: [
      {
        obra: "urquiza-1852",
        texto:
          "Todos los años Rosas ofrecía su renuncia, y todos los años las provincias le rogaban que siguiera. En mayo de mil ochocientos cincuenta y uno, Justo José de Urquiza, gobernador de Entre Ríos y su mejor general, se la aceptó.",
      },
      {
        obra: "paso-parana",
        texto:
          "Se juntaron entrerrianos, correntinos, orientales, unitarios del destierro y el Imperio del Brasil. El Ejército Grande cruzó el Paraná con los caballos a nado. El tres de febrero hubo frente a frente, en Caseros, casi cincuenta mil soldados. A la tarde ya había terminado.",
      },
      {
        obra: "penuti-caseros",
        texto:
          "Rosas escribió su renuncia y se embarcó hacia Inglaterra. Allá murió, veinticinco años después. La consigna de Urquiza era que no hubiera ni vencedores ni vencidos; igual hubo fusilados. Y Buenos Aires empezó enseguida a desconfiar del que había ganado.",
      },
    ],
  },
  {
    id: "constitucion",
    titulo: "La Constitución",
    fecha: [1853, 5, 1],
    epoca: "1 de mayo de 1853",
    lugar: "Santa Fe",
    dia: 60,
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
    titulo: "Cepeda y Pavón",
    fecha: [1861, 9, 17],
    epoca: "1859 y 1861",
    lugar: "Arroyo Pavón, Santa Fe",
    dia: 63,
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
    titulo: "El Chacho y Varela",
    fecha: [1863, 11, 12],
    epoca: "1863 a 1867",
    lugar: "Olta, La Rioja",
    dia: 66,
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
    titulo: "La Triple Alianza",
    fecha: [1865, 5, 1],
    epoca: "1865 y 1866",
    lugar: "Curupaytí, Paraguay",
    dia: 69,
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
    titulo: "Cerro Corá",
    fecha: [1870, 3, 1],
    epoca: "1869 y 1870",
    lugar: "Cerro Corá, Paraguay",
    dia: 72,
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
    titulo: "López Jordán",
    fecha: [1870, 4, 11],
    epoca: "1870 a 1876",
    lugar: "Palacio San José, Entre Ríos",
    dia: 75,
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
    titulo: "La frontera",
    fecha: [1872, 3, 1],
    epoca: "Marzo de 1872",
    lugar: "San Carlos, Buenos Aires",
    dia: 78,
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
    titulo: "La Campaña del Desierto",
    fecha: [1879, 5, 25],
    epoca: "1878 a 1885",
    lugar: "Choele Choel, Río Negro",
    dia: 81,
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
    titulo: "Ochenta",
    fecha: [1880, 9, 20],
    epoca: "1880",
    lugar: "Buenos Aires",
    dia: 86,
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
    titulo: "Los barcos",
    fecha: [1889, 1, 1],
    epoca: "1880 a 1914",
    lugar: "Puerto de Buenos Aires",
    epilogo: true,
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
    titulo: "El voto",
    fecha: [1912, 2, 13],
    epoca: "1912 a 1951",
    lugar: "Buenos Aires",
    epilogo: true,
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
    titulo: "El primer golpe",
    fecha: [1930, 9, 6],
    epoca: "6 de septiembre de 1930",
    lugar: "Buenos Aires",
    epilogo: true,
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
    titulo: "El peronismo",
    fecha: [1945, 10, 17],
    epoca: "1945 a 1955",
    lugar: "Plaza de Mayo",
    epilogo: true,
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
    titulo: "La dictadura",
    fecha: [1976, 3, 24],
    epoca: "1976 a 1983",
    lugar: "Todo el país",
    epilogo: true,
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
    titulo: "Malvinas",
    fecha: [1982, 4, 2],
    epoca: "2 de abril a 14 de junio de 1982",
    lugar: "Islas Malvinas",
    epilogo: true,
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
    titulo: "Volver a votar",
    fecha: [1983, 12, 10],
    epoca: "10 de diciembre de 1983",
    lugar: "Buenos Aires",
    epilogo: true,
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

/** Cuántos capítulos entran en la temporada; los que siguen son el epílogo. */
export const TEMPORADA = CAPITULOS.filter((c) => !c.epilogo).length;

/** Cuántos vienen antes de que empiece la partida: están desde el día cero. */
export const PROLOGO = CAPITULOS.filter((c) => c.dia === 0).length;

const PD = "Dominio público";
const o = (archivo, autor, titulo, fecha, mas = {}) => ({
  archivo,
  autor,
  titulo,
  fecha,
  licencia: PD,
  ...mas,
});

/** Las obras que ilustran el libro. `archivo` es el nombre en Wikimedia Commons. */
export const OBRAS = {
  "vidal-fuerte": o(
    "Fuerte de Buenos Aires, según Vidal.tif",
    "Emeric Essex Vidal",
    "El Fuerte de Buenos Aires",
    "hacia 1817",
  ),
  "lastarria-mapa": o(
    "Mapa del Virreinato del Río de la Plata (Miguel Lastarria, 1804).jpg",
    "Miguel de Lastarria",
    "Mapa del Virreinato del Río de la Plata",
    "1804",
  ),
  "bacle-tortas": o(
    "Bacle, Vendedora de tortas.jpg",
    "César Hipólito Bacle",
    "Vendedora de tortas",
    "hacia 1833",
  ),
  "beechey-beresford": o(
    "William Carr Beresford, Viscount Beresford by Sir William Beechey (2).jpg",
    "William Beechey",
    "William Carr Beresford",
    "hacia 1814",
  ),
  liniers: o(
    "Santiago de Liniers.jpg",
    "Autor desconocido",
    "Santiago de Liniers",
    "siglo XIX",
  ),
  "martinez-ataque": o(
    'Museo del Bicentenario - "Ataque por los ingleses a Buenos Aires".jpg',
    "Madrid Martínez",
    "Ataque por los ingleses a Buenos Aires",
    "1807",
  ),
  "goya-fernando": o(
    "Fernando VII en un campamento, por Goya.jpg",
    "Francisco de Goya",
    "Fernando VII en un campamento",
    "hacia 1815",
  ),
  "blanes-cabildo": o(
    "Cabildo abierto.jpg",
    "Juan Manuel Blanes",
    "Cabildo abierto",
    "siglo XIX",
  ),
  "fortuny-mayo": o(
    "25 de mayo por F. Fortuny.jpg",
    "Francisco Fortuny",
    "25 de mayo",
    "1910",
  ),
  "rivera-moreno": o(
    "Mariano Moreno.jpg",
    "Juan de Dios Rivera",
    "Mariano Moreno",
    "1808",
  ),
  "grondona-suipacha": o(
    "BATALLA DE SUIPACHA, litografía de Nicolás Grondona.jpg",
    "Nicolás Grondona",
    "Batalla de Suipacha",
    "1862",
  ),
  "ibanez-mapa": o(
    "Mapa del plan de operaciones propuesto para recuperar las tierras ocupadas por los portugueses del Brasil en el Virreinato de Buenos Aires durante la Guerra de las Naranjas (1801).jpg",
    "Agustín Ibáñez y Bojons",
    "Mapa de las tierras del Paraguay y el Uruguay",
    "1804",
  ),
  "carbonnier-belgrano": o(
    "Manuel Belgrano.JPG",
    "François Casimir Carbonnier",
    "Manuel Belgrano",
    "1815",
  ),
  "morel-carretas": o(
    "El mercado de carretas en la Plaza Monserrat - Buenos Aires, según Morel.tif",
    "Carlos Morel",
    "El mercado de carretas en la plaza de Monserrat",
    "1840",
  ),
  "fortuny-tucuman": o(
    "Batalla de Tucumán.jpg",
    "Francisco Fortuny",
    "Batalla de Tucumán",
    "fines del siglo XIX",
  ),
  "san-martin-1828": o(
    "José de San Martín (retrato, c.1828).jpg",
    "Autoría discutida",
    "José de San Martín",
    "hacia 1828",
  ),
  "villanueva-san-lorenzo": o(
    "Batalla de San Lorenzo por Villanueva.jpg",
    "Julio Fernández Villanueva",
    "Batalla de San Lorenzo",
    "antes de 1890",
  ),
  "bacle-morenos": o(
    "Afro-Argentines of Buenos Aires, 1800-1900 - from page 35.png",
    "César Hipólito Bacle",
    "Trajes y costumbres de Buenos Aires",
    "hacia 1830",
  ),
  "magarinos-exodo": o(
    "Melchor Mendez Margariños - El Exodo del pueblo oriental.jpg",
    "Melchor Méndez Magariños",
    "El éxodo del pueblo oriental",
    "principios del siglo XX",
  ),
  "blanes-artigas": o(
    "Juan Manuel Blanes - Artigas en la Ciudadela.jpg",
    "Juan Manuel Blanes",
    "Artigas en la puerta de la Ciudadela",
    "1884",
  ),
  "viale-artigas": o(
    "Pedro Blanes Viale - Artigas dictando a su secretario Jose Monterroso.png",
    "Pedro Blanes Viale",
    "Artigas dictando a su secretario José Monterroso",
    "1919",
  ),
  "paganelli-casa": o(
    "Casa de Tucumán.jpg",
    "Ángel Paganelli",
    "La casa de Tucumán",
    "1869",
  ),
  "fortuny-congreso": o(
    "El-Congreso-de-Tucumán-1816-Francisco-Fortuny.jpg",
    "Francisco Fortuny",
    "El Congreso de Tucumán",
    "1910",
  ),
  "vidal-plaza": o(
    "Plaza de buenosaires desde el arco recova vidal.jpg",
    "Emeric Essex Vidal",
    "La plaza de Buenos Aires desde la Recova",
    "1820",
  ),
  "bouchet-ejercito": o(
    "Ejercito de los Andes.jpg",
    "José Bouchet",
    "El Ejército de los Andes",
    "1901",
  ),
  "prades-cruce": o(
    "El cruce de los Andes por el Gral. San Martín.JPG",
    "Julio Vila y Prades",
    "El cruce de los Andes",
    "1909",
  ),
  "rugendas-maipu": o(
    "Battle of Maipu.jpg",
    "Johann Moritz Rugendas",
    "Batalla de Maipú",
    "siglo XIX",
  ),
  "morel-gaucha": o(
    "Caballería Gaucha.jpg",
    "Carlos Morel",
    "Caballería gaucha",
    "siglo XIX",
  ),
  "pellegrini-lopez": o(
    "Estanislao López.JPG",
    "Carlos Enrique Pellegrini",
    "Estanislao López",
    "siglo XIX",
  ),
  "demersay-artigas": o(
    "Artigas-Demersay.jpg",
    "Alfred Demersay",
    "Artigas en el Paraguay",
    "hacia 1847",
  ),
  azurduy: o(
    "Juana Azurduy.jpg",
    "Autor desconocido",
    "Juana Azurduy",
    "siglo XIX",
  ),
  "vidal-soldado": o(
    "Captaz - Escolta - Soldado, según Vidal.tif",
    "Emeric Essex Vidal",
    "Capataz, escolta y soldado",
    "1818",
  ),
  "alice-guemes": o(
    "La muerte de Güemes.jpg",
    "Antonio Alice",
    "La muerte de Güemes",
    "1910",
  ),
  rivadavia: o(
    "Bernardino Rivadavia 2.jpg",
    "Autor desconocido",
    "Bernardino Rivadavia",
    "siglo XIX",
  ),
  "pellegrini-cabildo": o(
    "Cabildo y policía - Buenos Aires, según Pellegrini.tif",
    "Carlos Enrique Pellegrini",
    "El Cabildo y la policía",
    "1829",
  ),
  "bacle-quiroga": o(
    "Quiroga 1831.jpg",
    "César Hipólito Bacle",
    "Facundo Quiroga",
    "1831",
  ),
  "blanes-orientales": o(
    "Juan Manuel Blanes - El Juramento de los Treinta y Tres Orientales.jpg",
    "Juan Manuel Blanes",
    "El juramento de los Treinta y Tres Orientales",
    "1877",
  ),
  "murature-juncal": o(
    "Juncal MuratureJose 1865.png",
    "José Murature",
    "Combate de Juncal",
    "1865",
  ),
  "morel-partir": o(
    "Una hora antes de partir - Carlos Morel.jpg",
    "Carlos Morel",
    "Una hora antes de partir",
    "siglo XIX",
  ),
  lavalle: o("Lavalle.jpg", "Autor desconocido", "Juan Lavalle", "siglo XIX"),
  "coppini-dorrego": o(
    "Fusilamiento de Dorrego.jpg",
    "Fausto Eliseo Coppini",
    "Fusilamiento de Dorrego",
    "1902",
  ),
  "bacle-traslado": o(
    "Traslación del cadáver del exmo Gobernador Dn Manuel Dorrego.jpg",
    "César Hipólito Bacle",
    "Traslado de los restos de Dorrego",
    "1830",
  ),
  paz: o(
    "José María Paz.jpg",
    "Émile Desmaisons",
    "José María Paz",
    "antes de 1854",
  ),
  "morel-combate": o(
    "Combate de caballería en la época de Rosas - Carlos Morel.jpg",
    "Carlos Morel",
    "Combate de caballería en la época de Rosas",
    "hacia 1839",
  ),
  "morel-carga": o(
    "Carga de caballería - Carlos Morel.jpg",
    "Carlos Morel",
    "Carga de caballería",
    "hacia 1839",
  ),
  "morel-partida": o(
    "La partida - Carlos Morel.jpg",
    "Carlos Morel",
    "La partida",
    "siglo XIX",
  ),
  "fortuny-captura": o(
    "Captura general paz.jpg",
    "Francisco Fortuny",
    "Captura del general Paz",
    "fines del siglo XIX",
  ),
  "vidal-aduana": o(
    "Frente a la Aduana - Buenos Aires, según Vidal.tif",
    "Emeric Essex Vidal",
    "Frente a la Aduana",
    "1817",
  ),
  "vidal-coche": o(
    "Coche de postas - Buenos Aires, según Vidal.tif",
    "Emeric Essex Vidal",
    "Coche de postas",
    "1818",
  ),
  "descalzi-barranca": o(
    "Barranca Yaco 2.jpeg",
    "Cayetano Descalzi",
    "Barranca Yaco",
    "siglo XIX",
  ),
  "bacle-reinafe": o(
    "EjecucióndeReinafé.jpg",
    "Litografía de Bacle",
    "Ejecución de los Reinafé",
    "1837",
  ),
  "hastrel-martin-garcia": o(
    "Vista de la Isla Martín García.jpg",
    "Adolphe d'Hastrel",
    "La isla Martín García",
    "1839",
  ),
  "blanes-pago-largo": o(
    "Combate-de-Pago-Largo Blanes.jpg",
    "Juan Manuel Blanes",
    "Combate de Pago Largo",
    "1857",
  ),
  "hastrel-azoteas": o(
    "Adolphe D Hastrel - Azoteas de Montevideo.png",
    "Adolphe d'Hastrel",
    "Azoteas de Montevideo",
    "1840",
  ),
  "plot-morenos": o(
    "Rosas arenga a los morenos.jpg",
    "D. de Plot",
    "Las esclavas de Buenos Aires demuestran ser libres y gratas a su noble libertador",
    "1841",
  ),
  "monvoisin-rosas": o(
    "Retrato de Juan Manuel de Rosas.jpg",
    "Raymond Monvoisin",
    "Juan Manuel de Rosas",
    "1842",
  ),
  "hastrel-soldado": o(
    "Soldado Federal. Litografía coloreada. Adolfo D' Hastrel.jpg",
    "Adolphe d'Hastrel",
    "Soldado federal",
    "mediados del siglo XIX",
  ),
  "blanes-cerro": o(
    "Juan Manuel Blanes - Batalla del Cerro.jpg",
    "Juan Manuel Blanes",
    "Batalla del Cerro",
    "1851",
  ),
  "plano-sitio": o(
    "PlanoMontevideoSitioGrande.JPG",
    "Autor desconocido",
    "Plano de Montevideo sitiada",
    "1843 a 1851",
  ),
  "doumic-oribe": o(
    "Soldados del ejército de Oribe. Sitio de Montevideo, por Doumic, 1844.jpg",
    "Doumic",
    "Soldados del ejército de Oribe",
    "1844",
    { licencia: "CC BY-SA 4.0" },
  ),
  "barry-obligado": o(
    "François Barry Pris des batteries de Ponto Obligado 1846.jpg",
    "François Barry",
    "Toma de las baterías de Punta Obligado",
    "1846",
  ),
  "bicentenario-obligado": o(
    'Museo del Bicentenario - "Combate de la Vuelta de Obligado".jpg',
    "Autor desconocido",
    "Combate de la Vuelta de Obligado",
    "hacia 1850",
  ),
  "san-martin-1848": o(
    "Jose de San Martin-2.png",
    "Autor desconocido",
    "Daguerrotipo de San Martín",
    "1848",
  ),
  "urquiza-1852": o(
    "Le Général Urquiza.jpg",
    "Autor desconocido",
    "El general Urquiza",
    "1852",
  ),
  "paso-parana": o(
    "Passage du Paraná par l'armée d'Urquiza.jpg",
    "Autor desconocido",
    "Paso del Paraná por el ejército de Urquiza",
    "1852",
  ),
  "penuti-caseros": o(
    "Batalla de Caseros, Litografia de Carlo Penuti, ca. 1852.jpg",
    "Carlo Penuti",
    "Batalla de Caseros",
    "hacia 1852",
  ),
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

/** Dónde está la página de Commons de una obra, con su autor y su licencia. */
export const ficha = (obra) =>
  `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(OBRAS[obra].archivo.replaceAll(" ", "_"))}`;

/** El archivo de la lámina de una página, sin la carpeta. */
export const lamina = (cap, pagina) =>
  `${CAPITULOS[cap].id}-${pagina + 1}.webp`;
