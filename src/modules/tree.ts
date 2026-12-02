import { LAYER_ORDER } from "../layers";
import {
  TREE_ASPECT,
  TREE_LIGHTS,
  TREE_LIGHT_COLOR,
  TREE_ORNAMENTS,
  TREE_SNOW,
  TREE_SNOW_COLOR,
  TREE_STAR_COLOR,
  TREE_STAR_PATH,
  TREE_TIER_COLORS,
  TREE_TIER_PATHS,
  TREE_TRUNK_COLOR,
  TREE_TRUNK_PATH,
  TREE_VIEWBOX,
} from "../svg/tree";

export interface TreeOptions {
  position?: "bottom-left" | "bottom-right";
  size?: number;
  minViewportWidth?: number;
  zIndex?: number;
}

export interface TreeDecoration {
  mount(): void;
  unmount(): void;
}

export const DEFAULT_TREE_SIZE = 140;
export const DEFAULT_TREE_MIN_VIEWPORT_WIDTH = 720;
export const DEFAULT_TREE_Z_INDEX = LAYER_ORDER.tree;
export const TREE_CLASS = "xmas-tree";
export const TREE_LIGHT_CLASS = "xmas-tree-light";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const MIN_TREE_SIZE = 48;
const MAX_TREE_SIZE = 420;
const MAX_ORNAMENT_RADIUS = 2.6;
const MAX_LIGHT_RADIUS = 1.7;
const SNOW_OPACITY = "0.92";
const TWINKLE_STEPS = [0, 0.9, 1.8];

function path(d: string, fill: string): SVGPathElement {
  const node = document.createElementNS(SVG_NAMESPACE, "path");
  node.setAttribute("d", d);
  node.setAttribute("fill", fill);
  return node;
}

function circle(cx: number, cy: number, r: number, fill: string): SVGCircleElement {
  const node = document.createElementNS(SVG_NAMESPACE, "circle");
  node.setAttribute("cx", String(cx));
  node.setAttribute("cy", String(cy));
  node.setAttribute("r", String(r));
  node.setAttribute("fill", fill);
  return node;
}

function drift(cx: number, cy: number, rx: number, ry: number): SVGEllipseElement {
  const node = document.createElementNS(SVG_NAMESPACE, "ellipse");
  node.setAttribute("cx", String(cx));
  node.setAttribute("cy", String(cy));
  node.setAttribute("rx", String(rx));
  node.setAttribute("ry", String(ry));
  node.setAttribute("fill", TREE_SNOW_COLOR);
  node.setAttribute("opacity", SNOW_OPACITY);
  return node;
}

function buildTree(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NAMESPACE, "svg");
  svg.setAttribute("viewBox", TREE_VIEWBOX);
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.append(
    path(TREE_TRUNK_PATH, TREE_TRUNK_COLOR),
    ...TREE_TIER_PATHS.map((d, index) => path(d, TREE_TIER_COLORS[index] ?? TREE_TRUNK_COLOR)),
    ...TREE_SNOW.map((item) => drift(item.cx, item.cy, item.rx, item.ry)),
    ...TREE_ORNAMENTS.map((item) =>
      circle(item.x, item.y, MAX_ORNAMENT_RADIUS, item.color),
    ),
    path(TREE_STAR_PATH, TREE_STAR_COLOR),
    ...TREE_LIGHTS.map((item, index) => {
      const light = circle(item.x, item.y, MAX_LIGHT_RADIUS, TREE_LIGHT_COLOR);
      light.setAttribute("class", TREE_LIGHT_CLASS);
      light.style.animationDelay = `${TWINKLE_STEPS[index % TWINKLE_STEPS.length] ?? 0}s`;
      return light;
    }),
  );
  return svg;
}

export function createTreeDecoration(options: TreeOptions = {}): TreeDecoration {
  const position = options.position === "bottom-left" ? "left" : "right";
  const size = Math.min(MAX_TREE_SIZE, Math.max(MIN_TREE_SIZE, options.size ?? DEFAULT_TREE_SIZE));
  const zIndex = options.zIndex ?? DEFAULT_TREE_Z_INDEX;

  let layer: HTMLDivElement | null = null;

  return {
    mount() {
      if (layer) {
        return;
      }
      const element = document.createElement("div");
      element.className = `${TREE_CLASS} ${TREE_CLASS}--${position}`;
      element.setAttribute("aria-hidden", "true");
      element.style.width = `${size}px`;
      element.style.height = `${Math.round(size * TREE_ASPECT)}px`;
      element.style.zIndex = String(zIndex);
      element.append(buildTree());
      (document.body ?? document.documentElement).append(element);
      layer = element;
    },

    unmount() {
      layer?.remove();
      layer = null;
    },
  };
}
