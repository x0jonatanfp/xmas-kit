import { capPath, capProfile, capSeed, defaultCapDepth } from "../src/caps-profile";

const heights = (points: ReturnType<typeof capProfile>) => points.map((point) => point.height);
const xs = (points: ReturnType<typeof capProfile>) => points.map((point) => point.x);

describe("capProfile", () => {
  it("draws the same shape for the same seed", () => {
    expect(capProfile(320, 12, 7)).toEqual(capProfile(320, 12, 7));
  });

  it("draws another shape for another seed", () => {
    expect(heights(capProfile(320, 12, 7))).not.toEqual(heights(capProfile(320, 12, 8)));
  });

  it("never goes below zero and touches zero at both ends", () => {
    const points = capProfile(280, 14, 3);

    expect(heights(points).every((height) => height >= 0)).toBe(true);
    expect(points[0]?.height).toBe(0);
    expect(points.at(-1)?.height).toBe(0);
  });

  it("reaches the requested depth at its peak", () => {
    const points = capProfile(280, 14, 3);

    expect(Math.max(...heights(points))).toBeCloseTo(14, 6);
  });

  it("stays flat without depth or width", () => {
    expect(heights(capProfile(200, 0, 1)).every((height) => height === 0)).toBe(true);
    expect(heights(capProfile(0, 12, 1)).every((height) => height === 0)).toBe(true);
  });

  it("holds up on a sliver of width", () => {
    const points = capProfile(1, 12, 5);

    expect(points.length).toBeGreaterThan(1);
    expect(
      points.every((point) => Number.isFinite(point.x) && Number.isFinite(point.height)),
    ).toBe(true);
    expect(heights(points).every((height) => height >= 0)).toBe(true);
  });

  it("survives corner radii wider than the element", () => {
    const points = capProfile(60, 12, 4, [90, 80]);

    expect(points.length).toBeGreaterThan(1);
    expect(points.every((point) => point.x >= 0 && point.x <= 60)).toBe(true);
    expect(heights(points).every((height) => height >= 0)).toBe(true);
  });

  it("shortens the ends by the top corner radii", () => {
    const points = capProfile(300, 12, 4, [22, 40]);

    expect(xs(points)[0]).toBeCloseTo(22, 6);
    expect(xs(points).at(-1)).toBeCloseTo(260, 6);
  });
});

describe("capPath", () => {
  it("closes a smooth path over the profile", () => {
    const d = capPath(capProfile(240, 12, 2), 12);

    expect(d.startsWith("M ")).toBe(true);
    expect(d).toContain("Q ");
    expect(d.endsWith("Z")).toBe(true);
    expect(d).not.toContain("NaN");
  });

  it("rests on the baseline at the left end", () => {
    expect(capPath(capProfile(200, 10, 6), 10).startsWith("M 0 10")).toBe(true);
  });

  it("draws the baseline as it is given", () => {
    const points = capProfile(200, 10, 6);

    expect(capPath(points, 30)).not.toBe(capPath(points, 10));
  });

  it("returns nothing without points", () => {
    expect(capPath([], 12)).toBe("");
  });

  it("holds up with a single point", () => {
    expect(capPath([{ x: 4, height: 3 }], 12)).toBe("M 4 9 Q 4 9 4 9 Z");
  });
});

describe("capSeed", () => {
  it("moves with the index and the width", () => {
    expect(capSeed(0, 300)).toBe(capSeed(0, 300));
    expect(capSeed(0, 300)).not.toBe(capSeed(1, 300));
    expect(capSeed(0, 300)).not.toBe(capSeed(0, 301));
  });
});

describe("defaultCapDepth", () => {
  it("grows with the width inside its bounds", () => {
    expect(defaultCapDepth(600)).toBe(21);
    expect(defaultCapDepth(100)).toBe(6);
    expect(defaultCapDepth(4000)).toBe(22);
  });
});
