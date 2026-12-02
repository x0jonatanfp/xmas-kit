export interface CapPoint {
  x: number;
  height: number;
}

export type Random = () => number;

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
const SEED_FACTOR = 7919;
const PATH_PRECISION = 100;

export const MIN_CAP_DEPTH = 6;
export const MAX_CAP_DEPTH = 22;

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
  const limit = safeWidth * CORNER_LIMIT;
  const left = Math.min(Math.max(cornerRadii[0] ?? 0, 0), limit);
  const right = Math.min(Math.max(cornerRadii[1] ?? 0, 0), limit);
  const span = safeWidth - left - right;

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
    const height = !edge && peak > 0 ? (safeDepth * (raw[index] ?? 0)) / peak : 0;
    points.push({ x: left + span * (index / steps), height });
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
