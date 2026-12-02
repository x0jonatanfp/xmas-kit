export const HAT_VIEWBOX_WIDTH = 64;
export const HAT_VIEWBOX_HEIGHT = 56;
export const HAT_VIEWBOX = `0 0 ${HAT_VIEWBOX_WIDTH} ${HAT_VIEWBOX_HEIGHT}`;
export const HAT_ASPECT = HAT_VIEWBOX_HEIGHT / HAT_VIEWBOX_WIDTH;
export const HAT_ANCHOR = { x: 28, y: 50 };

export const HAT_BODY_PATH =
  "M 9 45 C 9 28 18 12 33 9 C 43 7 52 12 57 22 C 50 25 46 30 44 37 C 45 40 46 43 47 45 Z";
export const HAT_FOLD_PATH =
  "M 57 22 C 52 19 46 19 43 24 C 41 28 42 33 44 37 C 46 30 50 25 57 22 Z";
export const HAT_BRIM_PATH = "M 10.5 44 Q 28 50 45.5 44";
export const HAT_BRIM_WIDTH = 9;
export const HAT_BRIM_LIGHT_PATH = "M 10.5 42.8 Q 28 48.6 45.5 42.8";
export const HAT_BRIM_LIGHT_WIDTH = 6.6;
export const HAT_POMPOM = { cx: 57, cy: 26, r: 5.5 };
export const HAT_POMPOM_LIGHT = { cx: 56.2, cy: 25.2, r: 4.4 };

export const HAT_SHADOW_COLOR = "#0b1020";
export const HAT_FOLD_OPACITY = 0.3;
export const HAT_TRIM_SHADOW_OPACITY = 0.16;

export const DEFAULT_HAT_BODY_COLOR = "#d93f45";
export const DEFAULT_HAT_TRIM_COLOR = "#f3f5f9";
