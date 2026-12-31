import {
  SNOW_SHARE_PROPERTY,
  VISIT_LIMIT_MS,
  createAccumulation,
  snowShare,
  type AccumulateOptions,
} from "../src/modules/accumulation";
import type { StorageLike } from "../src/state";

const KEY = "test:snow-since";
const SECOND = 1000;
const NOON = new Date("2026-12-24T12:00:00Z").getTime();

const shareOf = () => Number(document.documentElement.style.getPropertyValue(SNOW_SHARE_PROPERTY));

describe("snowShare", () => {
  it("grows from nothing to the full share and stops there", () => {
    expect(snowShare(0, 1000)).toBe(0);
    expect(snowShare(500, 1000)).toBeCloseTo(0.5, 3);
    expect(snowShare(1000, 1000)).toBe(1);
    expect(snowShare(9000, 1000)).toBe(1);
  });

  it("is full straight away without a usable duration", () => {
    for (const duration of [0, -5, Number.NaN]) {
      expect(snowShare(0, duration)).toBe(1);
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
    vi.unstubAllGlobals();
    sessionStorage.clear();
  });

  it("thickens the snow over twenty seconds and then rests", () => {
    start();
    expect(shareOf()).toBe(0);

    vi.advanceTimersByTime(10 * SECOND);
    expect(shareOf()).toBeCloseTo(0.5, 2);

    vi.advanceTimersByTime(10 * SECOND);
    expect(shareOf()).toBe(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("takes the seconds from the options", () => {
    start({ seconds: 1 });

    vi.advanceTimersByTime(SECOND);

    expect(shareOf()).toBe(1);
  });

  it("carries on where it was on the next page of the visit", () => {
    start().unmount();
    vi.advanceTimersByTime(10 * SECOND);

    start();

    expect(shareOf()).toBeCloseTo(0.5, 2);
  });

  it("starts again when the page is reloaded, but only once", () => {
    start().unmount();
    vi.advanceTimersByTime(10 * SECOND);
    vi.stubGlobal("performance", {
      timeOrigin: Date.now(),
      getEntriesByType: () => [{ type: "reload" }],
    });
    vi.advanceTimersByTime(SECOND);

    start().unmount();
    expect(sessionStorage.getItem(KEY)).toBe(String(NOON + 11 * SECOND));

    vi.advanceTimersByTime(10 * SECOND);
    start();
    expect(shareOf()).toBeCloseTo(0.5, 2);
  });

  it("starts again on another day or with a broken record", () => {
    for (const stored of [NOON - VISIT_LIMIT_MS, NOON + SECOND, "soon", ""]) {
      sessionStorage.setItem(KEY, String(stored));

      const accumulation = start();

      expect(shareOf()).toBe(0);
      expect(sessionStorage.getItem(KEY)).toBe(String(NOON));
      accumulation.unmount();
    }
  });

  it("still grows when the browser refuses the storage", () => {
    const refuse = () => {
      throw new Error("denied");
    };
    for (const storage of [null, { getItem: refuse, setItem: refuse }]) {
      const accumulation = start({ seconds: 1 }, storage);
      expect(shareOf()).toBe(0);
      vi.advanceTimersByTime(SECOND);
      expect(shareOf()).toBe(1);
      accumulation.unmount();
    }
  });

  it("leaves the root element as it found it", () => {
    start().unmount();
    vi.advanceTimersByTime(SECOND);
    expect(document.documentElement.getAttribute("style")).toBeNull();

    document.documentElement.style.color = "red";
    start().unmount();
    expect(document.documentElement.getAttribute("style")).toBe("color: red;");
    document.documentElement.removeAttribute("style");
  });
});
