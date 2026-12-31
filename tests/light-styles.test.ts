import { tint } from "../src/cap-paint";
import {
  DEFAULT_POINT_COLORS,
  LIGHTS_BULB_CLASS,
  LIGHTS_LAYER_CLASS,
  createLightsDecoration,
  type LightsOptions,
} from "../src/modules/lights";
import { LIGHT_POINT_BREATHING_CLASS, LIGHT_POINT_CLASS } from "../src/light-points-art";
import {
  restoreOffsetParent,
  stubFrames,
  stubRect,
  stubResizeObserver,
  type FrameDriver,
  type ResizeDriver,
} from "./support/browser";

const layersOf = () => Array.from(document.querySelectorAll<HTMLElement>(`.${LIGHTS_LAYER_CLASS}`));
const pointsOf = (root: ParentNode = document) => Array.from(root.querySelectorAll(`.${LIGHT_POINT_CLASS}`));
const coresOf = () => new Set(pointsOf().map((point) => point.lastElementChild?.getAttribute("fill")));
const haloColors = () =>
  Array.from(document.querySelectorAll("radialGradient")).map((halo) =>
    halo.firstElementChild?.getAttribute("stop-color"),
  );

const rect = (left: number, top: number, width: number, height = 40) =>
  ({ left, top, width, height, right: left + width, bottom: top + height }) as DOMRect;

describe("light styles", () => {
  let frames: FrameDriver;
  let resize: ResizeDriver;
  let mounted: Array<{ unmount(): void }>;
  let textRects: DOMRect[];
  const range = Range.prototype as unknown as { getClientRects?: () => DOMRect[] };
  const original = range.getClientRects;

  const mountLights = (options: LightsOptions) => {
    const decoration = createLightsDecoration(options);
    mounted.push(decoration);
    decoration.mount();
    return decoration;
  };

  beforeEach(() => {
    document.body.innerHTML = '<h1 id="title">Hello <em>there</em></h1>';
    stubRect(document.getElementById("title")!, { width: 400, height: 40 });
    textRects = [rect(0, 0, 330)];
    range.getClientRects = () => textRects;
    frames = stubFrames();
    resize = stubResizeObserver();
    mounted = [];
  });

  afterEach(() => {
    for (const decoration of mounted) {
      decoration.unmount();
    }
    range.getClientRects = original;
    restoreOffsetParent();
    vi.unstubAllGlobals();
    document.body.innerHTML = "";
  });

  it("keeps the bulbs unless another style is asked for", () => {
    mountLights({ target: "#title" });

    expect(document.querySelectorAll(`.${LIGHTS_BULB_CLASS}`).length).toBeGreaterThan(0);
    expect(pointsOf()).toHaveLength(0);
  });

  it("weaves the tangled lights behind and in front of the text itself", () => {
    mountLights({ style: "tangled", target: "#title", zIndex: 7 });

    const title = document.getElementById("title") as HTMLElement;
    const [back, front] = layersOf();
    expect(layersOf()).toHaveLength(2);
    expect(back?.parentElement).toBe(title);
    expect(back?.style.zIndex).toBe("-1");
    expect(front?.style.zIndex).toBe("7");
    expect(title.style.isolation).toBe("isolate");
    expect(pointsOf(back).length).toBeGreaterThan(0);
    expect(pointsOf(front).length).toBeGreaterThan(0);
    expect(layersOf().every((layer) => layer.getAttribute("aria-hidden") === "true")).toBe(true);
  });

  it("follows the text when it wraps into a second line and rests while it stays the same", () => {
    mountLights({ style: "tangled", target: "#title" });
    const title = document.getElementById("title")!;
    const before = pointsOf();

    resize.trigger(title);
    frames.next(0);
    expect(pointsOf()).toEqual(before);

    textRects = [rect(0, 0, 200), rect(0, 40, 130)];
    resize.trigger(title);
    frames.next(0);

    const heights = pointsOf().map((point) => Number(point.lastElementChild?.getAttribute("cy")));
    expect(Math.max(...heights)).toBeGreaterThan(50);
    expect(pointsOf()).not.toEqual(before);
  });

  it("leaves the title as it found it", () => {
    const before = document.body.innerHTML;

    mountLights({ style: "tangled", target: "#title" }).unmount();

    expect(document.body.innerHTML).toBe(before);
    expect(frames.isWaiting()).toBe(false);
  });

  it("has nothing to tangle without a matching text", () => {
    mountLights({ style: "tangled" });
    mountLights({ style: "tangled", target: "#missing" });

    expect(layersOf()).toHaveLength(0);
  });

  it("hangs the curtain under its target within the maximum drop", () => {
    mountLights({ style: "curtain", target: "#title", maxDrop: 40 });

    const [layer] = layersOf();
    expect(layer?.style.top).toBe("100%");
    expect(layer?.style.height).toBe("40px");
    expect(pointsOf().length).toBeGreaterThan(20);
    expect(document.querySelectorAll(`.${LIGHTS_BULB_CLASS}`)).toHaveLength(0);
  });

  it.each(["tangled", "curtain"] as const)("lights the %s style in warm white or in the chosen colours", (style) => {
    const plain = mountLights({ style, target: "#title" });
    expect(haloColors()).toEqual([...DEFAULT_POINT_COLORS]);
    expect(coresOf()).toEqual(new Set([tint(DEFAULT_POINT_COLORS[0], "#ffffff", 0.8)]));
    plain.unmount();

    mountLights({ style, target: "#title", colors: ["#ff0000", "#0000ff"] });
    expect(haloColors()).toEqual(["#ff0000", "#0000ff"]);
    expect(coresOf()).toEqual(new Set(["#ffcccc", "#ccccff"]));
  });

  it.each(["tangled", "curtain"] as const)("keeps the %s style lit and still without twinkle", (style) => {
    const lively = mountLights({ style, target: "#title" });
    expect(document.querySelectorAll(`.${LIGHT_POINT_BREATHING_CLASS}`)).toHaveLength(pointsOf().length);
    lively.unmount();

    mountLights({ style, target: "#title", twinkle: false });
    expect(pointsOf().length).toBeGreaterThan(0);
    expect(document.querySelectorAll(`.${LIGHT_POINT_BREATHING_CLASS}`)).toHaveLength(0);
  });
});
