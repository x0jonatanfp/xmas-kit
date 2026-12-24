import { capGradient } from "../src/cap-paint";
import { capPath, capProfile, capSeed, defaultCapDepth } from "../src/caps-profile";
import {
  CAP_LAYER_CLASS,
  CAP_PART_ATTRIBUTE,
  createCapsDecoration,
  type CapsOptions,
} from "../src/modules/caps";
import {
  restoreOffsetParent,
  stubContainer,
  stubFrames,
  stubOffsetParent,
  stubRect,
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
    restoreOffsetParent();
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

  it("puts the same snow above an element that clips its content", () => {
    document.body.innerHTML =
      '<div id="board"><div data-xmas-cap style="overflow: hidden; border-top-width: 3px"></div></div>';
    stubOffsetParent();
    const board = document.getElementById("board") as HTMLElement;
    const panel = marked();
    stubRect(board, { left: 10, top: 20, width: 600, height: 400 });
    stubContainer(board, { clientLeft: 2, clientTop: 4, scrollLeft: 5, scrollTop: 7 });
    stubRect(panel, { left: 40, top: 100, width: 300, height: 120 });

    mountCaps({ depth: 15 });

    const layer = panel.previousElementSibling as HTMLElement;
    expect(layer.className).toBe(CAP_LAYER_CLASS);
    expect(panel.querySelector(`.${CAP_LAYER_CLASS}`)).toBeNull();
    expect(panel.style.position).toBe("");
    expect(layer.style.position).toBe("absolute");
    expect(layer.style.left).toBe("33px");
    expect(layer.style.top).toBe("65px");
    expect(layer.style.width).toBe("300px");
    expect(layer.style.height).toBe(`${15 + CORNICE_THICKNESS + DRIP_BAND}px`);
    expect(layer.style.transformOrigin).toBe("50% 15px");
    expect(partOf(layer, "mound")?.getAttribute("d")?.startsWith("M ")).toBe(true);
    const ys = ysOf(layer, "cornice");
    expect(Math.min(...ys)).toBe(15);
    expect(Math.max(...ys)).toBeCloseTo(15 + CORNICE_THICKNESS, 6);
  });

  it("keeps the snow of a fixed clipped element fixed too", () => {
    document.body.innerHTML =
      '<div data-xmas-cap style="position: fixed; overflow: hidden"></div>';
    const panel = marked();
    stubRect(panel, { left: 80, top: 40, width: 180, height: 60 });

    mountCaps({ depth: 10 });

    const layer = panel.previousElementSibling as HTMLElement;
    expect(layer.style.position).toBe("fixed");
    expect(layer.style.left).toBe("80px");
    expect(layer.style.top).toBe("30px");
    expect(panel.style.position).toBe("fixed");
  });

  it("hides the snow of a clipped element while it has no width and brings it back", () => {
    document.body.innerHTML = '<div data-xmas-cap style="overflow: hidden"></div>';
    const panel = marked();
    stubRect(panel, { width: 0, height: 0 });

    mountCaps({ depth: 10 });

    const layer = panel.previousElementSibling as HTMLElement;
    expect(layer.hidden).toBe(true);

    stubRect(panel, { width: 260, height: 90 });
    resize.trigger(panel);
    frames.next(0);

    expect(layer.hidden).toBe(false);
    expect(layer.style.width).toBe("260px");
  });

  it("moves the sibling snow with the panel", () => {
    document.body.innerHTML =
      '<div id="board"><div data-xmas-cap style="overflow: hidden"></div></div>';
    stubOffsetParent();
    const board = document.getElementById("board") as HTMLElement;
    const panel = marked();
    stubRect(board, { width: 600, height: 400 });
    stubRect(panel, { left: 20, top: 60, width: 300, height: 100 });

    mountCaps({ depth: 12 });

    const layer = panel.previousElementSibling as HTMLElement;
    expect(layer.style.left).toBe("20px");

    stubRect(panel, { left: 60, top: 60, width: 300, height: 100 });
    window.dispatchEvent(new Event("resize"));
    frames.next(0);

    expect(layer.style.left).toBe("60px");
    expect(layer.style.top).toBe("48px");
  });

  it("keeps watching a container that other clipped panels still use", async () => {
    document.body.innerHTML =
      '<div id="board"><div data-xmas-cap style="overflow: hidden"></div><div data-xmas-cap style="overflow: hidden"></div></div>';
    stubOffsetParent();
    const board = document.getElementById("board") as HTMLElement;
    stubRect(board, { width: 600, height: 400 });
    const panels = Array.from(document.querySelectorAll("[data-xmas-cap]")) as HTMLElement[];
    for (const panel of panels) {
      stubRect(panel, { width: 300, height: 100 });
    }

    mountCaps({ depth: 10 });
    expect(resize.observed()).toContain(board);

    panels[0]?.remove();
    await new Promise((resolve) => setTimeout(resolve, 0));
    frames.next(0);

    expect(resize.observed()).toContain(board);
    expect(document.querySelectorAll(`.${CAP_LAYER_CLASS}`)).toHaveLength(1);
  });

  it("leaves a clipped element exactly as it found it", () => {
    document.body.innerHTML =
      '<div id="board"><div data-xmas-cap style="overflow: hidden"><span>Body</span></div></div>';
    const before = document.body.innerHTML;
    const panel = marked();
    stubRect(panel, { left: 10, top: 10, width: 240, height: 60 });
    const decoration = mountCaps();

    expect(panel.previousElementSibling).not.toBeNull();
    decoration.unmount();

    expect(document.body.innerHTML).toBe(before);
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
    const { top, bottom } = capGradient("#e2e8f0", capSeed(0, ""));
    expect(stops.colors).toEqual([top, bottom]);
    expect(partOf(card, "mound")?.getAttribute("fill")).toBe(`url(#${stops.id})`);
    expect(layerOf(marked())).toBeNull();
  });

  it("derives a light blue gradient from the default colour", () => {
    document.body.innerHTML = '<div data-xmas-cap></div>';
    setWidth(marked(), 300);

    mountCaps();

    const { top, bottom } = capGradient("#ffffff", capSeed(0, ""));
    expect(gradientStops(marked()).colors).toEqual([top, bottom]);
  });

  it("keeps the same fill on the mound, cornice and drops after a resize", () => {
    document.body.innerHTML = '<div id="panel" data-xmas-cap></div>';
    const panel = marked();
    setWidth(panel, 320);
    mountCaps();
    const before = gradientStops(panel);

    setWidth(panel, 480);
    resize.trigger(panel);
    frames.next(0);

    expect(gradientStops(panel)).toEqual(before);
    for (const part of ["mound", "cornice", "drips"]) {
      expect(partOf(panel, part)?.getAttribute("fill")).toBe(`url(#${before.id})`);
    }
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

  it("joins the drops to the cornice and allows a cap without drops", () => {
    document.body.innerHTML = '<div id="panel" data-xmas-cap></div><div id="mound" data-xmas-cap></div>';
    const panel = marked();
    const dryPanel = document.getElementById("mound")!;
    setWidth(panel, 300);
    setWidth(dryPanel, 300);

    mountCaps({ depth: 12 });

    const d = partOf(panel, "drips")?.getAttribute("d") ?? "";
    expect(d.match(/M /g)).toHaveLength(3);
    const coordinates = d.match(/-?\d+(?:\.\d+)?/g)?.map(Number);
    const firstDropTop = ysOf(panel, "drips")[0];
    expect(firstDropTop).toBe(12 + CORNICE_THICKNESS);
    expect(coordinates?.every(Number.isFinite)).toBe(true);
    expect(d).toContain(" C ");
    expect(d).toContain(" A ");
    expect(partOf(dryPanel, "drips")?.getAttribute("d")).toBe("");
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

  it("measures every panel once before painting any of them", () => {
    document.body.innerHTML =
      '<div data-xmas-cap></div><div data-xmas-cap style="overflow: hidden"></div><div data-xmas-cap></div>';
    const steps: string[] = [];
    for (const panel of document.querySelectorAll("[data-xmas-cap]")) {
      const box = { left: 0, top: 0, width: 200, height: 80 } as DOMRect;
      Object.defineProperty(panel, "clientWidth", {
        configurable: true,
        get: () => {
          steps.push("measure");
          return 200;
        },
      });
      Object.defineProperty(panel, "getBoundingClientRect", {
        configurable: true,
        value: () => {
          steps.push("measure");
          return box;
        },
      });
    }
    const setAttribute = Element.prototype.setAttribute;
    vi.spyOn(Element.prototype, "setAttribute").mockImplementation(function (this: Element, name, value) {
      if (name === "viewBox") {
        steps.push("paint");
      }
      setAttribute.call(this, name, value);
    });

    mountCaps({ depth: 10 });

    expect(steps.filter((step) => step === "paint")).toHaveLength(3);
    expect(steps.lastIndexOf("measure")).toBeLessThan(steps.indexOf("paint"));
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

  it("keeps the seeded shape when resized and restores the original path", () => {
    document.body.innerHTML = '<div id="panel" data-xmas-cap></div>';
    const panel = marked();
    const seed = capSeed(0, "panel");
    setWidth(panel, 320);
    mountCaps();

    const mound = () => partOf(panel, "mound")?.getAttribute("d");
    const original = mound();
    for (const width of [321, 480, 320]) {
      setWidth(panel, width);
      resize.trigger(panel);
      frames.next(0);

      const depth = defaultCapDepth(width, seed);
      expect(layerOf(panel)?.style.height).toBe(`${depth + CORNICE_THICKNESS + DRIP_BAND}px`);
      expect(mound()).toBe(capPath(capProfile(width, depth, seed), depth));
      if (width !== 320) {
        expect(mound()).not.toBe(original);
      }
    }
    expect(mound()).toBe(original);
  });

  it("keeps the shape of an anonymous panel across remounts in the same instance", () => {
    document.body.innerHTML = '<div data-xmas-cap></div><div data-xmas-cap></div>';
    const first = marked();
    const second = first.nextElementSibling!;
    setWidth(first, 320);
    setWidth(second, 320);
    const decoration = mountCaps({ depth: 12 });
    const path = partOf(first, "mound")?.getAttribute("d");

    expect(path).not.toBe(partOf(second, "mound")?.getAttribute("d"));
    decoration.unmount();
    document.body.append(first);
    decoration.mount();

    expect(partOf(first, "mound")?.getAttribute("d")).toBe(path);
  });

  it("honours an explicit depth of zero", () => {
    document.body.innerHTML = '<div data-xmas-cap></div>';
    const panel = marked();
    setWidth(panel, 480);
    mountCaps({ depth: 0 });

    expect(layerOf(panel)?.style.transformOrigin).toBe("50% 0px");
    expect(partOf(panel, "mound")?.getAttribute("d")).toBe("M 240 0 Q 240 0 240 0 Z");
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
