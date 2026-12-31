import {
  DEFAULT_CURTAIN_DROP,
  MAX_BREATH_SECONDS,
  MIN_BREATH_SECONDS,
  MIN_STRAND_LENGTH,
  TANGLE_OVERHANG,
  curtainLayout,
  tangledLayout,
} from "../src/light-points";

const line = (width: number, top = 0) => ({ left: 0, top, width, height: 40 });

const crossings = (front: string) => (front.match(/M/g) ?? []).length;

const strandLengths = (wire: string) =>
  [...wire.matchAll(/M[\d.]+ ([\d.]+)V([\d.]+)/g)].map((match) => Number(match[2]) - Number(match[1]));

describe("tangled layout", () => {
  it("weaves half of the thread in front of the text and half behind", () => {
    const { front, back, points } = tangledLayout([line(640)]);
    const inFront = points.filter((point) => point.front).length;

    expect(front).toMatch(/^M/);
    expect(back).toMatch(/^M/);
    expect(inFront / points.length).toBeGreaterThan(0.4);
    expect(inFront / points.length).toBeLessThan(0.6);
  });

  it("reaches past both ends of the text and stays within the height of its line", () => {
    const { points } = tangledLayout([line(330)]);

    expect(points[0]?.x).toBe(-TANGLE_OVERHANG);
    expect(points.at(-1)?.x).toBe(330 + TANGLE_OVERHANG);
    expect(points.every(({ y }) => y >= 0 && y <= 40)).toBe(true);
  });

  it.each([[60, 1], [120, 2], [200, 3], [330, 3], [640, 7]])("gives a %i px line %i waves", (width, waves) => {
    expect(crossings(tangledLayout([line(width)]).back)).toBe(waves);
  });

  it("gives every line of the text its own thread", () => {
    const single = tangledLayout([line(330)]);
    const { points } = tangledLayout([line(330), line(120, 40)]);
    const second = points.slice(single.points.length);

    expect(second.every(({ x, y }) => x <= 120 + TANGLE_OVERHANG && y >= 40 && y <= 80)).toBe(true);
    expect(second.length).toBeGreaterThan(0);
  });

  it("lets every point breathe at its own pace, always the same one", () => {
    const { points } = tangledLayout([line(640)]);

    expect(new Set(points.map((point) => `${point.breath}/${point.phase}`)).size).toBe(points.length);
    for (const { breath } of points) {
      expect(breath).toBeGreaterThanOrEqual(MIN_BREATH_SECONDS);
      expect(breath).toBeLessThanOrEqual(MAX_BREATH_SECONDS);
    }
    expect(tangledLayout([line(640)]).points).toEqual(points);
  });

  it("draws nothing without text", () => {
    expect(tangledLayout([])).toEqual({ front: "", back: "", points: [] });
  });
});

describe("curtain layout", () => {
  it("drops threads of different lengths across the whole width", () => {
    const { wire, points } = curtainLayout(330, DEFAULT_CURTAIN_DROP);
    const lengths = strandLengths(wire);

    expect(lengths).toHaveLength(20);
    expect(new Set(lengths).size).toBeGreaterThan(15);
    expect(Math.min(...points.map(({ x }) => x))).toBe(0);
    expect(Math.max(...points.map(({ x }) => x))).toBe(330);
  });

  it.each([24, 40, 56, 120])("keeps threads and lights within a drop of %i px", (drop) => {
    const { height, wire, points } = curtainLayout(640, drop);

    expect(height).toBe(drop);
    expect(Math.max(...strandLengths(wire))).toBeLessThanOrEqual(drop - 2);
    expect(Math.max(...points.map(({ y, size }) => y + size))).toBeLessThanOrEqual(drop);
  });

  it("never gets shorter than its shortest thread", () => {
    for (const drop of [-10, 0, 5]) {
      expect(new Set(strandLengths(curtainLayout(200, drop).wire))).toEqual(new Set([MIN_STRAND_LENGTH]));
    }
  });

  it("draws nothing without width", () => {
    const { wire, points } = curtainLayout(0, 56);

    expect(wire).toBe("");
    expect(points).toEqual([]);
  });
});
