import {
  clipsContent,
  positionRelative,
  type InlinePosition,
  type StyledElement,
} from "../element-layer";
import { LAYER_ORDER } from "../layers";
import { lightsLayout } from "../lights-layout";
import { lightsColors } from "../lights-pattern";
import { carolDelayMs, syncCarolPhase } from "../lights-rhythm";
import { createSiblingLayer, type SiblingLayer } from "../sibling-layer";
import {
  createPaint,
  createWire,
  drawBulb,
  drawWire,
  type LightsPaint,
  type WireNodes,
} from "../lights-art";

export interface LightsOptions {
  target?: string;
  colors?: string[];
  wireColor?: string;
  spacing?: number;
  arcs?: number;
  maxDrop?: number;
  twinkle?: boolean;
  zIndex?: number;
}

export interface LightsDecoration {
  mount(): void;
  unmount(): void;
}

export const DEFAULT_LIGHTS_COLORS = ["#ff6b5e", "#ffc65a", "#6fd48a", "#8fd0ff"] as const;
export const DEFAULT_LIGHTS_WIRE_COLOR = "#5b6f88";
export const DEFAULT_LIGHTS_SPACING = 26;
export const DEFAULT_LIGHTS_Z_INDEX = LAYER_ORDER.lights;
export const LIGHTS_LAYER_CLASS = "xmas-lights-layer";
export const LIGHTS_STILL_CLASS = "xmas-lights--still";
export {
  LIGHTS_BULB_CLASS,
  LIGHTS_TWINKLE_CLASS,
  LIGHTS_HALO_CLASS,
  LIGHTS_WIRE_CLASS,
} from "../lights-art";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const FULL_WIDTH = "100%";
const BELOW_TARGET = "100%";

let garlandSequence = 0;

export function createLightsDecoration(options: LightsOptions = {}): LightsDecoration {
  const targetSelector = options.target?.trim() ?? "";
  const palette = options.colors?.length ? [...new Set(options.colors)] : DEFAULT_LIGHTS_COLORS;
  const wireColor = options.wireColor ?? DEFAULT_LIGHTS_WIRE_COLOR;
  const spacing = options.spacing ?? DEFAULT_LIGHTS_SPACING;
  const { arcs, maxDrop } = options;
  const twinkle = options.twinkle ?? true;
  const zIndex = options.zIndex ?? DEFAULT_LIGHTS_Z_INDEX;

  let layer: HTMLDivElement | null = null;
  let root: SVGSVGElement | null = null;
  let wire: WireNodes | null = null;
  let paint: LightsPaint | null = null;
  let group: SVGGElement | null = null;
  let target: StyledElement | null = null;
  let sibling: SiblingLayer | null = null;
  let placement: InlinePosition | null = null;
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
    if (!layer || !root || !wire || !group || !paint) {
      return;
    }
    const layout = lightsLayout(width, spacing, { arcs, maxDrop });
    layer.style.height = `${layout.height}px`;
    root.setAttribute("viewBox", `0 0 ${Math.max(width, 1)} ${Math.max(layout.height, 1)}`);
    drawWire(wire, layout.wire, layout.hooks);
    const strand = paint;
    const colors = lightsColors(layout.bulbs.length, palette.length);
    group.replaceChildren(
      ...layout.bulbs.map((bulb, index) => {
        const color = colors[index]!;
        const delay = twinkle ? carolDelayMs(index, layout.bulbs.length) : null;
        return drawBulb(bulb, color, layout.scale, palette[color]!, strand, delay);
      }),
    );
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
    const svg = document.createElementNS(SVG_NAMESPACE, "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    garlandSequence += 1;
    const strands = createWire(wireColor);
    const colors = createPaint(`xmas-lights-${garlandSequence}`, palette);
    const bulbs = document.createElementNS(SVG_NAMESPACE, "g");
    bulbs.addEventListener("animationstart", syncCarolPhase);
    svg.append(colors.defs, strands.shadow, strands.wire, strands.twist, strands.hooks, bulbs);
    root = svg;
    wire = strands;
    paint = colors;
    group = bulbs;
    return svg;
  };

  return {
    mount() {
      if (mounted) {
        return;
      }
      mounted = true;
      target = targetSelector ? document.querySelector<StyledElement>(targetSelector) : null;

      const element = document.createElement("div");
      element.className = twinkle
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
      wire = null;
      paint = null;
      group = null;
      drawnWidth = null;
      target = null;
    },
  };
}
