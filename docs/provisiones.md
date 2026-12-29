# Las provisiones de una expedición

Quien ataca lejos carga la comida del viaje en mulas. Las cuentas están en [reglas/provisiones.blood](../reglas/provisiones.blood), las hace el servidor en [servidor/src/provisiones.ts](../servidor/src/provisiones.ts) y el navegador las adelanta en [juego/src/provisiones.js](../juego/src/provisiones.js).

## Cómo funciona

- **Cerca, con lo puesto.** Si la ida y la vuelta suman hasta 2 horas (unas 24 celdas a pie o 38 a caballo) no hacen falta comida ni mulas. Los mantiene su pueblo, como siempre.
- **Lejos, con carga.** Sale del galpón lo que comen en la ida y la vuelta, más un 10 %. Cada soldado lleva lo de sus dos primeras horas, y una mula lleva 60 de alimento de lo que falta. Sin comida o sin mulas no salen.
- **Llevar de más.** Es la comida de la vuelta para una persona por cada cuatro soldados.
- **En el camino** se gasta hora por hora. Mientras tanto, su pueblo no les da de comer: les sigue pagando y les guarda el lugar. Esperar frente al enemigo no gasta.
- **Al ganar**, uno de cada cinco vencidos que cayeron se rinde. Los heridos que se salvan y vuelven a su pueblo no entran en esa cuenta. Vuelven con los tuyos los que se puedan alimentar, y a los demás los sueltan. Los que llegan son gente libre que se queda a vivir en el pueblo si hay lugar, no soldados. Si fueron con lo puesto, se suma uno por cada soldado que cayó. Los guerreros de los pueblos originarios nunca se llevan.
- **Al volver**, la comida que sobró va al galpón y las mulas al establo.
- **Si no vuelve nadie**, la comida y las mulas quedan para quien defendió su pueblo.
- **Cambiar de rumbo** solo se puede hacia donde alcance la comida para ir y volver.

Es solo para los ataques. Defender, mandar tropa a un pueblo propio, fundar, levantar un puesto, comerciar y volver a casa siguen como antes. Las marchas que ya estaban en camino cuando esto salió terminan con las reglas viejas.

En el mundo rápido se marcha y se come al doble de velocidad: el mismo viaje lleva la misma comida.

Nadie ve la carga de los demás. Quien es atacado se entera de lo que llevaban recién si se queda con eso.

## Cuánto cuesta

Medido con caminos reales del mapa y la tropa típica de cada momento:

| Tropa | 60 celdas | 120 celdas |
| --- | --- | --- |
| 14 soldados (día 3) | 140 de alimento y 2 mulas | 280 y 4 |
| 48 soldados (día 10) | 560 y 6 | 1.119 y 15 |
| 90 soldados (día 30) | 1.099 y 11 | 2.197 y 30 |

Un viaje de 60 celdas es más o menos media hora de las chacras de ese pueblo.

## Qué se sabe

- **Las mulas.** El Ejército de los Andes salió de Cuyo en 1817 con unos 6.000 hombres, 10.000 mulas y 1.600 caballos, y con 3.500 arrobas de charqui y galleta para quince días ([Bichos de Campo](https://bichosdecampo.com/con-que-viveres-cruzo-san-martin-la-cordillera), que cita al historiador Pablo Camogli).
- **Los vencidos.** Después de la batalla de Salta, en 1813, Belgrano dejó libres a los rendidos con el juramento de no volver a tomar las armas, y con ese gesto ganó para su causa a varios de ellos ([Wikipedia](https://es.wikipedia.org/wiki/Batalla_de_Salta)). De ahí salen las dos suertes del juego: soltarlos o que se sumen.

## Qué está en duda

- No encontramos cuánto cargaba una mula de la época en una fuente seria. Los 60 de alimento son un número del juego. Como referencia, una mula de ejército actual carga unos 72 kilos ([Wikipedia](https://es.wikipedia.org/wiki/Mula_(animal))).
- No encontramos cuántos vencidos se quedaban con el vencedor. Que se rinda uno de cada cinco es un número del juego.
