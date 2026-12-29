# La historia del mundo

Cada mundo arranca el 25 de mayo de 1810, con la Primera Junta recién jurada, y llega a febrero de 1852, a la batalla de Caseros, en noventa días. En el camino se abren los capítulos de un libro que cuenta cómo se formó el país. Este documento explica cómo funciona, de dónde sale cada cosa y qué falta decidir.

## El calendario

| Qué                            | Dónde                                                                                                       |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| Fechas y días de cada capítulo | [reglas/mundo.blood](../reglas/mundo.blood), operaciones 70 a 74. Las usan igual el servidor y el navegador |
| Día en que empezó este mundo   | Tabla `era` del mundo, en [mundo.ts](../servidor/src/mundo.ts). Se escribe una sola vez                     |
| Textos, láminas y sus autores  | [juego/src/capitulos.js](../juego/src/capitulos.js)                                                         |
| Cuándo se abre el libro        | [juego/src/cronica.js](../juego/src/cronica.js)                                                             |
| El libro                       | [juego/src/historia.js](../juego/src/historia.js), que se baja recién al abrirlo                            |

- El día 0 sale de [mundos.ts](../servidor/src/mundos.ts): la primera temporada de cada mundo tiene su fecha, y las siguientes se cuentan desde ahí. El mundo la guarda la primera vez que corre, y publicar de nuevo no la mueve.
- En las pruebas, `DOMINIOS_MAYO` lleva la fecha en que empezó el Mundo 1, en milisegundos. Sólo se escribe si el mundo todavía no tiene una guardada.
- Los años no pasan parejos: cada capítulo tiene su día y su fecha, y entre dos capítulos el tiempo corre derecho. Hay uno nuevo cada dos días y medio o tres.
- El servidor sabe por qué capítulo va: `era(ahora)` devuelve `{ chapter, start }`, y viaja en la respuesta de `mundo`. Lo que cambia con cada capítulo está más abajo.
- Caseros abre los últimos tres días. Pasado el día 90 el calendario queda en febrero de 1852, no se ataca más y las tropas que iban en camino se vuelven.

|  Día | Capítulo                      | Fecha histórica          |
| ---: | ----------------------------- | ------------------------ |
|    0 | El Virreinato                 | 1776                     |
|    0 | Las invasiones inglesas       | 27 de junio de 1806      |
|    0 | Mayo                          | 25 de mayo de 1810       |
|    3 | La revolución sale al camino  | 7 de noviembre de 1810   |
|    6 | El Paraguay se separa         | 14 de mayo de 1811       |
|    9 | El Éxodo Jujeño               | 23 de agosto de 1812     |
| 11,5 | Tucumán y Salta               | 24 de septiembre de 1812 |
| 14,5 | San Lorenzo y la Asamblea     | 3 de febrero de 1813     |
| 17,5 | Artigas y los Pueblos Libres  | 29 de junio de 1815      |
| 20,5 | La independencia              | 9 de julio de 1816       |
|   23 | Juana Azurduy                 | 14 de septiembre de 1816 |
|   26 | El cruce de los Andes         | 12 de febrero de 1817    |
|   29 | Maipú                         | 5 de abril de 1818       |
|   32 | La invasión portuguesa        | 22 de enero de 1820      |
| 34,5 | Cepeda y el año veinte        | 1 de febrero de 1820     |
| 37,5 | La República de Entre Ríos    | 29 de septiembre de 1820 |
| 40,5 | Güemes                        | 17 de junio de 1821      |
|   43 | La expedición al Perú         | 28 de julio de 1821      |
|   46 | Los Treinta y Tres Orientales | 19 de abril de 1825      |
|   49 | Rivadavia                     | 8 de febrero de 1826     |
|   52 | La guerra con el Brasil       | 20 de febrero de 1827    |
| 54,5 | Dorrego y Lavalle             | 13 de diciembre de 1828  |
| 57,5 | Paz y Quiroga                 | 25 de febrero de 1830    |
| 60,5 | El Pacto Federal              | 4 de enero de 1831       |
| 63,5 | Barranca Yaco                 | 16 de febrero de 1835    |
|   66 | El bloqueo francés            | 28 de marzo de 1838      |
| 68,5 | Los Libres del Sur            | 7 de noviembre de 1839   |
|   71 | Rosas y la Mazorca            | 1 de octubre de 1840     |
|   74 | La Coalición del Norte        | 9 de octubre de 1841     |
| 76,5 | La Guerra Grande              | 16 de febrero de 1843    |
|   79 | La Vuelta de Obligado         | 20 de noviembre de 1845  |
| 81,5 | Camila O'Gorman               | 18 de agosto de 1848     |
| 84,5 | El Pronunciamiento de Urquiza | 1 de mayo de 1851        |
|   87 | Caseros                       | 3 de febrero de 1852     |

## Las entregas

La historia sale por partes, para poder contar cada una a fondo.

| Entrega                      | Años        | Qué cuenta                                                       | Escritos |
| ---------------------------- | ----------- | ---------------------------------------------------------------- | -------: |
| **1. Unitarios y federales** | 1810 a 1852 | Revolución, independencia, caudillos y Rosas. Es la que se juega |       34 |
| 2. La organización           | 1852 a 1870 | Constitución, Pavón, el Chacho, Triple Alianza, López Jordán     |        6 |
| 3. La frontera               | 1870 a 1885 | Un mundo nuevo: la Patagonia, sus pueblos, Campaña del Desierto  |        3 |

Los capítulos de las que faltan, y otros siete que llegan hasta 1983, están escritos, ilustrados y narrados en [juego/entregas](../juego/entregas/guardados.js). El juego no los carga ni los publica. La campaña de Rosas de 1833 también espera a la tercera, para contar ese tema entero.

## La línea de tiempo

En la Crónica, [juego/src/linea.js](../juego/src/linea.js) arma una línea de 1810 a 1852 con los datos que ya trae el mundo: dónde va la partida, qué rige y por cuánto, y qué cambió cada capítulo abierto. El largo se mide en días de temporada, no en años, así que el mismo tramo es siempre la misma espera. De lo que viene se dice cuándo, nunca el nombre ni qué cambia. Los capítulos no habilitan edificios ni tropas.

## Cuándo se abre el libro

- Solo, una vez por capítulo, al entrar a la provincia y si hay un pueblo fundado. Quien recién llega ve la marca sobre la fecha y lo abre cuando quiere.
- Nunca sobre una batalla, otro diálogo o las Novedades. Si ese día hay Novedades, van primero y el capítulo espera en la fecha.
- A quien entra por primera vez con la partida avanzada se le muestra el último capítulo. Los demás quedan en **Crónica**, en el menú o tocando la fecha.
- Un navegador que no puede guardar nada no lo abre solo, para no repetirlo en cada visita.

## Los textos

Reglas: narrador rioplatense y sobrio; de 90 a 130 palabras por capítulo; números en palabras, para que la voz los diga bien; las citas, sólo documentadas; lo que es leyenda, dicho como leyenda. Las cosas van con su nombre: esclavitud, leva, degüello, y lo que costó la guerra en el Paraguay. Los pueblos indígenas van con el nombre que se da cada uno, más el de la época cuando hace falta para ubicarse, igual que en `docs/pueblos.md`, que es donde se discuten sus fuentes. Si un dato aparece en los dos documentos, tienen que decir lo mismo.

### Fuentes

Para cada capítulo se leyó el artículo de Wikipedia en español del hecho y se contrastó con lo que dice la tabla. Donde dice «prensa» o «divulgación», la segunda fuente es más floja, y es lo primero que convendría que revise alguien que sepa.

| Capítulo                         | Contrastado con                                                                                                                                                                                                                                                                                                                                                                                                                           |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| El Virreinato                    | Censo de 1778, en la revista [Población de Buenos Aires](https://revista.estadisticaciudad.gob.ar)                                                                                                                                                                                                                                                                                                                                        |
| Las invasiones inglesas          | argentina.gob.ar, efemérides del 12 de agosto y del 5 de julio; buenosaires.gob.ar, primera invasión                                                                                                                                                                                                                                                                                                                                      |
| Mayo                             | [Acta del 25 de mayo, educ.ar](https://backend.educ.ar/refactor_resource/get-attachment/24231); [buenosaires.gob.ar](https://buenosaires.gob.ar/cultura/museos/noticias/conoce-los-sucesos-de-la-semana-de-mayo)                                                                                                                                                                                                                          |
| La revolución sale al camino     | Propaganda en lenguas indígenas, [Ariadna Histórica](https://ojs.ehu.eus/index.php/Ariadna/article/download/16168/Presentaci%C3%B3n/59006); Instituto Belgraniano                                                                                                                                                                                                                                                                         |
| El Paraguay se separa            | [ABC Color, suplemento escolar](https://www.abc.com.py/edicion-impresa/suplementos/escolar/14-y-15-de-mayo-de-1811-independencia-del-paraguay-1700751.html) (divulgación); documentos de 1811, [Digithèque MJP](https://mjp.univ-perp.fr/constit/py1811.htm)                                                                                                                                                                              |
| El Éxodo Jujeño                  | argentina.gob.ar, 209.º aniversario; [educ.ar 158470](https://www.educ.ar/recursos/158470)                                                                                                                                                                                                                                                                                                                                                |
| Tucumán y Salta                  | [argentina.gob.ar, batalla de Salta](https://www.argentina.gob.ar/noticias/20-de-febrero-aniversario-de-la-batalla-de-salta)                                                                                                                                                                                                                                                                                                              |
| San Lorenzo y la Asamblea        | Instituto Sanmartiniano                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Artigas y los Pueblos Libres     | Reglamento de tierras de 1815, [Uruguay Educa](https://uruguayeduca.anep.edu.uy) (la cita es textual)                                                                                                                                                                                                                                                                                                                                     |
| La independencia                 | [educ.ar 132481](https://www.educ.ar/recursos/132481) y [90055](https://www.educ.ar/recursos/90055); argentina.gob.ar, Traducciones de la Independencia                                                                                                                                                                                                                                                                                   |
| Juana Azurduy                    | argentina.gob.ar, [aniversario de su nacimiento](https://www.argentina.gob.ar/noticias/12-de-julio-aniversario-del-nacimiento-de-la-general-juana-azurduy) y [quién fue](https://www.argentina.gob.ar/noticias/quien-fue-juana-azurduy)                                                                                                                                                                                                   |
| El cruce de los Andes            | cultura.gob.ar, nota 8672; Instituto Sanmartiniano                                                                                                                                                                                                                                                                                                                                                                                        |
| Maipú                            | [argentina.gob.ar, Maipú](https://www.argentina.gob.ar/Maipu); [Memoria Chilena](https://www.memoriachilena.gob.cl/temas/dest.asp?id=guerraindmaipu); la frase de Mitre, citada en [Diario de Cuyo](https://diariodecuyo.com.ar/columnasdeopinion/Maipu-batalla-decisiva-para-la-independencia-de-Chile-20180405-0071.html) (prensa)                                                                                                      |
| La invasión portuguesa           | [misiones.gob.ar, historia](https://misiones.gob.ar/historia/), sólo para Andresito; Tacuarembó y la ocupación salen de Wikipedia                                                                                                                                                                                                                                                                                                         |
| Cepeda y el año veinte           | [El Litoral, motín de Arequito](https://www.ellitoral.com/opinion/motin-arequito-toda-revolucion_0_kRIKuUtK2E.html); [Infobae](https://www.infobae.com/historia/2026/02/01/cepeda-la-batalla-que-duro-minutos-la-determinacion-de-los-caudillos-y-la-caida-del-poder-porteno/) (prensa)                                                                                                                                                   |
| La República de Entre Ríos       | Salvatto, [Anuario del Instituto de Historia Argentina, 2023](https://doi.org/10.24215/2314257Xe195); [entrerios.gov.ar](https://www.entrerios.gov.ar/cultura/?p=11297)                                                                                                                                                                                                                                                                   |
| Güemes                           | cultura.gob.ar, nota 9135; argentina.gob.ar, Güemes y sus Infernales                                                                                                                                                                                                                                                                                                                                                                      |
| La expedición al Perú            | [Memoria Chilena](https://www.memoriachilena.gob.cl/602/w3-article-93423.html); [Acta de Rancagua](https://es.wikisource.org/wiki/Acta_de_Rancagua); [argentina.gob.ar, 28 de julio](https://www.argentina.gob.ar/noticias/28-de-julio-bicentenario-de-la-independencia-del-peru)                                                                                                                                                         |
| Los Treinta y Tres Orientales    | [Uruguay Educa, declaratoria de la independencia](https://uruguayeduca.anep.edu.uy/efemerides/declaratoria-de-la-independencia)                                                                                                                                                                                                                                                                                                           |
| Rivadavia                        | casarosada.gob.ar, galería de presidentes                                                                                                                                                                                                                                                                                                                                                                                                 |
| La guerra con el Brasil          | argentina.gob.ar, Nueva Historia Naval; [educ.ar 128626](https://www.educ.ar/recursos/128626), Convención Preliminar de Paz                                                                                                                                                                                                                                                                                                               |
| Dorrego y Lavalle                | Canal 26 y Diario de Cuyo, texto de la carta a Ángela Baudrix (prensa)                                                                                                                                                                                                                                                                                                                                                                    |
| Paz y Quiroga · El Pacto Federal | La Gaceta, [el general Paz capturado](https://www.lagaceta.com.ar/nota/764183/opinion/general-paz-capturado.html) y [La Ciudadela](https://www.lagaceta.com.ar/nota/744908/opinion/cruenta-batalla-ciudadela.html) (prensa)                                                                                                                                                                                                               |
| Barranca Yaco                    | Canal 26, ejecuciones en Plaza de Mayo (prensa)                                                                                                                                                                                                                                                                                                                                                                                           |
| El bloqueo francés               | Convención Arana-Mackau, en [Wikisource](https://es.wikisource.org)                                                                                                                                                                                                                                                                                                                                                                       |
| Los Libres del Sur               | Germinario, [Prohistoria 36, 2021](https://dialnet.unirioja.es/descarga/articulo/8189810.pdf)                                                                                                                                                                                                                                                                                                                                             |
| Rosas y la Mazorca               | Gabriel Di Meglio, sobre la Mazorca (CONICET); Academia Nacional de la Historia, plebiscito de 1835; [Santa Fe, saqueos militares en el siglo XIX](https://www.santafe.gov.ar/index.php/web/content/view/full/32224), por el desembarco en San Pedro; [Wikipedia, Quebracho Herrado](https://en.wikipedia.org/wiki/Battle_of_Quebracho_Herrado)                                                                                           |
| La Coalición del Norte           | La Gaceta, [Metán](https://www.lagaceta.com.ar/nota/825019/opinion/deguello-metan.html), [la cabeza de Avellaneda](https://www.lagaceta.com.ar/nota/635800/sociedad/cabeza-martir-metan.html) y [el cadáver de Lavalle](https://www.lagaceta.com.ar/nota/806310/opinion/cadaver-lavalle.html) (prensa); [argentina.gob.ar, posta de Huacalera](https://www.argentina.gob.ar/capital-humano/cultura/monumentos/antigua-posta-de-huacalera) |
| La Guerra Grande                 | gub.uy, Ruta de la Guerra Grande                                                                                                                                                                                                                                                                                                                                                                                                          |
| La Vuelta de Obligado            | cultura.gob.ar, nota 9776; [educ.ar 100101](https://www.educ.ar/recursos/100101)                                                                                                                                                                                                                                                                                                                                                          |
| Camila O'Gorman                  | Eujanian y Pignatta, [Prismas 28, 2024](https://doi.org/10.48160/18520499prismas28.1465); [Museo Saavedra](https://buenosaires.gob.ar/museos/museo-historico-cornelio-de-saavedra/noticias/fusiliamiento-de-camila-ogorman)                                                                                                                                                                                                               |
| El Pronunciamiento de Urquiza    | [Texto en Wikisource](https://es.wikisource.org/wiki/Pronunciamiento_de_Urquiza); Nicolini, [Almanack, 2021](https://doi.org/10.1590/2236-463328ed007221)                                                                                                                                                                                                                                                                                 |
| Caseros                          | [educ.ar 111035](https://www.educ.ar/recursos/111035); elhistoriador.com.ar                                                                                                                                                                                                                                                                                                                                                               |
| La Constitución                  | Texto de 1853 en Wikisource: preámbulo, artículo 15 y trato con los indígenas                                                                                                                                                                                                                                                                                                                                                             |
| Cepeda y Pavón                   | [educ.ar 128673](https://www.educ.ar/recursos/128673); [CONICET 11336/157147](https://ri.conicet.gov.ar/handle/11336/157147)                                                                                                                                                                                                                                                                                                              |
| El Chacho y Varela               | [educ.ar 128668](https://www.educ.ar/recursos/128668), carta de Sarmiento a Mitre; elhistoriador.com.ar                                                                                                                                                                                                                                                                                                                                   |
| La Triple Alianza                | elhistoriador.com.ar, Varela y la guerra (divulgación)                                                                                                                                                                                                                                                                                                                                                                                    |
| Cerro Corá                       | Whigham y Potthast, «Refining the Numbers», _Latin American Research Review_                                                                                                                                                                                                                                                                                                                                                              |
| López Jordán                     | Museo Urquiza; [CONICET 11336/173953](https://ri.conicet.gov.ar/handle/11336/173953)                                                                                                                                                                                                                                                                                                                                                      |
| La frontera                      | [Municipio de Bolívar, 150 años de San Carlos](https://www.bolivar.gob.ar/archivos/20240408103041-.pdf)                                                                                                                                                                                                                                                                                                                                   |
| La Campaña del Desierto          | [Documento en educ.ar](https://backend.educ.ar/refactor_resource/get-attachment/22694): más de catorce mil entre muertos y prisioneros, lo mismo que suman las cifras del ministerio; Delrio, Escolar, Lenton y otros, [CONICET](https://ri.conicet.gov.ar/bitstreams/6d26101c-5fdb-4bf9-a4be-72a368428fbb/download)                                                                                                                      |
| Ochenta                          | [Ponencia en Acta Académica](https://www.aacademica.org/000-019/745.pdf)                                                                                                                                                                                                                                                                                                                                                                  |
| Los barcos                       | argentina.gob.ar, Dirección Nacional de Migraciones                                                                                                                                                                                                                                                                                                                                                                                       |
| El voto                          | [CONICET, la ley Sáenz Peña](https://www.conicet.gov.ar/la-ley-saenz-pena-y-la-fragil-transicion-hacia-la-argentina-democratica/); el coche de Yrigoyen, en [Clases de Historia](https://dialnet.unirioja.es/descarga/articulo/5171660.pdf)                                                                                                                                                                                               |
| El primer golpe                  | [Acordada de la Corte, educ.ar 128618](https://www.educ.ar/recursos/128618/acordada-de-la-corte-suprema-de-justicia-de-la-nacion)                                                                                                                                                                                                                                                                                                         |
| El peronismo                     | [educ.ar 14708](https://www.educ.ar/recursos/14708)                                                                                                                                                                                                                                                                                                                                                                                       |
| La dictadura                     | _Nunca Más_, cultura.gob.ar; Emilio Crenzel, [CONICET 11336/190296](https://ri.conicet.gov.ar/handle/11336/190296); abuelas.org.ar                                                                                                                                                                                                                                                                                                        |
| Malvinas                         | argentina.gob.ar, Ejército y Armada                                                                                                                                                                                                                                                                                                                                                                                                       |
| Volver a votar                   | [argentina.gob.ar, decreto 158](https://www.argentina.gob.ar/node/310587); [Diario de Cuyo, el Preámbulo en los actos](https://www.diariodecuyo.com.ar/argentina/Alfonsin-y-un-triunfo-que-hace-40-anos-revivio-la-democracia-20231029-0053.html)                                                                                                                                                                                         |

### Lo que se discute

- **Juramento del Pasaje.** Unos textos dicen que se juró a la Asamblea y otros que a la bandera. El libro nombra la Asamblea.
- **Las langostas de Tucumán.** Las cuenta la época, pero la tradición las agrandó.
- **Las escuelas de Belgrano.** Se discute cuál fue la primera, y si las que se abrieron en los siglos XX y XXI cumplen con la donación. Dice que tardó más de un siglo y medio.
- **Juana Azurduy.** Cambian el lugar de nacimiento (Chuquisaca o Toroca), el día de El Villar y dónde tomó la bandera. Algún texto oficial la hace morir en Jujuy; el libro no dice dónde. Las muertes de los cuatro hijos se cuentan por enfermedad.
- **Maipú.** Las bajas cambian según el parte. Lo de los libertos de Cuyo es una frase de Mitre, leída en citas de otros, y va con su nombre.
- **Tacuarembó y Andresito.** Los muertos artiguistas salen del parte portugués, así que no da el número. De Andresito no se sabe con certeza cómo ni dónde murió.
- **Pueyrredón y la invasión portuguesa.** Se discute cuánto la toleró Buenos Aires. Dice lo que consta: que no declaró la guerra y que mandó pocas armas.
- **La República de Entre Ríos.** No fue una separación: Ramírez quería una federación. **La Delfina.** Que murió por ella es tradición, y así está dicho.
- **El ejército del Perú.** Los recuentos no coinciden, pero la mayoría era chilena.
- **Los Treinta y Tres.** Hay más de una docena de listas distintas. También se discute si en la Florida se buscaba la independencia o la unión: las dos leyes son del mismo día.
- **La cabeza de Castelli.** No se sabe cuánto tiempo estuvo clavada. Dice «años».
- **La muerte de Lavalle.** Hay varias versiones de quién tiró, y quien supone un suicidio; se fecha el 8 o el 9 de octubre. Que **Fortunata García** sacó la cabeza de Avellaneda es tradición.
- **Camila O'Gorman.** Se discute su edad. El embarazo se conoce por las memorias de Antonino Reyes, y por eso el libro dice que ella lo había dicho. El artículo de _Prismas_ fecha el fusilamiento el 12 de agosto; el resto, el 18.
- **Las matanzas de Urquiza.** Se le atribuyen las de Pago Largo, India Muerta y Vences; cuánto ordenó él se discute. Dice «se le cargan».
- **San Carlos** aparece fechada el 5, el 8 y el 11 de marzo de 1872; el 8 es la más repetida. El libro dice «en marzo».
- **Paraguay.** Las estimaciones de cuánta gente murió van de menos de la mitad a dos tercios. Dice que se discuten y que varios estudios calculan más de la mitad.
- **Desaparecidos.** La CONADEP documentó 8.960 o 8.961 casos según la edición; dice «casi nueve mil», que la lista quedaba abierta, y la cifra de treinta mil de los organismos.
- **Bombardeo de 1955.** Hay 308 muertos identificados y estimaciones mayores. Dice «más de trescientas».
- **Combates de 1880.** Las cifras van de mil a tres mil muertos. El libro dice «más de mil hombres».
- **Obligado.** Cambian la duración y las bajas. Dice «más de siete horas» y no da bajas.
- **Barranca Yaco.** Quién más lo sabía sigue abierto, y así está contado.
- **Mitre y los tres meses.** Es una frase atribuida.
- **Caballos en la Pirámide de Mayo.** Tradición. **Aceite hirviendo en 1807.** Leyenda.
- **El coche de Yrigoyen.** Que la multitud desenganchó los caballos está en varias fuentes; no coinciden en qué tramo.
- **Qué era un malón.** Reclamo por raciones, represalia, guerra o negocio, según el caso. El libro nombra esas causas y cuenta también lo que hacían las tropas en las tolderías.
- **Campaña del Desierto.** Dice que muchos historiadores y los descendientes la llaman genocidio, sin esconder que hay discusión.

## Las láminas

Son obras de época o pinturas históricas posteriores, todas en Wikimedia Commons. [juego/tools/laminas.mjs](../juego/tools/laminas.mjs) baja cada una, revisa que su ficha diga la licencia que promete el libro, la recorta y le da un tono común: papel tibio y colores apagados. No toca caras ni hechos. El crédito está debajo de cada lámina, con un enlace a su ficha, y el detalle completo en [laminas.md](laminas.md).

```sh
node juego/tools/laminas.mjs            # arma las que falten
node juego/tools/laminas.mjs mayo andes # rehace las de esos capítulos
node juego/tools/papel.mjs              # la mesa y el papel del libro
```

- Los pintores del siglo XX que se usan murieron hace más de setenta años: Pedro Blanes Viale (1926), Thomas Somerscales (1927), Julio Vila y Prades (1930), Juan Lepiani (1932), Francisco Fortuny (1942), Antonio Alice (1943), Fausto Coppini (1945), Melchor Méndez Magariños (1945) y Rafael del Villar (1952). Quedó afuera _La batalla de Chacabuco_ de Pedro Subercaseaux, que murió en 1956.
- Las fotos argentinas del siglo XX están en dominio público por la ley 11.723: pasaron más de veinticinco años desde que se tomaron y veinte desde que se publicaron.
- Hay diez con licencia Creative Commons, porque son fotos recientes de lugares, objetos y cuadros viejos. Las láminas que salen de ellas conservan esa misma licencia y están marcadas como modificadas.
- No hay fotos de personas vivas.
- Las licencias de arte y textos del juego están en [LICENSE-ARTE.md](../LICENSE-ARTE.md). Estas obras no entran ahí: cada una conserva la suya, y las diez con Creative Commons están también en [THIRD_PARTY_NOTICES.txt](../THIRD_PARTY_NOTICES.txt).

## La voz

Cada capítulo tiene su voz, y las palabras entran cuando la voz las dice. Si a uno le falta, se lee en silencio, al ritmo de alguien que lee.

```sh
node juego/tools/narrar.mjs --probar                        # cuenta caracteres y no pide nada
ELEVENLABS_KEY_FILE=/ruta/a/la/clave node juego/tools/narrar.mjs
ELEVENLABS_KEY_FILE=/ruta/a/la/clave node juego/tools/narrar.mjs mayo --voz YmwwQQdY9i3i0hBWn1SD
```

Sólo pide lo que cambió. Deja los audios en `juego/public/caudillos/historia/voz/` y los tiempos de cada palabra en [juego/art/voz.json](../juego/art/voz.json); las dos cosas se guardan en el repositorio. La clave se lee del archivo y nunca se muestra. Si un texto cambia y su voz no, ese capítulo se lee en silencio y una prueba avisa.

| Voz                           | Identificador          | Por qué                                                   |
| ----------------------------- | ---------------------- | --------------------------------------------------------- |
| **Abuelo Ramón** (la elegida) | `sRJO39TFBL0JSuZYwaTn` | Hombre mayor, argentino, voz gastada: cuenta con añoranza |
| Octavio                       | `YmwwQQdY9i3i0hBWn1SD` | Narrador argentino, neutro y parejo                       |
| Juanma                        | `N6aRe3hk1YqaHDtQpTAH` | Grave, de documental                                      |

Modelo: `eleven_v4`, que sigue indicaciones. El tono de cada página y los silencios están en [juego/tools/tono.mjs](../juego/tools/tono.mjs); el texto que se ve no cambia. Las indicaciones van cortas, porque las largas a veces las lee en voz alta. Lo que vuelve se estira un poco y se lleva al mismo volumen, y para eso hace falta `ffmpeg`. Después de generar conviene pasar los audios por un transcriptor y compararlos con el texto.

**Licencia.** El [plan gratis de ElevenLabs](https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform) no permite uso comercial y obliga a dar crédito. Cualquier plan pago incluye licencia comercial, y lo generado mientras se paga se puede seguir usando después. Las voces de la biblioteca, por API, también piden un plan pago. No se clona la voz de nadie.

## La historia cambia la partida

Los capítulos de la tabla traen un solo cambio, que dura lo que dura el capítulo y es igual para todos. Los que no están se leen y no cambian nada. Quien sabe qué viene se puede preparar. Está en [reglas/epoca.blood](../reglas/epoca.blood): una tabla con la fecha histórica del capítulo, qué cambia, por cuánto se multiplica y dónde. Como va por fecha, se puede agregar un capítulo en el medio sin tocarla. El libro lo dice en la última página de cada uno, con las mismas reglas.

| Capítulo                      | Qué cambia                                                                 |
| ----------------------------- | -------------------------------------------------------------------------- |
| La revolución sale al camino  | Marchas desde el norte, 15 % más cortas                                    |
| El Éxodo Jujeño               | En el norte, los saqueos se llevan la mitad                                |
| Tucumán y Salta               | Los cuarteles del norte entrenan en un 15 % menos de tiempo                |
| San Lorenzo y la Asamblea     | Los cuarteles entrenan en un 15 % menos de tiempo                          |
| Artigas y los Pueblos Libres  | Obras del Litoral, 15 % más cortas                                         |
| La independencia              | Los chasquis tardan un 30 % menos                                          |
| Juana Azurduy                 | Marchas desde el norte, 15 % más cortas                                    |
| El cruce de los Andes         | Marchas desde Cuyo y Chile, 15 % más cortas                                |
| Maipú                         | Los cuarteles de Cuyo y Chile entrenan en un 15 % menos de tiempo          |
| Cepeda y el año veinte        | Una ciudad sin caudillo da el doble de voluntarios                         |
| La República de Entre Ríos    | Los chasquis tardan un 30 % menos                                          |
| Güemes                        | En el norte, los saqueos se llevan la mitad                                |
| La expedición al Perú         | Marchas desde Cuyo y Chile, 15 % más cortas                                |
| Los Treinta y Tres Orientales | Una ciudad sin caudillo da el doble de voluntarios                         |
| Rivadavia                     | Obras, 15 % más cortas                                                     |
| La guerra con el Brasil       | Los cuarteles entrenan en un 15 % menos de tiempo                          |
| Dorrego y Lavalle             | Marchas desde Buenos Aires y el Litoral, 15 % más cortas                   |
| Paz y Quiroga                 | Marchas desde el interior, 15 % más cortas                                 |
| El Pacto Federal              | La pulpería da un 20 % más                                                 |
| Barranca Yaco                 | Empieza el Restaurador                                                     |
| El bloqueo francés            | La pulpería da un 20 % menos y pasan más contrabandistas                   |
| Los Libres del Sur            | Sigue el bloqueo: la pulpería da un 20 % menos y pasan más contrabandistas |
| Rosas y la Mazorca            | Los chasquis tardan un 30 % menos                                          |
| La Coalición del Norte        | Marchas desde el norte, 15 % más cortas                                    |
| La Vuelta de Obligado         | La pulpería da un 20 % menos y pasan más contrabandistas                   |
| El Pronunciamiento de Urquiza | Los cuarteles del Litoral entrenan en un 15 % menos de tiempo              |

## El Restaurador y la Coalición

Desde Barranca Yaco, el día 63,5, la facción que va primera en el marcador ocupa el lugar que tuvo Rosas. Si otra la pasa, el lugar cambia de manos.

- El Restaurador tiene la aduana: a los suyos la pulpería les da un 15 % más, y al resto un 15 % menos. Nunca devuelve más del 95 % de lo que recibe, para que nadie gane cambiando ida y vuelta.
- Quien es de otra facción se puede sumar a la Coalición desde el marcador. Entre los que están adentro no se atacan. Si uno de ellos le saca una ciudad histórica al Restaurador, se le suma la milicia, como si la ciudad no hubiera tenido dueño.
- No se sale de la Coalición mientras esa facción siga primera. Si deja de serlo, el juramento no vale.
- Las juras están en la tabla `pacto` del mundo y las maneja [servidor/src/restaurador.ts](../servidor/src/restaurador.ts).

## El marcador

De las tres maneras de ganar que hay más abajo se eligió la primera, La Capital. Terminada la temporada, el libro suma un capítulo con tres páginas: lo que pasó en la historia, quién ganó en este mundo y cuántas batallas, conquistas y pueblos hubo. Nombra a los tres caudillos que más puntos le dieron a la facción que ganó.

- Los números están en `reglas/mundo.blood`: la regla 28 dice cuánto pesa cada ciudad; la 75, cuántos puntos da entre dos días de la temporada; la 76, por cuánto se multiplica su peso ese día. El servidor y el navegador usan las mismas.
- Los días son de temporada. Un mundo al doble de velocidad junta por día real el doble, y en toda la temporada, lo mismo.
- Nadie se despierta para contar. [servidor/src/marcador.ts](../servidor/src/marcador.ts) anota lo corrido cuando una ciudad cambia de dueño, cuando alguien borra su cuenta o cuando cambia su caudillo. A quien mira se le suma lo que va corriendo.
- Los puntos quedan en la facción que los ganó, aunque quien los trajo se vaya o cambie de bando.
- Un mundo que ya estaba en marcha empieza a contar la primera vez que corre con marcador.

## Quién gana en Caseros

Se eligió la primera. Las otras dos quedan anotadas.

1. **La Capital (recomendada).** Cada ciudad histórica da puntos por día a la facción que la tiene. Desde Caseros, los últimos tres días, todas valen el triple. El día 90 la facción con más puntos escribe la última página, con los nombres de sus tres jugadores que más ciudades sostuvieron.
2. **El Congreso.** El día 87 cada ciudad histórica manda un diputado de la facción que la gobierna. Gana quien junte la mayoría, y las facciones pueden pactar.
3. **Cada uno por lo suyo.** Tres tablas de personas, sin facción: el pueblo más grande, el que más batallas ganó y el que mejor defendió.

## Qué pasa después

El mundo queda abierto una semana real para leer el final y después empieza otra temporada, de nuevo en 1810. Cada uno conserva su caudillo y un recuerdo de la partida, pero no los pueblos. El marcador y la última página del libro dicen cuándo empieza la próxima. En la temporada nueva los capítulos se vuelven a abrir desde el primero, aunque ya se hayan leído. Cómo funciona está en el [README](../README.md#las-temporadas).
