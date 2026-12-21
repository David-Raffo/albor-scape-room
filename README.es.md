<div align="center">

# Albor

[English](README.md) · **Español**

**Un escape room en 3D y primera persona que se juega en el navegador.**
Un faro se apaga y hay catorce barcos en el mar. La abuela de Vera, la antigua farera, guardó un amanecer debajo de la torre para una noche como esta.

### [▶ Juega en albor.raffo.dev](https://albor.raffo.dev)

![Three.js](https://img.shields.io/badge/Three.js-r170-000000?logo=threedotjs&logoColor=white)
![JavaScript](https://img.shields.io/badge/Vanilla%20JS-sin%20compilaci%C3%B3n-F7DF1E?logo=javascript&logoColor=black)
![WebGL2](https://img.shields.io/badge/WebGL-2-990000?logo=webgl&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-listo-2496ED?logo=docker&logoColor=white)
[![CI](https://github.com/David-Raffo/albor-scape-room/actions/workflows/ci.yml/badge.svg)](https://github.com/David-Raffo/albor-scape-room/actions/workflows/ci.yml)
![Licencia](https://img.shields.io/badge/licencia-MIT-blue)

<img alt="Pantalla de inicio de Albor" src="docs/capturas/inicio.jpg" width="100%">

</div>

---

## Descripción general

Eres Vera. Recorres las bóvedas que hay bajo un faro con un farol en la mano y resuelves puzles de señalar y pulsar hasta llegar a la última cámara. Es un juego corto: seis salas, una historia contada en los papeles que encuentras y un final.

No hay nada que instalar ni que descargar. Todas las texturas, los modelos y los sonidos se generan con código al cargar la página: el repositorio no contiene imágenes, modelos 3D ni audio del juego.

> Se juega en ordenador con teclado y ratón, en móvil y tablet con controles táctiles, o con mando.

## Funcionalidades

- **Un farol con tres llamas.** La ámbar alumbra lo que hay, la verde descubre lo que se escribió y la azul quita lo que estorba. La misma sala cambia con cada una.
- **Seis salas**: la sala de guardia, una rotonda, una cisterna inundada, un taller de óptica, un cuarto de cera y la última cámara.
- **Puzles que cruzan salas**, algunos en el orden que quieras: válvulas, espejos que guían un haz de luz, un teatro de sombras y más.
- **Inventario** con todos los objetos y papeles, para releerlos cuando haga falta.
- **Pistas en tres pasos**, de un empujón a la solución, y solo si las pides.
- **Mantén <kbd>Espacio</kbd>** para ver todo lo que se puede usar.
- **Tutorial sobre la marcha**: cada indicación aparece cuando hace falta y se va cuando la has hecho.
- **Controles táctiles** en móvil y tablet: un joystick flotante para caminar, deslizar para mirar y tocar las cosas para usarlas.
- **Mando** en ordenador y Android, con los nombres de los botones de Xbox, PlayStation o Nintendo.
- **Guardado automático** en el navegador.

<table>
  <tr>
    <td width="50%"><img src="docs/capturas/cisterna.jpg" alt="La cisterna"><p align="center"><sub>La cisterna</sub></p></td>
    <td width="50%"><img src="docs/capturas/espejos.jpg" alt="El taller de óptica"><p align="center"><sub>El taller de óptica</sub></p></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/capturas/llama-verde.jpg" alt="La llama verde descubre dibujos ocultos"><p align="center"><sub>La llama verde descubre dibujos ocultos</sub></p></td>
    <td width="50%"><img src="docs/capturas/sombras.jpg" alt="El teatro de sombras"><p align="center"><sub>El teatro de sombras</sub></p></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/capturas/camara.jpg" alt="La última cámara"><p align="center"><sub>La última cámara</sub></p></td>
    <td width="50%"><img src="docs/capturas/inventario.jpg" alt="Inventario"><p align="center"><sub>Inventario</sub></p></td>
  </tr>
</table>

## Controles

| Tecla | Acción |
|---|---|
| <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> | Caminar (<kbd>Mayús</kbd> para ir más rápido) |
| Ratón | Mirar alrededor |
| Clic o <kbd>E</kbd> | Usar lo que tienes en el centro de la pantalla |
| <kbd>Espacio</kbd> | Mantener para ver todo lo que se puede usar |
| <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> o rueda | Cambiar la llama |
| Clic derecho o <kbd>Q</kbd> | Alejarte de un mecanismo |
| <kbd>F</kbd> | Inventario |
| <kbd>H</kbd> | Pistas |
| <kbd>Esc</kbd> | Pausa y ajustes |

### En móvil o tablet

<img src="docs/capturas/movil.jpg" alt="Controles táctiles en un móvil" width="100%">

| Gesto | Acción |
|---|---|
| Pulgar izquierdo | Caminar. Cuanto más lejos lo arrastres, más rápido |
| Pulgar derecho | Mirar alrededor |
| Un toque | Usar lo que tocas, si estás cerca |
| Deslizar sobre una rueda o un plato | Girarlo |
| Botones de arriba | Señalar objetos, inventario, pistas y pausa |
| Llamas | Cambiar la luz del farol |

Es mejor jugar en horizontal. En Android el juego se pone a pantalla completa al girar el móvil; en iPhone, añádelo a la pantalla de inicio para jugar sin las barras del navegador.

### Con mando

| Botón | Acción |
| --- | --- |
| Stick izquierdo | Caminar; a fondo, más rápido |
| Stick derecho | Mirar |
| A / ✕ | Usar |
| B / ○ | Volver o cerrar |
| Y / △ | Mantener para ver todo lo que se puede usar |
| X / □ | Inventario |
| LB RB / L1 R1 | Luz del farol y pestañas |
| Vista / Create | Pistas |
| Menú / Options | Pausa |
| Cruceta | Elegir pieza y girar ruedas y platos en los puzles |

## Cómo funciona

**Todo es procedural.** La piedra, la madera, los azulejos y el latón se dibujan píxel a píxel al cargar, a partir de capas de ruido y con su propio relieve. Los muebles y las máquinas se construyen con primitivas, extrusiones y piezas torneadas. La música y los efectos se sintetizan con la Web Audio API, reverberación incluida.

**Pensado para ir fluido.** Cada sala se fusiona en unas pocas mallas, una por material, y solo se dibujan las salas que se ven desde donde estás. Cinco luces se reparten entre las lámparas más cercanas con un fundido, así que el coste no crece aunque haya más lámparas. Si bajan los fotogramas, el juego reduce primero la resolución y después la calidad.

**Tinta invisible.** Los dibujos ocultos son planos normales cuyo shader mezcla la llama actual con la distancia al farol, así que aparecen y se apagan según te mueves.

**Sombras de verdad con piezas sueltas.** En el teatro de sombras, cada pieza de latón está colocada en el rayo que une la lámpara con su sitio en la pared. Un shader las proyecta sobre la tela en cada fotograma, y por eso el dibujo solo encaja desde los ángulos correctos.

**Puzles comprobados.** `tests/puzles.mjs` demuestra que los espejos tienen una única solución entre 128 combinaciones y que las válvulas necesitan siete movimientos como mínimo. `tests/partida.mjs` juega la partida entera en un navegador real, con teclas y clics, desde la primera carta hasta el final.

## Empezar

```bash
git clone https://github.com/David-Raffo/albor-scape-room.git
cd albor-scape-room
cp .env.example .env
docker compose up -d --build
```

Abre <http://localhost:8080>.

No hay paso de compilación. Sin Docker sirve cualquier servidor de archivos estáticos:

```bash
python3 -m http.server 8080 -d public
```

| Variable | Por defecto | Descripción |
|---|---|---|
| `BIND` | `127.0.0.1` | Interfaz en la que se publica el contenedor. |
| `PORT` | `8080` | Puerto publicado. |

El contenedor solo sirve archivos estáticos, corre sin root y con el sistema de archivos en solo lectura, y está pensado para ir detrás de un proxy inverso con TLS.

## Pruebas

```bash
npm install
npx playwright install chromium
npm test
npm run test:partida
npm run test:movil
npm run test:mando
```

## Estructura del proyecto

```
albor-scape-room/
├── public/
│   ├── index.html     # Interfaz, menús y estilos
│   ├── main.js        # Motor, controles, puzles, pistas y guardado
│   ├── touch.js       # Controles táctiles
│   ├── pad.js         # Mando
│   ├── level.js       # Constructor de salas, colisiones y luces
│   ├── rooms.js       # Las seis salas y sus mecanismos
│   ├── ending.js      # Escena final
│   ├── util.js        # Texturas, materiales y geometría
│   ├── audio.js       # Música y efectos sintetizados
│   ├── text.js        # Historia y papeles
│   ├── fuentes/       # Alegreya, Caveat, Julius Sans One (OFL)
│   └── vendor/three/  # Three.js r170 (MIT)
├── tests/
│   ├── puzles.mjs     # Comprobador de puzles
│   └── partida.mjs    # Partida completa
├── docs/capturas/
├── nginx.conf
├── Dockerfile
└── docker-compose.yml
```

## Contribuir

Las contribuciones son bienvenidas. Lee [CONTRIBUTING.md](CONTRIBUTING.md) antes de abrir un pull request y avisa de los problemas de seguridad como se explica en [SECURITY.md](SECURITY.md). Las notas de cada versión están en [CHANGELOG.md](CHANGELOG.md).

## Licencia

Publicado con la [licencia MIT](LICENSE).
Incluye [Three.js](https://github.com/mrdoob/three.js) (MIT) y las tipografías Alegreya, Caveat y Julius Sans One (SIL Open Font License).

<div align="center"><sub>Hecho por <a href="https://github.com/David-Raffo">David Raffo</a></sub></div>
