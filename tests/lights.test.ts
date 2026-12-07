import { twinkleSeconds } from "../src/lights-art";
import { LIGHTS_SIZE_SPREAD, lightsLayout } from "../src/lights-layout";
import {
  DEFAULT_LIGHTS_COLORS,
  DEFAULT_LIGHTS_SPACING,
  DEFAULT_LIGHTS_WIRE_COLOR,
  DEFAULT_LIGHTS_Z_INDEX,
  LIGHTS_BULB_CLASS,
  LIGHTS_TWINKLE_CLASS,
  LIGHTS_HALO_CLASS,
  LIGHTS_WIRE_CLASS,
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

const DEFAULT_SPACING = DEFAULT_LIGHTS_SPACING;

const layerOf = () => document.querySelector(`.${LIGHTS_LAYER_CLASS}`) as HTMLElement | null;

const bulbsOf = () =>
  Array.from(document.querySelectorAll(`.${LIGHTS_BULB_CLASS}`)) as SVGGElement[];

const rgbOf = (hex: string) => {
  const probe = document.createElement("i");
  probe.style.color = hex;
  return probe.style.color;
};

const wireOf = () => document.querySelector(`.${LIGHTS_WIRE_CLASS}`);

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
    expect(wireOf()?.getAttribute("d")).toMatch(/^M /);
  });

  it("leaves the bulbs and the wire decorative", () => {
    mountLights();

    const layer = layerOf();
    expect(layer?.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    expect(layer?.querySelector("svg")?.getAttribute("viewBox")).toBe(
      `0 0 1024 ${lightsLayout(1024, DEFAULT_SPACING).height}`,
    );
    const layout = lightsLayout(1024, DEFAULT_SPACING);
    const first = layout.bulbs[0];
    const bulb = bulbsOf()[0];
    expect(bulb?.getAttribute("transform")).toBe(
      `translate(${first?.x} ${first?.y}) rotate(${first?.tilt}) scale(${Math.round(layout.scale * (1 - LIGHTS_SIZE_SPREAD / 2 + first!.size * LIGHTS_SIZE_SPREAD) * 100) / 100})`,
    );
    expect(bulb?.children).toHaveLength(4);
    expect(bulb?.children[2]?.getAttribute("fill")).toMatch(/^url\(#xmas-lights-\d+-glass-\d+\)$/);
  });

  it("lights every bulb with a soft glow in its own colour", () => {
    mountLights();

    for (const bulb of bulbsOf()) {
      const halo = bulb.querySelector(`.${LIGHTS_HALO_CLASS}`);
      expect(bulb.firstElementChild).toBe(halo);
      expect(halo?.tagName).toBe("ellipse");
      const color = DEFAULT_LIGHTS_COLORS.find((item) => rgbOf(item) === bulb.style.color);
      expect(color).toBeDefined();
      const glowId = halo?.getAttribute("fill")?.match(/^url\(#(.+)\)$/)?.[1] ?? "";
      const glassId = bulb.children[2]?.getAttribute("fill")?.match(/^url\(#(.+)\)$/)?.[1] ?? "";
      expect(glassId).toBe(glowId.replace("-glow-", "-glass-"));
      const stops = Array.from(document.getElementById(glowId)?.querySelectorAll("stop") ?? []);
      expect(stops.map((stop) => stop.getAttribute("stop-color"))).toEqual(Array(3).fill(color));
      expect(stops.map((stop) => Number(stop.getAttribute("stop-opacity")))).toEqual([0.5, 0.2, 0]);
      expect(document.getElementById(glassId)?.children[1]?.getAttribute("stop-color")).toBe(color);
      expect(bulb.children[3]?.getAttribute("fill")).toBe("#ffffff");
    }
  });

  it("paints one glow and one glass per colour, unique to each garland", () => {
    mountLights({ colors: ["#ff0000", "#00ff00", "#0000ff"] });
    mountLights({ colors: ["#ff0000"] });

    const ids = Array.from(document.querySelectorAll("radialGradient, linearGradient")).map(
      (gradient) => gradient.id,
    );
    expect(ids).toHaveLength(3 * 2 + 1 + 2 + 1);
    expect(new Set(ids).size).toBe(ids.length);
    const glass = document.querySelector('radialGradient[id$="-glass-0"]');
    expect(Array.from(glass?.querySelectorAll("stop") ?? []).map((stop) => stop.getAttribute("stop-color"))).toEqual([
      "#ff9999",
      "#ff0000",
      "#c70000",
    ]);
  });

  it("strings a twisted wire with a soft shadow and a hook at every peak", () => {
    mountLights();

    const layout = lightsLayout(1024, DEFAULT_SPACING);
    const strokes = Array.from(layerOf()?.querySelectorAll("path[stroke]") ?? []);
    expect(strokes).toHaveLength(3);
    expect(strokes.every((path) => path.getAttribute("d") === layout.wire)).toBe(true);
    expect(strokes[0]?.getAttribute("transform")).toBe("translate(0 1.6)");
    expect(strokes[2]?.getAttribute("stroke-dasharray")).toBe("2.2 2.8");
    const hooks = layerOf()?.querySelector("svg > path:not([stroke])")?.getAttribute("d") ?? "";
    expect(hooks.match(/M /g)).toHaveLength(layout.hooks.length);
  });

  it("strings the wire in the default colour or the one it is given", () => {
    mountLights();
    expect(wireOf()?.getAttribute("stroke")).toBe(DEFAULT_LIGHTS_WIRE_COLOR);
    mounted[0]?.unmount();

    mountLights({ wireColor: "#223344" });
    expect(wireOf()?.getAttribute("stroke")).toBe("#223344");
  });

  it("shuffles two of each colour per block without a run across the join", () => {
    setViewport(3000);
    for (const palette of [DEFAULT_LIGHTS_COLORS, ["red", "blue"], ["purple"]]) {
      const decoration = mountLights({ colors: [...palette] });
      const colors = bulbsOf().map((bulb) => bulb.style.color);
      const expected = [...palette, ...palette].map(rgbOf).sort();
      const blockSize = expected.length;
      for (let index = 0; index + blockSize <= colors.length; index += blockSize) {
        expect(colors.slice(index, index + blockSize).sort()).toEqual(expected);
      }
      if (palette.length > 1) {
        expect(colors.some((color, index) => color === colors[index + 1] && color === colors[index + 2])).toBe(false);
        expect(colors.slice(palette.length, blockSize)).not.toEqual(colors.slice(0, palette.length));
      }
      decoration.unmount();
    }
  });

  it("mixes two silhouettes while retaining the same socket", () => {
    mountLights();
    const bulbs = bulbsOf();
    const glass = bulbs.map((bulb) => bulb.children[2]?.getAttribute("d"));
    const types = [...new Set(glass)];

    expect(types).toHaveLength(2);
    const smallerGroup = Math.min(...types.map((path) => glass.filter((item) => item === path).length));
    expect(smallerGroup / bulbs.length).toBeGreaterThan(0.12);
    expect(smallerGroup / bulbs.length).toBeLessThan(0.28);
    expect(new Set(bulbs.map((bulb) => bulb.children[1]?.getAttribute("d"))).size).toBe(1);
  });

  it("keeps a seeded subset steady and assigns independent timings to the others", () => {
    mountLights();
    const bulbs = bulbsOf();
    const layout = lightsLayout(1024, DEFAULT_SPACING);
    const steady = bulbs.filter((bulb) => !bulb.classList.contains(LIGHTS_TWINKLE_CLASS));

    expect(steady.length / bulbs.length).toBeGreaterThan(0.17);
    expect(steady.length / bulbs.length).toBeLessThan(0.33);
    const durations = new Set<number>();
    bulbs.forEach((bulb, index) => {
      const info = layout.bulbs[index]!;
      const duration = bulb.style.getPropertyValue("--xmas-twinkle-duration");
      const delay = bulb.style.getPropertyValue("--xmas-twinkle-delay");
      if (info.steady) {
        expect([duration, delay]).toEqual(["", ""]);
      } else {
        const timing = twinkleSeconds(info);
        expect([duration, delay]).toEqual([`${timing.duration}s`, `${timing.delay}s`]);
        expect(timing.duration).toBeGreaterThanOrEqual(3.5);
        expect(timing.duration).toBeLessThanOrEqual(7);
        expect(timing.delay).toBeGreaterThanOrEqual(-timing.duration);
        expect(timing.delay).toBeLessThanOrEqual(0);
        durations.add(timing.duration);
      }
    });
    expect(durations.size).toBeGreaterThan(12);
  });

  it("leaves every bulb and halo visible and still when the twinkle is off", () => {
    mountLights({ twinkle: false });

    expect(layerOf()?.className).toBe(`${LIGHTS_LAYER_CLASS} ${LIGHTS_STILL_CLASS}`);
    expect(layerOf()?.querySelectorAll(`.${LIGHTS_TWINKLE_CLASS}`)).toHaveLength(0);
    for (const bulb of bulbsOf()) {
      expect(bulb.style.getPropertyValue("--xmas-twinkle-duration")).toBe("");
      expect(bulb.querySelector(`.${LIGHTS_HALO_CLASS}`)?.getAttribute("fill")).toMatch(/^url/);
      expect(bulb.children[2]?.getAttribute("fill")).toMatch(/^url/);
    }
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
    const appearance = (bulb: SVGGElement) => [bulb.style.color, bulb.children[2]?.getAttribute("d")];
    const before = bulbsOf().map(appearance);

    setViewport(320);
    window.dispatchEvent(new Event("resize"));
    frames.next(0);

    expect(bulbsOf()).toHaveLength(lightsLayout(320, DEFAULT_SPACING).bulbs.length);
    expect(bulbsOf().length).toBeLessThan(before.length);
    expect(bulbsOf().map(appearance)).toEqual(before.slice(0, bulbsOf().length));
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

    expect(wireOf()?.getAttribute("d")).toBe("");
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
