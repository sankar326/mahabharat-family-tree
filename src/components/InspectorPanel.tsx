import { Crosshair, Eye, GitFork, PlusCircle, Sparkles, Sword, Users, X } from 'lucide-react';
import {
  CHARACTER_MAP,
  HOUSES,
  getChildren,
  getParents,
  getSiblings,
  getSpouses,
} from '../data/mahabharata';
import { useI18n } from '../i18n/I18nProvider';
import type { MessageKey } from '../i18n/messages';
import type { FocusDepth, ParentRelation } from '../types/genealogy';

interface InspectorPanelProps {
  characterId: string;
  visibleIds: Set<string>;
  focusLineage: boolean;
  focusDepth: FocusDepth;
  onSelectCharacter: (id: string) => void;
  onRevealDirectFamily: (ids: string[]) => void;
  onClose: () => void;
  onToggleFocusLineage: () => void;
  onFocusDepthChange: (depth: FocusDepth) => void;
  onFocusCamera: () => void;
}

const RELATION_BADGE: Record<ParentRelation, MessageKey> = {
  biological: 'rel.birth',
  divine: 'rel.divine',
  niyoga: 'rel.niyoga',
  adoptive: 'rel.adoptive',
};

const SIDE_KEYS: Partial<Record<string, MessageKey>> = {
  pandava: 'house.pandava',
  kaurava: 'house.kaurava',
  divine: 'house.divine',
};

export function InspectorPanel({
  characterId,
  visibleIds,
  focusLineage,
  focusDepth,
  onSelectCharacter,
  onRevealDirectFamily,
  onClose,
  onToggleFocusLineage,
  onFocusDepthChange,
  onFocusCamera,
}: InspectorPanelProps) {
  const { t, person, generation, note: tNote } = useI18n();
  const char = CHARACTER_MAP.get(characterId);
  if (!char) return null;

  const house = HOUSES[char.house];
  const genInfo = generation(char.generation);
  const me = person(char);
  const parents = getParents(char.id);
  const spouses = getSpouses(char.id);
  const children = getChildren(char.id);
  const siblings = getSiblings(char.id);

  const hiddenDirectIds = [
    ...parents.map((p) => p.character.id),
    ...spouses.map((s) => s.character.id),
    ...children.map((c) => c.id),
    ...siblings.map((s) => s.id),
  ].filter((id, idx, arr) => arr.indexOf(id) === idx && !visibleIds.has(id));

  return (
    <aside className="inspector-panel" aria-label={me.name}>
      <div className="inspector-header">
        <div className="inspector-badges">
          <span
            className="house-badge"
            style={{
              borderColor: house.colorHex,
              color: house.colorHex,
            }}
          >
            <span className="house-dot" style={{ backgroundColor: house.colorHex }} aria-hidden="true" />
            {t(`house.${char.house}`)}
          </span>
          <span className="gen-badge">
            {t('gen', { n: char.generation })} • {genInfo.era}
          </span>
        </div>

        <button
          type="button"
          className="inspector-close"
          onClick={onClose}
          aria-label={t('insp.close', { name: me.name })}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="inspector-title-block">
        <h2 className="inspector-name">{me.name}</h2>
        <p className="inspector-sanskrit" lang="sa">
          {char.sanskrit}
        </p>
        <p className="inspector-epithet">{me.epithet}</p>
      </div>

      <div className="inspector-focus-bar">
        <div className="segmented-toggle" role="group" aria-label={t('insp.near') + ' / ' + t('insp.lineage')}>
          <button
            type="button"
            className={`seg-btn ${focusDepth === 'direct' ? 'is-active' : ''}`}
            aria-pressed={focusDepth === 'direct'}
            onClick={() => onFocusDepthChange('direct')}
          >
            <Users size={13} aria-hidden="true" />
            <span>{t('insp.near')}</span>
          </button>
          <button
            type="button"
            className={`seg-btn ${focusDepth === 'lineage' ? 'is-active' : ''}`}
            aria-pressed={focusDepth === 'lineage'}
            onClick={() => onFocusDepthChange('lineage')}
          >
            <GitFork size={13} aria-hidden="true" />
            <span>{t('insp.lineage')}</span>
          </button>
        </div>

        <div className="inspector-quick-actions">
          <button
            type="button"
            className={`action-chip ${focusLineage ? 'is-active' : ''}`}
            aria-pressed={focusLineage}
            onClick={onToggleFocusLineage}
          >
            <Eye size={14} aria-hidden="true" />
            <span>{focusLineage ? t('insp.showAll') : t('insp.hide')}</span>
          </button>

          <button type="button" className="action-chip" onClick={onFocusCamera}>
            <Crosshair size={14} aria-hidden="true" />
            <span>{t('insp.find')}</span>
          </button>
        </div>
      </div>

      {hiddenDirectIds.length > 0 && (
        <button
          type="button"
          className="reveal-btn"
          onClick={() => onRevealDirectFamily(hiddenDirectIds)}
        >
          <PlusCircle size={15} aria-hidden="true" />
          <span>{t('insp.reveal', { n: hiddenDirectIds.length })}</span>
        </button>
      )}

      <p className="inspector-summary">{me.summary}</p>

      {(char.notableAsset || char.kurukshetraSide) && (
        <div className="inspector-meta-grid">
          {char.kurukshetraSide && (
            <div className="meta-card">
              <span className="meta-label">
                <Sword size={13} aria-hidden="true" /> {t('insp.allegiance')}
              </span>
              <span className="meta-value">{SIDE_KEYS[char.kurukshetraSide] ? t(SIDE_KEYS[char.kurukshetraSide]!) : char.kurukshetraSide.replace('-', ' ')}</span>
            </div>
          )}
          {char.notableAsset && (
            <div className="meta-card">
              <span className="meta-label">
                <Sparkles size={13} aria-hidden="true" /> {t('insp.emblem')}
              </span>
              <span className="meta-value">{me.asset}</span>
            </div>
          )}
        </div>
      )}

      <div className="lineage-sections">
        {parents.length > 0 && (
          <section className="lineage-group" aria-labelledby="rel-parents">
            <h3 id="rel-parents" className="lineage-heading">
              {t('sec.parents', { n: parents.length })}
            </h3>
            <ul className="relative-list">
              {parents.map(({ character, relation, note }) => {
                const isHidden = !visibleIds.has(character.id);
                return (
                  <li key={`${character.id}-${relation}`}>
                    <button
                      type="button"
                      className="relative-chip"
                      onClick={() => onSelectCharacter(character.id)}
                    >
                      <span
                        className="house-dot"
                        style={{ backgroundColor: HOUSES[character.house].colorHex }}
                        aria-hidden="true"
                      />
                      <span className="relative-chip-body">
                        <span className="relative-name">
                          {person(character).name}
                          {isHidden && <span className="reveal-pill"> {t('show')}</span>}
                        </span>
                        <span className={`rel-tag rel-${relation}`}>
                          {t(RELATION_BADGE[relation])}
                          {note ? ` • ${tNote(note)}` : ''}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {spouses.length > 0 && (
          <section className="lineage-group" aria-labelledby="rel-spouses">
            <h3 id="rel-spouses" className="lineage-heading">
              {t('sec.spouses', { n: spouses.length })}
            </h3>
            <ul className="relative-list">
              {spouses.map(({ character, note }) => {
                const isHidden = !visibleIds.has(character.id);
                return (
                  <li key={character.id}>
                    <button
                      type="button"
                      className="relative-chip"
                      onClick={() => onSelectCharacter(character.id)}
                    >
                      <span
                        className="house-dot"
                        style={{ backgroundColor: HOUSES[character.house].colorHex }}
                        aria-hidden="true"
                      />
                      <span className="relative-chip-body">
                        <span className="relative-name">
                          {person(character).name}
                          {isHidden && <span className="reveal-pill"> {t('show')}</span>}
                        </span>
                        {note && <span className="rel-tag">{tNote(note)}</span>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {children.length > 0 && (
          <section className="lineage-group" aria-labelledby="rel-children">
            <h3 id="rel-children" className="lineage-heading">
              {t('sec.desc', { n: children.length })}
            </h3>
            <ul className="relative-list">
              {children.map((child) => {
                const isHidden = !visibleIds.has(child.id);
                return (
                  <li key={child.id}>
                    <button
                      type="button"
                      className="relative-chip"
                      onClick={() => onSelectCharacter(child.id)}
                    >
                      <span
                        className="house-dot"
                        style={{ backgroundColor: HOUSES[child.house].colorHex }}
                        aria-hidden="true"
                      />
                      <span className="relative-chip-body">
                        <span className="relative-name">
                          {person(child).name}
                          {isHidden && <span className="reveal-pill"> {t('show')}</span>}
                        </span>
                        <span className="rel-tag">{person(child).epithet}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {siblings.length > 0 && (
          <section className="lineage-group" aria-labelledby="rel-siblings">
            <h3 id="rel-siblings" className="lineage-heading">
              <Users size={13} aria-hidden="true" /> {t('sec.siblings', { n: siblings.length })}
            </h3>
            <ul className="relative-list relative-list-compact">
              {siblings.map((sib) => {
                const isHidden = !visibleIds.has(sib.id);
                return (
                  <li key={sib.id}>
                    <button
                      type="button"
                      className="relative-chip"
                      onClick={() => onSelectCharacter(sib.id)}
                    >
                      <span
                        className="house-dot"
                        style={{ backgroundColor: HOUSES[sib.house].colorHex }}
                        aria-hidden="true"
                      />
                      <span className="relative-name">
                        {person(sib).name}
                        {isHidden && <span className="reveal-pill"> +</span>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </aside>
  );
}
