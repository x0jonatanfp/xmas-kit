export interface SiblingPlacement {
  x?: number;
  y?: number;
  width?: number;
}

export interface SiblingLayerOptions {
  after?: boolean;
}

export interface SiblingLayer {
  element: HTMLElement;
  measure(placement?: SiblingPlacement): () => void;
  place(placement?: SiblingPlacement): void;
  remove(): void;
}

const FIXED = "fixed";
const ABSOLUTE = "absolute";
const PIXEL = "px";

interface ScrollPlacement {
  target: Element;
  measure(): () => void;
}

const layers = new Set<ScrollPlacement>();
const pending = new Set<ScrollPlacement>();
let scrollFrame: number | null = null;

function onScroll(event: Event): void {
  const scroller = event.target;
  for (const layer of layers) {
    if (scroller === window || scroller === document ||
        (scroller instanceof Element && scroller.contains(layer.target))) {
      pending.add(layer);
    }
  }
  if (pending.size > 0 && scrollFrame === null) {
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = null;
      const paints = [...pending].map((layer) => layer.measure());
      pending.clear();
      for (const paint of paints) {
        paint();
      }
    });
  }
}

function clearPending(layer: ScrollPlacement): void {
  pending.delete(layer);
  if (pending.size === 0 && scrollFrame !== null) {
    cancelAnimationFrame(scrollFrame);
    scrollFrame = null;
  }
}

function containerOrigin(element: HTMLElement): { left: number; top: number } {
  const parent = element.offsetParent;
  if (!parent) {
    return { left: -window.scrollX, top: -window.scrollY };
  }
  const frame = parent.getBoundingClientRect();
  return {
    left: frame.left + parent.clientLeft - parent.scrollLeft,
    top: frame.top + parent.clientTop - parent.scrollTop,
  };
}

export function createSiblingLayer(
  target: Element,
  element: HTMLElement,
  options: SiblingLayerOptions = {},
): SiblingLayer {
  if (options.after) {
    target.after(element);
  } else {
    target.before(element);
  }

  const placeAt = (left: number, top: number) => {
    element.style.left = `${Math.round(left)}${PIXEL}`;
    element.style.top = `${Math.round(top)}${PIXEL}`;
  };

  element.style.position = ABSOLUTE;

  let placement: SiblingPlacement = {};
  const scrollPlacement = {
    target,
    measure() {
      const rect = target.getBoundingClientRect();
      const { x = 0, y = 0, width = rect.width } = placement;
      element.hidden = rect.width <= 0;
      const fixed = getComputedStyle(target).position === FIXED;
      element.style.position = fixed ? FIXED : ABSOLUTE;
      const origin =
        fixed && !element.offsetParent ? { left: 0, top: 0 } : containerOrigin(element);
      return () => {
        element.style.width = `${Math.round(width)}${PIXEL}`;
        placeAt(rect.left - origin.left + x, rect.top - origin.top + y);
      };
    },
  };

  const measure = (next: SiblingPlacement = {}) => {
    placement = next;
    if (layers.size === 0) {
      window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    }
    layers.add(scrollPlacement);
    clearPending(scrollPlacement);
    return scrollPlacement.measure();
  };

  return {
    element,
    measure,

    place(next) {
      measure(next)();
    },

    remove() {
      layers.delete(scrollPlacement);
      clearPending(scrollPlacement);
      if (layers.size === 0) {
        window.removeEventListener("scroll", onScroll, true);
      }
      element.remove();
    },
  };
}
