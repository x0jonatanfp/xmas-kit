export interface SeasonWindow {
  from: string;
  to: string;
}

export const DEFAULT_SEASON: SeasonWindow = { from: "12-01", to: "01-06" };

const MONTH_DAY = /^\d{2}-\d{2}$/;

function parseMonthDay(value: string, field: string): number {
  if (!MONTH_DAY.test(value)) {
    throw new RangeError(`season.${field} must look like MM-DD, received "${value}"`);
  }
  const month = Number(value.slice(0, 2));
  const day = Number(value.slice(3, 5));
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    throw new RangeError(`season.${field} is not a calendar month and day: "${value}"`);
  }
  return month * 100 + day;
}

export function isInSeason(window: false | SeasonWindow, date: Date = new Date()): boolean {
  if (window === false) {
    return true;
  }
  const start = parseMonthDay(window.from, "from");
  const end = parseMonthDay(window.to, "to");
  const today = (date.getMonth() + 1) * 100 + date.getDate();
  return start <= end ? today >= start && today <= end : today >= start || today <= end;
}
