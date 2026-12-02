import {
  positionRelative,
  type InlinePosition,
  type StyledElement,
} from "../element-layer";
import { LAYER_ORDER } from "../layers";
import { createSiblingLayer, type SiblingLayer } from "../sibling-layer";
import {
  HAT_ASPECT,
  HAT_BODY_COLOR,
  HAT_BODY_PATH,
  HAT_BRIM_PATH,
  HAT_FOLD_COLOR,
  HAT_FOLD_PATH,
  HAT_POMPOM,
  HAT_TRIM_COLOR,
  HAT_VIEWBOX,
} from "../svg/hat";

export interface HatOptions {
  target?: string;
  width?: number;
  offsetX?: number;
  offsetY?: number;
  rotate?: number;
  zIndex?: number;
}

export interface HatDecoration {
  mount(): void;
  unmount(): void;
}

export const DEFAULT_HAT_SELECTOR = "[data-xmas-hat]";
export const DEFAULT_HAT_WIDTH = 0.5;
export const DEFAULT_HAT_ROTATE = -12;
export const DEFAULT_HAT_Z_INDEX = LAYER_ORDER.hat;
export const HAT_LAYER_CLASS = "xmas-hat-layer";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const REPLACED_SELECTOR = "img, svg, video, canvas, picture, input";
const MIN_HAT_WIDTH = 14;
const MAX_HAT_WIDTH = 120;
const HAT_SINK = 0.82;
const TILT_ORIGIN = "50% 100%";

interface Hat {
  element: StyledElement;
  layer: HTMLDivElement;
  sibling: SiblingLayer | null;
  placement: InlinePosition | null;
  container: Element | null;
}

function buildHat(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NAMESPACE, "svg");
  svg.setAttribute("viewBox", HAT_VIEWBOX);
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  const body = document.createElementNS(SVG_NAMESPACE, "path");
  body.setAttribute("d", HAT_BODY_PATH);
  body.setAttribute("fill", HAT_BODY_COLOR);
  const fold = document.createElementNS(SVG_NAMESPACE, "path");
  fold.setAttribute("d", HAT_FOLD_PATH);
  fold.setAttribute("fill", HAT_FOLD_COLOR);
  const brim = document.createElementNS(SVG_NAMESPACE, "path");
  brim.setAttribute("d", HAT_BRIM_PATH);
  brim.setAttribute("fill", HAT_TRIM_COLOR);
  const pompom = document.createElementNS(SVG_NAMESPACE, "circle");
  pompom.setAttribute("cx", String(HAT_POMPOM.cx));
  pompom.setAttribute("cy", String(HAT_POMPOM.cy));
  pompom.setAttribute("r", String(HAT_POMPOM.r));
  pompom.setAttribute("fill", HAT_TRIM_COLOR);
  svg.append(body, fold, brim, pompom);
  return svg;
}

export function createHatDecoration(options: HatOptions = {}): HatDecoration {
  const selector = options.target?.trim() || DEFAULT_HAT_SELECTOR;
  const widthRatio = options.width ?? DEFAULT_HAT_WIDTH;
  const offsetX = options.offsetX ?? 0;
  const offsetY = options.offsetY ?? 0;
  const rotate = options.rotate ?? DEFAULT_HAT_ROTATE;
  const zIndex = options.zIndex ?? DEFAULT_HAT_Z_INDEX;

  const hats = new Map<Element, Hat>();
  let resizeObserver: ResizeObserver | null = null;
  let mutationObserver: MutationObserver | null = null;
  let frameId: number | null = null;
  let mounted = false;

  const releaseContainer = (hat: Hat) => {
    const container = hat.container;
    if (!container) {
      return;
    }
    hat.container = null;
    if ([...hats.values()].some((other) => other.container === container)) {
      return;
    }
    resizeObserver?.unobserve(container);
  };

  const watchContainer = (hat: Hat) => {
    const container = hat.sibling ? hat.layer.offsetParent : null;
    if (container === hat.container) {
      return;
    }
    releaseContainer(hat);
    hat.container = container;
    if (container) {
      resizeObserver?.observe(container);
    }
  };

  const hatWidth = (element: StyledElement) => {
    const elementWidth = element.clientWidth || element.getBoundingClientRect().width;
    return Math.min(MAX_HAT_WIDTH, Math.max(MIN_HAT_WIDTH, Math.round(elementWidth * widthRatio)));
  };

  const draw = (hat: Hat) => {
    const width = hatWidth(hat.element);
    const height = Math.round(width * HAT_ASPECT);
    const lift = Math.round(-(height * HAT_SINK) + offsetY);
    hat.layer.style.width = `${width}px`;
    hat.layer.style.height = `${height}px`;
    hat.layer.style.transformOrigin = TILT_ORIGIN;
    hat.layer.style.transform = `rotate(${rotate}deg)`;
    if (hat.sibling) {
      hat.sibling.place({ x: offsetX, y: lift, width });
    } else {
      hat.layer.style.left = `${offsetX}px`;
      hat.layer.style.top = `${lift}px`;
    }
    watchContainer(hat);
  };

  const decorate = (element: StyledElement) => {
    const layer = document.createElement("div");
    layer.className = HAT_LAYER_CLASS;
    layer.setAttribute("aria-hidden", "true");
    layer.style.zIndex = String(zIndex);
    layer.append(buildHat());

    const replaced = element.matches(REPLACED_SELECTOR);
    const sibling = replaced ? createSiblingLayer(element, layer, { after: true }) : null;
    let placement: InlinePosition | null = null;
    if (!sibling) {
      placement = positionRelative(element);
      layer.style.position = "absolute";
      element.append(layer);
    }

    const hat: Hat = { element, layer, sibling, placement, container: null };
    hats.set(element, hat);
    resizeObserver?.observe(element);
    draw(hat);
  };

  const remove = (hat: Hat) => {
    hats.delete(hat.element);
    resizeObserver?.unobserve(hat.element);
    releaseContainer(hat);
    if (hat.sibling) {
      hat.sibling.remove();
    } else {
      hat.layer.remove();
    }
    hat.placement?.restore();
  };

  const sync = () => {
    const elements = Array.from(document.querySelectorAll<StyledElement>(selector));
    for (const element of elements) {
      if (!hats.has(element)) {
        decorate(element);
      }
    }
    for (const hat of [...hats.values()]) {
      if (!elements.includes(hat.element)) {
        remove(hat);
        continue;
      }
      draw(hat);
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
      for (const hat of [...hats.values()]) {
        remove(hat);
      }
      hats.clear();
    },
  };
}
