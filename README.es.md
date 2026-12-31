# xmas-kit

Decoración navideña sin dependencias para cualquier web: nieve que cae, nieve acumulada sobre tus paneles, una guirnalda de luces, un árbol, un gorro de Papá Noel en tu logo y un botón para apagarlo todo.

Versión en inglés: [README.md](README.md).

Estado: publicada en npm y con licencia MIT. El único entorno es el navegador: sin framework, sin dependencias, 44 KB minificada (17 KB comprimida).

![Una página con todas las decoraciones: guirnalda, copos, nieve en los paneles, árbol, gorro en el logo y el botón](docs/images/overview.webp)

## Qué hace

| Decoración | Qué obtienes |
| --- | --- |
| `snow` | Un único canvas fijo con nieve en capas de profundidad. Se pausa con la pestaña oculta y baja la cantidad de copos si los fotogramas se alargan. |
| `caps` | Un montículo de nieve apoyado sobre cada elemento que marques, que sigue su ancho y el radio de sus esquinas superiores. |
| `lights` | Una guirnalda que cuelga del borde superior de la ventana o de un elemento, con un pulso de luz que recorre las bombillas al ritmo de un villancico. También un hilo de puntos de luz enredado en un título, o una cortina de ellos. |
| `tree` | Un árbol pequeño plantado sobre el borde superior de un elemento, o fijo en una esquina de la ventana. Sus luces pulsan de arriba abajo con el mismo compás que la guirnalda. |
| `hat` | Un gorro de Papá Noel que se apoya en la esquina de tu logo y escala con él. |
| `toggle` | Un botón flotante que apaga todo y recuerda la elección. |

![El árbol, el gorro y el botón de cerca](docs/images/close-ups.webp)

Todo se dibuja con SVG y canvas incluidos en la librería. No se descarga nada y no hace falta ninguna imagen.

## Instalación

```bash
pnpm add xmas-kit
```

También valen `npm install xmas-kit` y `yarn add xmas-kit`. Sin paso de compilación, carga la versión de etiqueta de script desde un CDN:

```html
<script src="https://cdn.jsdelivr.net/npm/xmas-kit@0/dist/xmas-kit.global.js"></script>
```

## Inicio rápido

Con una etiqueta de script:

```html
<script src="https://cdn.jsdelivr.net/npm/xmas-kit@0/dist/xmas-kit.global.js"></script>
<script>
  XmasKit.init();
</script>
```

Como módulo ES:

```ts
import { init } from "xmas-kit";

const kit = init({
  snow: true,
  caps: { selector: ".card, .panel" },
  lights: { target: "header" },
  hat: { target: ".logo" },
  tree: { target: ".hero-image" },
  toggle: true,
});
```

Todas las decoraciones están encendidas por defecto, cada una con sus valores. Pasa un objeto para cambiar sus opciones o `false` para quitarla: `init({ tree: false, hat: false })`. Solo `accumulate` está apagada hasta que la pides.

Las decoraciones solo actúan entre el 1 de diciembre y el 6 de enero. Fuera de esa ventana `init` devuelve un kit inerte y no toca nada. Con `season: false` quedan activas todo el año, o define tu propia ventana.

## Opciones

### `season`

| Opción | Por defecto | Qué hace |
| --- | --- | --- |
| `season` | `{ from: "12-01", to: "01-06" }` | Ventana como `MM-DD`. Puede cruzar el fin de año. `false` desactiva la comprobación. |
| `storageKey` | `"xmas-kit:enabled"` | Clave de `localStorage` donde se guarda si está encendido o apagado. |

Una ventana inválida lanza un `RangeError`.

### `accumulate`

| Opción | Por defecto | Qué hace |
| --- | --- | --- |
| `accumulate` | `false` | Con `true`, la nieve de los paneles y del árbol empieza como una capa fina y se acumula, cada panel a su ritmo. |
| `seconds` | `20` | Tiempo hasta que toda la nieve está a su altura completa: `accumulate: { seconds: 40 }`. |

![El mismo panel y su árbol al abrir la página, a los nueve segundos y a los veinte](docs/images/accumulate.webp)

La nieve sigue por donde iba al cambiar de página en la misma pestaña. Empieza de nuevo al recargar, al volver a encender las decoraciones, en una pestaña nueva y pasadas doce horas. Con `prefers-reduced-motion: reduce` sale a su altura completa desde el principio.

### `snow`

| Opción | Por defecto | Qué hace |
| --- | --- | --- |
| `style` | `"dots"` | `"dots"` para copos redondos. `"crystals"` para copos de verdad delante, con cuatro formas de 11 a 18 px que giran despacio, puntos pequeños detrás y la mitad de copos. |
| `density` | `1` | Un copo por cada 10 000 px² aproximadamente, entre 8 y 600 copos. |
| `speed` | `1` | Multiplicador de la velocidad de caída. |
| `size` | `[2, 9]` | Rango de diámetro de los puntos en píxeles. Con `"crystals"` los puntos solo usan la mitad menor del rango. |
| `wind` | `12` | Deriva lateral. |
| `color` | `"#ffffff"` | Color de los copos. |
| `opacity` | `0.9` | Opacidad máxima. |
| `zIndex` | `9998` | Orden de apilado del canvas. |

![Los dos estilos de nieve: puntos y copos con forma](docs/images/snow-styles.webp)

### `caps`

| Opción | Por defecto | Qué hace |
| --- | --- | --- |
| `selector` | `"[data-xmas-cap]"` | Elementos que reciben nieve encima. |
| `depth` | según el ancho, de 8 a 26 px | Altura del montículo. |
| `color` | `"#ffffff"` | Color de la parte alta de la nieve. |
| `zIndex` | `1` | Orden de apilado. |

Los elementos nuevos que coincidan se detectan solos y la nieve sigue su ancho cuando cambian de tamaño. Los elementos que recortan su contenido (`overflow` distinto de `visible`) reciben la nieve en una capa hermana colocada sobre su borde superior.

### `lights`

| Opción | Por defecto | Qué hace |
| --- | --- | --- |
| `target` | ninguno | Selector del elemento del que cuelga la guirnalda. Sin él, queda fija en el borde superior de la ventana. |
| `style` | `"bulbs"` | `"bulbs"` para la guirnalda de bombillas de colores. `"tangled"` para un hilo de puntos de luz que pasa por delante y por detrás de las letras de un título. `"curtain"` para una cortina de hilos finos de luz, cada uno de un largo. |
| `colors` | `#ff6b5e`, `#ffc65a`, `#6fd48a`, `#8fd0ff` | Colores de las luces, mezclados sin más de dos iguales seguidos. Los puntos de luz son blanco cálido (`#ffc46b`) por defecto. |
| `wireColor` | `"#5b6f88"` | Color del cable. Con los puntos de luz, por defecto casi no se ve. |
| `spacing` | `26` | Píxeles entre bombillas, nunca menos de 26. Solo para `"bulbs"`. |
| `arcs` | según el ancho | Número de arcos que hace el cable entre ganchos. Nunca más que bombillas. Solo para `"bulbs"`. |
| `maxDrop` | sin límite | Altura máxima en píxeles, luces incluidas. La guirnalda solo cuelga menos con ella, nunca más: por debajo de unos 19 px el cable queda recto y las bombillas siguen necesitando esa altura. En la cortina es hasta dónde llegan los hilos más largos, 56 por defecto y 16 como mínimo. |
| `twinkle` | `true` | Las bombillas pulsan en cuatro grupos al ritmo de «Jingle Bells», sin audio. Los puntos de luz respiran uno a uno. Usa `false` para dejarlas encendidas y fijas. |
| `zIndex` | `2` | Orden de apilado. |

![Los tres estilos de luces: bombillas, enredada y cortina](docs/images/light-styles.webp)

Para subrayar un título con un solo arco poco profundo, pon detrás un bloque vacío con el ancho del texto y reserva debajo esa misma altura:

```ts
init({ lights: { target: ".title-lights", arcs: 1, maxDrop: 44 } });
```

El resplandor suave de las luces se desvanece unos píxeles más allá de `maxDrop`.

Los puntos de luz están pensados para títulos:

```ts
init({ lights: { target: "h1", style: "tangled" } });
init({ lights: { target: ".title-lights", style: "curtain", maxDrop: 40, colors: ["#8fd0ff"] } });
```

`"tangled"` necesita como `target` el elemento que contiene el texto y no ocupa sitio debajo. Si el título se parte en varias líneas, cada una lleva su propio hilo. `"curtain"` cuelga a todo el ancho de su `target`, como la guirnalda, así que dale un elemento tan ancho como el texto.

Pasa una lista para tener varias luces a la vez, cada una con sus opciones:

```ts
init({
  lights: [
    { target: "h1", style: "tangled" },
    { target: ".gap", style: "curtain", maxDrop: 40 },
  ],
});
```

El kit las enciende y las apaga juntas. En una lista, las luces cuyo `target` no está en la página no se pintan; una sola guirnalda con un `target` que no existe va, en cambio, al borde superior de la ventana.

### `tree`

| Opción | Por defecto | Qué hace |
| --- | --- | --- |
| `target` | `"[data-xmas-tree]"` | Elementos que reciben un árbol sobre su borde superior. Si no coincide ninguno, el árbol va fijo en una esquina. |
| `align` | `"end"` | `"start"`, `"center"` o `"end"` a lo largo del borde superior. Un atributo `data-xmas-tree="start"` manda sobre la opción. |
| `inset` | `24` | Distancia al lateral, que sube al radio de la esquina más 8 en los elementos redondeados. |
| `size` | `76` | Ancho en píxeles, entre 48 y 160. |
| `position` | `"bottom-right"` | Esquina del árbol fijo: `"bottom-left"` o `"bottom-right"`. |
| `minViewportWidth` | `720` | El árbol fijo se oculta en ventanas más estrechas. |
| `colors` | incluidos | `foliage` (tres verdes), `snow`, `star`, `lights`, `trunk` y `baubles`. La nieve lleva el mismo sombreado que la de los paneles. |
| `zIndex` | `3` | Orden de apilado. |

En un elemento que también lleva nieve encima, el árbol se hunde en esa nieve en vez de apoyarse sobre ella.

### `hat`

| Opción | Por defecto | Qué hace |
| --- | --- | --- |
| `target` | `"[data-xmas-hat]"` | Elementos que reciben un gorro. Funciona también sobre imágenes, SVG y otros elementos reemplazados. |
| `scale` | `0.9` | Tamaño del gorro como fracción del lado menor del elemento, entre 18 y 120 px. |
| `corner` | `"top-right"` | `"top-right"` o `"top-left"`. |
| `offsetX`, `offsetY` | `0` | Ajuste fino en píxeles. Los valores positivos lo mueven a la derecha y hacia abajo. |
| `rotate` | `16` (`-16` en la izquierda) | Inclinación en grados. |
| `colors` | `#d93f45` y `#f3f5f9` | `body` y `trim`. |
| `zIndex` | `4` | Orden de apilado. |

El gorro es una capa extra sobre tu elemento. No edita nunca el logo.

### `toggle`

| Opción | Por defecto | Qué hace |
| --- | --- | --- |
| `position` | `"bottom-left"` | `"bottom-left"` o `"bottom-right"`. |
| `label` | `"Christmas decorations"` | Nombre accesible del botón. |
| `zIndex` | `9999` | Orden de apilado. |

Si prefieres poner el interruptor en tu propia navegación, pasa `toggle: false` y maneja el kit tú mismo.

## El objeto kit

`init` devuelve:

| Método | Qué hace |
| --- | --- |
| `enable()`, `disable()`, `toggle()` | Encienden o apagan todas las decoraciones. La elección se guarda. |
| `isEnabled()` | Si las decoraciones están encendidas. |
| `inSeason()` | Si hoy está dentro de la ventana de temporada. |
| `on("change", listener)` | Llama a `listener(enabled)` cuando cambia el estado. Devuelve una función que lo quita. |
| `destroy()` | Quita todas las capas, observadores y escuchas y deja la página exactamente como estaba. La elección guardada se conserva. |

El atributo `data-xmas="on"` o `data-xmas="off"` en `<html>` refleja el estado, para que puedas dar estilo a partir de él.

Si tu web sustituye todo el `<body>` al navegar (routers de aplicación de una página, el `ClientRouter` de Astro), llama a `destroy()` y a `init()` de nuevo después de cada cambio.

## Accesibilidad y rendimiento

- Todo lo decorativo va con `aria-hidden` y no recibe el puntero. Solo el botón es un `<button>` de verdad, con `aria-pressed`, foco visible y 44 px de área táctil.
- Con `prefers-reduced-motion: reduce` no cae nieve y nada se mueve. Los montículos, el gorro, el árbol y las luces siguen a la vista, quietos y encendidos.
- Solo se animan `transform` y `opacity`. Hay como mucho un bucle de animación, que se detiene con la pestaña oculta y con el kit apagado.
- Los paneles se miden todos juntos y se pintan después, y el kit no cuenta sus propias capas al vigilar la página, así que decorar no fuerza un recálculo por panel.
- Los navegadores en los que se ha probado son Chromium recientes. Safari y Firefox todavía no se han probado.

## Límites

- Las capas hermanas siguen a los elementos con `position: sticky` al desplazar la página o un contenedor.
- Las decoraciones están pensadas para una página más alta que la pantalla: un árbol fijo y una guirnalda fija se quedan sobre lo que haya en los bordes.

## Desarrollo

```bash
pnpm install
pnpm build
pnpm demo
```

`pnpm demo` sirve la página de demostración en `127.0.0.1:8787` (`PORT` lo cambia). Antes de dar un cambio por bueno: `pnpm typecheck && pnpm lint && pnpm test && pnpm build`.

El código no tiene dependencias de ejecución y todos los dibujos están hechos para esta librería.

## Licencia

MIT.
