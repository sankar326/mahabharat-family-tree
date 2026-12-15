import { useId, useMemo, useState } from 'react';
import {
  BookOpen,
  Compass,
  Globe,
  Layers,
  Moon,
  Search,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { MusicControl } from './MusicControl';
import { CHARACTERS, HOUSES } from '../data/mahabharata';
import { LANGUAGES, useI18n, type Lang } from '../i18n/I18nProvider';
import type { HouseId, ViewScope } from '../types/genealogy';

interface TopBarProps {
  searchQuery: string;
  viewScope: ViewScope;
  activeHouse: HouseId | 'all';
  theme: 'dark' | 'light';
  onSearchChange: (q: string) => void;
  onSelectCharacter: (id: string) => void;
  onScopeChange: (scope: ViewScope) => void;
  onHouseChange: (house: HouseId | 'all') => void;
  onToggleTheme: () => void;
  onOpenDirectory: () => void;
}

const HOUSE_ORDER: Array<HouseId | 'all'> = [
  'all',
  'pandava',
  'kaurava',
  'yadava',
  'panchala',
  'kuru-ancestors',
  'divine',
  'allied',
];

export function TopBar({
  searchQuery,
  viewScope,
  activeHouse,
  theme,
  onSearchChange,
  onSelectCharacter,
  onScopeChange,
  onHouseChange,
  onToggleTheme,
  onOpenDirectory,
}: TopBarProps) {
  const { t, lang, setLang, person } = useI18n();
  const searchInputId = useId();
  const [searchFocused, setSearchFocused] = useState(false);

  const matches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return CHARACTERS.filter((c) => {
      const p = person(c);
      return (
        c.name.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        c.sanskrit.includes(q) ||
        c.epithet.toLowerCase().includes(q) ||
        p.epithet.toLowerCase().includes(q) ||
        c.id.includes(q)
      );
    }).slice(0, 8);
  }, [searchQuery, person]);

  return (
    <header className="top-hud">
      <div className="hud-primary-row">
        <div className="brand-block">
          <div className="brand-emblem" aria-hidden="true">
            <Compass size={19} />
          </div>
          <div>
            <h1 className="brand-title">
              Mahābhārata <span className="brand-sanskrit" lang="sa">वंशावली</span>
            </h1>
            <p className="brand-subtitle">{t('brand.sub')}</p>
          </div>
        </div>

        <div className="segmented-toggle" role="group" aria-label={t('scope.chapters')}>
          <button
            type="button"
            className={`seg-btn ${viewScope === 'core' ? 'is-active' : ''}`}
            aria-pressed={viewScope === 'core'}
            onClick={() => onScopeChange('core')}
          >
            <Sparkles size={14} aria-hidden="true" />
            <span>{t('scope.core')}</span>
          </button>
          <button
            type="button"
            className={`seg-btn ${viewScope === 'chapters' ? 'is-active' : ''}`}
            aria-pressed={viewScope === 'chapters'}
            onClick={() => onScopeChange('chapters')}
          >
            <BookOpen size={14} aria-hidden="true" />
            <span>{t('scope.chapters')}</span>
          </button>
          <button
            type="button"
            className={`seg-btn ${viewScope === 'full' ? 'is-active' : ''}`}
            aria-pressed={viewScope === 'full'}
            onClick={() => onScopeChange('full')}
          >
            <Layers size={14} aria-hidden="true" />
            <span>{t('scope.full', { n: CHARACTERS.length })}</span>
          </button>
        </div>

        <div className="search-wrap">
          <label htmlFor={searchInputId} className="visually-hidden">
            {t('search.label')}
          </label>
          <div className="search-field">
            <Search size={15} className="search-icon" aria-hidden="true" />
            <input
              id={searchInputId}
              type="search"
              value={searchQuery}
              placeholder={t('search.ph')}
              onChange={(e) => onSearchChange(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => {
                window.setTimeout(() => setSearchFocused(false), 160);
              }}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) return;
                if (e.key === 'Enter' && matches.length > 0) {
                  e.preventDefault();
                  onSelectCharacter(matches[0].id);
                  setSearchFocused(false);
                } else if (e.key === 'Escape') {
                  onSearchChange('');
                  setSearchFocused(false);
                }
              }}
              autoComplete="off"
            />
            {searchQuery && (
              <button
                type="button"
                className="icon-clear-btn"
                aria-label={t('search.clear')}
                onClick={() => onSearchChange('')}
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          {searchFocused && matches.length > 0 && (
            <ul className="search-results" role="listbox" aria-label={t('search.results')}>
              {matches.map((char) => (
                <li key={char.id}>
                  <button
                    type="button"
                    className="search-result-item"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      onSelectCharacter(char.id);
                      setSearchFocused(false);
                    }}
                  >
                    <span
                      className="house-dot"
                      style={{ backgroundColor: HOUSES[char.house].colorHex }}
                      aria-hidden="true"
                    />
                    <span className="search-result-main">
                      <strong>{person(char).name}</strong>{' '}
                      <span lang="sa" className="search-result-sa">
                        {char.sanskrit}
                      </span>
                      <span className="search-result-ep">{person(char).epithet}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="hud-actions">
          <MusicControl />
          <label className="hud-btn lang-picker">
            <Globe size={15} aria-hidden="true" />
            <span className="visually-hidden">{t('lang')}</span>
            <select value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} lang={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className="hud-btn"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? t('theme.light') : t('theme.dark')}
          >
            {theme === 'dark' ? (
              <Sun size={15} aria-hidden="true" />
            ) : (
              <Moon size={15} aria-hidden="true" />
            )}
          </button>

          <button type="button" className="hud-btn hud-btn-accent" onClick={onOpenDirectory}>
            <BookOpen size={15} aria-hidden="true" />
            <span className="btn-label-desktop">{t('index')}</span>
          </button>
        </div>
      </div>

      {viewScope === 'full' && (
        <nav className="house-filter-bar" aria-label={t('house.filter')}>
          <ul className="house-pill-list">
            {HOUSE_ORDER.map((houseKey) => {
              const isAll = houseKey === 'all';
              const meta = isAll ? null : HOUSES[houseKey];
              const isActive = activeHouse === houseKey;
              return (
                <li key={houseKey}>
                  <button
                    type="button"
                    className={`house-pill ${isActive ? 'is-active' : ''}`}
                    aria-pressed={isActive}
                    onClick={() => onHouseChange(houseKey)}
                  >
                    {meta && (
                      <span
                        className="house-dot"
                        style={{ backgroundColor: meta.colorHex }}
                        aria-hidden="true"
                      />
                    )}
                    <span>{isAll ? t('house.all') : t(`house.${houseKey}`)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </header>
  );
}
