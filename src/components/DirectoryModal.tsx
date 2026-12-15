import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { CHARACTERS, HOUSES } from '../data/mahabharata';
import { useI18n } from '../i18n/I18nProvider';

interface DirectoryModalProps {
  open: boolean;
  selectedId: string | null;
  onClose: () => void;
  onSelectCharacter: (id: string) => void;
}

export function DirectoryModal({
  open,
  selectedId,
  onClose,
  onSelectCharacter,
}: DirectoryModalProps) {
  const { t, person, generation } = useI18n();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const filterId = useId();
  const [filter, setFilter] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Progressive enhancement fallback for browsers lacking <dialog closedby="any">
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = outside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && outside(e)) {
        dialog.close();
      }
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  const groupedByGeneration = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const groups = new Map<number, typeof CHARACTERS>();
    for (const char of CHARACTERS) {
      const p = person(char);
      if (
        q &&
        !char.name.toLowerCase().includes(q) &&
        !p.name.toLowerCase().includes(q) &&
        !char.sanskrit.includes(q) &&
        !char.epithet.toLowerCase().includes(q) &&
        !p.epithet.toLowerCase().includes(q) &&
        !t(`house.${char.house}`).toLowerCase().includes(q)
      ) {
        continue;
      }
      const list = groups.get(char.generation) ?? [];
      list.push(char);
      groups.set(char.generation, list);
    }
    return [...groups.entries()].sort((a, b) => a[0] - b[0]);
  }, [filter, t, person]);

  return (
    <dialog
      ref={dialogRef}
      className="directory-dialog"
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = '';
        onClose();
      }}
    >
      <div className="dialog-header">
        <div>
          <h1 id={titleId} className="dialog-title">
            {t('dir.title')}
          </h1>
          <p className="dialog-subtitle">
            {t('dir.sub', { n: CHARACTERS.length })}
          </p>
        </div>

        <button
          type="button"
          className="inspector-close"
          onClick={() => dialogRef.current?.close()}
          aria-label={t('insp.close', { name: t('index') })}
          autoFocus
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <div className="dialog-filter-bar">
        <label htmlFor={filterId} className="visually-hidden">
          {t('dir.filter')}
        </label>
        <input
          id={filterId}
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder={t('dir.filter')}
        />
      </div>

      <div className="dialog-scroll">
        {groupedByGeneration.length === 0 ? (
          <p className="empty-state">{t('dir.empty', { q: filter })}</p>
        ) : (
          groupedByGeneration.map(([gen, chars]) => {
            const genMeta = generation(gen);
            return (
              <section key={gen} className="dir-gen-section">
                <h2 className="dir-gen-heading">
                  <span>{t('gen.heading', { n: gen })}: {genMeta.title}</span>
                  <span className="dir-gen-era">{genMeta.era}</span>
                </h2>
                <ul className="dir-card-grid">
                  {chars.map((char) => {
                    const house = HOUSES[char.house];
                    const isSelected = char.id === selectedId;
                    return (
                      <li key={char.id}>
                        <button
                          type="button"
                          className={`dir-card ${isSelected ? 'is-selected' : ''}`}
                          onClick={() => {
                            onSelectCharacter(char.id);
                            dialogRef.current?.close();
                          }}
                        >
                          <div className="dir-card-top">
                            <span
                              className="house-dot"
                              style={{ backgroundColor: house.colorHex }}
                              aria-hidden="true"
                            />
                            <strong>{person(char).name}</strong>
                            <span lang="sa" className="dir-card-sa">
                              {char.sanskrit}
                            </span>
                          </div>
                          <span className="dir-card-ep">{person(char).epithet}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })
        )}
      </div>
    </dialog>
  );
}
