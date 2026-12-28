// La historia que cuenta la crónica: de la Revolución de Mayo a Caseros.
// Es la primera entrega; los capítulos que siguen, hasta 1983, ya están escritos
// en entregas/guardados.js. Este archivo se baja recién cuando se abre el libro.
//
// Los textos se escriben para leerlos en voz alta: números y años en letras,
// frases que se puedan respirar. Cada fecha, cada nombre y cada cita están
// revisados contra las fuentes que lista docs/historia.md; si se cambia un
// texto hay que volver a correr tools/narrar.mjs.
//
// `dia` es el día de temporada en que empieza el capítulo. La misma tabla está
// en reglas/mundo.blood (operaciones 70 a 74), que es la que manda;
// tests/cronica.test.js revisa que coincidan.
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
    id: "paraguay",
    titulo: "El Paraguay se separa",
    fecha: [1811, 5, 14],
    epoca: "14 de mayo de 1811",
    lugar: "Asunción",
    dia: 6,
    paginas: [
      {
        obra: "page-asuncion",
        recorte: [0.0, 0.0, 1.0, 0.44],
        texto:
          "A Belgrano lo habían vencido milicias paraguayas. Pero en Asunción, el gobernador español, Bernardo de Velasco, ya no se fiaba de ellas, y negociaba ayuda con los portugueses del Brasil. Los criollos no esperaron a que llegara.",
      },
      {
        obra: "page-cabildo",
        texto:
          "La noche del catorce de mayo de mil ochocientos once sonaron las campanas de la catedral. Era la señal. El capitán Pedro Juan Caballero tomó el cuartel, y a la mañana Velasco cedió. No hubo batalla. Un congreso puso al frente una junta, con Fulgencio Yegros de presidente.",
      },
      {
        obra: "demersay-francia",
        texto:
          "En ella estaba un abogado, José Gaspar Rodríguez de Francia. A Buenos Aires le escribieron que el Paraguay se gobernaba solo. En octubre volvió Belgrano, a firmar un tratado. Dos años más tarde eran república, y Francia terminó mandando solo hasta su muerte.",
      },
    ],
  },
  {
    id: "exodo",
    titulo: "El Éxodo Jujeño",
    fecha: [1812, 8, 23],
    epoca: "23 de agosto de 1812",
    lugar: "Jujuy",
    dia: 9,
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
    id: "tucuman-salta",
    titulo: "Tucumán y Salta",
    fecha: [1812, 9, 24],
    epoca: "1812 y 1813",
    lugar: "Campo de las Carreras, Tucumán",
    dia: 11.5,
    paginas: [
      {
        obra: "ciudadela",
        texto:
          "El ejército realista de Pío Tristán venía detrás de Belgrano, con casi el doble de gente. El veinticuatro de septiembre de mil ochocientos doce chocaron en Tucumán. Los gauchos cargaron con lanzas, golpeando los guardamontes, hasta el equipaje del enemigo.",
      },
      {
        obra: "pueyrredon-belgrano",
        texto:
          "Entre el humo y una manga de langostas, nadie entendía nada. A Belgrano lo arrastró la desbandada, y tardó en saber que había ganado. En febrero, junto al río Pasaje, el ejército juró obediencia a la Asamblea. Desde entonces, el río se llama Juramento.",
      },
      {
        obra: "villar-salta",
        recorte: [0.03, 0.05, 0.94, 0.9],
        texto:
          "El día veinte sorprendió a Tristán en Salta. A los vencidos los dejó ir, con la palabra de no volver a pelear; muchos no la cumplieron. El premio lo donó para cuatro escuelas. La primera tardó más de un siglo y medio.",
      },
    ],
  },
  {
    id: "san-lorenzo",
    titulo: "San Lorenzo y la Asamblea",
    fecha: [1813, 2, 3],
    epoca: "3 de febrero de 1813",
    lugar: "San Lorenzo, Santa Fe",
    dia: 14.5,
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
    dia: 17.5,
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
    dia: 20.5,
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
    id: "azurduy",
    titulo: "Juana Azurduy",
    fecha: [1816, 9, 14],
    epoca: "1816",
    lugar: "La Laguna, Alto Perú",
    dia: 23,
    paginas: [
      {
        obra: "orbigny-aymaras",
        recorte: [0.03, 0.06, 0.94, 0.86],
        texto:
          "Juana Azurduy nació en Chuquisaca, y de chica aprendió el quechua. Con su marido, Manuel Ascencio Padilla, dejó la hacienda para pelear contra el rey. Los siguieron miles de indígenas, con hondas, palos y lanzas. No tenían cuartel: tenían los cerros.",
      },
      {
        obra: "mhn-azurduy",
        texto:
          "En esa guerra se le murieron cuatro hijos. Tuvo otra hija, y siguió. En marzo de mil ochocientos dieciséis, cerca de El Villar, le quitó la bandera a una tropa realista. El gobierno la nombró teniente coronel.",
      },
      {
        obra: "firma-azurduy",
        texto:
          "En septiembre, en La Laguna, a ella la hirieron, y a Padilla le cortaron la cabeza. Juana anduvo después con Güemes, en Salta. Ganada la guerra, Bolívar fue a verla y le dio una pensión, que un día dejaron de pagarle. Murió pobre, y la enterraron en una fosa común.",
      },
    ],
  },
  {
    id: "andes",
    titulo: "El cruce de los Andes",
    fecha: [1817, 2, 12],
    epoca: "12 de febrero de 1817",
    lugar: "Chacabuco, Chile",
    dia: 26,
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
    id: "maipu",
    titulo: "Maipú",
    fecha: [1818, 4, 5],
    epoca: "5 de abril de 1818",
    lugar: "Llanos de Maipú, Chile",
    dia: 29,
    paginas: [
      {
        obra: "desmadryl-ohiggins",
        texto:
          "Chile no estaba ganado. En marzo de mil ochocientos dieciocho, los realistas atacaron de noche, en Cancha Rayada. A Bernardo O'Higgins un balazo le rompió el brazo, y la tropa se desbandó. Juan Gregorio de Las Heras sacó entera a su división.",
      },
      {
        obra: "carmona-bueras",
        texto:
          "En dos semanas lo rearmaron. El cinco de abril, en los llanos de Maipú, el ala izquierda empezó perdiendo. San Martín echó encima la reserva, y la línea realista se quebró. De los negros libertos de Cuyo, según Mitre, más de la mitad quedó en el campo.",
      },
      {
        obra: "gericault-maipu",
        texto:
          "Los realistas tuvieron más de mil quinientos muertos y dos mil prisioneros. O'Higgins llegó al final, con el brazo vendado, y se abrazó con San Martín. Santiago estaba a salvo. Pero mientras hubiera un virrey en Lima, la guerra no terminaba.",
      },
    ],
  },
  {
    id: "portugueses",
    titulo: "La invasión portuguesa",
    fecha: [1820, 1, 22],
    epoca: "1816 a 1820",
    lugar: "Tacuarembó, Banda Oriental",
    dia: 32,
    paginas: [
      {
        obra: "lecor",
        texto:
          "En mil ochocientos dieciséis, Portugal, que tenía la corte en Río de Janeiro, invadió la Banda Oriental. Al frente venía el general Lecor. Quería la tierra, y quería terminar con Artigas. Buenos Aires no declaró la guerra, y a Artigas le mandó pocas armas.",
      },
      {
        obra: "demersay-candelaria",
        texto:
          "Montevideo se entregó en enero de mil ochocientos diecisiete. En las Misiones peleaba Andresito Guacurarí, comandante guaraní, hijo adoptivo de Artigas. Los portugueses le quemaron los pueblos. Dos años después lo llevaron preso a Río de Janeiro. Ahí se le pierde el rastro.",
      },
      {
        obra: "vidal-paulistas",
        texto:
          "El veintidós de enero de mil ochocientos veinte cayeron de sorpresa sobre el último campamento, en Tacuarembó. La mayoría eran guaraníes de las Misiones, y muchos murieron sin tomar las armas. Al año siguiente, Portugal anexó la Banda Oriental. La llamó Cisplatina.",
      },
    ],
  },
  {
    id: "anio-veinte",
    titulo: "Cepeda y el año veinte",
    fecha: [1820, 2, 1],
    epoca: "1 de febrero de 1820",
    lugar: "Cañada de Cepeda",
    dia: 34.5,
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
    id: "ramirez",
    titulo: "La República de Entre Ríos",
    fecha: [1820, 9, 29],
    epoca: "1820 y 1821",
    lugar: "Corrientes",
    dia: 37.5,
    paginas: [
      {
        obra: "ramirez",
        recorte: [0.14, 0.255, 0.64, 0.545],
        texto:
          "Después de Cepeda, Francisco Ramírez firmó la paz con Buenos Aires sin esperar a Artigas, que era su jefe. Artigas lo tomó como una traición, y se hicieron la guerra. Ganó Ramírez, y lo corrió hasta el Paraguay.",
      },
      {
        obra: "orbigny-hierra",
        texto:
          "En septiembre de mil ochocientos veinte creó la República de Entre Ríos, con Corrientes y las Misiones. A pesar del nombre, no se iba del país: quería una federación. Hizo un censo, puso correos y mandó que todos los chicos aprendieran a leer.",
      },
      {
        obra: "hastrel-rosario",
        texto:
          "Duró menos de un año. Estanislao López, su aliado, se arregló con Buenos Aires. En julio lo alcanzaron en el norte de Córdoba. Cuenta la tradición que lo mataron al volver por su compañera, la Delfina. López exhibió la cabeza en una jaula, en Santa Fe.",
      },
    ],
  },
  {
    id: "guemes",
    titulo: "Güemes",
    fecha: [1821, 6, 17],
    epoca: "17 de junio de 1821",
    lugar: "Cañada de la Horqueta, Salta",
    dia: 40.5,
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
    id: "peru",
    titulo: "La expedición al Perú",
    fecha: [1821, 7, 28],
    epoca: "28 de julio de 1821",
    lugar: "Lima, Perú",
    dia: 43,
    paginas: [
      {
        obra: "somerscales-escuadra",
        texto:
          "Desde Buenos Aires le habían ordenado a San Martín que volviera, a pelear contra las montoneras. No volvió. El veinte de agosto de mil ochocientos veinte zarpó de Valparaíso con más de cuatro mil hombres. La mayoría eran chilenos.",
      },
      {
        obra: "charton-esmeralda",
        texto:
          "El virrey tenía más gente. San Martín no se apuró a dar batalla: prefirió dejar a Lima sin comida y sin paciencia. Una noche, el almirante Cochrane entró en el Callao y se llevó la fragata Esmeralda. En julio, el virrey abandonó la ciudad.",
      },
      {
        obra: "lepiani-peru",
        texto:
          "El veintiocho, en la Plaza Mayor, San Martín proclamó la independencia del Perú. Gobernó un año, como Protector. Declaró libres a los hijos de esclavas que nacieran desde ese día; a las madres, no. La guerra siguió en la sierra, y la terminaron otros.",
      },
    ],
  },
  {
    id: "treinta-y-tres",
    titulo: "Los Treinta y Tres Orientales",
    fecha: [1825, 4, 19],
    epoca: "19 de abril de 1825",
    lugar: "Playa de la Agraciada",
    dia: 46,
    paginas: [
      {
        obra: "lavalleja",
        texto:
          "El Brasil ya era un imperio, y la Banda Oriental era suya. En Buenos Aires, los orientales desterrados preparaban la vuelta. Pusieron plata estancieros y saladeristas porteños, que perdían negocios con esa ocupación. Uno de ellos era Juan Manuel de Rosas.",
      },
      {
        obra: "palacios-desembarco",
        texto:
          "En la madrugada del diecinueve de abril de mil ochocientos veinticinco cruzaron el Uruguay en dos lanchones. Los mandaba Juan Antonio Lavalleja. Que fueran treinta y tres se discute: las listas no coinciden. Había orientales, argentinos, paraguayos y al menos un africano.",
      },
      {
        obra: "blanes-sarandi",
        texto:
          "El campo se les fue sumando. En agosto, en la Florida, los diputados declararon independiente a la provincia y, el mismo día, la unieron a las demás del Plata. En octubre ganaron en Sarandí. Buenos Aires los aceptó, y el Imperio contestó con la guerra.",
      },
    ],
  },
  {
    id: "rivadavia",
    titulo: "Rivadavia",
    fecha: [1826, 2, 8],
    epoca: "8 de febrero de 1826",
    lugar: "Buenos Aires",
    dia: 49,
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
    dia: 52,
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
    dia: 54.5,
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
    dia: 57.5,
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
    dia: 60.5,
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
    dia: 63.5,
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
    dia: 66,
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
    id: "libres-del-sur",
    titulo: "Los Libres del Sur",
    fecha: [1839, 11, 7],
    epoca: "7 de noviembre de 1839",
    lugar: "Chascomús, Buenos Aires",
    dia: 68.5,
    paginas: [
      {
        obra: "pueyrredon-maza",
        texto:
          "Con el río bloqueado, los estancieros no vendían un cuero, y Rosas les había subido lo que pagaban por la tierra pública. En la ciudad se descubrió una conspiración. A Manuel Vicente Maza, que presidía la Legislatura, lo mataron en su despacho. A su hijo lo fusilaron.",
      },
      {
        obra: "hastrel-estanciero",
        texto:
          "El veintinueve de octubre de mil ochocientos treinta y nueve se alzó Dolores, y pisotearon el retrato de Rosas. Los mandaba Pedro Castelli, hijo de Juan José. Contaban con que desembarcara Lavalle. Lavalle se había ido a Entre Ríos.",
      },
      {
        obra: "pueyrredon-capataces",
        texto:
          "A los nueve días los deshicieron en Chascomús. Muchos gauchos habían seguido al patrón sin saber contra quién. Los hacendados se embarcaron con los franceses. A Castelli lo mataron en el monte, y su cabeza quedó años clavada en la plaza de Dolores.",
      },
    ],
  },
  {
    id: "mazorca",
    titulo: "Rosas y la Mazorca",
    fecha: [1840, 10, 1],
    epoca: "1840 a 1842",
    lugar: "Buenos Aires",
    dia: 71,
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
    id: "coalicion",
    titulo: "La Coalición del Norte",
    fecha: [1841, 10, 9],
    epoca: "1840 y 1841",
    lugar: "San Salvador de Jujuy",
    dia: 74,
    paginas: [
      {
        obra: "uhl-lamadrid",
        recorte: [0.155, 0.135, 0.675, 0.72],
        texto:
          "En abril de mil ochocientos cuarenta, Tucumán desconoció a Rosas. La siguieron Salta, Jujuy, Catamarca y La Rioja. Los movía Marco Avellaneda, un abogado de veintiséis años. Tenían dos ejércitos, el de Lavalle y el de Lamadrid. Se citaron, y se desencontraron.",
      },
      {
        obra: "palliere-plaza",
        texto:
          "Manuel Oribe los empujó al norte, y al año siguiente deshizo a Lavalle en Famaillá. A Avellaneda lo entregó su custodia, y lo degollaron. La cabeza quedó clavada en la plaza de Tucumán. Cuenta la tradición que una vecina, Fortunata García, la sacó de noche.",
      },
      {
        obra: "blanes-lavalle",
        texto:
          "Lavalle llegó a Jujuy con doscientos hombres. El nueve de octubre, una partida tiró contra la puerta de la casa, y una bala lo mató. Los suyos cargaron el cuerpo por la quebrada. En Huacalera tuvieron que descarnarlo, y siguieron con los huesos.",
      },
    ],
  },
  {
    id: "guerra-grande",
    titulo: "La Guerra Grande",
    fecha: [1843, 2, 16],
    epoca: "1843 a 1851",
    lugar: "Montevideo",
    dia: 76.5,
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
    dia: 79,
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
    id: "camila",
    titulo: "Camila O'Gorman",
    fecha: [1848, 8, 18],
    epoca: "18 de agosto de 1848",
    lugar: "Santos Lugares, Buenos Aires",
    dia: 81.5,
    paginas: [
      {
        obra: "pueyrredon-manuelita",
        texto:
          "Camila O'Gorman tenía poco más de veinte años, era de familia conocida y amiga de Manuelita, la hija de Rosas. Se enamoró de un cura, Ladislao Gutiérrez. En diciembre de mil ochocientos cuarenta y siete se escaparon juntos. En Goya, con otros nombres, abrieron una escuela.",
      },
      {
        obra: "palliere-preso",
        texto:
          "El padre de ella le pidió a Rosas un castigo ejemplar. Lo pidió también la Iglesia, y los unitarios, desde el destierro, agitaban el escándalo. A los seis meses, un sacerdote los reconoció. Los trajeron presos a Santos Lugares.",
      },
      {
        obra: "augero-camila",
        texto:
          "El dieciocho de agosto de mil ochocientos cuarenta y ocho los fusilaron, sin juicio, por orden de Rosas. Ella había dicho que esperaba un hijo. Los mismos que exigían castigo lo llamaron asesino. Él sostuvo, ya viejo, que nadie se lo había aconsejado.",
      },
    ],
  },
  {
    id: "pronunciamiento",
    titulo: "El Pronunciamiento de Urquiza",
    fecha: [1851, 5, 1],
    epoca: "1 de mayo de 1851",
    lugar: "Concepción del Uruguay",
    dia: 84.5,
    paginas: [
      {
        obra: "orbigny-parana",
        texto:
          "Urquiza llevaba más de diez años peleando para Rosas. Había ganado casi siempre, y se le cargan matanzas de prisioneros. Pero Entre Ríos quería comerciar por sus ríos, sin pasar por la aduana de Buenos Aires. Y el congreso prometido seguía sin llegar.",
      },
      {
        obra: "urquiza-1865",
        texto:
          "El primero de mayo de mil ochocientos cincuenta y uno, en Concepción del Uruguay, se leyó su decreto. Entre Ríos retomaba el trato con las otras naciones. En los papeles, donde se pedía la muerte de los salvajes unitarios, ahora decía «mueran los enemigos de la organización nacional».",
      },
      {
        obra: "martino-tonelero",
        texto:
          "Lo siguió Corrientes, y ninguna más. A fin de mes firmó una alianza con el Brasil y con Montevideo. En octubre se rindió Oribe, y se terminó aquel sitio de más de ocho años. Quedaba Rosas.",
      },
    ],
  },
  {
    id: "caseros",
    titulo: "Caseros",
    fecha: [1852, 2, 3],
    epoca: "3 de febrero de 1852",
    lugar: "Caseros, Buenos Aires",
    dia: 87,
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
];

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
  "page-asuncion": o(
    "Asunción in 1853.png",
    "Thomas Jefferson Page",
    "Vista de Asunción",
    "1853",
  ),
  "page-cabildo": o(
    "Page-AsuncionCabildo-1854.jpg",
    "Thomas Jefferson Page",
    "El Cabildo de Asunción",
    "1854",
  ),
  "demersay-francia": o(
    "José Gaspar Rodríguez de Francia.jpg",
    "Alfred Demersay",
    "José Gaspar Rodríguez de Francia",
    "siglo XIX",
  ),
  ciudadela: o(
    "Pirámide de la Ciudadela de Tucumán.JPG",
    "Autor desconocido",
    "La pirámide que recuerda la batalla de Tucumán",
    "1895",
  ),
  "pueyrredon-belgrano": o(
    "Belgrano PP.jpg",
    "Prilidiano Pueyrredón",
    "Manuel Belgrano",
    "siglo XIX",
  ),
  "villar-salta": o(
    "Battle of Salta.jpg",
    "Rafael del Villar",
    "Batalla de Salta",
    "1947",
  ),
  "orbigny-aymaras": o(
    "Indiens et métis de la nation Aïmara, de La Paz et de ses environs. République de Bolivia..jpg",
    "Alcide d'Orbigny",
    "Aymaras y mestizos de La Paz",
    "1844",
  ),
  "mhn-azurduy": o(
    "Museo Histórico Nacional - Juana Azurduy.jpg",
    "Autor desconocido",
    "Juana Azurduy",
    "siglo XIX",
  ),
  "firma-azurduy": o(
    "Firma de Juana Azurduy.jpg",
    "Juana Azurduy",
    "La firma de Juana Azurduy",
    "siglo XIX",
  ),
  "desmadryl-ohiggins": o(
    "Bernardo O´higgins Galería nacional.jpg",
    "Narcisse Desmadryl",
    "Bernardo O'Higgins",
    "1854",
  ),
  "carmona-bueras": o(
    "Carga de Bueras.jpg",
    "Pedro León Carmona",
    "La carga de Bueras en Maipú",
    "siglo XIX",
  ),
  "gericault-maipu": o(
    "Batalla de Maipu (2).jpg",
    "Théodore Géricault",
    "Batalla de Maipú",
    "hacia 1819",
  ),
  lecor: o(
    "Carlos Federico Lecor.jpg",
    "Autor desconocido",
    "Carlos Federico Lecor",
    "siglo XIX",
  ),
  "demersay-candelaria": o(
    "Le Tour du monde-11-p341.jpg",
    "Alfred Demersay",
    "Plano de la misión de Candelaria",
    "1865",
  ),
  "vidal-paulistas": o(
    "Paulistas, or Brazilian gaúchos.jpg",
    "Emeric Essex Vidal",
    "Paulistas",
    "1818",
  ),
  ramirez: o(
    "Francisco Ramirez.JPG",
    "Autor desconocido",
    "Francisco Ramírez",
    "siglo XIX",
  ),
  "orbigny-hierra": o(
    "Hierra en Rincón de Luna - Corrientes, según D'Orbigny.tif",
    "Alcide d'Orbigny",
    "La yerra en Rincón de Luna, Corrientes",
    "1827",
  ),
  "hastrel-rosario": o(
    "Rosario - Santa Fe, según d´Hastrel.tiff",
    "Adolphe d'Hastrel",
    "Rosario, Santa Fe",
    "1839",
    { licencia: "CC BY-SA 4.0" },
  ),
  "somerscales-escuadra": o(
    "Armada Chile 1era Escuadra nacional.jpg",
    "Thomas Somerscales",
    "La primera escuadra nacional de Chile",
    "siglo XIX",
  ),
  "charton-esmeralda": o(
    "Captura de la Esmeralda.jpg",
    "Ernest Charton",
    "La captura de la Esmeralda",
    "siglo XIX",
  ),
  "lepiani-peru": o(
    "La Independencia del Perú.jpg",
    "Juan Lepiani",
    "La proclamación de la independencia del Perú",
    "1904",
  ),
  lavalleja: o(
    "Juan Antonio Lavalleja2.jpg",
    "Autor desconocido",
    "Juan Antonio Lavalleja",
    "siglo XIX",
  ),
  "palacios-desembarco": o(
    "Desembarco de los Treinta y Tres Orientales - Josefa Palacios.jpg",
    "Josefa Palacios",
    "El desembarco de los Treinta y Tres Orientales",
    "1854",
  ),
  "blanes-sarandi": o(
    "Battle of Sarandi, Juan Manuel Blanes.jpg",
    "Juan Manuel Blanes",
    "Batalla de Sarandí",
    "siglo XIX",
  ),
  "pueyrredon-maza": o(
    "Muerte de Maza.jpg",
    "Prilidiano Pueyrredón",
    "La muerte de Maza",
    "siglo XIX",
  ),
  "hastrel-estanciero": o(
    "Adolfo d'Hastrel - Estanciero con chaleco federal.jpg",
    "Adolphe d'Hastrel",
    "Estanciero con chaleco federal",
    "hacia 1840",
  ),
  "pueyrredon-capataces": o(
    "Los capataces - Prilidiano Pueyrredón - Google Arts & Culture.jpg",
    "Prilidiano Pueyrredón",
    "Los capataces",
    "hacia 1860",
  ),
  "uhl-lamadrid": o(
    "General Gregorio Aráoz de Lamadrid, 1853.jpg",
    "Carl Wilhelm Uhl",
    "Gregorio Aráoz de Lamadrid",
    "1853",
    { licencia: "CC BY-SA 3.0" },
  ),
  "palliere-plaza": o(
    "Plaza de la Independencia - Tucumán, según Pallière.tif",
    "Juan León Pallière",
    "La plaza de Tucumán",
    "1858",
  ),
  "blanes-lavalle": o(
    "La conducción del cadáver de Lavalle en la quebrada de Humahuaca.JPG",
    "Nicanor Blanes",
    "La conducción del cadáver de Lavalle",
    "1889",
  ),
  "pueyrredon-manuelita": o(
    "Retrato de Manuelita Rosas - Prilidiano Pueyrredón.jpg",
    "Prilidiano Pueyrredón",
    "Manuelita Rosas",
    "1851",
  ),
  "palliere-preso": o(
    "La mujer del preso - Buenos Aires, según Pallière.tif",
    "Juan León Pallière",
    "La mujer del preso",
    "1858",
  ),
  "augero-camila": o(
    "Ejecución de Camila O`Gorman.png",
    "F. Augero",
    "La ejecución de Camila O'Gorman",
    "1858",
    { licencia: "CC BY-SA 4.0" },
  ),
  "orbigny-parana": o(
    "Bajada del Paraná - Entre Ríos, según D’Orbigny.tif",
    "Alcide d'Orbigny",
    "La Bajada del Paraná, Entre Ríos",
    "1829",
  ),
  "urquiza-1865": o(
    "Don Justo José de Urquiza, capitaine général de la République Argentine.jpg",
    "Autor desconocido",
    "Justo José de Urquiza",
    "1865",
  ),
  "martino-tonelero": o(
    "Passage of tonelero.jpg",
    "Eduardo de Martino",
    "El paso de Tonelero",
    "hacia 1880",
  ),
};

/** Dónde está la página de Commons de una obra, con su autor y su licencia. */
export const ficha = (obra) =>
  `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(OBRAS[obra].archivo.replaceAll(" ", "_"))}`;

/** El archivo de la lámina de una página, sin la carpeta. */
export const lamina = (cap, pagina) =>
  `${CAPITULOS[cap].id}-${pagina + 1}.webp`;
