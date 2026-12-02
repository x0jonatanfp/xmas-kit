import { createAnchoredLayers, placeLayer, type AnchoredLayer } from "../anchored-layers";
import type { StyledElement } from "../element-layer";
import { LAYER_ORDER } from "../layers";
import {
  DEFAULT_HAT_BODY_COLOR,
  DEFAULT_HAT_TRIM_COLOR,
  HAT_ANCHOR,
  HAT_ASPECT,
  HAT_BODY_PATH,
  HAT_BRIM_LIGHT_PATH,
  HAT_BRIM_LIGHT_WIDTH,
  HAT_BRIM_PATH,
  HAT_BRIM_WIDTH,
  HAT_FOLD_OPACITY,
  HAT_FOLD_PATH,
  HAT_POMPOM,
  HAT_POMPOM_LIGHT,
  HAT_SHADOW_COLOR,
  HAT_TRIM_SHADOW_OPACITY,
  HAT_VIEWBOX,
  HAT_VIEWBOX_HEIGHT,
  HAT_VIEWBOX_WIDTH,
} from "../svg/hat";

export type HatCorner = "top-left" | "top-right";

export interface HatColors {
  body?: string;
  trim?: string;
}

export interface HatOptions {
  target?: string;
  scale?: number;
  corner?: HatCorner;
  offsetX?: number;
  offsetY?: number;
  rotate?: number;
  colors?: HatColors;
  zIndex?: number;
}

export interface HatDecoration {
  mount(): void;
  unmount(): void;
}

export const DEFAULT_HAT_SELECTOR = "[data-xmas-hat]";
export const DEFAULT_HAT_SCALE = 0.9;
export const DEFAULT_HAT_CORNER: HatCorner = "top-right";
export const DEFAULT_HAT_ROTATE = 16;
export const DEFAULT_HAT_Z_INDEX = LAYER_ORDER.hat;
export const HAT_LAYER_CLASS = "xmas-hat-layer";
export const HAT_SMALL_CLASS = "xmas-hat--small";
export const HAT_FOLD_CLASS = "xmas-hat-fold";
export const MIN_HAT_WIDTH = 18;
export const MAX_HAT_WIDTH = 120;
export const HAT_SMALL_WIDTH = 32;
export const HAT_CORNER_X = 0.3;
export const HAT_CORNER_Y = 0.16;

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const REPLACED_SELECTOR = "img, svg, video, canvas, picture, input";
const MIRROR = `matrix(-1 0 0 1 ${HAT_VIEWBOX_WIDTH} 0)`;

function svgNode<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NAMESPACE, tag);
  for (const [name, value] of Object.entries(attributes)) {
    node.setAttribute(name, String(value));
  }
  return node;
}

function brim(d: string, color: string, width: number, opacity?: number): SVGPathElement {
  const node = svgNode("path", {
    d,
    fill: "none",
    stroke: color,
    "stroke-width": width,
    "stroke-linecap": "round",
  });
  if (opacity !== undefined) {
    node.setAttribute("opacity", String(opacity));
  }
  return node;
}

function buildHat(corner: HatCorner, body: string, trim: string): SVGSVGElement {
  const svg = svgNode("svg", { viewBox: HAT_VIEWBOX, "aria-hidden": "true", focusable: "false" });
  const group = svgNode("g", {});
  if (corner === "top-right") {
    group.setAttribute("transform", MIRROR);
  }
  const fold = svgNode("path", {
    d: HAT_FOLD_PATH,
    fill: HAT_SHADOW_COLOR,
    opacity: HAT_FOLD_OPACITY,
    class: HAT_FOLD_CLASS,
  });
  group.append(
    svgNode("path", { d: HAT_BODY_PATH, fill: body }),
    fold,
    brim(HAT_BRIM_PATH, trim, HAT_BRIM_WIDTH),
    brim(HAT_BRIM_PATH, HAT_SHADOW_COLOR, HAT_BRIM_WIDTH, HAT_TRIM_SHADOW_OPACITY),
    brim(HAT_BRIM_LIGHT_PATH, trim, HAT_BRIM_LIGHT_WIDTH),
    svgNode("circle", { ...HAT_POMPOM, fill: trim }),
    svgNode("circle", { ...HAT_POMPOM, fill: HAT_SHADOW_COLOR, opacity: HAT_TRIM_SHADOW_OPACITY }),
    svgNode("circle", { ...HAT_POMPOM_LIGHT, fill: trim }),
  );
  svg.append(group);
  return svg;
}

function percent(value: number, total: number): string {
  return `${Math.round((value / total) * 10000) / 100}%`;
}

interface Box {
  width: number;
  side: number;
}

function measure(element: StyledElement): Box {
  const rect = element.getBoundingClientRect();
  const width = element.clientWidth || rect.width;
  const height = element.clientHeight || rect.height;
  const side = height > 0 && width > 0 ? Math.min(width, height) : Math.max(width, height);
  return { width, side };
}

export function hatWidth(side: number, scale: number): number {
  return Math.min(MAX_HAT_WIDTH, Math.max(MIN_HAT_WIDTH, Math.round(side * scale)));
}

export function createHatDecoration(options: HatOptions = {}): HatDecoration {
  const selector = options.target?.trim() || DEFAULT_HAT_SELECTOR;
  const scale = options.scale ?? DEFAULT_HAT_SCALE;
  const corner = options.corner ?? DEFAULT_HAT_CORNER;
  const offsetX = options.offsetX ?? 0;
  const offsetY = options.offsetY ?? 0;
  const mirrored = corner === "top-right";
  const rotate = options.rotate ?? (mirrored ? DEFAULT_HAT_ROTATE : -DEFAULT_HAT_ROTATE);
  const body = options.colors?.body ?? DEFAULT_HAT_BODY_COLOR;
  const trim = options.colors?.trim ?? DEFAULT_HAT_TRIM_COLOR;
  const zIndex = options.zIndex ?? DEFAULT_HAT_Z_INDEX;
  const anchorX = mirrored ? HAT_VIEWBOX_WIDTH - HAT_ANCHOR.x : HAT_ANCHOR.x;
  const origin = `${percent(anchorX, HAT_VIEWBOX_WIDTH)} ${percent(HAT_ANCHOR.y, HAT_VIEWBOX_HEIGHT)}`;

  const place = (entry: AnchoredLayer) => {
    const { element, layer } = entry;
    const { width: elementWidth, side } = measure(element);
    const width = hatWidth(side, scale);
    const height = Math.round(width * HAT_ASPECT);
    const cornerX = mirrored ? elementWidth - side * HAT_CORNER_X : side * HAT_CORNER_X;
    const x = Math.round(cornerX - (width * anchorX) / HAT_VIEWBOX_WIDTH + offsetX);
    const y = Math.round(side * HAT_CORNER_Y - (height * HAT_ANCHOR.y) / HAT_VIEWBOX_HEIGHT + offsetY);
    layer.style.height = `${height}px`;
    layer.style.transformOrigin = origin;
    layer.style.transform = `rotate(${rotate}deg)`;
    layer.classList.toggle(HAT_SMALL_CLASS, width < HAT_SMALL_WIDTH);
    placeLayer(entry, x, y, width);
  };

  return createAnchoredLayers({
    selector,
    besideTarget: (element) => element.matches(REPLACED_SELECTOR),
    build: () => {
      const layer = document.createElement("div");
      layer.className = HAT_LAYER_CLASS;
      layer.setAttribute("aria-hidden", "true");
      layer.style.zIndex = String(zIndex);
      layer.append(buildHat(corner, body, trim));
      return layer;
    },
    place,
  });
}
