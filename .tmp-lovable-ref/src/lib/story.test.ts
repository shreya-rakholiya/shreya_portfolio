import { describe, expect, it } from 'vitest';
import { storyBeat, textPush } from './story';

describe('storyBeat', () => {
  it('starts seated on the stone hand', () => expect(storyBeat(0)).toBe('perch'));
  it('waves once the hands part', () => expect(storyBeat(0.3)).toBe('wave'));
  it('walks in the middle of the story', () => expect(storyBeat(0.6)).toBe('walk'));
  it('ends sitting at the desk', () => expect(storyBeat(0.9)).toBe('desk'));
});

describe('text pushing', () => {
  it('keeps the name present before the character makes contact', () => {
    expect(textPush(0.5)).toEqual({ travel: 0, opacity: 1 });
    expect(textPush(0.54)).toEqual({ travel: 0, opacity: 1 });
  });
  it('moves the name only during the push, without fading before contact', () => {
    expect(textPush(0.62).travel).toBeCloseTo(0.5);
    expect(textPush(0.62).opacity).toBe(1);
    expect(textPush(0.7)).toEqual({ travel: 1, opacity: 1 });
  });
  it('reverses the same movement when scrolling back', () => {
    expect(textPush(0.6).travel).toBeLessThan(textPush(0.65).travel);
    expect(textPush(0.8).opacity).toBe(0);
  });
});
