export interface LightsBulb {
  x: number;
  y: number;
  tilt: number;
}

export interface LightsHook {
  x: number;
  y: number;
}

export interface LightsLayout {
  width: number;
  height: number;
  scale: number;
  wire: string;
  hooks: LightsHook[];
  bulbs: LightsBulb[];
}

export interface LightsShape {
  arcs?: number;
  maxDrop?: number;
}

export const MIN_BULB_SPACING = 26;
export const LIGHTS_BULB_ROOM = 15;
export const LIGHTS_NARROW_WIDTH = 480;
export const LIGHTS_WIDE_SCALE = 1.15;
export const LIGHTS_NARROW_SCALE = 0.95;
export const MAX_BULB_TILT_JITTER = 2;
export const WIRE_INSET = 1.5;
export const HOOK_HEIGHT_SPREAD = 5;

const BULBS_PER_FESTOON = 10;
const SAG_RATIO = 0.28;
const SAG_PER_WIDTH = 0.086;
const MIN_SAG = 6;
const MIN_SAG_LIMIT = 14;
export const MAX_SAG = 50;
const WIRE_STEPS = 32;
const CURVE_TENSION = 1.7;
const PRECISION = 100;
const GOLDEN_STEP = 0.6180339887;
const TEMPO_STEP = 0.4142135624;
const TILT_STEP = 0.3819660113;
const OFFSET_STEP = 0.7320508076;
const ARC_WIDTH_SPREAD = 0.3;
const ARC_SAG_SPREAD = 0.4;
const BULB_OFFSET_RATIO = 0.08;

function round(value: number): number {
  return Math.round(value * PRECISION) / PRECISION;
}

function spread(index: number, step: number): number {
  return round(((index + 1) * step) % 1);
}

function festoonCurve(t: number): number {
  const edge = Math.cosh(CURVE_TENSION) - 1;
  return (Math.cosh(CURVE_TENSION * (2 * t - 1)) - 1) / edge;
}

function festoonHooks(span: number, count: number, stagger: number): LightsHook[] {
  const weights = Array.from({ length: count }, (_, index) =>
    1 + (spread(index, GOLDEN_STEP) - 0.5) * ARC_WIDTH_SPREAD,
  );
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let cumulative = 0;
  return [{ x: 0, y: WIRE_INSET }, ...weights.map((weight, index) => {
    cumulative += weight;
    const x = index === count - 1 ? span : round(span * cumulative / total);
    const y = round(WIRE_INSET + spread(index, TILT_STEP) * stagger);
    return { x, y };
  })];
}

function wirePoints(hooks: LightsHook[], maxSag: number, floor: number): LightsHook[] {
  const points = [hooks[0]!];
  for (let index = 1; index < hooks.length; index += 1) {
    const start = hooks[index - 1]!;
    const end = hooks[index]!;
    const width = end.x - start.x;
    const limit = Math.min(maxSag, floor - Math.max(start.y, end.y));
    const baseSag = Math.min(limit, width * SAG_RATIO);
    const factor = 1 + (spread(index - 1, TEMPO_STEP) - 0.5) * ARC_SAG_SPREAD;
    const sag = Math.min(limit, Math.max(MIN_SAG, baseSag * factor));
    for (let step = 1; step < WIRE_STEPS; step += 1) {
      const t = step / WIRE_STEPS;
      const baseline = start.y + (end.y - start.y) * t;
      const y = baseline + sag * (1 - festoonCurve(t));
      points.push({ x: round(start.x + width * t), y: round(y) });
    }
    points.push(end);
  }
  return points;
}

function bulbPositions(span: number, gap: number, wire: LightsHook[]): LightsBulb[] {
  const half = gap / 2;
  const offset = Math.min(gap * BULB_OFFSET_RATIO, (gap - MIN_BULB_SPACING) / 2);
  const bulbs: LightsBulb[] = [];
  let right = 1;
  for (let nominal = half; nominal <= span - half; nominal += gap) {
    const index = bulbs.length;
    const x = round(nominal + (spread(index, OFFSET_STEP) * 2 - 1) * offset);
    while (wire[right]!.x < x) {
      right += 1;
    }
    const from = wire[right - 1]!;
    const to = wire[right]!;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const y = from.y + dy * (x - from.x) / dx;
    const tangent = Math.atan2(dy, dx) * 180 / Math.PI;
    const jitter = (spread(index, TILT_STEP) * 2 - 1) * MAX_BULB_TILT_JITTER;
    bulbs.push({
      x,
      y: round(y),
      tilt: round(tangent + jitter),
    });
  }
  return bulbs;
}

export function lightsLayout(
  width: number,
  spacing: number,
  { arcs, maxDrop = Infinity }: LightsShape = {},
): LightsLayout {
  const span = Math.max(0, width);
  const scale = span < LIGHTS_NARROW_WIDTH ? LIGHTS_NARROW_SCALE : LIGHTS_WIDE_SCALE;
  const room = LIGHTS_BULB_ROOM * scale;
  if (span === 0) {
    return { width: 0, height: round(WIRE_INSET + room), scale, wire: "", hooks: [], bulbs: [] };
  }
  const gap = Math.max(MIN_BULB_SPACING, spacing);
  const wanted = Math.round(arcs ?? span / (gap * BULBS_PER_FESTOON)) || 1;
  const festoons = Math.max(1, Math.min(wanted, Math.floor(span / gap)));
  const maxSag = Math.min(MAX_SAG, Math.max(MIN_SAG_LIMIT, span * SAG_PER_WIDTH));
  const wireRoom = Math.max(0, maxDrop - room - WIRE_INSET);
  const hooks = festoonHooks(span, festoons, Math.min(HOOK_HEIGHT_SPREAD, wireRoom / 2));
  const points = wirePoints(hooks, maxSag, WIRE_INSET + wireRoom);
  const lowest = points.reduce((bottom, point) => Math.max(bottom, point.y), WIRE_INSET);
  return {
    width: span,
    height: round(lowest + room),
    scale,
    wire: points.map(({ x, y }, index) => `${index === 0 ? "M" : "L"} ${x} ${y}`).join(" "),
    hooks,
    bulbs: bulbPositions(span, gap, points),
  };
}
