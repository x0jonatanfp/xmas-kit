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
import { createSiblingLayer, type SiblingLayer } from "../sibling-layer";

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
  sibling: SiblingLayer | null;
  container: Element | null;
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

function boxWidth(element: Element): number {
  return Math.max(0, Math.round(element.getBoundingClientRect().width));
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

  const draw = (cap: Cap) => {
    const style = getComputedStyle(cap.element);
    const width = cap.sibling ? boxWidth(cap.element) : measureWidth(cap.element);
    const depth = Math.max(0, fixedDepth ?? defaultCapDepth(width));
    const radii: [number, number] = [
      radiusPixels(style.borderTopLeftRadius, width),
      radiusPixels(style.borderTopRightRadius, width),
    ];
    const layerHeight = depth + CORNICE_THICKNESS + DRIP_BAND;
    const dripTop = depth + CORNICE_THICKNESS;
    const seed = capSeed(cap.index, width);
    const lift = -(depth + borderTopWidth(style));

    cap.layer.style.height = `${layerHeight}px`;
    cap.layer.style.zIndex = String(zIndex);
    cap.layer.style.transformOrigin = `50% ${depth}px`;
    if (cap.sibling) {
      cap.sibling.place({ y: lift });
    } else {
      cap.layer.style.top = `${lift}px`;
    }
    cap.svg.setAttribute("viewBox", `0 0 ${Math.max(width, 1)} ${Math.max(layerHeight, 1)}`);
    cap.gradient.setAttribute("y2", String(Math.max(layerHeight, 1)));
    cap.mound.setAttribute("d", capPath(capProfile(width, depth, seed, radii), depth));
    cap.cornice.setAttribute("d", capCornicePath(width, radii, depth, CORNICE_THICKNESS));
    cap.drips.setAttribute(
      "d",
      capDrips(width, seed, radii)
        .map((drip) => capDripPath(drip, dripTop))
        .join(" "),
    );
    watchContainer(cap);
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

    const computed = getComputedStyle(element);
    const sibling = clipsContent(computed) ? createSiblingLayer(element, layer) : null;
    let position: string | null = null;
    if (!sibling) {
      position =
        computed.position === "" || computed.position === "static" ? element.style.position : null;
      if (position !== null) {
        element.style.position = "relative";
      }
      element.append(layer);
    }

    const cap: Cap = {
      element,
      index: sequence,
      layer,
      sibling,
      container: null,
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
    releaseContainer(cap);
    if (cap.sibling) {
      cap.sibling.remove();
    } else {
      cap.layer.remove();
    }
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
      window.addEventListener("resize", schedule);
      window.addEventListener("load", schedule);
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
      sequence = 0;
    },
  };
}
