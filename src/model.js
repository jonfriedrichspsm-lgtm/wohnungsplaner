// Reine Datenfunktionen des Wohnungsplaners – ohne DOM, damit sie testbar sind.

export const SCALE = 100; // 1,00 m = 100 px im Plan
export const WALL_THICKNESS = 12; // 12 cm sichtbare Wandstärke

export const ROOM_MATCHES = [
  [/wohn|stube|living|esszimmer/i, 'living'],
  [/schlaf|kinder|jugend|gästezimmer|zimmer/i, 'bedroom'],
  [/k[üu]ch|koche|pantry|speise/i, 'kitchen'],
  [/bad|dusch|badezimmer/i, 'bathroom'],
  [/(^|[\s\-(])wc\b|gäste-?wc|toilette|^toi/i, 'wc'],
  [/abstell|kammer|schrank|^ab|reduit|stauraum/i, 'storage'],
  [/flur|diele|gang|korridor|entree/i, 'hallway'],
  [/loggia|balkon|terrasse|freisitz|dachterrasse/i, 'balcony'],
];

export const num = (v) => {
  if (typeof v === 'number') return v;
  return parseFloat(String(v ?? '').replace(',', '.').replace(/[^\d.\-]/g, ''));
};

export const round3 = (v) => Math.round(v * 1000) / 1000;

/** Ordnet einem Raumnamen den internen Typ zu. */
export function matchRoomId(name) {
  const n = String(name || '').trim();
  if (!n) return null;
  for (const [re, id] of ROOM_MATCHES) if (re.test(n)) return id;
  return null;
}

/** Wohnfläche: Summe der Grundflächen, Balkon/Terrasse nur zur Hälfte (Wohnflächenverordnung § 3 Abs. 3). */
export function livingArea(rooms) {
  let sum = 0;
  for (const r of rooms) {
    const a = r.area ?? (Number(r.widthMeters) * Number(r.depthMeters));
    if (!Number.isFinite(a)) continue;
    sum += r.isBalcony ? a / 2 : a;
  }
  return Math.round(sum * 100) / 100;
}

export function roomArea(room) {
  const a = room.area ?? (Number(room.widthMeters) * Number(room.depthMeters));
  return Math.round((Number(a) || 0) * 100) / 100;
}

/**
 * Erzeugt einen Grundriss aus Quadratmetern (ohne Foto): rechteckiger Entwurf mit sinnvollen
 * Flächenanteilen. Wird auch für das automatische Foto-Ergebnis verwendet, wenn kein Raum
 * erkannt werden konnte.
 */
export function draftFromArea(areaInput, options = {}) {
  const area = Math.min(300, Math.max(12, Number(areaInput) || 60));
  const hasBalcony = options.hasBalcony !== false;
  const hasWC = options.hasWC !== false;
  const hasStorage = options.hasStorage !== false;

  const x0 = 1.0;
  const y0 = hasBalcony ? 2.25 : 1.0;
  const rooms = [];
  const openings = [];

  const addRoom = (id, name, x, y, w, d, extra = {}) =>
    rooms.push({
      id,
      name,
      xMeters: round3(x),
      yMeters: round3(y),
      widthMeters: round3(w),
      depthMeters: round3(d),
      area: Math.round(w * d * 100) / 100,
      fill: extra.primary ? '#ffffff' : '#f8fafc',
      ...extra,
    });

  // Aufteilung in zwei Spalten: Wohnen/Schlafen links, Küche/Bad/WC/Abstell/Flur rechts.
  // Balkon zählt zur Hälfte zur Wohnfläche (WoFlV § 3 Abs. 3), deshalb wird die Innenfläche entsprechend kleiner gewählt.
  const balconyArea = hasBalcony ? Math.min(7, area * 0.09) : 0;
  const indoorTarget = area - balconyArea / 2;
  const footprint = indoorTarget;
  const W = round3(Math.sqrt(footprint));
  const D = round3(footprint / W);

  const leftRatio = 0.58;
  const Wl = round3(W * leftRatio);
  const Wr = round3(W - Wl);
  const target = (share) => (indoorTarget * share) / 100;

  if (hasBalcony) {
    const balconyDepth = Math.min(1.8, Math.max(0.9, round3(balconyArea / Wl)));
    addRoom('balcony_south', 'Balkon', x0, 1.0, Wl, balconyDepth, { isBalcony: true });
  }

  const livingDepth = round3(target(36) / Wl);
  addRoom('living', 'Wohnen', x0, y0, Wl, livingDepth, { primary: true });
  addRoom('bedroom', 'Schlafen', x0, y0 + livingDepth, Wl, round3(D - livingDepth), { primary: true });

  const xR = x0 + Wl;
  let y = y0;
  const kitchenDepth = round3(target(9) / Wr);
  addRoom('kitchen', 'Küche', xR, y, Wr, kitchenDepth);
  y += kitchenDepth;

  const bathArea = target(10);
  const wcArea = hasWC ? target(4) : 0;
  const storageArea = hasStorage ? target(3) : 0;
  const bandArea = bathArea + wcArea + storageArea;
  const band = round3(bandArea / Wr);
  const bathW = round3((Wr * bathArea) / (bandArea || 1));
  addRoom('bathroom', 'Bad', xR, y, bathW, band);
  if (hasWC) addRoom('wc', 'Gäste-WC', xR + bathW, y, round3(Wr - bathW), round3(band / 2));
  if (hasStorage) addRoom('storage', 'Abstell', xR + bathW, y + round3(band / 2), round3(Wr - bathW), round3(band / 2));
  y += band;

  addRoom('hallway', 'Flur', xR, y, Wr, Math.max(0.9, round3(y0 + D - y)));

  const pushOpening = (roomId, kind, wall, widthMeters, ratio = 0.5) => {
    const room = rooms.find((r) => r.id === roomId);
    if (!room) return;
    const span = wall === 'top' || wall === 'bottom' ? room.widthMeters : room.depthMeters;
    const w = Math.min(widthMeters, Math.max(0.45, span - 0.3));
    openings.push({
      id: `op-${roomId}-${kind}-${wall}`,
      roomId,
      kind,
      wall,
      offsetMeters: round3(Math.max(0.05, (span - w) * ratio)),
      widthMeters: round3(w),
      swingInside: true,
      hingeLeft: false,
    });
  };

  if (hasBalcony) pushOpening('living', 'door', 'top', 2.0, 0.5);
  pushOpening('bedroom', 'door', 'bottom', 0.9, 0.35);
  pushOpening('hallway', 'door', 'bottom', 0.95, 0.5);
  pushOpening('kitchen', 'door', 'bottom', 0.8, 0.6);
  pushOpening('bathroom', 'door', 'bottom', 0.7, 0.5);
  if (hasWC) pushOpening('wc', 'door', 'bottom', 0.65, 0.5);
  pushOpening('living', 'window', 'left', 1.8, 0.5);
  pushOpening('bedroom', 'window', 'left', 1.6, 0.5);
  pushOpening('kitchen', 'window', 'right', 1.0, 0.5);
  pushOpening('bathroom', 'window', 'right', 0.7, 0.5);

  return { rooms, openings, width: W, depth: D, indoorArea: round3(footprint), area: livingArea(rooms) };
}

/**
 * Wandabschnitte eines Geschosses für das 3D-Modell: jede Raumkante wird gesammelt,
 * gemeinsam genutzte Wände (Innenwände) entstehen dadurch nur einmal.
 * Ergebnis: Liste von { x1, y1, x2, y2, thickness, kind } in Metern, kind = 'aussen' | 'innen' | 'balkon'.
 */
export function wallSegments(rooms) {
  const edges = new Map();
  const key = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  const push = (x1, y1, x2, y2, balcony) => {
    const k = key(`${x1.toFixed(3)},${y1.toFixed(3)}`, `${x2.toFixed(3)},${y2.toFixed(3)}`);
    const e = edges.get(k) || { x1, y1, x2, y2, count: 0, balcony: false };
    e.count += 1;
    e.balcony = e.balcony || balcony;
    edges.set(k, e);
  };
  for (const r of rooms) {
    const x1 = r.xMeters;
    const y1 = r.yMeters;
    const x2 = r.xMeters + r.widthMeters;
    const y2 = r.yMeters + r.depthMeters;
    push(x1, y1, x2, y1, r.isBalcony);
    push(x1, y2, x2, y2, r.isBalcony);
    push(x1, y1, x1, y2, r.isBalcony);
    push(x2, y1, x2, y2, r.isBalcony);
  }
  const out = [];
  for (const e of edges.values()) {
    const kind = e.balcony ? 'balkon' : e.count > 1 ? 'innen' : 'aussen';
    out.push({ ...e, kind, thickness: kind === 'innen' ? 0.115 : kind === 'balkon' ? 0.06 : 0.24 });
  }
  return out;
}

/** Nächste Wand (für Öffnungen) im 3D-Modell. */
export function openingPlacement(opening, room) {
  if (!room) return null;
  const { wall, offsetMeters: off, widthMeters: w } = opening;
  const x = room.xMeters;
  const y = room.yMeters;
  const W = room.widthMeters;
  const D = room.depthMeters;
  const horizontal = wall === 'top' || wall === 'bottom';
  const length = horizontal ? W : D;
  const clampedW = Math.min(w, Math.max(0.3, length - 0.1));
  const clampedOff = Math.min(Math.max(0, off), Math.max(0, length - clampedW));
  const mid = clampedOff + clampedW / 2;
  if (wall === 'top') return { x: x + mid, y, horizontal: true, width: clampedW };
  if (wall === 'bottom') return { x: x + mid, y: y + D, horizontal: true, width: clampedW };
  if (wall === 'left') return { x, y: y + mid, horizontal: false, width: clampedW };
  return { x: x + W, y: y + mid, horizontal: false, width: clampedW };
}

/** Türen/Fenster, die doppelt an derselben Wand liegen (zwei Räume teilen eine Wand). */
export function dedupeOpenings(openings, rooms) {
  const seen = new Set();
  const out = [];
  for (const op of openings) {
    const room = rooms.find((r) => r.id === op.roomId);
    const p = openingPlacement(op, room);
    if (!p) continue;
    const horizontal = p.horizontal;
    const along = horizontal ? p.x : p.y;
    const across = horizontal ? p.y : p.x;
    const k = `${op.kind}|${horizontal}|${across.toFixed(1)}`;
    const dup = out.some((o) => {
      const q = o.placement;
      if (o.kind !== op.kind || q.horizontal !== horizontal) return false;
      const a = horizontal ? q.x : q.y;
      const b = horizontal ? q.y : q.x;
      return Math.abs(b - across) < 0.12 && Math.abs(a - along) < 0.25;
    });
    if (dup || seen.has(k)) continue;
    seen.add(k);
    out.push({ ...op, placement: p });
  }
  return out;
}

export function planBounds(rooms) {
  if (!rooms || !rooms.length) return { x: 0, y: 0, width: 8, depth: 6 };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const r of rooms) {
    minX = Math.min(minX, r.xMeters);
    minY = Math.min(minY, r.yMeters);
    maxX = Math.max(maxX, r.xMeters + r.widthMeters);
    maxY = Math.max(maxY, r.yMeters + r.depthMeters);
  }
  return { x: minX, y: minY, width: maxX - minX, depth: maxY - minY };
}

/** Passt einen erkannten Plan auf die vorgegebene Wohnfläche an (maßstäbliche Skalierung). */
export function scaleRoomsToArea(rooms, targetArea) {
  const current = livingArea(rooms);
  if (!current || !targetArea || targetArea <= 0) return rooms;
  const k = Math.sqrt(targetArea / current);
  return rooms.map((r) => ({
    ...r,
    xMeters: round3(r.xMeters * k),
    yMeters: round3(r.yMeters * k),
    widthMeters: round3(r.widthMeters * k),
    depthMeters: round3(r.depthMeters * k),
    area: round3(roomArea(r) * k * k),
  }));
}

/** Einheitliche Raumfarben nach Typ. */
export const ROOM_FILLS = {
  living: '#eef2ff',
  bedroom: '#fdf4ff',
  kitchen: '#fff7ed',
  bathroom: '#ecfeff',
  wc: '#f0fdfa',
  storage: '#f1f5f9',
  hallway: '#f8fafc',
  balcony: '#f0fdf4',
  other: '#ffffff',
};

export function fillForRoom(room) {
  if (room.isBalcony) return ROOM_FILLS.balcony;
  const id = matchRoomId(room.name);
  return ROOM_FILLS[id] || (room.primary ? '#ffffff' : ROOM_FILLS.other);
}
