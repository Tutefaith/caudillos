<!-- claude-projects-attribution: {"github_login":"Tutefaith"} -->
_Requested by **mateo** · [project thread](https://claude.ai/code/project/chan_016YhNvb7ANntxqjJYEkEaFA?thread=cmsg_016YhNvb7ANntxqjJYEkEaFA8HqxvHPfmaqPY3TrdfdyJr)_

Hoy en caudillos.xyz titilan pedazos de lanceros, caballos y bueyes encima de los vecinos y los animales del pueblo. Este cambio lo corrige.

![Primero el juego publicado; después, la misma escena antes y ahora](https://raw.githubusercontent.com/Tutefaith/caudillos/capturas-figuras/antes-y-ahora.gif)

[El mismo video en MP4](https://github.com/Tutefaith/caudillos/blob/capturas-figuras/antes-y-ahora.mp4), con mejor calidad.

## Cómo se ve el error

Aparece un rectángulo con parte de otra figura, pegado a alguien que está en pantalla. Cambia o desaparece de un cuadro a otro. Se nota más de cerca y cuando hay carretas o tropa apenas fuera de la vista.

![En el juego publicado: caballos cortados en el corral y un buey sobre el hachero](https://raw.githubusercontent.com/Tutefaith/caudillos/capturas-figuras/en-el-juego.jpg)

## Cuál es la causa

Cada figura se dibuja en su celda de una lámina compartida, y después esa celda va a la pantalla. En `Figures.render()`, de `figuras.js`:

1. Las que quedan apenas fuera del cuadro no reciben celda (`item.seen` es falso), pero siguen en la lista porque su sombra puede entrar en pantalla.
2. Iban al mismo grupo que las de poco detalle, así que además de la sombra se dibujaba su cuerpo.
3. Como no tienen celda, nadie escribía la suya en su fila de la tabla. Quedaban ahí la posición y el recorte de quien usó esa fila en un cuadro anterior.
4. El cuerpo caía en ese lugar viejo de la lámina, que ahora es la celda de otro.

Titila porque el reparto de filas y celdas cambia según quién entra y sale de la vista.

## Cómo se arregla

Quienes están fuera del cuadro van a una tercera lista, aparte de los dos niveles de detalle. Esa lista entra en el mapa de sombras y no en la lámina, así que sus sombras se siguen viendo como antes.

## Cómo queda

![Antes y ahora, con bueyes y con lanceros fuera del cuadro](https://raw.githubusercontent.com/Tutefaith/caudillos/capturas-figuras/antes-y-ahora.png)

La comparación usa los modelos y el dibujo de figuras del juego en una escena armada para repetir el error, con el mismo movimiento de cámara en las dos versiones.

## Qué probé y qué no

- Sumé una prueba con dos figuras a la vista y tres afuera: las cinco dan sombra y solo dos se pintan. Sin el arreglo falla, porque pinta las cinco.
- Pasan las 1120 pruebas del juego, el servidor, el panel y el bot, sobre el último `main`.
- No lo probé en un teléfono ni repetí dentro del pueblo completo la escena exacta del video.

**Cuánto pesa:** no suma archivos al juego; son unas pocas líneas en `figuras.js`. Las capturas están en otra rama de mi fork.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01KfkftyBK2LyTLZasf92mQK
