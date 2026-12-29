import {
  HOOK_HEIGHT_SPREAD,
  LIGHTS_BULB_ROOM,
  LIGHTS_NARROW_SCALE,
  LIGHTS_NARROW_WIDTH,
  LIGHTS_WIDE_SCALE,
  MAX_BULB_TILT_JITTER,
  MAX_SAG,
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

  it("varies the bulb spacing within eight percent of the nominal positions", () => {
    const gap = 36;
    const { bulbs } = lightsLayout(360, gap);

    expect(bulbs).toHaveLength(10);
    const offsets = bulbs.map((bulb, index) => bulb.x - gap * (index + 0.5));
    expect(offsets.every((offset) => Math.abs(offset) <= gap * 0.08)).toBe(true);
    expect(new Set(offsets).size).toBeGreaterThan(1);
  });

  it("never packs the bulbs closer than the minimum spacing", () => {
    for (const spacing of [4, 22, 26, 26.5, 28, 36]) {
      const { bulbs } = lightsLayout(1000, spacing);
      expect(bulbs.length).toBeGreaterThan(1);
      for (let index = 1; index < bulbs.length; index += 1) {
        expect(bulbs[index]!.x - bulbs[index - 1]!.x).toBeGreaterThanOrEqual(MIN_BULB_SPACING);
      }
    }
  });

  it("follows the local cable angle with at most two degrees of jitter", () => {
    const { wire, bulbs } = lightsLayout(130, MIN_BULB_SPACING);
    const wireXs = xs(wire);
    const wireYs = ys(wire);

    expect(bulbs[0]!.tilt).toBeGreaterThan(15);
    expect(bulbs.at(-1)!.tilt).toBeLessThan(-15);
    expect(Math.abs(bulbs[2]!.tilt)).toBeLessThan(5);
    for (const bulb of bulbs) {
      const right = wireXs.findIndex((x) => x >= bulb.x);
      const tangent = Math.atan2(
        wireYs[right]! - wireYs[right - 1]!,
        wireXs[right]! - wireXs[right - 1]!,
      ) * 180 / Math.PI;
      expect(Math.abs(bulb.tilt - tangent)).toBeLessThanOrEqual(MAX_BULB_TILT_JITTER + 0.005);
    }
  });

  it("clips the wire to staggered hooks at both ends of every festoon", () => {
    const { hooks, wire } = lightsLayout(1280, 22);
    const wireXs = xs(wire);
    const wireYs = ys(wire);

    expect(hooks[0]).toEqual({ x: 0, y: WIRE_INSET });
    expect(hooks.at(-1)?.x).toBe(1280);
    expect(new Set(hooks.map((hook) => hook.y)).size).toBeGreaterThan(2);
    for (const { x, y } of hooks) {
      expect(y).toBeGreaterThanOrEqual(WIRE_INSET);
      expect(y).toBeLessThanOrEqual(WIRE_INSET + HOOK_HEIGHT_SPREAD);
      expect(wireYs[wireXs.indexOf(x)]).toBe(y);
    }
    expect(hooks.slice(0, 3).map((hook) => hook.y)).toEqual(
      lightsLayout(390, 22).hooks.map((hook) => hook.y),
    );
  });

  it("varies arc width and sag while reserving room below the deepest arc", () => {
    const layout = lightsLayout(1280, 22);
    const wireXs = xs(layout.wire);
    const wireYs = ys(layout.wire);
    const widths = layout.hooks.slice(1).map((hook, index) => hook.x - layout.hooks[index]!.x);
    const bottoms = layout.hooks.slice(1).map((hook, index) => Math.max(
      ...wireYs.filter((_, point) => wireXs[point]! > layout.hooks[index]!.x && wireXs[point]! < hook.x),
    ));

    expect(Math.max(...widths) - Math.min(...widths)).toBeGreaterThan(10);
    expect(Math.max(...bottoms) - Math.min(...bottoms)).toBeGreaterThan(4);
    expect(layout.height - Math.max(...bottoms)).toBeGreaterThanOrEqual(LIGHTS_BULB_ROOM * layout.scale - 0.01);
  });

  it.each([[1280, 5], [390, 2], [90, 1]])("lays out %i px with %i arcs", (width, arcs) => {
    const layout = lightsLayout(width, 22);

    expect(layout.hooks).toHaveLength(arcs + 1);
    expect(layout.hooks.at(-1)?.x).toBe(width);
    expect(Math.max(...ys(layout.wire))).toBeGreaterThan(Math.max(...layout.hooks.map((hook) => hook.y)));
  });

  it("keeps the tilted sockets and glass apart at minimum spacing", () => {
    const outline = [[1.7, -1.2], [2.1, 2.6], [4.4, 8], [2.2, 10.3], [0, 12.4]];
    for (const width of [90, 390, 479, 480, 1280, 1800]) {
      const { bulbs, scale } = lightsLayout(width, 4);
      const edges = bulbs.map((bulb) => {
        const size = scale;
        const angle = bulb.tilt * Math.PI / 180;
        const xs = outline.flatMap(([x, y]) => [-x!, x!].map((side) =>
          bulb.x + size * (side * Math.cos(angle) - y! * Math.sin(angle)),
        ));
        return { left: Math.min(...xs), right: Math.max(...xs) };
      });

      for (let index = 1; index < edges.length; index += 1) {
        expect(edges[index]!.left).toBeGreaterThan(edges[index - 1]!.right);
      }
    }
  });

  it("changes bulb scale at the narrow-width threshold", () => {
    expect(lightsLayout(LIGHTS_NARROW_WIDTH - 1, 22).scale).toBe(LIGHTS_NARROW_SCALE);
    expect(lightsLayout(LIGHTS_NARROW_WIDTH, 22).scale).toBe(LIGHTS_WIDE_SCALE);
  });

  it("shrinks the bulbs and the sag on narrow screens", () => {
    const narrow = lightsLayout(LIGHTS_NARROW_WIDTH - 90, 36);
    const wide = lightsLayout(1280, 36);
    const sagOf = (wire: string) => Math.max(...ys(wire)) - Math.min(...ys(wire));

    expect(narrow.scale).toBe(LIGHTS_NARROW_SCALE);
    expect(wide.scale).toBe(LIGHTS_WIDE_SCALE);
    expect(narrow.height).toBeLessThanOrEqual(56);
    expect(wide.height).toBeLessThanOrEqual(76);
    expect(sagOf(narrow.wire)).toBeLessThan(sagOf(wide.wire));
  });

  it("hangs the wire from both ends with the bulbs in the sag", () => {
    const layout = lightsLayout(900, 36);
    const wireYs = ys(layout.wire);
    const wireXs = xs(layout.wire);
    const sag = Math.max(...wireYs) - Math.min(...wireYs);

    expect(wireXs[0]).toBe(0);
    expect(wireXs.at(-1)).toBe(900);
    expect(wireYs[0]).toBe(layout.hooks[0]?.y);
    expect(wireYs.at(-1)).toBe(layout.hooks.at(-1)?.y);
    expect(sag).toBeGreaterThan(0);
    expect(sag).toBeLessThanOrEqual(MAX_SAG + HOOK_HEIGHT_SPREAD);
    for (const bulb of layout.bulbs) {
      expect(bulb.y).toBeGreaterThanOrEqual(Math.min(...wireYs));
      expect(bulb.y).toBeLessThanOrEqual(Math.max(...wireYs) + 0.01);
      const right = wireXs.findIndex((x) => x >= bulb.x);
      expect(right).toBeGreaterThan(0);
      const share = (bulb.x - wireXs[right - 1]!) / (wireXs[right]! - wireXs[right - 1]!);
      const wireY = wireYs[right - 1]! + share * (wireYs[right]! - wireYs[right - 1]!);
      expect(Math.abs(bulb.y - wireY)).toBeLessThanOrEqual(0.0051);
    }
  });

  it.each([220, 370, 450, 640])("hangs a single arc across %i px within 44 px", (width) => {
    const free = lightsLayout(width, 26, { arcs: 1 });
    const layout = lightsLayout(width, 26, { arcs: 1, maxDrop: 44 });
    const wireYs = ys(layout.wire);

    expect(layout.hooks).toHaveLength(2);
    expect(layout.hooks.at(-1)?.x).toBe(width);
    expect(layout.bulbs).toHaveLength(free.bulbs.length);
    expect(layout.height).toBeLessThanOrEqual(44);
    expect(layout.height).toBeGreaterThan(30);
    expect(Math.max(...wireYs) + LIGHTS_BULB_ROOM * layout.scale).toBeLessThanOrEqual(44);
  });

  it("leaves the garland alone when it already fits in the maximum drop", () => {
    for (const width of [220, 640, 1280]) {
      const free = lightsLayout(width, 26);
      expect(lightsLayout(width, 26, { maxDrop: free.height + 10 })).toEqual(free);
    }
  });

  it("keeps every arc of a wide garland within the maximum drop", () => {
    for (const width of [480, 1280, 3000]) {
      for (const maxDrop of [20, 24, 32, 44, 60]) {
        const layout = lightsLayout(width, 26, { maxDrop });
        expect(layout.height).toBeLessThanOrEqual(maxDrop);
        expect(layout.hooks).toHaveLength(lightsLayout(width, 26).hooks.length);
      }
    }
  });

  it("pulls the wire straight when the maximum drop has no room beyond the bulbs", () => {
    for (const maxDrop of [-5, 0, 10]) {
      const layout = lightsLayout(640, 26, { maxDrop });
      expect(new Set(ys(layout.wire))).toEqual(new Set([WIRE_INSET]));
      expect(layout.height).toBeCloseTo(WIRE_INSET + LIGHTS_BULB_ROOM * layout.scale, 2);
    }
  });

  it.each([
    [3, 3],
    [2.4, 2],
    [0, 1],
    [-2, 1],
    [Number.NaN, 1],
    [Infinity, 24],
  ])("turns %d requested arcs into %i across 640 px", (arcs, drawn) => {
    const layout = lightsLayout(640, 26, { arcs });

    expect(layout.hooks).toHaveLength(drawn + 1);
    expect(layout.wire).not.toContain("NaN");
  });

  it("adds bulbs as the page grows", () => {
    expect(lightsLayout(1600, 36).bulbs.length).toBeGreaterThan(
      lightsLayout(400, 36).bulbs.length,
    );
  });
});
