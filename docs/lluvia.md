# La lluvia

Llueve por provincia, según la época del año y la zona. Todos los que miran el mismo lugar ven el mismo cielo. Se ve en el pueblo, en el mapa y en las batallas. **No cambia ninguna regla**: ni cosechas, ni viajes, ni lo que ve o tira la tropa.

Las reglas están en [reglas/lluvia.blood](../reglas/lluvia.blood), el dibujo en [juego/src/lluvia.js](../juego/src/lluvia.js) y [juego/src/chaparron.js](../juego/src/chaparron.js), y el sonido en [juego/src/goteo.js](../juego/src/goteo.js).

## Criterio

- Sale solo de la fecha del mundo y de la provincia. No se guarda nada nuevo.
- Donde hay sequía no llueve.
- Un chaparrón dura entre 40 y 110 minutos, y el suelo tarda una hora más en secarse. Un año del juego pasa en unos dos días, así que la lluvia sigue el reloj de quien juega y no el calendario.
- Primero se tiene que leer el juego. Las gotas son pocas y finas, y en la batalla son menos.
- Con gráficos livianos hay muy pocas gotas y con los mínimos, ninguna. Tampoco hay si el aparato pide reducir el movimiento. El suelo mojado y los charcos quedan en todos los casos.
- El sonido está hecho pero apagado hasta que lo escuchemos. Acompaña y se va: entra en unos segundos, dura cerca de un minuto y no vuelve hasta un cuarto de hora después. Un trueno lejano, muy cada tanto y solo si llueve fuerte. No hay viento. Se apaga con el botón de Ambiente.

## Cuánto llueve

Parte del tiempo en que está lloviendo:

| Zona                 | Verano | Otoño | Invierno | Primavera |
| -------------------- | ------ | ----- | -------- | --------- |
| Norte del Litoral    | 22 %   | 23 %  | 16 %     | 24 %      |
| Río de la Plata      | 15 %   | 17 %  | 13 %     | 17 %      |
| Interior             | 13 %   | 9 %   | 3 %      | 9 %       |
| Norte húmedo         | 22 %   | 12 %  | 3 %      | 8 %       |
| Valles altos         | 18 %   | 6 %   | 1 %      | 7 %       |
| Puna                 | 7 %    | 1 %   | 0 %      | 1 %       |
| Cuyo y el oeste seco | 5 %    | 3 %   | 2 %      | 2 %       |
| Norte de Chile       | 0 %    | 1 %   | 4 %      | 0 %       |
| Centro de Chile      | 0 %    | 6 %   | 16 %     | 3 %       |
| Sur de Chile         | 3 %    | 14 %  | 24 %     | 9 %       |
| Trópico              | 24 %   | 13 %  | 5 %      | 16 %      |

En una temporada entera llueve, en promedio, en unas tres provincias a la vez, y nunca en más de diez de las veintiséis.

**Los porcentajes son una decisión del juego.** El orden entre zonas y las épocas siguen el clima real; los números, no.

## De dónde sale

- **El clima por zona.** La Mesopotamia tiene lluvia abundante todo el año y el Chaco, menos cuanto más al oeste. En Posadas caen unos 1.867 mm por año, repartidos en todos los meses. En Santiago del Estero, unos 629: 135 en enero y 2 en agosto. Son medidas modernas, no de la época. [Climate of Argentina](https://en.wikipedia.org/wiki/Climate_of_Argentina), Wikipedia, con las tablas del Servicio Meteorológico Nacional. Para Chile, el Alto Perú y el trópico usamos lo que se sabe en general, sin una fuente propia.
- **Carretas atascadas.** Juan Agustín García cuenta en _La ciudad indiana_ que en los pantanos de los alrededores de Buenos Aires se veían «las carretas y bueyes atollados y el trigo y demás frutos cubiertos de agua». Es de antes de 1810. Lo cita Roberto L. Elissalde en [La Nación](https://www.lanacion.com.ar/economia/campo/aventuras-e-incomodidades-de-los-viajes-en-carreta-nid16042022/).
- **Un ejército bajo la lluvia.** La marcha de Belgrano por la Mesopotamia hacia el Paraguay, a fines de 1810, cruzó ríos de hasta cien metros de ancho y zonas pantanosas, en temporada de calor y de lluvias abundantes. Lo cuenta un historiador del Archivo de Corrientes en [Infobae](https://www.infobae.com/sociedad/2020/02/27/el-archivo-historico-de-corrientes-que-custodia-cartas-ineditas-de-manuel-belgrano/).
