export const TREE_VIEWBOX = "0 0 100 130";
export const TREE_ASPECT = 1.3;

export const TREE_TRUNK_PATH = "M 45 100 h 10 v 22 h -10 z";
export const TREE_TRUNK_COLOR = "#6b4a30";

export const TREE_TIER_PATHS = [
  "M 50 12 L 66 46 Q 60.5 42 55 46 Q 50 50 44 46 Q 38.5 42 34 46 Z",
  "M 50 28 L 77 76 Q 68 71 59 76 Q 50 81 41 76 Q 32 71 23 76 Z",
  "M 50 52 L 88 106 Q 76 100 63 106 Q 50 112 37 106 Q 24 100 12 106 Z",
];
export const TREE_TIER_COLORS = ["#3f9f6b", "#2f8659", "#246d48"];

export const TREE_STAR_PATH =
  "M 50 0.5 L 52.1 6.1 L 58.1 6.4 L 53.4 10.1 L 55 15.9 L 50 12.6 L 45 15.9 L 46.6 10.1 L 41.9 6.4 L 47.9 6.1 Z";
export const TREE_STAR_COLOR = "#f3c969";

export const TREE_SNOW_COLOR = "#f4f8ff";

export interface TreeDrift {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

export const TREE_SNOW: TreeDrift[] = [
  { cx: 38, cy: 45.5, rx: 4, ry: 1.7 },
  { cx: 50, cy: 48, rx: 5, ry: 2 },
  { cx: 61, cy: 45.5, rx: 3.8, ry: 1.6 },
  { cx: 30, cy: 75, rx: 4.4, ry: 1.8 },
  { cx: 45, cy: 78, rx: 5.5, ry: 2.1 },
  { cx: 64, cy: 75, rx: 4.2, ry: 1.7 },
  { cx: 72, cy: 73.5, rx: 3.2, ry: 1.4 },
  { cx: 20, cy: 105, rx: 4.6, ry: 1.8 },
  { cx: 35, cy: 108.5, rx: 5.6, ry: 2.2 },
  { cx: 52, cy: 109, rx: 5.6, ry: 2.2 },
  { cx: 70, cy: 105.5, rx: 4.8, ry: 1.9 },
  { cx: 80, cy: 103.5, rx: 3.4, ry: 1.5 },
];

export interface TreeOrnament {
  x: number;
  y: number;
  color: string;
}

export const TREE_ORNAMENTS: TreeOrnament[] = [
  { x: 57, y: 60, color: "#e05a4f" },
  { x: 42, y: 72, color: "#f0b24a" },
  { x: 63, y: 92, color: "#9fc4e8" },
  { x: 37, y: 97, color: "#e05a4f" },
  { x: 52, y: 88, color: "#f0b24a" },
];

export interface TreeLight {
  x: number;
  y: number;
}

export const TREE_LIGHT_COLOR = "#ffe6a7";

export const TREE_LIGHTS: TreeLight[] = [
  { x: 50, y: 42 },
  { x: 44, y: 52 },
  { x: 56, y: 52 },
  { x: 39, y: 63 },
  { x: 61, y: 63 },
  { x: 33, y: 74 },
  { x: 67, y: 74 },
  { x: 46, y: 84 },
  { x: 54, y: 84 },
  { x: 29, y: 97 },
  { x: 71, y: 97 },
  { x: 50, y: 101 },
];
