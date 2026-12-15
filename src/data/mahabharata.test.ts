import { describe, expect, it } from 'vitest';
import {
  CHARACTERS,
  CHARACTER_MAP,
  GENERATION_LABELS,
  HOUSES,
  getChildren,
  getLineageClosure,
  getParents,
  getSiblings,
  getSpouses,
} from './mahabharata';

describe('Mahabharata Genealogy Dataset', () => {
  it('has unique character IDs', () => {
    const ids = CHARACTERS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('resolves every parent and spouse reference to a valid character', () => {
    for (const char of CHARACTERS) {
      expect(HOUSES[char.house]).toBeDefined();
      expect(GENERATION_LABELS[char.generation]).toBeDefined();

      for (const parent of char.parents) {
        const parentNode = CHARACTER_MAP.get(parent.id);
        expect(parentNode, `Missing parent ${parent.id} for ${char.id}`).toBeDefined();
        expect(
          parentNode!.generation,
          `Parent ${parent.id} (${parentNode!.generation}) must precede ${char.id} (${char.generation})`
        ).toBeLessThan(char.generation);
      }

      for (const spouse of char.spouses) {
        const spouseNode = CHARACTER_MAP.get(spouse.id);
        expect(spouseNode, `Missing spouse ${spouse.id} for ${char.id}`).toBeDefined();
        expect(
          spouseNode!.spouses.some((s) => s.id === char.id),
          `Spouse link between ${char.id} and ${spouse.id} must be symmetric`
        ).toBe(true);
      }
    }
  });

  it('computes accurate Pandava lineage relationships for Arjuna', () => {
    const parents = getParents('arjuna').map((p) => p.character.id);
    expect(parents).toEqual(expect.arrayContaining(['indra', 'kunti', 'pandu']));

    const children = getChildren('arjuna').map((c) => c.id);
    expect(children).toEqual(
      expect.arrayContaining(['abhimanyu', 'iravan', 'babruvahana', 'srutakarma'])
    );

    const spouses = getSpouses('arjuna').map((s) => s.character.id);
    expect(spouses).toEqual(
      expect.arrayContaining(['draupadi', 'subhadra', 'ulupi', 'chitrangada_manipura'])
    );

    const siblings = getSiblings('arjuna').map((s) => s.id);
    expect(siblings).toEqual(
      expect.arrayContaining(['karna', 'yudhishthira', 'bhima', 'nakula', 'sahadeva'])
    );
  });

  it('computes complete ancestor/descendant closure for Parikshit', () => {
    const closure = getLineageClosure('parikshit');
    expect(closure.ancestors.has('abhimanyu')).toBe(true);
    expect(closure.ancestors.has('arjuna')).toBe(true);
    expect(closure.ancestors.has('subhadra')).toBe(true);
    expect(closure.ancestors.has('krishna')).toBe(false); // Krishna is maternal uncle, not direct ancestor
    expect(closure.ancestors.has('vasudeva')).toBe(true);
    expect(closure.ancestors.has('brahma')).toBe(true);
    expect(closure.descendants.has('janamejaya')).toBe(true);
  });
});
