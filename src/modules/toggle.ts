import { SNOWFLAKE_ICON } from "../svg/snowflake";

export interface ToggleOptions {
  position?: "bottom-left" | "bottom-right";
  label?: string;
  zIndex?: number;
}

export interface ToggleDecoration {
  mount(): void;
  unmount(): void;
  setPressed(pressed: boolean): void;
}

export const DEFAULT_TOGGLE_LABEL = "Christmas decorations";
export const DEFAULT_TOGGLE_Z_INDEX = 9999;

export function createToggleDecoration(
  options: ToggleOptions,
  onToggle: () => void,
): ToggleDecoration {
  const position = options.position === "bottom-right" ? "right" : "left";
  const label = options.label?.trim() || DEFAULT_TOGGLE_LABEL;
  const zIndex = options.zIndex ?? DEFAULT_TOGGLE_Z_INDEX;

  let button: HTMLButtonElement | null = null;
  let pressed = true;

  const handleClick = () => onToggle();

  return {
    mount() {
      if (button) {
        return;
      }
      const element = document.createElement("button");
      element.type = "button";
      element.className = `xmas-toggle xmas-toggle--${position}`;
      element.style.zIndex = String(zIndex);
      element.setAttribute("aria-label", label);
      element.setAttribute("aria-pressed", String(pressed));
      element.innerHTML = SNOWFLAKE_ICON;
      element.addEventListener("click", handleClick);
      (document.body ?? document.documentElement).append(element);
      button = element;
    },

    unmount() {
      if (!button) {
        return;
      }
      button.removeEventListener("click", handleClick);
      button.remove();
      button = null;
    },

    setPressed(value) {
      pressed = value;
      button?.setAttribute("aria-pressed", String(value));
    },
  };
}
