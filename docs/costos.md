# Lo que cuestan las obras del campo

Mejorar una obra que da un recurso no pide ese recurso. La chacra no pide alimento, el aserradero no pide madera, la mina no pide oro, la cantera no pide piedra y la vaquería no pide cueros. Los precios están en [reglas/mundo.blood](../reglas/mundo.blood).

**Los números son una decisión del juego**, no un dato histórico.

## Por qué

- Así se lee solo: si te falta oro, mejorás la mina.
- Quien se queda sin un recurso puede mejorar lo que lo da, salvo una veta agotada. Antes, con cero de oro no se podía mejorar la mina.

## Los números

Lo que pedía del recurso propio se repartió entre los otros que ya pedía, en proporción. El total no cambia. Nivel 1, y cada nivel cuesta 1,58 veces el anterior:

| Obra       | Total | Antes: alimento, madera, oro, piedra | Ahora         |
| ---------- | ----- | ------------------------------------ | ------------- |
| Chacra     | 200   | 30, 70, 50, 50                       | 0, 80, 60, 60 |
| Aserradero | 180   | 50, 40, 40, 50                       | 65, 0, 50, 65 |
| Mina       | 260   | 60, 80, 40, 80                       | 70, 95, 0, 95 |
| Cantera    | 210   | 50, 80, 60, 20                       | 55, 90, 65, 0 |
| Vaquería   | 210   | 50, 0, 80, 80                        | igual         |

En los niveles altos cada recurso se redondea a 5 por separado, así que el total puede variar hasta 10.

Lo que se paga es al encargar la obra, y las obras no se cancelan. Las que ya estaban en marcha siguieron igual.

## Cómo se midió

Con las reglas del juego, incluidas las minas que se agotan: la gente que llega, come y cobra, la leña, el tope del galpón y dos obras a la vez. Son 24 órdenes de obras distintos, los mismos antes y después. Todos empiezan por aserradero, mina y cantera, y siguen los consejos del juego con las obras cercanas cambiadas de lugar. Si no alcanza para una obra, se hace otra de las cinco que siguen.

| Pueblo                          | Mira cada | Hora de la obra 10 | De la 20  | De la 40    | Obras al día 3 | Al día 7      |
| ------------------------------- | --------- | ------------------ | --------- | ----------- | -------------- | ------------- |
| Primero                         | 10 min    | 1,2 → 1,2          | 8,0 → 8,0 | 20,2 → 20,4 | 109,6 → 108,6  | 157 → 157     |
| Primero                         | 2 h       | 8 → 8              | 18 → 18   | 38,1 → 38,1 | 72 → 72        | 152,9 → 152,9 |
| Primero                         | 6 h       | 24 → 24            | 54 → 54   | 114 → 114   | 24 → 24        | 56 → 56       |
| Segundo, en pampa con poca mina | 10 min    | 0,7 → 0,7          | 1,5 → 1,5 | 26,4 → 30,1 | 49,4 → 47,8    | 77,2 → 74,1   |
| Segundo, en pampa con poca mina | 2 h       | 8 → 8              | 18 → 18   | 43,6 → 50,9 | 45,4 → 43,9    | 75,0 → 71,7   |
| Segundo, en pampa con poca mina | 6 h       | 24 → 24            | 54 → 54   | 114 → 114   | 24 → 24        | 55,7 → 55,4   |

- **El arranque no se frena.** Con lo que se recibe al empezar se pagan las mismas ocho primeras obras de los consejos, antes y después. El primer pueblo tiene siempre la misma tierra, también en la pampa.
- **La piedra pasa a ser lo que más falta**, y el oro falta menos. Solo lo nota quien entra a cada rato: siguiendo los consejos al pie de la letra, la obra 20 llega a las 9,4 horas y no a las 8,9, y la 40 a las 24,7 y no a las 23,5.
- **Donde más se siente es en un segundo pueblo en la pampa**, con una mina y una cantera solas y rindiendo una parte: tiene un 4 % menos de obras a la semana. No se traba, y el primer pueblo le puede mandar piedra.
- **Con mucha tropa para alimentar mejora**, porque la chacra ya no pide alimento.

Probamos otros repartos con el mismo total, cargando más madera y menos piedra. En la pampa con monte ayudan, pero en la que tiene un solo aserradero frenan más que este. Por eso quedó el reparto parejo.

### Con la mina o la cantera agotada

Un pueblo con todo en el mismo nivel, que entra cada 2 horas y consigue en el mercado lo que le falta. «Cambiado» es lo que entrega en 12 días para terminar las mismas obras.

| Nivel | Agotada    | Hora de la obra 20 | De la 40    | Cambiado          |
| ----- | ---------- | ------------------ | ----------- | ----------------- |
| 4     | Ninguna    | 18,4 → 18,4        | 40,0 → 39,9 | 35.652 → 47.669   |
| 4     | La mina    | 19,8 → 20,2        | 50,8 → 51,7 | 153.966 → 169.141 |
| 4     | La cantera | 20,5 → 20,5        | 52,8 → 54,0 | 193.642 → 214.398 |
| 4     | Las dos    | 27,6 → 29,2        | 80,1 → 82,9 | 263.421 → 285.597 |
| 7     | La mina    | 34,4 → 35,1        | —           | 108.729 → 119.587 |
| 7     | La cantera | 35,0 → 35,4        | —           | 134.419 → 149.208 |
| 7     | Las dos    | 51,2 → 51,7        | —           | 183.605 → 199.372 |

Tarda hasta un 6 % más y entrega entre un 8 y un 11 % más en el mercado. Ninguno se queda trabado.

La cuenta no mira ataques, tratos con otros, eventos ni el entrenamiento de tropa.
