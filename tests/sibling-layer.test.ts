import { createSiblingLayer } from "../src/sibling-layer";
import {
  restoreOffsetParent,
  stubContainer,
  stubFrames,
  stubOffsetParent,
  stubRect,
} from "./support/browser";

const tree = () => {
  document.body.innerHTML = '<main id="board"><div id="panel"></div></main>';
  return {
    board: document.getElementById("board") as HTMLElement,
    panel: document.getElementById("panel") as HTMLElement,
  };
};

const mounted: ReturnType<typeof createSiblingLayer>[] = [];
const layerFor = (target: Element) => {
  const layer = createSiblingLayer(target, document.createElement("div"));
  mounted.push(layer);
  return layer;
};

describe("sibling layer", () => {
  afterEach(() => {
    for (const layer of mounted.splice(0)) {
      layer.remove();
    }
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    restoreOffsetParent();
    Object.defineProperty(window, "scrollX", { configurable: true, value: 0 });
    Object.defineProperty(window, "scrollY", { configurable: true, value: 0 });
    document.body.innerHTML = "";
  });

  it("inserts the layer right before the target", () => {
    const { panel } = tree();

    const layer = layerFor(panel);

    expect(panel.previousElementSibling).toBe(layer.element);
    expect(layer.element.parentElement).toBe(panel.parentElement);
  });

  it("copies the target box inside the containing block, borders and scroll included", () => {
    const { board, panel } = tree();
    stubOffsetParent();
    stubRect(board, { left: 10, top: 20, width: 600, height: 400 });
    stubContainer(board, { clientLeft: 2, clientTop: 4, scrollLeft: 5, scrollTop: 7 });
    stubRect(panel, { left: 40, top: 100, width: 300, height: 120 });

    const layer = layerFor(panel);
    layer.place({ y: -15 });

    expect(layer.element.style.position).toBe("absolute");
    expect(layer.element.style.left).toBe("33px");
    expect(layer.element.style.top).toBe("68px");
    expect(layer.element.style.width).toBe("300px");
    expect(layer.element.hidden).toBe(false);
  });

  it("measures against the document when there is no containing block", () => {
    const { panel } = tree();
    Object.defineProperty(window, "scrollX", { configurable: true, value: 15 });
    Object.defineProperty(window, "scrollY", { configurable: true, value: 40 });
    stubRect(panel, { left: 30, top: 50, width: 200, height: 80 });

    const layer = layerFor(panel);
    layer.place();

    expect(layer.element.style.position).toBe("absolute");
    expect(layer.element.style.left).toBe("45px");
    expect(layer.element.style.top).toBe("90px");
  });

  it("follows a fixed target with a fixed layer", () => {
    document.body.innerHTML = '<div id="panel" style="position: fixed"></div>';
    const panel = document.getElementById("panel") as HTMLElement;
    stubRect(panel, { left: 120, top: 60, width: 160, height: 40 });

    const layer = layerFor(panel);
    layer.place({ x: 4, y: -10 });

    expect(layer.element.style.position).toBe("fixed");
    expect(layer.element.style.left).toBe("124px");
    expect(layer.element.style.top).toBe("50px");
  });

  it("hides itself while the target has no width and comes back with it", () => {
    const { panel } = tree();
    stubRect(panel, { left: 0, top: 0, width: 0, height: 0 });
    const layer = layerFor(panel);

    layer.place();

    expect(layer.element.hidden).toBe(true);

    stubRect(panel, { left: 0, top: 0, width: 120, height: 30 });
    layer.place();

    expect(layer.element.hidden).toBe(false);
  });

  it("inserts the layer after the target when asked", () => {
    const { panel } = tree();

    const layer = createSiblingLayer(panel, document.createElement("div"), { after: true });

    expect(panel.nextElementSibling).toBe(layer.element);
    expect(panel.previousElementSibling).toBeNull();
  });

  it("takes its own width instead of copying the target one", () => {
    const { panel } = tree();
    stubRect(panel, { left: 0, top: 0, width: 300, height: 100 });
    const layer = layerFor(panel);

    layer.place({ x: 3, y: -40, width: 90 });

    expect(layer.element.style.width).toBe("90px");
    expect(layer.element.style.left).toBe("3px");
    expect(layer.element.style.top).toBe("-40px");
  });

  it("repositions a sticky target after page scroll", () => {
    const { panel } = tree();
    const frames = stubFrames();
    panel.style.position = "sticky";
    stubRect(panel, { top: 150, width: 200 });
    const layer = layerFor(panel);
    layer.place({ y: -12 });

    Object.defineProperty(window, "scrollY", { configurable: true, value: 200 });
    stubRect(panel, { top: 0, width: 200 });
    document.dispatchEvent(new Event("scroll"));

    expect(layer.element.style.top).toBe("138px");
    frames.next(16);
    expect(layer.element.style.top).toBe("188px");
  });

  it("batches nested non-bubbling scroll events for several layers in one frame", () => {
    const { board, panel } = tree();
    const frames = stubFrames();
    stubRect(panel, { top: 100, width: 200 });
    const first = layerFor(panel);
    const second = layerFor(panel);
    first.place({ y: -12 });
    second.place({ y: 30, width: 50 });

    stubRect(panel, { top: 25, width: 200 });
    const measure = vi.spyOn(panel, "getBoundingClientRect");
    document.body.append(document.createElement("aside"));
    document.querySelector("aside")!.dispatchEvent(new Event("scroll"));
    expect(frames.request).not.toHaveBeenCalled();
    board.dispatchEvent(new Event("scroll"));
    board.dispatchEvent(new Event("scroll"));

    expect(frames.request).toHaveBeenCalledTimes(1);
    expect(measure).not.toHaveBeenCalled();
    frames.next(16);
    expect(measure).toHaveBeenCalledTimes(2);
    expect(first.element.style.top).toBe("13px");
    expect(second.element.style.top).toBe("55px");
    expect(second.element.style.width).toBe("50px");
  });

  it("measures every layer before moving any of them on scroll", () => {
    const { panel } = tree();
    const frames = stubFrames();
    stubRect(panel, { top: 100, width: 200 });
    const first = layerFor(panel);
    const second = layerFor(panel);
    first.place();
    second.place();
    const topsWhenMeasured: string[] = [];
    Object.defineProperty(panel, "getBoundingClientRect", {
      configurable: true,
      value: () => {
        topsWhenMeasured.push(first.element.style.top);
        return { left: 0, top: 40, width: 200, height: 0 } as DOMRect;
      },
    });

    document.dispatchEvent(new Event("scroll"));
    frames.next(16);

    expect(topsWhenMeasured).toEqual(["100px", "100px"]);
    expect(first.element.style.top).toBe("40px");
    expect(second.element.style.top).toBe("40px");
  });

  it("cancels the queued frame and removes the capturing listener after the last layer", () => {
    const { board, panel } = tree();
    const before = board.innerHTML;
    const frames = stubFrames();
    const add = vi.spyOn(window, "addEventListener");
    const remove = vi.spyOn(window, "removeEventListener");
    const layer = layerFor(panel);
    layer.place();
    const listener = add.mock.calls.find(([name]) => name === "scroll")?.[1];

    expect(add).toHaveBeenCalledWith("scroll", listener, { capture: true, passive: true });
    board.dispatchEvent(new Event("scroll"));
    layer.remove();
    expect(remove).toHaveBeenCalledWith("scroll", listener, true);
    expect(frames.cancel).toHaveBeenCalledTimes(1);
    expect(frames.isWaiting()).toBe(false);
    expect(board.innerHTML).toBe(before);
    board.dispatchEvent(new Event("scroll"));
    expect(frames.request).toHaveBeenCalledTimes(1);
  });

  it("takes the layer away without touching the target", () => {
    const { panel } = tree();
    const parent = panel.parentElement;
    const layer = layerFor(panel);

    layer.remove();

    expect(panel.previousElementSibling).toBeNull();
    expect(parent?.contains(layer.element)).toBe(false);
    expect(panel.outerHTML).toBe('<div id="panel"></div>');
  });
});
