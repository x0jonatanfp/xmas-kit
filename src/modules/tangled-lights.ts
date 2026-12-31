import { isolate, positionRelative, type InlineStyle, type StyledElement } from "../element-layer";
import { tangledLayout } from "../light-points";
import { createPointPaint, createThread } from "../light-points-art";
import type { StrandLook } from "../light-strands";
import { LIGHTS_LAYER_CLASS, svgNode } from "../lights-art";
import { lightsColors } from "../lights-pattern";
import { textLines } from "../text-lines";
import type { LightsDecoration } from "./lights";

const BEHIND_TEXT = -1;

interface Tangle {
  target: StyledElement;
  layers: HTMLDivElement[];
  inline: InlineStyle[];
  redraw(): void;
}

function createLayer(zIndex: number, nodes: SVGElement[]): HTMLDivElement {
  const layer = document.createElement("div");
  layer.className = LIGHTS_LAYER_CLASS;
  layer.setAttribute("aria-hidden", "true");
  layer.style.position = "absolute";
  layer.style.inset = "0";
  layer.style.zIndex = String(zIndex);
  const svg = svgNode("svg", { "aria-hidden": "true", focusable: "false" });
  svg.append(...nodes);
  layer.append(svg);
  return layer;
}

function tangle(target: StyledElement, look: StrandLook, zIndex: number): Tangle {
  const paint = createPointPaint(look.id, look.palette);
  const wires = { front: createThread(look.wireColor), back: createThread(look.wireColor) };
  const lights = { front: svgNode("g"), back: svgNode("g") };
  const back = createLayer(BEHIND_TEXT, [paint.defs, wires.back, lights.back]);
  const front = createLayer(zIndex, [wires.front, lights.front]);
  const inline = [positionRelative(target), isolate(target)];
  target.append(back, front);

  let drawn = "";
  const redraw = () => {
    const origin = front.getBoundingClientRect();
    const lines = textLines(target).map((line) => ({
      left: Math.round(line.left - origin.left),
      top: Math.round(line.top - origin.top),
      width: Math.round(line.width),
      height: Math.round(line.height),
    }));
    const shape = JSON.stringify(lines);
    if (shape === drawn) {
      return;
    }
    drawn = shape;
    const layout = tangledLayout(lines);
    wires.front.setAttribute("d", layout.front);
    wires.back.setAttribute("d", layout.back);
    const colors = lightsColors(layout.points.length, look.palette.length);
    const sides: Record<"front" | "back", SVGGElement[]> = { front: [], back: [] };
    layout.points.forEach((point, index) => {
      sides[point.front ? "front" : "back"].push(paint.draw(point, colors[index]!, look.twinkle));
    });
    lights.front.replaceChildren(...sides.front);
    lights.back.replaceChildren(...sides.back);
  };
  redraw();
  return { target, layers: [back, front], inline, redraw };
}

export function createTangledLights(selector: string, look: StrandLook, zIndex: number): LightsDecoration {
  let current: Tangle | null = null;
  let resizeObserver: ResizeObserver | null = null;
  let frameId: number | null = null;

  const schedule = () => {
    frameId ??= requestAnimationFrame(() => {
      frameId = null;
      current?.redraw();
    });
  };

  return {
    mount() {
      const target = selector ? document.querySelector<StyledElement>(selector) : null;
      if (current || !target) {
        return;
      }
      current = tangle(target, look, zIndex);
      if (typeof ResizeObserver === "function") {
        resizeObserver = new ResizeObserver(schedule);
        resizeObserver.observe(target);
      }
      window.addEventListener("resize", schedule);
      window.addEventListener("load", schedule);
      document.fonts?.addEventListener("loadingdone", schedule);
    },

    unmount() {
      if (!current) {
        return;
      }
      window.removeEventListener("resize", schedule);
      window.removeEventListener("load", schedule);
      document.fonts?.removeEventListener("loadingdone", schedule);
      resizeObserver?.disconnect();
      resizeObserver = null;
      if (frameId !== null) {
        cancelAnimationFrame(frameId);
        frameId = null;
      }
      for (const layer of current.layers) {
        layer.remove();
      }
      for (const style of current.inline) {
        style.restore();
      }
      current = null;
    },
  };
}
