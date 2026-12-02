import {
  LIGHTS_BULB_ROOM,
  LIGHTS_NARROW_SCALE,
  LIGHTS_NARROW_WIDTH,
  LIGHTS_WIDE_SCALE,
  MAX_BULB_TILT,
  MIN_BULB_SPACING,
  WIRE_INSET,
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
        expect(bulb.y + LIGHTS_BULB_ROOM * layout.scale).toBeLessThanOrEqual(layout.height + 0.01);
      }
    }
  });

  it("returns nothing to draw for a layout with no width", () => {
    const layout = lightsLayout(0, 36);

    expect(layout.wire).toBe("");
    expect(layout.bulbs).toEqual([]);
    expect(layout.hooks).toEqual([]);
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

  it("never lets neighbouring bulbs share a phase or a tempo", () => {
    const { bulbs } = lightsLayout(1280, 36);

    for (const bulb of bulbs) {
      expect(bulb.phase).toBeGreaterThanOrEqual(0);
      expect(bulb.phase).toBeLessThan(1);
      expect(bulb.tempo).toBeGreaterThanOrEqual(0);
      expect(bulb.tempo).toBeLessThan(1);
    }
    for (let index = 1; index < bulbs.length; index += 1) {
      expect(Math.abs(bulbs[index]!.phase - bulbs[index - 1]!.phase)).toBeGreaterThan(0.2);
      expect(bulbs[index]!.tempo).not.toBe(bulbs[index - 1]!.tempo);
    }
    expect(new Set(bulbs.map((bulb) => bulb.phase)).size).toBeGreaterThan(bulbs.length * 0.8);
  });

  it("tilts each bulb a little, never past the limit", () => {
    const { bulbs } = lightsLayout(1280, 36);

    expect(bulbs.every((bulb) => Math.abs(bulb.tilt) <= MAX_BULB_TILT)).toBe(true);
    expect(new Set(bulbs.map((bulb) => Math.sign(bulb.tilt))).size).toBeGreaterThan(1);
  });

  it("clips the wire to a hook at both ends of every festoon", () => {
    const layout = lightsLayout(900, 36);
    const peaks = xs(layout.wire).filter((_, index) => ys(layout.wire)[index] === WIRE_INSET);

    expect(layout.hooks[0]).toEqual({ x: 0, y: WIRE_INSET });
    expect(layout.hooks.at(-1)).toEqual({ x: 900, y: WIRE_INSET });
    expect(layout.hooks.map((hook) => hook.x)).toEqual([...new Set(peaks)]);
  });

  it("shrinks the bulbs and the sag on narrow screens", () => {
    const narrow = lightsLayout(LIGHTS_NARROW_WIDTH - 90, 36);
    const wide = lightsLayout(1280, 36);
    const sagOf = (wire: string) => Math.max(...ys(wire)) - Math.min(...ys(wire));

    expect(narrow.scale).toBe(LIGHTS_NARROW_SCALE);
    expect(wide.scale).toBe(LIGHTS_WIDE_SCALE);
    expect(sagOf(narrow.wire)).toBeLessThanOrEqual(390 * 0.06 + 0.01);
    expect(sagOf(narrow.wire)).toBeLessThan(sagOf(wide.wire));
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
