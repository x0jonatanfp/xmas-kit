import {
  DEFAULT_TREE_SIZE,
  DEFAULT_TREE_Z_INDEX,
  TREE_CLASS,
  TREE_LIGHT_CLASS,
  createTreeDecoration,
  type TreeOptions,
} from "../src/modules/tree";
import { TREE_ASPECT } from "../src/svg/tree";

const treeOf = () => document.querySelector(`.${TREE_CLASS}`) as HTMLElement | null;

const svgOf = () => treeOf()?.querySelector("svg") as SVGSVGElement | null;

const lightsOf = () =>
  Array.from(document.querySelectorAll(`.${TREE_LIGHT_CLASS}`)) as SVGCircleElement[];

describe("tree decoration", () => {
  let mounted: Array<{ unmount(): void }>;

  const mountTree = (options: TreeOptions = {}) => {
    const decoration = createTreeDecoration(options);
    mounted.push(decoration);
    decoration.mount();
    return decoration;
  };

  beforeEach(() => {
    document.body.innerHTML = "";
    mounted = [];
  });

  afterEach(() => {
    for (const decoration of mounted) {
      decoration.unmount();
    }
    document.body.innerHTML = "";
  });

  it("plants the tree in the bottom right corner of the page", () => {
    mountTree();

    const tree = treeOf();
    expect(tree).not.toBeNull();
    expect(tree?.className).toBe(`${TREE_CLASS} ${TREE_CLASS}--right`);
    expect(tree?.parentElement).toBe(document.body);
    expect(tree?.getAttribute("aria-hidden")).toBe("true");
    expect(tree?.style.width).toBe(`${DEFAULT_TREE_SIZE}px`);
    expect(tree?.style.height).toBe(`${Math.round(DEFAULT_TREE_SIZE * TREE_ASPECT)}px`);
    expect(tree?.style.zIndex).toBe(String(DEFAULT_TREE_Z_INDEX));
  });

  it("draws the tiers, the snow, the baubles and the star", () => {
    mountTree();

    const svg = svgOf();
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect(svg?.getAttribute("viewBox")).toBe("0 0 100 130");
    expect(svg?.querySelectorAll("path")).toHaveLength(5);
    expect(svg?.querySelectorAll("ellipse").length).toBeGreaterThanOrEqual(9);
    expect(svg?.querySelectorAll("circle").length).toBeGreaterThanOrEqual(15);
  });

  it("twinkles the lights out of step", () => {
    mountTree();

    const delays = lightsOf().map((light) => light.style.animationDelay);
    expect(lightsOf().length).toBeGreaterThanOrEqual(9);
    expect(delays.slice(0, 4)).toEqual(["0s", "0.9s", "1.8s", "0s"]);
  });

  it("takes the corner, the size and the z-index from the options", () => {
    mountTree({ position: "bottom-left", size: 200, zIndex: 12 });

    const tree = treeOf();
    expect(tree?.className).toBe(`${TREE_CLASS} ${TREE_CLASS}--left`);
    expect(tree?.style.width).toBe("200px");
    expect(tree?.style.height).toBe(`${Math.round(200 * TREE_ASPECT)}px`);
    expect(tree?.style.zIndex).toBe("12");
  });

  it("keeps the tree at a usable size", () => {
    mountTree({ size: 1 });
    expect(treeOf()?.style.width).toBe("48px");
    mounted[0]?.unmount();

    mountTree({ size: 5000 });
    expect(treeOf()?.style.width).toBe("420px");
  });

  it("does not stack a second tree", () => {
    const decoration = mountTree();

    decoration.mount();

    expect(document.querySelectorAll(`.${TREE_CLASS}`)).toHaveLength(1);
  });

  it("takes the tree away and leaves the page as it found it", () => {
    const decoration = mountTree();

    decoration.unmount();

    expect(treeOf()).toBeNull();
    expect(document.body.innerHTML).toBe("");
  });

  it("unmounts cleanly without a mount", () => {
    expect(() => createTreeDecoration().unmount()).not.toThrow();
  });
});
