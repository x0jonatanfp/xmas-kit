import { curtainLayout } from "./light-points";
import { createPointPaint, createThread } from "./light-points-art";
import { createPaint, createWire, drawBulb, drawWire, svgNode } from "./lights-art";
import { lightsLayout, type LightsShape } from "./lights-layout";
import { lightsColors } from "./lights-pattern";
import { carolDelayMs, syncCarolPhase } from "./lights-rhythm";

export interface StrandLook {
  id: string;
  palette: readonly string[];
  wireColor: string;
  twinkle: boolean;
}

export interface Strand {
  nodes: SVGElement[];
  draw(width: number): number;
}

export function createBulbStrand(look: StrandLook, spacing: number, shape: LightsShape): Strand {
  const { palette, twinkle } = look;
  const wire = createWire(look.wireColor);
  const paint = createPaint(look.id, palette);
  const bulbs = svgNode("g");
  bulbs.addEventListener("animationstart", syncCarolPhase);
  return {
    nodes: [paint.defs, wire.shadow, wire.wire, wire.twist, wire.hooks, bulbs],
    draw(width) {
      const layout = lightsLayout(width, spacing, shape);
      drawWire(wire, layout.wire, layout.hooks);
      const colors = lightsColors(layout.bulbs.length, palette.length);
      bulbs.replaceChildren(
        ...layout.bulbs.map((bulb, index) => {
          const color = colors[index]!;
          const delay = twinkle ? carolDelayMs(index, layout.bulbs.length) : null;
          return drawBulb(bulb, color, layout.scale, palette[color]!, paint, delay);
        }),
      );
      return layout.height;
    },
  };
}

export function createCurtainStrand(look: StrandLook, drop: number): Strand {
  const wire = createThread(look.wireColor);
  const paint = createPointPaint(look.id, look.palette);
  const lights = svgNode("g");
  return {
    nodes: [paint.defs, wire, lights],
    draw(width) {
      const layout = curtainLayout(width, drop);
      wire.setAttribute("d", layout.wire);
      const colors = lightsColors(layout.points.length, look.palette.length);
      lights.replaceChildren(
        ...layout.points.map((point, index) => paint.draw(point, colors[index]!, look.twinkle)),
      );
      return layout.height;
    },
  };
}
