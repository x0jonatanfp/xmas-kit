export interface BulbHalo {
  cy: number;
  r: number;
  opacity: number;
}

export const BULB_CAP_PATH = "M -2.2 -1.6 h 4.4 v 2.6 h -4.4 z";
export const BULB_GLASS_PATH = "M -2.9 1 C -4 4.6 -2.7 7.6 0 7.6 C 2.7 7.6 4 4.6 2.9 1 Z";
export const BULB_SHINE_PATH = "M -1.8 2.4 C -2.4 3.3 -2.2 4.3 -1.7 4.6 C -1.1 4.3 -1 3.1 -1.8 2.4 Z";
export const BULB_HALOS: BulbHalo[] = [
  { cy: 4.4, r: 6.5, opacity: 0.16 },
  { cy: 4.4, r: 4.2, opacity: 0.3 },
];
export const BULB_CORE: BulbHalo = { cy: 4.8, r: 1.6, opacity: 0.35 };
export const BULB_CAP_COLOR = "#55657a";
export const BULB_SHINE_COLOR = "#ffffff";
