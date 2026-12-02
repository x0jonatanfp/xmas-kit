# xmas-kit

Decoración navideña sin dependencias para cualquier web: nieve que cae, nieve acumulada sobre los paneles, luces, un árbol, un gorro de Papá Noel en el logo y un botón flotante para quitarlo todo.

Estado: en desarrollo, sin publicar. Versión en inglés: [README.md](README.md).

## Inicio rápido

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

## Desarrollo

```bash
pnpm install
pnpm build
pnpm demo
```

`pnpm demo` sirve la página de demostración en `127.0.0.1:8787`.

## Licencia

MIT.
