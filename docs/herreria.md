# Lo que mejora la herrería

Qué se averiguó, qué se decidió y cómo se midió. **[T]** es una fuente de la que se consultó el texto. Las lanzas de los vecinos están en [tropas.md](tropas.md).

## Criterio

- Mejora el pueblo, no a cada soldado. Son dos ramas cortas: la tropa (armas y ropa) y las herramientas (arados, hachas y sierras, picos).
- Se hace **una a la vez** por pueblo. Elegir qué va primero es la decisión.
- **El equipo no ayuda contra la tropa que te gana.** Un lancero bien armado cae ante el fusil igual que uno sin nada. Así ninguna mejora puede dar vuelta el triángulo.
- La tropa pelea con lo que tenía su pueblo **cuando salió**. Vale igual en una batalla dirigida y en una que se resuelve sola.
- Un puesto pelea con lo que tiene el pueblo que lo mantiene. No llevan mejoras los vecinos con lanza, las torres, los bandoleros, los malones ni las ciudades sin dueño.
- Una ciudad conquistada conserva sus mejoras, como conserva sus obras.

## Los números

Están en [herreria.blood](../reglas/herreria.blood) y son **una decisión del juego**, no un dato histórico.

| Mejora           | Por nivel                  | Primer nivel cuesta                           |
| ---------------- | -------------------------- | --------------------------------------------- |
| Armas            | Pega 3 % más fuerte        | 150 de madera, 200 de oro, 150 de piedra      |
| Ropa             | Recibe 3 % menos daño      | 100 de alimento, 200 de oro, 150 de cueros    |
| Arados           | 4 % más de alimento        | 200 de madera, 100 de oro, 150 de piedra      |
| Hachas y sierras | 4 % más de madera          | 100 de alimento, 150 de oro, 200 de piedra    |
| Picos            | 4 % más de oro y de piedra | 150 de alimento, 300 de madera, 200 de piedra |

Cada nivel cuesta cuatro veces el anterior. Los tres piden la herrería en nivel 1, 4 y 7, y tardan 4, 12 y 24 horas. En el mundo rápido, la mitad.

## Cómo se midió

**El triángulo.** Batallas jugadas por el motor, gastando lo mismo, en los cuatro campos, de los dos lados y con nueve tamaños de ejército. Ganan:

| Cruce                   | Sin equipo | Todo el equipo en el que pierde | Todo el equipo en los dos |
| ----------------------- | ---------- | ------------------------------- | ------------------------- |
| Lancero contra jinete   | 100 %      | 100 %                           | 100 %                     |
| Fusilero contra lancero | 90 %       | 90 %                            | 98 %                      |
| Jinete contra fusilero  | 70 %       | 70 %                            | 88 %                      |

**Cuánto vale.** Contra una tropa igual y sin mejoras, tenerlo todo equivale a llevar entre 7 y 11 % más de hombres. Con 4 % por nivel llegaba a 21 %, y por eso quedó en 3.

**La economía.** Un pueblo simulado con sueldos y conchabados, contra el mismo sin herrería. Es lo que queda después de comer y pagar:

| Jugador muy activo          | Día 3     | Día 10    | Día 30 |
| --------------------------- | --------- | --------- | ------ |
| Primero las herramientas    | -5 a 0 %  | +1 a +5 % | +9 %   |
| Primero las armas y la ropa | -6 a -1 % | -7 a -3 % | igual  |

Quien entra dos veces por día la levanta después del día 10. Al 30 va parejo con las herramientas y 7 % abajo con las armas.

## De dónde sale

- **Armas.** Hasta agosto de 1811 la fábrica de Buenos Aires hizo 238 chuzos, 705 bayonetas y 12 fusiles. La de Caroya, en Córdoba, unos setecientos sables en 1815. En 1816 todos los herreros de Buenos Aires trabajaron en 14.000 pares de herraduras [1].
- **Ropa.** La falta de vestuario era uno de los motivos que daban los desertores. Se veía a soldados de chiripá y descalzos [2]. En las tiendas de campaña se vendían ponchos entre 1760 y 1870 [3].
- **Arados.** En la primera mitad del siglo XIX el arado de la región deja de ser solo de madera: aparecen partes de metal, sobre todo la reja de hierro, y una clavija para regular la hondura. Eso no existía en el siglo XVIII. En un inventario de Gualeguaychú de 1853, los arados valían por lo menos el doble que cualquier otra herramienta de metal [4].

**Dudas.** No apareció una fuente directa sobre hachas, sierras y picos en la región en esos años. Tampoco sobre herreros de pueblo que hicieran arados: que las herramientas salgan de este edificio es una decisión del juego.

## Fuentes

1. J. M. Mariluz Urquijo, «La industria metalúrgica rioplatense en la primera mitad del siglo XIX», _Épocas_ 1, 2007. https://p3.usal.edu.ar/index.php/epocas/article/download/360/472/1278 [T]
2. G. Di Meglio, «Soldados de la Revolución», _Anuario IEHS_ 18, 2003. https://ojs2.fch.unicen.edu.ar/ojs-3.1.0/index.php/anuario-ies/article/download/2304/2175/6514 [T]
3. C. Mayo (dir.), _Anuario IEHS_ 20, 2005 [T]
4. J. Djenderedjian, «Del arado criollo al granero del mundo», _Historia Mexicana_ 70 (1), 2020, pp. 111-112. https://www.scielo.org.mx/pdf/hm/v70n1/2448-6531-hm-70-01-99.pdf [T]
