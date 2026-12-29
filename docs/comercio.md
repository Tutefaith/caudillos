# El comercio con las ciudades

Qué vende cada ciudad, de dónde sale, qué números se eligieron y por qué. El mundo va de 1810 a 1852.

**Cómo leer las fuentes.** Como en [ciudades.md](ciudades.md): **[T]** se bajó y se consultó el texto. **[R]** se conoce por el resumen o por el fragmento que muestra un buscador. Donde hay una sola fuente y es débil, o la elección es discutible, dice **duda**. Un dato que se atribuyó a la ciudad a partir de otro más general dice **estimación**.

## Criterio

- **No hay recursos nuevos.** Lo típico de cada ciudad es uno de los cinco de siempre, con su nombre propio: la plata de Potosí es oro, la cal de Paraná es piedra, el azúcar es alimento, la yerba y la quina salen del monte y son madera.
- Muchas ciudades vendían sobre todo cueros. Donde una fuente nombra otra cosa que la distinguía, se eligió esa, y se dice.
- **Lo que cada ciudad compra es casi siempre un criterio del juego.** Compra dos cosas que no son la suya. Hay fuente solo para algunas de Bolivia [2]: La Paz compraba comida; Potosí, animales; Oruro, trigo y maíz.
- La ficha cuenta una línea sobre cada ciudad y no afirma más de lo que dice esta página. Los textos están en [trato.js](../juego/src/trato.js).

## Qué vende cada una

### Río de la Plata y el Litoral

| Ciudad                 | Vende          | Lo que se sabe                                                                                                                      | Fuentes | Duda                                                                                                    |
| ---------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------- |
| Buenos Aires           | Cueros         | Unos 2.400.000 cueros exportados por año en 1850 y 1851. Dos tercios eran de la provincia                                           | [1]     |                                                                                                         |
| Santa Fe               | Carbón de leña | 67.826 de las 69.343 fanegas que entraron a Buenos Aires por el río entre julio de 1850 y junio de 1851                             | [1]     |                                                                                                         |
| Paraná                 | Cal            | De Entre Ríos vinieron 51.352 de 55.898 fanegas ese mismo año. Burmeister vio hornos en Paraná y la cal embolsada para Buenos Aires | [1] [3] | La cifra es de toda la provincia. La visita de Burmeister es de fines de la década de 1850              |
| Corrientes             | Maderas        | Exportaba cueros, suelas, tabaco y maderas                                                                                          | [4]     | **Lo principal eran los cueros.** Se eligió la madera porque es lo que la distinguía                    |
| Concepción del Uruguay | Cueros         | Entre Ríos mandó 262.682 cueros a Buenos Aires en un año                                                                            | [1]     | **Estimación**: la cifra es de la provincia                                                             |
| Montevideo             | Cueros         | 312.613 en 1829 y 294.754 en 1830                                                                                                   | [5]     |                                                                                                         |
| Colonia                | Leña           | De la Banda Oriental vinieron 11.127 de las 16.437 carradas de leña                                                                 | [1]     | **Estimación**: la fuente no dice de qué puerto. La piedra de sus canteras no se confirmó para la época |

### El interior

| Ciudad              | Vende                 | Lo que se sabe                                                         | Fuentes | Duda                                                                           |
| ------------------- | --------------------- | ---------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------ |
| Córdoba             | Cueros                | «Sobre todo cueros y lana»                                             | [1] [6] |                                                                                |
| Río Cuarto          | Cueros                | Frontera ganadera del sur de Córdoba                                   | [7]     | **Estimación**                                                                 |
| Santiago del Estero | Trigo                 | Cosechas muy grandes. También miel y cera, que con las guerras bajaron | [1]     |                                                                                |
| Tucumán             | Maderas               | Al Litoral iban suelas, arroz, maderas y carretas                      | [1] [6] |                                                                                |
| Salta               | Azúcar                | Azúcar, tabaco, trigo y maíz de los valles                             | [1]     | Su gran negocio eran las mulas, que la guerra cortó. Las vende aparte: ver [animales.md](animales.md) |
| Jujuy               | Oro de La Rinconada   | Oro en la Puna y sal de Casabindo                                      | [1]     | Hasta 1834 fue parte de Salta                                                  |
| Catamarca           | Ají                   | Ají colorado para Buenos Aires, y algodón                              | [1]     |                                                                                |
| La Rioja            | Plata de Famatina     | Minas de Famatina y casa de moneda                                     | [1]     |                                                                                |
| San Juan            | Vinos y aguardientes  | Vino, aguardiente y cereales                                           | [1]     | Cuentan como alimento                                                          |
| Mendoza             | Harina y frutas secas | Una tabla de 1827 nombra vino, aguardiente, harina y frutas secas      | [1]     |                                                                                |
| San Luis            | Cueros                | Estancias de ganado. También el oro de La Carolina                     | [1]     |                                                                                |

### Paraguay y Bolivia

| Ciudad     | Vende                | Lo que se sabe                                                                      | Fuentes | Duda                                                                               |
| ---------- | -------------------- | ----------------------------------------------------------------------------------- | ------- | ---------------------------------------------------------------------------------- |
| Asunción   | Maderas              | Antes de 1810 bajaba 8 millones de libras de yerba, tabaco y «mucha madera valiosa» | [1]     | La yerba valía más; se la dejó a Villa Rica. Con Francia el comercio casi se cortó |
| Villa Rica | Yerba                | Zona de yerbales                                                                    | [8]     | **Duda**: una nota de diario y un resumen. No hay volúmenes                        |
| La Paz     | Quina                | 363.910 pesos de quina y cobre exportados en 1846                                   | [2]     | La cifra junta las dos cosas                                                       |
| Cochabamba | Trigo y maíz         | Abastecía a La Paz y a Oruro                                                        | [2]     |                                                                                    |
| Chuquisaca | Ají y vinos          | Ají, vinos y aguardiente de caña                                                    | [2]     |                                                                                    |
| Potosí     | Plata del Cerro Rico | Minas y Casa de Moneda                                                              | [2]     |                                                                                    |
| Santa Cruz | Azúcar               | Para toda la república, menos La Paz                                                | [2]     |                                                                                    |
| Tarija     | Maíz                 | «Hermoso maíz» y carne salada                                                       | [2]     |                                                                                    |
| Oruro      | Sal                  | La de sus lagunas se usaba en la mayoría de los pueblos                             | [2]     | También daba plata y estaño                                                        |

### Chile y Brasil

| Ciudad       | Vende                | Lo que se sabe                                                                | Fuentes | Duda                                                        |
| ------------ | -------------------- | ----------------------------------------------------------------------------- | ------- | ----------------------------------------------------------- |
| La Serena    | Cobre                | Cobre en bruto para Swansea desde 1825. Horno de reverbero de Lambert en 1831 | [9]     | También plata, en Arqueros                                  |
| Copiapó      | Plata de Chañarcillo | Descubierta en 1832                                                           | [9]     |                                                             |
| Santiago     | Trigo                | El valle central vivía del trigo                                              | [10]    |                                                             |
| Valparaíso   | Harina               | Salida del trigo y la harina de Chile                                         | [10]    | **Duda**: era un puerto de paso y no los producía           |
| Concepción   | Harina               | Molinos de Tomé desde mediados de la década de 1830                           | [11]    |                                                             |
| Porto Alegre | Cueros               | Los de las estancias de la provincia                                          | [12]    | No se confirmó cuánto trigo y mandioca vendía en estos años |
| Rio Grande   | Charque              | Puerto de salida del charque del sur                                          | [12]    |                                                             |
| São Paulo    | Azúcar               | 294.267 arrobas salieron por Santos en 1818                                   | [13]    | Hacia 1850 el café la pasa                                  |
| Cuiabá       | Oro                  | Oro y diamantes, en baja. También 5.000 cueros por año e ipecacuana           | [14]    |                                                             |

## Los números

Están en [comercio.blood](../reglas/comercio.blood). Son **una decisión de diseño**, no un dato histórico.

| Escalón        | Desde | Cambian a | Qué más da                 |
| -------------- | ----- | --------- | -------------------------- |
| Desconocido    | 0     | 70 %      |                            |
| Conocido       | 25    | 78 %      |                            |
| De confianza   | 60    | 86 %      | Abrir una casa             |
| Vecino ilustre | 85    | 92 %      | La casa junta 320 por hora |

- **Reputación.** Se empieza en 10. Suma lo que se cambia, y cada punto cuesta más que el anterior: 85 unidades con 10 puntos, 210 con 60. **Seis puntos por día y por ciudad, como mucho.** Una ayuda suma un punto cada 80, hasta 15 por crisis, aparte de ese tope, y cuenta también lo que se dio antes de que esto existiera.
- **Lo que baja.** Atacar la ciudad, 30. Saquear un pueblo a 8 celdas o menos, 8. Sin hacer nada, un punto cada dos días, y nunca por debajo de tres cuartos de lo mejor que se llegó a tener. Atacar borra ese piso.
- **La casa.** La primera cuesta 6.000 en total, la segunda una vez y media y la tercera el doble. Se levanta en 12 horas. Junta 260 por hora, como una obra de nivel 5, y guarda lo de 24 horas. Hace falta un mercado de nivel 3, 6 o 9 para tener una, dos o tres.
- **En una hambruna, una epidemia o un motín** junta la mitad, y el 80 % si su dueño ayudó en esa crisis.
- **El impuesto.** De 0 a 20 %, 10 si nadie lo toca. Se cobra cuando cargan las carretas. El aviso de cierre es de 24 horas y se devuelve la mitad de lo que costó.
- **Mundo x2.** Todos esos tiempos son la mitad.

### Por qué esos

Se simularon 30 días de alguien que entra cada 2, 6 y 12 horas, con las reglas de verdad y una economía simplificada: sin hambre ni falta de brazos, con las obras y los envíos que haría un jugador ordenado, y a 18 celdas de la ciudad. Sirve para comparar, no para predecir.

| Entra cada | Primera casa | Trae la casa por día | Con 20 % de impuesto | Funda otro pueblo | Ese pueblo da por día | Botín de quien pelea, por día |
| ---------- | ------------ | -------------------- | -------------------- | ----------------- | --------------------- | ----------------------------- |
| 2 h        | Día 8        | 6.600                | 5.800                | Día 4 o 5         | 247.000               | 14.000                        |
| 6 h        | Día 9        | 5.300                | 4.700                | Día 12 o 13       | 94.000                | 10.000                        |
| 12 h       | Día 10       | 3.600                | 3.200                | Día 19            | 30.000                | 9.400                         |

- El freno hasta la primera casa es el tope de seis puntos por día, así que entrar más seguido casi no apura.
- Empezó en 140 por hora, como una obra de nivel 3 o 4. Tardaba dos días en pagarse sin contar las carretas, y nadie la hubiera preferido a subir una mina propia. Con 260 se paga en uno.
- Otro pueblo da entre 8 y 37 veces más que una casa: la casa no reemplaza a fundar. En el modelo ese pueblo crece sin que nadie lo ataque ni le falte gente, así que en el juego la distancia es menor.
- El impuesto de siempre se lleva uno de cada diez. En 30 días fueron entre 7.800 y 15.500.

## Lo que se puede intentar

- **Fabricar recursos dando vueltas.** El mejor cambio es 92 por cada 100, y el de la pulpería o la feria, 95. Todo cambio pierde, así que ninguna vuelta termina con más de lo que salió. Hay una prueba.
- **Comprar la reputación de golpe.** El tope diario no depende de cuánto se mande ni de cuántas veces.
- **Cuentas truchas.** Ni las casas ni los cambios pasan nada a otra persona, salvo el impuesto. Una cuenta ajena que quiera alimentar a otra con eso necesita su propio pueblo, mercado, reputación de 60 y una casa de 6.000, y le pasa como mucho el 20 % de una obra de nivel 5: entre 1.250 y 1.550 por día. Mandar carretas o hacer un trato en el mercado, que ya existía, pasa mucho más. No se agregó otra traba.
- **Impuestos entre amigos.** Es igual para todas las casas de la ciudad, y tiene tope. No se puede cobrar a uno y perdonar a otro.
- **Abrir y cerrar para cobrar la devolución.** Quien cierra la suya no recupera nada de lo que costó. Si la cierra quien gobierna, vuelve la mitad, así que siempre se pierde la otra.
- **Atacar y arrepentirse.** La reputación y la casa se pierden cuando sale la tropa, aunque después vuelva.

## Qué se puede saber por esto

La ficha de una ciudad es igual la gobierne alguien o nadie. No dice quién es, ni cuánta tropa tiene, ni qué impuesto cobra hoy. Quedan dos filtraciones, y se dejaron a propósito:

- **Lo que cobraron a las carretas.** Se ve lo de la última visita. Si cobraron, alguien la gobierna. No agrega nada: unas carretas que llegan ya ven quién gobierna, como cualquier marcha.
- **El aviso de cierre.** Dice que alguien la gobierna, y no quién. Es lo mínimo que hay que contar para que el dueño pueda reaccionar.

Quien gobierna ve el nombre y la facción de quienes tienen casa ahí, y nada de lo que guardan. Si la ciudad cambia de manos, quien llega no se entera de los cierres que había ordenado el anterior: quedan sin efecto, y el dueño se entera recién cuando se cumple el plazo.

## Lo que se guarda

Cuatro tablas: `fama` (reputación), `casa`, `fisco` (el impuesto de cada ciudad) y `arreos` (los animales que una ciudad todavía le vende a cada uno ese día). Se borran con la cuenta y al abandonar. El código anterior no las mira.

## Lo que se buscó y no se confirmó

- Las canteras de piedra de Colonia entre 1810 y 1852.
- La cal de Córdoba antes de 1850.
- Astilleros en Corrientes.
- Cuánto trigo y mandioca vendía Porto Alegre, y cuánta yerba Villa Rica.

## Fuentes

1. W. Parish, _Buenos Ayres and the Provinces of the Rio de la Plata_, 2.ª ed., Londres, 1852. https://archive.org/details/buenosayresprovi00pari_0 [T]
2. J. M. Dalence, _Bosquejo estadístico de Bolivia_, Chuquisaca, 1851, con datos de 1846. https://archive.org/details/bosquejoestadist00dale [T]
3. W. N. Musich y M. Melhem, sobre el Puerto Nuevo de Paraná, XVII Jornadas Interescuelas, 2019. Cita a Burmeister. https://cdsa.aacademica.org/000-040/126.pdf [T]
4. E. Schaller, trabajos sobre la economía de Corrientes, _Folia Histórica del Nordeste_, UNNE. [R]
5. P. Sims, _Social networks and entrepreneurship: the British merchant community of Uruguay, 1830-1875_, tesis, LSE, 2014, tabla 16. https://researchonline.lse.ac.uk/id/eprint/134151/ [T]
6. C. López, "Reordenamiento de las relaciones mercantiles de Tucumán en la primera mitad del siglo XIX", 2013. Dialnet, artículo 7323236 [T]
7. Wagner, sobre la frontera ganadera de Río Cuarto. [R]
8. _Última Hora_ (Paraguay), y un artículo de Cambridge sobre la yerba mate. [R]
9. Memoria Chilena, Biblioteca Nacional de Chile, notas 727, 3703 y 92801. https://www.memoriachilena.gob.cl [T]
10. Memoria Chilena, notas 93721 y 97781 [T], 639262 y 639263 [R].
11. L. Mazzei de Grazia, "Antiguos y nuevos empresarios en la región de Concepción en el siglo XIX", Universidad de Concepción. https://revistas.udec.cl, artículo 6932 [T]
12. Berute, tesis sobre el comercio de Rio Grande do Sul, UFRGS 39411. [R]
13. M. T. Schorer Petrone, "Um comerciante do ciclo do açúcar paulista: Antônio da Silva Prado (1817-1829)", _Revista de História_, Universidad de São Paulo, artículo 126817. https://www.revistas.usp.br/revhistoria [T]
14. Mamigonian, "Inserção de Mato Grosso ao mercado nacional e a gênese de Corumbá", UFSC. [T]
