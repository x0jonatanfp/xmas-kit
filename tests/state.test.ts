import { DEFAULT_STORAGE_KEY, createState, readLocalStorage, type StorageLike } from "../src/state";

function memoryStorage(initial: Record<string, string> = {}): StorageLike & { values: Map<string, string> } {
  const values = new Map(Object.entries(initial));
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
}

afterEach(() => {
  document.documentElement.removeAttribute("data-xmas");
});

describe("createState", () => {
  it("is enabled by default", () => {
    const state = createState(DEFAULT_STORAGE_KEY, memoryStorage());
    expect(state.read()).toBe(true);
  });

  it("reads a stored off value", () => {
    const state = createState(DEFAULT_STORAGE_KEY, memoryStorage({ "xmas-kit:enabled": "off" }));
    expect(state.read()).toBe(false);
  });

  it("persists the value it writes", () => {
    const storage = memoryStorage();
    const state = createState("custom-key", storage);

    state.write(false);
    expect(storage.values.get("custom-key")).toBe("off");
    expect(state.read()).toBe(false);

    state.write(true);
    expect(storage.values.get("custom-key")).toBe("on");
    expect(state.read()).toBe(true);
  });

  it("survives a storage that throws", () => {
    const storage: StorageLike = {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("denied");
      },
    };
    const state = createState(DEFAULT_STORAGE_KEY, storage);

    expect(state.read()).toBe(true);
    expect(() => state.write(false)).not.toThrow();
  });

  it("survives a missing storage", () => {
    const state = createState(DEFAULT_STORAGE_KEY, null);

    expect(state.read()).toBe(true);
    expect(() => state.write(false)).not.toThrow();
  });

  it("returns null when the browser has no usable localStorage", () => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get() {
        throw new Error("denied");
      },
    });

    expect(readLocalStorage()).toBeNull();

    if (descriptor) {
      Object.defineProperty(globalThis, "localStorage", descriptor);
    }
  });

  it("paints the state on the html element", () => {
    const state = createState(DEFAULT_STORAGE_KEY, null);

    state.paint(true);
    expect(document.documentElement.getAttribute("data-xmas")).toBe("on");

    state.paint(false);
    expect(document.documentElement.getAttribute("data-xmas")).toBe("off");
  });

  it("removes the attribute again when it did not exist before", () => {
    const state = createState(DEFAULT_STORAGE_KEY, null);

    state.paint(true);
    state.reset();

    expect(document.documentElement.hasAttribute("data-xmas")).toBe(false);
  });

  it("restores an attribute it found", () => {
    document.documentElement.setAttribute("data-xmas", "legacy");
    const state = createState(DEFAULT_STORAGE_KEY, null);

    state.paint(true);
    state.reset();

    expect(document.documentElement.getAttribute("data-xmas")).toBe("legacy");
  });
});
