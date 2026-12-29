import { createSnowDecoration, type SnowOptions } from "../src/modules/snow";
import { CRYSTAL_SHAPES } from "../src/snow-crystals";
import {
  createFakeContext,
  stubCanvasContext,
  stubFrames,
  type CanvasControl,
  type FakeContext,
  type FrameDriver,
} from "./support/browser";

describe("snow decoration", () => {
  let context: FakeContext;
  let canvasControl: CanvasControl;
  let frames: FrameDriver;
  let mounted: Array<{ unmount(): void }>;

  const mountSnow = (options: SnowOptions = {}) => {
    const decoration = createSnowDecoration(options);
    mounted.push(decoration);
    decoration.mount();
    const canvas = document.querySelector("canvas");
    if (!canvas) {
      throw new Error("expected a canvas");
    }
    return { decoration, canvas };
  };

  beforeEach(() => {
    document.body.innerHTML = "";
    context = createFakeContext();
    canvasControl = stubCanvasContext(context);
    frames = stubFrames();
    mounted = [];
  });

  afterEach(() => {
    for (const decoration of mounted) {
      decoration.unmount();
    }
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 1024 });
    Object.defineProperty(window, "devicePixelRatio", { configurable: true, value: 1 });
    Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
    document.body.innerHTML = "";
  });

  it("mounts a decorative full screen canvas", () => {
    const { canvas } = mountSnow({ zIndex: 42 });

    expect(canvas.getAttribute("aria-hidden")).toBe("true");
    expect(canvas.className).toBe("xmas-snow");
    expect(canvas.style.zIndex).toBe("42");
    expect(canvas.width).toBe(window.innerWidth);
    expect(canvas.height).toBe(window.innerHeight);
  });

  it("caps the pixel ratio at two", () => {
    Object.defineProperty(window, "devicePixelRatio", { configurable: true, value: 3 });
    const { canvas } = mountSnow();

    expect(canvas.width).toBe(window.innerWidth * 2);
    expect(context.setTransform).toHaveBeenCalledWith(2, 0, 0, 2, 0, 0);
  });

  it("draws flakes in the configured colour", () => {
    mountSnow({ color: "#fde68a" });

    frames.next(0);

    expect(context.fillStyle).toBe("#fde68a");
    expect(context.arc.mock.calls.length).toBeGreaterThan(0);
  });

  it("keeps the plain dots unless crystals are asked for", () => {
    mountSnow();

    frames.next(0);

    expect(context.arc).toHaveBeenCalled();
    expect(context.stroke).not.toHaveBeenCalled();
    expect(context.drawImage).not.toHaveBeenCalled();
  });

  it("draws every crystal shape once and copies it for each near flake", () => {
    mountSnow({ style: "crystals", color: "#fde68a" });
    expect(context.stroke).toHaveBeenCalledTimes(CRYSTAL_SHAPES.length);
    expect(context.strokeStyle).toBe("#fde68a");

    frames.next(0);
    frames.next(16);

    expect(context.stroke).toHaveBeenCalledTimes(CRYSTAL_SHAPES.length);
    expect(context.drawImage).toHaveBeenCalled();
    expect(context.arc).toHaveBeenCalled();
    expect(context.save).toHaveBeenCalledTimes(context.drawImage.mock.calls.length);
    expect(context.restore).toHaveBeenCalledTimes(context.drawImage.mock.calls.length);
  });

  it("drops half as many flakes with crystals", () => {
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 2000 });
    const { decoration } = mountSnow();
    frames.next(0);
    const dots = context.arc.mock.calls.length;
    decoration.unmount();
    context.arc.mockClear();

    mountSnow({ style: "crystals" });
    frames.next(0);

    const flakes = context.arc.mock.calls.length + context.drawImage.mock.calls.length;
    expect(Math.abs(flakes - dots / 2)).toBeLessThanOrEqual(1);
  });

  it("stops drawing after unmounting and leaves no node behind", () => {
    const { decoration } = mountSnow();

    decoration.unmount();

    expect(document.querySelector("canvas")).toBeNull();
    expect(frames.cancel).toHaveBeenCalled();
    expect(frames.isWaiting()).toBe(false);

    frames.next(16);
    expect(context.arc).not.toHaveBeenCalled();
  });

  it("pauses while the tab is hidden and resumes when it is visible", () => {
    mountSnow();

    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    document.dispatchEvent(new Event("visibilitychange"));
    expect(frames.cancel).toHaveBeenCalled();
    expect(frames.isWaiting()).toBe(false);

    Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
    document.dispatchEvent(new Event("visibilitychange"));
    expect(frames.isWaiting()).toBe(true);
  });

  it("fits the canvas to the window again on resize", () => {
    const { canvas } = mountSnow();

    Object.defineProperty(window, "innerWidth", { configurable: true, value: 480 });
    window.dispatchEvent(new Event("resize"));

    expect(canvas.width).toBe(480);
  });

  it("thins the snow when frames stay slow", () => {
    mountSnow();
    frames.next(0);
    const counts: number[] = [];

    for (let index = 1; index <= 60; index += 1) {
      frames.next(index * 40);
      counts.push(context.arc.mock.calls.length);
      context.arc.mockClear();
    }

    expect(counts.at(-1) ?? 0).toBeLessThan(counts[0] ?? 0);
  });

  it("does nothing when the browser has no 2d context", () => {
    canvasControl.set(null);
    const decoration = createSnowDecoration();
    mounted.push(decoration);

    decoration.mount();

    expect(document.querySelector("canvas")).toBeNull();
    expect(frames.request).not.toHaveBeenCalled();
    expect(() => decoration.unmount()).not.toThrow();
  });
});
