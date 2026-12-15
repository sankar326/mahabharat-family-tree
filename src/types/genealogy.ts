export type HouseId =
  | 'divine'
  | 'kuru-ancestors'
  | 'pandava'
  | 'kaurava'
  | 'yadava'
  | 'panchala'
  | 'allied';

export type ParentRelation = 'biological' | 'divine' | 'niyoga' | 'adoptive';

export type CharacterRole =
  | 'deity'
  | 'sage'
  | 'monarch'
  | 'matriarch'
  | 'guardian'
  | 'warrior'
  | 'queen'
  | 'heir';

export interface ParentLink {
  id: string;
  relation: ParentRelation;
  note?: string;
}

export interface SpouseLink {
  id: string;
  note?: string;
}

export interface CharacterNode {
  id: string;
  name: string;
  sanskrit: string;
  epithet: string;
  generation: number;
  house: HouseId;
  role: CharacterRole;
  gender: 'male' | 'female' | 'other';
  parents: ParentLink[];
  spouses: SpouseLink[];
  summary: string;
  kurukshetraSide?: 'pandava' | 'kaurava' | 'neutral' | 'divine' | 'pre-war' | 'post-war';
  notableAsset?: string;
}

export interface HouseMeta {
  id: HouseId;
  label: string;
  sanskrit: string;
  colorHex: string;
  accentHex: string;
  description: string;
}

export type LayoutMode = 'hierarchy' | 'mandala';

export type ViewScope = 'core' | 'chapters' | 'full';

export type ChapterId = 'origins' | 'vow-niyoga' | 'kurukshetra' | 'restoration';

export type FocusDepth = 'direct' | 'lineage';

export interface StoryChapter {
  id: ChapterId;
  step: number;
  title: string;
  sanskrit: string;
  summary: string;
  characterIds: string[];
  focusCharacterId: string;
}
