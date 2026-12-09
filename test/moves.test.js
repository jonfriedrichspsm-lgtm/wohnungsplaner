import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../src/moves.js';
import { livingArea } from '../src/model.js';

const base = () => ({
  rooms: [
    { id: 'a', name: 'Wohnen', xMeters: 0, yMeters: 0, widthMeters: 4, depthMeters: 3 },
    { id: 'b', name: 'Küche', xMeters: 4, yMeters: 0, widthMeters: 2, depthMeters: 3 },
  ],
  openings: [],
  furniture: [],
  project: { name: 'Test' },
});

test('setWallPosition verschiebt die Wand und den Nachbarraum', () => {
  const store = createStore(base());
  store.change(() => store.setWallPosition(store.state.rooms[0], 'right', 5), 'wall');
  assert.equal(store.state.rooms[0].widthMeters, 5);
  assert.equal(store.state.rooms[1].xMeters, 5);
  assert.equal(store.state.rooms[1].widthMeters, 1);
});

test('undo und redo stellen Zustände wieder her', () => {
  const store = createStore(base());
  const before = store.state.rooms[0].widthMeters;
  store.change(() => store.setWallPosition(store.state.rooms[0], 'right', 5), 'wall');
  assert.equal(store.state.rooms[0].widthMeters, 5);
  assert.ok(store.undo());
  assert.equal(store.state.rooms[0].widthMeters, before);
  assert.equal(store.state.rooms[1].widthMeters, 2);
  assert.ok(store.redo());
  assert.equal(store.state.rooms[0].widthMeters, 5);
});

test('addRoom und removeRoom arbeiten auf der Raumliste', () => {
  const store = createStore(base());
  const room = store.addRoom({ name: 'Bad' });
  assert.ok(room?.id);
  assert.equal(store.state.rooms.length, 3);
  store.removeRoom(room.id);
  assert.equal(store.state.rooms.length, 2);
});

test('addOpening hängt Tür in die gewählte Wand', () => {
  const store = createStore(base());
  const op = store.addOpening('a', 'door', 'bottom');
  assert.equal(op.kind, 'door');
  assert.equal(op.roomId, 'a');
  assert.equal(store.state.openings.length, 1);
});

test('walls3D liefert Segmente für alle Räume', () => {
  const store = createStore(base());
  const segs = store.walls3D();
  assert.ok(segs.length >= 4);
});
