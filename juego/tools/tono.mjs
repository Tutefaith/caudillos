// Cómo cuenta el abuelo cada capítulo: el tono de cada página y dónde se calla.
//
// Lo que está entre corchetes es una indicación para la voz, no se lee. Va en
// inglés y corta: las largas a veces las dice en voz alta. Después del tono, las
// palabras donde hace silencio, separadas por barras: ahí van tres puntos, en
// lugar de la coma o los dos puntos si los había. El texto no cambia nunca.

const ABRE =
  "[very old man telling a story, nostalgic, dragging the words slowly]";
const TONOS = {
  /** El de siempre: cuenta y te va metiendo. */
  cuento: [
    ABRE,
    "[storytelling, slowly, drawing the listener in]",
    "[wistful, slowly]",
  ],
  /** Batallas: con más nervio, sin gritar. */
  pelea: [ABRE, "[storytelling, tense, slowly]", "[solemn, slowly]"],
  /** Muertes: sobrio. Que duela sin quejarse. */
  duelo: [
    "[very old man telling a story, solemn, dragging the words slowly]",
    "[grave, quiet, slowly]",
    "[sorrowful but composed, slowly]",
  ],
  /** Lo que salió bien. */
  calor: [ABRE, "[storytelling, warm, slowly]", "[tender, wistful, slowly]"],
};

const COMO = {
  virreinato: [
    "cuento",
    "Antes de todo esto|al borde de un río|El rey de España",
    "En mil setecientos setenta y seis|con la plata de Potosí",
    "En los mismos barcos|Dos años después|pasando el río Salado|la habitaban",
  ],
  invasiones: [
    "pelea",
    "En junio de mil ochocientos seis|A los dos días|en el Fuerte",
    "Santiago de Liniers|Se le fueron sumando vecinos|Enseguida",
    "Al año siguiente|por calles angostas|habla la leyenda|dos cosas|a un virrey",
  ],
  mayo: [
    "cuento",
    "En mayo|diez|en España|Fernando Séptimo|obedecer",
    "El veintidós|Unos querían|sin rey|En los cuarteles",
    "El viernes veinticinco|Mariano Moreno|Juan José Paso|Juraron|qué país empezaba|Averiguarlo",
  ],
  "alto-peru": [
    "duelo",
    "La Junta|Al resto|Santiago de Liniers|La Junta lo hizo",
    "En noviembre|En las ruinas de Tiahuanaco|Un mes después|el ejército",
    "Al Paraguay|Lo vencieron|A los dos meses|ni con el rey|El virreinato",
  ],
  paraguay: [
    "cuento",
    "A Belgrano|en Asunción|Bernardo de Velasco|Los criollos",
    "La noche del catorce de mayo|y a la mañana",
    "En ella|A Buenos Aires|En octubre|Dos años más tarde|mandando solo",
  ],
  exodo: [
    "calor",
    "En febrero|a orillas del Paraná|El gobierno|Y a él",
    "Los realistas|la tierra pelada|El veintitrés de agosto|familias enteras|Lo que no se podía llevar",
    "Tenía orden|En Tucumán|Ganó ahí|El norte",
  ],
  "tucuman-salta": [
    "pelea",
    "El ejército realista|con casi el doble|El veinticuatro de septiembre|golpeando los guardamontes",
    "Entre el humo|A Belgrano|y tardó en saber|En febrero|Desde entonces",
    "El día veinte|A los vencidos|con la palabra|muchos|El premio|La primera",
  ],
  "san-lorenzo": [
    "pelea",
    "José de San Martín|Volvió|En febrero",
    "El combate|Le mataron el caballo|Lo salvaron|Cabral",
    "Ese mismo verano|declaró libres|La esclavitud|A muchos hombres",
  ],
  artigas: [
    "cuento",
    "En la Banda Oriental|miles de familias|A esa marcha|la redota",
    "Artigas|en cualquier parte|El gobierno|En mil ochocientos quince",
    "Mandó repartir|para quiénes|Los negros libres|En las dos orillas",
  ],
  tucuman: [
    "calor",
    "A principios de mil ochocientos dieciséis|El rey Fernando|Justo entonces|en Tucumán",
    "El martes nueve de julio|Diez días más tarde|por las dudas|El acta",
    "La Banda Oriental|Cómo se gobernaba",
  ],
  azurduy: [
    "duelo",
    "Juana Azurduy|Con su marido|Los siguieron|No tenían cuartel",
    "En esa guerra|Tuvo otra hija|En marzo|le quitó la bandera|El gobierno",
    "En septiembre|a ella|Juana anduvo|Ganada la guerra|que un día|Murió pobre",
  ],
  andes: [
    "calor",
    "San Martín|La provincia|Una parte|la cordillera",
    "En enero|salieron|Llevaban charqui|De unas diez mil mulas",
    "El doce de febrero|Buena parte de los infantes|una libertad|Quedaban el mar",
  ],
  maipu: [
    "pelea",
    "En marzo|A Bernardo O'Higgins|Juan Gregorio de Las Heras",
    "En dos semanas|El cinco de abril|San Martín|De los negros libertos de Cuyo|según Mitre",
    "Los realistas|O'Higgins|y se abrazó|Santiago|Pero mientras",
  ],
  portugueses: [
    "duelo",
    "En mil ochocientos dieciséis|Al frente|Quería la tierra|Buenos Aires",
    "Montevideo se entregó|En las Misiones|Los portugueses|Dos años después|Ahí",
    "El veintidós de enero|La mayoría|y muchos murieron|Al año siguiente|La llamó",
  ],
  "anio-veinte": [
    "cuento",
    "Un congreso|Las provincias|El gobierno|se plantó en Arequito",
    "El primero de febrero|cargaron|La llaman|Cayeron|Cuenta la tradición",
    "Desde entonces|con su caudillo|Artigas|No volvió",
  ],
  ramirez: [
    "cuento",
    "Después de Cepeda|sin esperar a Artigas|Artigas lo tomó|Ganó Ramírez",
    "En septiembre|A pesar del nombre|Hizo un censo",
    "Estanislao López|En julio|Cuenta la tradición|López exhibió",
  ],
  guemes: [
    "pelea",
    "En Salta|Martín Miguel de Güemes|golpeaban|Con él anduvo|al frente de su propia tropa",
    "Güemes|Los ricos de la ciudad|En junio|entró a Salta",
    "Una bala|Llegó a salir|Tenía|En esas semanas|La espalda",
  ],
  peru: [
    "calor",
    "Desde Buenos Aires|El veinte de agosto|La mayoría",
    "El virrey|San Martín|prefirió dejar|Una noche|En julio",
    "El veintiocho|San Martín proclamó|Gobernó un año|Declaró libres|a las madres|La guerra siguió",
  ],
  "treinta-y-tres": [
    "calor",
    "El Brasil|En Buenos Aires|Pusieron plata|Uno de ellos",
    "En la madrugada|cruzaron el Uruguay|Los mandaba|Que fueran treinta y tres|Había",
    "El campo|En agosto|el mismo día|En octubre|Buenos Aires",
  ],
  rivadavia: [
    "cuento",
    "Bernardino Rivadavia|y lo quería|fundó|En esos años|Se terminaron de pagar",
    "En febrero|lo hizo presidente|Le sacó|Sostuvo una Constitución",
    "En La Rioja|que decía|De un lado|del otro|Rivadavia|Después de él",
  ],
  brasil: [
    "pelea",
    "La Banda Oriental|cruzó el río|El campo",
    "Guillermo Brown|En tierra|Se ganaban batallas",
    "Muchos soldados|Al final|En agosto|para ninguno|nacía",
  ],
  dorrego: [
    "duelo",
    "Manuel Dorrego|Los oficiales|El primero de diciembre|Juan Lavalle",
    "Lo alcanzaron|Los amigos unitarios|El trece de diciembre|sin juicio",
    "Lo fusilaron|cada muerto|El campo|Al frente|los peones seguían|Al año siguiente",
  ],
  "paz-quiroga": [
    "pelea",
    "El general José María Paz|unitario|Tenía el brazo derecho|Con un ejército chico",
    "A Facundo Quiroga|Los suyos|Se cruzaron|Las dos veces",
    "Después de las batallas|Lo hicieron los unos|Nueve provincias|Enfrente|Eran dos países",
  ],
  pacto: [
    "cuento",
    "El cuatro de enero|firmaron|Corrientes|cuando hubiera paz",
    "En mayo|se topó|Un tiro de bolas|Así cayó preso|En noviembre",
    "Habían ganado|Corrientes|lo prometido|Rosas contestó|Ese todavía",
  ],
  "barranca-yaco": [
    "duelo",
    "Facundo Quiroga|A fines|lo mandaron al norte|En el camino",
    "Volvió|El dieciséis de febrero|una partida|Quiroga se asomó|Mataron también",
    "Fusilaron|Quién más lo sabía|Con el país espantado|por el tiempo",
  ],
  bloqueo: [
    "cuento",
    "En marzo|una escuadra francesa|Francia|Rosas se negó",
    "Sin barcos|sin aduana|Corrientes|Murió su gobernador|Al sur de Buenos Aires",
    "En Montevideo|En octubre|Francia arregló|Los que contaban con ella",
  ],
  "libres-del-sur": [
    "duelo",
    "Con el río bloqueado|En la ciudad|A Manuel Vicente Maza|A su hijo",
    "El veintinueve de octubre|Los mandaba|Contaban|Lavalle se había ido",
    "A los nueve días|Muchos gauchos|Los hacendados|A Castelli|y su cabeza",
  ],
  mazorca: [
    "duelo",
    "En la Buenos Aires de Rosas|la divisa|Los papeles públicos|Para mucha gente|aquel",
    "Para otros|La Mazorca|entraba de noche|En octubre|amanecieron|El que pudo",
    "Los dos bandos|Lavalle|pero no llegó|En noviembre|y siguió la retirada",
  ],
  coalicion: [
    "duelo",
    "En abril|La siguieron|Los movía|Tenían dos ejércitos|Se citaron",
    "Manuel Oribe|A Avellaneda|La cabeza|Cuenta la tradición|Fortunata García",
    "Lavalle llegó|El nueve de octubre|y una bala|Los suyos|En Huacalera",
  ],
  "guerra-grande": [
    "pelea",
    "La pelea|En el Uruguay|iban con Rosas|puso sitio",
    "El sitio|La defensa|Pelearon|a estos|El gobierno",
    "En la ciudad|Muy cerca|Alejandro Dumas|Adentro y afuera",
  ],
  obligado: [
    "pelea",
    "Inglaterra y Francia|En noviembre|entró en el Paraná|Detrás venía",
    "Donde el río|Lucio Mansilla|El día veinte|hasta quedarse|Entonces",
    "Pasó|a la vuelta|Unos años después|San Martín|en Francia",
  ],
  camila: [
    "duelo",
    "Camila O'Gorman|Se enamoró|En diciembre|En Goya",
    "El padre de ella|Lo pidió también|A los seis meses|Los trajeron",
    "El dieciocho de agosto|sin juicio|Ella había dicho|Los mismos|Él sostuvo",
  ],
  pronunciamiento: [
    "cuento",
    "Urquiza|Había ganado casi siempre|Pero Entre Ríos|Y el congreso",
    "El primero de mayo|Entre Ríos retomaba|En los papeles|ahora decía",
    "Lo siguió Corrientes|A fin de mes|En octubre",
  ],
  caseros: [
    "cuento",
    "Todos los años|y todos los años|En mayo|Justo José de Urquiza",
    "Se juntaron|El Ejército Grande|El tres de febrero|en Caseros|A la tarde",
    "Rosas|Allá murió|La consigna|igual|Y Buenos Aires",
  ],
  constitucion: [
    "calor",
    "Urquiza|Buenos Aires no quiso|En septiembre|se quedó aparte",
    "Los demás|En Santa Fe|el primero de mayo|Aseguraba la libertad",
    "En la Confederación Argentina|A los indígenas|No todo lo escrito|algo",
  ],
  pavon: [
    "cuento",
    "Durante casi diez años|La Confederación|Buenos Aires|Urquiza venció",
    "En septiembre|La caballería|y él|Nunca",
    "Mitre|Por primera vez|Para que las provincias|A los que resistieron",
  ],
  chacho: [
    "duelo",
    "Ángel Vicente Peñaloza|el Chacho|Se alzó|No trate de economizar",
    "El doce de noviembre|en Olta|El mayor Irrazábal|La cabeza",
    "Tres años después|contra la guerra|Perdió|Los paisanos",
  ],
  "triple-alianza": [
    "duelo",
    "El Brasil|Francisco Solano López|Mitre le negó|En mayo|firmaron una alianza",
    "A Mitre|Fueron|En muchas provincias|a los hombres|se volvieron",
    "En Curupaytí|cargaron de frente|los paraguayos|Ahí perdió|Aprendió a pintar|y pintó",
  ],
  "cerro-cora": [
    "duelo",
    "En enero|en Asunción|Para los paraguayos|monte adentro|Las mujeres",
    "En agosto|Muchos de los que peleaban|El primero de marzo|Ahí",
    "Los números|murió|Hombres adultos|El país|lo levantaron|A la Argentina",
  ],
  "lopez-jordan": [
    "duelo",
    "Urquiza|Muchos federales|El once de abril|al caer la tarde|Lo mataron",
    "La Legislatura|Nunca se probó|Sarmiento",
    "Se levantó tres veces|los fusiles Remington|En la primera|Se terminaba",
  ],
  frontera: [
    "cuento",
    "Al sur y al oeste|y tenía|Desde Salinas Grandes|Se carteaba|Cuando no le cumplían|Otras veces",
    "Los malones|Las tropas|mataban|En marzo|Con el ejército",
    "A los fortines|Pasaban años|Ese año|en un folleto barato",
  ],
  desierto: [
    "duelo",
    "La llamaron Campaña del Desierto|y ahí|La expedición|El veinticinco de mayo",
    "Los números|más de diez mil prisioneros|A muchos|Separaron a las familias",
    "Epumer y Pincén|Baigorrita|Namuncurá|Inacayal|Los descendientes|La tierra",
  ],
  ochenta: [
    "cuento",
    "Faltaba resolver|de quién eran|El gobernador|El presidente Avellaneda",
    "En junio|Fueron dos días|Buenos Aires|En septiembre",
    "En octubre|con dos palabras|Habían pasado|Se terminaban|Quedaba por ver",
  ],
  barcos: [
    "calor",
    "Después|En poco más de treinta años|Muchos buscaban tierra|Se quedaron",
    "De esa mezcla|el tango|En mil novecientos catorce",
  ],
  voto: [
    "calor",
    "Se votaba|ganaban|En mil novecientos doce",
    "Cuatro años después|la multitud|Las mujeres|esperar|la urna",
  ],
  golpe: [
    "cuento",
    "El seis de septiembre|marchó sobre la Casa Rosada|y echó a Yrigoyen|La Corte Suprema",
    "Esa puerta|Hubo otros golpes|Durante medio siglo",
  ],
  peronismo: [
    "cuento",
    "El diecisiete de octubre|los obreros|Pedían|Esa noche",
    "Lo eligieron|Hubo derechos|Hubo también|El país|en dos amores",
    "En junio|bombardearon la plaza|En septiembre|Por años",
  ],
  dictadura: [
    "duelo",
    "El veinticuatro de marzo|los militares|Violencia política|Lo que vino|en secreto",
    "A los que se llevaban|eran|La comisión oficial|Los organismos|A unos quinientos bebés",
    "En abril|catorce madres|a preguntar|y ellas|Después|Las Abuelas",
  ],
  malvinas: [
    "duelo",
    "El dos de abril|la dictadura|La plaza|A las islas|chicos",
    "El catorce de junio|Murieron seiscientos cuarenta y nueve argentinos|casi la mitad|y tres mujeres|Muchos soldados",
  ],
  "volver-a-votar": [
    "calor",
    "El treinta de octubre|se volvió|En los actos|y la gente|Asumió",
    "Acá|De aquel mayo|discutiendo lo mismo|quién manda|Lo que sigue",
  ],
};

/** Entre página y página, un punto y aparte: ahí respira. */
const JUNTA = "\n\n";

/** Lo que se le manda a la voz, y a qué letra de eso va cada letra de cada
 * página. Sin `tono`, para los modelos que leerían las indicaciones. */
export function dicho(capitulo, tono = true) {
  const [cual, ...callados] = COMO[capitulo.id] ?? ["cuento"];
  let texto = "";
  const letras = capitulo.paginas.map((pagina, n) => {
    if (n) texto += JUNTA;
    if (tono) texto += TONOS[cual][n] + " ";
    const pausas = new Map();
    for (const donde of (callados[n] ?? "").split("|").filter(Boolean)) {
      const desde = pagina.texto.indexOf(donde);
      if (desde < 0)
        throw new Error(`${capitulo.id}, página ${n + 1}: no dice «${donde}»`);
      const fin = desde + donde.length;
      if (!/[\s,;:]/.test(pagina.texto[fin]))
        throw new Error(
          `${capitulo.id}, página ${n + 1}: «${donde}» corta mal`,
        );
      pausas.set(fin, /[,;:]/.test(pagina.texto[fin]));
    }
    return [...pagina.texto].reduce(
      ({ i, van }, letra) => {
        const pausa = pausas.get(i);
        if (pausa !== undefined) texto += "...";
        for (let k = 0; k < letra.length; k++)
          van.push(texto.length - (pausa ? 1 : 0));
        if (!pausa) texto += letra;
        return { i: i + letra.length, van };
      },
      { i: 0, van: [] },
    ).van;
  });
  return { texto, letras };
}
