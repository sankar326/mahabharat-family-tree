import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, HelpCircle, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { useI18n } from './i18n/I18nProvider';
import { DirectoryModal } from './components/DirectoryModal';
import { FamilyChart, type CameraAction } from './components/FamilyChart';
import { InspectorPanel } from './components/InspectorPanel';
import { TopBar } from './components/TopBar';
import { CHARACTERS, CHARACTER_MAP, HOUSES } from './data/mahabharata';
import { CHAPTER_MAP, CORE_CHARACTER_IDS, STORY_CHAPTERS } from './data/stories';
import type { ChapterId, FocusDepth, HouseId, ViewScope } from './types/genealogy';

function getInitialCharacterFromHash(): string | null {
  const hash = window.location.hash;
  if (hash.startsWith('#character=')) {
    const id = decodeURIComponent(hash.slice('#character='.length));
    if (CHARACTER_MAP.has(id)) return id;
  }
  return null;
}

function getInitialTheme(): 'dark' | 'light' {
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  return 'dark';
}

export function App() {
  const { t, person, chapter } = useI18n();
  const initialChar = getInitialCharacterFromHash();
  const [selectedId, setSelectedId] = useState<string | null>(initialChar);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewScope, setViewScope] = useState<ViewScope>('core');
  const [activeChapter, setActiveChapter] = useState<ChapterId>('origins');
  const [revealedIds, setRevealedIds] = useState<Set<string>>(() =>
    initialChar ? new Set([initialChar]) : new Set()
  );
  const [activeHouse, setActiveHouse] = useState<HouseId | 'all'>('all');
  const [focusLineage, setFocusLineage] = useState(false);
  const [focusDepth, setFocusDepth] = useState<FocusDepth>('direct');
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => getInitialTheme());
  const [cameraAction, setCameraAction] = useState<CameraAction | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => {
      setTheme(e.matches ? 'dark' : 'light');
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (selectedId) {
      const nextHash = `#character=${encodeURIComponent(selectedId)}`;
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, '', nextHash);
      }
    } else if (window.location.hash.startsWith('#character=')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, [selectedId]);

  const visibleIds = useMemo(() => {
    if (viewScope === 'full') {
      return new Set(CHARACTERS.map((c) => c.id));
    }
    const base =
      viewScope === 'core'
        ? new Set(CORE_CHARACTER_IDS)
        : new Set(CHAPTER_MAP.get(activeChapter)?.characterIds ?? []);
    for (const id of revealedIds) {
      base.add(id);
    }
    return base;
  }, [viewScope, activeChapter, revealedIds]);

  const handleSelectCharacter = useCallback((id: string | null) => {
    if (id) {
      setRevealedIds((prev) => {
        if (prev.has(id)) return prev;
        const next = new Set(prev);
        next.add(id);
        return next;
      });
    } else {
      setFocusLineage(false);
    }
    setSelectedId(id);
  }, []);

  const handleScopeChange = useCallback((scope: ViewScope) => {
    setViewScope(scope);
    setRevealedIds(new Set());
    setSelectedId(null);
    setFocusLineage(false);
    if (scope !== 'full') {
      setActiveHouse('all');
    }
  }, []);

  const handleChapterChange = useCallback((chapterId: ChapterId) => {
    setActiveChapter(chapterId);
    setRevealedIds(new Set());
    setSelectedId(null);
    setFocusLineage(false);
  }, []);

  const handleRevealDirectFamily = useCallback((ids: string[]) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      for (const id of ids) next.add(id);
      return next;
    });
  }, []);

  const triggerCamera = useCallback((type: CameraAction['type']) => {
    setCameraAction({ type, nonce: Date.now() + Math.random() });
  }, []);

  const currentChapter = CHAPTER_MAP.get(activeChapter) ?? STORY_CHAPTERS[0];
  const currentChapterIdx = STORY_CHAPTERS.findIndex((c) => c.id === activeChapter);
  const hoveredChar = hoveredId ? CHARACTER_MAP.get(hoveredId) : null;
  const selectedChar = selectedId ? CHARACTER_MAP.get(selectedId) : null;

  const liveAnnouncement = useMemo(() => {
    if (selectedChar) {
      return `${person(selectedChar).name}, ${person(selectedChar).epithet}, ${t(`house.${selectedChar.house}`)}, ${t('gen', { n: selectedChar.generation })}.`;
    }
    if (viewScope === 'chapters') {
      return `${currentChapter.step}: ${chapter(currentChapter).title}.`;
    }
    if (viewScope === 'core') {
      return `Core Epic view with ${visibleIds.size} key figures.`;
    }
    return `Full dynasty view with ${CHARACTERS.length} figures.`;
  }, [selectedChar, viewScope, currentChapter, visibleIds.size, t, person, chapter]);

  return (
    <div className="app-shell">
      <a href="#main-stage" className="skip-link visually-hidden">
        {t('skip')}
      </a>

      <TopBar
        searchQuery={searchQuery}
        viewScope={viewScope}
        activeHouse={activeHouse}
        theme={theme}
        onSearchChange={setSearchQuery}
        onSelectCharacter={(id) => {
          handleSelectCharacter(id);
          setSearchQuery('');
        }}
        onScopeChange={handleScopeChange}
        onHouseChange={setActiveHouse}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onOpenDirectory={() => setDirectoryOpen(true)}
      />

      <main id="main-stage" tabIndex={-1} className="stage-container">
        <FamilyChart
          visibleIds={visibleIds}
          selectedId={selectedId}
          hoveredId={hoveredId}
          activeHouse={activeHouse}
          focusLineage={focusLineage}
          focusDepth={focusDepth}
          cameraAction={cameraAction}
          onSelectCharacter={handleSelectCharacter}
          onHoverCharacter={setHoveredId}
        />

        {selectedId && (
          <InspectorPanel
            characterId={selectedId}
            visibleIds={visibleIds}
            focusLineage={focusLineage}
            focusDepth={focusDepth}
            onSelectCharacter={handleSelectCharacter}
            onRevealDirectFamily={handleRevealDirectFamily}
            onClose={() => handleSelectCharacter(null)}
            onToggleFocusLineage={() => setFocusLineage((v) => !v)}
            onFocusDepthChange={setFocusDepth}
            onFocusCamera={() => triggerCamera('focus-selected')}
          />
        )}

        {hoveredChar && hoveredChar.id !== selectedId && (
          <div className="hover-pill" aria-hidden="true">
            <span
              className="house-dot"
              style={{ backgroundColor: HOUSES[hoveredChar.house].colorHex }}
            />
            <strong>{person(hoveredChar).name}</strong>
            <span lang="sa" className="hover-sa">
              {hoveredChar.sanskrit}
            </span>
            <span className="hover-ep">• {person(hoveredChar).epithet}</span>
          </div>
        )}

        <div className="bottom-hud">
          {viewScope === 'chapters' ? (
            <section className="story-bar" aria-label={t('scope.chapters')}>
              <div className="story-steps">
                {STORY_CHAPTERS.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    className={`story-step-pill ${ch.id === activeChapter ? 'is-active' : ''}`}
                    aria-pressed={ch.id === activeChapter}
                    onClick={() => handleChapterChange(ch.id)}
                  >
                    <span className="story-step-num">{ch.step}</span>
                    <span>{chapter(ch).title}</span>
                  </button>
                ))}
              </div>
              <div className="story-caption-row">
                <p className="story-caption">
                  <strong>{chapter(currentChapter).title}:</strong> {chapter(currentChapter).summary}
                </p>
                <div className="story-nav-arrows">
                  <button
                    type="button"
                    className="cam-btn"
                    aria-label={t('prev')}
                    disabled={currentChapterIdx <= 0}
                    onClick={() => handleChapterChange(STORY_CHAPTERS[currentChapterIdx - 1].id)}
                  >
                    <ChevronLeft size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="cam-btn"
                    aria-label={t('next')}
                    disabled={currentChapterIdx >= STORY_CHAPTERS.length - 1}
                    onClick={() => handleChapterChange(STORY_CHAPTERS[currentChapterIdx + 1].id)}
                  >
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </section>
          ) : (
            <div className="guide-pill">
              <span>
                {viewScope === 'core'
                  ? t('hint.core', { n: visibleIds.size })
                  : t('hint.full', { n: CHARACTERS.length })}
              </span>
              {viewScope === 'core' && (
                <button
                  type="button"
                  className="guide-link-btn"
                  onClick={() => handleScopeChange('chapters')}
                >
                  {t('story.link')}
                </button>
              )}
            </div>
          )}

          <div className="bottom-right-controls">
            <button
              type="button"
              className="cam-btn cam-btn-wide"
              popoverTarget="edge-legend-popover"
            >
              <HelpCircle size={15} aria-hidden="true" />
              <span>{t('legend')}</span>
            </button>

            <div
              id="edge-legend-popover"
              popover="auto"
              className="legend-popover"
              aria-label={t('legend')}
            >
              <h2 className="legend-popover-title">{t('legend.lines')}</h2>
              <ul className="legend-popover-list">
                <li className="legend-item">
                  <span className="legend-line legend-bio" aria-hidden="true" />
                  <span>{t('line.birth')}</span>
                </li>
                <li className="legend-item">
                  <span className="legend-line legend-divine" aria-hidden="true" />
                  <span>{t('line.divine')}</span>
                </li>
                <li className="legend-item">
                  <span className="legend-line legend-niyoga" aria-hidden="true" />
                  <span>{t('line.niyoga')}</span>
                </li>
                <li className="legend-item">
                  <span className="legend-line legend-adoptive" aria-hidden="true" />
                  <span>{t('line.adoptive')}</span>
                </li>
                <li className="legend-item">
                  <span className="legend-line legend-spouse" aria-hidden="true" />
                  <span>{t('line.marriage')}</span>
                </li>
              </ul>
              <h2 className="legend-popover-title">{t('legend.houses')}</h2>
              <ul className="legend-house-grid">
                {Object.values(HOUSES).map((h) => (
                  <li key={h.id} className="legend-item">
                    <span
                      className="house-dot"
                      style={{ backgroundColor: h.colorHex }}
                      aria-hidden="true"
                    />
                    <span>{t(`house.${h.id}`)}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="camera-controls" role="group" aria-label={t('zoom.in') + ' / ' + t('zoom.out')}>
              <button
                type="button"
                className="cam-btn"
                onClick={() => triggerCamera('zoom-in')}
                aria-label={t('zoom.in')}
              >
                <ZoomIn size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="cam-btn"
                onClick={() => triggerCamera('zoom-out')}
                aria-label={t('zoom.out')}
              >
                <ZoomOut size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="cam-btn cam-btn-wide"
                onClick={() => triggerCamera('reset')}
              >
                <RotateCcw size={15} aria-hidden="true" />
                <span>{t('fit')}</span>
              </button>
            </div>
          </div>
        </div>
      </main>

      <div className="visually-hidden" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      <DirectoryModal
        open={directoryOpen}
        selectedId={selectedId}
        onClose={() => setDirectoryOpen(false)}
        onSelectCharacter={handleSelectCharacter}
      />
    </div>
  );
}

export default App;
