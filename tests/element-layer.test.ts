import { clipsContent, positionRelative } from "../src/element-layer";

const styleOf = (rules: string): CSSStyleDeclaration => {
  const probe = document.createElement("div");
  probe.setAttribute("style", rules);
  document.body.append(probe);
  return probe.style;
};

describe("element layer", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    document.head.innerHTML = "";
  });

  it("reads an axis overflow and the shorthand as clipping", () => {
    expect(clipsContent(styleOf("overflow: hidden"))).toBe(true);
    expect(clipsContent(styleOf("overflow-x: scroll"))).toBe(true);
    expect(clipsContent(styleOf("overflow: visible"))).toBe(false);
    expect(clipsContent(styleOf("overflow: hidden auto"))).toBe(true);
    expect(clipsContent(styleOf(""))).toBe(false);
  });

  it("makes a static element the containing block of its own layers", () => {
    const element = document.createElement("div");
    document.body.append(element);

    const position = positionRelative(element);

    expect(element.style.position).toBe("relative");
    position.restore();
    expect(element.style.position).toBe("");
    expect(element.getAttribute("style")).toBeNull();
  });

  it("restores the exact inline position the page had", () => {
    const element = document.createElement("div");
    element.setAttribute("style", "position: static");
    document.body.append(element);

    const position = positionRelative(element);

    expect(element.style.position).toBe("relative");
    position.restore();
    expect(element.style.position).toBe("static");
  });

  it("leaves an element that is already positioned alone", () => {
    const element = document.createElement("div");
    element.setAttribute("style", "position: absolute");
    document.body.append(element);

    const position = positionRelative(element);

    expect(element.style.position).toBe("absolute");
    position.restore();
    expect(element.getAttribute("style")).toBe("position: absolute");
  });

  it("leaves an element that a stylesheet already positions alone", () => {
    const style = document.createElement("style");
    style.textContent = ".pinned{position:relative}";
    document.head.append(style);
    const element = document.createElement("div");
    element.className = "pinned";
    document.body.append(element);

    const position = positionRelative(element);
    position.restore();

    expect(element.getAttribute("style")).toBeNull();
  });
});
