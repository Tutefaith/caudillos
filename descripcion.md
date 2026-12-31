Cada facción tiene su tropa distinguida con figura propia, la herrería se ve en la ropa y las armas, y todas las tropas se mueven con más peso. Es solo dibujo: no cambia ninguna regla ni ningún número de combate.

![Una batalla](https://raw.githubusercontent.com/Tutefaith/caudillos/capturas-tropas-distinguidas/batalla.gif)

**[Video completo en Full HD](https://github.com/Tutefaith/caudillos/blob/capturas-tropas-distinguidas/todo-fullhd.mp4)** (77 segundos) · **[Antes y ahora de los movimientos](https://github.com/Tutefaith/caudillos/blob/capturas-tropas-distinguidas/antes-y-ahora.mp4)**

## Tropas distinguidas

Son las que el juego ya nombra en `civs`. El color del bando sigue en la ropa.

| Facción | Tropa |
| --- | --- |
| Unitarios | Coracero de Lavalle |
| Liga del Interior | Fusilero veterano |
| Federales bonaerenses | Colorado del Monte |
| Federales del Litoral | Lancero del Litoral |
| Federales del Interior | Montonero |

![Las cinco, de frente](https://raw.githubusercontent.com/Tutefaith/caudillos/capturas-tropas-distinguidas/de-frente.jpg)

[Las cinco, de atrás](https://github.com/Tutefaith/caudillos/blob/capturas-tropas-distinguidas/de-atras.jpg)

## La herrería a la vista

En batalla, las tropas comunes, las distinguidas y el caudillo muestran los niveles de armas y de ropa de su bando, que la batalla ya guarda.

| Nivel | Qué se suma |
| --- | --- |
| 1 | Detalles blancos: penacho y banda |
| 2 | Dorados: hombreras, bordes y armas más grandes |
| 3 | Capa y bandera |

Los fusileros, en vez de capa y bandera, llevan una mochila que se va cargando.

![En el juego](https://raw.githubusercontent.com/Tutefaith/caudillos/capturas-tropas-distinguidas/en-el-juego.jpg)

## Movimientos y aspecto

Las figuras nuevas se apoyan en estos cambios, por eso van juntos. Si preferís verlos por separado, los divido en dos PR.

- **Movimientos:** golpes con más recorrido, guardia entre golpe y golpe, carga de la caballería, bayoneta del fusilero de cerca y caídas nuevas. Los golpes siguen cayendo a los 0,35 s.
- **Separación:** en el cuerpo a cuerpo, los enemigos se dibujan hasta 0,6 más atrás para que no queden uno adentro del otro.
- **Aspecto:** figuras más robustas, un poco más grandes en batalla (`TROOPER` pasa de 0,80 a 0,92), con luz más cálida y colores más vivos. La luz vale también para los animales.
- **Paneles:** peón, lancero, fusilero y jinete usan las pinturas que ya estaban en `art/caudillos.png`.

## Cómo funciona

`galas.mjs` arma piezas que cuelgan de los huesos de una figura ya hecha (`gala-*.glb`). Se bajan solo cuando alguien las lleva. El recuadro de cada figura crece justo lo que ocupa lo que tiene puesto. Está explicado en `docs/figuras.md`.

## Peso: esto lo tenés que decidir vos

La carpeta de figuras pasa de 4,9 a 7,2 MB. `CONTRIBUTING.md` dice que ya está en su tope, y este PR lo sube: en `docs/figuras.md` de 4,5 a 7,5 MB, y en `revisar.mjs` el de las personas de 2,8 a 4,5 MB. Si es demasiado, se puede recortar.

## Pruebas

- Está al día con `main` (157c929), con el arreglo de #204 incluido.
- Compila. Pasan las 661 pruebas de `juego`, las 21 de `admin` y las 43 de `discord`.
- Pasan también las 423 del `servidor`, que este PR no toca.
- **Rendimiento:** 120 jinetes en un celular simulado, con el procesador 4 veces más lento y una corrida de cada uno. Sin herrería, 16,1 ms de mediana por cuadro y 25,2 en el p95. Con todo en nivel 3, 15,2 y 27,5.
- **Sin probar:** un celular de verdad y una placa de video real.
- **Límites:** con «Gráficos livianos» no se ve nada de esto en batalla, porque ahí las tropas son imágenes. Las piezas de la herrería no proyectan sombra propia.

## Origen del arte

Las figuras nuevas se armaron con el taller del repositorio y los mismos materiales libres que ya usa. Las piezas de la herrería las hace `galas.mjs`, y las pinturas de los paneles ya estaban en `art/`. No se sumó ninguna fuente nueva.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01KfkftxjQnTnHieWcakQAm2
