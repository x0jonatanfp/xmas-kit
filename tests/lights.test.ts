import { lightsLayout } from "../src/lights-layout";
import {
  DEFAULT_LIGHTS_COLORS,
  DEFAULT_LIGHTS_WIRE_COLOR,
  DEFAULT_LIGHTS_Z_INDEX,
  LIGHTS_BULB_CLASS,
  LIGHTS_HALO_CLASS,
  LIGHTS_LAYER_CLASS,
  LIGHTS_STILL_CLASS,
  createLightsDecoration,
  type LightsOptions,
} from "../src/modules/lights";
import {
  restoreOffsetParent,
  stubFrames,
  stubOffsetParent,
  stubRect,
  stubResizeObserver,
  type FrameDriver,
  type ResizeDriver,
} from "./support/browser";

const DEFAULT_SPACING = 36;

const layerOf = () => document.querySelector(`.${LIGHTS_LAYER_CLASS}`) as HTMLElement | null;

const bulbsOf = () =>
  Array.from(document.querySelectorAll(`.${LIGHTS_BULB_CLASS}`)) as SVGGElement[];

const rgbOf = (hex: string) => {
  const probe = document.createElement("i");
  probe.style.color = hex;
  return probe.style.color;
};

const setViewport = (width: number) => {
  Object.defineProperty(window, "innerWidth", { configurable: true, value: width });
};

describe("lights decoration", () => {
  let frames: FrameDriver;
  let resize: ResizeDriver;
  let mounted: Array<{ unmount(): void }>;

  const mountLights = (options: LightsOptions = {}) => {
    const decoration = createLightsDecoration(options);
    mounted.push(decoration);
    decoration.mount();
    return decoration;
  };

  beforeEach(() => {
    document.body.innerHTML = "";
    setViewport(1024);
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
    setViewport(1024);
  });

  it("hangs a garland across the top of the page", () => {
    mountLights();

    const layer = layerOf();
    const layout = lightsLayout(1024, DEFAULT_SPACING);
    expect(layer).not.toBeNull();
    expect(layer?.parentElement).toBe(document.body);
    expect(layer?.getAttribute("aria-hidden")).toBe("true");
    expect(layer?.style.position).toBe("fixed");
    expect(layer?.style.zIndex).toBe(String(DEFAULT_LIGHTS_Z_INDEX));
    expect(layer?.style.height).toBe(`${layout.height}px`);
    expect(bulbsOf()).toHaveLength(layout.bulbs.length);
    expect(layer?.querySelector("path")?.getAttribute("d")).toMatch(/^M /);
  });

  it("leaves the bulbs and the wire decorative", () => {
    mountLights();

    const layer = layerOf();
    expect(layer?.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    expect(layer?.querySelector("svg")?.getAttribute("viewBox")).toBe(
      `0 0 1024 ${lightsLayout(1024, DEFAULT_SPACING).height}`,
    );
    const bulb = bulbsOf()[0];
    expect(bulb?.getAttribute("transform")).toBe(
      `translate(18 ${lightsLayout(1024, DEFAULT_SPACING).bulbs[0]?.y})`,
    );
    expect(bulb?.children).toHaveLength(5);
    expect(bulb?.children[2]?.getAttribute("fill")).toBe("currentColor");
  });

  it("lets every bulb glow in its own colour", () => {
    mountLights();

    const bulb = bulbsOf()[0];
    const halo = bulb?.querySelector(`.${LIGHTS_HALO_CLASS}`);
    expect(bulb?.firstElementChild).toBe(halo);
    expect(bulb?.style.color).toBe(rgbOf(DEFAULT_LIGHTS_COLORS[0]));
    const rings = Array.from(halo?.querySelectorAll("circle") ?? []);
    expect(rings).toHaveLength(2);
    expect(rings.every((ring) => ring.getAttribute("fill") === "currentColor")).toBe(true);
    expect(rings.map((ring) => Number(ring.getAttribute("opacity")))).toEqual([0.16, 0.3]);
    expect(bulb?.children[3]?.getAttribute("fill")).toBe("#ffffff");
  });

  it("strings the wire in the default colour or the one it is given", () => {
    mountLights();
    expect(layerOf()?.querySelector("path")?.getAttribute("stroke")).toBe(
      DEFAULT_LIGHTS_WIRE_COLOR,
    );
    mounted[0]?.unmount();

    mountLights({ wireColor: "#223344" });
    expect(layerOf()?.querySelector("path")?.getAttribute("stroke")).toBe("#223344");
  });

  it("mixes the palette and staggers the twinkle", () => {
    mountLights({ colors: ["red", "blue"], spacing: 40 });

    const bulbs = bulbsOf();
    expect(bulbs[0]?.style.color).toBe("red");
    expect(bulbs[1]?.style.color).toBe("blue");
    expect(bulbs[2]?.style.color).toBe("red");
    expect(bulbs.map((bulb) => bulb.style.animationDelay).slice(0, 4)).toEqual([
      "0s",
      "0.8s",
      "1.6s",
      "0s",
    ]);
  });

  it("leaves the bulbs still when the twinkle is off", () => {
    mountLights({ twinkle: false });

    expect(layerOf()?.className).toBe(`${LIGHTS_LAYER_CLASS} ${LIGHTS_STILL_CLASS}`);
    expect(bulbsOf().every((bulb) => bulb.style.animationDelay === "")).toBe(true);
  });

  it("hangs under a container that does not clip its content", () => {
    document.body.innerHTML = '<header><div id="banner"></div></header>';
    const banner = document.getElementById("banner") as HTMLElement;
    stubRect(banner, { width: 400, height: 80 });

    mountLights({ target: "#banner" });

    const layer = layerOf();
    expect(layer?.parentElement).toBe(banner);
    expect(layer?.style.position).toBe("absolute");
    expect(layer?.style.left).toBe("0px");
    expect(layer?.style.right).toBe("0px");
    expect(banner.style.position).toBe("relative");
    expect(bulbsOf()).toHaveLength(lightsLayout(400, DEFAULT_SPACING).bulbs.length);
  });

  it("hangs beside a container that clips its content", () => {
    document.body.innerHTML =
      '<header id="board"><div id="banner" style="overflow: hidden"></div></header>';
    stubOffsetParent();
    const board = document.getElementById("board") as HTMLElement;
    const banner = document.getElementById("banner") as HTMLElement;
    stubRect(board, { left: 0, top: 0, width: 800, height: 200 });
    stubRect(banner, { left: 20, top: 40, width: 400, height: 60 });

    mountLights({ target: "#banner" });

    const layer = banner.previousElementSibling as HTMLElement;
    expect(layer.className).toBe(LIGHTS_LAYER_CLASS);
    expect(layer.style.position).toBe("absolute");
    expect(layer.style.left).toBe("20px");
    expect(layer.style.top).toBe("100px");
    expect(layer.style.width).toBe("400px");
    expect(banner.style.position).toBe("");
  });

  it("redraws when the page is resized", () => {
    mountLights();
    const before = bulbsOf().length;

    setViewport(320);
    window.dispatchEvent(new Event("resize"));
    frames.next(0);

    expect(bulbsOf()).toHaveLength(lightsLayout(320, DEFAULT_SPACING).bulbs.length);
    expect(bulbsOf().length).toBeLessThan(before);
    expect(resize.observed()).toContain(document.documentElement);
  });

  it("redraws when the target changes size", () => {
    document.body.innerHTML = '<div id="banner"></div>';
    const banner = document.getElementById("banner") as HTMLElement;
    stubRect(banner, { width: 300, height: 60 });
    mountLights({ target: "#banner" });

    stubRect(banner, { width: 600, height: 60 });
    resize.trigger(banner);
    frames.next(0);

    expect(bulbsOf()).toHaveLength(lightsLayout(600, DEFAULT_SPACING).bulbs.length);
  });

  it("draws nothing for a target with no width", () => {
    document.body.innerHTML = '<div id="banner"></div>';
    const banner = document.getElementById("banner") as HTMLElement;
    stubRect(banner, { width: 0, height: 0 });

    mountLights({ target: "#banner" });

    expect(layerOf()?.querySelector("path")?.getAttribute("d")).toBe("");
    expect(bulbsOf()).toHaveLength(0);
  });

  it("takes the spacing and the z-index from the options", () => {
    mountLights({ spacing: 60, zIndex: 9 });

    expect(layerOf()?.style.zIndex).toBe("9");
    expect(bulbsOf()).toHaveLength(lightsLayout(1024, 60).bulbs.length);
  });

  it("does not stack a second garland", () => {
    const decoration = mountLights();

    decoration.mount();

    expect(document.querySelectorAll(`.${LIGHTS_LAYER_CLASS}`)).toHaveLength(1);
  });

  it("leaves the page exactly as it found it", () => {
    document.body.innerHTML = '<header><div id="banner"><span>Hi</span></div></header>';
    const before = document.body.innerHTML;
    const banner = document.getElementById("banner") as HTMLElement;
    stubRect(banner, { width: 400, height: 60 });
    const decoration = mountLights({ target: "#banner" });

    decoration.unmount();

    expect(document.body.innerHTML).toBe(before);
    expect(banner.getAttribute("style")).toBeNull();
  });

  it("unmounts cleanly without a mount and cancels a pending redraw", () => {
    expect(() => createLightsDecoration().unmount()).not.toThrow();

    mountLights();
    window.dispatchEvent(new Event("resize"));
    expect(frames.isWaiting()).toBe(true);

    mounted[0]?.unmount();

    expect(frames.cancel).toHaveBeenCalled();
    expect(layerOf()).toBeNull();
  });
});
