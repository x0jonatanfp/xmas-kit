import { capGradient } from "../cap-paint";
import {
  capCornicePath,
  capDripPath,
  capDrips,
  capPath,
  capProfile,
  capSeed,
  defaultCapDepth,
} from "../caps-profile";

export interface CapsOptions {
  selector?: string;
  depth?: number;
  color?: string;
  zIndex?: number;
}

export interface CapsDecoration {
  mount(): void;
  unmount(): void;
}

type StyledElement = Element & { style: CSSStyleDeclaration };

export const DEFAULT_CAPS_SELECTOR = "[data-xmas-cap]";
export const DEFAULT_CAP_COLOR = "#ffffff";
export const DEFAULT_CAP_Z_INDEX = 1;
export const CAP_LAYER_CLASS = "xmas-cap-layer";
export const CAP_PART_ATTRIBUTE = "data-xmas-cap-part";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const CORNICE_THICKNESS = 2.5;
const DRIP_BAND = 6;
const PERCENT = "%";

let gradientSequence = 0;

interface Cap {
  element: StyledElement;
  index: number;
  layer: HTMLDivElement;
  svg: SVGSVGElement;
  gradient: SVGLinearGradientElement;
  mound: SVGPathElement;
  cornice: SVGPathElement;
  drips: SVGPathElement;
  position: string | null;
}

function nextGradientId(): string {
  gradientSequence += 1;
  return `xmas-cap-gradient-${gradientSequence}`;
}

function measureWidth(element: Element): number {
  return Math.max(0, element.clientWidth || Math.round(element.getBoundingClientRect().width));
}

function clipsContent(style: CSSStyleDeclaration): boolean {
  return [style.overflow, style.overflowX, style.overflowY].some((value) =>
    (value ?? "").split(/\s+/).some((token) => token !== "" && token !== "visible"),
  );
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
  let resizeObserver: ResizeObserver | null = null;
  let mutationObserver: MutationObserver | null = null;
  let frameId: number | null = null;
  let sequence = 0;
  let mounted = false;

  const draw = (cap: Cap) => {
    const width = measureWidth(cap.element);
    const style = getComputedStyle(cap.element);
    const depth = Math.max(0, fixedDepth ?? defaultCapDepth(width));
    const clipping = clipsContent(style);
    const radii: [number, number] = [
      radiusPixels(style.borderTopLeftRadius, width),
      radiusPixels(style.borderTopRightRadius, width),
    ];
    const corniceTop = clipping ? 0 : depth;
    const corniceThickness = clipping ? depth / 2 : CORNICE_THICKNESS;
    const layerHeight = corniceTop + corniceThickness + DRIP_BAND;
    const dripTop = corniceTop + corniceThickness;
    const seed = capSeed(cap.index, width);

    cap.layer.style.top = clipping ? "0px" : `${-(depth + borderTopWidth(style))}px`;
    cap.layer.style.height = `${layerHeight}px`;
    cap.layer.style.zIndex = String(zIndex);
    cap.layer.style.transformOrigin = `50% ${corniceTop}px`;
    cap.svg.setAttribute("viewBox", `0 0 ${Math.max(width, 1)} ${Math.max(layerHeight, 1)}`);
    cap.gradient.setAttribute("y2", String(Math.max(layerHeight, 1)));

    cap.mound.setAttribute("d", clipping ? "" : capPath(capProfile(width, depth, seed, radii), depth));
    cap.cornice.setAttribute("d", capCornicePath(width, radii, corniceTop, corniceThickness));
    cap.drips.setAttribute(
      "d",
      capDrips(width, seed, radii)
        .map((drip) => capDripPath(drip, dripTop))
        .join(" "),
    );
  };

  const decorate = (element: StyledElement) => {
    const layer = document.createElement("div");
    layer.className = CAP_LAYER_CLASS;
    layer.setAttribute("aria-hidden", "true");

    const gradientId = nextGradientId();
    const stops = capGradient(color);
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

    const computed = getComputedStyle(element).position;
    const position = computed === "" || computed === "static" ? element.style.position : null;
    if (position !== null) {
      element.style.position = "relative";
    }
    element.append(layer);

    const cap: Cap = {
      element,
      index: sequence,
      layer,
      svg,
      gradient,
      mound,
      cornice,
      drips,
      position,
    };
    sequence += 1;
    caps.set(element, cap);
    resizeObserver?.observe(element);
    draw(cap);
  };

  const remove = (cap: Cap) => {
    caps.delete(cap.element);
    resizeObserver?.unobserve(cap.element);
    cap.layer.remove();
    if (cap.position === null) {
      return;
    }
    cap.element.style.position = cap.position;
    if (cap.element.getAttribute("style") === "") {
      cap.element.removeAttribute("style");
    }
  };

  const sync = () => {
    const elements = Array.from(document.querySelectorAll<StyledElement>(selector));
    for (const element of elements) {
      if (!caps.has(element)) {
        decorate(element);
      }
    }
    for (const cap of [...caps.values()]) {
      if (!elements.includes(cap.element)) {
        remove(cap);
        continue;
      }
      draw(cap);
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
    mount() {
      if (mounted) {
        return;
      }
      mounted = true;
      if (typeof ResizeObserver === "function") {
        resizeObserver = new ResizeObserver(() => schedule());
      }
      sync();
      if (typeof MutationObserver !== "undefined") {
        mutationObserver = new MutationObserver(() => schedule());
        mutationObserver.observe(document.body ?? document.documentElement, {
          childList: true,
          subtree: true,
        });
      }
    },

    unmount() {
      if (!mounted) {
        return;
      }
      mounted = false;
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
      sequence = 0;
    },
  };
}
