import { prefersReducedMotion, watchReducedMotion } from "./motion";
import { createCapsDecoration, type CapsOptions } from "./modules/caps";
import { createSnowDecoration, type SnowOptions } from "./modules/snow";
import { createToggleDecoration, type ToggleOptions } from "./modules/toggle";
import { DEFAULT_SEASON, isInSeason, type SeasonWindow } from "./season";
import { DEFAULT_STORAGE_KEY, createState, readLocalStorage } from "./state";
import { insertStyles } from "./styles";

export interface XmasKitOptions {
  snow?: boolean | SnowOptions;
  caps?: boolean | CapsOptions;
  toggle?: boolean | ToggleOptions;
  season?: false | SeasonWindow;
  storageKey?: string;
}

export interface XmasKit {
  enable(): void;
  disable(): void;
  toggle(): void;
  isEnabled(): boolean;
  inSeason(): boolean;
  on(event: "change", listener: (enabled: boolean) => void): () => void;
  destroy(): void;
}

export type ChangeListener = (enabled: boolean) => void;

function hasDom(): boolean {
  return typeof window !== "undefined" && typeof document !== "undefined";
}

function createInertKit(inSeason: boolean): XmasKit {
  return {
    enable() {},
    disable() {},
    toggle() {},
    isEnabled: () => false,
    inSeason: () => inSeason,
    on: () => () => {},
    destroy() {},
  };
}

export function init(options: XmasKitOptions = {}): XmasKit {
  if (!hasDom()) {
    return createInertKit(false);
  }
  if (!isInSeason(options.season ?? DEFAULT_SEASON)) {
    return createInertKit(false);
  }
  return createKit(options);
}

function createKit(options: XmasKitOptions): XmasKit {
  const state = createState(options.storageKey ?? DEFAULT_STORAGE_KEY, readLocalStorage());
  const listeners = new Set<ChangeListener>();
  const snow =
    options.snow === false
      ? null
      : createSnowDecoration(typeof options.snow === "object" ? options.snow : {});
  const caps =
    options.caps === false
      ? null
      : createCapsDecoration(typeof options.caps === "object" ? options.caps : {});
  const toggle =
    options.toggle === false
      ? null
      : createToggleDecoration(
          typeof options.toggle === "object" ? options.toggle : {},
          () => kit.toggle(),
        );
  const style = insertStyles();

  let enabled = state.read();
  let snowMounted = false;
  let capsMounted = false;
  let destroyed = false;

  const syncSnow = () => {
    if (!snow || destroyed) {
      return;
    }
    const shouldMount = enabled && !prefersReducedMotion();
    if (shouldMount === snowMounted) {
      return;
    }
    if (shouldMount) {
      snow.mount();
    } else {
      snow.unmount();
    }
    snowMounted = shouldMount;
  };

  const syncCaps = () => {
    if (!caps || destroyed) {
      return;
    }
    const shouldMount = enabled;
    if (shouldMount === capsMounted) {
      return;
    }
    if (shouldMount) {
      caps.mount();
    } else {
      caps.unmount();
    }
    capsMounted = shouldMount;
  };

  const stopWatchingMotion = watchReducedMotion(() => syncSnow());

  const setEnabled = (next: boolean) => {
    if (destroyed || enabled === next) {
      return;
    }
    enabled = next;
    state.write(enabled);
    state.paint(enabled);
    syncSnow();
    syncCaps();
    toggle?.setPressed(enabled);
    for (const listener of [...listeners]) {
      listener(enabled);
    }
  };

  const kit: XmasKit = {
    enable() {
      setEnabled(true);
    },
    disable() {
      setEnabled(false);
    },
    toggle() {
      setEnabled(!enabled);
    },
    isEnabled: () => !destroyed && enabled,
    inSeason: () => true,
    on(_event, listener) {
      if (destroyed) {
        return () => {};
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    destroy() {
      if (destroyed) {
        return;
      }
      destroyed = true;
      stopWatchingMotion();
      snow?.unmount();
      snowMounted = false;
      caps?.unmount();
      capsMounted = false;
      toggle?.unmount();
      style.remove();
      state.reset();
      listeners.clear();
    },
  };

  state.paint(enabled);
  toggle?.mount();
  toggle?.setPressed(enabled);
  syncSnow();
  syncCaps();

  return kit;
}
