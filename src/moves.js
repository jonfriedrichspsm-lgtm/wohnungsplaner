// Datenmodell für den 2D-Plan: Räume, Öffnungen, Möbel, Wände verschieben.
// Alles ohne DOM – der Planer (app.js) zeichnet nur.

import { fillForRoom, livingArea, roomArea, round3, wallSegments } from './model.js';
import { checkItem } from './furniture.js';

export const MIN_ROOM_METERS = 0.6;
const HISTORY_LIMIT = 60;

export function createStore(initial) {
  const state = {
    rooms: [],
    openings: [],
    furniture: [],
    selected: null,
    snapCm: 10,
    showDimensions: true,
    showClearances: true,
    showSecondaryRooms: true,
    viewMode: '2d',
    project: { name: 'Meine Wohnung', area: 0, source: 'qm' },
    photo: null,
    ...initial,
  };

  const listeners = new Set();
  const undoStack = [];
  const redoStack = [];

  function emit(reason = 'update') {
    for (const fn of listeners) fn(state, reason);
  }

  function snapshot() {
    return JSON.stringify({
      rooms: state.rooms,
      openings: state.openings,
      furniture: state.furniture,
      // Prüfhinweise (Abstände, Kollisionen) gehören nicht in die Sicherung – sie werden live berechnet.
      project: state.project,
      photo: state.photo ? { ...state.photo, src: state.photo.src } : null,
    });
  }

  /** Möbel mit frisch berechneten Prüfhinweisen (nicht Teil der Sicherung, sonst kollidiert die Änderungserkennung). */
  function withIssues(items) {
    return (items || []).map((item) => {
      const { issues, ...rest } = item;
      return { ...rest, issues: checkItem(rest, state.rooms, items, state.openings).issues, checkedAt: Date.now() };
    });
  }

  function restore(json) {
    const data = JSON.parse(json);
    state.rooms = data.rooms || [];
    state.openings = data.openings || [];
    state.furniture = withIssues(data.furniture || []);
    state.project = data.project || state.project;
    state.photo = data.photo || null;
    state.selected = null;
    emit('restore');
  }

  /** Änderung mit Rückgängig-Punkt: change(fn) führt fn aus und merkt sich den Stand davor. */
  function change(fn, reason = 'update') {
    const before = snapshot();
    const result = fn(state);
    const after = snapshot();
    if (before !== after) {
      undoStack.push(before);
      if (undoStack.length > HISTORY_LIMIT) undoStack.shift();
      redoStack.length = 0;
    }
    emit(reason);
    return result;
  }

  function undo() {
    if (!undoStack.length) return false;
    const current = snapshot();
    const prev = undoStack.pop();
    redoStack.push(current);
    restore(prev);
    return true;
  }

  function redo() {
    if (!redoStack.length) return false;
    const current = snapshot();
    const next = redoStack.pop();
    undoStack.push(current);
    restore(next);
    return true;
  }

  function getRoomEdge(room, side) {
    if (side === 'left') return room.xMeters;
    if (side === 'right') return room.xMeters + room.widthMeters;
    if (side === 'top') return room.yMeters;
    return room.yMeters + room.depthMeters;
  }

  function roomsSharingEdge(room, side, coord) {
    // Bei einer senkrechten Wand (links/rechts) wird in y-Richtung überlappt, bei waagerechter in x-Richtung.
    const horizontal = side === 'top' || side === 'bottom';
    const overlaps = (a, b) => {
      const a1 = horizontal ? a.xMeters : a.yMeters;
      const a2 = a1 + (horizontal ? a.widthMeters : a.depthMeters);
      const b1 = horizontal ? b.xMeters : b.yMeters;
      const b2 = b1 + (horizontal ? b.widthMeters : b.depthMeters);
      return Math.min(a2, b2) - Math.max(a1, b1) > 0.05;
    };
    // Nachbar ist jeder Raum, der auf dieser Seite an der Wand liegt und sich mit dem Raum überlappt –
    // auch wenn er kürzer ist (Bad und WC teilen sich z. B. eine Wand).
    return state.rooms.filter((r) => {
      if (r === room) return false;
      if (Math.abs(getRoomEdge(r, side) - coord) > 0.02 && Math.abs(getRoomEdge(r, { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }[side]) - coord) > 0.02) return false;
      return overlaps(r, room);
    });
  }

  /** Verschiebt eine Wand; angrenzende Räume wandern mit, damit keine Lücke entsteht. */
  function setWallPosition(room, side, targetCoord) {
    const horizontal = side === 'top' || side === 'bottom';
    const current = getRoomEdge(room, side);
    const delta = targetCoord - current;
    if (Math.abs(delta) < 0.0005) return;
    const minSize = MIN_ROOM_METERS;
    const size = horizontal ? room.depthMeters : room.widthMeters;
    if (size - delta < minSize && (side === 'right' || side === 'bottom')) return;
    if (size + delta < minSize && (side === 'left' || side === 'top')) return;

    const neighbours = roomsSharingEdge(room, side, current);

    if (side === 'right' || side === 'bottom') {
      if (horizontal) room.depthMeters = round3(room.depthMeters + delta);
      else room.widthMeters = round3(room.widthMeters + delta);
      for (const n of neighbours) {
        if (side === 'right') {
          const w = n.xMeters + n.widthMeters - targetCoord;
          if (w < minSize) continue;
          n.xMeters = round3(targetCoord);
          n.widthMeters = round3(w);
        } else {
          const d = n.yMeters + n.depthMeters - targetCoord;
          if (d < minSize) continue;
          n.yMeters = round3(targetCoord);
          n.depthMeters = round3(d);
        }
      }
    } else {
      if (horizontal) {
        room.yMeters = round3(targetCoord);
        room.depthMeters = round3(room.depthMeters - delta);
      } else {
        room.xMeters = round3(targetCoord);
        room.widthMeters = round3(room.widthMeters - delta);
      }
      for (const n of neighbours) {
        if (side === 'left') {
          const w = targetCoord - n.xMeters;
          if (w < minSize) continue;
          n.widthMeters = round3(w);
        } else {
          const d = targetCoord - n.yMeters;
          if (d < minSize) continue;
          n.depthMeters = round3(d);
        }
      }
    }
    room.area = roomArea(room);
    for (const n of neighbours) n.area = roomArea(n);
    state.project.area = livingArea(state.rooms);
    clampOpenings();
  }

  function clampOpenings() {
    for (const op of state.openings) {
      const room = state.rooms.find((r) => r.id === op.roomId);
      if (!room) continue;
      const span = op.wall === 'top' || op.wall === 'bottom' ? room.widthMeters : room.depthMeters;
      op.widthMeters = Math.min(op.widthMeters, Math.max(0.4, span - 0.15));
      op.offsetMeters = Math.min(Math.max(0, op.offsetMeters), Math.max(0, span - op.widthMeters));
    }
  }

  return {
    state,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    emit,
    change,
    undo,
    redo,
    canUndo: () => undoStack.length > 0,
    canRedo: () => redoStack.length > 0,
    setWallPosition,
    getRoomEdge,
    /** Neuen Plan laden (Foto-Ergebnis, Entwurf, JSON). */
    load(plan, options = {}) {
      change((s) => {
        s.rooms = (plan.rooms || []).map((r) => ({
          ...r,
          fill: r.fill || fillForRoom(r),
          area: roomArea(r),
        }));
        s.openings = plan.openings || [];
        s.furniture = options.keepFurniture ? s.furniture : plan.furniture || [];
        s.project = { ...s.project, ...(plan.project || {}) };
        s.project.area = livingArea(s.rooms);
        s.photo = plan.photo ?? s.photo;
        s.selected = null;
      }, 'load');
    },
    /** Fügt eine Tür/ein Fenster hinzu. */
    addOpening(roomId, kind, wall) {
      const room = state.rooms.find((r) => r.id === roomId);
      if (!room) return null;
      const span = wall === 'top' || wall === 'bottom' ? room.widthMeters : room.depthMeters;
      const width = kind === 'door' ? 0.885 : 1.2;
      const op = {
        id: `op-${Math.random().toString(36).slice(2, 8)}`,
        roomId,
        kind,
        wall,
        offsetMeters: round3(Math.max(0.05, (span - width) / 2)),
        widthMeters: Math.min(width, Math.max(0.4, span - 0.2)),
        swingInside: true,
        hingeLeft: true,
      };
      change((s) => {
        s.openings.push(op);
        s.selected = { kind: 'opening', id: op.id };
      }, 'opening-add');
      return op;
    },
    addRoom(preset = {}) {
      const b = state.rooms.length
        ? Math.max(...state.rooms.map((r) => r.xMeters + r.widthMeters))
        : 1;
      const room = {
        id: `room-${Math.random().toString(36).slice(2, 8)}`,
        name: preset.name || 'Neuer Raum',
        xMeters: round3(b + 0.3),
        yMeters: 1,
        widthMeters: preset.widthMeters || 3,
        depthMeters: preset.depthMeters || 3,
        primary: false,
        ...preset,
      };
      room.area = roomArea(room);
      room.fill = room.fill || fillForRoom(room);
      change((s) => {
        s.rooms.push(room);
        s.selected = { kind: 'room', id: room.id };
      }, 'room-add');
      return room;
    },
    removeRoom(id) {
      change((s) => {
        s.rooms = s.rooms.filter((r) => r.id !== id);
        s.openings = s.openings.filter((o) => o.roomId !== id);
        s.selected = null;
        s.project.area = livingArea(s.rooms);
      }, 'room-remove');
    },
    walls3D() {
      return wallSegments(state.rooms);
    },
  };
}
