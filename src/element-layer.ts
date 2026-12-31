export type StyledElement = Element & { style: CSSStyleDeclaration };

export interface InlineStyle {
  restore(): void;
}

const STATIC = "static";
const RELATIVE = "relative";

export function clipsContent(style: CSSStyleDeclaration): boolean {
  return [style.overflow, style.overflowX, style.overflowY].some((value) =>
    (value ?? "").split(/\s+/).some((token) => token !== "" && token !== "visible"),
  );
}

export function positionRelative(
  element: StyledElement,
  computed = getComputedStyle(element).position,
): InlineStyle {
  if (computed !== "" && computed !== STATIC) {
    return { restore() {} };
  }
  return override(element, "position", RELATIVE);
}

export function isolate(element: StyledElement): InlineStyle {
  return override(element, "isolation", "isolate");
}

function override(element: StyledElement, property: "position" | "isolation", value: string): InlineStyle {
  const inline = element.style[property];
  element.style[property] = value;
  return {
    restore() {
      element.style[property] = inline;
      if (element.getAttribute("style") === "") {
        element.removeAttribute("style");
      }
    },
  };
}
