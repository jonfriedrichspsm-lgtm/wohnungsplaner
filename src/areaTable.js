// Wohnflächenberechnung: Text aus dem Grundriss (OCR) und CSV lesen, Summen bilden.
// Bewusst ohne DOM, damit die Erkennung testbar ist.

const NUM = String.raw`\d{1,4}(?:[.,]\d{1,3})?`;

const num = (s) => parseFloat(String(s).replace(',', '.'));

/** Kandidaten für einen OCR-Zahlendreher: „14,385“ statt „4,385“. */
function variants(v) {
  const list = [v];
  const s = String(Math.round(v * 1000) / 1000);
  if (s.length > 2 && s.charAt(0) === '1') list.push(parseFloat(s.slice(1)));
  if (v > 20) list.push(v / 10);
  return list.filter((x) => Number.isFinite(x) && x > 0.2 && x < 25);
}

/**
 * Liest Raumzeilen der Form „Wohnen 4,01 x 5,385 21,59“ oder „Bad 2,51 2,01 5,06“.
 * Rückgabe: [{ name, w, d, area, factor }]
 */
export function parseAreaTable(rawText) {
  const text = String(rawText || '')
    .replace(/[|_]/g, ' ')
    .replace(/\r/g, '\n')
    .replace(/[ \t]+/g, ' ');
  const rows = [];
  // „Wohnen 5,40 x 4,10 22,14“, „Bad 2,10 x 1,80 = 3,78 m²“ und „Balkon 4,20 x 1,50 6,30 (1/2)“
  const withX = new RegExp(
    String.raw`([A-Za-zÄÖÜäöüß][A-Za-zÄÖÜäöüß.\-/ ]{1,20}?)\s+(${NUM})\s*[x×*]\s*(${NUM})(?:\s*[x×*]\s*(${NUM}))?\s*(?:=|:|ca\.)?\s*(${NUM})`,
    'g'
  );
  const withoutX = new RegExp(
    String.raw`([A-Za-zÄÖÜäöüß][A-Za-zÄÖÜäöüß.\-/ ]{1,20}?)\s+(${NUM})\s+(${NUM})\s+(${NUM})`,
    'g'
  );

  const addRow = (name, w, d, area, factor) => {
    // OCR-Zahlendreher: 1440 statt 14,40
    if (area > 100 && !/[.,]/.test(String(area))) area = area / 100;
    if (!(w > 0.3 && d > 0.3 && area > 0.4 && area < 200)) return;
    let best = { w, d, err: Infinity };
    for (const cw of variants(w)) {
      for (const cd of variants(d)) {
        const err = Math.abs(cw * cd * (factor || 1) - area) / area;
        if (err < best.err - 1e-6) best = { w: cw, d: cd, err };
      }
    }
    rows.push({
      name: name.trim().replace(/\s+/g, ' '),
      w: Math.round(best.w * 1000) / 1000,
      d: Math.round(best.d * 1000) / 1000,
      area: Math.round(area * 100) / 100,
      factor: factor || 1,
    });
  };

  let m;
  while ((m = withX.exec(text)) !== null) {
    let factor = m[4] ? num(m[4]) : 1;
    if (factor > 1.2 && factor < 2.5) factor = 0.5;
    addRow(m[1], num(m[2]), num(m[3]), num(m[5]), factor);
  }
  if (!rows.length) {
    while ((m = withoutX.exec(text)) !== null) {
      addRow(m[1], num(m[2]), num(m[3]), num(m[4]), 1);
    }
  }
  return rows;
}

/** Findet die Gesamtwohnfläche in einem Text („Wohnfläche 63,73 m²“). */
export function parseTotalArea(rawText) {
  const text = String(rawText || '').replace(/\s+/g, ' ');
  const re = new RegExp(String.raw`(wohnfl[äa]che|gesamtfl[äa]che|summe|insgesamt)[^\d]{0,20}(${NUM})`, 'i');
  const m = text.match(re);
  return m ? num(m[2]) : null;
}

/**
 * CSV / TSV mit Spalten Raum, Länge, Breite, m² (Reihenfolge tolerant, Kopfzeile erlaubt).
 */
export function parseAreaCsv(text) {
  const lines = String(text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) return [];
  // Trennzeichen ist Semikolon oder Tabulator; sonst Komma – aber nur, wenn die Zeile dann noch
  // gleich viele Felder hat wie die Kopfzeile (sonst sind Kommas Dezimaltrennzeichen).
  const sep = /[;\t]/.test(lines[0]) ? /[;\t]/ : /,/;
  const split = (line) => line.split(sep).map((c) => c.trim().replace(/^"|"$/g, ''));
  let header = split(lines[0]).map((c) => c.toLowerCase());
  let start = 1;
  const looksHeader = header.some((c) => /raum|name|zimmer/.test(c));
  if (!looksHeader) {
    header = ['raum', 'laenge', 'breite', 'flaeche'];
    start = 0;
  }
  const find = (...res) => header.findIndex((c) => res.some((re) => re.test(c)));
  const idx = {
    name: find(/raum|name|zimmer|bezeichnung/),
    area: find(/m2|m²|fl[äa]che|area|qm/),
    w: find(/l[äa]nge|width|^w$/),
    d: find(/breite|tiefe|depth|^d$|^b$/),
  };
  if (idx.name < 0) idx.name = 0;
  const free = [1, 2, 3].filter((i) => !Object.values(idx).includes(i));
  if (idx.w < 0) idx.w = free.shift() ?? 1;
  if (idx.d < 0) idx.d = free.shift() ?? 2;
  if (idx.area < 0) idx.area = free.shift() ?? 3;

  const rows = [];
  for (let i = start; i < lines.length; i += 1) {
    const cells = split(lines[i]);
    if (!cells.length || !cells[idx.name]) continue;
    const w = num(cells[idx.w]);
    const d = num(cells[idx.d]);
    let area = idx.area >= 0 ? num(cells[idx.area]) : NaN;
    if (!Number.isFinite(area) || area <= 0) area = Math.round(w * d * 100) / 100;
    if (!Number.isFinite(w) || !Number.isFinite(d)) continue;
    rows.push({ name: cells[idx.name], w, d, area, factor: 1 });
  }
  return rows;
}

export function sumRows(rows) {
  return Math.round(rows.reduce((s, r) => s + (Number(r.area) || Number(r.w) * Number(r.d) || 0), 0) * 100) / 100;
}
