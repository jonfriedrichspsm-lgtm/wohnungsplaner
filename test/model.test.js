import test from 'node:test';
import assert from 'node:assert/strict';
import {
  draftFromArea,
  livingArea,
  roomArea,
  matchRoomId,
  wallSegments,
  dedupeOpenings,
  openingPlacement,
  scaleRoomsToArea,
  planBounds,
} from '../src/model.js';

test('matchRoomId erkennt deutsche Raumnamen', () => {
  assert.equal(matchRoomId('Wohnzimmer'), 'living');
  assert.equal(matchRoomId('Kinderzimmer'), 'bedroom');
  assert.equal(matchRoomId('Gäste-WC'), 'wc');
  assert.equal(matchRoomId('Abstellraum'), 'storage');
  assert.equal(matchRoomId('Balkon'), 'balcony');
  assert.equal(matchRoomId('Garten'), null);
});

test('roomArea rechnet Breite × Tiefe', () => {
  assert.equal(roomArea({ widthMeters: 4, depthMeters: 3.5 }), 14);
});

test('livingArea zählt Balkon zur Hälfte (WoFlV)', () => {
  const rooms = [
    { widthMeters: 4, depthMeters: 5 },
    { widthMeters: 4, depthMeters: 1.5, isBalcony: true },
  ];
  assert.equal(livingArea(rooms), 23);
});

test('draftFromArea trifft die gewünschte Wohnfläche', () => {
  for (const area of [40, 63.7, 85, 120]) {
    const draft = draftFromArea(area, { hasBalcony: true, hasWC: true, hasStorage: true });
    const got = livingArea(draft.rooms);
    assert.ok(Math.abs(got - area) < 0.5, `${area} m² ergab ${got}`);
    assert.ok(draft.rooms.some((r) => r.name === 'Wohnen'));
    assert.ok(draft.rooms.some((r) => r.isBalcony));
  }
});

test('draftFromArea ohne Balkon bleibt ohne Balkonraum', () => {
  const draft = draftFromArea(55, { hasBalcony: false });
  assert.equal(draft.rooms.some((r) => r.isBalcony), false);
  assert.ok(Math.abs(livingArea(draft.rooms) - 55) < 0.5);
});

test('wallSegments erkennt Innenwände nur einmal', () => {
  const rooms = [
    { xMeters: 0, yMeters: 0, widthMeters: 4, depthMeters: 3 },
    { xMeters: 4, yMeters: 0, widthMeters: 3, depthMeters: 3 },
  ];
  const segs = wallSegments(rooms);
  const inner = segs.filter((s) => s.kind === 'innen');
  assert.equal(inner.length, 1);
  assert.ok(segs.some((s) => s.kind === 'aussen'));
});

test('openingPlacement klemmt Öffnungen in die Wand', () => {
  const room = { xMeters: 0, yMeters: 0, widthMeters: 3, depthMeters: 3 };
  const p = openingPlacement({ wall: 'bottom', offsetMeters: 2.8, widthMeters: 1.2 }, room);
  assert.equal(p.horizontal, true);
  assert.ok(p.width <= 2.9);
  assert.ok(p.x <= 3);
});

test('dedupeOpenings entfernt doppelte Einträge', () => {
  const rooms = [{ id: 'a', xMeters: 0, yMeters: 0, widthMeters: 4, depthMeters: 4 }];
  const list = [
    { id: '1', roomId: 'a', kind: 'door', wall: 'top', offsetMeters: 1, widthMeters: 0.9 },
    { id: '2', roomId: 'a', kind: 'door', wall: 'top', offsetMeters: 1.02, widthMeters: 0.9 },
  ];
  assert.equal(dedupeOpenings(list, rooms).length, 1);
});

test('scaleRoomsToArea skaliert auf die Zielsumme', () => {
  const draft = draftFromArea(60, { hasBalcony: true });
  const scaled = scaleRoomsToArea(draft.rooms, 90);
  assert.ok(Math.abs(livingArea(scaled) - 90) < 0.6);
});

test('planBounds liefert Ursprung und Größe', () => {
  const b = planBounds([
    { xMeters: 2, yMeters: 3, widthMeters: 4, depthMeters: 2 },
    { xMeters: 1, yMeters: 1, widthMeters: 2, depthMeters: 2 },
  ]);
  assert.equal(b.x, 1);
  assert.equal(b.y, 1);
  assert.equal(b.width, 5);
  assert.equal(b.depth, 4);
});
