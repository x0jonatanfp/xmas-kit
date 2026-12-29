import {
  CRYSTAL_SHAPES,
  STAR_MAX_SIZE,
  STAR_SHAPE,
  growCrystal,
  stampCrystal,
} from "../src/snow-crystals";
import { createFakeContext, stubCanvasContext } from "./support/browser";

const star = CRYSTAL_SHAPES[STAR_SHAPE]!;

describe("crystal shapes", () => {
  it("offers four different drawings that fit in their box", () => {
    expect(new Set(CRYSTAL_SHAPES.map((shape) => JSON.stringify(shape.arm))).size).toBe(4);
    for (const { arm, thickness } of CRYSTAL_SHAPES) {
      for (const [x, y] of arm.flat()) {
        expect(Math.hypot(x, y) + thickness / 2).toBeLessThanOrEqual(1);
      }
    }
  });

  it("keeps the plain star for the smallest crystals", () => {
    for (let index = 0; index < 20; index += 1) {
      expect(growCrystal(STAR_MAX_SIZE - 0.1, Math.random).shape).toBe(STAR_SHAPE);
    }
  });

  it("mixes the other three among the larger ones", () => {
    const shapes = [0, 0.34, 0.67, 0.999].map((value) => growCrystal(STAR_MAX_SIZE, () => value).shape);

    expect(shapes).toEqual([1, 2, 3, 3]);
  });
});

describe("crystal stamps", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("repeats the arm six times in a single stroke", () => {
    const context = createFakeContext();
    stubCanvasContext(context);

    const stamp = stampCrystal(star, 36, "#abcdef");

    expect(stamp.width).toBe(36);
    expect(stamp.height).toBe(36);
    expect(context.moveTo).toHaveBeenCalledTimes(6);
    expect(context.lineTo).toHaveBeenCalledTimes(6);
    expect(context.rotate).toHaveBeenCalledTimes(6);
    expect(context.stroke).toHaveBeenCalledTimes(1);
    expect(context.strokeStyle).toBe("#abcdef");
  });

  it("gives back an empty stamp when the browser has no 2d context", () => {
    stubCanvasContext(null);

    expect(stampCrystal(star, 36, "#fff").width).toBe(36);
  });
});
