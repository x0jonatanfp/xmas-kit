import type { StorageLike } from "../state";

export interface AccumulateOptions {
  seconds?: number;
}

export interface Accumulation {
  mount(): void;
  unmount(): void;
  restart(): void;
}

export const DEFAULT_ACCUMULATE_SECONDS = 20;
export const SNOW_SHARE_PROPERTY = "--xmas-snow-share";
export const SNOW_SHARE_STEPS = 20;
export const VISIT_LIMIT_MS = 12 * 60 * 60 * 1000;

const SECOND_MS = 1000;
const PRECISION = 1000;

export function snowShare(elapsedMs: number, durationMs: number): number {
  const share = durationMs > 0 ? Math.min(1, Math.max(0, elapsedMs / durationMs)) : 1;
  return Math.round(share * PRECISION) / PRECISION;
}

function reloadTime(): number {
  const [navigation] = globalThis.performance?.getEntriesByType?.("navigation") ?? [];
  const reloaded = (navigation as PerformanceNavigationTiming | undefined)?.type === "reload";
  return reloaded ? performance.timeOrigin : 0;
}

function remember(storageKey: string, storage: StorageLike | null, start: number): void {
  try {
    storage?.setItem(storageKey, String(start));
  } catch {}
}

function visitStart(storageKey: string, storage: StorageLike | null, now: number): number {
  try {
    const stored = Number(storage?.getItem(storageKey) ?? Number.NaN);
    if (stored <= now && now - stored < VISIT_LIMIT_MS && stored >= reloadTime()) {
      return stored;
    }
  } catch {}
  remember(storageKey, storage, now);
  return now;
}

export function createAccumulation(
  options: AccumulateOptions,
  storageKey: string,
  storage: StorageLike | null,
): Accumulation {
  const duration = (options.seconds ?? DEFAULT_ACCUMULATE_SECONDS) * SECOND_MS;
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
    const share = snowShare(Date.now() - since, duration);
    root.style.setProperty(SNOW_SHARE_PROPERTY, String(share));
    if (share === 1) {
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
      timer = setInterval(() => settle(since), duration / SNOW_SHARE_STEPS);
      settle(since);
    },

    unmount() {
      stopTimer();
      root.style.removeProperty(SNOW_SHARE_PROPERTY);
      if (root.getAttribute("style") === "") {
        root.removeAttribute("style");
      }
    },

    restart() {
      start = Date.now();
      remember(storageKey, storage, start);
    },
  };
}
