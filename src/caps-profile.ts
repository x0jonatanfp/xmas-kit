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

const MIN_STEPS = 8;
const MAX_STEPS = 96;
const STEP_WIDTH = 7;
const DEPTH_RATIO = 0.035;
const CORNER_LIMIT = 0.45;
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

export function capSeed(index: number, id: string): number {
  const key = id ? `id:${id}` : `index:${index}`;
  let hash = 2166136261;
  for (let offset = 0; offset < key.length; offset += 1) {
    hash = Math.imul(hash ^ key.charCodeAt(offset), 16777619);
  }
  return hash >>> 0;
}

export function defaultCapDepth(width: number, seed: number): number {
  const factor = 0.8 + createRandom(seed ^ 0x9e3779b9)() * 0.4;
  const proportional = Math.round(width * DEPTH_RATIO * factor);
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
  const knots = profileKnots(seed);
  const raw: CapPoint[] = [];
  let right = 1;
  for (let index = 0; index <= steps; index += 1) {
    const t = index / steps;
    while (t > knots[right]!.x) {
      right += 1;
    }
    const from = knots[right - 1]!;
    const to = knots[right]!;
    const share = (t - from.x) / (to.x - from.x);
    const eased = share * share * (3 - 2 * share);
    raw.push({ x: start + span * t, height: from.height + (to.height - from.height) * eased });
  }

  const peak = Math.max(...raw.map((point) => point.height));
  return raw.map(({ x, height }) => ({ x, height: safeDepth * (height / peak) }));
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

function profileKnots(seed: number): CapPoint[] {
  const random = createRandom(seed);
  const family = Math.floor(random() * 3);
  const start = { x: 0, height: 0 };
  const end = { x: 1, height: 0 };

  if (family === 0) {
    const crest = 0.25 + 0.15 * random();
    const x = random() < 0.5 ? crest : 1 - crest;
    return [start, { x, height: 1 }, end];
  }
  if (family === 1) {
    return [
      start,
      { x: 0.25 + 0.08 * random(), height: 0.9 },
      { x: 0.44 + 0.12 * random(), height: 1 },
      { x: 0.67 + 0.08 * random(), height: 0.9 },
      end,
    ];
  }
  return [
    start,
    { x: 0.22 + 0.07 * random(), height: 1 },
    { x: 0.45 + 0.1 * random(), height: 0.55 + 0.2 * random() },
    { x: 0.71 + 0.07 * random(), height: 1 },
    end,
  ];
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
