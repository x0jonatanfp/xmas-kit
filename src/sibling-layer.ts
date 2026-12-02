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

  return {
    element,

    place(placement: SiblingPlacement = {}) {
      const rect = target.getBoundingClientRect();
      const dx = placement.x ?? 0;
      const dy = placement.y ?? 0;
      element.style.width = `${Math.round(placement.width ?? rect.width)}${PIXEL}`;
      element.hidden = rect.width <= 0;
      if (getComputedStyle(target).position === FIXED) {
        element.style.position = FIXED;
        placeAt(rect.left + dx, rect.top + dy);
        return;
      }
      element.style.position = ABSOLUTE;
      const origin = containerOrigin(element);
      placeAt(rect.left - origin.left + dx, rect.top - origin.top + dy);
    },

    remove() {
      element.remove();
    },
  };
}
