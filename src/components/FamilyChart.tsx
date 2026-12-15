import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { CHARACTER_MAP, HOUSES, getLineageClosure } from '../data/mahabharata';
import { useI18n } from '../i18n/I18nProvider';
import type { MessageKey } from '../i18n/messages';
import { getDirectNeighborhood } from '../data/stories';
import { CARD_H, CARD_W, computeChartLayout } from '../layout/chartLayout';
import type { CharacterNode, FocusDepth, HouseId, ParentRelation } from '../types/genealogy';

export interface CameraAction {
  type: 'reset' | 'zoom-in' | 'zoom-out' | 'focus-selected';
  nonce: number;
}

interface FamilyChartProps {
  visibleIds: Set<string>;
  selectedId: string | null;
  hoveredId: string | null;
  activeHouse: HouseId | 'all';
  focusLineage: boolean;
  focusDepth: FocusDepth;
  cameraAction: CameraAction | null;
  onSelectCharacter: (id: string | null) => void;
  onHoverCharacter: (id: string | null) => void;
}

interface Camera {
  x: number;
  y: number;
  k: number;
}

const K_MIN = 0.14;
const K_MAX = 1.8;
const FAR_ZOOM = 0.5;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function edgePath(px: number, py: number, cx: number, cy: number): string {
  const y1 = py + CARD_H / 2;
  const y2 = cy - CARD_H / 2;
  const d = Math.max(36, (y2 - y1) * 0.5);
  return `M${px},${y1} C${px},${y1 + d} ${cx},${y2 - d} ${cx},${y2}`;
}

function spousePath(ax: number, ay: number, bx: number, by: number): string {
  if (ay === by && Math.abs(ax - bx) < CARD_W * 1.3) {
    const left = ax < bx ? ax : bx;
    const right = ax < bx ? bx : ax;
    return `M${left + CARD_W / 2},${ay} L${right - CARD_W / 2},${ay}`;
  }
  const y1 = ay + CARD_H / 2;
  const y2 = by + CARD_H / 2;
  const dip = Math.max(y1, y2) + 26;
  return `M${ax},${y1} C${ax},${dip} ${bx},${dip} ${bx},${y2}`;
}

interface CardProps {
  char: CharacterNode;
  x: number;
  y: number;
  state: 'normal' | 'selected' | 'related' | 'dim' | 'hidden';
  tag: MessageKey | null;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}

const Card = memo(function Card({ char, x, y, state, tag, onSelect, onHover }: CardProps) {
  const { t, person } = useI18n();
  const house = HOUSES[char.house];
  const p = person(char);
  return (
    <button
      type="button"
      className="person-card"
      data-state={state}
      data-id={char.id}
      style={
        {
          transform: `translate(${x - CARD_W / 2}px, ${y - CARD_H / 2}px)`,
          '--house': house.colorHex,
        } as React.CSSProperties
      }
      tabIndex={state === 'hidden' ? -1 : 0}
      aria-label={`${p.name}, ${p.epithet}, ${t(`house.${char.house}`)}`}
      aria-pressed={state === 'selected'}
      onClick={() => onSelect(char.id)}
      onMouseEnter={() => onHover(char.id)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(char.id)}
      onBlur={() => onHover(null)}
    >
      {tag && <span className="person-tag">{t(tag)}</span>}
      <span className="person-avatar" aria-hidden="true">
        {Array.from(p.name)[0]}
      </span>
      <span className="person-text">
        <span className="person-name">{p.name}</span>
        <span className="person-sub">{p.epithet.split('•')[0].trim()}</span>
      </span>
    </button>
  );
});

export function FamilyChart({
  visibleIds,
  selectedId,
  hoveredId,
  activeHouse,
  focusLineage,
  focusDepth,
  cameraAction,
  onSelectCharacter,
  onHoverCharacter,
}: FamilyChartProps) {
  const { t, generation } = useI18n();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<HTMLDivElement | null>(null);
  const cam = useRef<Camera>({ x: 0, y: 0, k: 1 });
  const target = useRef<Camera>({ x: 0, y: 0, k: 1 });
  const size = useRef({ w: 0, h: 0 });
  const rafRef = useRef(0);
  const farRef = useRef(false);
  const selectedRef = useRef(selectedId);
  selectedRef.current = selectedId;

  const layout = useMemo(() => computeChartLayout(visibleIds), [visibleIds]);
  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  const insets = () => {
    const { w } = size.current;
    return {
      top: w < 780 ? 150 : 100,
      bottom: w < 780 ? (selectedRef.current ? 0.4 * size.current.h + 70 : 70) : 84,
      left: 16,
      right: selectedRef.current && w >= 780 ? 400 : 16,
    };
  };

  const apply = useCallback(() => {
    const world = worldRef.current;
    const stage = stageRef.current;
    if (!world || !stage) return;
    const c = cam.current;
    world.style.transform = `translate3d(${c.x}px, ${c.y}px, 0) scale(${c.k})`;
    const far = c.k < FAR_ZOOM;
    if (far !== farRef.current) {
      farRef.current = far;
      stage.dataset.far = far ? 'true' : 'false';
    }
  }, []);

  const tick = useCallback(() => {
    rafRef.current = 0;
    const c = cam.current;
    const t = target.current;
    const ease = 0.2;
    c.x += (t.x - c.x) * ease;
    c.y += (t.y - c.y) * ease;
    c.k += (t.k - c.k) * ease;
    const done =
      Math.abs(t.x - c.x) < 0.2 && Math.abs(t.y - c.y) < 0.2 && Math.abs(t.k - c.k) < 0.0008;
    if (done) {
      c.x = t.x;
      c.y = t.y;
      c.k = t.k;
    }
    apply();
    if (!done) rafRef.current = requestAnimationFrame(tick);
  }, [apply]);

  const kick = useCallback(() => {
    if (!rafRef.current) rafRef.current = requestAnimationFrame(tick);
  }, [tick]);

  const moveTo = useCallback(
    (next: Camera, instant = false) => {
      target.current = { ...next, k: clamp(next.k, K_MIN, K_MAX) };
      if (instant) {
        cam.current = { ...target.current };
        apply();
      } else {
        kick();
      }
    },
    [apply, kick]
  );

  const fitAll = useCallback(
    (instant = false) => {
      const { w, h } = size.current;
      const lay = layoutRef.current;
      if (!w || !h || lay.points.size === 0) return;
      const inset = insets();
      const availW = w - inset.left - inset.right;
      const availH = h - inset.top - inset.bottom;
      const k = clamp(Math.min(availW / (lay.width + CARD_W), availH / (lay.height + CARD_H)), K_MIN, 1);
      const cx = lay.width / 2;
      const cy = lay.height / 2;
      moveTo(
        {
          k,
          x: inset.left + availW / 2 - cx * k,
          y: inset.top + availH / 2 - cy * k,
        },
        instant
      );
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [moveTo]
  );

  const focusOn = useCallback(
    (id: string, instant = false) => {
      const p = layoutRef.current.points.get(id);
      const { w, h } = size.current;
      if (!p || !w || !h) return;
      const inset = insets();
      const k = clamp(Math.max(target.current.k, 0.85), 0.85, 1.15);
      moveTo(
        {
          k,
          x: inset.left + (w - inset.left - inset.right) / 2 - p.x * k,
          y: inset.top + (h - inset.top - inset.bottom) / 2 - p.y * k,
        },
        instant
      );
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [moveTo]
  );

  const zoomAt = useCallback(
    (factor: number, px: number, py: number) => {
      const t = target.current;
      const k = clamp(t.k * factor, K_MIN, K_MAX);
      const real = k / t.k;
      moveTo({ k, x: px - (px - t.x) * real, y: py - (py - t.y) * real });
    },
    [moveTo]
  );

  // Measure the stage, and frame the chart on first paint.
  const framed = useRef(false);
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const measure = () => {
      size.current = { w: stage.clientWidth, h: stage.clientHeight };
      if (!framed.current && size.current.w) {
        framed.current = true;
        if (selectedRef.current) focusOn(selectedRef.current, true);
        else fitAll(true);
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    return () => ro.disconnect();
  }, [fitAll, focusOn]);

  // Re-frame whenever the set of people on screen changes.
  const lastLayout = useRef(layout);
  useEffect(() => {
    if (lastLayout.current === layout) return;
    lastLayout.current = layout;
    if (selectedRef.current && layout.points.has(selectedRef.current)) focusOn(selectedRef.current);
    else fitAll();
  }, [layout, fitAll, focusOn]);

  // Glide to whoever is selected.
  useEffect(() => {
    if (selectedId) focusOn(selectedId);
  }, [selectedId, focusOn]);

  useEffect(() => {
    if (!cameraAction) return;
    const { w, h } = size.current;
    if (cameraAction.type === 'reset') fitAll();
    else if (cameraAction.type === 'zoom-in') zoomAt(1.35, w / 2, h / 2);
    else if (cameraAction.type === 'zoom-out') zoomAt(1 / 1.35, w / 2, h / 2);
    else if (cameraAction.type === 'focus-selected' && selectedId) focusOn(selectedId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraAction]);

  // Pointer, wheel, and pinch handling.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const pointers = new Map<number, { x: number; y: number }>();
    let dragging = false;
    let moved = 0;
    let pinchDist = 0;

    const rectPoint = (e: { clientX: number; clientY: number }) => {
      const r = stage.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const p = rectPoint(e);
      const unit = e.deltaMode === 1 ? 16 : 1;
      const speed = e.ctrlKey ? 0.012 : 0.0016;
      zoomAt(Math.exp(-e.deltaY * unit * speed), p.x, p.y);
    };

    const onDown = (e: PointerEvent) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) moved = 0;
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
      }
    };

    const onMove = (e: PointerEvent) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) return;
      const next = { x: e.clientX, y: e.clientY };
      pointers.set(e.pointerId, next);

      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchDist > 0) {
          const mid = rectPoint({ clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2 });
          zoomAt(dist / pinchDist, mid.x, mid.y);
        }
        pinchDist = dist;
        moved = 99;
        return;
      }

      moved += Math.abs(next.x - prev.x) + Math.abs(next.y - prev.y);
      if (!dragging && moved > 6) {
        dragging = true;
        stage.classList.add('is-dragging');
        try {
          stage.setPointerCapture(e.pointerId);
        } catch {
          /* pointer already released */
        }
      }
      if (dragging) {
        const t = target.current;
        const dx = next.x - prev.x;
        const dy = next.y - prev.y;
        // Dragging is 1:1 with the finger; only zoom and focus changes are eased.
        target.current = { ...t, x: t.x + dx, y: t.y + dy };
        cam.current = { ...cam.current, x: cam.current.x + dx, y: cam.current.y + dy };
        apply();
      }
    };

    const onUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinchDist = 0;
      if (pointers.size === 0) {
        stage.classList.remove('is-dragging');
        window.setTimeout(() => {
          dragging = false;
        }, 0);
      }
    };

    const onClickCapture = (e: MouseEvent) => {
      if (moved > 6) {
        e.stopPropagation();
        e.preventDefault();
        moved = 0;
      }
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea')) return;
      const { w, h } = size.current;
      const step = 90;
      const t = target.current;
      switch (e.key) {
        case '+':
        case '=':
          zoomAt(1.25, w / 2, h / 2);
          break;
        case '-':
          zoomAt(1 / 1.25, w / 2, h / 2);
          break;
        case '0':
          fitAll();
          break;
        case 'ArrowLeft':
          moveTo({ ...t, x: t.x + step });
          break;
        case 'ArrowRight':
          moveTo({ ...t, x: t.x - step });
          break;
        case 'ArrowUp':
          moveTo({ ...t, y: t.y + step });
          break;
        case 'ArrowDown':
          moveTo({ ...t, y: t.y - step });
          break;
        case 'Escape':
          if (selectedRef.current) onSelectCharacter(null);
          break;
        default:
          return;
      }
      e.preventDefault();
    };

    stage.addEventListener('wheel', onWheel, { passive: false });
    stage.addEventListener('pointerdown', onDown);
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerup', onUp);
    stage.addEventListener('pointercancel', onUp);
    stage.addEventListener('click', onClickCapture, true);
    window.addEventListener('keydown', onKey);
    return () => {
      stage.removeEventListener('wheel', onWheel);
      stage.removeEventListener('pointerdown', onDown);
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerup', onUp);
      stage.removeEventListener('pointercancel', onUp);
      stage.removeEventListener('click', onClickCapture, true);
      window.removeEventListener('keydown', onKey);
      cancelAnimationFrame(rafRef.current);
    };
  }, [apply, fitAll, moveTo, onSelectCharacter, zoomAt]);

  // Who is related to whom, from the point of view of the selected person.
  const focusId = selectedId ?? hoveredId;
  const focusSet = useMemo(() => {
    if (!focusId) return null;
    return focusDepth === 'direct'
      ? getDirectNeighborhood(focusId)
      : getLineageClosure(focusId).allRelated;
  }, [focusId, focusDepth]);

  const isolateSet = useMemo(() => {
    if (!focusLineage || !selectedId) return null;
    return focusDepth === 'direct'
      ? getDirectNeighborhood(selectedId)
      : getLineageClosure(selectedId).allRelated;
  }, [focusLineage, selectedId, focusDepth]);

  const relationTags = useMemo(() => {
    const tags = new Map<string, MessageKey>();
    if (!selectedId) return tags;
    const me = CHARACTER_MAP.get(selectedId);
    if (!me) return tags;
    for (const p of me.parents) tags.set(p.id, 'tag.parent');
    for (const s of me.spouses) tags.set(s.id, 'tag.spouse');
    for (const c of CHARACTER_MAP.values()) {
      if (c.parents.some((p) => p.id === selectedId)) tags.set(c.id, 'tag.child');
      else if (
        c.id !== selectedId &&
        c.parents.some((p) => me.parents.some((mp) => mp.id === p.id)) &&
        !tags.has(c.id)
      ) {
        tags.set(c.id, 'tag.sibling');
      }
    }
    return tags;
  }, [selectedId]);

  const cardState = (id: string): CardProps['state'] => {
    if (id === selectedId) return 'selected';
    if (isolateSet && !isolateSet.has(id)) return 'hidden';
    if (focusSet) return focusSet.has(id) ? 'related' : 'dim';
    if (activeHouse !== 'all' && CHARACTER_MAP.get(id)?.house !== activeHouse) return 'dim';
    return 'normal';
  };

  const edges = useMemo(() => {
    const out: Array<{
      key: string;
      d: string;
      kind: 'parent' | 'spouse';
      relation?: ParentRelation;
      from: string;
      to: string;
    }> = [];
    const seen = new Set<string>();
    for (const [id, p] of layout.points) {
      const c = CHARACTER_MAP.get(id)!;
      for (const par of c.parents) {
        const pp = layout.points.get(par.id);
        if (!pp) continue;
        out.push({
          key: `p:${par.id}>${id}`,
          d: edgePath(pp.x, pp.y, p.x, p.y),
          kind: 'parent',
          relation: par.relation,
          from: par.id,
          to: id,
        });
      }
      for (const s of c.spouses) {
        const key = [id, s.id].sort().join('~');
        const sp = layout.points.get(s.id);
        if (!sp || seen.has(key)) continue;
        seen.add(key);
        out.push({
          key: `s:${key}`,
          d: spousePath(p.x, p.y, sp.x, sp.y),
          kind: 'spouse',
          from: id,
          to: s.id,
        });
      }
    }
    return out;
  }, [layout]);

  const edgeState = (e: (typeof edges)[number]): 'normal' | 'lit' | 'dim' | 'hidden' => {
    if (isolateSet && !(isolateSet.has(e.from) && isolateSet.has(e.to))) return 'hidden';
    if (focusId && focusSet) {
      const lit =
        focusDepth === 'direct'
          ? e.from === focusId || e.to === focusId
          : focusSet.has(e.from) && focusSet.has(e.to);
      return lit ? 'lit' : 'dim';
    }
    if (activeHouse !== 'all') {
      const a = CHARACTER_MAP.get(e.from)?.house;
      const b = CHARACTER_MAP.get(e.to)?.house;
      return a === activeHouse || b === activeHouse ? 'normal' : 'dim';
    }
    return 'normal';
  };

  const handleSelect = useCallback(
    (id: string) => {
      onSelectCharacter(id);
    },
    [onSelectCharacter]
  );

  return (
    <div
      ref={stageRef}
      className="chart-stage"
      data-far="false"
      role="region"
      aria-label={t('chart.aria')}
      onClick={(e) => {
        const el = e.target as HTMLElement;
        if (!el.closest('.person-card')) onSelectCharacter(null);
      }}
    >
      <div ref={worldRef} className="chart-world">
        {layout.rows.map((row) => {
          const info = generation(row.generation);
          const left = Math.min(...row.ids.map((id) => layout.points.get(id)!.x)) - CARD_W / 2;
          return (
            <div
              key={row.generation}
              className="row-label"
              style={{ transform: `translate(${left}px, ${row.y - CARD_H / 2 - 30}px)` }}
            >
              <span className="row-label-title">{info.title || t('gen.heading', { n: row.generation })}</span>
              {info.era && <span className="row-label-era">{info.era}</span>}
            </div>
          );
        })}

        <svg
          className="chart-edges"
          width={layout.width + CARD_W}
          height={layout.height + CARD_H}
          aria-hidden="true"
        >
          {edges.map((e) => (
            <path
              key={e.key}
              d={e.d}
              className="edge"
              data-kind={e.kind}
              data-relation={e.relation ?? 'spouse'}
              data-state={edgeState(e)}
              fill="none"
            />
          ))}
        </svg>

        {[...layout.points.entries()].map(([id, p]) => (
          <Card
            key={id}
            char={CHARACTER_MAP.get(id)!}
            x={p.x}
            y={p.y}
            state={cardState(id)}
            tag={relationTags.get(id) ?? null}
            onSelect={handleSelect}
            onHover={onHoverCharacter}
          />
        ))}
      </div>
    </div>
  );
}
