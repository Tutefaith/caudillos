# Zanja y palo a pique

Cómo se defiende un pueblo con una zanja y con estacas, de dónde sale y cómo se midió. **[T]** es una fuente de la que se consultó el texto.

## Criterio

- Es una obra del pueblo. Los tres primeros niveles cavan la zanja y desde el cuarto se suman las estacas, una al lado de la otra: palo a pique.
- Ayuda al que defiende sin decidir por él. Todo pueblo se puede atacar, también sin cañones.
- Nadie queda encerrado, ni adentro ni afuera. Hay siempre tres portones abiertos.
- Los que viven ahí pasan sin trabarse. Los que atacan se frenan, y los de a caballo más que nadie.
- Rinde si hay quien tire desde adentro. Es un parapeto, no un ejército.
- Los pueblos que ya existían empiezan sin ella, y las batallas en marcha siguen como empezaron.

## De época

Las guardias de la frontera se cerraban así. Azara, que las recorrió en 1796, describe fuertes con "estacada y foso", y dice por qué alcanzaba con poco: el enemigo venía a caballo, con bolas y lanza, y un "cuadrilongo de simple estacada" "no lo han de romper bolas ni lanzas, mucho menos defendiéndolas con armas de fuego" [1]. De ahí salen tres reglas: el jinete es el que más la sufre, contra la madera hace poco, y la estacada vale si hay fusiles detrás.

El fuerte El Zanjón, en 1777, era "un quadrilongo" "defendido de Palo a Pique con Mil Postes de Yandubay sin Foso". El de Arrecifes, en 1766, tenía un lado de palo a pique, con 148 palos de ñandubay, y los otros de piedra. El de Salto cerraba dos frentes con foso y palizadas, y el de Chascomús, de adobe y de 1784, tenía un foso alrededor [2]. En Bahía Blanca se cavó la llamada Zanja de Rosas en 1833 y 1834 [3].

Las medidas que se conocen son de zanjas de frontera posteriores a la época del juego. La de Alsina, de 1876, tenía unos 3 metros de ancho y 2 de hondo [3], y Ebelot la da en 2,60 arriba, 0,50 abajo y 1,75 de profundidad [4]. La del juego se dibuja con esa forma.

**Lo que es decisión del juego:** que un pueblo cualquiera se la pueda hacer, los tres portones sin hojas que cerrar y todos los números que siguen. Azara dice que las poblaciones necesitarían "estacadas ó foso, ó con un muro de adobes ó tapia" [1], o sea que en general no las tenían.

## Los números

Están en [zanja.blood](../reglas/zanja.blood).

| Qué                                   | Nivel 1 | Nivel 3 | Nivel 4 | Nivel 7 | Nivel 10 |
| ------------------------------------- | ------- | ------- | ------- | ------- | -------- |
| Marcha en la zanja, a pie             | -46 %   | -58 %   | -58 %   | -58 %   | -58 %    |
| Marcha en la zanja, a caballo         | -66 %   | -78 %   | -78 %   | -78 %   | -78 %    |
| Marcha en la zanja, con un cañón      | -76 %   | -88 %   | -88 %   | -88 %   | -88 %    |
| Marcha en un portón                   | -31 %   | -33 %   | -34 %   | -37 %   | -40 %    |
| Golpe de quien ataca, desde la zanja  | -20 %   | -20 %   | -20 %   | -20 %   | -20 %    |
| Golpe de quien ataca, en un portón    | -2 %    | -6 %    | -8 %    | -14 %   | -20 %    |
| Tiros de afuera que tapan las estacas | 0       | 0       | 35 %    | 44 %    | 53 %     |
| Cuánto aguanta cada tramo             | 0       | 0       | 500     | 680     | 860      |

Son 16 tramos y tres portones. En los edificios de los Federales del Litoral cada tramo aguanta 35 % más, como el resto. Todo lo de la tabla es solo para el que ataca.

**Abrir una brecha.** Un cañón la abre desde lejos. A mano la abren mejor los lanceros. Un jinete hace el 40 % y un fusilero, el 15 %. La brecha queda abierta hasta que termina la batalla.

**La máquina que ataca.** Con cañones, abre una brecha con ellos y los demás los cuidan. Sin cañones, pero con bastantes fusileros, manda diez lanceros a las estacas mientras los fusileros los cubren. Si no, entra por los portones.

**La máquina que defiende.** Los fusileros tiran desde atrás de las estacas. Los lanceros esperan al costado del portón más cercano al enemigo, y los jinetes más atrás. Si hay pocos fusileros propios, esperan fuera del alcance de los de afuera. Salen si ya los hirieron a la mitad o si afuera casi no hay más que fusileros.

**Quien no dirige la batalla.** En la cuenta, la defensa suma según el nivel y cuántos fusileros tenga. Con la mitad de fusileros: 2 % en el nivel 1, 6 % en el 3, 10 % en el 4 y 19 % en el 10. Sin fusileros suma un tercio de eso, y si son todos, hasta 32 %. Con dos cañones del otro lado no suma nada.

**Lo que cuesta.** El nivel 1 pide la comandancia en 2, 80 de alimento, 140 de madera, 30 de oro, 40 de piedra y 20 de cueros. Los demás suben como en cualquier obra.

## Cómo se midió

@@TABLAS@@

## Cómo se ve

En el pueblo rodea las manzanas de la fundación, más afuera que en la batalla, con un portón en cada calle que la cruza. Las casas que crecen después no se le ponen encima. En la batalla rodea la comandancia, y los tramos rotos quedan con los palos caídos.

Los palos se modelaron en Blender ([zanja.py](../juego/art/blender/zanja.py)). La zanja no es un objeto: es tierra cavada, pintada sobre el suelo del lugar.

Preparar un cuadro del pueblo lleva 3,8 ms con palo a pique y 3,0 sin nada. En la batalla lleva 3,4 en los dos casos.

## Fuentes

1. [T] F. de Azara, _Diario de un reconocimiento de la guardia y fortines_, 1796. https://www.gutenberg.org/ebooks/19496
2. [T] A. A. Aguirre y E. Iraola, "Puestos fronterizos, guardias, fortines y fuertes de la frontera rioplatense tardocolonial", _Fronteras de la Historia_ 27 (1), 2022. https://www.redalyc.org/journal/833/83369932008/83369932008.pdf
3. [T] H. Tomassini, "Estructuras defensivas de cavado (Bahía Blanca, siglo XIX)", _Vestígios_ 14 (1), 2020. https://periodicos.ufmg.br/index.php/vestigios/article/download/19273/16736/55770
4. [T] M. C. Panizza, sobre la Zanja de Alsina y sus evidencias materiales, repositorio SEDICI de la UNLP. https://sedici.unlp.edu.ar/bitstream/handle/10915/198292/Documento_completo.pdf?sequence=1
