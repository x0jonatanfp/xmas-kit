import { prefersReducedMotion, watchReducedMotion } from "./motion";
import { createAccumulation, type AccumulateOptions } from "./modules/accumulation";
import { createCapsDecoration, type CapsOptions } from "./modules/caps";
import { createHatDecoration, type HatOptions } from "./modules/hat";
import { createLightsDecoration, type LightsOptions } from "./modules/lights";
import { createSnowDecoration, type SnowOptions } from "./modules/snow";
import { createToggleDecoration, type ToggleOptions } from "./modules/toggle";
import { DEFAULT_TREE_MIN_VIEWPORT_WIDTH, createTreeDecoration, type TreeOptions } from "./modules/tree";
import { DEFAULT_SEASON, isInSeason, type SeasonWindow } from "./season";
import { DEFAULT_STORAGE_KEY, createState, readLocalStorage, readSessionStorage } from "./state";
import { insertStyles } from "./styles";

export interface XmasKitOptions {
  snow?: boolean | SnowOptions;
  caps?: boolean | CapsOptions;
  lights?: boolean | LightsOptions | LightsOptions[];
  tree?: boolean | TreeOptions;
  hat?: boolean | HatOptions;
  toggle?: boolean | ToggleOptions;
  accumulate?: boolean | AccumulateOptions;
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

interface Decoration {
  mount(): void;
  unmount(): void;
}

interface Slot {
  decoration: Decoration | null;
  motionSensitive: boolean;
  active: boolean;
}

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

function createLights(lights: XmasKitOptions["lights"]): Decoration[] {
  if (lights === false) {
    return [];
  }
  if (Array.isArray(lights)) {
    return lights.map((each) => createLightsDecoration(each, { onlyOnTarget: true }));
  }
  return [createLightsDecoration(typeof lights === "object" ? lights : {})];
}

function createKit(options: XmasKitOptions): XmasKit {
  const storageKey = options.storageKey ?? DEFAULT_STORAGE_KEY;
  const state = createState(storageKey, readLocalStorage());
  const listeners = new Set<ChangeListener>();
  const snow =
    options.snow === false
      ? null
      : createSnowDecoration(typeof options.snow === "object" ? options.snow : {});
  const caps =
    options.caps === false
      ? null
      : createCapsDecoration(typeof options.caps === "object" ? options.caps : {});
  const lights = createLights(options.lights);
  const treeOptions = typeof options.tree === "object" ? options.tree : {};
  const tree = options.tree === false ? null : createTreeDecoration(treeOptions, caps?.selector);
  const hat =
    options.hat === false
      ? null
      : createHatDecoration(typeof options.hat === "object" ? options.hat : {});
  const toggle =
    options.toggle === false
      ? null
      : createToggleDecoration(
          typeof options.toggle === "object" ? options.toggle : {},
          () => kit.toggle(),
        );
  const accumulation = options.accumulate
    ? createAccumulation(
        typeof options.accumulate === "object" ? options.accumulate : {},
        `${storageKey}:snow-since`,
        readSessionStorage(),
      )
    : null;
  const style = insertStyles({
    treeMinViewportWidth: tree
      ? (treeOptions.minViewportWidth ?? DEFAULT_TREE_MIN_VIEWPORT_WIDTH)
      : undefined,
  });

  const slots: Slot[] = [
    { decoration: accumulation, motionSensitive: true, active: false },
    { decoration: caps, motionSensitive: false, active: false },
    ...lights.map((decoration) => ({ decoration, motionSensitive: false, active: false })),
    { decoration: tree, motionSensitive: false, active: false },
    { decoration: hat, motionSensitive: false, active: false },
    { decoration: snow, motionSensitive: true, active: false },
  ];

  let enabled = state.read();
  let destroyed = false;

  const syncLayers = () => {
    if (destroyed) {
      return;
    }
    for (const slot of slots) {
      if (!slot.decoration) {
        continue;
      }
      const shouldMount = enabled && (!slot.motionSensitive || !prefersReducedMotion());
      if (shouldMount === slot.active) {
        continue;
      }
      if (shouldMount) {
        slot.decoration.mount();
      } else {
        slot.decoration.unmount();
      }
      slot.active = shouldMount;
    }
  };

  const stopWatchingMotion = watchReducedMotion(() => syncLayers());

  const setEnabled = (next: boolean) => {
    if (destroyed || enabled === next) {
      return;
    }
    enabled = next;
    if (enabled) {
      accumulation?.restart();
    }
    state.write(enabled);
    state.paint(enabled);
    syncLayers();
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
      for (const slot of slots) {
        slot.decoration?.unmount();
        slot.active = false;
      }
      toggle?.unmount();
      style.remove();
      state.reset();
      listeners.clear();
    },
  };

  state.paint(enabled);
  toggle?.mount();
  toggle?.setPressed(enabled);
  syncLayers();

  return kit;
}
