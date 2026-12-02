export interface LightsBulb {
  x: number;
  y: number;
  phase: number;
  tempo: number;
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

export const MIN_BULB_SPACING = 24;
export const LIGHTS_BULB_ROOM = 14;
export const LIGHTS_NARROW_WIDTH = 480;
export const LIGHTS_WIDE_SCALE = 1.15;
export const LIGHTS_NARROW_SCALE = 0.95;
export const MAX_BULB_TILT = 7;
export const WIRE_INSET = 1.5;

const BULBS_PER_FESTOON = 6;
const SAG_RATIO = 0.26;
const SAG_PER_WIDTH = 0.06;
const MIN_SAG = 6;
const MIN_SAG_LIMIT = 14;
const MAX_SAG = 38;
const WIRE_STEPS = 16;
const CURVE_TENSION = 1.7;
const PRECISION = 100;
const GOLDEN_STEP = 0.6180339887;
const TEMPO_STEP = 0.4142135624;
const TILT_STEP = 0.3819660113;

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

function wireHeight(t: number, sag: number): number {
  return round(WIRE_INSET + sag * (1 - festoonCurve(t)));
}

function wirePath(unit: number, festoons: number, sag: number): string {
  const commands: string[] = [];
  for (let festoon = 0; festoon < festoons; festoon += 1) {
    for (let step = 0; step <= WIRE_STEPS; step += 1) {
      const t = step / WIRE_STEPS;
      const x = round(festoon * unit + unit * t);
      const command = festoon === 0 && step === 0 ? "M" : "L";
      commands.push(`${command} ${x} ${wireHeight(t, sag)}`);
    }
  }
  return commands.join(" ");
}

function bulbPositions(span: number, gap: number, unit: number, festoons: number, sag: number): LightsBulb[] {
  const half = gap / 2;
  const bulbs: LightsBulb[] = [];
  for (let x = half; x <= span - half; x += gap) {
    const index = bulbs.length;
    const festoon = Math.min(festoons - 1, Math.floor(x / unit));
    const t = unit > 0 ? (x - festoon * unit) / unit : 0;
    bulbs.push({
      x: round(x),
      y: wireHeight(t, sag),
      phase: spread(index, GOLDEN_STEP),
      tempo: spread(index, TEMPO_STEP),
      tilt: round((spread(index, TILT_STEP) * 2 - 1) * MAX_BULB_TILT),
    });
  }
  return bulbs;
}

function hookPositions(unit: number, festoons: number): LightsHook[] {
  return Array.from({ length: festoons + 1 }, (_, index) => ({
    x: round(index * unit),
    y: WIRE_INSET,
  }));
}

export function lightsLayout(width: number, spacing: number): LightsLayout {
  const span = Math.max(0, width);
  const scale = span < LIGHTS_NARROW_WIDTH ? LIGHTS_NARROW_SCALE : LIGHTS_WIDE_SCALE;
  const room = LIGHTS_BULB_ROOM * scale;
  if (span === 0) {
    return { width: 0, height: round(WIRE_INSET + room), scale, wire: "", hooks: [], bulbs: [] };
  }
  const gap = Math.max(MIN_BULB_SPACING, spacing);
  const festoons = Math.max(1, Math.round(span / (gap * BULBS_PER_FESTOON)) || 1);
  const unit = span / festoons;
  const limit = Math.min(MAX_SAG, Math.max(MIN_SAG_LIMIT, span * SAG_PER_WIDTH));
  const sag = Math.min(limit, Math.max(MIN_SAG, unit * SAG_RATIO));
  return {
    width: span,
    height: round(WIRE_INSET + sag + room),
    scale,
    wire: wirePath(unit, festoons, sag),
    hooks: hookPositions(unit, festoons),
    bulbs: bulbPositions(span, gap, unit, festoons, sag),
  };
}
