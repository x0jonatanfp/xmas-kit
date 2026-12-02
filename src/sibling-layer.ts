export interface SiblingOffset {
  x?: number;
  y?: number;
}

export interface SiblingLayer {
  element: HTMLElement;
  place(offset?: SiblingOffset): void;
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

export function createSiblingLayer(target: Element, element: HTMLElement): SiblingLayer {
  target.before(element);

  const placeAt = (left: number, top: number) => {
    element.style.left = `${Math.round(left)}${PIXEL}`;
    element.style.top = `${Math.round(top)}${PIXEL}`;
  };

  return {
    element,

    place(offset: SiblingOffset = {}) {
      const rect = target.getBoundingClientRect();
      const dx = offset.x ?? 0;
      const dy = offset.y ?? 0;
      element.style.width = `${Math.round(rect.width)}${PIXEL}`;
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
