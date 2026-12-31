import { capGradient } from "../src/cap-paint";
import { LAYER_ORDER } from "../src/layers";
import { DEFAULT_CAP_COLOR } from "../src/modules/caps";
import {
  DEFAULT_TREE_SIZE,
  DEFAULT_TREE_Z_INDEX,
  MAX_TREE_SIZE,
  MIN_TREE_SIZE,
  TREE_ANCHORED_CLASS,
  TREE_CLASS,
  TREE_FIXED_CLASS,
  TREE_LIGHT_CLASS,
  createTreeDecoration,
  treeOffset,
  type TreeOptions,
} from "../src/modules/tree";
import {
  DEFAULT_TREE_FOLIAGE,
  TREE_ASPECT,
  TREE_BAUBLES,
  TREE_LIGHTS,
} from "../src/svg/tree";
import {
  restoreOffsetParent,
  stubFrames,
  stubOffsetParent,
  stubRect,
  stubResizeObserver,
  type FrameDriver,
} from "./support/browser";

const DEFAULT_HEIGHT = Math.round(DEFAULT_TREE_SIZE * TREE_ASPECT);

const treesOf = () => Array.from(document.querySelectorAll(`.${TREE_CLASS}`)) as HTMLElement[];

const treeOf = () => treesOf()[0] ?? null;

const fixedOf = () => document.querySelector(`.${TREE_FIXED_CLASS}`) as HTMLElement | null;

const svgOf = () => treeOf()?.querySelector("svg") as SVGSVGElement | null;

const snowTonesOf = (node: Element | null | undefined) => {
  const id = node?.getAttribute("stroke")?.match(/^url\(#(.+)\)$/)?.[1] ?? "";
  return Array.from(document.getElementById(id)?.querySelectorAll("stop") ?? []).map((stop) =>
    stop.getAttribute("stop-color"),
  );
};

const lightsOf = () => Array.from(document.querySelectorAll(`.${TREE_LIGHT_CLASS}`)) as SVGGElement[];

const settle = async (frames: FrameDriver) => {
  await new Promise((resolve) => setTimeout(resolve, 0));
  frames.next(0);
};

describe("tree decoration", () => {
  let frames: FrameDriver;
  let mounted: Array<{ unmount(): void }>;

  const mountTree = (options: TreeOptions = {}, capsSelector?: string) => {
    const decoration = createTreeDecoration(options, capsSelector);
    mounted.push(decoration);
    decoration.mount();
    return decoration;
  };

  const panel = (html: string, width = 300) => {
    document.body.innerHTML = html;
    const element = document.querySelector("[data-xmas-tree]") as HTMLElement;
    stubRect(element, { width, height: 200 });
    return element;
  };

  beforeEach(() => {
    document.body.innerHTML = "";
    frames = stubFrames();
    stubResizeObserver();
    mounted = [];
  });

  afterEach(() => {
    for (const decoration of mounted) {
      decoration.unmount();
    }
    restoreOffsetParent();
    vi.unstubAllGlobals();
    document.body.innerHTML = "";
  });

  it("falls back to a small tree in the bottom right corner when nothing is marked", () => {
    mountTree();

    const tree = treeOf();
    expect(tree).not.toBeNull();
    expect(tree?.className).toBe(`${TREE_CLASS} ${TREE_FIXED_CLASS} ${TREE_CLASS}--right`);
    expect(tree?.parentElement).toBe(document.body);
    expect(tree?.getAttribute("aria-hidden")).toBe("true");
    expect(tree?.style.width).toBe("76px");
    expect(tree?.style.height).toBe(`${DEFAULT_HEIGHT}px`);
    expect(tree?.style.zIndex).toBe(String(DEFAULT_TREE_Z_INDEX));
  });

  it("draws snowy tiers, a planted trunk, baubles, lights and a star", () => {
    mountTree();

    const svg = svgOf();
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect(svg?.getAttribute("viewBox")).toBe("0 0 64 84");
    expect(svg?.querySelectorAll("path")).toHaveLength(17);
    expect(svg?.querySelectorAll("ellipse")).toHaveLength(0);
    expect(svg?.querySelectorAll("circle")).toHaveLength((TREE_BAUBLES.length + TREE_LIGHTS.length) * 2);
    const rims = Array.from(svg?.querySelectorAll("path[stroke]") ?? []);
    expect(rims).toHaveLength(3);
    const tiers = Array.from(svg?.querySelectorAll("path:not([stroke]):not([opacity])") ?? [])
      .map((path) => path.getAttribute("fill"))
      .filter((fill) => (DEFAULT_TREE_FOLIAGE as readonly string[]).includes(fill ?? ""));
    expect(tiers).toEqual([...DEFAULT_TREE_FOLIAGE].reverse());
  });

  it("wears the same white and ice tones as the snow on the panels", () => {
    mountTree();
    mountTree();

    const rims = Array.from(document.querySelectorAll(`.${TREE_CLASS} path[stroke]`));
    const { top, bottom } = capGradient(DEFAULT_CAP_COLOR, 0);
    for (const rim of rims) {
      expect(snowTonesOf(rim)).toEqual([top, bottom]);
    }
    const ids = Array.from(document.querySelectorAll("linearGradient")).map((node) => node.id);
    expect(new Set(ids).size).toBe(2);
  });

  it("passes the carol pulse down the three lit rows", () => {
    mountTree();

    const delays = lightsOf().map((light) => light.style.getPropertyValue("--xmas-twinkle-delay"));
    expect(lightsOf()).toHaveLength(TREE_LIGHTS.length);
    expect(delays).toEqual(["0ms", "55ms", "55ms", "55ms", "110ms", "110ms", "110ms"]);
    for (const light of lightsOf()) {
      expect(light.querySelector(".xmas-tree-light-core")).not.toBeNull();
      expect(light.querySelector(".xmas-tree-light-halo")?.getAttribute("fill-opacity")).toBe("0.22");
    }
  });

  it("takes its colours from the options", () => {
    mountTree({
      colors: {
        foliage: ["#111111", "#222222", "#333333"],
        snow: "#eeeeee",
        star: "#ffff00",
        lights: "#ff00ff",
        trunk: "#444444",
        baubles: ["#00ffff"],
      },
    });

    const svg = svgOf();
    const fills = Array.from(svg?.querySelectorAll("[fill]") ?? []).map((node) =>
      node.getAttribute("fill"),
    );
    expect(fills).toEqual(
      expect.arrayContaining(["#111111", "#222222", "#333333", "#ffff00", "#ff00ff", "#444444", "#00ffff"]),
    );
    expect(snowTonesOf(svg?.querySelector("path[stroke]"))[0]).toBe("#eeeeee");
  });

  it("takes the corner, the size and the z-index of the fallback from the options", () => {
    mountTree({ position: "bottom-left", size: 120, zIndex: 12 });

    const tree = treeOf();
    expect(tree?.className).toBe(`${TREE_CLASS} ${TREE_FIXED_CLASS} ${TREE_CLASS}--left`);
    expect(tree?.style.width).toBe("120px");
    expect(tree?.style.height).toBe(`${Math.round(120 * TREE_ASPECT)}px`);
    expect(tree?.style.zIndex).toBe("12");
  });

  it("keeps the tree at a usable size", () => {
    mountTree({ size: 1 });
    expect(treeOf()?.style.width).toBe(`${MIN_TREE_SIZE}px`);
    mounted[0]?.unmount();

    mountTree({ size: 5000 });
    expect(treeOf()?.style.width).toBe(`${MAX_TREE_SIZE}px`);
  });

  it("plants the tree on the top edge of a marked element, clear of its corner", () => {
    const element = panel(
      '<article data-xmas-tree style="border-top-right-radius: 28px">Panel</article>',
    );

    mountTree();

    const tree = treeOf();
    expect(treesOf()).toHaveLength(1);
    expect(fixedOf()).toBeNull();
    expect(tree?.className).toBe(`${TREE_CLASS} ${TREE_ANCHORED_CLASS}`);
    expect(tree?.parentElement).toBe(element);
    expect(tree?.style.position).toBe("absolute");
    expect(tree?.style.left).toBe(`${300 - 36 - 76}px`);
    expect(tree?.style.top).toBe(`${3 - DEFAULT_HEIGHT}px`);
    expect(tree?.style.zIndex).toBe(String(DEFAULT_TREE_Z_INDEX));
    expect(element.style.position).toBe("relative");
  });

  it("aligns the tree from the attribute before the option", () => {
    panel('<article data-xmas-tree="start">Panel</article>');
    mountTree({ align: "end", inset: 40 });
    expect(treeOf()?.style.left).toBe("40px");
    mounted[0]?.unmount();

    panel('<article data-xmas-tree>Panel</article>');
    mountTree({ align: "center" });
    expect(treeOf()?.style.left).toBe(`${(300 - 76) / 2}px`);
    mounted[1]?.unmount();

    panel('<article data-xmas-tree="sideways">Panel</article>');
    mountTree();
    expect(treeOf()?.style.left).toBe(`${300 - 24 - 76}px`);
  });

  it("stands the tree in the snow cap of an element picked by the caps selector", () => {
    panel('<article data-xmas-tree class="snowy" style="border-top: 2px solid">Panel</article>');

    mountTree({}, ".snowy");

    expect(treeOf()?.style.top).toBe(`${-2 - DEFAULT_HEIGHT}px`);
    expect(treeOf()?.style.zIndex).toBe(String(LAYER_ORDER.caps - 1));
  });

  it("plants the tree beside an element that clips its content", () => {
    document.body.innerHTML =
      '<section><article data-xmas-tree style="overflow: hidden">Panel</article></section>';
    stubOffsetParent();
    const element = document.querySelector("article") as HTMLElement;
    stubRect(element.parentElement as HTMLElement, { left: 0, top: 0, width: 800, height: 600 });
    stubRect(element, { left: 40, top: 200, width: 300, height: 200 });

    mountTree();

    const tree = treeOf();
    expect(element.nextElementSibling).toBe(tree);
    expect(tree?.style.position).toBe("absolute");
    expect(tree?.style.left).toBe(`${40 + 300 - 24 - 76}px`);
    expect(tree?.style.top).toBe(`${200 + 3 - DEFAULT_HEIGHT}px`);
  });

  it("swaps the corner tree for a planted one and back as marked elements come and go", async () => {
    mountTree();
    expect(fixedOf()).not.toBeNull();

    const element = document.createElement("article");
    element.setAttribute("data-xmas-tree", "");
    stubRect(element, { width: 300 });
    document.body.append(element);
    await settle(frames);

    expect(fixedOf()).toBeNull();
    expect(element.querySelector(`.${TREE_ANCHORED_CLASS}`)).not.toBeNull();

    element.remove();
    await settle(frames);

    expect(fixedOf()).not.toBeNull();
    expect(element.getAttribute("style")).toBeNull();
  });

  it("does not stack a second tree", () => {
    const decoration = mountTree();

    decoration.mount();

    expect(treesOf()).toHaveLength(1);
  });

  it("takes the tree away and leaves the page as it found it", () => {
    const decoration = mountTree();
    decoration.unmount();
    expect(treeOf()).toBeNull();
    expect(document.body.innerHTML).toBe("");

    panel('<article data-xmas-tree><b>Panel</b></article>');
    const before = document.body.innerHTML;
    const anchored = mountTree();
    anchored.unmount();
    expect(document.body.innerHTML).toBe(before);
  });

  it("unmounts cleanly without a mount", () => {
    expect(() => createTreeDecoration().unmount()).not.toThrow();
  });
});

describe("treeOffset", () => {
  it("keeps the tree clear of a rounded corner", () => {
    expect(treeOffset("end", 300, 76, 24, 0)).toBe(200);
    expect(treeOffset("end", 300, 76, 24, 28)).toBe(188);
    expect(treeOffset("start", 300, 76, 24, 28)).toBe(36);
    expect(treeOffset("start", 300, 76, 48, 4)).toBe(48);
  });

  it("centres the tree without an inset", () => {
    expect(treeOffset("center", 301, 76, 24, 40)).toBe(113);
  });
});
