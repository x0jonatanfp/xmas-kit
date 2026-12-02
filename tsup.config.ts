import { defineConfig } from "tsup";

export default defineConfig({
  entry: { "xmas-kit": "src/index.ts" },
  format: ["esm", "iife"],
  globalName: "XmasKit",
  dts: true,
  minify: true,
  sourcemap: false,
  clean: true,
  target: "es2022",
});
