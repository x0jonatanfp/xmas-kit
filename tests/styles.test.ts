import { STYLE_MARKER, insertStyles } from "../src/styles";

const inserted = () => document.querySelector(`style[${STYLE_MARKER}]`) as HTMLStyleElement;

const ruleFor = (css: string, selector: string) => {
  const start = css.indexOf(`${selector}{`);
  return start === -1 ? "" : css.slice(start, css.indexOf("}", start) + 1);
};

describe("stylesheet", () => {
  afterEach(() => {
    document.head.innerHTML = "";
  });

  it("goes into the head under its own marker", () => {
    const style = insertStyles();

    expect(inserted()).toBe(style);
    expect(style.parentElement).toBe(document.head);
    expect(style.textContent).toContain(".xmas-snow{");
  });

  it("keeps every decoration out of the pointer path", () => {
    const css = insertStyles().textContent ?? "";

    for (const selector of [
      ".xmas-snow",
      ".xmas-cap-layer",
      ".xmas-lights-layer",
      ".xmas-tree",
      ".xmas-hat-layer",
    ]) {
      expect(ruleFor(css, selector)).toContain("pointer-events:none");
    }
  });

  it("stacks the layers in one known order", () => {
    const css = insertStyles().textContent ?? "";

    expect(ruleFor(css, ".xmas-snow")).toContain("z-index:5");
  });

  it("hides the tree on narrow screens only when it is given a breakpoint", () => {
    const css = insertStyles({ treeMinViewportWidth: 900 }).textContent ?? "";

    expect(css).toContain("@media (width < 900px){.xmas-tree--fixed{display:none}}");
  });

  it("leaves the tree visible everywhere without a breakpoint", () => {
    const css = insertStyles().textContent ?? "";

    expect(css).not.toContain("@media (width <");
  });

  it("only twinkles while motion is welcome", () => {
    const css = insertStyles().textContent ?? "";
    const optIn = css.slice(css.indexOf("@media (prefers-reduced-motion:no-preference)")).split("\n}")[0];
    const reduce = css.slice(css.indexOf("@media (prefers-reduced-motion:reduce)"));

    expect(optIn).toContain("xmas-lights-twinkle");
    expect(optIn).toContain(".xmas-tree-light-core{animation:xmas-lights-twinkle");
    expect(optIn).toContain(".xmas-tree-light-halo{animation:xmas-lights-glow");
    expect(reduce).toContain(".xmas-cap-layer{animation:none}");
    expect(reduce).not.toContain("xmas-lights-twinkle");
    expect(reduce).not.toContain("xmas-lights-glow");
    expect(css).not.toContain("xmas-lights-flicker");
    expect(optIn).toContain("8000ms ease-in-out calc(var(--xmas-twinkle-delay) - 8000ms - var(--xmas-carol-phase, 0ms))");
  });

  it("keeps every light visibly lit at the bottom of its twinkle", () => {
    const css = insertStyles().textContent ?? "";
    const lowest = (name: string) => {
      const frames = new RegExp(`@keyframes ${name}\\{(.*?)\\}\\}`).exec(css)?.[1] ?? "";
      return Math.min(...[...frames.matchAll(/opacity:([\d.]+)/g)].map((match) => Number(match[1])));
    };

    expect(lowest("xmas-lights-twinkle")).toBe(0.45);
    expect(lowest("xmas-lights-glow")).toBe(0.1);
  });

  it("drops the hat fold when the hat is too small to show it", () => {
    const css = insertStyles().textContent ?? "";

    expect(css).toContain(".xmas-hat--small .xmas-hat-fold{display:none}");
  });

  it("only pins the fallback tree to the window", () => {
    const css = insertStyles().textContent ?? "";

    expect(ruleFor(css, ".xmas-tree")).not.toContain("position:fixed");
    expect(ruleFor(css, ".xmas-tree--fixed")).toContain("position:fixed");
  });
});
