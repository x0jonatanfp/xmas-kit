import {
  CAP_LAYER_CLASS,
  CAP_PART_ATTRIBUTE,
  createCapsDecoration,
  type CapsOptions,
} from "../src/modules/caps";
import {
  stubFrames,
  stubResizeObserver,
  type FrameDriver,
  type ResizeDriver,
} from "./support/browser";

const CORNICE_THICKNESS = 2.5;
const DRIP_BAND = 6;

const setWidth = (element: Element, value: number) => {
  Object.defineProperty(element, "clientWidth", { configurable: true, value });
};

const layerOf = (element: Element) =>
  element.querySelector(`.${CAP_LAYER_CLASS}`) as HTMLElement | null;

const partOf = (element: Element, part: string) =>
  element.querySelector(`[${CAP_PART_ATTRIBUTE}="${part}"]`) as SVGPathElement | null;

const anchors = (d: string | null | undefined) =>
  ((d ?? "").match(/[ML]\s+-?\d+(?:\.\d+)?\s+-?\d+(?:\.\d+)?/g) ?? []).map((command) => {
    const [x, y] = command.replace(/^[ML]\s+/, "").split(/\s+/).map(Number);
    return { x: x ?? 0, y: y ?? 0 };
  });

const ysOf = (element: Element, part: string) =>
  anchors(partOf(element, part)?.getAttribute("d")).map((anchor) => anchor.y);

const xsOf = (element: Element, part: string) =>
  anchors(partOf(element, part)?.getAttribute("d")).map((anchor) => anchor.x);

const gradientStops = (element: Element) => {
  const gradient = layerOf(element)?.querySelector("stop")?.parentElement;
  return {
    id: gradient?.getAttribute("id") ?? "",
    colors: Array.from(gradient?.children ?? []).map((stop) => stop.getAttribute("stop-color")),
  };
};

describe("caps decoration", () => {
  let frames: FrameDriver;
  let resize: ResizeDriver;
  let mounted: Array<{ unmount(): void }>;

  const mountCaps = (options: CapsOptions = {}) => {
    const decoration = createCapsDecoration(options);
    mounted.push(decoration);
    decoration.mount();
    return decoration;
  };

  const marked = () => document.querySelector("[data-xmas-cap]") as HTMLElement;

  beforeEach(() => {
    document.body.innerHTML = "";
    frames = stubFrames();
    resize = stubResizeObserver();
    mounted = [];
  });

  afterEach(() => {
    for (const decoration of mounted) {
      decoration.unmount();
    }
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.body.innerHTML = "";
  });

  it("lifts the whole cap above the top edge of every marked element", () => {
    document.body.innerHTML =
      '<article data-xmas-cap><p>Body</p></article><div></div>';
    setWidth(marked(), 320);

    mountCaps({ depth: 12 });

    const layer = layerOf(marked());
    expect(layer).not.toBeNull();
    expect(layer?.getAttribute("aria-hidden")).toBe("true");
    expect(layer?.style.top).toBe("-12px");
    expect(layer?.style.height).toBe(`${12 + CORNICE_THICKNESS + DRIP_BAND}px`);
    expect(layer?.style.zIndex).toBe("1");
    expect(layer?.style.transformOrigin).toBe("50% 12px");
    expect(partOf(marked(), "mound")?.getAttribute("d")?.startsWith("M ")).toBe(true);
    expect(document.querySelector("div:not([data-xmas-cap])")).not.toBeNull();
    expect(document.body.children[1]?.querySelector(`.${CAP_LAYER_CLASS}`)).toBeNull();
  });

  it("moves the cap up by the top border width it sits on", () => {
    document.body.innerHTML =
      '<div data-xmas-cap></div><div data-xmas-cap style="border-top-width: 3px"></div>';
    const panels = Array.from(document.querySelectorAll("[data-xmas-cap]")) as HTMLElement[];
    for (const panel of panels) {
      setWidth(panel, 260);
    }

    mountCaps({ depth: 12 });

    expect(layerOf(panels[0] as HTMLElement)?.style.top).toBe("-12px");
    expect(layerOf(panels[1] as HTMLElement)?.style.top).toBe("-15px");
  });

  it("hangs a cornice under the border line, inside the element", () => {
    document.body.innerHTML = '<div data-xmas-cap></div>';
    setWidth(marked(), 300);

    mountCaps({ depth: 12 });

    const ys = ysOf(marked(), "cornice");
    expect(Math.min(...ys)).toBe(12);
    expect(Math.max(...ys)).toBeCloseTo(12 + CORNICE_THICKNESS, 6);
    expect(Math.max(...ys)).toBeLessThan(
      Number.parseFloat(layerOf(marked())?.style.height ?? "0"),
    );
  });

  it("keeps a clipped element with a half-depth cornice inside", () => {
    document.body.innerHTML = '<div data-xmas-cap style="overflow: hidden"></div>';
    setWidth(marked(), 300);

    mountCaps({ depth: 15 });

    const layer = layerOf(marked());
    expect(layer?.style.top).toBe("0px");
    expect(layer?.style.height).toBe(`${15 / 2 + DRIP_BAND}px`);
    expect(layer?.style.transformOrigin).toBe("50% 0px");
    expect(partOf(marked(), "mound")?.getAttribute("d")).toBe("");
    const ys = ysOf(marked(), "cornice");
    expect(Math.min(...ys)).toBe(0);
    expect(Math.max(...ys)).toBeCloseTo(7.5, 6);
  });

  it("takes the selector, depth, colour and z-index from the options", () => {
    document.body.innerHTML = '<div class="card"></div><article data-xmas-cap></article>';
    const card = document.querySelector(".card") as HTMLElement;
    setWidth(card, 200);

    mountCaps({ selector: ".card", depth: 20, color: "#e2e8f0", zIndex: 7 });

    const layer = layerOf(card);
    expect(layer).not.toBeNull();
    expect(layer?.style.top).toBe("-20px");
    expect(layer?.style.zIndex).toBe("7");
    const stops = gradientStops(card);
    expect(stops.colors).toEqual(["#e2e8f0", "#dae5f3"]);
    expect(partOf(card, "mound")?.getAttribute("fill")).toBe(`url(#${stops.id})`);
    expect(layerOf(marked())).toBeNull();
  });

  it("derives a light blue gradient from the default colour", () => {
    document.body.innerHTML = '<div data-xmas-cap></div>';
    setWidth(marked(), 300);

    mountCaps();

    expect(gradientStops(marked()).colors).toEqual(["#ffffff", "#e4edf9"]);
  });

  it("gives every layer its own gradient", () => {
    document.body.innerHTML = '<div data-xmas-cap></div><div data-xmas-cap></div>';
    const panels = Array.from(document.querySelectorAll("[data-xmas-cap]")) as HTMLElement[];
    for (const panel of panels) {
      setWidth(panel, 240);
    }

    mountCaps({ depth: 10 });

    const [first, second] = panels.map((panel) => gradientStops(panel).id);
    expect(first).toBeTruthy();
    expect(second).toBeTruthy();
    expect(first).not.toBe(second);
  });

  it("hangs one to three small drops from the cornice", () => {
    document.body.innerHTML = '<div data-xmas-cap></div>';
    setWidth(marked(), 300);

    mountCaps({ depth: 12 });

    const d = partOf(marked(), "drips")?.getAttribute("d") ?? "";
    const drops = d.match(/M /g) ?? [];
    expect(drops.length).toBeGreaterThanOrEqual(1);
    expect(drops.length).toBeLessThanOrEqual(3);
    const ys = ysOf(marked(), "drips");
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(12);
    expect(Math.max(...ys)).toBeLessThanOrEqual(12 + CORNICE_THICKNESS + DRIP_BAND);
  });

  it("follows the top corner radii", () => {
    document.body.innerHTML =
      '<div data-xmas-cap style="border-top-left-radius: 30px; border-top-right-radius: 50%"></div>';
    setWidth(marked(), 300);

    mountCaps({ depth: 12 });

    const d = partOf(marked(), "mound")?.getAttribute("d") ?? "";
    expect(d).not.toContain("NaN");
    expect(Number.parseFloat(d.slice(2))).toBe(30);
    expect(Math.min(...xsOf(marked(), "cornice"))).toBeCloseTo(31.25, 6);
  });

  it("leaves the element exactly as it found it", () => {
    document.body.innerHTML = '<div data-xmas-cap><span>Body</span></div>';
    const before = document.body.innerHTML;
    const panel = marked();
    setWidth(panel, 240);
    const decoration = mountCaps();

    expect(layerOf(panel)).not.toBeNull();
    expect(panel.style.position).toBe("relative");
    expect(panel.style.width).toBe("");
    expect(panel.style.height).toBe("");
    decoration.unmount();

    expect(document.body.innerHTML).toBe(before);
    expect(document.body.children).toHaveLength(1);
  });

  it("keeps the inline position the page already had", () => {
    document.body.innerHTML = '<div data-xmas-cap style="position: static"></div>';
    setWidth(marked(), 200);
    const decoration = mountCaps();

    expect(marked().style.position).toBe("relative");
    decoration.unmount();

    expect(marked().style.position).toBe("static");
    expect(marked().getAttribute("style")).toContain("static");
  });

  it("leaves positioned elements alone", () => {
    document.body.innerHTML = '<div data-xmas-cap style="position: absolute"></div>';
    setWidth(marked(), 200);
    const decoration = mountCaps();

    expect(marked().style.position).toBe("absolute");
    decoration.unmount();

    expect(marked().style.position).toBe("absolute");
  });

  it("does not decorate an element twice", () => {
    document.body.innerHTML = '<div data-xmas-cap></div>';
    const decoration = mountCaps({ depth: 8 });

    decoration.mount();

    expect(document.querySelectorAll(`.${CAP_LAYER_CLASS}`)).toHaveLength(1);
  });

  it("draws a harmless cap for an element with no width", () => {
    document.body.innerHTML = '<div data-xmas-cap></div>';

    mountCaps();

    const d = partOf(marked(), "mound")?.getAttribute("d") ?? "";
    expect(d).not.toContain("NaN");
    expect(layerOf(marked())?.style.height).not.toBe("");
  });

  it("picks up elements added after mounting", async () => {
    mountCaps({ depth: 10 });
    const panel = document.createElement("section");
    panel.setAttribute("data-xmas-cap", "");
    setWidth(panel, 200);
    document.body.append(panel);

    await new Promise((resolve) => setTimeout(resolve, 0));
    frames.next(0);

    expect(layerOf(panel)).not.toBeNull();
  });

  it("forgets elements that leave the page", async () => {
    document.body.innerHTML = '<div data-xmas-cap><b>Body</b></div>';
    setWidth(marked(), 200);
    mountCaps();
    const panel = marked();

    panel.remove();
    await new Promise((resolve) => setTimeout(resolve, 0));
    frames.next(0);

    expect(document.querySelector(`.${CAP_LAYER_CLASS}`)).toBeNull();
    expect(panel.style.position).toBe("");
    expect(panel.getAttribute("style")).toBeNull();
  });

  it("redraws when the width changes", () => {
    document.body.innerHTML = '<div data-xmas-cap></div>';
    setWidth(marked(), 200);
    mountCaps();
    const layer = layerOf(marked());
    const before = partOf(marked(), "mound")?.getAttribute("d");

    setWidth(marked(), 420);
    resize.trigger(marked());
    frames.next(0);

    expect(layer?.style.height).toBe(`${15 + CORNICE_THICKNESS + DRIP_BAND}px`);
    expect(partOf(marked(), "mound")?.getAttribute("d")).not.toBe(before);
  });

  it("unmounts cleanly without a mount and cancels a pending redraw", async () => {
    expect(() => createCapsDecoration().unmount()).not.toThrow();

    mountCaps();
    const panel = document.createElement("div");
    panel.setAttribute("data-xmas-cap", "");
    document.body.append(panel);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(frames.isWaiting()).toBe(true);

    mounted[0]?.unmount();

    expect(frames.cancel).toHaveBeenCalled();
    expect(frames.isWaiting()).toBe(false);
    expect(layerOf(panel)).toBeNull();
  });
});
