import type { StorageLike } from "../state";

export interface AccumulateOptions {
  minutes?: number;
}

export interface Accumulation {
  mount(): void;
  unmount(): void;
}

export const DEFAULT_ACCUMULATE_MINUTES = 5;
export const FRESH_SNOW_LEVEL = 0.3;
export const SNOW_LEVEL_PROPERTY = "--xmas-snow-level";
export const SNOW_LEVEL_STEPS = 20;
export const VISIT_LIMIT_MS = 12 * 60 * 60 * 1000;

const MINUTE_MS = 60 * 1000;
const PRECISION = 1000;

export function snowLevel(elapsedMs: number, durationMs: number): number {
  const share = durationMs > 0 ? Math.min(1, Math.max(0, elapsedMs / durationMs)) : 1;
  return Math.round((FRESH_SNOW_LEVEL + (1 - FRESH_SNOW_LEVEL) * share) * PRECISION) / PRECISION;
}

function visitStart(storageKey: string, storage: StorageLike | null, now: number): number {
  try {
    const stored = Number(storage?.getItem(storageKey) ?? Number.NaN);
    if (stored <= now && now - stored < VISIT_LIMIT_MS) {
      return stored;
    }
    storage?.setItem(storageKey, String(now));
  } catch {}
  return now;
}

export function createAccumulation(
  options: AccumulateOptions,
  storageKey: string,
  storage: StorageLike | null,
): Accumulation {
  const duration = (options.minutes ?? DEFAULT_ACCUMULATE_MINUTES) * MINUTE_MS;
  const root = document.documentElement;
  let start: number | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;

  const stopTimer = () => {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  };

  const settle = (since: number) => {
    const level = snowLevel(Date.now() - since, duration);
    root.style.setProperty(SNOW_LEVEL_PROPERTY, String(level));
    if (level === 1) {
      stopTimer();
    }
  };

  return {
    mount() {
      if (timer !== null) {
        return;
      }
      const since = start ?? visitStart(storageKey, storage, Date.now());
      start = since;
      timer = setInterval(() => settle(since), duration / SNOW_LEVEL_STEPS);
      settle(since);
    },

    unmount() {
      stopTimer();
      root.style.removeProperty(SNOW_LEVEL_PROPERTY);
      if (root.getAttribute("style") === "") {
        root.removeAttribute("style");
      }
    },
  };
}
