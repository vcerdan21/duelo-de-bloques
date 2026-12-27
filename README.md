# ROW CRASH 1vs1

Bloques 1 contra 1 en tiempo real. Borras líneas, encadenas combos y, cada X puntos, le quitas una línea del campo a tu rival.

Juega en https://row-crash.vcerdan21.workers.dev

## Modos

- **Historia**: 50 niveles en 5 mundos, cada vez más difíciles. Funciona sin conexión.
- **Clásico**: sin rival, a por tu récord (uno por tamaño de campo). Por fases: cada una da un cambio de piezas. La partida se guarda sola. Funciona sin conexión.
- **Máquina**: duelo libre contra la IA (fácil, normal, difícil, experto). Funciona sin conexión.
- **Amigo**: online con un código de sala de 4 letras. Funciona entre redes distintas (wifi contra datos móviles).

## Modo historia

| Tipo de nivel | Qué hay que hacer |
|---|---|
| Puntos (`pts`) | Llegar a X puntos con las jugadas contadas |
| Rescate (`gem`) | Romper todos los cristales de un tablero casi cerrado |
| Puzle (`puz`) | Vaciar el tablero o romper los cristales con piezas fijas; se puede deshacer y pedir pista |
| Duelo (`duel`) | 1 contra 1 contra un rival con su ritmo y sus power-ups; el nivel 10 de cada mundo es un jefe |

Desde el mundo 2, algunos niveles tienen peligros cada pocas jugadas: caen piedras, terremotos, piezas malditas o el campo se encoge.
Cada nivel da de 1 a 3 estrellas. Tras 4 derrotas en el mismo nivel se puede saltar.

El mapa es un camino que sube por los cinco mundos, dibujado en SVG dentro de `index.html`: `SCENES` tiene el paisaje de cada mundo, `ART` los adornos y `GATES` las puertas entre mundos.

Los niveles están en la lista `LEVELS` de `index.html`: `n` tamaño del campo, `goal` puntos, `mv` jugadas, `e` jugadas sobrantes para 2 y 3 estrellas,
`b` tablero inicial (`#` bloque, `o` piedra, `*` cristal), `h` piezas del puzle, `s` su solución, `hz` peligro, `hard` y `help` lo difíciles que salen las piezas.
En los duelos, `min`/`max` es lo que tarda el rival (ms), `noise` cuánto se equivoca y `fx` cuántos puntos necesita él para atacar respecto a ti.

## Power-ups

Salen dentro de un bloque de las piezas y se activan al borrar su línea. Si vas perdiendo, te salen más.

| Power-up | Efecto |
|---|---|
| Bomba | Revienta los bloques de alrededor (3×3) |
| Rayo | Borra toda su fila y su columna |
| Estrella | Puntos dobles en esa jugada |
| Hielo | Congela al rival 5 segundos |
| Bloques falsos | Le caen 3 bloques de piedra al rival |
| Escudo | Para lo siguiente que te mande el rival |
| Ladrón | Le quitas al rival la mitad de su barra de ataque |
| Pieza maldita | Una pieza del rival se vuelve grande e incómoda (siempre una que aún quepa) |
| Terremoto | Desliza una fila del rival y le descoloca los huecos |
| Reconstruir | Recuperas una línea perdida de tu campo (solo sale si has perdido alguna) |
| Imán | Tus bloques caen y tapan huecos; si completan filas, se rompen en cascada |

## Perfil, monedas, cofres, tienda y mochila

El menú de inicio tiene tu nombre, tu nivel con el premio del siguiente, la racha de la semana y el botón de jugar siempre a la vista.

- **Monedas**: ganar un duelo da 40 (80 con racha de 2 días o más) y un cofre de plata; perder da 10. Clásico y la historia también dan monedas.
- **Subir de nivel**: monedas, un cofre de oro y, en los niveles 10, 20 y 30, un premio exclusivo que no se vende (marco animado, título Veterano y tema Aurora).
- **Racha**: al séptimo día seguido jugando sale el cofre de la semana.
- **Cofres** (caben 4 en la mochila): monedas, potenciadores y a veces algo de la tienda.
- **Tienda**: temas de bloques, marcos, fondos de tablero, avatares y títulos, con una oferta cada día. Solo cambian cómo se ve el juego. El catálogo está en `SHOP`, dentro de `index.html`.
- **Mochila**: potenciadores que se llevan a una partida (uno por partida, se gasta al empezar). Contra un amigo no se usan.

| Potenciador | Efecto | Dónde vale |
|---|---|---|
| Escudo inicial | Para el primer ataque del rival | Máquina e historia |
| Bomba inicial | Una de tus primeras piezas trae una bomba | Máquina, historia y clásico |
| Línea de más | La primera línea que te quiten vuelve sola | Máquina e historia |
| Cambio extra | Un cambio de piezas más | Clásico |

Todo se guarda en el móvil (`duelo-tienda-v1` en el almacenamiento del navegador).
Contra la máquina el rival es simplemente «La máquina», sin cara ni nombre; los personajes solo salen en la historia.

## Archivos

- `index.html`: el juego entero (HTML, CSS y JS en un solo archivo, sin dependencias externas).
- `sw.js`: service worker; guarda el juego en el dispositivo para jugar sin conexión. Sube el número de `CACHE` al cambiar archivos.
- `manifest.webmanifest`, `icons/`, `fonts/rubik.woff2`: instalación como app, iconos y tipografía (local, sin Google Fonts).

## Cómo funciona el modo amigo

Los dos móviles no se conectan directamente entre sí (eso fallaba entre redes distintas): se hablan a través de una sala en
nuestro propio servidor de Cloudflare (`servidor/salas.js`, un Durable Object por sala). La sala solo pasa los mensajes de uno
a otro; no guarda partidas ni datos personales. En `index.html` la conexión es `salaLink`; si se corta, vuelve sola, y lo
importante (ataques, fin de ronda) se repite hasta que el otro confirma que le ha llegado.

La configuración está en `wrangler.jsonc`. Para probarlo en local: `npx wrangler dev`.
La copia de GitHub Pages no tiene servidor y usa las salas de https://row-crash.vcerdan21.workers.dev.
Si se estrena dominio hay que cambiar `WEB` y la dirección de `og:image` en `index.html`.
