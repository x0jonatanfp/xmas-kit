const BEAT_MS = 500;
const CYCLE_BEATS = 16;
const WAVE_GROUPS = 4;
const WAVE_STEP_MS = 55;

export const CAROL_DURATION_MS = CYCLE_BEATS * BEAT_MS;

export const CAROL_HITS = [
  { beat: 0, release: 0.82 },
  { beat: 1, release: 1.82 },
  { beat: 2, release: 3.45 },
  { beat: 4, release: 4.82 },
  { beat: 5, release: 5.82 },
  { beat: 6, release: 7.45 },
  { beat: 8, release: 8.82 },
  { beat: 9, release: 9.82 },
  { beat: 10, release: 10.82 },
  { beat: 11, release: 11.82 },
  { beat: 12, release: 14.2 },
] as const;

export function carolDelayMs(index: number, count: number): number {
  return Math.floor(index * WAVE_GROUPS / count) * WAVE_STEP_MS;
}

export function syncCarolPhase(event: AnimationEvent): void {
  if (
    !(event.target instanceof SVGElement) ||
    (event.animationName !== "xmas-lights-twinkle" && event.animationName !== "xmas-lights-glow")
  ) {
    return;
  }
  const animation = (event as AnimationEvent & { animation?: CSSAnimation }).animation ??
    event.target.getAnimations?.().find((item) =>
      "animationName" in item && item.animationName === event.animationName,
    );
  if (typeof animation?.startTime === "number") {
    const phase = animation.startTime % CAROL_DURATION_MS;
    event.target.style.setProperty("--xmas-carol-phase", `${phase}ms`);
  }
}

export function carolKeyframes(dim: number): string {
  const frame = (beat: number, opacity: number) =>
    `${Number((beat * 100 / CYCLE_BEATS).toFixed(4))}%{opacity:${opacity}}`;

  return [
    ...CAROL_HITS.flatMap(({ beat, release }) => [
      frame(beat, dim),
      frame(beat + 0.12, 1),
      frame(release - 0.4, 1),
      frame(release, dim),
    ]),
    frame(CYCLE_BEATS, dim),
  ].join("");
}
