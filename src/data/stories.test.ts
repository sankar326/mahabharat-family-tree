import { describe, expect, it } from 'vitest';
import { CHARACTER_MAP } from './mahabharata';
import { CORE_CHARACTER_IDS, STORY_CHAPTERS, getDirectNeighborhood } from './stories';

describe('Story Chapters & Progressive Disclosure', () => {
  it('validates all character IDs in Core Epic and Story Chapters exist', () => {
    for (const id of CORE_CHARACTER_IDS) {
      expect(CHARACTER_MAP.has(id), `Invalid core ID: ${id}`).toBe(true);
    }

    for (const chapter of STORY_CHAPTERS) {
      expect(CHARACTER_MAP.has(chapter.focusCharacterId)).toBe(true);
      for (const id of chapter.characterIds) {
        expect(CHARACTER_MAP.has(id), `Invalid chapter ${chapter.id} ID: ${id}`).toBe(true);
      }
    }
  });

  it('computes concise 1-hop direct neighborhood for Bhishma', () => {
    const neighbors = getDirectNeighborhood('bhishma');
    expect(neighbors.has('bhishma')).toBe(true);
    expect(neighbors.has('shantanu')).toBe(true);
    expect(neighbors.has('ganga')).toBe(true);
    expect(neighbors.has('chitrangada')).toBe(true);
    expect(neighbors.has('vichitravirya')).toBe(true);
    expect(neighbors.has('brahma')).toBe(false);
    expect(neighbors.has('janamejaya')).toBe(false);
  });
});
