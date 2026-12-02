import { positionRelative, type InlinePosition, type StyledElement } from "./element-layer";
import { createSiblingLayer, type SiblingLayer } from "./sibling-layer";

export interface AnchoredLayer {
  element: StyledElement;
  layer: HTMLDivElement;
  sibling: SiblingLayer | null;
}

export interface AnchoredLayersOptions {
  selector: string;
  build(element: StyledElement): HTMLDivElement;
  besideTarget(element: StyledElement): boolean;
  place(entry: AnchoredLayer): void;
  afterSync?(count: number): void;
}

export interface AnchoredLayers {
  mount(): void;
  unmount(): void;
}

interface Entry extends AnchoredLayer {
  placement: InlinePosition | null;
  container: Element | null;
}

export function placeLayer(entry: AnchoredLayer, x: number, y: number, width: number): void {
  entry.layer.style.width = `${width}px`;
  if (entry.sibling) {
    entry.sibling.place({ x, y, width });
    return;
  }
  entry.layer.style.left = `${x}px`;
  entry.layer.style.top = `${y}px`;
}

export function createAnchoredLayers(options: AnchoredLayersOptions): AnchoredLayers {
  const entries = new Map<Element, Entry>();
  let resizeObserver: ResizeObserver | null = null;
  let mutationObserver: MutationObserver | null = null;
  let frameId: number | null = null;
  let mounted = false;

  const releaseContainer = (entry: Entry) => {
    const container = entry.container;
    if (!container) {
      return;
    }
    entry.container = null;
    if ([...entries.values()].some((other) => other.container === container)) {
      return;
    }
    resizeObserver?.unobserve(container);
  };

  const watchContainer = (entry: Entry) => {
    const container = entry.sibling ? entry.layer.offsetParent : null;
    if (container === entry.container) {
      return;
    }
    releaseContainer(entry);
    entry.container = container;
    if (container) {
      resizeObserver?.observe(container);
    }
  };

  const draw = (entry: Entry) => {
    options.place(entry);
    watchContainer(entry);
  };

  const decorate = (element: StyledElement) => {
    const layer = options.build(element);
    const sibling = options.besideTarget(element)
      ? createSiblingLayer(element, layer, { after: true })
      : null;
    let placement: InlinePosition | null = null;
    if (!sibling) {
      placement = positionRelative(element);
      layer.style.position = "absolute";
      element.append(layer);
    }
    const entry: Entry = { element, layer, sibling, placement, container: null };
    entries.set(element, entry);
    resizeObserver?.observe(element);
    draw(entry);
  };

  const remove = (entry: Entry) => {
    entries.delete(entry.element);
    resizeObserver?.unobserve(entry.element);
    releaseContainer(entry);
    if (entry.sibling) {
      entry.sibling.remove();
    } else {
      entry.layer.remove();
    }
    entry.placement?.restore();
  };

  const sync = () => {
    const elements = Array.from(document.querySelectorAll<StyledElement>(options.selector));
    for (const element of elements) {
      if (!entries.has(element)) {
        decorate(element);
      }
    }
    for (const entry of [...entries.values()]) {
      if (!elements.includes(entry.element)) {
        remove(entry);
        continue;
      }
      draw(entry);
    }
    options.afterSync?.(entries.size);
  };

  const tick = () => {
    frameId = null;
    sync();
  };

  const schedule = () => {
    if (!mounted || frameId !== null) {
      return;
    }
    frameId = requestAnimationFrame(tick);
  };

  return {
    mount() {
      if (mounted) {
        return;
      }
      mounted = true;
      if (typeof ResizeObserver === "function") {
        resizeObserver = new ResizeObserver(() => schedule());
      }
      sync();
      window.addEventListener("resize", schedule);
      window.addEventListener("load", schedule);
      if (typeof MutationObserver !== "undefined") {
        mutationObserver = new MutationObserver(() => schedule());
        mutationObserver.observe(document.body ?? document.documentElement, {
          childList: true,
          subtree: true,
        });
      }
    },

    unmount() {
      if (!mounted) {
        return;
      }
      mounted = false;
      window.removeEventListener("resize", schedule);
      window.removeEventListener("load", schedule);
      if (frameId !== null) {
        cancelAnimationFrame(frameId);
        frameId = null;
      }
      resizeObserver?.disconnect();
      resizeObserver = null;
      mutationObserver?.disconnect();
      mutationObserver = null;
      for (const entry of [...entries.values()]) {
        remove(entry);
      }
      entries.clear();
    },
  };
}
