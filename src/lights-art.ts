import { tint } from "./cap-paint";
import { LIGHTS_SIZE_SPREAD, type LightsBulb, type LightsHook } from "./lights-layout";
import {
  BULB_GLASS_CENTER,
  BULB_GLASS_DEPTH,
  BULB_GLASS_DEPTH_COLOR,
  BULB_GLASS_LIGHT,
  BULB_GLASS_LIGHT_COLOR,
  BULB_GLASS_PATH,
  BULB_GLINT_COLOR,
  BULB_GLINT_OPACITY,
  BULB_GLINT_PATH,
  BULB_GLOW,
  BULB_GLOW_STOPS,
  BULB_SHORT_GLASS_PATH,
  BULB_SHORT_GLINT_PATH,
  BULB_SOCKET_PATH,
  BULB_SOCKET_STOPS,
  HOOK_COLOR,
  WIRE_SHADOW_COLOR,
  WIRE_SHADOW_OFFSET,
  WIRE_SHADOW_OPACITY,
  WIRE_SHADOW_WIDTH,
  WIRE_TWIST_COLOR,
  WIRE_TWIST_DASH,
  WIRE_TWIST_OPACITY,
  WIRE_TWIST_WIDTH,
  WIRE_WIDTH,
  hookPath,
} from "./svg/bulb";

export const LIGHTS_BULB_CLASS = "xmas-lights-bulb";
export const LIGHTS_HALO_CLASS = "xmas-lights-halo";
export const LIGHTS_TWINKLE_CLASS = "xmas-lights-bulb--twinkle";
const LIGHTS_GLASS_CLASS = "xmas-lights-glass";
export const LIGHTS_WIRE_CLASS = "xmas-lights-wire";
export const LIGHTS_MIN_SECONDS = 3.5;
export const LIGHTS_SECONDS_SPREAD = 3.5;

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const PRECISION = 100;

type Attributes = Record<string, string | number>;

export function svgNode<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Attributes = {},
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NAMESPACE, tag);
  for (const [name, value] of Object.entries(attributes)) {
    node.setAttribute(name, String(value));
  }
  return node;
}

function round(value: number): number {
  return Math.round(value * PRECISION) / PRECISION;
}

function stop(offset: number, color: string, opacity = 1): SVGStopElement {
  return svgNode("stop", { offset, "stop-color": color, "stop-opacity": opacity });
}

export interface LightsPaint {
  defs: SVGDefsElement;
  glow(index: number): string;
  glass(index: number): string;
  socket: string;
}

export function createPaint(prefix: string, palette: readonly string[]): LightsPaint {
  const defs = svgNode("defs");
  const socketId = `${prefix}-socket`;
  const socket = svgNode("linearGradient", { id: socketId, x1: 0, y1: 0, x2: 1, y2: 0 });
  socket.append(...BULB_SOCKET_STOPS.map((item) => stop(item.offset, item.color)));
  defs.append(socket);
  palette.forEach((color, index) => {
    const glow = svgNode("radialGradient", { id: `${prefix}-glow-${index}` });
    glow.append(...BULB_GLOW_STOPS.map((item) => stop(item.offset, color, item.opacity)));
    const glass = svgNode("radialGradient", {
      id: `${prefix}-glass-${index}`,
      cx: BULB_GLASS_CENTER.cx,
      cy: BULB_GLASS_CENTER.cy,
      r: BULB_GLASS_CENTER.r,
    });
    glass.append(
      stop(0, tint(color, BULB_GLASS_LIGHT_COLOR, BULB_GLASS_LIGHT)),
      stop(0.55, color),
      stop(1, tint(color, BULB_GLASS_DEPTH_COLOR, BULB_GLASS_DEPTH)),
    );
    defs.append(glow, glass);
  });
  return {
    defs,
    glow: (index) => `url(#${prefix}-glow-${index})`,
    glass: (index) => `url(#${prefix}-glass-${index})`,
    socket: `url(#${socketId})`,
  };
}

export interface WireNodes {
  shadow: SVGPathElement;
  wire: SVGPathElement;
  twist: SVGPathElement;
  hooks: SVGPathElement;
}

export function createWire(color: string): WireNodes {
  const strand = (stroke: string, width: number, extra: Attributes = {}) =>
    svgNode("path", {
      fill: "none",
      stroke,
      "stroke-width": width,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      ...extra,
    });
  return {
    shadow: strand(WIRE_SHADOW_COLOR, WIRE_SHADOW_WIDTH, {
      opacity: WIRE_SHADOW_OPACITY,
      transform: `translate(0 ${WIRE_SHADOW_OFFSET})`,
    }),
    wire: strand(color, WIRE_WIDTH, { class: LIGHTS_WIRE_CLASS }),
    twist: strand(WIRE_TWIST_COLOR, WIRE_TWIST_WIDTH, {
      opacity: WIRE_TWIST_OPACITY,
      "stroke-dasharray": WIRE_TWIST_DASH,
    }),
    hooks: svgNode("path", { fill: HOOK_COLOR }),
  };
}

export function drawWire(nodes: WireNodes, d: string, hooks: readonly LightsHook[]): void {
  nodes.shadow.setAttribute("d", d);
  nodes.wire.setAttribute("d", d);
  nodes.twist.setAttribute("d", d);
  nodes.hooks.setAttribute("d", hooks.map((hook) => hookPath(hook.x, hook.y)).join(" "));
}

export function twinkleSeconds(bulb: LightsBulb): { duration: number; delay: number } {
  const duration = round(LIGHTS_MIN_SECONDS + bulb.tempo * LIGHTS_SECONDS_SPREAD);
  return { duration, delay: round(-bulb.phase * duration) };
}

export function drawBulb(
  bulb: LightsBulb,
  colorIndex: number,
  scale: number,
  color: string,
  paint: LightsPaint,
  twinkle: boolean,
): SVGGElement {
  const size = round(scale * (1 - LIGHTS_SIZE_SPREAD / 2 + bulb.size * LIGHTS_SIZE_SPREAD));
  const animated = twinkle && !bulb.steady;
  const node = svgNode("g", {
    class: animated ? `${LIGHTS_BULB_CLASS} ${LIGHTS_TWINKLE_CLASS}` : LIGHTS_BULB_CLASS,
    transform: `translate(${bulb.x} ${bulb.y}) rotate(${bulb.tilt}) scale(${size})`,
  });
  node.style.color = color;
  if (animated) {
    const timing = twinkleSeconds(bulb);
    node.style.setProperty("--xmas-twinkle-duration", `${timing.duration}s`);
    node.style.setProperty("--xmas-twinkle-delay", `${timing.delay}s`);
  }
  node.append(
    svgNode("ellipse", {
      class: LIGHTS_HALO_CLASS,
      cx: 0,
      cy: bulb.short ? 6.4 : BULB_GLOW.cy,
      rx: BULB_GLOW.rx,
      ry: BULB_GLOW.ry,
      fill: paint.glow(colorIndex),
    }),
    svgNode("path", { d: BULB_SOCKET_PATH, fill: paint.socket }),
    svgNode("path", {
      class: LIGHTS_GLASS_CLASS,
      d: bulb.short ? BULB_SHORT_GLASS_PATH : BULB_GLASS_PATH,
      fill: paint.glass(colorIndex),
    }),
    svgNode("path", {
      d: bulb.short ? BULB_SHORT_GLINT_PATH : BULB_GLINT_PATH,
      fill: BULB_GLINT_COLOR,
      opacity: BULB_GLINT_OPACITY,
    }),
  );
  return node;
}
