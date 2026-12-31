import { capGradient } from "../cap-paint";
import {
  capCornicePath,
  capDripPath,
  capDrips,
  capPace,
  capPath,
  capProfile,
  capSeed,
  defaultCapDepth,
} from "../caps-profile";
import {
  clipsContent,
  positionRelative,
  type InlinePosition,
  type StyledElement,
} from "../element-layer";
import { LAYER_ORDER } from "../layers";
import { observePage } from "../page-observer";
import { createSiblingLayer, type SiblingLayer } from "../sibling-layer";

export interface CapsOptions {
  selector?: string;
  depth?: number;
  color?: string;
  zIndex?: number;
}

export interface CapsDecoration {
  readonly selector: string;
  mount(): void;
  unmount(): void;
}

export const DEFAULT_CAPS_SELECTOR = "[data-xmas-cap]";
export const DEFAULT_CAP_COLOR = "#ffffff";
export const DEFAULT_CAP_Z_INDEX = LAYER_ORDER.caps;
export const CAP_LAYER_CLASS = "xmas-cap-layer";
export const SNOW_PACE_PROPERTY = "--xmas-snow-pace";
export const CAP_PART_ATTRIBUTE = "data-xmas-cap-part";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const CORNICE_THICKNESS = 2.5;
const DRIP_BAND = 6;
const PERCENT = "%";

let gradientSequence = 0;

interface Cap {
  element: StyledElement;
  seed: number;
  layer: HTMLDivElement;
  sibling: SiblingLayer | null;
  container: Element | null;
  svg: SVGSVGElement;
  gradient: SVGLinearGradientElement;
  mound: SVGPathElement;
  cornice: SVGPathElement;
  drips: SVGPathElement;
  placement: InlinePosition | null;
}

interface Panel {
  element: StyledElement;
  clips: boolean;
  position: string;
}

function readPanel(element: StyledElement): Panel {
  const style = getComputedStyle(element);
  return { element, clips: clipsContent(style), position: style.position };
}

function nextGradientId(): string {
  gradientSequence += 1;
  return `xmas-cap-gradient-${gradientSequence}`;
}

function measureWidth(element: Element): number {
  return Math.max(0, element.clientWidth || Math.round(element.getBoundingClientRect().width));
}

function boxWidth(element: Element): number {
  return Math.max(0, Math.round(element.getBoundingClientRect().width));
}

function borderTopWidth(style: CSSStyleDeclaration): number {
  const amount = Number.parseFloat(style.borderTopWidth ?? "");
  return Number.isFinite(amount) ? Math.max(0, amount) : 0;
}

function radiusPixels(value: string | undefined, width: number): number {
  const token = value?.trim().split(/\s+/)[0];
  const amount = token ? Number.parseFloat(token) : Number.NaN;
  if (!Number.isFinite(amount)) {
    return 0;
  }
  const pixels = token?.endsWith(PERCENT) ? (width * Math.min(amount, 100)) / 100 : amount;
  return Math.max(0, pixels);
}

function createPart(part: string, fill: string): SVGPathElement {
  const path = document.createElementNS(SVG_NAMESPACE, "path");
  path.setAttribute(CAP_PART_ATTRIBUTE, part);
  path.setAttribute("fill", fill);
  return path;
}

function createGradient(id: string, top: string, bottom: string): SVGLinearGradientElement {
  const gradient = document.createElementNS(SVG_NAMESPACE, "linearGradient");
  gradient.setAttribute("id", id);
  gradient.setAttribute("gradientUnits", "userSpaceOnUse");
  gradient.setAttribute("x1", "0");
  gradient.setAttribute("x2", "0");
  gradient.setAttribute("y1", "0");
  const topStop = document.createElementNS(SVG_NAMESPACE, "stop");
  topStop.setAttribute("offset", "0");
  topStop.setAttribute("stop-color", top);
  const bottomStop = document.createElementNS(SVG_NAMESPACE, "stop");
  bottomStop.setAttribute("offset", "1");
  bottomStop.setAttribute("stop-color", bottom);
  gradient.append(topStop, bottomStop);
  return gradient;
}

export function createCapsDecoration(options: CapsOptions = {}): CapsDecoration {
  const selector = options.selector?.trim() || DEFAULT_CAPS_SELECTOR;
  const fixedDepth = options.depth;
  const color = options.color ?? DEFAULT_CAP_COLOR;
  const zIndex = options.zIndex ?? DEFAULT_CAP_Z_INDEX;

  const caps = new Map<Element, Cap>();
  const seeds = new WeakMap<Element, number>();
  let resizeObserver: ResizeObserver | null = null;
  let mutationObserver: MutationObserver | null = null;
  let frameId: number | null = null;
  let sequence = 0;
  let mounted = false;

  const releaseContainer = (cap: Cap) => {
    const container = cap.container;
    if (!container) {
      return;
    }
    cap.container = null;
    if ([...caps.values()].some((other) => other.container === container)) {
      return;
    }
    resizeObserver?.unobserve(container);
  };

  const watchContainer = (cap: Cap) => {
    const container = cap.sibling ? cap.layer.offsetParent : null;
    if (container === cap.container) {
      return;
    }
    releaseContainer(cap);
    cap.container = container;
    if (container) {
      resizeObserver?.observe(container);
    }
  };

  const measure = (cap: Cap): (() => void) => {
    const style = getComputedStyle(cap.element);
    const width = cap.sibling ? boxWidth(cap.element) : measureWidth(cap.element);
    const depth = Math.max(0, fixedDepth ?? defaultCapDepth(width, cap.seed));
    const radii: [number, number] = [
      radiusPixels(style.borderTopLeftRadius, width),
      radiusPixels(style.borderTopRightRadius, width),
    ];
    const layerHeight = depth + CORNICE_THICKNESS + DRIP_BAND;
    const dripTop = depth + CORNICE_THICKNESS;
    const lift = -(depth + borderTopWidth(style));
    const placeSibling = cap.sibling?.measure({ y: lift });
    watchContainer(cap);

    return () => {
      cap.layer.style.height = `${layerHeight}px`;
      cap.layer.style.zIndex = String(zIndex);
      cap.layer.style.transformOrigin = `50% ${depth}px`;
      if (placeSibling) {
        placeSibling();
      } else {
        cap.layer.style.top = `${lift}px`;
      }
      cap.svg.setAttribute("viewBox", `0 0 ${Math.max(width, 1)} ${Math.max(layerHeight, 1)}`);
      cap.gradient.setAttribute("y2", String(Math.max(layerHeight, 1)));
      const profile = capProfile(width, depth, cap.seed, radii);
      cap.mound.setAttribute("d", capPath(profile, depth));
      cap.cornice.setAttribute("d", capCornicePath(width, radii, depth, CORNICE_THICKNESS));
      cap.drips.setAttribute(
        "d",
        capDrips(profile, cap.seed)
          .map((drip) => capDripPath(drip, dripTop))
          .join(" "),
      );
    };
  };

  const decorate = ({ element, clips, position }: Panel) => {
    let seed = seeds.get(element);
    if (seed === undefined) {
      seed = capSeed(sequence, element.id);
      sequence += 1;
      seeds.set(element, seed);
    }

    const layer = document.createElement("div");
    layer.className = CAP_LAYER_CLASS;
    layer.style.setProperty(SNOW_PACE_PROPERTY, String(capPace(seed)));
    layer.setAttribute("aria-hidden", "true");

    const gradientId = nextGradientId();
    const stops = capGradient(color, seed);
    const gradient = createGradient(gradientId, stops.top, stops.bottom);
    const defs = document.createElementNS(SVG_NAMESPACE, "defs");
    defs.append(gradient);

    const fill = `url(#${gradientId})`;
    const mound = createPart("mound", fill);
    const cornice = createPart("cornice", fill);
    const drips = createPart("drips", fill);

    const svg = document.createElementNS(SVG_NAMESPACE, "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.append(defs, mound, cornice, drips);
    layer.append(svg);

    const sibling = clips ? createSiblingLayer(element, layer) : null;
    let placement: InlinePosition | null = null;
    if (!sibling) {
      placement = positionRelative(element, position);
      element.append(layer);
    }

    caps.set(element, {
      element,
      seed,
      layer,
      sibling,
      container: null,
      svg,
      gradient,
      mound,
      cornice,
      drips,
      placement,
    });
    resizeObserver?.observe(element);
  };

  const remove = (cap: Cap) => {
    caps.delete(cap.element);
    resizeObserver?.unobserve(cap.element);
    releaseContainer(cap);
    if (cap.sibling) {
      cap.sibling.remove();
    } else {
      cap.layer.remove();
    }
    cap.placement?.restore();
  };

  const sync = () => {
    const elements = Array.from(document.querySelectorAll<StyledElement>(selector));
    const added = elements.filter((element) => !caps.has(element)).map(readPanel);
    for (const panel of added) {
      decorate(panel);
    }
    for (const cap of [...caps.values()]) {
      if (!elements.includes(cap.element)) {
        remove(cap);
      }
    }
    const paints = [...caps.values()].map(measure);
    for (const paint of paints) {
      paint();
    }
  };

  const tick = () => {
    frameId = null;
    sync();
  };

  const schedule = () => {
    if (!mounted || frameId !== null) {
      return;
    }
    frameId = requestAnimationFrame(tick);
  };

  return {
    selector,

    mount() {
      if (mounted) {
        return;
      }
      mounted = true;
      if (typeof ResizeObserver === "function") {
        resizeObserver = new ResizeObserver(() => schedule());
      }
      sync();
      window.addEventListener("resize", schedule);
      window.addEventListener("load", schedule);
      mutationObserver = observePage(schedule);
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
      mutationObserver?.disconnect();
      mutationObserver = null;
      for (const cap of [...caps.values()]) {
        remove(cap);
      }
      caps.clear();
    },
  };
}
