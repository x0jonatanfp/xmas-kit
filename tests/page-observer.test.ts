import { observePage } from "../src/page-observer";

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

const decoration = (className = "xmas-cap-layer") => {
  const layer = document.createElement("div");
  layer.className = className;
  layer.append(document.createElement("i"));
  return layer;
};

describe("page observer", () => {
  let observer: MutationObserver | null;
  let onChange: ReturnType<typeof vi.fn<() => void>>;

  beforeEach(() => {
    document.body.innerHTML = "<main></main>";
    onChange = vi.fn<() => void>();
    observer = observePage(onChange);
  });

  afterEach(() => {
    observer?.disconnect();
    vi.unstubAllGlobals();
    document.body.innerHTML = "";
  });

  it("reports elements the page adds and removes", async () => {
    const panel = document.createElement("section");
    document.querySelector("main")!.append(panel);
    await settle();
    expect(onChange).toHaveBeenCalledTimes(1);

    panel.remove();
    await settle();
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("ignores decorations that come, change inside and go", async () => {
    const layer = decoration("xmas-tree xmas-tree--anchored");
    document.querySelector("main")!.append(layer);
    await settle();
    layer.replaceChildren(document.createElement("b"));
    await settle();
    layer.remove();
    await settle();

    expect(onChange).not.toHaveBeenCalled();
  });

  it("reports a page change that arrives together with a decoration", async () => {
    document.querySelector("main")!.append(decoration(), document.createElement("section"));
    await settle();

    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("does not take a page class that only looks similar for a decoration", async () => {
    document.querySelector("main")!.append(decoration("xmas-offers"));
    await settle();

    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("does nothing where mutations cannot be observed", () => {
    vi.stubGlobal("MutationObserver", undefined);

    expect(observePage(onChange)).toBeNull();
  });
});
