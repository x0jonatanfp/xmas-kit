const ICE_BLUE = "#d6e4f5";
const ICE_MIX_RATIO = 0.35;
const ICE_MIX_VARIATION = 0.04;
const HEX_PATTERN = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;
const SHORT_HEX = 3;
const CHANNEL_WIDTH = 2;
const CHANNEL_STEP = 2;
const HEX_BASE = 16;
const FULL_OPACITY = 1;

export interface CapGradient {
  top: string;
  bottom: string;
}

export type Rgb = [number, number, number];

export function capGradient(color: string, seed: number): CapGradient {
  const sample = (Math.imul(seed ^ (seed >>> 16), 0x45d9f3b) >>> 0) / 4294967296;
  const ratio = ICE_MIX_RATIO + (sample * 2 - 1) * ICE_MIX_VARIATION;
  return { top: color, bottom: mixToward(color, ICE_BLUE, ratio) };
}

export function mixToward(from: string, to: string, ratio: number): string {
  const start = parseHex(from);
  const end = parseHex(to);
  if (!start || !end) {
    return to;
  }
  const share = Math.min(FULL_OPACITY, Math.max(0, ratio));
  return formatHex(
    start.map((channel, index) => {
      const target = end[index] ?? channel;
      return channel + (target - channel) * share;
    }) as Rgb,
  );
}

export function tint(color: string, toward: string, ratio: number): string {
  return parseHex(color) ? mixToward(color, toward, ratio) : color;
}

function parseHex(value: string): Rgb | null {
  const match = HEX_PATTERN.exec(value.trim());
  const digits = match?.[1];
  if (!digits) {
    return null;
  }
  const full =
    digits.length === SHORT_HEX
      ? [...digits].map((digit) => digit + digit).join("")
      : digits;
  return [0, CHANNEL_STEP, CHANNEL_STEP * 2].map((offset) =>
    Number.parseInt(full.slice(offset, offset + CHANNEL_WIDTH), HEX_BASE),
  ) as Rgb;
}

function formatHex(rgb: Rgb): string {
  return `#${rgb
    .map((channel) => Math.round(channel).toString(HEX_BASE).padStart(CHANNEL_WIDTH, "0"))
    .join("")}`;
}
