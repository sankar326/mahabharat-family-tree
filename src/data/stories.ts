import { CHARACTER_MAP, getChildren, getParents, getSiblings, getSpouses } from './mahabharata';
import type { ChapterId, StoryChapter } from '../types/genealogy';

/**
 * Curated 20-figure backbone of the Mahabharata so first-time visitors
 * grasp the central conflict without visual overload.
 */
export const CORE_CHARACTER_IDS = new Set<string>([
  'shantanu',
  'bhishma',
  'vyasa',
  'dhritarashtra',
  'gandhari',
  'pandu',
  'kunti',
  'madri',
  'karna',
  'yudhishthira',
  'bhima',
  'arjuna',
  'nakula',
  'sahadeva',
  'draupadi',
  'duryodhana',
  'krishna',
  'subhadra',
  'abhimanyu',
  'parikshit',
]);

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 'origins',
    step: 1,
    title: 'Lunar Origins',
    sanskrit: 'चन्द्रवंश उद्भव',
    summary:
      'From Brahmā and Chandra through Emperor Yayāti, Bharata, and Kuru down to King Śāntanu of Hastināpura.',
    focusCharacterId: 'bharata',
    characterIds: [
      'brahma',
      'chandra',
      'yayati',
      'devayani',
      'sharmishtha',
      'puru',
      'yadu',
      'dushyanta',
      'shakuntala',
      'bharata',
      'kuru',
      'shantanu',
    ],
  },
  {
    id: 'vow-niyoga',
    step: 2,
    title: 'The Vow & Niyoga',
    sanskrit: 'भीष्म प्रतिज्ञा व नियोग',
    summary:
      'Bhīṣma’s celibacy vow and Vichitravīrya’s early passing led Satyavatī to summon Vyāsa, giving birth to Dhṛtarāṣṭra, Pāṇḍu, and Vidura.',
    focusCharacterId: 'vyasa',
    characterIds: [
      'parashara',
      'ganga',
      'shantanu',
      'satyavati',
      'bhishma',
      'vyasa',
      'chitrangada',
      'vichitravirya',
      'amba',
      'ambika',
      'ambalika',
      'dhritarashtra',
      'pandu',
      'vidura',
      'gandhari',
      'kunti',
      'madri',
    ],
  },
  {
    id: 'kurukshetra',
    step: 3,
    title: 'Kurukṣetra Era',
    sanskrit: 'कुरुक्षेत्र महासंग्राम',
    summary:
      'Divine boons to Kuntī and Mādrī produced the Pāṇḍavas and Karṇa, facing Duryodhana’s Kauravas alongside Kṛṣṇa and Pāñchāla.',
    focusCharacterId: 'arjuna',
    characterIds: [
      'surya',
      'dharma',
      'vayu',
      'indra',
      'ashwins',
      'dhritarashtra',
      'gandhari',
      'shakuni',
      'pandu',
      'kunti',
      'madri',
      'vasudeva',
      'devaki',
      'rohini',
      'drupada',
      'karna',
      'yudhishthira',
      'bhima',
      'arjuna',
      'nakula',
      'sahadeva',
      'duryodhana',
      'dushasana',
      'vikarna',
      'dushala',
      'yuyutsu',
      'draupadi',
      'dhrishtadyumna',
      'shikhandi',
      'krishna',
      'balarama',
      'subhadra',
    ],
  },
  {
    id: 'restoration',
    step: 4,
    title: 'Heirs & Restoration',
    sanskrit: 'परीक्षित् व जनमेजय',
    summary:
      'After the warriors and Upapāṇḍavas fell at Kurukṣetra, Abhimanyu’s son Parīkṣit and grandson Janamejaya carried the dynasty forward.',
    focusCharacterId: 'parikshit',
    characterIds: [
      'yudhishthira',
      'bhima',
      'arjuna',
      'nakula',
      'sahadeva',
      'draupadi',
      'duryodhana',
      'bhanumati',
      'karna',
      'krishna',
      'subhadra',
      'hidimbi',
      'ulupi',
      'chitrangada_manipura',
      'virata',
      'abhimanyu',
      'uttara',
      'ghatotkacha',
      'iravan',
      'babruvahana',
      'prativindhya',
      'sutasoma',
      'srutakarma',
      'shatanika',
      'srutasena',
      'lakshmana_kumara',
      'vrishasena',
      'pradyumna',
      'parikshit',
      'aniruddha',
      'janamejaya',
      'vajra',
    ],
  },
];

export const CHAPTER_MAP = new Map<ChapterId, StoryChapter>(
  STORY_CHAPTERS.map((ch) => [ch.id, ch])
);

/**
 * Returns the 1-hop immediate family neighborhood (parents, spouses, siblings, children)
 * for clutter-free ego-centric inspection.
 */
export function getDirectNeighborhood(characterId: string): Set<string> {
  const set = new Set<string>([characterId]);
  if (!CHARACTER_MAP.has(characterId)) return set;

  for (const p of getParents(characterId)) set.add(p.character.id);
  for (const s of getSpouses(characterId)) set.add(s.character.id);
  for (const c of getChildren(characterId)) set.add(c.id);
  for (const sib of getSiblings(characterId)) set.add(sib.id);
  return set;
}
