export interface CapPoint {
  x: number;
  height: number;
}

export interface CapDrip {
  x: number;
  radius: number;
  length: number;
}

export type Random = () => number;

interface Span {
  start: number;
  end: number;
  span: number;
}

const TAU = Math.PI * 2;
const MIN_STEPS = 8;
const MAX_STEPS = 96;
const STEP_WIDTH = 7;
const ENVELOPE_POWER = 0.65;
const DEPTH_RATIO = 0.035;
const MAX_WAVE_ORDER = 4;
const WAVE_DECAY = 1.6;
const WAVE_AMPLITUDE = 0.4;
const SIGNAL_BASE = 0.5;
const CORNER_LIMIT = 0.45;
const MIN_HEIGHT_RATIO = 0.4;
const SEED_FACTOR = 7919;
const PATH_PRECISION = 100;
const MIN_DRIPS = 1;
const MAX_DRIPS = 3;
const DRIP_EDGE_RATIO = 0.18;
const MIN_DRIP_RADIUS = 1;
const DRIP_RADIUS_SPREAD = 0.8;
const DRIP_LENGTH_SPREAD = 2;
const DRIP_SLOT_START = 0.25;
const DRIP_SLOT_SPREAD = 0.5;

export const MIN_CAP_DEPTH = 8;
export const MAX_CAP_DEPTH = 26;

interface Wave {
  frequency: number;
  phase: number;
  amplitude: number;
}

export function capSeed(index: number, width: number): number {
  return Math.round((index + 1) * SEED_FACTOR + width);
}

export function defaultCapDepth(width: number): number {
  const proportional = Math.round(width * DEPTH_RATIO);
  return Math.min(MAX_CAP_DEPTH, Math.max(MIN_CAP_DEPTH, proportional));
}

export function capProfile(
  width: number,
  depth: number,
  seed: number,
  cornerRadii: [number, number] = [0, 0],
): CapPoint[] {
  const safeWidth = Math.max(0, width);
  const safeDepth = Math.max(0, depth);
  const { start, span } = capSpan(safeWidth, cornerRadii);

  if (span <= 0 || safeDepth === 0) {
    return [{ x: safeWidth / 2, height: 0 }];
  }

  const steps = Math.min(MAX_STEPS, Math.max(MIN_STEPS, Math.round(span / STEP_WIDTH)));
  const waves = createWaves(createRandom(seed));
  const raw: number[] = [];
  for (let index = 0; index <= steps; index += 1) {
    const t = index / steps;
    raw.push(Math.max(0, signal(t, waves)) * envelope(t));
  }

  const peak = Math.max(...raw);
  const points: CapPoint[] = [];
  for (let index = 0; index <= steps; index += 1) {
    const edge = index === 0 || index === steps;
    const share = peak > 0 ? (raw[index] ?? 0) / peak : 0;
    const height =
      edge || peak === 0
        ? 0
        : safeDepth * (MIN_HEIGHT_RATIO + (1 - MIN_HEIGHT_RATIO) * share);
    points.push({ x: start + span * (index / steps), height });
  }
  return points;
}

export function capPath(points: readonly CapPoint[], baseline: number): string {
  if (points.length === 0) {
    return "";
  }
  const first = points[0] as CapPoint;
  const last = points[points.length - 1] ?? first;
  const commands = [`M ${round(first.x)} ${round(baseline - first.height)}`];

  for (let index = 1; index < points.length - 1; index += 1) {
    const point = points[index];
    const next = points[index + 1];
    if (!point || !next) {
      continue;
    }
    const midX = (point.x + next.x) / 2;
    const midY = baseline - (point.height + next.height) / 2;
    commands.push(
      `Q ${round(point.x)} ${round(baseline - point.height)} ${round(midX)} ${round(midY)}`,
    );
  }

  const control = points[points.length - 2] ?? last;
  commands.push(
    `Q ${round(control.x)} ${round(baseline - control.height)} ${round(last.x)} ${round(baseline - last.height)}`,
  );
  commands.push("Z");
  return commands.join(" ");
}

export function capCornicePath(
  width: number,
  cornerRadii: [number, number],
  y: number,
  thickness: number,
): string {
  const { start, end, span } = capSpan(Math.max(0, width), cornerRadii);
  const height = Math.max(0, thickness);
  if (span <= 0 || height === 0) {
    return "";
  }
  const radius = Math.min(height / 2, span / 2);
  const top = y;
  const bottom = y + height;
  const left = start + radius;
  const right = end - radius;
  return [
    `M ${round(left)} ${round(top)}`,
    `L ${round(right)} ${round(top)}`,
    `A ${round(radius)} ${round(radius)} 0 0 1 ${round(right)} ${round(bottom)}`,
    `L ${round(left)} ${round(bottom)}`,
    `A ${round(radius)} ${round(radius)} 0 0 1 ${round(left)} ${round(top)}`,
    "Z",
  ].join(" ");
}

export function capDrips(
  width: number,
  seed: number,
  cornerRadii: [number, number] = [0, 0],
): CapDrip[] {
  const { start, span } = capSpan(Math.max(0, width), cornerRadii);
  const margin = span * DRIP_EDGE_RATIO;
  const usable = span - margin * 2;
  if (usable <= 0) {
    return [];
  }
  const random = createRandom(seed);
  const count = MIN_DRIPS + Math.floor(random() * (MAX_DRIPS - MIN_DRIPS + 1));
  const drips: CapDrip[] = [];
  for (let index = 0; index < count; index += 1) {
    const slot = (index + DRIP_SLOT_START + random() * DRIP_SLOT_SPREAD) / count;
    const radius = MIN_DRIP_RADIUS + random() * DRIP_RADIUS_SPREAD;
    drips.push({
      x: start + margin + usable * slot,
      radius,
      length: radius * 2 + random() * DRIP_LENGTH_SPREAD,
    });
  }
  return drips;
}

export function capDripPath(drip: CapDrip, y: number): string {
  const radius = Math.max(0, drip.radius);
  const bottom = y + Math.max(0, drip.length);
  const waist = bottom - radius;
  return [
    `M ${round(drip.x - radius)} ${round(y)}`,
    `L ${round(drip.x - radius)} ${round(waist)}`,
    `A ${round(radius)} ${round(radius)} 0 0 0 ${round(drip.x + radius)} ${round(waist)}`,
    `L ${round(drip.x + radius)} ${round(y)}`,
    "Z",
  ].join(" ");
}

function capSpan(width: number, cornerRadii: [number, number]): Span {
  const limit = width * CORNER_LIMIT;
  const left = Math.min(Math.max(cornerRadii[0] ?? 0, 0), limit);
  const right = Math.min(Math.max(cornerRadii[1] ?? 0, 0), limit);
  return { start: left, end: width - right, span: width - left - right };
}

function envelope(t: number): number {
  return Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** ENVELOPE_POWER;
}

function signal(t: number, waves: Wave[]): number {
  let value = SIGNAL_BASE;
  for (const wave of waves) {
    value += wave.amplitude * Math.sin(TAU * wave.frequency * t + wave.phase);
  }
  return value;
}

function createWaves(random: Random): Wave[] {
  const waves: Wave[] = [];
  for (let order = 0; order < MAX_WAVE_ORDER; order += 1) {
    waves.push({
      frequency: order + 1 + random() * (order + 1),
      phase: random() * TAU,
      amplitude: WAVE_AMPLITUDE / (order + 1) ** WAVE_DECAY,
    });
  }
  return waves;
}

function createRandom(seed: number): Random {
  let state = Math.floor(seed) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function round(value: number): number {
  return Math.round(value * PATH_PRECISION) / PATH_PRECISION;
}
