import { lightSample } from "./lights-pattern";

export interface LightPoint {
  x: number;
  y: number;
  size: number;
  breath: number;
  phase: number;
}

export interface TangledPoint extends LightPoint {
  front: boolean;
}

export interface TextLine {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface TangledLayout {
  front: string;
  back: string;
  points: TangledPoint[];
}

export interface CurtainLayout {
  height: number;
  wire: string;
  points: LightPoint[];
}

const TAU = Math.PI * 2;
const POINT_SPACING = 9;
const SIZE_SEED = 0x2c1b3c6d;
const BREATH_SEED = 0x297a2d39;
const PHASE_SEED = 0x1b56c4e9;
const LENGTH_SEED = 0x7feb352d;
const MAX_PHASE = 5;

const WAVE_WIDTH = 95;
const MIN_WAVES = 3;
const NARROWEST_WAVE = 55;
const AMPLITUDE_RATIO = 0.42;
const CENTER_RATIO = 0.56;
const WAVE_STEPS = 40;
export const TANGLE_OVERHANG = 10;

const STRAND_SPACING = 17;
const CURTAIN_GAP = 2;
const FIRST_POINT = 7;
const CURTAIN_POINT_SIZE = 1;
export const MIN_STRAND_LENGTH = 14;
export const DEFAULT_CURTAIN_DROP = 56;
export const MIN_BREATH_SECONDS = 1.6;
export const MAX_BREATH_SECONDS = 4.2;

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function lightPoint(index: number, x: number, y: number, size: number): LightPoint {
  const breath = MIN_BREATH_SECONDS + lightSample(index, BREATH_SEED) * (MAX_BREATH_SECONDS - MIN_BREATH_SECONDS);
  return {
    x: round(x),
    y: round(y),
    size: round(size),
    breath: round(breath),
    phase: round(lightSample(index, PHASE_SEED) * MAX_PHASE),
  };
}

function wavesIn(width: number): number {
  const fitting = Math.floor(width / NARROWEST_WAVE);
  return Math.max(1, Math.round(width / WAVE_WIDTH), Math.min(MIN_WAVES, fitting));
}

export function tangledLayout(lines: readonly TextLine[]): TangledLayout {
  const wires = { front: "", back: "" };
  const points: TangledPoint[] = [];
  for (const { left, top, width, height } of lines) {
    const waves = wavesIn(width);
    const angle = (t: number) => t * waves * TAU;
    const passesInFront = (t: number) => Math.cos(angle(t)) > 0;
    const x = (t: number) => left - TANGLE_OVERHANG + t * (width + TANGLE_OVERHANG * 2);
    const y = (t: number) => top + height * (CENTER_RATIO + Math.sin(angle(t)) * AMPLITUDE_RATIO);

    const steps = waves * WAVE_STEPS;
    let side: keyof typeof wires | null = null;
    for (let step = 0; step < steps; step += 1) {
      const next = passesInFront((step + 0.5) / steps) ? "front" : "back";
      if (next !== side) {
        wires[next] += `M${round(x(step / steps))} ${round(y(step / steps))}`;
        side = next;
      }
      wires[next] += `L${round(x((step + 1) / steps))} ${round(y((step + 1) / steps))}`;
    }

    const count = Math.max(1, Math.round(width / POINT_SPACING));
    for (let index = 0; index <= count; index += 1) {
      const t = index / count;
      const order = points.length;
      const size = 1.1 + lightSample(order, SIZE_SEED) * 0.4;
      points.push({ ...lightPoint(order, x(t), y(t), size), front: passesInFront(t) });
    }
  }
  return { ...wires, points };
}

export function curtainLayout(width: number, drop: number): CurtainLayout {
  const longest = Math.max(MIN_STRAND_LENGTH, drop - CURTAIN_GAP);
  const height = longest + CURTAIN_GAP;
  if (width <= 0) {
    return { height, wire: "", points: [] };
  }
  const strands = Math.max(1, Math.round(width / STRAND_SPACING));
  const points: LightPoint[] = [];
  let wire = "";
  for (let strand = 0; strand <= strands; strand += 1) {
    const x = round((strand / strands) * width);
    const length = MIN_STRAND_LENGTH + lightSample(strand, LENGTH_SEED) * (longest - MIN_STRAND_LENGTH);
    wire += `M${x} ${CURTAIN_GAP}V${round(CURTAIN_GAP + length)}`;
    for (let y = FIRST_POINT; y + CURTAIN_POINT_SIZE <= length; y += POINT_SPACING) {
      points.push(lightPoint(points.length, x, CURTAIN_GAP + y, CURTAIN_POINT_SIZE));
    }
  }
  return { height, wire, points };
}
