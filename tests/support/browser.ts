import { vi } from "vitest";

export interface FakeContext {
  fillStyle: string;
  globalAlpha: number;
  setTransform: ReturnType<typeof vi.fn>;
  clearRect: ReturnType<typeof vi.fn>;
  beginPath: ReturnType<typeof vi.fn>;
  arc: ReturnType<typeof vi.fn>;
  fill: ReturnType<typeof vi.fn>;
  strokeStyle: string;
  lineWidth: number;
  save: ReturnType<typeof vi.fn>;
  restore: ReturnType<typeof vi.fn>;
  translate: ReturnType<typeof vi.fn>;
  rotate: ReturnType<typeof vi.fn>;
  scale: ReturnType<typeof vi.fn>;
  moveTo: ReturnType<typeof vi.fn>;
  lineTo: ReturnType<typeof vi.fn>;
  stroke: ReturnType<typeof vi.fn>;
  drawImage: ReturnType<typeof vi.fn>;
}

export function createFakeContext(): FakeContext {
  return {
    fillStyle: "",
    globalAlpha: 1,
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    strokeStyle: "",
    lineWidth: 1,
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    scale: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    drawImage: vi.fn(),
  };
}

export interface CanvasControl {
  set(context: FakeContext | null): void;
}

export function stubCanvasContext(initial: FakeContext | null): CanvasControl {
  let current = initial;
  const prototype = HTMLCanvasElement.prototype as unknown as {
    getContext: (contextId: string) => FakeContext | null;
  };
  vi.spyOn(prototype, "getContext").mockImplementation(() => current);
  return {
    set(context) {
      current = context;
    },
  };
}

export interface FrameDriver {
  request: ReturnType<typeof vi.fn>;
  cancel: ReturnType<typeof vi.fn>;
  next(time: number): void;
  isWaiting(): boolean;
}

export function stubFrames(): FrameDriver {
  let waiting: FrameRequestCallback | null = null;
  let lastId = 0;

  const request = vi.fn((callback: FrameRequestCallback) => {
    waiting = callback;
    lastId += 1;
    return lastId;
  });
  const cancel = vi.fn(() => {
    waiting = null;
  });

  vi.stubGlobal("requestAnimationFrame", request);
  vi.stubGlobal("cancelAnimationFrame", cancel);

  return {
    request,
    cancel,
    next(time) {
      const callback = waiting;
      waiting = null;
      callback?.(time);
    },
    isWaiting: () => waiting !== null,
  };
}

export interface ResizeDriver {
  trigger(target: Element): void;
  observed(): Element[];
  disconnect: ReturnType<typeof vi.fn>;
}

export function stubResizeObserver(): ResizeDriver {
  const targets = new Set<Element>();
  const callbacks = new Set<ResizeObserverCallback>();
  const disconnect = vi.fn(() => targets.clear());

  class FakeResizeObserver {
    constructor(callback: ResizeObserverCallback) {
      callbacks.add(callback);
    }
    observe(target: Element) {
      targets.add(target);
    }
    unobserve(target: Element) {
      targets.delete(target);
    }
    disconnect() {
      disconnect();
    }
  }

  vi.stubGlobal("ResizeObserver", FakeResizeObserver);

  return {
    trigger(target) {
      const entry = { target } as ResizeObserverEntry;
      for (const callback of [...callbacks]) {
        callback([entry], {} as ResizeObserver);
      }
    },
    observed: () => [...targets],
    disconnect,
  };
}

export interface RectInit {
  left?: number;
  top?: number;
  width?: number;
  height?: number;
}

export function stubRect(element: Element, rect: RectInit): void {
  const left = rect.left ?? 0;
  const top = rect.top ?? 0;
  const width = rect.width ?? 0;
  const height = rect.height ?? 0;
  const box = {
    left,
    top,
    width,
    height,
    x: left,
    y: top,
    right: left + width,
    bottom: top + height,
    toJSON: () => box,
  } as DOMRect;
  Object.defineProperty(element, "getBoundingClientRect", {
    configurable: true,
    value: () => box,
  });
}

export interface ContainerInit {
  clientLeft?: number;
  clientTop?: number;
  scrollLeft?: number;
  scrollTop?: number;
}

export function stubContainer(element: Element, container: ContainerInit): void {
  const values = {
    clientLeft: container.clientLeft ?? 0,
    clientTop: container.clientTop ?? 0,
    scrollLeft: container.scrollLeft ?? 0,
    scrollTop: container.scrollTop ?? 0,
  };
  for (const [key, value] of Object.entries(values)) {
    Object.defineProperty(element, key, { configurable: true, value });
  }
}

export function stubOffsetParent(): void {
  Object.defineProperty(HTMLElement.prototype, "offsetParent", {
    configurable: true,
    get(this: HTMLElement) {
      return this.parentElement;
    },
  });
}

export function restoreOffsetParent(): void {
  Object.defineProperty(HTMLElement.prototype, "offsetParent", {
    configurable: true,
    get: () => null,
  });
}

export interface MotionControl {
  setReduced(value: boolean): void;
}

export function stubMatchMedia(reduced: boolean): MotionControl {
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  let matches = reduced;

  const query = {
    get matches() {
      return matches;
    },
    media: "(prefers-reduced-motion: reduce)",
    onchange: null,
    addEventListener(_type: string, listener: (event: MediaQueryListEvent) => void) {
      listeners.add(listener);
    },
    removeEventListener(_type: string, listener: (event: MediaQueryListEvent) => void) {
      listeners.delete(listener);
    },
    dispatchEvent: () => true,
  };

  vi.stubGlobal("matchMedia", vi.fn(() => query));

  return {
    setReduced(value) {
      matches = value;
      for (const listener of [...listeners]) {
        listener({ matches: value } as MediaQueryListEvent);
      }
    },
  };
}
