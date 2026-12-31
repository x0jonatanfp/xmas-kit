export type StorageLike = Pick<Storage, "getItem" | "setItem">;

export interface KitState {
  read(): boolean;
  write(enabled: boolean): void;
  paint(enabled: boolean): void;
  reset(): void;
}

export const DEFAULT_STORAGE_KEY = "xmas-kit:enabled";

const ON = "on";
const OFF = "off";
const ATTRIBUTE = "data-xmas";

function readStorage(name: "localStorage" | "sessionStorage"): StorageLike | null {
  try {
    return globalThis[name] ?? null;
  } catch {
    return null;
  }
}

export function readLocalStorage(): StorageLike | null {
  return readStorage("localStorage");
}

export function readSessionStorage(): StorageLike | null {
  return readStorage("sessionStorage");
}

export function createState(storageKey: string, storage: StorageLike | null): KitState {
  let previousAttribute: string | null | undefined;

  const setAttribute = (value: string | null) => {
    const root = document.documentElement;
    if (value === null) {
      root.removeAttribute(ATTRIBUTE);
      return;
    }
    root.setAttribute(ATTRIBUTE, value);
  };

  return {
    read() {
      if (!storage) {
        return true;
      }
      try {
        return storage.getItem(storageKey) !== OFF;
      } catch {
        return true;
      }
    },

    write(enabled) {
      if (!storage) {
        return;
      }
      try {
        storage.setItem(storageKey, enabled ? ON : OFF);
      } catch {}
    },

    paint(enabled) {
      if (previousAttribute === undefined) {
        previousAttribute = document.documentElement.getAttribute(ATTRIBUTE);
      }
      setAttribute(enabled ? ON : OFF);
    },

    reset() {
      if (previousAttribute === undefined) {
        return;
      }
      setAttribute(previousAttribute);
      previousAttribute = undefined;
    },
  };
}
