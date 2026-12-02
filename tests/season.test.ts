import { DEFAULT_SEASON, isInSeason } from "../src/season";

const day = (month: number, date: number) => new Date(2026, month - 1, date, 12, 0, 0);

describe("isInSeason", () => {
  it("includes days inside the default window", () => {
    expect(isInSeason(DEFAULT_SEASON, day(12, 25))).toBe(true);
    expect(isInSeason(DEFAULT_SEASON, day(1, 3))).toBe(true);
  });

  it("includes both edges of the window", () => {
    expect(isInSeason(DEFAULT_SEASON, day(12, 1))).toBe(true);
    expect(isInSeason(DEFAULT_SEASON, day(1, 6))).toBe(true);
  });

  it("excludes days before and after the window", () => {
    expect(isInSeason(DEFAULT_SEASON, day(11, 30))).toBe(false);
    expect(isInSeason(DEFAULT_SEASON, day(1, 7))).toBe(false);
    expect(isInSeason(DEFAULT_SEASON, day(6, 15))).toBe(false);
  });

  it("keeps working when the window crosses the new year", () => {
    const window = { from: "12-24", to: "01-02" };
    expect(isInSeason(window, day(12, 31))).toBe(true);
    expect(isInSeason(window, day(1, 1))).toBe(true);
    expect(isInSeason(window, day(12, 23))).toBe(false);
    expect(isInSeason(window, day(1, 3))).toBe(false);
  });

  it("supports windows inside a single month", () => {
    const window = { from: "03-10", to: "03-20" };
    expect(isInSeason(window, day(3, 10))).toBe(true);
    expect(isInSeason(window, day(3, 20))).toBe(true);
    expect(isInSeason(window, day(3, 21))).toBe(false);
    expect(isInSeason(window, day(4, 1))).toBe(false);
  });

  it("treats season: false as always in season", () => {
    expect(isInSeason(false, day(7, 15))).toBe(true);
  });

  it("rejects windows that are not MM-DD", () => {
    expect(() => isInSeason({ from: "12/01", to: "01-06" }, day(12, 25))).toThrow(RangeError);
    expect(() => isInSeason({ from: "12-01", to: "1-6" }, day(12, 25))).toThrow(RangeError);
  });

  it("rejects impossible months and days", () => {
    expect(() => isInSeason({ from: "13-01", to: "01-06" }, day(12, 25))).toThrow(RangeError);
    expect(() => isInSeason({ from: "12-00", to: "01-06" }, day(12, 25))).toThrow(RangeError);
  });
});
