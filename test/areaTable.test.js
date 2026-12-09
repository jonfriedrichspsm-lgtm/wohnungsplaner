import test from 'node:test';
import assert from 'node:assert/strict';
import { parseAreaTable, parseTotalArea, parseAreaCsv, sumRows } from '../src/areaTable.js';

const ocr = `Wohnungsdaten
Wohnzimmer 5,40 x 4,10 = 22,14 m2
Schlafzimmer 4,00 x 3,60 14,40
Küche 3,20 x 2,60 8,32
Bad 2,10 x 1,80 3,78
Balkon 4,20 x 1,50 6,30
Summe 54,94 m²`;

test('parseAreaTable liest Raumzeilen mit Maßen und Fläche', () => {
  const rows = parseAreaTable(ocr);
  const names = rows.map((r) => r.name.toLowerCase());
  assert.ok(names.some((n) => n.includes('wohnzimmer')));
  assert.ok(rows.length >= 4);
  const living = rows.find((r) => /wohn/i.test(r.name));
  assert.equal(living.w, 5.4);
  assert.equal(living.d, 4.1);
  assert.equal(living.area, 22.14);
});

test('parseAreaTable korrigiert fehlendes Komma in Flächen', () => {
  const rows = parseAreaTable('Schlafzimmer 4,00 x 3,60 1440');
  assert.equal(rows.length, 1);
  assert.ok(Math.abs(rows[0].area - 14.4) < 0.01);
});

test('parseTotalArea findet die Gesamtfläche', () => {
  assert.equal(parseTotalArea(ocr), 54.94);
  assert.equal(parseTotalArea('Wohnfläche ca. 63,7 qm'), 63.7);
  assert.equal(parseTotalArea('keine Zahlen'), null);
});

test('parseAreaCsv versteht Semikolon und Komma', () => {
  const rows = parseAreaCsv('Raum;Breite;Tiefe;Fläche\nWohnen;5,4;4,1;22,14\nBad;2,1;1,8;3,78');
  assert.equal(rows.length, 2);
  assert.equal(rows[0].name, 'Wohnen');
  assert.equal(rows[0].area, 22.14);
});

test('sumRows addiert die Flächen', () => {
  assert.equal(sumRows([{ area: 10 }, { area: 5.5 }]), 15.5);
  assert.equal(sumRows([{ w: 3, d: 2 }]), 6);
});
