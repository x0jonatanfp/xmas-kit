export interface GradientStop {
  offset: number;
  opacity: number;
}

export const BULB_SOCKET_PATH = "M -1.7 -1.2 H 1.7 L 2.1 2.6 H -2.1 Z";
export const BULB_GLASS_PATH =
  "M -2.1 2.6 C -4.3 4.6 -4.4 8 -2.2 10.3 Q 0 12.4 2.2 10.3 C 4.4 8 4.3 4.6 2.1 2.6 Z";
export const BULB_GLINT_PATH = "M -1.9 4.4 C -2.7 5.6 -2.6 7.4 -1.7 8.3 C -1.3 7.1 -1.2 5.4 -1.9 4.4 Z";
export const BULB_SHORT_GLASS_PATH =
  "M -2.1 2.6 C -4.7 4.1 -4.85 7.3 -2.5 9.1 Q 0 10.6 2.5 9.1 C 4.85 7.3 4.7 4.1 2.1 2.6 Z";
export const BULB_SHORT_GLINT_PATH =
  "M -2.1 4 C -2.9 5 -2.8 6.7 -1.9 7.4 C -1.5 6.5 -1.4 4.9 -2.1 4 Z";
export const BULB_GLINT_COLOR = "#ffffff";
export const BULB_GLINT_OPACITY = 0.55;

export const BULB_GLOW = { cy: 7.4, rx: 11, ry: 12.5 };
export const BULB_GLOW_STOPS: GradientStop[] = [
  { offset: 0, opacity: 0.5 },
  { offset: 0.32, opacity: 0.2 },
  { offset: 1, opacity: 0 },
];

export const BULB_GLASS_CENTER = { cx: 0.42, cy: 0.5, r: 0.62 };
export const BULB_GLASS_LIGHT = 0.6;
export const BULB_GLASS_DEPTH = 0.22;
export const BULB_GLASS_LIGHT_COLOR = "#ffffff";
export const BULB_GLASS_DEPTH_COLOR = "#000000";

export const BULB_SOCKET_STOPS = [
  { offset: 0, color: "#2a3340" },
  { offset: 0.38, color: "#7d8ca0" },
  { offset: 1, color: "#232b36" },
] as const;

export const WIRE_WIDTH = 1.8;
export const WIRE_TWIST_WIDTH = 0.7;
export const WIRE_TWIST_DASH = "2.2 2.8";
export const WIRE_TWIST_COLOR = "#ffffff";
export const WIRE_TWIST_OPACITY = 0.2;
export const WIRE_SHADOW_OFFSET = 1.6;
export const WIRE_SHADOW_WIDTH = 2.6;
export const WIRE_SHADOW_COLOR = "#000000";
export const WIRE_SHADOW_OPACITY = 0.3;
export const HOOK_COLOR = "#2a3340";

export function hookPath(x: number, y: number): string {
  return `M ${x - 1.6} ${y - 1.5} h 3.2 v 2.4 a 1.6 1.6 0 0 1 -3.2 0 z`;
}
