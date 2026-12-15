import { CHARACTER_MAP, CHARACTERS } from '../data/mahabharata';

export const CARD_W = 164;
export const CARD_H = 58;
const COUPLE_GAP = 16;
const UNIT_GAP = 44;
const ROW_GAP = 150;

export interface ChartPoint {
  x: number;
  y: number;
  row: number;
}

export interface ChartLayout {
  points: Map<string, ChartPoint>;
  width: number;
  height: number;
  rows: Array<{ generation: number; y: number; ids: string[] }>;
}

interface Unit {
  ids: string[];
  center: number;
}

function unitWidth(count: number): number {
  return count * CARD_W + (count - 1) * COUPLE_GAP;
}

/** Group spouses who share a generation so couples always sit side by side. */
function buildUnits(ids: string[], visible: Set<string>): string[][] {
  const parent = new Map<string, string>(ids.map((id) => [id, id]));
  const find = (id: string): string => {
    let root = id;
    while (parent.get(root) !== root) root = parent.get(root)!;
    return root;
  };
  const sameRow = new Set(ids);
  for (const id of ids) {
    for (const s of CHARACTER_MAP.get(id)!.spouses) {
      if (visible.has(s.id) && sameRow.has(s.id)) parent.set(find(id), find(s.id));
    }
  }
  const groups = new Map<string, string[]>();
  for (const id of ids) {
    const root = find(id);
    const list = groups.get(root) ?? [];
    list.push(id);
    groups.set(root, list);
  }
  return [...groups.values()];
}

/**
 * Lays the visible characters out as a classic family chart:
 * one row per generation, couples adjacent, children gathered under their parents.
 */
export function computeChartLayout(visibleIds: Set<string>): ChartLayout {
  const chars = CHARACTERS.filter((c) => visibleIds.has(c.id));
  const generations = [...new Set(chars.map((c) => c.generation))].sort((a, b) => a - b);

  const rowIds = generations.map((g) => chars.filter((c) => c.generation === g).map((c) => c.id));
  const rowUnits: Unit[][] = rowIds.map((ids) =>
    buildUnits(ids, visibleIds).map((group) => ({ ids: group, center: 0 }))
  );

  const x = new Map<string, number>();
  const parentsOf = (id: string) =>
    CHARACTER_MAP.get(id)!.parents.map((p) => p.id).filter((p) => visibleIds.has(p));
  const childrenOf = new Map<string, string[]>();
  for (const c of chars) {
    for (const p of parentsOf(c.id)) {
      const list = childrenOf.get(p) ?? [];
      list.push(c.id);
      childrenOf.set(p, list);
    }
  }

  const average = (values: number[]): number | null =>
    values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;

  const placeRow = (units: Unit[], wanted: Array<number | null>) => {
    // Keep a stable left-to-right order, then push units apart so cards never overlap.
    const order = units
      .map((u, i) => ({ u, w: wanted[i] }))
      .sort((a, b) => (a.w ?? a.u.center) - (b.w ?? b.u.center));
    const centers: number[] = [];
    let cursor = -Infinity;
    for (const { u, w } of order) {
      const half = unitWidth(u.ids.length) / 2;
      const desired = w ?? u.center;
      const c = Math.max(desired, cursor + half);
      centers.push(c);
      cursor = c + half + UNIT_GAP;
    }
    // Re-center the row on where its units actually wanted to be.
    const drift = average(order.map(({ u, w }, i) => (w ?? u.center) - centers[i])) ?? 0;
    order.forEach(({ u }, i) => {
      u.center = centers[i] + drift;
      const total = unitWidth(u.ids.length);
      const members = [...u.ids].sort((a, b) => (x.get(a) ?? 0) - (x.get(b) ?? 0));
      members.forEach((id, k) => {
        x.set(id, u.center - total / 2 + k * (CARD_W + COUPLE_GAP) + CARD_W / 2);
      });
    });
    rowUnits[rowUnits.indexOf(units)] = order.map((o) => o.u);
  };

  // Seed with an even spread, then alternate top-down and bottom-up sweeps.
  rowUnits.forEach((units) => {
    let cursor = 0;
    units.forEach((u) => {
      const w = unitWidth(u.ids.length);
      u.center = cursor + w / 2;
      cursor += w + UNIT_GAP;
      u.ids.forEach((id, k) => x.set(id, u.center - w / 2 + k * (CARD_W + COUPLE_GAP) + CARD_W / 2));
    });
  });

  const wantedFromParents = (u: Unit) =>
    average(u.ids.flatMap((id) => parentsOf(id)).map((p) => x.get(p)).filter((v): v is number => v != null));
  const wantedFromChildren = (u: Unit) =>
    average(
      u.ids
        .flatMap((id) => childrenOf.get(id) ?? [])
        .map((c) => x.get(c))
        .filter((v): v is number => v != null)
    );

  for (let pass = 0; pass < 6; pass++) {
    if (pass % 2 === 0) {
      for (let r = 0; r < rowUnits.length; r++) {
        const units = rowUnits[r];
        placeRow(units, units.map((u) => wantedFromParents(u)));
      }
    } else {
      for (let r = rowUnits.length - 1; r >= 0; r--) {
        const units = rowUnits[r];
        placeRow(units, units.map((u) => wantedFromChildren(u) ?? wantedFromParents(u)));
      }
    }
  }

  let minX = Infinity;
  let maxX = -Infinity;
  for (const v of x.values()) {
    minX = Math.min(minX, v - CARD_W / 2);
    maxX = Math.max(maxX, v + CARD_W / 2);
  }
  if (!Number.isFinite(minX)) {
    minX = 0;
    maxX = 0;
  }

  const points = new Map<string, ChartPoint>();
  const rows: ChartLayout['rows'] = [];
  generations.forEach((g, r) => {
    const y = r * (CARD_H + ROW_GAP);
    const ids = rowIds[r];
    ids.forEach((id) => points.set(id, { x: x.get(id)! - minX, y, row: r }));
    rows.push({ generation: g, y, ids });
  });

  return {
    points,
    width: Math.max(0, maxX - minX),
    height: Math.max(0, rows.length * (CARD_H + ROW_GAP) - ROW_GAP),
    rows,
  };
}
