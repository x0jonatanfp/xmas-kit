import { DEFAULT_TOGGLE_LABEL, createToggleDecoration } from "../src/modules/toggle";
import { SNOWFLAKE_PATH } from "../src/svg/snowflake";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("toggle decoration", () => {
  it("mounts a real button with a name and a pressed state", () => {
    const toggle = createToggleDecoration({ zIndex: 12 }, vi.fn());

    toggle.mount();

    const button = document.querySelector("button");
    expect(button).not.toBeNull();
    expect(button?.type).toBe("button");
    expect(button?.getAttribute("aria-label")).toBe(DEFAULT_TOGGLE_LABEL);
    expect(button?.getAttribute("aria-pressed")).toBe("true");
    expect(button?.className).toBe("xmas-toggle xmas-toggle--left");
    expect(button?.style.zIndex).toBe("12");
    expect(button?.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("draws the snowflake as one pixel-aligned stroke", () => {
    const toggle = createToggleDecoration({}, vi.fn());

    toggle.mount();

    const svg = document.querySelector("button svg");
    expect(svg?.getAttribute("viewBox")).toBe("0 0 24 24");
    expect(svg?.getAttribute("width")).toBe("24");
    expect(svg?.getAttribute("height")).toBe("24");
    expect(svg?.querySelectorAll("path")).toHaveLength(1);
    expect(svg?.querySelector("path")?.getAttribute("d")).toBe(SNOWFLAKE_PATH);
    expect(svg?.querySelectorAll("circle")).toHaveLength(0);
  });

  it("sits in the right corner when asked", () => {
    const toggle = createToggleDecoration({ position: "bottom-right" }, vi.fn());

    toggle.mount();

    expect(document.querySelector("button")?.className).toBe("xmas-toggle xmas-toggle--right");
  });

  it("takes a custom label", () => {
    const toggle = createToggleDecoration({ label: "Decoración" }, vi.fn());

    toggle.mount();

    expect(document.querySelector("button")?.getAttribute("aria-label")).toBe("Decoración");
  });

  it("falls back to the default label when it is blank", () => {
    const toggle = createToggleDecoration({ label: "  " }, vi.fn());

    toggle.mount();

    expect(document.querySelector("button")?.getAttribute("aria-label")).toBe(DEFAULT_TOGGLE_LABEL);
  });

  it("asks the kit to toggle on click", () => {
    const onToggle = vi.fn();
    const toggle = createToggleDecoration({}, onToggle);

    toggle.mount();
    document.querySelector("button")?.click();

    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it("reflects the state it is given", () => {
    const toggle = createToggleDecoration({}, vi.fn());

    toggle.mount();
    toggle.setPressed(false);
    expect(document.querySelector("button")?.getAttribute("aria-pressed")).toBe("false");

    toggle.setPressed(true);
    expect(document.querySelector("button")?.getAttribute("aria-pressed")).toBe("true");
  });

  it("removes the button and its listener on unmount", () => {
    const onToggle = vi.fn();
    const toggle = createToggleDecoration({}, onToggle);

    toggle.mount();
    const button = document.querySelector("button");
    toggle.unmount();

    expect(document.querySelector("button")).toBeNull();
    button?.click();
    expect(onToggle).not.toHaveBeenCalled();
  });

  it("does not add a second button when mounted twice", () => {
    const toggle = createToggleDecoration({}, vi.fn());

    toggle.mount();
    toggle.mount();

    expect(document.querySelectorAll("button")).toHaveLength(1);
  });
});
