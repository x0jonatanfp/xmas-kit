import {
  clipsContent,
  positionRelative,
  type InlinePosition,
  type StyledElement,
} from "../element-layer";
import { LAYER_ORDER } from "../layers";
import { lightsLayout, type LightsBulb } from "../lights-layout";
import { createSiblingLayer, type SiblingLayer } from "../sibling-layer";
import {
  BULB_CAP_COLOR,
  BULB_CAP_PATH,
  BULB_CORE,
  BULB_GLASS_PATH,
  BULB_HALOS,
  BULB_SHINE_COLOR,
  BULB_SHINE_PATH,
  type BulbHalo,
} from "../svg/bulb";

export interface LightsOptions {
  target?: string;
  colors?: string[];
  wireColor?: string;
  spacing?: number;
  twinkle?: boolean;
  zIndex?: number;
}

export interface LightsDecoration {
  mount(): void;
  unmount(): void;
}

export const DEFAULT_LIGHTS_COLORS = ["#ff6b5e", "#ffc65a", "#6fd48a", "#8fd0ff"] as const;
export const DEFAULT_LIGHTS_WIRE_COLOR = "#5b6f88";
export const DEFAULT_LIGHTS_SPACING = 36;
export const DEFAULT_LIGHTS_Z_INDEX = LAYER_ORDER.lights;
export const LIGHTS_LAYER_CLASS = "xmas-lights-layer";
export const LIGHTS_STILL_CLASS = "xmas-lights--still";
export const LIGHTS_BULB_CLASS = "xmas-lights-bulb";
export const LIGHTS_HALO_CLASS = "xmas-lights-halo";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const WIRE_WIDTH = 1.4;
const TWINKLE_STEP_SECONDS = 0.8;
const FULL_WIDTH = "100%";
const BELOW_TARGET = "100%";
const HALF_OPACITY = "0.5";

function shape(d: string, fill: string, opacity?: string): SVGPathElement {
  const path = document.createElementNS(SVG_NAMESPACE, "path");
  path.setAttribute("d", d);
  path.setAttribute("fill", fill);
  if (opacity) {
    path.setAttribute("opacity", opacity);
  }
  return path;
}

function glow(spot: BulbHalo, fill: string): SVGCircleElement {
  const circle = document.createElementNS(SVG_NAMESPACE, "circle");
  circle.setAttribute("cx", "0");
  circle.setAttribute("cy", String(spot.cy));
  circle.setAttribute("r", String(spot.r));
  circle.setAttribute("fill", fill);
  circle.setAttribute("opacity", String(spot.opacity));
  return circle;
}

function halo(): SVGGElement {
  const group = document.createElementNS(SVG_NAMESPACE, "g");
  group.setAttribute("class", LIGHTS_HALO_CLASS);
  group.append(...BULB_HALOS.map((spot) => glow(spot, "currentColor")));
  return group;
}

export function createLightsDecoration(options: LightsOptions = {}): LightsDecoration {
  const targetSelector = options.target?.trim() ?? "";
  const palette = options.colors?.length ? options.colors : DEFAULT_LIGHTS_COLORS;
  const fallbackColor = palette[0] ?? DEFAULT_LIGHTS_COLORS[0];
  const wireColor = options.wireColor ?? DEFAULT_LIGHTS_WIRE_COLOR;
  const spacing = options.spacing ?? DEFAULT_LIGHTS_SPACING;
  const twinkle = options.twinkle ?? true;
  const zIndex = options.zIndex ?? DEFAULT_LIGHTS_Z_INDEX;

  let layer: HTMLDivElement | null = null;
  let root: SVGSVGElement | null = null;
  let wire: SVGPathElement | null = null;
  let group: SVGGElement | null = null;
  let target: StyledElement | null = null;
  let sibling: SiblingLayer | null = null;
  let placement: InlinePosition | null = null;
  let container: Element | null = null;
  let resizeObserver: ResizeObserver | null = null;
  let frameId: number | null = null;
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

  const drawBulb = (bulb: LightsBulb, index: number): SVGGElement => {
    const node = document.createElementNS(SVG_NAMESPACE, "g");
    node.setAttribute("class", LIGHTS_BULB_CLASS);
    node.setAttribute("transform", `translate(${bulb.x} ${bulb.y})`);
    node.style.color = palette[index % palette.length] ?? fallbackColor;
    if (twinkle) {
      node.style.animationDelay = `${bulb.phase * TWINKLE_STEP_SECONDS}s`;
    }
    node.append(
      halo(),
      shape(BULB_CAP_PATH, BULB_CAP_COLOR),
      shape(BULB_GLASS_PATH, "currentColor"),
      glow(BULB_CORE, BULB_SHINE_COLOR),
      shape(BULB_SHINE_PATH, BULB_SHINE_COLOR, HALF_OPACITY),
    );
    return node;
  };

  const draw = () => {
    if (!layer || !root || !wire || !group) {
      return;
    }
    const width = span();
    const layout = lightsLayout(width, spacing);
    layer.style.height = `${layout.height}px`;
    root.setAttribute("viewBox", `0 0 ${Math.max(width, 1)} ${Math.max(layout.height, 1)}`);
    wire.setAttribute("d", layout.wire);
    group.replaceChildren(...layout.bulbs.map((bulb, index) => drawBulb(bulb, index)));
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
    const path = document.createElementNS(SVG_NAMESPACE, "path");
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", wireColor);
    path.setAttribute("stroke-width", String(WIRE_WIDTH));
    path.setAttribute("stroke-linecap", "round");
    const bulbs = document.createElementNS(SVG_NAMESPACE, "g");
    svg.append(path, bulbs);
    root = svg;
    wire = path;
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
      group = null;
      target = null;
    },
  };
}
