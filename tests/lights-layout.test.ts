import {
  LIGHTS_BULB_ROOM,
  MIN_BULB_SPACING,
  lightsLayout,
} from "../src/lights-layout";

const ys = (wire: string) =>
  (wire.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number).filter((_, index) => index % 2 === 1);

const xs = (wire: string) =>
  (wire.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number).filter((_, index) => index % 2 === 0);

describe("lights layout", () => {
  it("lays out the same garland for the same width", () => {
    expect(lightsLayout(800, 36)).toEqual(lightsLayout(800, 36));
  });

  it("keeps every number finite and inside the box", () => {
    for (const width of [0, 1, 12, 320, 1280, 4321]) {
      const layout = lightsLayout(width, 36);
      expect(layout.wire).not.toContain("NaN");
      expect(Number.isFinite(layout.height)).toBe(true);
      expect(layout.height).toBeGreaterThan(0);
      for (const bulb of layout.bulbs) {
        expect(Number.isFinite(bulb.x)).toBe(true);
        expect(Number.isFinite(bulb.y)).toBe(true);
        expect(bulb.x).toBeGreaterThanOrEqual(0);
        expect(bulb.x).toBeLessThanOrEqual(width);
        expect(bulb.y + LIGHTS_BULB_ROOM).toBeLessThanOrEqual(layout.height + 0.01);
      }
    }
  });

  it("returns nothing to draw for a layout with no width", () => {
    const layout = lightsLayout(0, 36);

    expect(layout.wire).toBe("");
    expect(layout.bulbs).toEqual([]);
  });

  it("spaces the bulbs along the wire", () => {
    const layout = lightsLayout(360, 36);

    expect(layout.bulbs).toHaveLength(10);
    expect(layout.bulbs[0]?.x).toBe(18);
    expect(layout.bulbs[1]?.x).toBe(54);
    expect(layout.bulbs.at(-1)?.x).toBe(342);
  });

  it("never packs the bulbs closer than the minimum spacing", () => {
    const tight = lightsLayout(1000, 4);

    expect(tight.bulbs[1]!.x - tight.bulbs[0]!.x).toBeGreaterThanOrEqual(MIN_BULB_SPACING);
  });

  it("cycles the twinkle phases", () => {
    const layout = lightsLayout(360, 36);

    expect(layout.bulbs.map((bulb) => bulb.phase)).toEqual([0, 1, 2, 0, 1, 2, 0, 1, 2, 0]);
  });

  it("hangs the wire from both ends with the bulbs in the sag", () => {
    const layout = lightsLayout(900, 36);
    const wireYs = ys(layout.wire);
    const wireXs = xs(layout.wire);
    const sag = Math.max(...wireYs) - Math.min(...wireYs);

    expect(wireXs[0]).toBe(0);
    expect(wireXs.at(-1)).toBe(900);
    expect(wireYs[0]).toBe(wireYs.at(-1));
    expect(sag).toBeGreaterThan(0);
    expect(sag).toBeLessThanOrEqual(38);
    for (const bulb of layout.bulbs) {
      expect(bulb.y).toBeGreaterThanOrEqual(Math.min(...wireYs));
      expect(bulb.y).toBeLessThanOrEqual(Math.max(...wireYs) + 0.01);
    }
  });

  it("adds bulbs as the page grows", () => {
    expect(lightsLayout(1600, 36).bulbs.length).toBeGreaterThan(
      lightsLayout(400, 36).bulbs.length,
    );
  });
});
