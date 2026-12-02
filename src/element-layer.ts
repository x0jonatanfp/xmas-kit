export type StyledElement = Element & { style: CSSStyleDeclaration };

export interface InlinePosition {
  restore(): void;
}

const STATIC = "static";
const RELATIVE = "relative";

export function clipsContent(style: CSSStyleDeclaration): boolean {
  return [style.overflow, style.overflowX, style.overflowY].some((value) =>
    (value ?? "").split(/\s+/).some((token) => token !== "" && token !== "visible"),
  );
}

export function positionRelative(element: StyledElement): InlinePosition {
  const computed = getComputedStyle(element).position;
  const inline = computed === "" || computed === STATIC ? element.style.position : null;
  if (inline === null) {
    return { restore() {} };
  }
  element.style.position = RELATIVE;
  return {
    restore() {
      element.style.position = inline;
      if (element.getAttribute("style") === "") {
        element.removeAttribute("style");
      }
    },
  };
}
