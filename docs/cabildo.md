# El Cabildo

Los vecinos traen asuntos a quien gobierna, para que un solo pueblo dé algo que decidir cada vez que se entra. Las reglas están en [cabildo.blood](../reglas/cabildo.blood) y los asuntos en [cabildo.ts](../servidor/src/cabildo.ts). Son **una decisión de diseño**, no un dato histórico.

| Asunto                 | Una respuesta                                    | La otra         |
| ---------------------- | ------------------------------------------------ | --------------- |
| Hacienda sin marca     | Cueros                                           | Alimento        |
| El maestro de obras    | La obra más larga termina hasta 3 horas antes    | Madera y piedra |
| Familias en el camino  | Se quedan 12 personas                            | Oro             |
| Puestos en la plaza    | Oro                                              | Madera y piedra |
| Vecinos que se ofrecen | 5 de tus hombres pasan a ser lanceros, sin costo | Alimento        |
| Pleito por los bueyes  | Madera                                           | Piedra          |
| Un año flojo           | Respeto                                          | Oro             |

- **Salen de lo que pasa en el pueblo.** El maestro aparece si hay una obra larga, las familias si hay lugar, los lanceros si hay cuartel y sobra comida.
- **Llega uno cada 20 horas y esperan hasta tres.** Quien duerme o falta dos días no pierde ninguno. No hay avisos en el celular ni reloj a la vista.
- **Ignorarlos no castiga:** el pueblo sigue igual que hoy.
- **Llegan solo al primer pueblo**, desde la comandancia en nivel 3. Tener más pueblos no trae más asuntos.
- Los recursos equivalen a 4 horas de todo lo que produce ese pueblo. Pueden pasar el galpón, pero solo hasta el doble. Quien ya tenía más lo conserva, y cada respuesta dice antes de elegir cuánto entra de verdad.

## Por qué esos números

Simulado 90 días con las reglas de verdad y un jugador ordenado, al que nadie ataca.

Cuánto más se junta en total respondiendo que sin responder, eligiendo siempre recursos:

| Entra cada | Día 10 | Día 30 | Día 90 |
| ---------- | ------ | ------ | ------ |
| 2 horas    | 22 %   | 20 %   | 20 %   |
| 8 horas    | 9 %    | 19 %   | 20 %   |
| 24 horas   | 0 %    | 3 %    | 19 %   |

Si elige gente, tropa y respeto cuando puede, junta entre 9 y 12 % más de recursos al día 90, y se queda además con lo otro. Las obras no van más rápido por esto: las frena el tiempo, no la falta de recursos.

Dos pueblos contra uno, los dos respondiendo, al día 90: 29 % más entrando cada 2 horas y 26 % cada 8. Sin Cabildo eran 35 % y 31 %.

## Por qué hasta el doble del galpón

Hasta fines de diciembre de 2026 entraba todo, sin límite. Simulado 90 días con el servidor de verdad, un pueblo que respondía siempre juntaba entre 2 y 2,8 millones de un solo recurso, con un galpón de 37.000. Así el galpón dejaba de importar, y un saqueo no movía nada.

Con el tope, lo más que se junta es 74.000. Cinco maneras de jugar, en tres zonas, terminan todas sus obras casi el mismo día que antes: medio día de diferencia como mucho.
