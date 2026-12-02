import {
  DEFAULT_HAT_ROTATE,
  DEFAULT_HAT_Z_INDEX,
  HAT_LAYER_CLASS,
  createHatDecoration,
  type HatOptions,
} from "../src/modules/hat";
import { HAT_ASPECT } from "../src/svg/hat";
import {
  restoreOffsetParent,
  stubFrames,
  stubOffsetParent,
  stubRect,
  stubResizeObserver,
  type FrameDriver,
  type ResizeDriver,
} from "./support/browser";

const layersOf = () => Array.from(document.querySelectorAll(`.${HAT_LAYER_CLASS}`)) as HTMLElement[];

const layerOf = () => layersOf()[0] ?? null;

const liftOf = (width: number) => Math.round(-(Math.round(width * HAT_ASPECT) * 0.82));

describe("hat decoration", () => {
  let frames: FrameDriver;
  let resize: ResizeDriver;
  let mounted: Array<{ unmount(): void }>;

  const mountHat = (options: HatOptions = {}) => {
    const decoration = createHatDecoration(options);
    mounted.push(decoration);
    decoration.mount();
    return decoration;
  };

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

  it("does nothing without a marked target", () => {
    document.body.innerHTML = '<a href="/">Home</a>';

    mountHat();

    expect(layersOf()).toHaveLength(0);
  });

  it("puts a hat on the marked element", () => {
    document.body.innerHTML = '<a href="/" data-xmas-hat>Home</a>';
    const brand = document.querySelector("[data-xmas-hat]") as HTMLElement;
    stubRect(brand, { width: 120, height: 40 });

    mountHat();

    const layer = layerOf();
    expect(layer).not.toBeNull();
    expect(layer?.parentElement).toBe(brand);
    expect(layer?.getAttribute("aria-hidden")).toBe("true");
    expect(layer?.style.position).toBe("absolute");
    expect(layer?.style.width).toBe("60px");
    expect(layer?.style.height).toBe(`${Math.round(60 * HAT_ASPECT)}px`);
    expect(layer?.style.left).toBe("0px");
    expect(layer?.style.top).toBe(`${liftOf(60)}px`);
    expect(layer?.style.transform).toBe(`rotate(${DEFAULT_HAT_ROTATE}deg)`);
    expect(layer?.style.transformOrigin).toBe("50% 100%");
    expect(layer?.style.zIndex).toBe(String(DEFAULT_HAT_Z_INDEX));
    expect(brand.style.position).toBe("relative");
  });

  it("draws a body, a fold, a brim and a pompom", () => {
    document.body.innerHTML = '<div data-xmas-hat></div>';
    stubRect(document.querySelector("[data-xmas-hat]") as HTMLElement, { width: 100 });

    mountHat();

    const svg = layerOf()?.querySelector("svg");
    expect(svg?.getAttribute("viewBox")).toBe("0 0 100 72");
    expect(svg?.querySelectorAll("path")).toHaveLength(3);
    expect(svg?.querySelectorAll("circle")).toHaveLength(1);
  });

  it("puts a hat beside a logo that replaces its content", () => {
    document.body.innerHTML = '<a href="/"><img id="logo" src="/demo/logo.svg" data-xmas-hat></a>';
    stubOffsetParent();
    const logo = document.getElementById("logo") as HTMLElement;
    const link = logo.parentElement as HTMLElement;
    stubRect(link, { left: 0, top: 0, width: 400, height: 60 });
    stubRect(logo, { left: 24, top: 12, width: 80, height: 40 });

    mountHat();

    const layer = layerOf();
    expect(layer?.parentElement).toBe(link);
    expect(logo.nextElementSibling).toBe(layer);
    expect(layer?.style.position).toBe("absolute");
    expect(layer?.style.left).toBe("24px");
    expect(layer?.style.top).toBe(`${12 + liftOf(40)}px`);
    expect(layer?.style.width).toBe("40px");
    expect(logo.style.position).toBe("");
  });

  it("takes the width, the offsets, the tilt and the z-index from the options", () => {
    document.body.innerHTML = '<div class="brand" data-xmas-hat></div>';
    const brand = document.querySelector(".brand") as HTMLElement;
    stubRect(brand, { width: 200, height: 40 });

    mountHat({ target: ".brand", width: 0.8, offsetX: 6, offsetY: -4, rotate: 8, zIndex: 11 });

    const layer = layerOf();
    expect(layer?.parentElement).toBe(brand);
    expect(layer?.style.width).toBe("120px");
    expect(layer?.style.left).toBe("6px");
    expect(layer?.style.top).toBe(`${liftOf(120) - 4}px`);
    expect(layer?.style.transform).toBe("rotate(8deg)");
    expect(layer?.style.zIndex).toBe("11");
  });

  it("keeps the hat at a usable size", () => {
    document.body.innerHTML = '<div data-xmas-hat></div>';
    stubRect(document.querySelector("[data-xmas-hat]") as HTMLElement, { width: 10 });
    mountHat();
    expect(layerOf()?.style.width).toBe("14px");
    mounted[0]?.unmount();

    stubRect(document.querySelector("[data-xmas-hat]") as HTMLElement, { width: 4000 });
    mountHat({ width: 1 });
    expect(layerOf()?.style.width).toBe("120px");
  });

  it("hats every marked target once", () => {
    document.body.innerHTML =
      '<a data-xmas-hat></a><a data-xmas-hat></a><a data-xmas-hat></a>';
    const targets = Array.from(document.querySelectorAll("[data-xmas-hat]")) as HTMLElement[];
    for (const target of targets) {
      stubRect(target, { width: 80 });
    }

    const decoration = mountHat();
    decoration.mount();

    expect(layersOf()).toHaveLength(3);
  });

  it("follows the target when it changes size", () => {
    document.body.innerHTML = '<div data-xmas-hat></div>';
    const brand = document.querySelector("[data-xmas-hat]") as HTMLElement;
    stubRect(brand, { width: 100 });
    mountHat();
    expect(layerOf()?.style.width).toBe("50px");

    stubRect(brand, { width: 240 });
    resize.trigger(brand);
    frames.next(0);

    expect(layerOf()?.style.width).toBe("120px");
    expect(layerOf()?.style.top).toBe(`${liftOf(120)}px`);
  });

  it("picks up targets added after mounting", async () => {
    mountHat();
    const brand = document.createElement("div");
    brand.setAttribute("data-xmas-hat", "");
    stubRect(brand, { width: 100 });
    document.body.append(brand);

    await new Promise((resolve) => setTimeout(resolve, 0));
    frames.next(0);

    expect(brand.querySelector(`.${HAT_LAYER_CLASS}`)).not.toBeNull();
  });

  it("forgets targets that leave the page", async () => {
    document.body.innerHTML = '<div data-xmas-hat></div>';
    const brand = document.querySelector("[data-xmas-hat]") as HTMLElement;
    stubRect(brand, { width: 100 });
    mountHat();

    brand.remove();
    await new Promise((resolve) => setTimeout(resolve, 0));
    frames.next(0);

    expect(layersOf()).toHaveLength(0);
    expect(brand.getAttribute("style")).toBeNull();
  });

  it("leaves every target exactly as it found it", () => {
    document.body.innerHTML =
      '<a href="/" data-xmas-hat><b>Home</b></a><img src="/demo/logo.svg" data-xmas-hat>';
    const before = document.body.innerHTML;
    const brand = document.querySelector("a") as HTMLElement;
    stubRect(brand, { width: 100, height: 30 });
    stubRect(document.querySelector("img") as HTMLElement, { width: 60, height: 30 });
    const decoration = mountHat();

    expect(layersOf()).toHaveLength(2);
    decoration.unmount();

    expect(document.body.innerHTML).toBe(before);
    expect(brand.getAttribute("style")).toBeNull();
  });

  it("unmounts cleanly without a mount and cancels a pending redraw", async () => {
    expect(() => createHatDecoration().unmount()).not.toThrow();

    document.body.innerHTML = '<div data-xmas-hat></div>';
    stubRect(document.querySelector("[data-xmas-hat]") as HTMLElement, { width: 100 });
    mountHat();
    document.body.append(document.createElement("div"));
    await new Promise((resolve) => setTimeout(resolve, 0));

    mounted[0]?.unmount();

    expect(frames.cancel).toHaveBeenCalled();
    expect(layersOf()).toHaveLength(0);
  });
});
