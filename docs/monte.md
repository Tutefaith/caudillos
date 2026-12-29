# El monte en las batallas

Qué hace el monte en el campo de batalla, dónde lo hay y cómo se midió. **[T]** es una fuente de la que se consultó el texto.

## Criterio

- El monte esconde a los dos bandos por igual. Adentro se ve poco, y desde afuera no se sabe quién hay hasta estar cerca.
- Frena más a los de a caballo que a los de a pie, y casi no deja pasar un cañón. El jinete pierde el paso y la carga, y nada más.
- No cambia quién le gana a quién: lancero a jinete, jinete a fusilero y fusilero a lancero.
- Se rodea. Ningún paso obligado queda tapado por árboles, y nadie arranca adentro.
- Los árboles sueltos siguen siendo un adorno. Lo que frena y esconde se ve como una mancha tupida y oscura, con el suelo en sombra, y está en el minimapa.
- Depende de la tierra donde se pelea. En la pampa no hay.

## Los números

Están en [monte.blood](../reglas/monte.blood) y son **una decisión del juego**, no un dato histórico.

| Qué                                         | Cuánto                               |
| ------------------------------------------- | ------------------------------------ |
| Hasta dónde ve quien está adentro           | 5, en vez de 11 a pie o 16 a caballo |
| Desde dónde lo ven                          | 5, salvo que haya tirado o pegado    |
| Marcha a pie                                | 28 % más lenta                       |
| Marcha a caballo, también lanceros montados | 58 % más lenta                       |
| Marcha de un cañón                          | 70 % más lenta                       |
| Golpe de un jinete entre los árboles        | 20 % menos                           |
| Cuánto del campo ocupa                      | Entre 5 y 7 %                        |

Cada monte tiene su gemelo del otro lado del campo. Ninguno toca el agua, las piedras, los campamentos, los edificios de un pueblo ni los lugares donde forman los ejércitos.

**La tropa sola.** Los jinetes y los cañones rodean el monte si pueden, y los jinetes no persiguen a nadie ahí adentro salvo que se lo ordenen. La gente de a pie lo cruza cuando le conviene.

**La máquina.** Juega con lo mismo que ve su bando. Deja para la infantería a quien se metió en el monte. Cuando defiende y tiene lanceros que alcancen para la línea, esconde a uno de cada cuatro fusileros y los hace tirar cuando el enemigo ya está encima. Cuando ataca y no encuentra a nadie, revisa el monte.

**Quien no dirige la batalla.** La cuenta que decide esos resultados es la misma en los dos terrenos. Se la comparó con batallas jugadas en campo abierto: acierta quién gana en el 90 a 92 % con monte y en el 90 a 93 % sin monte. Contra pueblos, 90 y 88 %. No hizo falta cambiarla.

## Dónde hay

En los casilleros de monte del mapa siempre. En la sierra y en la costa de los ríos, si alrededor hay bastante monte. En la pampa, nunca. Es un tercio del país:

| Provincia                     | Casilleros con monte |
| ----------------------------- | -------------------- |
| Santiago del Estero           | 80 %                 |
| Chaco                         | 77 %                 |
| Paraguay                      | 67 %                 |
| Tucumán                       | 63 %                 |
| Corrientes                    | 44 %                 |
| Entre Ríos                    | 43 %                 |
| San Luis                      | 29 %                 |
| Santa Fe                      | 14 %                 |
| Buenos Aires                  | 7 %                  |
| Mendoza, San Juan y Catamarca | 0 %                  |

El tipo de tierra sale de los mismos datos que el mapa: ver [mapa.md](mapa.md). Coincide con las regiones de vegetación de Cabrera [1]: el Chaco seco cubre todo Santiago del Estero, el este de Salta y el extremo este de Tucumán. El Espinal es un arco alrededor de la pampa, "desde el centro de Corrientes y el norte de Entre Ríos, a través de Santa Fe y Córdoba, por San Luis". La Provincia Pampeana la describe "sin árboles".

En los duelos y en la práctica hay monte solo en la Llanura del Litoral. Las batallas que ya habían empezado y las prácticas guardadas siguen con el campo que tenían.

## Cómo se midió

Batallas jugadas enteras por el motor, en los cuatro campos, con la máquina de los dos lados.

**El triángulo**, gastando lo mismo, 48 batallas por cruce. Ganan:

| Cruce                                | Campo abierto | Con monte |
| ------------------------------------ | ------------- | --------- |
| Lancero contra jinete                | 100 %         | 100 %     |
| Jinete contra fusilero               | 100 %         | 100 %     |
| Fusilero contra lancero, si ataca    | 92 %          | 96 %      |
| Fusilero contra lancero, si defiende | 87 %          | 90 %      |

**Las mezclas**, 32 batallas por casilla. Cada número es cuántas gana el que ataca, sin monte y con monte. En campo abierto los dos gastan lo mismo; contra un pueblo, el que ataca lleva 30 % más. Con cañones lleva dos, y lo que cuestan sale de la tropa.

| Contra tercios de cada tropa | Campo    | Campo, con cañones | Pueblo    | Pueblo, con cañones |
| ---------------------------- | -------- | ------------------ | --------- | ------------------- |
| Lanceros                     | 100 / 84 | 34 / 53            | 100 / 100 | 100 / 100           |
| Fusileros                    | 28 / 34  | 0 / 3              | 100 / 100 | 91 / 88             |
| Jinetes                      | 0 / 0    | 22 / 6             | 75 / 31   | 91 / 78             |
| Lanceros y fusileros         | 72 / 63  | 13 / 9             | 100 / 100 | 97 / 100            |
| Fusileros y jinetes          | 38 / 22  | 0 / 6              | 91 / 91   | 88 / 84             |
| Lanceros y jinetes           | 3 / 0    | 34 / 44            | 94 / 94   | 100 / 94            |
| Tercios de cada una          | 50 / 19  | 13 / 6             | 100 / 97  | 94 / 97             |

| Contra lanceros y fusileros | Campo     | Campo, con cañones | Pueblo    | Pueblo, con cañones |
| --------------------------- | --------- | ------------------ | --------- | ------------------- |
| Lanceros                    | 0 / 0     | 9 / 13             | 97 / 97   | 91 / 75             |
| Fusileros                   | 100 / 100 | 19 / 28            | 100 / 100 | 100 / 97            |
| Jinetes                     | 0 / 0     | 22 / 13            | 47 / 16   | 97 / 66             |
| Lanceros y fusileros        | 53 / 22   | 3 / 0              | 100 / 100 | 94 / 94             |
| Fusileros y jinetes         | 78 / 47   | 25 / 16            | 100 / 100 | 97 / 94             |
| Lanceros y jinetes          | 0 / 0     | 34 / 6             | 72 / 53   | 91 / 94             |
| Tercios de cada una         | 41 / 9    | 9 / 13             | 100 / 100 | 91 / 88             |

- **El monte ayuda al que espera.** Con fuerzas iguales, sin monte el que ataca gana 59 de cada 100. Con monte, entre 19 y 50. Con un 10 % más de tropa gana casi siempre en los dos: lo que se lleva el monte equivale a un 4 o 5 % de tropa.
- **Ir solo con jinetes rinde menos** donde hay monte, sobre todo contra un pueblo.
- Con 32 batallas por casilla, una diferencia de menos de 20 puntos puede ser azar.
- Las batallas duran lo mismo: 49 segundos en promedio sin monte y 50 con monte. Ninguna llegó al límite de tiempo por el monte.

**Lo que cuesta.** Con unos 180 soldados y cañones, calcular un turno lleva entre 0,4 y 1,2 ms con monte y entre 0,6 y 1,4 sin monte. Preparar un cuadro de la pantalla lleva 4,5 ms con monte y 4,1 sin monte.

**Lo que falta.** Son batallas de máquina contra máquina. Cómo lo usa la gente se va a ver jugando.

## Fuentes

1. [T] Á. L. Cabrera, "Esquema fitogeográfico de la República Argentina", _Revista del Museo de La Plata_, 1953. https://publicaciones.fcnym.unlp.edu.ar/rmlp/article/view/1755/648

La emboscada de fusileros es una decisión del juego. No se buscó una batalla concreta de la que copiarla.
