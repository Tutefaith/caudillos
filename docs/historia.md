# La historia del mundo

Cada mundo arranca el 25 de mayo de 1810, con la Primera Junta recién jurada, y llega a fines de 1880 en noventa días. En el camino se abren los capítulos de un libro que cuenta cómo se formó el país. Este documento explica cómo funciona, de dónde sale cada cosa y qué falta decidir.

## El calendario

| Qué                            | Dónde                                                                                                       |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| Fechas y días de cada capítulo | [reglas/mundo.blood](../reglas/mundo.blood), operaciones 70 a 74. Las usan igual el servidor y el navegador |
| Día en que empezó este mundo   | Tabla `era` del mundo, en [mundo.ts](../servidor/src/mundo.ts). Se escribe una sola vez                     |
| Textos, láminas y sus autores  | [juego/src/capitulos.js](../juego/src/capitulos.js)                                                         |
| Cuándo se abre el libro        | [juego/src/cronica.js](../juego/src/cronica.js)                                                             |
| El libro                       | [juego/src/historia.js](../juego/src/historia.js), que se baja recién al abrirlo                            |

- El día 0 es la primera vez que esta versión corre en un mundo. Reiniciar o publicar de nuevo no lo mueve.
- Para que un mundo nuevo empiece en otro momento, `DOMINIOS_MAYO` lleva la fecha de su 25 de mayo de 1810 en milisegundos. Sólo se lee si el mundo todavía no tiene una guardada.
- Los años no pasan parejos: cada capítulo tiene su día y su fecha, y entre dos capítulos el tiempo corre derecho. Hay uno nuevo cada tres días.
- El servidor sabe por qué capítulo va: `era(ahora)` devuelve `{ chapter, start }`, y viaja en la respuesta de `mundo`. Hoy no cambia ninguna regla.
- Pasado el día 90 el calendario queda en diciembre de 1880 y se abre el epílogo.

| Día | Capítulo                                                                                                  | Fecha histórica                  |
| --: | --------------------------------------------------------------------------------------------------------- | -------------------------------- |
|   0 | El Virreinato                                                                                             | 1776                             |
|   0 | Las invasiones inglesas                                                                                   | 27 de junio de 1806              |
|   0 | Mayo                                                                                                      | 25 de mayo de 1810               |
|   3 | La revolución sale al camino                                                                              | 7 de noviembre de 1810           |
|   6 | El Éxodo Jujeño                                                                                           | 23 de agosto de 1812             |
|   9 | San Lorenzo y la Asamblea                                                                                 | 3 de febrero de 1813             |
|  12 | Artigas y los Pueblos Libres                                                                              | 29 de junio de 1815              |
|  15 | La independencia                                                                                          | 9 de julio de 1816               |
|  18 | El cruce de los Andes                                                                                     | 12 de febrero de 1817            |
|  21 | Cepeda y el año veinte                                                                                    | 1 de febrero de 1820             |
|  24 | Güemes                                                                                                    | 17 de junio de 1821              |
|  27 | Rivadavia                                                                                                 | 8 de febrero de 1826             |
|  30 | La guerra con el Brasil                                                                                   | 20 de febrero de 1827            |
|  33 | Dorrego y Lavalle                                                                                         | 13 de diciembre de 1828          |
|  36 | Paz y Quiroga                                                                                             | 25 de febrero de 1830            |
|  39 | El Pacto Federal                                                                                          | 4 de enero de 1831               |
|  42 | Barranca Yaco                                                                                             | 16 de febrero de 1835            |
|  45 | El bloqueo francés                                                                                        | 28 de marzo de 1838              |
|  48 | Rosas y la Mazorca                                                                                        | 1 de octubre de 1840             |
|  51 | La Guerra Grande                                                                                          | 16 de febrero de 1843            |
|  54 | La Vuelta de Obligado                                                                                     | 20 de noviembre de 1845          |
|  57 | Caseros                                                                                                   | 3 de febrero de 1852             |
|  60 | La Constitución                                                                                           | 1 de mayo de 1853                |
|  63 | Cepeda y Pavón                                                                                            | 17 de septiembre de 1861         |
|  66 | El Chacho y Varela                                                                                        | 12 de noviembre de 1863          |
|  69 | La Triple Alianza                                                                                         | 1 de mayo de 1865                |
|  72 | Cerro Corá                                                                                                | 1 de marzo de 1870               |
|  75 | López Jordán                                                                                              | 11 de abril de 1870              |
|  78 | La frontera                                                                                               | marzo de 1872                    |
|  81 | La Campaña del Desierto                                                                                   | 25 de mayo de 1879               |
|  86 | Ochenta                                                                                                   | 20 de septiembre de 1880         |
|  90 | Epílogo: Los barcos · El voto · El primer golpe · El peronismo · La dictadura · Malvinas · Volver a votar | hasta el 10 de diciembre de 1983 |

El epílogo termina el día que Alfonsín asume. No juzga presidencias ni nombra a nadie que hoy haga política.

## Cuándo se abre el libro

- Solo, una vez por capítulo, al entrar a la provincia y si hay un pueblo fundado. Quien recién llega ve la marca sobre la fecha y lo abre cuando quiere.
- Nunca sobre una batalla, otro diálogo o las Novedades. Si ese día hay Novedades, van primero y el capítulo espera en la fecha.
- A quien entra por primera vez con la partida avanzada se le muestra el último capítulo. Los demás quedan en **Crónica**, en el menú o tocando la fecha.
- Un navegador que no puede guardar nada no lo abre solo, para no repetirlo en cada visita.

## Los textos

Reglas: narrador rioplatense y sobrio; de 90 a 130 palabras por capítulo; números en palabras, para que la voz los diga bien; las citas, sólo documentadas; lo que es leyenda, dicho como leyenda. Las cosas van con su nombre: esclavitud, leva, degüello, y lo que costó la guerra en el Paraguay. Los pueblos indígenas van con el nombre que se da cada uno, más el de la época cuando hace falta para ubicarse, igual que en `docs/pueblos.md`, que es donde se discuten sus fuentes. Si un dato aparece en los dos documentos, tienen que decir lo mismo.

### Fuentes

Para cada capítulo se leyó el artículo de Wikipedia en español del hecho y se contrastó con lo que dice la tabla. Donde dice «prensa» o «divulgación», la segunda fuente es más floja, y es lo primero que convendría que revise alguien que sepa.

| Capítulo                         | Contrastado con                                                                                                                                                                                                                                                                                                      |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| El Virreinato                    | Censo de 1778, en la revista [Población de Buenos Aires](https://revista.estadisticaciudad.gob.ar)                                                                                                                                                                                                                   |
| Las invasiones inglesas          | argentina.gob.ar, efemérides del 12 de agosto y del 5 de julio; buenosaires.gob.ar, primera invasión                                                                                                                                                                                                                 |
| Mayo                             | [Acta del 25 de mayo, educ.ar](https://backend.educ.ar/refactor_resource/get-attachment/24231); [buenosaires.gob.ar](https://buenosaires.gob.ar/cultura/museos/noticias/conoce-los-sucesos-de-la-semana-de-mayo)                                                                                                     |
| La revolución sale al camino     | Propaganda en lenguas indígenas, [Ariadna Histórica](https://ojs.ehu.eus/index.php/Ariadna/article/download/16168/Presentaci%C3%B3n/59006); Instituto Belgraniano                                                                                                                                                    |
| El Éxodo Jujeño                  | argentina.gob.ar, 209.º aniversario; [educ.ar 158470](https://www.educ.ar/recursos/158470)                                                                                                                                                                                                                           |
| San Lorenzo y la Asamblea        | Instituto Sanmartiniano                                                                                                                                                                                                                                                                                              |
| Artigas y los Pueblos Libres     | Reglamento de tierras de 1815, [Uruguay Educa](https://uruguayeduca.anep.edu.uy) (la cita es textual)                                                                                                                                                                                                                |
| La independencia                 | [educ.ar 132481](https://www.educ.ar/recursos/132481) y [90055](https://www.educ.ar/recursos/90055); argentina.gob.ar, Traducciones de la Independencia                                                                                                                                                              |
| El cruce de los Andes            | cultura.gob.ar, nota 8672; Instituto Sanmartiniano                                                                                                                                                                                                                                                                   |
| Cepeda y el año veinte           | [El Litoral, motín de Arequito](https://www.ellitoral.com/opinion/motin-arequito-toda-revolucion_0_kRIKuUtK2E.html); [Infobae](https://www.infobae.com/historia/2026/02/01/cepeda-la-batalla-que-duro-minutos-la-determinacion-de-los-caudillos-y-la-caida-del-poder-porteno/) (prensa)                              |
| Güemes                           | cultura.gob.ar, nota 9135; argentina.gob.ar, Güemes y sus Infernales                                                                                                                                                                                                                                                 |
| Rivadavia                        | casarosada.gob.ar, galería de presidentes                                                                                                                                                                                                                                                                            |
| La guerra con el Brasil          | argentina.gob.ar, Nueva Historia Naval; [educ.ar 128626](https://www.educ.ar/recursos/128626), Convención Preliminar de Paz                                                                                                                                                                                          |
| Dorrego y Lavalle                | Canal 26 y Diario de Cuyo, texto de la carta a Ángela Baudrix (prensa)                                                                                                                                                                                                                                               |
| Paz y Quiroga · El Pacto Federal | La Gaceta, [el general Paz capturado](https://www.lagaceta.com.ar/nota/764183/opinion/general-paz-capturado.html) y [La Ciudadela](https://www.lagaceta.com.ar/nota/744908/opinion/cruenta-batalla-ciudadela.html) (prensa)                                                                                          |
| Barranca Yaco                    | Canal 26, ejecuciones en Plaza de Mayo (prensa)                                                                                                                                                                                                                                                                      |
| El bloqueo francés               | Convención Arana-Mackau, en [Wikisource](https://es.wikisource.org)                                                                                                                                                                                                                                                  |
| Rosas y la Mazorca               | Gabriel Di Meglio, sobre la Mazorca (CONICET); Academia Nacional de la Historia, plebiscito de 1835                                                                                                                                                                                                                  |
| La Guerra Grande                 | gub.uy, Ruta de la Guerra Grande                                                                                                                                                                                                                                                                                     |
| La Vuelta de Obligado            | cultura.gob.ar, nota 9776; [educ.ar 100101](https://www.educ.ar/recursos/100101)                                                                                                                                                                                                                                     |
| Caseros                          | [educ.ar 111035](https://www.educ.ar/recursos/111035); elhistoriador.com.ar                                                                                                                                                                                                                                          |
| La Constitución                  | Texto de 1853 en Wikisource: preámbulo, artículo 15 y trato con los indígenas                                                                                                                                                                                                                                        |
| Cepeda y Pavón                   | [educ.ar 128673](https://www.educ.ar/recursos/128673); [CONICET 11336/157147](https://ri.conicet.gov.ar/handle/11336/157147)                                                                                                                                                                                         |
| El Chacho y Varela               | [educ.ar 128668](https://www.educ.ar/recursos/128668), carta de Sarmiento a Mitre; elhistoriador.com.ar                                                                                                                                                                                                              |
| La Triple Alianza                | elhistoriador.com.ar, Varela y la guerra (divulgación)                                                                                                                                                                                                                                                               |
| Cerro Corá                       | Whigham y Potthast, «Refining the Numbers», _Latin American Research Review_                                                                                                                                                                                                                                         |
| López Jordán                     | Museo Urquiza; [CONICET 11336/173953](https://ri.conicet.gov.ar/handle/11336/173953)                                                                                                                                                                                                                                 |
| La frontera                      | [Municipio de Bolívar, 150 años de San Carlos](https://www.bolivar.gob.ar/archivos/20240408103041-.pdf)                                                                                                                                                                                                              |
| La Campaña del Desierto          | [Documento en educ.ar](https://backend.educ.ar/refactor_resource/get-attachment/22694): más de catorce mil entre muertos y prisioneros, lo mismo que suman las cifras del ministerio; Delrio, Escolar, Lenton y otros, [CONICET](https://ri.conicet.gov.ar/bitstreams/6d26101c-5fdb-4bf9-a4be-72a368428fbb/download) |
| Ochenta                          | [Ponencia en Acta Académica](https://www.aacademica.org/000-019/745.pdf)                                                                                                                                                                                                                                             |
| Los barcos                       | argentina.gob.ar, Dirección Nacional de Migraciones                                                                                                                                                                                                                                                                  |
| El voto                          | [CONICET, la ley Sáenz Peña](https://www.conicet.gov.ar/la-ley-saenz-pena-y-la-fragil-transicion-hacia-la-argentina-democratica/); el coche de Yrigoyen, en [Clases de Historia](https://dialnet.unirioja.es/descarga/articulo/5171660.pdf)                                                                          |
| El primer golpe                  | [Acordada de la Corte, educ.ar 128618](https://www.educ.ar/recursos/128618/acordada-de-la-corte-suprema-de-justicia-de-la-nacion)                                                                                                                                                                                    |
| El peronismo                     | [educ.ar 14708](https://www.educ.ar/recursos/14708)                                                                                                                                                                                                                                                                  |
| La dictadura                     | _Nunca Más_, cultura.gob.ar; Emilio Crenzel, [CONICET 11336/190296](https://ri.conicet.gov.ar/handle/11336/190296); abuelas.org.ar                                                                                                                                                                                   |
| Malvinas                         | argentina.gob.ar, Ejército y Armada                                                                                                                                                                                                                                                                                  |
| Volver a votar                   | [argentina.gob.ar, decreto 158](https://www.argentina.gob.ar/node/310587); [Diario de Cuyo, el Preámbulo en los actos](https://www.diariodecuyo.com.ar/argentina/Alfonsin-y-un-triunfo-que-hace-40-anos-revivio-la-democracia-20231029-0053.html)                                                                    |

### Lo que se discute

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

- Los pintores del siglo XX que se usan murieron hace más de setenta años: Pedro Blanes Viale (1926), Julio Vila y Prades (1930), Francisco Fortuny (1942), Antonio Alice (1943), Fausto Coppini (1945) y Melchor Méndez Magariños (1945). Quedó afuera _La batalla de Chacabuco_ de Pedro Subercaseaux, que murió en 1956.
- Las fotos argentinas del siglo XX están en dominio público por la ley 11.723: pasaron más de veinticinco años desde que se tomaron y veinte desde que se publicaron.
- Hay siete con licencia Creative Commons, porque son fotos recientes de lugares y objetos. Las láminas que salen de ellas conservan esa misma licencia y están marcadas como modificadas.
- No hay fotos de personas vivas.
- Las licencias de arte y textos del juego están en [LICENSE-ARTE.md](../LICENSE-ARTE.md). Estas obras no entran ahí: cada una conserva la suya, y las siete con Creative Commons están también en [THIRD_PARTY_NOTICES.txt](../THIRD_PARTY_NOTICES.txt).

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

## Para decidir: que la historia cambie la partida

Ninguno está hecho. Todos son chicos, duran lo que dura su capítulo, valen para todos por igual y usan cosas que el juego ya tiene.

| Capítulo                                      | Efecto                                                                                                          | Con qué se hace          |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------ |
| La revolución sale al camino                  | Las ciudades históricas del norte tienen un 20 % más de guarnición                                              | Guarnición de ciudades   |
| El Éxodo Jujeño                               | En el norte, lo que un saqueo se lleva baja a la mitad                                                          | Botín                    |
| San Lorenzo y la Asamblea · La Triple Alianza | Leva: los cuarteles entrenan un 15 % más rápido y la tropa come un 10 % más                                     | Tiempos y consumo        |
| El cruce de los Andes                         | Las marchas en Cuyo y Chile tardan un 15 % menos                                                                | Tiempo de marcha         |
| Cepeda y el año veinte                        | Conquistar una ciudad histórica da el doble de voluntarios                                                      | Premio de ciudades       |
| El bloqueo francés · Obligado                 | La pulpería cobra un 20 % más y pasan el doble de contrabandistas                                               | Pulpería y evento        |
| Rosas y la Mazorca                            | Los mangrullos ven más lejos: hay informantes en todos lados                                                    | Niebla                   |
| La Constitución                               | Tres días sin comisión en el mercado entre jugadores                                                            | Mercado                  |
| La frontera                                   | Los malones avisan antes, vienen más grandes y dejan más si los rechazás o parlamentás                          | Evento                   |
| La Campaña del Desierto                       | Se avisa en el mapa que el ejército avanza y los parlamentos se cortan. Nadie gana nada por atacar una toldería | Mapa y `docs/pueblos.md` |

Convendría empezar por el bloqueo y la leva: se notan, se entienden solos y son dos números.

## Para decidir: quién gana en 1880

1. **La Capital (recomendada).** Cada ciudad histórica da puntos por día a la facción que la tiene. Buenos Aires vale el triple desde el capítulo «Caseros». El día 90 se federaliza: la facción con más puntos escribe la última página, con los nombres de sus tres jugadores que más ciudades sostuvieron.
2. **El Congreso.** El día 86 cada ciudad histórica manda un diputado de la facción que la gobierna. Gana quien junte la mayoría, y las facciones pueden pactar.
3. **Cada uno por lo suyo.** Tres tablas de personas, sin facción: el pueblo más grande, el que más batallas ganó y el que mejor defendió.

También hay que decidir qué pasa el día 91: si el mundo sigue abierto en 1880, si empieza otro el mismo día y qué se lleva cada jugador. La recomendación es dejarlo abierto una semana para leer el epílogo y arrancar otro, conservando el caudillo y un recuerdo de la partida, pero no los pueblos.
