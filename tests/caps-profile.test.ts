import {
  MAX_CAP_DEPTH,
  MIN_CAP_DEPTH,
  capCornicePath,
  capPace,
  capDripPath,
  capDrips,
  capPath,
  capProfile,
  capSeed,
  defaultCapDepth,
} from "../src/caps-profile";

const heights = (points: ReturnType<typeof capProfile>) => points.map((point) => point.height);
const xs = (points: ReturnType<typeof capProfile>) => points.map((point) => point.x);

const peaksOf = (points: ReturnType<typeof capProfile>) => points.filter((point, index) =>
  index > 0 && index < points.length - 1 &&
  point.height > points[index - 1]!.height && point.height > points[index + 1]!.height,
);

describe("capProfile", () => {
  it("draws the same shape for the same seed", () => {
    expect(capProfile(320, 12, 7)).toEqual(capProfile(320, 12, 7));
  });

  it("draws an offset crest, a broad mound and two lobes at the same width", () => {
    const width = 320;
    const depth = 12;
    const offset = capProfile(width, depth, 12);
    const broad = capProfile(width, depth, 3);
    const double = heights(capProfile(width, depth, 0));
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

  it("draws a shoulder and a steep-sided drift from distinct seeds", () => {
    const shoulder = peaksOf(capProfile(320, 12, 4));
    expect(shoulder).toHaveLength(2);
    expect(shoulder[0]?.height).toBeCloseTo(12 * 0.66);
    expect(shoulder[1]?.height).toBe(12);

    const drift = peaksOf(capProfile(320, 12, 5));
    expect(drift).toHaveLength(1);
    expect(drift[0]?.x).toBeLessThan(320 * 0.22);
    expect(drift[0]?.height).toBe(12);
  });

  it("adds lobes on wide spans and retains the same normalized crests within a width band", () => {
    const sizes = [419, 420, 590, 600, 780, 3000];
    const profiles = sizes.map((width) => capProfile(width, 18, 8));

    expect(profiles.map((profile) => peaksOf(profile).length)).toEqual([1, 3, 3, 4, 5, 6]);
    for (const profile of profiles) {
      expect(profile[0]?.height).toBe(0);
      expect(profile.at(-1)?.height).toBe(0);
      expect(Math.max(...heights(profile))).toBe(18);
      expect(profile.length).toBeLessThanOrEqual(97);
    }

    const medium = peaksOf(profiles[1]!);
    peaksOf(profiles[2]!).forEach(({ x, height }, index) => {
      expect(x / 590).toBeCloseTo(medium[index]!.x / 420, 8);
      expect(height).toBeCloseTo(medium[index]!.height, 8);
    });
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
    for (const seed of [3, 4, 12]) {
      const profile = heights(capProfile(400, 20, seed));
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

describe("capPace", () => {
  it("lets every cap fill at its own steady pace, none slower than the whole", () => {
    const paces = Array.from({ length: 40 }, (_, index) => capPace(capSeed(index, "")));

    expect(new Set(paces).size).toBeGreaterThan(20);
    expect(Math.min(...paces)).toBeGreaterThanOrEqual(1);
    expect(Math.max(...paces)).toBeLessThan(3);
    expect(capPace(capSeed(3, ""))).toBe(paces[3]);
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

  it("overlaps the cornice below it so no seam shows when the snow is scaled", () => {
    const ys = [...capPath(capProfile(240, 12, 2), 12).matchAll(/L [\d.]+ ([\d.]+)/g)].map((match) => Number(match[1]));

    expect(ys.length).toBeGreaterThan(0);
    expect(ys.every((y) => y > 12 && y < 12 + 2.5)).toBe(true);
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
  it("is deterministic and favours zero or one drop", () => {
    const counts = Array.from({ length: 60 }, (_, seed) => {
      const profile = capProfile(420, 12, seed);
      const drops = capDrips(profile, seed);

      expect(drops).toEqual(capDrips(profile, seed));
      return drops.length;
    });
    expect(new Set(counts)).toEqual(new Set([0, 1, 2, 3]));
    expect(counts.filter((count) => count <= 1).length).toBeGreaterThan(40);
  });

  it("sits under loaded snow without overlapping, clipping the corners or exceeding the drip band", () => {
    const shapes = new Set<boolean>();
    for (let seed = 0; seed < 30; seed += 1) {
      const profile = capProfile(300, 12, seed, [30, 40]);
      const drips = capDrips(profile, seed);
      drips.forEach((drip, index) => {
        shapes.add(drip.long);
        expect(drip.x - drip.radius).toBeGreaterThanOrEqual(32);
        expect(drip.x + drip.radius).toBeLessThanOrEqual(258);
        expect(profile.find((point) => point.x === drip.x)!.height).toBeGreaterThanOrEqual(12 * 0.65);
        expect(drip.length).toBeGreaterThanOrEqual(drip.radius * 2);
        expect(drip.length).toBeLessThanOrEqual(5.5);
        for (const other of drips.slice(index + 1)) {
          expect(Math.abs(drip.x - other.x)).toBeGreaterThanOrEqual(drip.radius + other.radius + 2);
        }
      });
    }
    expect(shapes).toEqual(new Set([false, true]));
  });

  it("draws no drops without snow or space", () => {
    expect(capDrips(capProfile(0, 12, 3), 3)).toEqual([]);
    expect(capDrips(capProfile(400, 0, 3), 3)).toEqual([]);
    expect(capDrips(capProfile(1, 12, 3), 3)).toEqual([]);
  });
});

describe("capDripPath", () => {
  it("draws a short rounded drop and a narrow tapered drop from the cornice", () => {
    const short = capDripPath({ x: 40, radius: 1.5, length: 3.5, long: false }, 12);
    const long = capDripPath({ x: 40, radius: 0.8, length: 5.5, long: true }, 12);

    expect(short).toMatch(/^M 38.5 12 .*A 1.5 1.5.*Z$/);
    expect(long).toMatch(/^M 39.2 12 C .*40 17.5.*40.8 12 Z$/);
    expect(short + long).not.toContain("NaN");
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
