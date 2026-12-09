// Möbelkatalog und Möbel-Funktionen (Platzierung, Drehung, Abstände).

export const FURNITURE_CATALOG = [
  { id: 'cat-bed-180', name: 'Doppelbett 180', widthMeters: 1.8, depthMeters: 2.0, heightMeters: 0.5, color: '#6366f1', type: 'Bett', icon: '🛏️' },
  { id: 'cat-bed-160', name: 'Doppelbett 160', widthMeters: 1.6, depthMeters: 2.0, heightMeters: 0.5, color: '#818cf8', type: 'Bett', icon: '🛏️' },
  { id: 'cat-bed-90', name: 'Einzelbett 90', widthMeters: 0.9, depthMeters: 2.0, heightMeters: 0.5, color: '#a5b4fc', type: 'Bett', icon: '🛏️' },
  { id: 'cat-wardrobe-250', name: 'Kleiderschrank 250', widthMeters: 2.5, depthMeters: 0.6, heightMeters: 2.2, color: '#0ea5e9', type: 'Schrank', icon: '🚪' },
  { id: 'cat-wardrobe-200', name: 'Kleiderschrank 200', widthMeters: 2.0, depthMeters: 0.6, heightMeters: 2.2, color: '#38bdf8', type: 'Schrank', icon: '🚪' },
  { id: 'cat-nightstand', name: 'Nachttisch', widthMeters: 0.45, depthMeters: 0.4, heightMeters: 0.5, color: '#64748b', type: 'Schrank', icon: '🗄️' },
  { id: 'cat-dresser', name: 'Kommode', widthMeters: 1.2, depthMeters: 0.45, heightMeters: 0.9, color: '#14b8a6', type: 'Schrank', icon: '🗄️' },
  { id: 'cat-sofa-3er', name: '3er-Sofa', widthMeters: 2.2, depthMeters: 0.95, heightMeters: 0.8, color: '#f59e0b', type: 'Sitzmöbel', icon: '🛋️' },
  { id: 'cat-sofa-l', name: 'Ecksofa', widthMeters: 2.6, depthMeters: 1.65, heightMeters: 0.8, color: '#d97706', type: 'Sitzmöbel', icon: '🛋️' },
  { id: 'cat-armchair', name: 'Sessel', widthMeters: 0.85, depthMeters: 0.85, heightMeters: 0.8, color: '#fbbf24', type: 'Sitzmöbel', icon: '💺' },
  { id: 'cat-coffee-table', name: 'Couchtisch', widthMeters: 1.1, depthMeters: 0.65, heightMeters: 0.42, color: '#b45309', type: 'Tisch', icon: '🪵' },
  { id: 'cat-dining-table', name: 'Esstisch', widthMeters: 1.6, depthMeters: 0.9, heightMeters: 0.75, color: '#10b981', type: 'Tisch', icon: '🍽️' },
  { id: 'cat-chair', name: 'Stuhl', widthMeters: 0.45, depthMeters: 0.45, heightMeters: 0.9, color: '#34d399', type: 'Sitzmöbel', icon: '🪑' },
  { id: 'cat-desk', name: 'Schreibtisch', widthMeters: 1.4, depthMeters: 0.7, heightMeters: 0.75, color: '#8b5cf6', type: 'Tisch', icon: '💻' },
  { id: 'cat-bookshelf', name: 'Regal', widthMeters: 0.9, depthMeters: 0.4, heightMeters: 1.9, color: '#64748b', type: 'Schrank', icon: '📚' },
  { id: 'cat-tv-board', name: 'TV-Lowboard', widthMeters: 1.8, depthMeters: 0.45, heightMeters: 0.5, color: '#334155', type: 'Schrank', icon: '📺' },
  { id: 'cat-sideboard', name: 'Sideboard', widthMeters: 1.6, depthMeters: 0.45, heightMeters: 0.8, color: '#475569', type: 'Schrank', icon: '🗄️' },
  { id: 'cat-kitchen-row', name: 'Küchenzeile', widthMeters: 2.4, depthMeters: 0.6, heightMeters: 0.9, color: '#94a3b8', type: 'Küche', icon: '🍳' },
  { id: 'cat-fridge', name: 'Kühlschrank', widthMeters: 0.6, depthMeters: 0.65, heightMeters: 1.85, color: '#cbd5e1', type: 'Küche', icon: '🧊' },
  { id: 'cat-shoe-rack', name: 'Schuhschrank', widthMeters: 1.0, depthMeters: 0.35, heightMeters: 1.0, color: '#475569', type: 'Schrank', icon: '👟' },
  { id: 'cat-balcony-table', name: 'Balkontisch', widthMeters: 0.8, depthMeters: 0.8, heightMeters: 0.72, color: '#16a34a', type: 'Balkon', icon: '🌿' },
  { id: 'cat-balcony-lounger', name: 'Balkon-Lounge', widthMeters: 1.4, depthMeters: 0.75, heightMeters: 0.4, color: '#22c55e', type: 'Balkon', icon: '☀️' },
  { id: 'cat-aquarium', name: 'Aquarium', widthMeters: 1.2, depthMeters: 0.5, heightMeters: 0.6, color: '#0ea5e9', type: 'Aquarium', icon: '🐠' },
];

/** Platzierung: mittig im Raum, auf das Raster gerastet. */
export function placeInRoom(cat, room, snapCm = 10) {
  const snap = (v) => (snapCm ? Math.round(v / (snapCm / 100)) * (snapCm / 100) : Math.round(v * 100) / 100);
  const fits = room.widthMeters >= cat.widthMeters && room.depthMeters >= cat.depthMeters;
  const w = fits ? cat.widthMeters : Math.min(cat.widthMeters, room.widthMeters - 0.1);
  const d = fits ? cat.depthMeters : Math.min(cat.depthMeters, room.depthMeters - 0.1);
  return {
    xMeters: snap(room.xMeters + (room.widthMeters - w) / 2),
    yMeters: snap(room.yMeters + (room.depthMeters - d) / 2),
    widthMeters: Math.max(0.2, Math.round(w * 100) / 100),
    depthMeters: Math.max(0.2, Math.round(d * 100) / 100),
  };
}

export function makeFurniture(cat, room, snapCm = 10) {
  const pos = room ? placeInRoom(cat, room, snapCm) : { xMeters: 1, yMeters: 1, widthMeters: cat.widthMeters, depthMeters: cat.depthMeters };
  return {
    id: `furn-${Math.random().toString(36).slice(2, 9)}`,
    name: cat.name,
    type: cat.type || 'Möbel',
    icon: cat.icon || '▭',
    color: cat.color || '#6366f1',
    heightMeters: cat.heightMeters || 0.75,
    rotation: 0,
    ...pos,
  };
}

/** Dreht ein Möbelstück um seine Mitte; Breite und Tiefe tauschen bei 90°-Schritten. */
export function rotateFurniture(item, deltaDeg) {
  const rot = ((((item.rotation || 0) + deltaDeg) % 360) + 360) % 360;
  const cx = item.xMeters + item.widthMeters / 2;
  const cy = item.yMeters + item.depthMeters / 2;
  const norm = Math.round(rot / 90) * 90 === rot;
  if (norm) {
    const swap = Math.round(rot / 90) % 2 === 1;
    const w = swap ? item.depthMeters : item.widthMeters;
    const d = swap ? item.widthMeters : item.depthMeters;
    item.widthMeters = w;
    item.depthMeters = d;
  }
  item.xMeters = Math.round((cx - item.widthMeters / 2) * 1000) / 1000;
  item.yMeters = Math.round((cy - item.depthMeters / 2) * 1000) / 1000;
  item.rotation = rot;
  return item;
}

export function roomOfItem(item, rooms) {
  const cx = item.xMeters + item.widthMeters / 2;
  const cy = item.yMeters + item.depthMeters / 2;
  return (
    rooms.find((r) => cx >= r.xMeters && cx <= r.xMeters + r.widthMeters && cy >= r.yMeters && cy <= r.yMeters + r.depthMeters) ||
    null
  );
}

export function overlaps(a, b) {
  return (
    a.xMeters < b.xMeters + b.widthMeters &&
    b.xMeters < a.xMeters + a.widthMeters &&
    a.yMeters < b.yMeters + b.depthMeters &&
    b.yMeters < a.yMeters + a.depthMeters
  );
}

/** Prüft ein Möbelstück: außerhalb des Raums, Überlappung, blockierte Tür. */
export function checkItem(item, rooms, furniture, openings) {
  const issues = [];
  const room = roomOfItem(item, rooms);
  if (!room) {
    issues.push({ level: 'warn', text: 'Steht außerhalb der Wohnung' });
    return { room, issues };
  }
  const corners = [
    [item.xMeters, item.yMeters],
    [item.xMeters + item.widthMeters, item.yMeters],
    [item.xMeters, item.yMeters + item.depthMeters],
    [item.xMeters + item.widthMeters, item.yMeters + item.depthMeters],
  ];
  const outside = corners.some(
    ([x, y]) => x < room.xMeters - 0.02 || x > room.xMeters + room.widthMeters + 0.02 || y < room.yMeters - 0.02 || y > room.yMeters + room.depthMeters + 0.02
  );
  if (outside) issues.push({ level: 'warn', text: `Ragt über die Wand von ${room.name} hinaus` });

  for (const other of furniture) {
    if (other.id === item.id) continue;
    if (overlaps(item, other)) {
      issues.push({ level: 'warn', text: `Überlappt ${other.name}` });
      break;
    }
  }

  for (const op of openings.filter((o) => o.roomId === room.id && o.kind === 'door')) {
    const swing = doorSwingArea(op, room);
    if (swing && overlaps(item, swing)) issues.push({ level: 'info', text: 'Blockiert eine Tür' });
  }
  return { room, issues };
}

/** Fläche, die eine Tür beim Öffnen braucht (Viertelkreis als Quadrat angenähert). */
export function doorSwingArea(op, room) {
  if (!room) return null;
  const w = op.widthMeters;
  let x = room.xMeters;
  let y = room.yMeters;
  if (op.wall === 'top') {
    x += op.offsetMeters;
    y += op.swingInside === false ? -w : 0;
  } else if (op.wall === 'bottom') {
    x += op.offsetMeters;
    y += room.depthMeters - (op.swingInside === false ? 0 : w);
  } else if (op.wall === 'left') {
    y += op.offsetMeters;
    x += op.swingInside === false ? -w : 0;
  } else {
    y += op.offsetMeters;
    x += room.widthMeters - (op.swingInside === false ? 0 : w);
  }
  return { xMeters: x, yMeters: y, widthMeters: w, depthMeters: w };
}
