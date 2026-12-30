# Renders

Blender 4.5 LTS, Cycles por CPU. La cámara ortográfica y el sol coinciden con los del juego, por eso los sprites encajan sin 3D en tiempo real.

1. `node fetch.mjs <texturas> <modelos>` baja de Poly Haven (CC0) los recursos a `ph/tex` y `ph/mod`. Corré todo desde el directorio que contiene `work/` (estos archivos) y `ph/`. La portada usa además el cielo `wasteland_clouds_puresky` en `ph/sky.hdr`.
2. `blender -b -P work/bake.py -- s jinete 0 1 2` renderiza cuadros de una tropa, 16 direcciones por cuadro. `-- b comandancia casa` renderiza construcciones y vegetación, incluidas las de `pueblo.py` y las casas y patios del barrio, en `barrio.py` (`-- b rancho1 teja2 horno`). `blender -b -P work/bakev.py -- vaca` renderiza a los vecinos y animales de `vida.py`.
3. `blender -b -P work/icons.py -- peon oro cueros vaqueria posta chasqui puesto atalaya` renderiza íconos. `blender -b -P work/scene.py -- 1760 990 44 portada.png 238` renderiza la portada.
4. Desde la raíz del repositorio: `node tools/atlas.mjs <out>` para el campo de batalla, `node tools/atlas.mjs <out> pueblo` para los pueblos, `node tools/iconos.mjs <out>` `node tools/suelo.mjs <out>/suelo` para el pasto, la tierra y la roca (`suelos.py`) y `node tools/aire.mjs <out>/aire` para juncos, flores, pájaros y humo (`aire.py`).
5. `blender -b -P work/zanja.py` renderiza las estacas, los tramos caídos, los postes de los portones y el ícono de la zanja, y `node tools/zanja.mjs <out>` pone el ícono con los demás. La zanja no lleva renders: se pinta sobre el suelo.

## Prueba del pueblo derecho

Las calles están giradas 0,3 radianes (17°) en `src/plano.js`, y cada edificio lleva el mismo giro en su render. Para probar otro:

1. `GIRO=0 COSTADO=-.2 SUELTO=.035 blender -b -P work/bake.py -- b comandancia casa …` los renderiza de frente. `COSTADO` corre lo de atrás hacia un lado, así se sigue viendo una pared del costado, y `SUELTO` deja a cada uno apenas fuera de línea. Con `GIRO=.12 SUELTO=.04` quedan a 7° y no hace falta `COSTADO`.
2. `node tools/girar.mjs <out> <giro> <costado>` los pone en las láminas en lugar de los de antes.
3. `VITE_GIRO=<giro> bun run build` arma el juego con las calles así.

El campo conserva su giro: los surcos, las sierras y las minas están dibujados para él.
