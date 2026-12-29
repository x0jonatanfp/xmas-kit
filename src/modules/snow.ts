import { CRYSTAL_SHAPES, growCrystal, stampCrystal, type Crystal, type Random } from "../snow-crystals";

export type SnowStyle = "dots" | "crystals";

export interface SnowOptions {
  style?: SnowStyle;
  density?: number;
  speed?: number;
  size?: [number, number];
  wind?: number;
  color?: string;
  opacity?: number;
  zIndex?: number;
}

export interface Snowflake {
  x: number;
  y: number;
  radius: number;
  depth: number;
  fall: number;
  sway: number;
  swaySpeed: number;
  phase: number;
  crystal: Crystal | null;
}

export interface SnowBounds {
  width: number;
  height: number;
}

export interface SnowPhysics {
  style: SnowStyle;
  speed: number;
  wind: number;
  minSize: number;
  maxSize: number;
}

export interface SnowFrame {
  bounds: SnowBounds;
  physics: SnowPhysics;
  dt: number;
  random: Random;
}

const TAU = Math.PI * 2;
const MAX_STEP_SECONDS = 0.05;
const PIXELS_PER_FLAKE = 10000;
const MAX_PIXEL_RATIO = 2;
const SLOW_FRAME_MS = 24;
const SAMPLE_SIZE = 45;
const DEGRADE_FACTOR = 0.75;
const DEGRADE_FLOOR = 16;
const RESPAWN_SPAN = 0.15;
const CRYSTAL_DEPTH = 0.5;
const CRYSTAL_DENSITY = 0.5;

export const MAX_FLAKES = 600;
export const MIN_FLAKES = 8;

export const MIN_CRYSTAL_SIZE = 11;
export const MAX_CRYSTAL_SIZE = 18;

export const DEFAULT_STYLE: SnowStyle = "dots";
export const DEFAULT_DENSITY = 1;
export const DEFAULT_SPEED = 1;
export const DEFAULT_SIZE: [number, number] = [2, 9];
export const DEFAULT_WIND = 12;
export const DEFAULT_COLOR = "#ffffff";
export const DEFAULT_OPACITY = 0.9;
export const DEFAULT_Z_INDEX = 9998;

export function desiredFlakeCount(bounds: SnowBounds, density: number): number {
  const scaled = ((bounds.width * bounds.height) / PIXELS_PER_FLAKE) * density;
  return Math.min(MAX_FLAKES, Math.max(MIN_FLAKES, Math.round(scaled)));
}

export function createFlakes(
  count: number,
  bounds: SnowBounds,
  physics: SnowPhysics,
  random: Random,
): Snowflake[] {
  const flakes: Snowflake[] = [];
  for (let index = 0; index < count; index += 1) {
    flakes.push(spawnFlake(bounds, physics, random, random() * bounds.height));
  }
  return flakes;
}

function between(min: number, max: number, share: number): number {
  return min + (max - min) * share;
}

function spawnFlake(
  bounds: SnowBounds,
  physics: SnowPhysics,
  random: Random,
  y: number,
): Snowflake {
  const depth = random();
  const near = physics.style === "crystals" && depth >= CRYSTAL_DEPTH;
  const size = near
    ? between(MIN_CRYSTAL_SIZE, MAX_CRYSTAL_SIZE, (depth - CRYSTAL_DEPTH) / (1 - CRYSTAL_DEPTH))
    : between(physics.minSize, physics.maxSize, depth);
  return {
    x: random() * bounds.width,
    y,
    radius: size / 2,
    depth,
    fall: (16 + depth * 42) * physics.speed,
    sway: 6 + depth * 16,
    swaySpeed: 0.5 + depth * 0.9,
    phase: random() * TAU,
    crystal: near ? growCrystal(size, random) : null,
  };
}

export function stepFlakes(flakes: Snowflake[], frame: SnowFrame): void {
  const { bounds, physics, random } = frame;
  const dt = Math.min(Math.max(frame.dt, 0), MAX_STEP_SECONDS);
  if (dt === 0 || bounds.width <= 0 || bounds.height <= 0) {
    return;
  }
  for (const flake of flakes) {
    flake.phase = (flake.phase + flake.swaySpeed * dt) % TAU;
    flake.y += flake.fall * dt;
    if (flake.crystal) {
      flake.crystal.angle = (flake.crystal.angle + flake.crystal.spin * dt) % TAU;
    }
    flake.x += (physics.wind * (0.35 + flake.depth * 0.65) + Math.cos(flake.phase) * flake.sway) * dt;

    if (flake.y - flake.radius > bounds.height) {
      flake.y = -flake.radius - random() * bounds.height * RESPAWN_SPAN;
      flake.x = random() * bounds.width;
      flake.phase = random() * TAU;
    }

    const span = bounds.width + flake.radius * 2;
    if (flake.x < -flake.radius) {
      flake.x += span;
    } else if (flake.x > bounds.width + flake.radius) {
      flake.x -= span;
    }
  }
}

export function createSnowDecoration(options: SnowOptions = {}): { mount(): void; unmount(): void } {
  const style = options.style ?? DEFAULT_STYLE;
  const density = (options.density ?? DEFAULT_DENSITY) * (style === "crystals" ? CRYSTAL_DENSITY : 1);
  const speed = options.speed ?? DEFAULT_SPEED;
  const [minSize, maxSize] = options.size ?? DEFAULT_SIZE;
  const physics: SnowPhysics = {
    style,
    speed,
    wind: options.wind ?? DEFAULT_WIND,
    minSize: Math.min(minSize, maxSize),
    maxSize: Math.max(minSize, maxSize),
  };
  const color = options.color ?? DEFAULT_COLOR;
  const opacity = options.opacity ?? DEFAULT_OPACITY;
  const zIndex = options.zIndex ?? DEFAULT_Z_INDEX;

  let canvas: HTMLCanvasElement | null = null;
  let context: CanvasRenderingContext2D | null = null;
  let stamps: HTMLCanvasElement[] = [];
  let flakes: Snowflake[] = [];
  let bounds: SnowBounds = { width: 0, height: 0 };
  let frameId: number | null = null;
  let lastTime = 0;
  let frameSamples = 0;
  let frameTotal = 0;
  let degraded = false;

  const drawCrystal = (target: CanvasRenderingContext2D, flake: Snowflake, crystal: Crystal) => {
    const size = flake.radius * 2;
    target.save();
    target.translate(flake.x, flake.y);
    target.rotate(crystal.angle);
    target.drawImage(stamps[crystal.shape]!, -flake.radius, -flake.radius, size, size);
    target.restore();
  };

  const draw = () => {
    if (!context) {
      return;
    }
    context.clearRect(0, 0, bounds.width, bounds.height);
    context.fillStyle = color;
    for (const flake of flakes) {
      context.globalAlpha = (0.3 + flake.depth * 0.7) * opacity;
      if (flake.crystal) {
        drawCrystal(context, flake, flake.crystal);
        continue;
      }
      context.beginPath();
      context.arc(flake.x, flake.y, flake.radius, 0, TAU);
      context.fill();
    }
    context.globalAlpha = 1;
  };

  const measure = () => {
    bounds = {
      width: window.innerWidth || document.documentElement.clientWidth || 1,
      height: window.innerHeight || document.documentElement.clientHeight || 1,
    };
  };

  const fitToWindow = () => {
    if (!canvas || !context) {
      return;
    }
    measure();
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    canvas.width = Math.round(bounds.width * ratio);
    canvas.height = Math.round(bounds.height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);

    const target = desiredFlakeCount(bounds, density);
    if (flakes.length < target && !degraded) {
      flakes.push(...createFlakes(target - flakes.length, bounds, physics, Math.random));
    }
    if (flakes.length > target) {
      flakes.splice(target);
    }
  };

  const degrade = () => {
    degraded = true;
    const target = Math.max(DEGRADE_FLOOR, Math.round(flakes.length * DEGRADE_FACTOR));
    if (target < flakes.length) {
      flakes.splice(target);
    }
  };

  const sampleFrameTime = (duration: number) => {
    frameSamples += 1;
    frameTotal += duration;
    if (frameSamples < SAMPLE_SIZE) {
      return;
    }
    const average = frameTotal / frameSamples;
    frameSamples = 0;
    frameTotal = 0;
    if (average > SLOW_FRAME_MS && flakes.length > MIN_FLAKES) {
      degrade();
    }
  };

  const stop = () => {
    if (frameId !== null) {
      cancelAnimationFrame(frameId);
      frameId = null;
    }
    lastTime = 0;
  };

  const tick = (time: number) => {
    frameId = null;
    if (!context) {
      return;
    }
    const elapsed = lastTime === 0 ? 0 : time - lastTime;
    lastTime = time;
    if (elapsed > 0) {
      sampleFrameTime(elapsed);
    }
    stepFlakes(flakes, { bounds, physics, dt: elapsed / 1000, random: Math.random });
    draw();
    frameId = requestAnimationFrame(tick);
  };

  const start = () => {
    if (frameId !== null || !context) {
      return;
    }
    lastTime = 0;
    frameId = requestAnimationFrame(tick);
  };

  const handleVisibility = () => {
    if (document.hidden) {
      stop();
      return;
    }
    start();
  };

  const handleResize = () => {
    fitToWindow();
    draw();
  };

  return {
    mount() {
      if (canvas) {
        return;
      }
      const element = document.createElement("canvas");
      const rendering = element.getContext("2d");
      if (!rendering) {
        return;
      }
      element.className = "xmas-snow";
      element.setAttribute("aria-hidden", "true");
      element.style.zIndex = String(zIndex);
      (document.body ?? document.documentElement).append(element);
      canvas = element;
      context = rendering;
      if (style === "crystals") {
        stamps = CRYSTAL_SHAPES.map((shape) =>
          stampCrystal(shape, MAX_CRYSTAL_SIZE * MAX_PIXEL_RATIO, color),
        );
      }
      fitToWindow();
      document.addEventListener("visibilitychange", handleVisibility);
      window.addEventListener("resize", handleResize);
      start();
    },

    unmount() {
      stop();
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("resize", handleResize);
      canvas?.remove();
      canvas = null;
      context = null;
      stamps = [];
      flakes = [];
      frameSamples = 0;
      frameTotal = 0;
      degraded = false;
    },
  };
}
