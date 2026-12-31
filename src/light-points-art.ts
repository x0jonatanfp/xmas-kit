import { tint } from "./cap-paint";
import type { LightPoint } from "./light-points";
import { svgNode } from "./lights-art";

export const LIGHT_POINT_CLASS = "xmas-light-point";
export const LIGHT_POINT_BREATHING_CLASS = "xmas-light-point--breathing";

const CORE_WHITENESS = 0.8;
const HALO_RADIUS = 12;
const HALO_BLUR = 3.5;
const HALO_SPREAD = 3;
const HALO_STOPS = [
  [0, 1],
  [0.15, 0.91],
  [0.3, 0.68],
  [0.45, 0.42],
  [0.6, 0.21],
  [0.8, 0.06],
  [1, 0],
] as const;

export interface PointPaint {
  defs: SVGDefsElement;
  draw(point: LightPoint, colorIndex: number, breathing: boolean): SVGGElement;
}

function haloOpacity(size: number): number {
  const spread = (size * HALO_SPREAD) / HALO_BLUR;
  return Math.round((1 - Math.exp(-(spread * spread) / 2)) * 100) / 100;
}

export function createPointPaint(prefix: string, palette: readonly string[]): PointPaint {
  const defs = svgNode("defs");
  palette.forEach((color, index) => {
    const halo = svgNode("radialGradient", { id: `${prefix}-halo-${index}` });
    halo.append(
      ...HALO_STOPS.map(([offset, opacity]) =>
        svgNode("stop", { offset, "stop-color": color, "stop-opacity": opacity }),
      ),
    );
    defs.append(halo);
  });
  return {
    defs,
    draw({ x, y, size, breath, phase }, colorIndex, breathing) {
      const node = svgNode("g", {
        class: breathing ? `${LIGHT_POINT_CLASS} ${LIGHT_POINT_BREATHING_CLASS}` : LIGHT_POINT_CLASS,
      });
      if (breathing) {
        node.style.setProperty("--xmas-breath", `${breath}s`);
        node.style.setProperty("--xmas-breath-phase", `${-phase}s`);
      }
      node.append(
        svgNode("circle", {
          cx: x,
          cy: y,
          r: HALO_RADIUS,
          fill: `url(#${prefix}-halo-${colorIndex})`,
          opacity: haloOpacity(size),
        }),
        svgNode("circle", { cx: x, cy: y, r: size, fill: tint(palette[colorIndex]!, "#ffffff", CORE_WHITENESS) }),
      );
      return node;
    },
  };
}

export function createThread(color: string): SVGPathElement {
  return svgNode("path", { fill: "none", stroke: color, "stroke-width": 0.8 });
}
