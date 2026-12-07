import {
  MAX_CAP_DEPTH,
  MIN_CAP_DEPTH,
  capCornicePath,
  capDripPath,
  capDrips,
  capPath,
  capProfile,
  capSeed,
  defaultCapDepth,
} from "../src/caps-profile";

const heights = (points: ReturnType<typeof capProfile>) => points.map((point) => point.height);
const xs = (points: ReturnType<typeof capProfile>) => points.map((point) => point.x);

describe("capProfile", () => {
  it("draws the same shape for the same seed", () => {
    expect(capProfile(320, 12, 7)).toEqual(capProfile(320, 12, 7));
  });

  it("draws an offset crest, a broad mound and two lobes at the same width", () => {
    const width = 320;
    const depth = 12;
    const offset = capProfile(width, depth, 0);
    const broad = capProfile(width, depth, 1);
    const double = heights(capProfile(width, depth, 2));
    const crest = offset.find((point) => point.height === depth)!.x / width;

    expect(crest).toBeGreaterThanOrEqual(0.25);
    expect(crest).toBeLessThanOrEqual(0.4);
    expect(broad.filter((point) => point.height >= depth * 0.9).length).toBeGreaterThan(
      offset.filter((point) => point.height >= depth * 0.9).length,
    );
    const peaks = double.flatMap((height, index) =>
      height > double[index - 1]! && height > double[index + 1]! ? [index] : [],
    );
    expect(peaks).toHaveLength(2);
    const valley = Math.min(...double.slice(peaks[0]!, peaks[1]! + 1)) / depth;
    expect(valley).toBeGreaterThanOrEqual(0.55);
    expect(valley).toBeLessThanOrEqual(0.75);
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

  it("tapers smoothly to the baseline without exceeding the depth", () => {
    for (const seed of [0, 1, 2]) {
      const profile = heights(capProfile(900, 20, seed));
      expect(Math.max(...profile)).toBe(20);
      expect(profile[1]).toBeLessThan(1);
      expect(profile.at(-2)).toBeLessThan(1);
      expect(profile.slice(1).every((height, index) => Math.abs(height - profile[index]!) < 2)).toBe(true);
    }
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

describe("capCornicePath", () => {
  it("runs a rounded strip between the corners", () => {
    const d = capCornicePath(300, [0, 0], 12, 2.5);

    expect(d.startsWith("M 1.25 12")).toBe(true);
    expect(d).toContain("A 1.25 1.25");
    expect(d).toContain("14.5");
    expect(d.endsWith("Z")).toBe(true);
  });

  it("starts and ends at the corner radii", () => {
    const d = capCornicePath(300, [30, 40], 0, 3);

    expect(d.startsWith("M 31.5 0")).toBe(true);
    expect(d).toContain("258.5");
  });

  it("halves the cap radius on a narrow element", () => {
    const d = capCornicePath(3, [0, 0], 0, 6);

    expect(d).not.toContain("NaN");
    expect(d.startsWith("M 1.5 0")).toBe(true);
  });

  it("draws nothing without width or thickness", () => {
    expect(capCornicePath(0, [0, 0], 0, 3)).toBe("");
    expect(capCornicePath(200, [0, 0], 0, 0)).toBe("");
  });
});

describe("capDrips", () => {
  it("hangs the same drops for the same seed", () => {
    expect(capDrips(320, 9)).toEqual(capDrips(320, 9));
    expect(capDrips(320, 9)).not.toEqual(capDrips(320, 10));
  });

  it("hangs between one and three small drops", () => {
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const drips = capDrips(420, seed);
      expect(drips.length).toBeGreaterThanOrEqual(1);
      expect(drips.length).toBeLessThanOrEqual(3);
      for (const drip of drips) {
        expect(drip.radius).toBeGreaterThan(0);
        expect(drip.length).toBeGreaterThanOrEqual(drip.radius * 2);
      }
    }
  });

  it("stays away from the corners", () => {
    const left = 30;
    const right = 300 - 40;
    const margin = (right - left) * 0.18;

    for (const drip of capDrips(300, 12, [30, 40])) {
      expect(drip.x).toBeGreaterThanOrEqual(left + margin - 1e-9);
      expect(drip.x).toBeLessThanOrEqual(right - margin + 1e-9);
    }
  });

  it("draws nothing on an element without width", () => {
    expect(capDrips(0, 3)).toEqual([]);
  });
});

describe("capDripPath", () => {
  it("draws a rounded drop hanging from the given line", () => {
    const d = capDripPath({ x: 40, radius: 1.5, length: 5 }, 12);

    expect(d.startsWith("M 38.5 12")).toBe(true);
    expect(d).toContain("A 1.5 1.5");
    expect(d.endsWith("Z")).toBe(true);
    expect(d).not.toContain("NaN");
  });
});

describe("capSeed", () => {
  it("uses the id when present and the ordinal otherwise", () => {
    expect(capSeed(0, "panel")).toBe(capSeed(2, "panel"));
    expect(capSeed(0, "panel")).not.toBe(capSeed(0, "other"));
    expect(capSeed(0, "")).not.toBe(capSeed(1, ""));
  });
});

describe("defaultCapDepth", () => {
  it("grows with the width inside its bounds", () => {
    expect(defaultCapDepth(100, 0)).toBe(MIN_CAP_DEPTH);
    expect(defaultCapDepth(600, 0)).toBeGreaterThan(defaultCapDepth(320, 0));
    expect(defaultCapDepth(4000, 0)).toBe(MAX_CAP_DEPTH);
  });

  it("varies by seed at equal widths within the proportional range", () => {
    const depths = [0, 1, 2, 3].map((seed) => defaultCapDepth(400, seed));

    expect(new Set(depths).size).toBeGreaterThan(1);
    expect(Math.min(...depths)).toBeGreaterThanOrEqual(Math.round(400 * 0.035 * 0.8));
    expect(Math.max(...depths)).toBeLessThanOrEqual(Math.round(400 * 0.035 * 1.2));
  });
});
