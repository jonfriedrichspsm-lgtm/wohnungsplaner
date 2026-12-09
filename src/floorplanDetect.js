// Grundriss-Erkennung aus einem Foto oder Scan – läuft komplett im Browser, ohne Server.
//
// Vorgehen:
//  1. Bild auf Arbeitsbreite bringen, Graustufen, Kontrast spreizen.
//  2. Außenkontur finden: die große dunkle Linienmasse (Wände) über ein Projektionsprofil
//     eingrenzen, danach die dunkelsten Spalten/Zeilen als Wandlinien bestimmen.
//  3. Innenwände über Zeilen-/Spaltenprofile der Dunkelheit erkennen (durchgehende Linien).
//  4. Aus den Linien ein Raster bauen und zusammenhängende Zellen zu Räumen verschmelzen.
//  5. Ergebnis an die angegebene Wohnfläche maßstäblich anpassen.
//
// Rückgabe: { ok, rooms, openings, confidence, notes, grid }

import { livingArea, matchRoomId, round3 } from './model.js';

const WORK_WIDTH = 900;

/** Bilddaten aus einem <img> oder <canvas>. */
export function imageToCanvas(img, maxWidth = WORK_WIDTH) {
  const k = Math.min(1, maxWidth / Math.max(1, img.width || img.naturalWidth));
  const w = Math.max(1, Math.round((img.width || img.naturalWidth) * k));
  const h = Math.max(1, Math.round((img.height || img.naturalHeight) * k));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  return canvas;
}

export function grayscale(canvas) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const { width: w, height: h } = canvas;
  const data = ctx.getImageData(0, 0, w, h);
  const g = new Uint8Array(w * h);
  for (let i = 0, p = 0; i < data.data.length; i += 4, p += 1) {
    g[p] = Math.round(0.299 * data.data[i] + 0.587 * data.data[i + 1] + 0.114 * data.data[i + 2]);
  }
  return { w, h, g };
}

/** Dunkelheitsbild mit lokal gespreiztem Kontrast (0 = weiß, 255 = tiefschwarz). */
export function darkness({ w, h, g }) {
  const hist = new Uint32Array(256);
  for (let i = 0; i < g.length; i += 1) hist[g[i]] += 1;
  const total = g.length;
  let acc = 0;
  let lo = 0;
  let hi = 255;
  for (let v = 0; v < 256; v += 1) {
    acc += hist[v];
    if (acc > total * 0.02) {
      lo = v;
      break;
    }
  }
  acc = 0;
  for (let v = 255; v >= 0; v -= 1) {
    acc += hist[v];
    if (acc > total * 0.05) {
      hi = v;
      break;
    }
  }
  const span = Math.max(24, hi - lo);
  const out = new Uint8Array(w * h);
  for (let i = 0; i < g.length; i += 1) {
    const v = ((g[i] - lo) / span) * 255;
    out[i] = v < 0 ? 0 : v > 255 ? 255 : Math.round(255 - v);
  }
  return out;
}

/** Linien über die Dunkelheit je Zeile/Spalte finden; Rückgabe in Pixeln (aufsteigend). */
function lineProfile(dark, w, h, axis, thresholdRatio = 0.35) {
  const len = axis === 'x' ? w : h;
  const other = axis === 'x' ? h : w;
  const profile = new Float64Array(len);
  for (let i = 0; i < len; i += 1) {
    let sum = 0;
    for (let j = 0; j < other; j += 1) {
      sum += axis === 'x' ? dark[j * w + i] : dark[i * w + j];
    }
    profile[i] = sum / other;
  }
  const sorted = Array.from(profile).sort((a, b) => a - b);
  const p50 = sorted[Math.floor(sorted.length * 0.5)];
  const p97 = sorted[Math.floor(sorted.length * 0.97)];
  const threshold = Math.max(28, p50 + (p97 - p50) * thresholdRatio);
  const peaks = [];
  for (let i = 0; i < len; i += 1) {
    if (profile[i] < threshold) continue;
    if (i > 0 && profile[i - 1] > profile[i]) continue;
    if (i < len - 1 && profile[i + 1] > profile[i]) continue;
    peaks.push({ at: i, strength: profile[i] });
  }
  // benachbarte Linien (Wandstärke) zu einer Linie zusammenfassen
  const merged = [];
  for (const p of peaks) {
    const last = merged[merged.length - 1];
    if (last && p.at - last.at <= Math.max(3, Math.round(len * 0.012))) {
      if (p.strength > last.strength) merged[merged.length - 1] = { ...p, at: Math.round((p.at + last.at) / 2) };
      else last.at = Math.round((p.at + last.at) / 2);
      continue;
    }
    merged.push({ ...p });
  }
  return merged.map((m) => m.at);
}

function dedupeSorted(arr, minGap) {
  const out = [];
  for (const v of [...arr].sort((a, b) => a - b)) {
    if (!out.length || v - out[out.length - 1] > minGap) out.push(v);
    else out[out.length - 1] = Math.round((out[out.length - 1] + v) / 2);
  }
  return out;
}

/**
 * Erkennt Räume in einem Grundrissbild.
 * @param {HTMLImageElement|HTMLCanvasElement} img
 * @param {number} targetArea  Wohnfläche in m² (aus dem Exposé), optional
 */
export function detectFloorplan(img, targetArea) {
  const canvas = img instanceof HTMLCanvasElement ? img : imageToCanvas(img);
  const gray = grayscale(canvas);
  const dark = darkness(gray);
  const { w, h } = gray;

  const xs = lineProfile(dark, w, h, 'x');
  const ys = lineProfile(dark, w, h, 'y');
  const notes = [];

  if (xs.length < 2 || ys.length < 2) {
    return { ok: false, rooms: [], openings: [], confidence: 0, notes: ['Keine durchgehenden Wandlinien gefunden – bitte die Räume von Hand anlegen oder Maße eintragen.'], grid: null };
  }

  // Außenrahmen: äußerste kräftige Linien
  const minGapX = Math.max(8, Math.round(w * 0.03));
  const minGapY = Math.max(8, Math.round(h * 0.03));
  const gx = dedupeSorted(xs, minGapX);
  const gy = dedupeSorted(ys, minGapY);

  const x0 = gx[0];
  const x1 = gx[gx.length - 1];
  const y0 = gy[0];
  const y1 = gy[gy.length - 1];
  const spanX = x1 - x0;
  const spanY = y1 - y0;
  if (spanX < w * 0.15 || spanY < h * 0.15) {
    return { ok: false, rooms: [], openings: [], confidence: 0, notes: ['Der Plan ist im Bild zu klein oder stark verzerrt – bitte gerader abfotografieren/scannen.'], grid: null };
  }

  // Rasterzellen: jede Zelle zwischen zwei Linien prüfen, ob sie Wand (dunkel) oder Raum (hell) ist
  const cols = gx;
  const rows = gy;
  const cell = [];
  for (let i = 0; i < rows.length - 1; i += 1) {
    for (let j = 0; j < cols.length - 1; j += 1) {
      const xa = cols[j] + 2;
      const xb = cols[j + 1] - 2;
      const ya = rows[i] + 2;
      const yb = rows[i + 1] - 2;
      if (xb - xa < 4 || yb - ya < 4) {
        cell.push({ i, j, wall: true });
        continue;
      }
      let sum = 0;
      let n = 0;
      let darkPx = 0;
      for (let y = ya; y < yb; y += 2) {
        for (let x = xa; x < xb; x += 2) {
          const v = dark[y * w + x];
          sum += v;
          n += 1;
          if (v > 140) darkPx += 1;
        }
      }
      const mean = sum / Math.max(1, n);
      const darkShare = darkPx / Math.max(1, n);
      // viel Text/Schrift in einem Raum erzeugt ebenfalls Dunkelheit → Schwelle hoch ansetzen
      cell.push({ i, j, wall: mean > 105 || darkShare > 0.45, mean });
    }
  }

  const at = (i, j) => cell.find((c) => c.i === i && c.j === j);
  // Zusammenhängende helle Zellen zu Räumen verschmelzen
  const seen = new Set();
  const blocks = [];
  for (let i = 0; i < rows.length - 1; i += 1) {
    for (let j = 0; j < cols.length - 1; j += 1) {
      const c = at(i, j);
      if (!c || c.wall || seen.has(`${i},${j}`)) continue;
      const stack = [[i, j]];
      const members = [];
      seen.add(`${i},${j}`);
      while (stack.length) {
        const [ci, cj] = stack.pop();
        members.push([ci, cj]);
        for (const [di, dj] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const ni = ci + di;
          const nj = cj + dj;
          const nc = at(ni, nj);
          if (!nc || nc.wall || seen.has(`${ni},${nj}`)) continue;
          seen.add(`${ni},${nj}`);
          stack.push([ni, nj]);
        }
      }
      const iMin = Math.min(...members.map((m) => m[0]));
      const iMax = Math.max(...members.map((m) => m[0]));
      const jMin = Math.min(...members.map((m) => m[1]));
      const jMax = Math.max(...members.map((m) => m[1]));
      const rectW = cols[jMax + 1] - cols[jMin];
      const rectH = rows[iMax + 1] - rows[iMin];
      const filled = members.length / ((iMax - iMin + 1) * (jMax - jMin + 1));
      // Balkon/Loggia: dünne Linie, schmaler Streifen am Rand → zulassen, aber nur wenn gefüllt
      if (filled < 0.62) continue;
      const areaPx = rectW * rectH;
      if (areaPx < w * h * 0.004) continue;
      blocks.push({ x: cols[jMin], y: rows[iMin], w: rectW, h: rectH, areaPx, filled });
    }
  }

  if (!blocks.length) {
    return { ok: false, rooms: [], openings: [], confidence: 0, notes: ['Keine abgeschlossenen Räume erkannt – bitte die Räume von Hand anlegen.'], grid: { cols, rows } };
  }

  // Verschachtelte Blöcke (Raum im Raum, z. B. Schacht) verwerfen
  const filtered = blocks.filter(
    (b) => !blocks.some((o) => o !== b && o.x <= b.x && o.y <= b.y && o.x + o.w >= b.x + b.w && o.y + o.h >= b.y + b.h && o.areaPx > b.areaPx * 1.05)
  );

  // Wohnfläche auf die Pixel verteilen: Innenflächen (ohne Balkon) = Ziel-Wohnfläche
  const totalPx = filtered.reduce((s, b) => s + b.areaPx, 0);
  const mPerPx = targetArea ? Math.sqrt(targetArea / totalPx) : 0.01;
  const ox = x0;
  const oy = y0;

  const rooms = filtered
    .map((b, idx) => {
      const widthMeters = round3(b.w * mPerPx);
      const depthMeters = round3(b.h * mPerPx);
      const isBalcony = widthMeters * depthMeters > 0 && (Math.min(widthMeters, depthMeters) < 1.7 && Math.max(widthMeters, depthMeters) > 2.4);
      return {
        id: `room-${idx + 1}`,
        name: isBalcony ? 'Balkon' : '',
        xMeters: round3((b.x - ox) * mPerPx),
        yMeters: round3((b.y - oy) * mPerPx),
        widthMeters,
        depthMeters,
        area: Math.round(widthMeters * depthMeters * 100) / 100,
        primary: false,
        isBalcony,
        fill: '#ffffff',
        _px: b,
      };
    })
    .sort((a, b) => b.widthMeters * b.depthMeters - a.widthMeters * a.depthMeters);

  // Namen nach Größe vergeben (Wohnen am größten, dann Schlafen …)
  const nameOrder = ['living', 'bedroom', 'kitchen', 'bathroom', 'wc', 'hallway', 'storage', 'balcony'];
  const label = { living: 'Wohnen', bedroom: 'Schlafen', kitchen: 'Küche', bathroom: 'Bad', wc: 'WC', hallway: 'Flur', storage: 'Abstell', balcony: 'Balkon' };
  const indoor = rooms.filter((r) => !r.isBalcony);
  indoor.forEach((r, i) => {
    const key = nameOrder[Math.min(i, nameOrder.length - 1)];
    r.name = label[key] || `Raum ${i + 1}`;
    r.primary = key === 'living' || key === 'bedroom';
    r._type = key;
  });
  for (const r of rooms.filter((r) => r.isBalcony)) r._type = 'balcony';

  // Türen/Fenster: Lücken in den Wandlinien rund um jeden Raum suchen
  const openings = [];
  for (const room of rooms) {
    const b = room._px;
    const walls = [
      { wall: 'top', a: b.x, len: b.w, fixed: b.y, horizontal: true },
      { wall: 'bottom', a: b.x, len: b.w, fixed: b.y + b.h, horizontal: true },
      { wall: 'left', a: b.y, len: b.h, fixed: b.x, horizontal: false },
      { wall: 'right', a: b.y, len: b.h, fixed: b.x + b.w, horizontal: false },
    ];
    for (const wall of walls) {
      const gaps = findGaps(dark, gray, wall, 2);
      for (const gap of gaps) {
        const widthMeters = round3((gap.end - gap.start) * mPerPx);
        if (widthMeters < 0.55 || widthMeters > 4) continue;
        const offsetMeters = round3((gap.start - wall.a) * mPerPx);
        openings.push({
          id: `op-${room.id}-${wall.wall}-${openings.length}`,
          roomId: room.id,
          kind: widthMeters > 1.9 ? 'window' : 'door',
          wall: wall.wall,
          offsetMeters: Math.max(0, offsetMeters),
          widthMeters,
          swingInside: true,
          hingeLeft: true,
        });
      }
    }
  }

  const area = Math.round(livingArea(rooms) * 100) / 100;
  const confidence = Math.max(0.15, Math.min(0.95, rooms.length >= 4 ? 0.75 : 0.45));
  notes.push(`${rooms.length} Räume erkannt, ${area.toFixed(2).replace('.', ',')} m² zugeordnet.`);
  notes.push('Türen und Fenster aus den Wandlücken übernommen – bitte kurz prüfen.');
  if (!targetArea) notes.push('Ohne Quadratmeterangabe ist der Maßstab geschätzt.');

  return {
    ok: rooms.length > 0,
    rooms: rooms.map(({ _px, _type, ...r }) => ({ ...r, fill: undefined })),
    openings,
    confidence,
    notes,
    area,
    grid: { cols, rows },
  };
}

/** Lücken (Türen/Fenster) entlang einer Wandlinie finden. */
function findGaps(dark, gray, wall, band = 2) {
  const { w, h } = gray;
  const out = [];
  let run = null;
  for (let t = 0; t < wall.len; t += 1) {
    let sum = 0;
    let n = 0;
    for (let b = -band; b <= band; b += 1) {
      const x = wall.horizontal ? wall.a + t : wall.fixed + b;
      const y = wall.horizontal ? wall.fixed + b : wall.a + t;
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      sum += dark[y * w + x];
      n += 1;
    }
    const v = sum / Math.max(1, n);
    const isGap = v < 60;
    if (isGap && !run) run = { start: t };
    if (!isGap && run) {
      run.end = t;
      if (run.end - run.start >= 12) out.push(run);
      run = null;
    }
  }
  if (run && wall.len - run.start >= 12) {
    run.end = wall.len;
    out.push(run);
  }
  return out.map((g) => ({ start: wall.a + g.start, end: wall.a + g.end }));
}

export { matchRoomId };
