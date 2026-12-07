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
  place(placement?: SiblingPlacement): void;
  remove(): void;
}

const FIXED = "fixed";
const ABSOLUTE = "absolute";
const PIXEL = "px";

interface ScrollPlacement {
  target: Element;
  update(): void;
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
      for (const layer of pending) {
        layer.update();
      }
      pending.clear();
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

  let placement: SiblingPlacement = {};
  const scrollPlacement = {
    target,
    update() {
      const rect = target.getBoundingClientRect();
      const dx = placement.x ?? 0;
      const dy = placement.y ?? 0;
      element.style.width = `${Math.round(placement.width ?? rect.width)}${PIXEL}`;
      element.hidden = rect.width <= 0;
      const fixed = getComputedStyle(target).position === FIXED;
      element.style.position = fixed ? FIXED : ABSOLUTE;
      if (fixed && !element.offsetParent) {
        placeAt(rect.left + dx, rect.top + dy);
        return;
      }
      const origin = containerOrigin(element);
      placeAt(rect.left - origin.left + dx, rect.top - origin.top + dy);
    },
  };

  return {
    element,

    place(next: SiblingPlacement = {}) {
      placement = next;
      if (layers.size === 0) {
        window.addEventListener("scroll", onScroll, { capture: true, passive: true });
      }
      layers.add(scrollPlacement);
      clearPending(scrollPlacement);
      scrollPlacement.update();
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
