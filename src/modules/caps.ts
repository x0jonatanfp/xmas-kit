import { capPath, capProfile, capSeed, defaultCapDepth } from "../caps-profile";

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

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const OVERHANG_RATIO = 1 / 3;
const PERCENT = "%";

interface Cap {
  element: StyledElement;
  index: number;
  layer: HTMLDivElement;
  svg: SVGSVGElement;
  path: SVGPathElement;
  position: string | null;
}

function measureWidth(element: Element): number {
  return Math.max(0, element.clientWidth || Math.round(element.getBoundingClientRect().width));
}

function clipsContent(style: CSSStyleDeclaration): boolean {
  return [style.overflow, style.overflowX, style.overflowY].some((value) =>
    (value ?? "").split(/\s+/).some((token) => token !== "" && token !== "visible"),
  );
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
    const overhang = clipsContent(style) ? 0 : depth * OVERHANG_RATIO;

    cap.layer.style.top = `${-overhang}px`;
    cap.layer.style.height = `${depth}px`;
    cap.layer.style.zIndex = String(zIndex);
    cap.svg.setAttribute("viewBox", `0 0 ${Math.max(width, 1)} ${Math.max(depth, 1)}`);

    const points = capProfile(width, depth, capSeed(cap.index, width), [
      radiusPixels(style.borderTopLeftRadius, width),
      radiusPixels(style.borderTopRightRadius, width),
    ]);
    cap.path.setAttribute("d", capPath(points, depth));
  };

  const decorate = (element: StyledElement) => {
    const layer = document.createElement("div");
    layer.className = CAP_LAYER_CLASS;
    layer.setAttribute("aria-hidden", "true");

    const svg = document.createElementNS(SVG_NAMESPACE, "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.setAttribute("preserveAspectRatio", "none");
    const path = document.createElementNS(SVG_NAMESPACE, "path");
    path.setAttribute("fill", color);
    svg.append(path);
    layer.append(svg);

    const computed = getComputedStyle(element).position;
    const position = computed === "" || computed === "static" ? element.style.position : null;
    if (position !== null) {
      element.style.position = "relative";
    }
    element.append(layer);

    const cap: Cap = { element, index: sequence, layer, svg, path, position };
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
