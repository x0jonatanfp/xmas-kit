export interface LightsBulb {
  x: number;
  y: number;
  phase: number;
}

export interface LightsLayout {
  width: number;
  height: number;
  wire: string;
  bulbs: LightsBulb[];
}

export const MIN_BULB_SPACING = 24;
export const LIGHTS_BULB_ROOM = 12;

const BULBS_PER_FESTOON = 6;
const SAG_RATIO = 0.26;
const MIN_SAG = 6;
const MAX_SAG = 38;
const WIRE_INSET = 1.5;
const WIRE_STEPS = 12;
const CURVE_TENSION = 1.7;
const PHASES = 3;
const PRECISION = 100;

function round(value: number): number {
  return Math.round(value * PRECISION) / PRECISION;
}

function festoonCurve(t: number): number {
  const edge = Math.cosh(CURVE_TENSION) - 1;
  return (Math.cosh(CURVE_TENSION * (2 * t - 1)) - 1) / edge;
}

function wireHeight(t: number, sag: number): number {
  return round(WIRE_INSET + sag * (1 - festoonCurve(t)));
}

function wirePath(span: number, unit: number, festoons: number, sag: number): string {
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
    const festoon = Math.min(festoons - 1, Math.floor(x / unit));
    const t = unit > 0 ? (x - festoon * unit) / unit : 0;
    bulbs.push({ x: round(x), y: wireHeight(t, sag), phase: bulbs.length % PHASES });
  }
  return bulbs;
}

export function lightsLayout(width: number, spacing: number): LightsLayout {
  const span = Math.max(0, width);
  const height = WIRE_INSET + LIGHTS_BULB_ROOM;
  if (span === 0) {
    return { width: 0, height, wire: "", bulbs: [] };
  }
  const gap = Math.max(MIN_BULB_SPACING, spacing);
  const festoons = Math.max(1, Math.round(span / (gap * BULBS_PER_FESTOON)) || 1);
  const unit = span / festoons;
  const sag = Math.min(MAX_SAG, Math.max(MIN_SAG, unit * SAG_RATIO));
  return {
    width: span,
    height: round(WIRE_INSET + sag + LIGHTS_BULB_ROOM),
    wire: wirePath(span, unit, festoons, sag),
    bulbs: bulbPositions(span, gap, unit, festoons, sag),
  };
}
