# xmas-kit

Zero-dependency Christmas decorations for any website: falling snow, snow resting on your panels, a string of lights, a tree, a Santa hat on your logo and a switch to turn it all off.

Spanish version: [README.es.md](README.es.md).

Status: published on npm and MIT licensed. The only runtime is the browser: no framework, no dependencies, 44 KB minified (17 KB gzipped).

![A page with every decoration on: garland, falling snowflakes, snow on the panels, a tree, a hat on the logo and the switch](docs/images/overview.webp)

## What it does

| Decoration | What you get |
| --- | --- |
| `snow` | One fixed canvas of falling snow in depth layers. It pauses when the tab is hidden and thins itself out if frames get slow. |
| `caps` | A mound of snow resting on top of every element you mark, following its width and its top corner radius. |
| `lights` | A garland that hangs from the top of the window or from an element, with bulbs that pulse in a wave to a carol rhythm. Also a thread of tiny lights woven through a title, or a curtain of them. |
| `tree` | A small tree planted on the top edge of an element, or fixed in a corner of the window. Its lights pulse from top to bottom to the same carol rhythm as the garland. |
| `hat` | A Santa hat that sits on the corner of your logo and scales with it. |
| `toggle` | A floating button that turns everything off and remembers the choice. |

![Close-ups of the tree, the hat and the switch](docs/images/close-ups.webp)

Everything is drawn with SVG and canvas that ships inside the library. Nothing is downloaded and no image is needed.

## Install

```bash
pnpm add xmas-kit
```

`npm install xmas-kit` and `yarn add xmas-kit` work too. Without a build step, load the script build from a CDN:

```html
<script src="https://cdn.jsdelivr.net/npm/xmas-kit@0/dist/xmas-kit.global.js"></script>
```

## Quick start

With a script tag:

```html
<script src="https://cdn.jsdelivr.net/npm/xmas-kit@0/dist/xmas-kit.global.js"></script>
<script>
  XmasKit.init();
</script>
```

As an ES module:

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

Every decoration is on by default, each with its own defaults. Pass an object to change its options or `false` to leave it out: `init({ tree: false, hat: false })`. Only `accumulate` is off until you ask for it.

The decorations only run between 1 December and 6 January. Outside that window `init` returns an inert kit and touches nothing. Use `season: false` to keep them on all year, or your own window.

## Options

### `season`

| Option | Default | Meaning |
| --- | --- | --- |
| `season` | `{ from: "12-01", to: "01-06" }` | Window as `MM-DD`. It may cross the new year. `false` disables the check. |
| `storageKey` | `"xmas-kit:enabled"` | `localStorage` key where the on/off choice is kept. |

An invalid window throws a `RangeError`.

### `accumulate`

| Option | Default | Meaning |
| --- | --- | --- |
| `accumulate` | `false` | `true` lets the snow on the panels and on the tree start as a thin layer and pile up, each panel at its own pace. |
| `seconds` | `20` | Time until all the snow is at its full height: `accumulate: { seconds: 40 }`. |

![The same panel and tree when the page opens, at nine seconds and at twenty](docs/images/accumulate.webp)

The snow carries on where it was when the visitor changes page in the same tab. It starts again on a reload, when the decorations are switched back on, in a new tab and after twelve hours. With `prefers-reduced-motion: reduce` it is at its full height from the start.

### `snow`

| Option | Default | Meaning |
| --- | --- | --- |
| `style` | `"dots"` | `"dots"` for plain round flakes. `"crystals"` for real snowflakes in front, in four shapes from 11 to 18 px that turn slowly, with small dots behind and half as many flakes. |
| `density` | `1` | About one flake per 10 000 px², kept between 8 and 600 flakes. |
| `speed` | `1` | Fall speed multiplier. |
| `size` | `[2, 9]` | Diameter range of the dots in pixels. With `"crystals"` the dots only use the smaller half of the range. |
| `wind` | `12` | Sideways drift. |
| `color` | `"#ffffff"` | Flake colour. |
| `opacity` | `0.9` | Maximum opacity. |
| `zIndex` | `9998` | Stacking order of the canvas. |

![The two snow styles: dots and crystals](docs/images/snow-styles.webp)

### `caps`

| Option | Default | Meaning |
| --- | --- | --- |
| `selector` | `"[data-xmas-cap]"` | Elements that get snow on top. |
| `depth` | from the width, 8 to 26 px | Height of the mound. |
| `color` | `"#ffffff"` | Colour of the top of the snow. |
| `zIndex` | `1` | Stacking order. |

New matching elements are picked up automatically and the snow follows their width as they resize. Elements that clip their content (`overflow` other than `visible`) get the snow in a sibling layer placed over their top edge.

### `lights`

| Option | Default | Meaning |
| --- | --- | --- |
| `target` | none | Selector of the element the garland hangs from. Without it the garland is fixed to the top of the window. |
| `style` | `"bulbs"` | `"bulbs"` for the garland of coloured bulbs. `"tangled"` for a thread of tiny lights that weaves in front of and behind the letters of a title. `"curtain"` for fine threads of lights of different lengths. |
| `colors` | `#ff6b5e`, `#ffc65a`, `#6fd48a`, `#8fd0ff` | Colours of the lights, shuffled with no more than two alike in a row. The tiny lights are warm white (`#ffc46b`) by default. |
| `wireColor` | `"#5b6f88"` | Colour of the wire. Almost invisible by default with the tiny lights. |
| `spacing` | `26` | Pixels between bulbs, never below 26. Only for `"bulbs"`. |
| `arcs` | from the width | Number of arcs the wire makes between hooks. Never more than there are bulbs. Only for `"bulbs"`. |
| `maxDrop` | no limit | Maximum height in pixels, lights included. The garland only hangs less with it, never more: below about 19 px the wire is straight and the bulbs still need that height. In a curtain it is the reach of the longest threads, 56 by default and at least 16. |
| `twinkle` | `true` | The bulbs pulse in four groups to the rhythm of “Jingle Bells”, without audio. The tiny lights breathe one by one instead. Set to `false` for steady lights. |
| `zIndex` | `2` | Stacking order. |

![The three light styles: bulbs, tangled and curtain](docs/images/light-styles.webp)

To underline a title with a single shallow arc, put an empty block as wide as the text after it and reserve the same height below:

```ts
init({ lights: { target: ".title-lights", arcs: 1, maxDrop: 44 } });
```

The soft glow of the lights fades out a few pixels past `maxDrop`.

The tiny lights are meant for titles:

```ts
init({ lights: { target: "h1", style: "tangled" } });
init({ lights: { target: ".title-lights", style: "curtain", maxDrop: 40, colors: ["#8fd0ff"] } });
```

`"tangled"` needs the element that holds the text as its `target` and takes no room below it. When the title wraps, every line gets its own thread. `"curtain"` hangs across the whole width of its target, like the garland, so give it an element as wide as the text.

Pass a list to have several lights at once, each with its own options:

```ts
init({
  lights: [
    { target: "h1", style: "tangled" },
    { target: ".gap", style: "curtain", maxDrop: 40 },
  ],
});
```

The kit switches them on and off together. In a list, lights whose `target` is not on the page are left out; a single garland with a missing `target` goes to the top of the window instead.

### `tree`

| Option | Default | Meaning |
| --- | --- | --- |
| `target` | `"[data-xmas-tree]"` | Elements that get a tree on their top edge. With no match the tree is fixed in a corner. |
| `align` | `"end"` | `"start"`, `"center"` or `"end"` along the top edge. A `data-xmas-tree="start"` attribute wins over the option. |
| `inset` | `24` | Distance from the side, raised to the corner radius plus 8 on rounded elements. |
| `size` | `76` | Width in pixels, kept between 48 and 160. |
| `position` | `"bottom-right"` | Corner for the fixed tree: `"bottom-left"` or `"bottom-right"`. |
| `minViewportWidth` | `720` | The fixed tree is hidden on narrower windows. |
| `colors` | built in | `foliage` (three greens), `snow`, `star`, `lights`, `trunk` and `baubles`. The snow is shaded like the snow on the panels. |
| `zIndex` | `3` | Stacking order. |

On an element that also gets a snow cap, the tree sinks into that snow instead of standing on top of it.

### `hat`

| Option | Default | Meaning |
| --- | --- | --- |
| `target` | `"[data-xmas-hat]"` | Elements that get a hat. Images, SVGs and other replaced elements work too. |
| `scale` | `0.9` | Hat size as a fraction of the smaller side of the element, between 18 and 120 px. |
| `corner` | `"top-right"` | `"top-right"` or `"top-left"`. |
| `offsetX`, `offsetY` | `0` | Fine adjustment in pixels. Positive values move it right and down. |
| `rotate` | `16` (`-16` on the left) | Tilt in degrees. |
| `colors` | `#d93f45` and `#f3f5f9` | `body` and `trim`. |
| `zIndex` | `4` | Stacking order. |

The hat is an extra layer over your element. It never edits the logo.

### `toggle`

| Option | Default | Meaning |
| --- | --- | --- |
| `position` | `"bottom-left"` | `"bottom-left"` or `"bottom-right"`. |
| `label` | `"Christmas decorations"` | Accessible name of the button. |
| `zIndex` | `9999` | Stacking order. |

If you would rather put the switch in your own navigation, pass `toggle: false` and drive the kit yourself.

## The kit object

`init` returns:

| Method | What it does |
| --- | --- |
| `enable()`, `disable()`, `toggle()` | Turn all the decorations on or off. The choice is saved. |
| `isEnabled()` | Whether the decorations are on. |
| `inSeason()` | Whether today is inside the season window. |
| `on("change", listener)` | Calls `listener(enabled)` when the state changes. Returns a function that removes it. |
| `destroy()` | Removes every layer, observer and listener and leaves the page exactly as it was. The saved choice is kept. |

The `data-xmas="on"` or `data-xmas="off"` attribute on `<html>` reflects the state, so you can style around it.

If your site swaps the whole `<body>` on navigation (single-page routers, Astro's `ClientRouter`), call `destroy()` and `init()` again after each swap.

## Accessibility and performance

- Everything decorative is `aria-hidden` and ignores the pointer. Only the toggle is a real `<button>`, with `aria-pressed`, a visible focus ring and a 44 px target.
- With `prefers-reduced-motion: reduce` there is no falling snow and nothing moves. Caps, hat, tree and lights stay on screen, still and lit.
- Only `transform` and `opacity` are animated. There is at most one animation loop, and it stops when the tab is hidden and when the kit is off.
- Panels are measured together and painted afterwards, and the kit ignores its own layers when it watches the page, so decorating does not force a reflow per panel.
- The browsers it has been run in are recent Chromium. Safari and Firefox are not tested yet.

## Limits

- Sibling layers track sticky targets as the page or a scroll container moves.
- The decorations are meant for a page that is taller than a screen: a fixed tree and a fixed garland sit over whatever is at the edges.

## Development

```bash
pnpm install
pnpm build
pnpm demo
```

`pnpm demo` serves the demo page on `127.0.0.1:8787` (`PORT` changes it). Before a change is done: `pnpm typecheck && pnpm lint && pnpm test && pnpm build`.

The code has no runtime dependencies and every drawing was made for this library.

## License

MIT.
