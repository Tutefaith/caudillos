# Caballos y mulas que se venden

Las reglas están en `reglas/animales.blood`, el trato con las ciudades en `servidor/src/comercio.ts` y lo que se ve en `juego/src/comercio.js`, `mercado.js` y `establo.js`. Cómo nacen está en [establo.md](establo.md).

## La historia

- **El norte vivía de las mulas.** Antes de 1810 se vendían en Salta 50.000 o 60.000 por año. La guerra cortó el negocio. Entre 1826 y 1830 salieron unas 7.420 por año a Bolivia y Perú, tasadas en unos 9 pesos, y en la década de 1850 unas 10.000. [1] [2]
- **Después de la independencia se criaban más cerca.** Venían de Santiago del Estero, La Rioja, Catamarca y Tucumán, y engordaban en Salta. [3]
- **Potosí compraba.** En 1846 le compró al norte argentino 5.000 mulas y 800 caballos, y pagó la diferencia en moneda. [2]
- **Corrientes vendía caballos y mulas** al Brasil, a cambio de yerba. [4]

**Lo que está en duda.** Parish dice que el negocio de las mulas casi no se había recuperado. Conti, con las guías de la aduana, muestra que volvió desde 1826, mucho más chico. Seguimos a Conti. No encontramos ninguna fuente seria que diga que los caballos de una provincia fueran mejores: por eso no hay una raza más fuerte.

1. W. Parish, _Buenos Ayres and the Provinces of the Rio de la Plata_, 1852. [archive.org](https://archive.org/details/buenosayresprovi00pari_0)
2. V. Conti, comentarios a J. Gelman, _Boletín del Instituto Ravignani_, que cita a Dalence. [Redalyc](https://www.redalyc.org/pdf/3794/379444917019.pdf)
3. «En búsqueda de la elite salteña, 1850-1880», _Anuario IEHS_ 28, 2013. [UNICEN](https://ojs2.fch.unicen.edu.ar/ojs-3.1.0/index.php/anuario-ies/article/download/2082/1954/6263)
4. E. Schaller, «El comercio de la provincia de Corrientes durante la primera mitad del siglo XIX», _Folia Histórica del Nordeste_ 17, 2008. [UNNE](https://revistas.unne.edu.ar/index.php/fhn/article/view/3452/3099)

## Qué da cada provincia

- **Tierra de mulas:** Tucumán, Salta, Catamarca y La Rioja. Por cada dos mulas que nacen en el Establo, nace una más. Vale para todos los pueblos, también el primero y los que ya estaban.
- **Tierra de caballos:** Buenos Aires, Santa Fe, Entre Ríos y la Banda Oriental. No tienen una ventaja nueva: el pasto de los pueblos que se fundan ahí ya mantiene casi el doble de animales. El primer pueblo tiene la misma tierra en todos lados, así que ahí no se nota.

## Los números

Son decisiones de juego.

| Qué                        | Cuánto                                                  | Por qué                                                                                             |
| -------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Lo que cuenta cada uno     | Un caballo 60, una mula 150                             | Con eso se mide la regla del dos a uno. Los 60 son el oro que ahorra un jinete por usar un caballo. |
| Hasta dónde llega el trato | El triple que con los demás recursos                    | Salta queda a 105 casilleros de Buenos Aires, y sin esto no se llega de una región a otra.          |
| Salta vende mulas          | De 429 a 327 de oro cada una, según la reputación       | Más del doble de lo que vale: comprarle a una persona siempre conviene.                             |
| Corrientes vende caballos  | De 172 a 131                                            | Igual.                                                                                              |
| Potosí compra              | Mulas de 105 a 138, caballos de 42 a 55                 | Menos de lo que valen: venderle a una persona siempre conviene.                                     |
| Cuántos vende una ciudad   | 10 por día a cada caudillo, que se reponen de a poco    | Alcanza para salir de un apuro, no para vivir de eso.                                               |
| Peaje                      | El mismo porcentaje, en oro del pueblo del que salieron | Los animales no se parten. Si no alcanza el oro, pasan igual.                                       |

Van caminando: no ocupan lugar en las carretas y viajan al mismo paso. El oro para comprarlos sí va en carretas. El precio de compra se arregla al salir, y si un peaje se queda con parte del oro, se compran menos.

Los envíos programados no llevan animales, y las yeguas no se venden.

## Para que nadie haga trampa

- **Oro dando vueltas.** `reglas/animales.blood` prueba que ninguna combinación de reputaciones deja ganancia. Además se simuló el circuito entero con las reglas de verdad: ciudades, pulpería, feria y faena, todo al mejor precio posible. La mejor vuelta devuelve 90 de cada 100. De 3.000 comerciantes que compraron y vendieron al azar durante 90 días, ninguno llegó a tener más que al empezar.
- **Criar para Potosí.** Con 50 yeguas en el norte y todas las crías para mula se sacan hasta 2.981 de oro por día. Una mina de nivel 5 da más del doble. Los caballos cimarrones darían 110 por día.
- **Cuentas truchas.** Un trato no puede valer más de dos a uno, contando lo que vale cada animal. Es el mismo límite que tienen los recursos.
- **Vender dos veces el mismo animal.** Los animales salen del pueblo apenas se ofrecen, se mandan o se van con una expedición. Lo que no está en el pueblo no se puede ofrecer.
- **Que se pierdan.** Si alguien se va en medio de un trato, lo que iba para esa persona pega la vuelta y lo que ya había vendido llega igual.

## Cómo saber si sirvió

A las dos semanas, mirar en el panel cuántos de los que tienen mercado de nivel 3 cerraron un trato de animales a más de 30 casilleros. Si no llega a uno de cada cuatro, hay que ver qué falla antes de sumar otro producto.
