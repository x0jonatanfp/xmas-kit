import {
  MAX_FLAKES,
  MIN_FLAKES,
  createFlakes,
  desiredFlakeCount,
  stepFlakes,
  type SnowBounds,
  type SnowFrame,
  type SnowPhysics,
} from "../src/modules/snow";

function seeded(seed: number): () => number {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

const bounds: SnowBounds = { width: 1200, height: 800 };
const physics: SnowPhysics = { speed: 1, wind: 12, minSize: 2, maxSize: 9 };

function frame(overrides: Partial<SnowFrame> = {}): SnowFrame {
  return { bounds, physics, dt: 1 / 60, random: seeded(7), ...overrides };
}

describe("createFlakes", () => {
  it("creates the requested amount inside the viewport", () => {
    const flakes = createFlakes(40, bounds, physics, seeded(3));

    expect(flakes).toHaveLength(40);
    for (const flake of flakes) {
      expect(flake.x).toBeGreaterThanOrEqual(0);
      expect(flake.x).toBeLessThanOrEqual(bounds.width);
      expect(flake.y).toBeGreaterThanOrEqual(0);
      expect(flake.y).toBeLessThanOrEqual(bounds.height);
      expect(flake.radius).toBeGreaterThanOrEqual(1);
      expect(flake.radius).toBeLessThanOrEqual(4.5);
      expect(flake.depth).toBeGreaterThanOrEqual(0);
      expect(flake.depth).toBeLessThanOrEqual(1);
    }
  });

  it("is deterministic for a given generator", () => {
    expect(createFlakes(12, bounds, physics, seeded(11))).toEqual(
      createFlakes(12, bounds, physics, seeded(11)),
    );
  });

  it("makes distant flakes smaller, slower and lighter", () => {
    const flakes = createFlakes(200, bounds, physics, seeded(5));
    const far = flakes.reduce((a, b) => (a.depth <= b.depth ? a : b));
    const near = flakes.reduce((a, b) => (a.depth >= b.depth ? a : b));

    expect(far.radius).toBeLessThan(near.radius);
    expect(far.fall).toBeLessThan(near.fall);
    expect(far.depth).toBeLessThan(near.depth);
  });
});

describe("stepFlakes", () => {
  it("falls with time", () => {
    const flakes = createFlakes(20, bounds, physics, seeded(2));
    const before = flakes.map((flake) => flake.y);

    stepFlakes(flakes, frame());

    flakes.forEach((flake, index) => {
      expect(flake.y).toBeGreaterThan(before[index] ?? 0);
    });
  });

  it("clamps a huge delta so nothing teleports", () => {
    const flakes = createFlakes(20, bounds, physics, seeded(2));
    const fastest = Math.max(...flakes.map((flake) => flake.fall));
    const before = flakes.map((flake) => flake.y);

    stepFlakes(flakes, frame({ dt: 10 }));

    flakes.forEach((flake, index) => {
      expect(flake.y - (before[index] ?? 0)).toBeLessThanOrEqual(fastest * 0.05 + 0.001);
    });
  });

  it("ignores zero and negative deltas", () => {
    const flakes = createFlakes(10, bounds, physics, seeded(9));
    const snapshot = flakes.map((flake) => ({ ...flake }));

    stepFlakes(flakes, frame({ dt: 0 }));
    stepFlakes(flakes, frame({ dt: -1 }));

    expect(flakes).toEqual(snapshot);
  });

  it("brings flakes back in from the top once they leave the bottom", () => {
    const flakes = createFlakes(30, bounds, physics, seeded(4));
    for (const flake of flakes) {
      flake.y = bounds.height + flake.radius + 1;
    }

    stepFlakes(flakes, frame({ dt: 0.016 }));

    for (const flake of flakes) {
      expect(flake.y).toBeLessThan(bounds.height);
      expect(flake.y).toBeGreaterThanOrEqual(-bounds.height * 0.15 - flake.radius - 0.001);
      expect(flake.x).toBeGreaterThanOrEqual(0);
      expect(flake.x).toBeLessThanOrEqual(bounds.width);
    }
  });

  it("drifts with the wind and keeps every flake on screen", () => {
    const flakes = createFlakes(50, bounds, physics, seeded(6));
    const sideways = frame({ dt: 0.5, physics: { ...physics, wind: 240 } });

    stepFlakes(flakes, sideways);

    for (const flake of flakes) {
      expect(flake.x).toBeGreaterThanOrEqual(-flake.radius);
      expect(flake.x).toBeLessThanOrEqual(bounds.width + flake.radius);
    }
  });

  it("moves flakes sideways when the wind blows", () => {
    const flakes = createFlakes(1, bounds, physics, seeded(8));
    const flake = flakes[0];
    if (!flake) {
      throw new Error("expected one flake");
    }
    flake.x = 600;
    flake.phase = 0;

    stepFlakes(flakes, frame({ dt: 0.016, physics: { ...physics, wind: 100 } }));

    expect(flake.x).toBeGreaterThan(600);
  });

  it("advances the sway phase", () => {
    const flakes = createFlakes(1, bounds, physics, seeded(8));
    const flake = flakes[0];
    if (!flake) {
      throw new Error("expected one flake");
    }
    flake.phase = 0;

    stepFlakes(flakes, frame());

    expect(flake.phase).toBeGreaterThan(0);
  });

  it("does nothing without a viewport", () => {
    const flakes = createFlakes(5, bounds, physics, seeded(1));
    const snapshot = flakes.map((flake) => ({ ...flake }));

    stepFlakes(flakes, frame({ bounds: { width: 0, height: 0 } }));

    expect(flakes).toEqual(snapshot);
  });
});

describe("desiredFlakeCount", () => {
  it("scales with the area and the density", () => {
    const count = desiredFlakeCount({ width: 1000, height: 1000 }, 1);
    expect(desiredFlakeCount({ width: 1000, height: 1000 }, 2)).toBe(count * 2);
    expect(desiredFlakeCount({ width: 500, height: 500 }, 1)).toBeLessThan(count);
  });

  it("stays within the allowed range", () => {
    expect(desiredFlakeCount({ width: 10, height: 10 }, 0)).toBe(MIN_FLAKES);
    expect(desiredFlakeCount({ width: 20000, height: 20000 }, 10)).toBe(MAX_FLAKES);
  });
});
