export type Random = () => number;

type Point = readonly [x: number, y: number];
type Stroke = readonly Point[];

export interface CrystalShape {
  arm: readonly Stroke[];
  thickness: number;
}

export interface Crystal {
  shape: number;
  angle: number;
  spin: number;
}

const ARMS = 6;
const ARM_ANGLE = (Math.PI * 2) / ARMS;
const RING = 0.4;
const RING_CORNER: Point = [RING * Math.sin(ARM_ANGLE), -RING * Math.cos(ARM_ANGLE)];
const MIN_SPIN = 0.15;
const MAX_SPIN = 0.6;

export const STAR_SHAPE = 0;
export const STAR_MAX_SIZE = 13;
export const CRYSTAL_SHAPES: readonly CrystalShape[] = [
  { arm: [[[0, 0], [0, -0.9]]], thickness: 0.18 },
  {
    arm: [
      [[0, 0], [0, -0.66]],
      [[-0.25, -0.86], [0, -0.66], [0.25, -0.86]],
    ],
    thickness: 0.16,
  },
  {
    arm: [
      [[0, -RING], RING_CORNER],
      [[0, -RING], [0, -0.7]],
      [[-0.2, -0.88], [0, -0.7], [0.2, -0.88]],
    ],
    thickness: 0.16,
  },
  {
    arm: [
      [[0, 0], [0, -0.92]],
      [[-0.23, -0.72], [0, -0.5], [0.23, -0.72]],
    ],
    thickness: 0.13,
  },
];

export function growCrystal(size: number, random: Random): Crystal {
  const elaborate = CRYSTAL_SHAPES.length - 1;
  const direction = random() < 0.5 ? -1 : 1;
  return {
    shape: size < STAR_MAX_SIZE ? STAR_SHAPE : 1 + Math.floor(random() * elaborate),
    angle: random() * ARM_ANGLE,
    spin: direction * (MIN_SPIN + random() * (MAX_SPIN - MIN_SPIN)),
  };
}

export function stampCrystal(shape: CrystalShape, size: number, color: string): HTMLCanvasElement {
  const stamp = document.createElement("canvas");
  stamp.width = size;
  stamp.height = size;
  const context = stamp.getContext("2d");
  if (!context) {
    return stamp;
  }
  context.translate(size / 2, size / 2);
  context.scale(size / 2, size / 2);
  context.strokeStyle = color;
  context.lineWidth = shape.thickness;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.beginPath();
  for (let arm = 0; arm < ARMS; arm += 1) {
    for (const stroke of shape.arm) {
      stroke.forEach(([x, y], index) => {
        if (index === 0) {
          context.moveTo(x, y);
        } else {
          context.lineTo(x, y);
        }
      });
    }
    context.rotate(ARM_ANGLE);
  }
  context.stroke();
  return stamp;
}
