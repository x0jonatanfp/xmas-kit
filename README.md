# xmas-kit

Zero-dependency Christmas decorations for any website: falling snow, snow caps on panels, string lights, a tree, a Santa hat on your logo and a floating button to switch it all off.

Status: in development, not published yet. Spanish version: [README.es.md](README.es.md).

## Quick start

```html
<script src="xmas-kit.global.js"></script>
<script>
  XmasKit.init({ snow: true, toggle: true });
</script>
```

```ts
import { init } from "xmas-kit";

const kit = init({ snow: true, toggle: { position: "bottom-left" } });
kit.disable();
```

## Development

```bash
pnpm install
pnpm build
pnpm demo
```

`pnpm demo` serves the demo page on `127.0.0.1:8787`.

## License

MIT.
