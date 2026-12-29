# La tropa prestada

Desde un grupo de la charla se pueden pedir soldados para defender un pueblo, igual que se piden recursos. Quien los manda los presta: siguen siendo suyos. Las reglas están en [reglas/auxilio.blood](../reglas/auxilio.blood), el servidor en [auxilio.ts](../servidor/src/auxilio.ts) y [apoyo.ts](../servidor/src/apoyo.ts), y lo que se ve en [auxilio.js](../juego/src/auxilio.js).

## Cómo funciona

| Qué                | Cómo                                                                                                                                                                                   |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Quién              | Caudillos de la misma facción, en el mismo mundo y en el mismo grupo. Con la protección de principiante se puede pedir, pero no mandar.                                                |
| A quién se manda   | Lanceros, fusileros y jinetes con su caballo. Ni el caudillo, ni su partida, ni cañones, ni caballos sueltos.                                                                          |
| Quién los dirige   | El dueño del pueblo, en la batalla. No puede atacar con ellos, mandarlos a otro lado ni despedirlos.                                                                                   |
| Quién los mantiene | Comen del galpón que defienden. El sueldo lo paga el pueblo que los mandó, y ahí siguen ocupando su lugar.                                                                             |
| Cuánto se quedan   | 48 horas. Un pedido nuevo de ese pueblo las renueva. Quien los mandó los llama cuando quiere, y quien los tiene los puede mandar de vuelta. En medio de una batalla no se mueve nadie. |
| Qué ve cada uno    | Quien los manda sabe dónde están y cómo les fue. No ve el pueblo, ni lo que hay cerca, ni quién viene.                                                                                 |

Se van solos si el pueblo se queda sin comida, si no hay oro para pagarles o si alguno cambia de facción. No pasan hambre ni desertan.

## En la batalla

- En la defensa entran hasta 110. Si entre todos son más, cada uno pone su parte y el resto espera adentro, para el ataque siguiente.
- Pelean con las armas del pueblo que defienden, porque un bando lleva un solo equipo. Los vecinos con lanza salen igual que antes.
- Si nadie dirige, la batalla se resuelve sola contando a todos.
- Las bajas se reparten en proporción a cuántos puso cada uno, por tipo de tropa.
- **Los heridos** se curan en el hospital de quien los mandó, con las cuentas de quien pelea lejos.
- **Los caballos** de los jinetes que caen: si la defensa gana, la mitad vuelve al pueblo que los mandó, como con la tropa propia. Si pierde, se los lleva el que ganó.
- Cada uno recibe su parte de la batalla.

## Si algo cambia

| Qué pasa                               | Qué hace la tropa                                                           |
| -------------------------------------- | --------------------------------------------------------------------------- |
| El amigo pierde el pueblo              | Los que quedaron vuelven a su casa.                                         |
| El pueblo cambia de dueño en el camino | Pegan la vuelta.                                                            |
| Quien los pidió borra la cuenta        | Vuelven a su casa.                                                          |
| Quien los mandó borra la cuenta        | Se van con su dueño.                                                        |
| Se pierde la ciudad que los mandó      | Pasan a otro pueblo de su dueño, que les paga y adonde vuelven.             |
| El pueblo está recién fundado          | Se puede pedir igual. No ocupan lugar, pero comen de lo poco que hay.       |
| Hay cañones, Cabildo o afueras         | No cambia nada: la tropa prestada no cuenta como gente ni tropa del pueblo. |

## El tope

Un pueblo puede tener **55 soldados prestados**, sumando los que están, los que vienen y los que esperan adentro. Son la mitad de una defensa completa. Sin contar a los que esperan, una facción grande podría dejar cientos en un pueblo y no habría forma de tomarlo.

Está en un solo lugar, `LENT` en [reglas/auxilio.blood](../reglas/auxilio.blood), y las horas en `LOAN`, al lado.

Lo medimos con las cuentas del juego, 3.000 veces por renglón. Ataca un ejército de 110 con partes iguales de cada tropa, una y otra vez, hasta que el pueblo cae:

| Tropa propia | Prestada | Frena el primer ataque | Ataques que aguanta | Bajas del atacante |
| ------------ | -------- | ---------------------- | ------------------- | ------------------ |
| 30           | 0        | 0 %                    | 0                   | 11                 |
| 30           | 55       | 10 %                   | 0,1                 | 52                 |
| 30           | 165      | 69 %                   | 1,2                 | 167                |
| 60           | 0        | 0 %                    | 0                   | 28                 |
| 60           | 55       | 73 %                   | 0,7                 | 105                |
| 60           | 165      | 70 %                   | 1,3                 | 183                |
| 110          | 0        | 76 %                   | 0,8                 | 104                |
| 110          | 55       | 70 %                   | 1,0                 | 142                |
| 110          | 165      | 70 %                   | 1,6                 | 216                |

Con 55 prestados, un pueblo a medio defender se vuelve difícil. Uno casi vacío sigue cayendo, y a uno lleno le agrega poco. Las diferencias de unos pocos puntos entre renglones son azar.
