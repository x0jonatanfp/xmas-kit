import { createAnchoredLayers, placeLayer, type AnchoredLayer } from "../anchored-layers";
import { capGradient } from "../cap-paint";
import { clipsContent, type StyledElement } from "../element-layer";
import { LAYER_ORDER } from "../layers";
import { carolDelayMs, syncCarolPhase } from "../lights-rhythm";
import {
  DEFAULT_TREE_BAUBLE_COLORS,
  DEFAULT_TREE_FOLIAGE,
  DEFAULT_TREE_LIGHT_COLOR,
  DEFAULT_TREE_SNOW_COLOR,
  DEFAULT_TREE_STAR_COLOR,
  DEFAULT_TREE_TRUNK_COLOR,
  TREE_ASPECT,
  TREE_BAUBLES,
  TREE_BAUBLE_RADIUS,
  TREE_BAUBLE_SHINE,
  TREE_DRIP_PATHS,
  TREE_GROUND_PATH,
  TREE_LIGHTS,
  TREE_LIGHT_CORE_RADIUS,
  TREE_LIGHT_HALO,
  TREE_SHADE_COLOR,
  TREE_SHADE_OPACITY,
  TREE_STAR_PATH,
  TREE_TIERS,
  TREE_TOP_SNOW_PATH,
  TREE_TRUNK_PATH,
  TREE_VIEWBOX,
} from "../svg/tree";

export type TreeAlign = "start" | "center" | "end";

export interface TreeColors {
  foliage?: [string, string, string];
  snow?: string;
  star?: string;
  lights?: string;
  trunk?: string;
  baubles?: string[];
}

export interface TreeOptions {
  target?: string;
  align?: TreeAlign;
  inset?: number;
  size?: number;
  position?: "bottom-left" | "bottom-right";
  minViewportWidth?: number;
  colors?: TreeColors;
  zIndex?: number;
}

export interface TreeDecoration {
  mount(): void;
  unmount(): void;
}

export const DEFAULT_TREE_SELECTOR = "[data-xmas-tree]";
export const DEFAULT_TREE_ALIGN: TreeAlign = "end";
export const DEFAULT_TREE_INSET = 24;
export const DEFAULT_TREE_SIZE = 76;
export const DEFAULT_TREE_MIN_VIEWPORT_WIDTH = 720;
export const DEFAULT_TREE_Z_INDEX = LAYER_ORDER.tree;
export const TREE_CLASS = "xmas-tree";
export const TREE_FIXED_CLASS = "xmas-tree--fixed";
export const TREE_ANCHORED_CLASS = "xmas-tree--anchored";
export const TREE_LIGHT_CLASS = "xmas-tree-light";
export const TREE_ATTRIBUTE = "data-xmas-tree";
export const MIN_TREE_SIZE = 48;
export const MAX_TREE_SIZE = 160;
export const TREE_CORNER_CLEARANCE = 8;
export const TREE_GROUND_SINK = 3;
export const TREE_UNDER_CAP_Z_INDEX = LAYER_ORDER.caps - 1;

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const SNOW_SEED = 0;
const ALIGNS: readonly TreeAlign[] = ["start", "center", "end"];
const REPLACED_SELECTOR = "img, svg, video, canvas, picture, input";

type Attributes = Record<string, string | number>;

function svgNode<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Attributes,
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NAMESPACE, tag);
  for (const [name, value] of Object.entries(attributes)) {
    node.setAttribute(name, String(value));
  }
  return node;
}

interface TreePalette {
  foliage: readonly string[];
  snow: string;
  star: string;
  lights: string;
  trunk: string;
  baubles: readonly string[];
}

function paletteOf(colors: TreeColors = {}): TreePalette {
  return {
    foliage: colors.foliage ?? DEFAULT_TREE_FOLIAGE,
    snow: colors.snow ?? DEFAULT_TREE_SNOW_COLOR,
    star: colors.star ?? DEFAULT_TREE_STAR_COLOR,
    lights: colors.lights ?? DEFAULT_TREE_LIGHT_COLOR,
    trunk: colors.trunk ?? DEFAULT_TREE_TRUNK_COLOR,
    baubles: colors.baubles?.length ? colors.baubles : DEFAULT_TREE_BAUBLE_COLORS,
  };
}

let snowSequence = 0;

function snowGradient(top: string, bottom: string): SVGLinearGradientElement {
  snowSequence += 1;
  const gradient = svgNode("linearGradient", {
    id: `xmas-tree-snow-${snowSequence}`,
    x1: 0,
    y1: 0,
    x2: 0,
    y2: 1,
  });
  gradient.append(
    svgNode("stop", { offset: 0, "stop-color": top }),
    svgNode("stop", { offset: 1, "stop-color": bottom }),
  );
  return gradient;
}

function buildTree(palette: TreePalette): SVGSVGElement {
  const svg = svgNode("svg", { viewBox: TREE_VIEWBOX, "aria-hidden": "true", focusable: "false" });
  svg.addEventListener("animationstart", syncCarolPhase);
  const tones = capGradient(palette.snow, SNOW_SEED);
  const gradient = snowGradient(tones.top, tones.bottom);
  const defs = svgNode("defs", {});
  defs.append(gradient);
  const snow = `url(#${gradient.id})`;
  const tiers = TREE_TIERS.map((tier, index) => [
    svgNode("path", { d: tier.body, fill: palette.foliage[index] ?? DEFAULT_TREE_FOLIAGE[index] ?? "" }),
    svgNode("path", { d: tier.shade, fill: TREE_SHADE_COLOR, opacity: TREE_SHADE_OPACITY }),
    svgNode("path", {
      d: tier.rim,
      fill: "none",
      stroke: snow,
      class: "xmas-tree-rim",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    }),
  ]).reverse();
  const baubles = TREE_BAUBLES.map((spot, index) => [
    svgNode("circle", {
      cx: spot.x,
      cy: spot.y,
      r: TREE_BAUBLE_RADIUS,
      fill: palette.baubles[index % palette.baubles.length] ?? DEFAULT_TREE_BAUBLE_COLORS[0],
    }),
    svgNode("circle", {
      cx: spot.x + TREE_BAUBLE_SHINE.dx,
      cy: spot.y + TREE_BAUBLE_SHINE.dy,
      r: TREE_BAUBLE_SHINE.r,
      fill: "#ffffff",
      opacity: TREE_BAUBLE_SHINE.opacity,
    }),
  ]);
  const lights = TREE_LIGHTS.map((spot) => {
    const light = svgNode("g", { class: TREE_LIGHT_CLASS });
    light.style.setProperty("--xmas-twinkle-delay", `${carolDelayMs(spot.row, TREE_TIERS.length)}ms`);
    light.append(
      svgNode("circle", {
        cx: spot.x,
        cy: spot.y,
        r: TREE_LIGHT_HALO.r,
        class: "xmas-tree-light-halo",
        fill: palette.lights,
        "fill-opacity": TREE_LIGHT_HALO.opacity,
      }),
      svgNode("circle", {
        cx: spot.x,
        cy: spot.y,
        r: TREE_LIGHT_CORE_RADIUS,
        class: "xmas-tree-light-core",
        fill: palette.lights,
      }),
    );
    return light;
  });
  svg.append(
    defs,
    svgNode("path", { d: TREE_TRUNK_PATH, fill: palette.trunk }),
    ...tiers.flat(),
    svgNode("path", { d: TREE_TOP_SNOW_PATH, fill: snow, class: "xmas-tree-tip" }),
    ...TREE_DRIP_PATHS.map((d) => svgNode("path", { d, fill: tones.bottom, class: "xmas-tree-drip" })),
    svgNode("path", { d: TREE_GROUND_PATH, fill: snow, class: "xmas-tree-ground" }),
    ...baubles.flat(),
    ...lights,
    svgNode("path", { d: TREE_STAR_PATH, fill: palette.star }),
  );
  return svg;
}

function alignOf(element: Element, fallback: TreeAlign): TreeAlign {
  const value = element.getAttribute(TREE_ATTRIBUTE)?.trim() as TreeAlign | undefined;
  return value && ALIGNS.includes(value) ? value : fallback;
}

export function treeOffset(
  align: TreeAlign,
  span: number,
  size: number,
  inset: number,
  radius: number,
): number {
  if (align === "center") {
    return Math.round((span - size) / 2);
  }
  const gap = Math.max(inset, radius + TREE_CORNER_CLEARANCE);
  return Math.round(align === "start" ? gap : span - gap - size);
}

export function createTreeDecoration(
  options: TreeOptions = {},
  capsSelector?: string,
): TreeDecoration {
  const selector = options.target?.trim() || DEFAULT_TREE_SELECTOR;
  const align = options.align ?? DEFAULT_TREE_ALIGN;
  const inset = options.inset ?? DEFAULT_TREE_INSET;
  const corner = options.position === "bottom-left" ? "left" : "right";
  const size = Math.min(MAX_TREE_SIZE, Math.max(MIN_TREE_SIZE, options.size ?? DEFAULT_TREE_SIZE));
  const height = Math.round(size * TREE_ASPECT);
  const zIndex = options.zIndex ?? DEFAULT_TREE_Z_INDEX;
  const palette = paletteOf(options.colors);

  let fixed: HTMLDivElement | null = null;

  const layer = (modifier: string) => {
    const element = document.createElement("div");
    element.className = `${TREE_CLASS} ${modifier}`;
    element.setAttribute("aria-hidden", "true");
    element.style.width = `${size}px`;
    element.style.height = `${height}px`;
    element.style.zIndex = String(zIndex);
    element.append(buildTree(palette));
    return element;
  };

  const place = (entry: AnchoredLayer) => {
    const { element } = entry;
    const side = alignOf(element, align);
    const style = getComputedStyle(element);
    const radius =
      Number.parseFloat(side === "start" ? style.borderTopLeftRadius : style.borderTopRightRadius) || 0;
    const span = element.clientWidth || element.getBoundingClientRect().width;
    const capped = capsSelector !== undefined && element.matches(capsSelector);
    const border = Number.parseFloat(style.borderTopWidth) || 0;
    const base = capped ? -border : TREE_GROUND_SINK;
    entry.layer.style.zIndex = String(capped ? TREE_UNDER_CAP_Z_INDEX : zIndex);
    placeLayer(entry, treeOffset(side, span, size, inset, radius), base - height, size);
  };

  const showFixed = (visible: boolean) => {
    if (visible && !fixed) {
      fixed = layer(`${TREE_FIXED_CLASS} ${TREE_CLASS}--${corner}`);
      (document.body ?? document.documentElement).append(fixed);
    } else if (!visible && fixed) {
      fixed.remove();
      fixed = null;
    }
  };

  const anchored = createAnchoredLayers({
    selector,
    besideTarget: (element: StyledElement) =>
      element.matches(REPLACED_SELECTOR) || clipsContent(getComputedStyle(element)),
    build: () => layer(TREE_ANCHORED_CLASS),
    place,
    afterSync: (count) => showFixed(count === 0),
  });

  return {
    mount() {
      anchored.mount();
    },

    unmount() {
      anchored.unmount();
      showFixed(false);
    },
  };
}
