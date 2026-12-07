export const TREE_VIEWBOX_WIDTH = 64;
export const TREE_VIEWBOX_HEIGHT = 84;
export const TREE_VIEWBOX = `0 0 ${TREE_VIEWBOX_WIDTH} ${TREE_VIEWBOX_HEIGHT}`;
export const TREE_ASPECT = TREE_VIEWBOX_HEIGHT / TREE_VIEWBOX_WIDTH;

export interface TreeTier {
  body: string;
  shade: string;
  rim: string;
}

export const TREE_TIERS: TreeTier[] = [
  {
    body: "M32 8 L45 31 Q41 27.8 38.5 31.5 Q35.2 27.8 32 31.5 Q28.8 27.8 25.5 31.5 Q23 27.8 19 31 Z",
    shade: "M32 8 L45 31 Q41 27.8 38.5 31.5 Q35.2 27.8 32 31.5 Z",
    rim: "M19 31 Q23 27.8 25.5 31.5 Q28.8 27.8 32 31.5 Q35.2 27.8 38.5 31.5 Q41 27.8 45 31",
  },
  {
    body: "M32 20 L53 51 Q47.5 47.6 43.5 51.5 Q39.8 47.6 36 51.5 Q32 47.6 28 51.5 Q24.2 47.6 20.5 51.5 Q16.5 47.6 11 51 Z",
    shade: "M32 20 L53 51 Q47.5 47.6 43.5 51.5 Q39.8 47.6 36 51.5 Q32 47.6 32 51.5 Z",
    rim: "M11 51 Q16.5 47.6 20.5 51.5 Q24.2 47.6 28 51.5 Q32 47.6 36 51.5 Q39.8 47.6 43.5 51.5 Q47.5 47.6 53 51",
  },
  {
    body: "M32 38 L61 72 Q55 68.6 50 72.5 Q45.5 68.6 41 72.5 Q36.5 68.6 32 72.5 Q27.5 68.6 23 72.5 Q18.5 68.6 14 72.5 Q9 68.6 3 72 Z",
    shade: "M32 38 L61 72 Q55 68.6 50 72.5 Q45.5 68.6 41 72.5 Q36.5 68.6 32 72.5 Z",
    rim: "M3 72 Q9 68.6 14 72.5 Q18.5 68.6 23 72.5 Q27.5 68.6 32 72.5 Q36.5 68.6 41 72.5 Q45.5 68.6 50 72.5 Q55 68.6 61 72",
  },
];

export const TREE_RIM_WIDTH = 2.4;
export const TREE_SHADE_COLOR = "#0f2a1f";
export const TREE_SHADE_OPACITY = 0.18;

export const TREE_TRUNK_PATH = "M28.5 69 H35.5 V79 H28.5 Z";
export const TREE_TOP_SNOW_PATH = "M32 8 L35.4 14 Q33.6 13.2 32 14.6 Q30.2 13 28.6 14 Z";
export const TREE_DRIP_PATHS = [
  "M27.4 31 Q28.1 33.2 28.8 31 Z",
  "M30.6 51 Q31.4 53.8 32.2 51 Z",
  "M24.6 72 Q25.4 75.4 26.2 72 Z",
  "M44.2 72 Q45 74.6 45.8 72 Z",
];
export const TREE_GROUND_PATH = "M12 84 Q13.5 78.6 23 78 Q32 76.6 41 78 Q50.5 78.6 52 84 Z";
export const TREE_STAR_PATH =
  "M32 2.6 L33.15 5.62 L36.37 5.78 L33.85 7.8 L34.7 10.92 L32 9.15 L29.3 10.92 L30.15 7.8 L27.63 5.78 L30.85 5.62 Z";

export interface TreeSpot {
  x: number;
  y: number;
}

export const TREE_BAUBLES: TreeSpot[] = [
  { x: 38.5, y: 37.5 },
  { x: 26, y: 46.5 },
  { x: 42, y: 57 },
  { x: 21, y: 66 },
];
export const TREE_BAUBLE_RADIUS = 2.2;
export const TREE_BAUBLE_SHINE = { dx: -0.7, dy: -0.7, r: 0.7, opacity: 0.6 };

export const TREE_LIGHTS = [
  { x: 35.5, y: 24, row: 0 },
  { x: 30.5, y: 37, row: 1 },
  { x: 24.5, y: 41, row: 1 },
  { x: 40, y: 44.5, row: 1 },
  { x: 31, y: 60, row: 2 },
  { x: 16, y: 63, row: 2 },
  { x: 47, y: 64.5, row: 2 },
];
export const TREE_LIGHT_CORE_RADIUS = 1.5;
export const TREE_LIGHT_HALO = { r: 2.8, opacity: 0.22 };

export const DEFAULT_TREE_FOLIAGE = ["#3fa66e", "#2e8a5a", "#21704a"] as const;
export const DEFAULT_TREE_SNOW_COLOR = "#f4f8ff";
export const DEFAULT_TREE_STAR_COLOR = "#f6cf6a";
export const DEFAULT_TREE_LIGHT_COLOR = "#ffe6a7";
export const DEFAULT_TREE_TRUNK_COLOR = "#5a3d2b";
export const DEFAULT_TREE_BAUBLE_COLORS = ["#f0b24a", "#e8574c", "#e8574c", "#8fc3ef"] as const;
