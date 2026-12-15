import { describe, expect, it } from 'vitest';
import { CHARACTERS } from '../data/mahabharata';
import { CARD_H, CARD_W, computeChartLayout } from './chartLayout';

function assertNoOverlap(ids: Set<string>) {
  const { points } = computeChartLayout(ids);
  expect(points.size).toBe(ids.size);
  const list = [...points.entries()];
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const [ai, a] = list[i];
      const [bi, b] = list[j];
      const overlap =
        Math.abs(a.x - b.x) < CARD_W && Math.abs(a.y - b.y) < CARD_H;
      expect(overlap, `${ai} overlaps ${bi}`).toBe(false);
    }
  }
}

describe('family chart layout', () => {
  it('places every character without overlapping cards', () => {
    assertNoOverlap(new Set(CHARACTERS.map((c) => c.id)));
  });

  it('handles a small subset and empty input', () => {
    assertNoOverlap(new Set(['arjuna', 'subhadra', 'abhimanyu', 'krishna']));
    expect(computeChartLayout(new Set()).points.size).toBe(0);
  });

  it('keeps spouses in the same generation adjacent', () => {
    const { points } = computeChartLayout(new Set(CHARACTERS.map((c) => c.id)));
    const a = points.get('pandu')!;
    const b = points.get('kunti')!;
    expect(a.y).toBe(b.y);
    expect(Math.abs(a.x - b.x)).toBeLessThan(CARD_W * 3.5);
  });

  it('puts parents above children', () => {
    const { points } = computeChartLayout(new Set(CHARACTERS.map((c) => c.id)));
    for (const c of CHARACTERS) {
      for (const p of c.parents) {
        expect(points.get(p.id)!.y).toBeLessThan(points.get(c.id)!.y);
      }
    }
  });
});
