import {
  clipsContent,
  positionRelative,
  type InlineStyle,
  type StyledElement,
} from "../element-layer";
import { LAYER_ORDER } from "../layers";
import { DEFAULT_CURTAIN_DROP } from "../light-points";
import { createBulbStrand, createCurtainStrand, type Strand, type StrandLook } from "../light-strands";
import { LIGHTS_LAYER_CLASS, svgNode } from "../lights-art";
import { createSiblingLayer, type SiblingLayer } from "../sibling-layer";
import { createTangledLights } from "./tangled-lights";

export type LightsStyle = "bulbs" | "tangled" | "curtain";

export interface LightsOptions {
  target?: string;
  style?: LightsStyle;
  colors?: string[];
  wireColor?: string;
  spacing?: number;
  arcs?: number;
  maxDrop?: number;
  twinkle?: boolean;
  zIndex?: number;
}

export interface LightsPlacement {
  onlyOnTarget?: boolean;
}

export interface LightsDecoration {
  mount(): void;
  unmount(): void;
}

export const DEFAULT_LIGHTS_COLORS = ["#ff6b5e", "#ffc65a", "#6fd48a", "#8fd0ff"] as const;
export const DEFAULT_LIGHTS_WIRE_COLOR = "#5b6f88";
export const DEFAULT_POINT_COLORS = ["#ffc46b"] as const;
export const DEFAULT_THREAD_COLOR = "rgb(255 236 205 / 0.2)";
export const DEFAULT_LIGHTS_SPACING = 26;
export const DEFAULT_LIGHTS_Z_INDEX = LAYER_ORDER.lights;
export const LIGHTS_STILL_CLASS = "xmas-lights--still";
export {
  LIGHTS_LAYER_CLASS,
  LIGHTS_BULB_CLASS,
  LIGHTS_TWINKLE_CLASS,
  LIGHTS_HALO_CLASS,
  LIGHTS_WIRE_CLASS,
} from "../lights-art";

const FULL_WIDTH = "100%";
const BELOW_TARGET = "100%";

let garlandSequence = 0;

function lookOf(options: LightsOptions, style: LightsStyle): StrandLook {
  const [colors, wireColor] =
    style === "bulbs"
      ? [DEFAULT_LIGHTS_COLORS, DEFAULT_LIGHTS_WIRE_COLOR]
      : [DEFAULT_POINT_COLORS, DEFAULT_THREAD_COLOR];
  garlandSequence += 1;
  return {
    id: `xmas-lights-${garlandSequence}`,
    palette: options.colors?.length ? [...new Set(options.colors)] : colors,
    wireColor: options.wireColor ?? wireColor,
    twinkle: options.twinkle ?? true,
  };
}

export function createLightsDecoration(
  options: LightsOptions = {},
  { onlyOnTarget = false }: LightsPlacement = {},
): LightsDecoration {
  const targetSelector = options.target?.trim() ?? "";
  const style = options.style ?? "bulbs";
  const zIndex = options.zIndex ?? DEFAULT_LIGHTS_Z_INDEX;
  const look = lookOf(options, style);
  if (style === "tangled") {
    return createTangledLights(targetSelector, look, zIndex);
  }

  let layer: HTMLDivElement | null = null;
  let root: SVGSVGElement | null = null;
  let strand: Strand | null = null;
  let target: StyledElement | null = null;
  let sibling: SiblingLayer | null = null;
  let placement: InlineStyle | null = null;
  let container: Element | null = null;
  let resizeObserver: ResizeObserver | null = null;
  let frameId: number | null = null;
  let drawnWidth: number | null = null;
  let mounted = false;

  const span = () => {
    if (!target) {
      return Math.max(document.documentElement.clientWidth, window.innerWidth || 0);
    }
    return Math.max(0, Math.round(target.clientWidth || target.getBoundingClientRect().width));
  };

  const watchContainer = () => {
    const next = sibling && layer ? layer.offsetParent : null;
    if (next === container) {
      return;
    }
    if (container) {
      resizeObserver?.unobserve(container);
    }
    container = next;
    if (next) {
      resizeObserver?.observe(next);
    }
  };

  const hang = (width: number) => {
    if (!layer || !root || !strand) {
      return;
    }
    const height = strand.draw(width);
    layer.style.height = `${height}px`;
    root.setAttribute("viewBox", `0 0 ${Math.max(width, 1)} ${Math.max(height, 1)}`);
  };

  const draw = () => {
    const width = span();
    if (width !== drawnWidth) {
      hang(width);
      drawnWidth = width;
    }
    if (sibling && target) {
      sibling.place({ y: Math.round(target.getBoundingClientRect().height) });
    }
    watchContainer();
  };

  const tick = () => {
    frameId = null;
    draw();
  };

  const schedule = () => {
    if (!mounted || frameId !== null) {
      return;
    }
    frameId = requestAnimationFrame(tick);
  };

  const buildRoot = () => {
    strand =
      style === "curtain"
        ? createCurtainStrand(look, options.maxDrop ?? DEFAULT_CURTAIN_DROP)
        : createBulbStrand(look, options.spacing ?? DEFAULT_LIGHTS_SPACING, options);
    root = svgNode("svg", { "aria-hidden": "true", focusable: "false" });
    root.append(...strand.nodes);
    return root;
  };

  return {
    mount() {
      if (mounted) {
        return;
      }
      target = targetSelector ? document.querySelector<StyledElement>(targetSelector) : null;
      if (onlyOnTarget && targetSelector && !target) {
        return;
      }
      mounted = true;

      const element = document.createElement("div");
      element.className = look.twinkle
        ? LIGHTS_LAYER_CLASS
        : `${LIGHTS_LAYER_CLASS} ${LIGHTS_STILL_CLASS}`;
      element.setAttribute("aria-hidden", "true");
      element.style.zIndex = String(zIndex);
      element.append(buildRoot());

      if (!target) {
        element.style.position = "fixed";
        element.style.top = "0";
        element.style.left = "0";
        element.style.width = FULL_WIDTH;
        (document.body ?? document.documentElement).append(element);
      } else if (clipsContent(getComputedStyle(target))) {
        sibling = createSiblingLayer(target, element);
      } else {
        placement = positionRelative(target);
        element.style.position = "absolute";
        element.style.top = BELOW_TARGET;
        element.style.left = "0";
        element.style.right = "0";
        target.append(element);
      }
      layer = element;

      if (typeof ResizeObserver === "function") {
        resizeObserver = new ResizeObserver(() => schedule());
      }
      resizeObserver?.observe(target ?? document.documentElement);
      window.addEventListener("resize", schedule);
      window.addEventListener("load", schedule);
      draw();
    },

    unmount() {
      if (!mounted) {
        return;
      }
      mounted = false;
      window.removeEventListener("resize", schedule);
      window.removeEventListener("load", schedule);
      if (frameId !== null) {
        cancelAnimationFrame(frameId);
        frameId = null;
      }
      resizeObserver?.disconnect();
      resizeObserver = null;
      container = null;
      if (sibling) {
        sibling.remove();
        sibling = null;
      } else {
        layer?.remove();
      }
      placement?.restore();
      placement = null;
      layer = null;
      root = null;
      strand = null;
      drawnWidth = null;
      target = null;
    },
  };
}
