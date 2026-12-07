import { CAROL_DURATION_MS, CAROL_HITS, carolDelayMs, carolKeyframes } from "../src/lights-rhythm";

describe("carol rhythm", () => {
  it("plays three, three and five notes at 120 beats per minute with a held ending", () => {
    expect(CAROL_DURATION_MS).toBe(8000);
    expect(CAROL_HITS.map(({ beat }) => beat * CAROL_DURATION_MS / 16)).toEqual([
      0, 500, 1000, 2000, 2500, 3000, 4000, 4500, 5000, 5500, 6000,
    ]);
    expect(CAROL_HITS[2]!.release).toBeGreaterThan(3);
    expect(CAROL_HITS[5]!.release).toBeGreaterThan(7);
    expect(CAROL_HITS.at(-1)!.release).toBeGreaterThan(14);
  });

  it("passes the pulse from left to right with deterministic delays for any strand length", () => {
    const delays = (count: number) => Array.from({ length: count }, (_, index) => carolDelayMs(index, count));

    expect(delays(1)).toEqual([0]);
    expect(delays(8)).toEqual([0, 0, 55, 55, 110, 110, 165, 165]);
    expect(delays(9)).toEqual([0, 0, 0, 55, 55, 110, 110, 165, 165]);
    expect(delays(49)).toEqual(delays(49));
  });

  it.each([0.45, 0.1])("rises quickly on every note and loops smoothly from opacity %s", (dim) => {
    const frames = [...carolKeyframes(dim).matchAll(/([\d.]+)%\{opacity:([\d.]+)\}/g)]
      .map(([, offset, opacity]) => ({ percent: Number(offset), opacity: Number(opacity) }));
    expect(frames[0]).toEqual({ percent: 0, opacity: dim });
    expect(frames.at(-1)).toEqual({ percent: 100, opacity: dim });
    expect(frames.slice(1).every((frame, index) => frame.percent > frames[index]!.percent)).toBe(true);
    for (const [index, hit] of CAROL_HITS.entries()) {
      const [start, peak, hold, release] = frames.slice(index * 4, index * 4 + 4);
      expect(start).toEqual({ percent: hit.beat / 16 * 100, opacity: dim });
      expect(peak?.opacity).toBe(1);
      expect((peak!.percent - start!.percent) / 100 * CAROL_DURATION_MS).toBeCloseTo(60);
      expect(hold?.opacity).toBe(1);
      expect(release?.opacity).toBe(dim);
    }
  });
});
