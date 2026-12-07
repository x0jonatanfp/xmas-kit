import { capGradient, mixToward, tint } from "../src/cap-paint";

const ICE_BLUE = "#d6e4f5";

describe("capGradient", () => {
  it("holds the original top colour and keeps the ice tint within a narrow range", () => {
    const color = "#ffffff";
    const darkest = mixToward(color, ICE_BLUE, 0.39);
    const lightest = mixToward(color, ICE_BLUE, 0.31);
    const bottoms = new Set<string>();
    for (let seed = 0; seed < 100; seed += 1) {
      const gradient = capGradient(color, seed);
      expect(gradient.top).toBe(color);
      expect(parseInt(gradient.bottom.slice(1), 16)).toBeGreaterThanOrEqual(parseInt(darkest.slice(1), 16));
      expect(parseInt(gradient.bottom.slice(1), 16)).toBeLessThanOrEqual(parseInt(lightest.slice(1), 16));
      expect(gradient).toEqual(capGradient(color, seed));
      bottoms.add(gradient.bottom);
    }
    expect(bottoms.size).toBeGreaterThan(1);
  });

  it("falls back to the same ice blue for unmixable CSS colours", () => {
    for (const seed of [0, 25, 7919]) {
      expect(capGradient("white", seed)).toEqual({ top: "white", bottom: ICE_BLUE });
      expect(capGradient("var(--snow)", seed)).toEqual({ top: "var(--snow)", bottom: ICE_BLUE });
    }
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
