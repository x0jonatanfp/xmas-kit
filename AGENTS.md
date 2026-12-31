# AGENTS.md

`xmas-kit`: zero-dependency TypeScript library that decorates any website for Christmas: falling snow, snow caps on panels, string lights, a tree and a Santa hat on a logo, plus a floating button to switch everything off.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm install` | Installs dev dependencies. The library itself has none. |
| `pnpm build` | Bundles `dist/xmas-kit.js` (ESM), `dist/xmas-kit.global.js` (IIFE, global `XmasKit`) and the types. |
| `pnpm typecheck` | `tsc --noEmit`. |
| `pnpm lint` | ESLint over `src` and `tests`. |
| `pnpm test` | Vitest (jsdom) with coverage. |
| `pnpm demo` | Serves `demo/` and `dist/` on `127.0.0.1:8787` (`PORT` overrides it). Build first. |

Before calling a change done: `pnpm typecheck && pnpm lint && pnpm test && pnpm build`.

Version: every commit is a version and carries its own number in `package.json`. Something new, or a piece removed, raises the second number; anything else raises the third. The commit message does not mention the version. The first number only changes on request. `.versioning.json` declares the package and the maintainer's tool writes the number before each commit: never edit it by hand.

npm: `make publish` (clean tree) runs the checks, a `pnpm publish --dry-run` and then `pnpm publish`; it needs `npm login` first and asks for the two-factor code. Tag the commit first (`v<version>`), so the npm version is the tagged one. The numbering was recalculated in December 2026 and is now below the published 1.1.1, so dependents on `^1.1.1` do not pick it up by themselves. A published version cannot be overwritten. The tarball ships `dist/`, both READMEs, the licence and `package.json` (check with `npm pack --dry-run`).

## Architecture

- `src/index.ts`: public entry, exports `init` and the public types only.
- `src/kit.ts`: builds the kit from the options, owns enable/disable/toggle/destroy and the change events.
- `src/state.ts`: persisted on/off state (`localStorage`, tolerant of it being unavailable) and the `data-xmas` attribute on `<html>`.
- `src/season.ts`: date window (`MM-DD` to `MM-DD`, may cross the new year).
- `src/lights-rhythm.ts`: carol beats and wave delays for the CSS-only garland pulses.
- `src/light-strands.ts`: what hangs from the lights layer, bulbs or curtain; `src/modules/tangled-lights.ts` is the style that weaves through a text, measured line by line in `src/text-lines.ts`.
- `src/light-points.ts`, `src/light-points-art.ts`: geometry and drawing of the tiny lights.
- `src/snow-crystals.ts`: snowflake shapes as strokes and the stamps copied to the snow canvas.
- `src/modules/accumulation.ts`: sets `--xmas-snow-share` on `<html>` while the snow piles up; the stylesheet scales the caps and the snow of the tree with it, each cap at its own `--xmas-snow-pace`.
- `src/motion.ts`: `prefers-reduced-motion`.
- `src/page-observer.ts`: tells the modules when the page changes, ignoring the kit's own layers.
- `src/styles.ts`: the single injected `<style data-xmas-kit>`.
- `src/modules/<name>.ts`: one decoration each. Every module exposes `mount()` and `unmount()` and must leave the DOM exactly as it found it after `unmount()`.
- `src/svg/`: hand-drawn SVG strings (tree, hat, bulbs). Nothing is copied from other projects.

## Conventions

- Zero runtime dependencies. No framework. Browser APIs only.
- Code in English, UI strings configurable through options with English defaults.
- No comments in the code. Say it with names, structure and tests.
- Everything decorative is `aria-hidden` and `pointer-events: none`, except the toggle button, which is a real `<button>` with `aria-pressed`.
- Animate only `transform` and `opacity`. One `requestAnimationFrame` loop at most, paused when the tab is hidden and when the kit is disabled.
- `prefers-reduced-motion: reduce` turns off all motion. Static decorations (caps, hat, tree, lights without twinkle) still show.
- Every new behaviour ships with its test in the same change. Pure logic (physics, season, profiles) is tested without the DOM.
- Files stay under 1000 lines.
- `docs/images/` holds the screenshots of both READMEs, taken in Chromium. Retake the ones a visual change leaves out of date.
- Nothing private in the repo: no local paths, hostnames, ports of the machine or accounts.

## Status

Public, MIT. All modules are built and covered by tests: snow, caps, lights, tree, hat and the toggle.

## Gotchas

- Read every box first and write afterwards: `measure()` returns the paint to run once everything is measured. Mixing both panel by panel forces a reflow per panel.
- A new decoration must add its layer class to `DECORATION_SELECTOR` (`src/page-observer.ts`), or its own nodes will trigger redraws. `tests/kit.test.ts` checks it.
- The garland keeps its bulbs while its width does not change: recreating them is the most expensive thing the kit does.
- Decorations on clipping elements use a sibling layer (`src/sibling-layer.ts`) positioned from the target rectangle. Page and ancestor scroll events reposition affected siblings together in one frame.
- A site that swaps the whole `<body>` on navigation must `destroy()` and `init()` the kit after each swap, because the canvas and the toggle live in `<body>`.
- The drawings are hand-made for this library; do not copy code or assets from other projects.
