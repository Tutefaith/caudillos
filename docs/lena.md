# La leña

Desde los 150 vecinos, un pueblo gasta un poco de madera por hora para cocinar y calentarse. En otoño es más y en invierno, bastante más. Las reglas están en [reglas/lena.blood](../reglas/lena.blood) y lo que se lee en el juego, en [juego/src/lena.js](../juego/src/lena.js).

**Los números son una decisión del juego.** No buscamos cuánta leña usaba un pueblo de la época.

## Criterio

- No tiene que trabar a nadie. El alimento y el oro ya son gastos por hora, y la madera hace falta para las obras.
- Crece con la gente, y la gente crece con las casas. La tropa no cuenta.
- La estación es la de la fecha que se ve arriba. Un año del juego pasa en unos dos días, pero no parejo: el invierno más corto dura 4 horas y el más largo, unos dos días y tres cuartos. Por eso el pueblo dice cuánto falta para la próxima estación y cuánto va a gastar.
- Sale primero de la madera que entra en esa hora y después de la guardada. Quien no entra en todo el día no pierde nada más que eso.
- Si falta, viene gente más despacio y nacen menos chicos. Se arregla sola apenas vuelve a haber madera. Nadie se muere ni se va, y ninguna obra empezada se frena.
- La piedra queda afuera.

## Los números

| Qué                        | Cuánto                                                                            |
| -------------------------- | --------------------------------------------------------------------------------- |
| Vecinos que juntan la suya | Los primeros 150 de cada pueblo                                                   |
| Primavera y verano         | 0,05 de madera por hora cada uno de los demás                                     |
| Otoño                      | 0,08                                                                              |
| Invierno                   | 0,12                                                                              |
| Sin nada de leña           | Llega un 20 % menos de gente y nacen 20 % menos chicos. Si falta parte, menos     |
| Un pueblo nuevo            | Sin gasto los primeros 3 días, la mitad en el mundo rápido                        |
| Los pueblos que ya había   | Sin gasto 4 días desde la publicación, para que no coincida con la de los sueldos |

Un pueblo de 400 vecinos gasta 13 en verano y 30 en invierno.

## Cómo se midió

Con las reglas del juego, 90 días desde cero, cada uno con y sin leña. Los niveles son la suma de todas las obras. «Más en una hora» es la hora en que la leña se llevó la mayor parte de la madera que entraba.

| Pueblo                                          | Días hasta 50 niveles, sin → con | Días hasta 100      | Niveles y vecinos al día 30, sin → con | Al día 90, sin → con  | Madera que se va en leña | En invierno | Más en una hora | Horas sin leña |
| ----------------------------------------------- | -------------------------------- | ------------------- | -------------------------------------- | --------------------- | ------------------------ | ----------- | --------------- | -------------- |
| Chico, una vez por día                          | 23 → 23                          | no llega → no llega | 62 y 240 → 62 y 240                    | 66 y 240 → 66 y 240   | 1,5 %                    | 2,5 %       | 3,0 %           | 0              |
| Parejo, una vez por día                         | 23 → 23                          | 48 → 48             | 62 y 303 → 62 y 303                    | 182 y 628 → 182 y 628 | 1,7 %                    | 2,8 %       | 3,5 %           | 0              |
| Parejo, cuatro veces por día                    | 5,8 → 5,8                        | 12 → 12             | 242 y 747 → 242 y 747                  | 300 y 821 → 300 y 821 | 1,1 %                    | 1,8 %       | 3,2 %           | 0              |
| Volcado al comercio, tres veces por día         | 8 → 8                            | 16,4 → 16,4         | 181 y 604 → 181 y 604                  | 300 y 876 → 300 y 876 | 1,3 %                    | 2,2 %       | 18,6 %          | 0              |
| Volcado a la guerra, tres veces por día         | 8 → 8                            | 16,4 → 16,4         | 180 y 554 → 180 y 554                  | 300 y 736 → 300 y 736 | 1,4 %                    | 2,3 %       | 10,9 %          | 0              |
| Parejo, cada hora                               | 1,3 → 1,3                        | 2,6 → 2,6           | 300 y 821 → 300 y 821                  | 300 y 821 → 300 y 821 | 1,0 %                    | 1,7 %       | 2,2 %           | 0              |
| Volcado a la guerra, cada hora                  | 4,2 → 4,1                        | 5,9 → 5,8           | 300 y 736 → 300 y 736                  | 300 y 736 → 300 y 736 | 1,2 %                    | 1,8 %       | 4,8 %           | 0              |
| Volcado al comercio, cada hora                  | 5,6 → 5,7                        | 7,5 → 7,7           | 300 y 876 → 300 y 876                  | 300 y 876 → 300 y 876 | 1,1 %                    | 1,7 %       | 8,2 %           | 0              |
| Con los aserraderos muy atrasados, cada 3 horas | 2,9 → 2,9                        | 6 → 6               | 300 y 821 → 300 y 821                  | 300 y 821 → 300 y 821 | 1,2 %                    | 1,9 %       | 10,9 %          | 0              |

En los pueblos que entran pocas veces por día no se atrasa nada. En los que se juegan cada hora y dejan de lado los aserraderos, llegar a 50 o 100 niveles tarda unas horas más, y al mes están igual. Ninguno se quedó sin leña.

La simulación no cuenta saqueos, tratos con otros ni eventos.
