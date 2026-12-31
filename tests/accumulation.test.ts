import {
  FRESH_SNOW_LEVEL,
  SNOW_LEVEL_PROPERTY,
  VISIT_LIMIT_MS,
  createAccumulation,
  snowLevel,
  type AccumulateOptions,
} from "../src/modules/accumulation";
import type { StorageLike } from "../src/state";

const KEY = "test:snow-since";
const MINUTE = 60 * 1000;
const NOON = new Date("2026-12-24T12:00:00Z").getTime();

const levelOf = () => Number(document.documentElement.style.getPropertyValue(SNOW_LEVEL_PROPERTY));

describe("snowLevel", () => {
  it("grows from a thin layer to the full height and stops there", () => {
    expect(snowLevel(0, 1000)).toBe(FRESH_SNOW_LEVEL);
    expect(snowLevel(500, 1000)).toBeCloseTo((1 + FRESH_SNOW_LEVEL) / 2, 3);
    expect(snowLevel(1000, 1000)).toBe(1);
    expect(snowLevel(9000, 1000)).toBe(1);
  });

  it("is full straight away without a usable duration", () => {
    for (const duration of [0, -5, Number.NaN]) {
      expect(snowLevel(0, duration)).toBe(1);
    }
  });
});

describe("accumulation", () => {
  let mounted: Array<{ unmount(): void }>;

  const start = (options: AccumulateOptions = {}, storage: StorageLike | null = sessionStorage) => {
    const accumulation = createAccumulation(options, KEY, storage);
    mounted.push(accumulation);
    accumulation.mount();
    return accumulation;
  };

  beforeEach(() => {
    vi.useFakeTimers({ now: NOON });
    sessionStorage.clear();
    mounted = [];
  });

  afterEach(() => {
    for (const accumulation of mounted) {
      accumulation.unmount();
    }
    vi.useRealTimers();
    sessionStorage.clear();
  });

  it("thickens the snow over five minutes and then rests", () => {
    start();
    expect(levelOf()).toBe(FRESH_SNOW_LEVEL);

    vi.advanceTimersByTime(2.5 * MINUTE);
    expect(levelOf()).toBeCloseTo((1 + FRESH_SNOW_LEVEL) / 2, 2);

    vi.advanceTimersByTime(2.5 * MINUTE);
    expect(levelOf()).toBe(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("takes the minutes from the options", () => {
    start({ minutes: 1 });

    vi.advanceTimersByTime(MINUTE);

    expect(levelOf()).toBe(1);
  });

  it("carries on where it was on the next page of the visit", () => {
    start().unmount();
    vi.advanceTimersByTime(2.5 * MINUTE);

    start();

    expect(levelOf()).toBeCloseTo((1 + FRESH_SNOW_LEVEL) / 2, 2);
  });

  it("starts again on another day or with a broken record", () => {
    for (const stored of [NOON - VISIT_LIMIT_MS, NOON + MINUTE, "soon", ""]) {
      sessionStorage.setItem(KEY, String(stored));

      const accumulation = start();

      expect(levelOf()).toBe(FRESH_SNOW_LEVEL);
      expect(sessionStorage.getItem(KEY)).toBe(String(NOON));
      accumulation.unmount();
    }
  });

  it("still grows when the browser refuses the storage", () => {
    const refuse = () => {
      throw new Error("denied");
    };
    for (const storage of [null, { getItem: refuse, setItem: refuse }]) {
      const accumulation = start({ minutes: 1 }, storage);
      expect(levelOf()).toBe(FRESH_SNOW_LEVEL);
      vi.advanceTimersByTime(MINUTE);
      expect(levelOf()).toBe(1);
      accumulation.unmount();
    }
  });

  it("leaves the root element as it found it", () => {
    start().unmount();
    vi.advanceTimersByTime(MINUTE);
    expect(document.documentElement.getAttribute("style")).toBeNull();

    document.documentElement.style.color = "red";
    start().unmount();
    expect(document.documentElement.getAttribute("style")).toBe("color: red;");
    document.documentElement.removeAttribute("style");
  });
});
