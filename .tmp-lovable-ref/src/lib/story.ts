/** Scroll story beats for the opening scene, keyed on 0 → 1 progress through the pinned section. */
export type Beat = 'perch' | 'wave' | 'walk' | 'desk';

export const BEAT_STARTS: Record<Beat, number> = { perch: 0, wave: 0.2, walk: 0.5, desk: 0.72 };

export const PUSH_START = 0.54;
export const PUSH_END = 0.7;

function smoothSpan(p: number, start: number, end: number) {
  const t = Math.min(Math.max((p - start) / (end - start), 0), 1);
  return t * t * (3 - 2 * t);
}

/** The name stays present through contact and travels with the walking character. */
export function textPush(p: number) {
  return {
    travel: smoothSpan(p, PUSH_START, PUSH_END),
    opacity: smoothSpan(p, 0.24, 0.34) * (1 - smoothSpan(p, 0.72, 0.78)),
  };
}

export function storyBeat(p: number): Beat {
  if (p >= BEAT_STARTS.desk) return 'desk';
  if (p >= BEAT_STARTS.walk) return 'walk';
  if (p >= BEAT_STARTS.wave) return 'wave';
  return 'perch';
}
