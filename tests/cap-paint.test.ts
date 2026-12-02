import { capGradient, mixToward, tint } from "../src/cap-paint";

const ICE_BLUE = "#d6e4f5";

describe("capGradient", () => {
  it("keeps the configured colour on top and cools it down at the bottom", () => {
    expect(capGradient("#ffffff")).toEqual({ top: "#ffffff", bottom: "#e4edf9" });
    expect(capGradient("#e2e8f0")).toEqual({ top: "#e2e8f0", bottom: "#dae5f3" });
  });

  it("falls back to ice blue when the colour cannot be mixed", () => {
    expect(capGradient("white")).toEqual({ top: "white", bottom: ICE_BLUE });
  });
});

describe("mixToward", () => {
  it("expands short hex values", () => {
    expect(mixToward("#fff", "#000", 0)).toBe("#ffffff");
    expect(mixToward("#fff", "#000", 1)).toBe("#000000");
  });

  it("mixes both ends of the range", () => {
    expect(mixToward("#ff0000", "#0000ff", 0.5)).toBe("#800080");
    expect(mixToward("#ff0000", "#0000ff", 0)).toBe("#ff0000");
    expect(mixToward("#ff0000", "#0000ff", 1)).toBe("#0000ff");
  });

  it("clamps a ratio out of range", () => {
    expect(mixToward("#ff0000", "#0000ff", -2)).toBe("#ff0000");
    expect(mixToward("#ff0000", "#0000ff", 3)).toBe("#0000ff");
  });

  it("returns the target colour when a value cannot be read", () => {
    expect(mixToward("rgb(1, 2, 3)", "#0000ff", 0.5)).toBe("#0000ff");
    expect(mixToward("#ff0000", "transparent", 0.5)).toBe("transparent");
  });
});

describe("tint", () => {
  it("mixes a hex colour toward another", () => {
    expect(tint("#000000", "#ffffff", 0.5)).toBe("#808080");
    expect(tint("#f00", "#ffffff", 1)).toBe("#ffffff");
  });

  it("keeps a colour it cannot read as it is", () => {
    expect(tint("red", "#ffffff", 0.5)).toBe("red");
    expect(tint("rgb(1 2 3)", "#000000", 0.3)).toBe("rgb(1 2 3)");
  });
});
