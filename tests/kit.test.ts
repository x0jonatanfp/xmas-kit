import { init } from "../src/kit";
import { LAYER_ORDER } from "../src/layers";
import { DEFAULT_TREE_MIN_VIEWPORT_WIDTH } from "../src/modules/tree";
import { DEFAULT_STORAGE_KEY } from "../src/state";
import {
  createFakeContext,
  stubCanvasContext,
  stubFrames,
  stubMatchMedia,
  type CanvasControl,
  type FakeContext,
  type FrameDriver,
  type MotionControl,
} from "./support/browser";

const monthDay = (date: Date) =>
  `${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const snowCanvas = () => document.querySelector("canvas.xmas-snow");
const toggleButton = () => document.querySelector("button.xmas-toggle");
const kitStyle = () => document.querySelector("style[data-xmas-kit]");
const insertedStyle = () => kitStyle() as HTMLStyleElement | null;

describe("init", () => {
  let canvasControl: CanvasControl;
  let frames: FrameDriver;
  let motion: MotionControl;
  let context: FakeContext;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    document.body.innerHTML = "";
    document.documentElement.removeAttribute("data-xmas");
    context = createFakeContext();
    canvasControl = stubCanvasContext(context);
    frames = stubFrames();
    motion = stubMatchMedia(false);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    localStorage.clear();
    document.body.innerHTML = "";
    document.documentElement.removeAttribute("data-xmas");
    Object.defineProperty(window, "devicePixelRatio", { configurable: true, value: 1 });
  });

  it("mounts snow, the button and the stylesheet, and marks the document", () => {
    const kit = init({ season: false });

    expect(kit.inSeason()).toBe(true);
    expect(kit.isEnabled()).toBe(true);
    expect(snowCanvas()).not.toBeNull();
    expect(toggleButton()?.getAttribute("aria-pressed")).toBe("true");
    expect(kitStyle()).not.toBeNull();
    expect(document.documentElement.getAttribute("data-xmas")).toBe("on");

    kit.destroy();
  });

  it("turns the snow off but keeps the button available", () => {
    const kit = init({ season: false });

    kit.disable();

    expect(snowCanvas()).toBeNull();
    expect(toggleButton()?.getAttribute("aria-pressed")).toBe("false");
    expect(document.documentElement.getAttribute("data-xmas")).toBe("off");
    expect(localStorage.getItem(DEFAULT_STORAGE_KEY)).toBe("off");
    expect(kit.isEnabled()).toBe(false);

    kit.destroy();
  });

  it("turns the snow back on", () => {
    const kit = init({ season: false });

    kit.disable();
    kit.enable();

    expect(snowCanvas()).not.toBeNull();
    expect(toggleButton()?.getAttribute("aria-pressed")).toBe("true");
    expect(kit.isEnabled()).toBe(true);

    kit.destroy();
  });

  it("flips the state from the button", () => {
    const kit = init({ season: false });

    (toggleButton() as HTMLButtonElement).click();
    expect(kit.isEnabled()).toBe(false);
    expect(snowCanvas()).toBeNull();

    (toggleButton() as HTMLButtonElement).click();
    expect(kit.isEnabled()).toBe(true);
    expect(snowCanvas()).not.toBeNull();

    kit.destroy();
  });

  it("notifies changes and stops when a listener unsubscribes", () => {
    const kit = init({ season: false });
    const seen: boolean[] = [];
    const unsubscribe = kit.on("change", (enabled) => seen.push(enabled));

    kit.disable();
    kit.disable();
    expect(seen).toEqual([false]);

    unsubscribe();
    kit.enable();
    expect(seen).toEqual([false]);

    kit.destroy();
  });

  it("tells every listener", () => {
    const kit = init({ season: false });
    const first = vi.fn();
    const second = vi.fn();
    kit.on("change", first);
    kit.on("change", second);

    kit.toggle();

    expect(first).toHaveBeenCalledWith(false);
    expect(second).toHaveBeenCalledWith(false);
    kit.destroy();
  });

  it("leaves the page as it found it on destroy", () => {
    document.documentElement.setAttribute("data-xmas", "legacy");
    const kit = init({ season: false });

    kit.destroy();

    expect(snowCanvas()).toBeNull();
    expect(toggleButton()).toBeNull();
    expect(kitStyle()).toBeNull();
    expect(document.documentElement.getAttribute("data-xmas")).toBe("legacy");
    expect(frames.isWaiting()).toBe(false);
    expect(kit.isEnabled()).toBe(false);

    kit.destroy();
    expect(document.body.children).toHaveLength(0);
  });

  it("drops the attribute on destroy when the page had none", () => {
    const kit = init({ season: false });

    kit.destroy();

    expect(document.documentElement.hasAttribute("data-xmas")).toBe(false);
  });

  it("ignores calls after destroy", () => {
    const kit = init({ season: false });
    const listener = vi.fn();
    kit.on("change", listener);

    kit.destroy();
    kit.enable();
    kit.toggle();

    expect(snowCanvas()).toBeNull();
    expect(toggleButton()).toBeNull();
    expect(listener).not.toHaveBeenCalled();
    expect(kit.on("change", listener)()).toBeUndefined();
  });

  it("returns an inert kit outside the season", () => {
    const today = new Date();
    const away = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 60);
    const kit = init({ season: { from: monthDay(away), to: monthDay(away) } });

    expect(kit.inSeason()).toBe(false);
    expect(kit.isEnabled()).toBe(false);
    expect(snowCanvas()).toBeNull();
    expect(toggleButton()).toBeNull();
    expect(kitStyle()).toBeNull();

    kit.enable();
    expect(snowCanvas()).toBeNull();
    expect(toggleButton()).toBeNull();

    kit.destroy();
  });

  it("mounts when the season window contains today", () => {
    const today = monthDay(new Date());
    const kit = init({ season: { from: today, to: today } });

    expect(kit.inSeason()).toBe(true);
    expect(snowCanvas()).not.toBeNull();
    kit.destroy();
  });

  it("keeps the snow off when motion is reduced, and reacts when the preference changes", () => {
    motion.setReduced(true);
    const kit = init({ season: false });

    expect(snowCanvas()).toBeNull();
    expect(toggleButton()).not.toBeNull();

    motion.setReduced(false);
    expect(snowCanvas()).not.toBeNull();

    motion.setReduced(true);
    expect(snowCanvas()).toBeNull();

    kit.destroy();
  });

  it("leaves out the modules that are turned off", () => {
    const withoutSnow = init({ season: false, snow: false });
    expect(snowCanvas()).toBeNull();
    expect(toggleButton()).not.toBeNull();
    withoutSnow.destroy();

    const withoutToggle = init({ season: false, toggle: false });
    expect(snowCanvas()).not.toBeNull();
    expect(toggleButton()).toBeNull();
    withoutToggle.destroy();
  });

  it("mounts and drops the caps with the kit", () => {
    document.body.innerHTML = '<article data-xmas-cap><p>Body</p></article>';
    const panel = document.querySelector("[data-xmas-cap]") as HTMLElement;
    const capLayer = () => panel.querySelector(".xmas-cap-layer");
    const kit = init({ season: false, snow: false });

    expect(capLayer()).not.toBeNull();
    expect(panel.style.position).toBe("relative");

    kit.disable();
    expect(capLayer()).toBeNull();
    expect(panel.getAttribute("style")).toBeNull();

    kit.enable();
    expect(capLayer()).not.toBeNull();

    kit.destroy();
    expect(capLayer()).toBeNull();
    expect(panel.getAttribute("style")).toBeNull();
  });

  it("keeps the caps off when they are turned off and when motion is reduced", () => {
    document.body.innerHTML = '<article data-xmas-cap></article>';
    const capLayer = () => document.querySelector(".xmas-cap-layer");

    const withoutCaps = init({ season: false, caps: false });
    expect(capLayer()).toBeNull();
    withoutCaps.destroy();

    motion.setReduced(true);
    const reduced = init({ season: false });
    expect(snowCanvas()).toBeNull();
    expect(capLayer()).not.toBeNull();
    reduced.destroy();
  });

  it("sinks the tree into the snow of a panel chosen with a custom selector", () => {
    document.body.innerHTML = '<article class="card" data-xmas-cap></article>';
    const treeOrder = () => (document.querySelector(".card .xmas-tree") as HTMLElement).style.zIndex;
    const planted = { season: false, tree: { target: ".card" } } as const;

    const snowy = init({ ...planted, caps: { selector: ".card" } });
    expect(treeOrder()).toBe(String(LAYER_ORDER.caps - 1));
    snowy.destroy();

    const bare = init({ ...planted, caps: false });
    expect(treeOrder()).toBe(String(LAYER_ORDER.tree));
    bare.destroy();
  });

  it("lets the snow pile up only when asked and while motion is welcome", () => {
    const level = () => document.documentElement.style.getPropertyValue("--xmas-snow-share");
    const still = init({ season: false });
    expect(level()).toBe("");
    still.destroy();

    const growing = init({ season: false, accumulate: true });
    expect(Number(level())).toBeLessThan(1);

    motion.setReduced(true);
    expect(level()).toBe("");

    motion.setReduced(false);
    expect(Number(level())).toBeLessThan(1);

    growing.destroy();
    expect(document.documentElement.getAttribute("style")).toBeNull();
  });

  it("piles the snow up again when the decorations are switched back on", () => {
    vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
    const share = () => Number(document.documentElement.style.getPropertyValue("--xmas-snow-share"));
    const kit = init({ season: false, accumulate: { seconds: 20 } });
    vi.advanceTimersByTime(20_000);
    expect(share()).toBe(1);

    kit.disable();
    kit.enable();
    expect(share()).toBe(0);

    kit.destroy();
    vi.useRealTimers();
  });

  it("handles a list of lights together and skips the ones whose target is not on the page", () => {
    document.body.innerHTML = '<h1>Title</h1><div class="gap"></div>';
    const layers = () => Array.from(document.querySelectorAll<HTMLElement>(".xmas-lights-layer"));
    const kit = init({
      season: false,
      lights: [
        { target: "h1", zIndex: 11 },
        { target: ".missing" },
        { style: "curtain", target: ".gap", zIndex: 12 },
      ],
    });

    expect(layers().map((layer) => [layer.parentElement?.localName, layer.style.zIndex])).toEqual([
      ["h1", "11"],
      ["div", "12"],
    ]);

    kit.disable();
    expect(layers()).toHaveLength(0);
    kit.enable();
    expect(layers()).toHaveLength(2);

    kit.destroy();
    expect(document.body.innerHTML).toBe('<h1>Title</h1><div class="gap"></div>');
  });

  it("hangs a listed garland without a target from the window and nothing for an empty list", () => {
    const layers = () => Array.from(document.querySelectorAll<HTMLElement>(".xmas-lights-layer"));

    const listed = init({ season: false, lights: [{}] });
    expect(layers().map((layer) => layer.style.position)).toEqual(["fixed"]);
    listed.destroy();

    const empty = init({ season: false, lights: [] });
    expect(layers()).toHaveLength(0);
    empty.destroy();
  });

  it("mounts the lights, the tree and the hat with the kit", () => {
    document.body.innerHTML = '<a href="/" data-xmas-hat>Home</a>';
    const lightsLayer = () => document.querySelector(".xmas-lights-layer");
    const tree = () => document.querySelector(".xmas-tree");
    const hatLayer = () => document.querySelector(".xmas-hat-layer");
    const kit = init({ season: false });

    expect(lightsLayer()).not.toBeNull();
    expect(tree()).not.toBeNull();
    expect(hatLayer()).not.toBeNull();

    kit.disable();
    expect(lightsLayer()).toBeNull();
    expect(tree()).toBeNull();
    expect(hatLayer()).toBeNull();

    kit.enable();
    expect(lightsLayer()).not.toBeNull();
    expect(tree()).not.toBeNull();
    expect(hatLayer()).not.toBeNull();

    kit.destroy();
    expect(lightsLayer()).toBeNull();
    expect(tree()).toBeNull();
    expect(hatLayer()).toBeNull();
    expect(document.body.children).toHaveLength(1);
  });

  it("does not redraw because of its own decorations", async () => {
    document.body.innerHTML =
      '<header data-xmas-hat></header><article data-xmas-cap></article><section data-xmas-tree></section>';
    const kit = init({ season: false, snow: false });

    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(document.querySelector("button.xmas-toggle")).not.toBeNull();
    expect(document.querySelector(".xmas-lights-layer")).not.toBeNull();
    expect(frames.request).not.toHaveBeenCalled();
    kit.destroy();
  });

  it("stacks the decorations in one known order", () => {
    document.body.innerHTML = '<article data-xmas-cap></article><a data-xmas-hat>Home</a>';

    const kit = init({ season: false });

    const zIndexOf = (selector: string) =>
      (document.querySelector(selector) as HTMLElement).style.zIndex;
    expect(zIndexOf(".xmas-cap-layer")).toBe(String(LAYER_ORDER.caps));
    expect(zIndexOf(".xmas-lights-layer")).toBe(String(LAYER_ORDER.lights));
    expect(zIndexOf(".xmas-tree")).toBe(String(LAYER_ORDER.tree));
    expect(zIndexOf(".xmas-hat-layer")).toBe(String(LAYER_ORDER.hat));
    expect(insertedStyle()?.textContent).toContain(`z-index:${LAYER_ORDER.snow}`);
    expect(Number(zIndexOf("button.xmas-toggle"))).toBeGreaterThan(LAYER_ORDER.snow);

    kit.destroy();
  });

  it("leaves out the lights, the tree or the hat when they are turned off", () => {
    document.body.innerHTML = '<a data-xmas-hat></a>';

    const kit = init({ season: false, lights: false, tree: false, hat: false });

    expect(document.querySelector(".xmas-lights-layer")).toBeNull();
    expect(document.querySelector(".xmas-tree")).toBeNull();
    expect(document.querySelector(".xmas-hat-layer")).toBeNull();
    expect(snowCanvas()).not.toBeNull();
    kit.destroy();
  });

  it("keeps the still decorations while motion is reduced", () => {
    document.body.innerHTML = '<article data-xmas-cap></article><a data-xmas-hat></a>';
    motion.setReduced(true);

    const kit = init({ season: false });

    expect(snowCanvas()).toBeNull();
    expect(document.querySelector(".xmas-cap-layer")).not.toBeNull();
    expect(document.querySelector(".xmas-lights-layer")).not.toBeNull();
    expect(document.querySelector(".xmas-tree")).not.toBeNull();
    expect(document.querySelector(".xmas-hat-layer")).not.toBeNull();
    kit.destroy();
  });

  it("passes the lights, tree and hat options through", () => {
    document.body.innerHTML = '<div class="brand"></div>';

    const kit = init({
      season: false,
      lights: { twinkle: false },
      tree: { position: "bottom-left", size: 120 },
      hat: { target: ".brand" },
    });

    expect(document.querySelector(".xmas-lights-layer")?.className).toContain(
      "xmas-lights--still",
    );
    expect(document.querySelector(".xmas-tree")?.className).toBe(
      "xmas-tree xmas-tree--fixed xmas-tree--left",
    );
    expect((document.querySelector(".xmas-tree") as HTMLElement).style.width).toBe("120px");
    expect(document.querySelector(".brand .xmas-hat-layer")).not.toBeNull();
    kit.destroy();
  });

  it("hides the tree on narrow screens from the kit breakpoint", () => {
    const kit = init({ season: false });
    expect(insertedStyle()?.textContent).toContain(
      `@media (width < ${DEFAULT_TREE_MIN_VIEWPORT_WIDTH}px){.xmas-tree--fixed{display:none}}`,
    );
    kit.destroy();

    const narrow = init({ season: false, tree: { minViewportWidth: 480 } });
    expect(insertedStyle()?.textContent).toContain(
      "@media (width < 480px){.xmas-tree--fixed{display:none}}",
    );
    narrow.destroy();

    const withoutTree = init({ season: false, tree: false });
    expect(insertedStyle()?.textContent).not.toContain("@media (width <");
    withoutTree.destroy();
  });

  it("passes the toggle options through", () => {
    const kit = init({ season: false, toggle: { position: "bottom-right", label: "Decoración" } });

    expect(toggleButton()?.className).toBe("xmas-toggle xmas-toggle--right");
    expect(toggleButton()?.getAttribute("aria-label")).toBe("Decoración");

    kit.destroy();
  });

  it("persists under a custom storage key", () => {
    const kit = init({ season: false, storageKey: "demo:enabled" });

    kit.disable();

    expect(localStorage.getItem("demo:enabled")).toBe("off");
    expect(localStorage.getItem(DEFAULT_STORAGE_KEY)).toBeNull();
    kit.destroy();
  });

  it("starts from the stored preference", () => {
    const first = init({ season: false });
    first.disable();
    first.destroy();

    const second = init({ season: false });

    expect(second.isEnabled()).toBe(false);
    expect(snowCanvas()).toBeNull();
    expect(toggleButton()?.getAttribute("aria-pressed")).toBe("false");
    expect(document.documentElement.getAttribute("data-xmas")).toBe("off");

    second.destroy();
  });

  it("stops looping while the page is hidden", () => {
    const kit = init({ season: false });

    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    document.dispatchEvent(new Event("visibilitychange"));

    expect(frames.cancel).toHaveBeenCalled();
    expect(frames.isWaiting()).toBe(false);

    kit.destroy();
    canvasControl.set(null);
    Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
  });
});
