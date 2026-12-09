// 2D-Plan: zeichnet Räume, Wände, Türen/Fenster, Maßketten, Möbel und Griffe in ein SVG.
// Alle Geometrie kommt aus dem Store; hier wird nur gezeichnet und auf Zeiger reagiert.

import { SCALE, WALL_THICKNESS, livingArea, matchRoomId } from './model.js';
import { checkItem, doorSwingArea, roomOfItem } from './furniture.js';

const NS = 'http://www.w3.org/2000/svg';

export function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

export const fmtMeters = (val) => {
  const rounded = Math.round((Number(val) || 0) * 100) / 100;
  return `${rounded.toFixed(2).replace('.', ',')} m`;
};

export const fmtArea = (v) => `${(Number(v) || 0).toFixed(2).replace('.', ',')} m²`;

export function createPlanView({ store, els, onChange, onSelect, onMessage }) {
  let zoom = 1;
  let stageW = 1180;
  let stageH = 1520;
  let drag = null;
  let roomDrag = null;
  let rotateDrag = null;
  let tapeMode = false;
  let tapePoints = [];
  let tapeCursor = null;
  let photoDrag = null;

  const S = () => store.state;

  // ---------- Größe der Zeichenfläche ----------
  function updateStageSize() {
    let maxX = 4;
    let maxY = 4;
    for (const r of S().rooms) {
      maxX = Math.max(maxX, r.xMeters + r.widthMeters + 0.8);
      maxY = Math.max(maxY, r.yMeters + r.depthMeters + 0.8);
    }
    const w = Math.round(maxX * SCALE);
    const h = Math.round(maxY * SCALE);
    if (w !== stageW || h !== stageH) {
      stageW = w;
      stageH = h;
      els.stage.style.width = `${w}px`;
      els.stage.style.height = `${h}px`;
      els.svg.setAttribute('width', w);
      els.svg.setAttribute('height', h);
    }
  }

  function applyZoom(next) {
    zoom = Math.max(0.2, Math.min(2.4, Number(next) || 1));
    els.stage.style.transform = `scale(${zoom})`;
    els.zoomLabel.textContent = `${Math.round(zoom * 100)} %`;
    if (els.zoomLabelMobile) els.zoomLabelMobile.textContent = `${Math.round(zoom * 100)} %`;
  }

  function fitToViewport() {
    const vp = els.viewport;
    const bw = stageW + 28;
    const bh = stageH + 28;
    const mobile = window.innerWidth < 1024;
    const availW = vp.clientWidth - 16;
    const availH = vp.clientHeight - (mobile ? 110 : 16);
    const z = Math.min(availW / bw, availH / bh, 1.6);
    applyZoom(z > 0 ? z : 1);
    vp.scrollLeft = 0;
    vp.scrollTop = 0;
  }

  function screenToWorld(clientX, clientY) {
    const rect = els.svg.getBoundingClientRect();
    const kx = rect.width ? stageW / rect.width : 1;
    const ky = rect.height ? stageH / rect.height : 1;
    return { x: ((clientX - rect.left) * kx) / SCALE, y: ((clientY - rect.top) * ky) / SCALE };
  }

  // ---------- Räume ----------
  function visibleRooms() {
    const s = S();
    return s.showSecondaryRooms ? s.rooms : s.rooms.filter((r) => r.primary);
  }

  function renderRooms() {
    els.layerRooms.innerHTML = '';
    els.layerSanitary.innerHTML = '';
    const s = S();
    for (const room of visibleRooms()) {
      const x = room.xMeters * SCALE;
      const y = room.yMeters * SCALE;
      const w = room.widthMeters * SCALE;
      const d = room.depthMeters * SCALE;
      const selected = s.selected?.kind === 'room' && s.selected.id === room.id;

      els.layerRooms.appendChild(
        svgEl('rect', {
          x,
          y,
          width: w,
          height: d,
          fill: room.fill || '#ffffff',
          stroke: selected ? '#4f46e5' : room.isBalcony ? '#16a34a' : '#1e293b',
          'stroke-width': selected ? WALL_THICKNESS + 3 : room.isBalcony ? 3 : WALL_THICKNESS,
          'stroke-dasharray': room.isBalcony ? '8 4' : 'none',
          rx: 2,
        })
      );

      const big = Math.min(w, d);
      const nameSize = big > 140 ? 15 : big > 90 ? 12.5 : 10.5;
      const name = svgEl('text', {
        x: x + w / 2,
        y: y + d / 2 - 4,
        'text-anchor': 'middle',
        fill: '#0f172a',
        'font-size': nameSize,
        'font-weight': '700',
        'pointer-events': 'none',
      });
      name.textContent = room.name || 'Raum';
      els.layerRooms.appendChild(name);

      const sub = svgEl('text', {
        x: x + w / 2,
        y: y + d / 2 + nameSize * 0.9,
        'text-anchor': 'middle',
        fill: '#64748b',
        'font-size': Math.max(8.5, nameSize - 3.5),
        'font-weight': '500',
        'pointer-events': 'none',
      });
      sub.textContent = `${fmtMeters(room.widthMeters)} × ${fmtMeters(room.depthMeters)} · ${fmtArea(room.area ?? room.widthMeters * room.depthMeters)}`;
      els.layerRooms.appendChild(sub);

      // Sanitärobjekte als Orientierung
      const type = matchRoomId(room.name);
      if (type === 'bathroom' || type === 'wc') {
        els.layerSanitary.appendChild(
          svgEl('rect', {
            x: x + 10,
            y: y + 10,
            width: Math.min(48, w * 0.4),
            height: Math.min(34, d * 0.3),
            rx: 8,
            fill: '#f1f5f9',
            stroke: '#94a3b8',
            'stroke-width': 1.5,
            'pointer-events': 'none',
          })
        );
        if (type === 'bathroom' && w > 130) {
          els.layerSanitary.appendChild(
            svgEl('rect', {
              x: x + w - 12 - Math.min(170, w * 0.6),
              y: y + d - 12 - Math.min(70, d * 0.35),
              width: Math.min(170, w * 0.6),
              height: Math.min(70, d * 0.35),
              rx: 10,
              fill: 'url(#sanitary-hatch)',
              stroke: '#94a3b8',
              'stroke-width': 1.5,
              'pointer-events': 'none',
            })
          );
        }
      } else if (type === 'kitchen' && w > 90) {
        els.layerSanitary.appendChild(
          svgEl('rect', {
            x: x + w - 62,
            y: y + 10,
            width: 52,
            height: Math.max(20, d - 20),
            fill: 'url(#sanitary-hatch)',
            stroke: '#94a3b8',
            'stroke-width': 1.2,
            'pointer-events': 'none',
          })
        );
      }

      // Klickfläche für die Auswahl
      const hit = svgEl('rect', { x, y, width: w, height: d, fill: 'transparent', class: 'room-hit', 'data-room-id': room.id });
      hit.addEventListener('pointerdown', (e) => {
        if (tapeMode) return;
        e.stopPropagation();
        onSelect('room', room.id);
      });
      els.layerRooms.appendChild(hit);
    }
  }

  // ---------- Öffnungen ----------
  function openingGeom(op, room) {
    const horizontal = op.wall === 'top' || op.wall === 'bottom';
    const span = horizontal ? room.widthMeters : room.depthMeters;
    const width = Math.min(op.widthMeters, Math.max(0.3, span - 0.05));
    const offset = Math.min(Math.max(0, op.offsetMeters), Math.max(0, span - width));
    const remBefore = offset;
    const remAfter = span - offset - width;
    let x1;
    let y1;
    let x2;
    let y2;
    if (op.wall === 'top') {
      x1 = (room.xMeters + offset) * SCALE;
      x2 = x1 + width * SCALE;
      y1 = y2 = room.yMeters * SCALE;
    } else if (op.wall === 'bottom') {
      x1 = (room.xMeters + offset) * SCALE;
      x2 = x1 + width * SCALE;
      y1 = y2 = (room.yMeters + room.depthMeters) * SCALE;
    } else if (op.wall === 'left') {
      y1 = (room.yMeters + offset) * SCALE;
      y2 = y1 + width * SCALE;
      x1 = x2 = room.xMeters * SCALE;
    } else {
      y1 = (room.yMeters + offset) * SCALE;
      y2 = y1 + width * SCALE;
      x1 = x2 = (room.xMeters + room.widthMeters) * SCALE;
    }
    return { x1, y1, x2, y2, width, remBefore, remAfter, isHorizontal: horizontal };
  }

  function renderOpenings() {
    els.layerOpenings.innerHTML = '';
    const s = S();
    const visible = new Set(visibleRooms().map((r) => r.id));
    for (const op of s.openings) {
      if (!visible.has(op.roomId)) continue;
      const room = s.rooms.find((r) => r.id === op.roomId);
      if (!room) continue;
      const g = openingGeom(op, room);
      const selected = s.selected?.kind === 'opening' && s.selected.id === op.id;
      const wPx = g.width * SCALE;
      const group = svgEl('g', { class: 'opening', 'data-opening-id': op.id, style: 'cursor:pointer' });

      group.appendChild(
        svgEl('line', { x1: g.x1, y1: g.y1, x2: g.x2, y2: g.y2, stroke: '#ffffff', 'stroke-width': WALL_THICKNESS + 4, 'stroke-linecap': 'butt' })
      );

      if (op.kind === 'window') {
        group.appendChild(svgEl('line', { x1: g.x1, y1: g.y1, x2: g.x2, y2: g.y2, stroke: selected ? '#2563eb' : '#0284c7', 'stroke-width': 6 }));
        group.appendChild(svgEl('line', { x1: g.x1, y1: g.y1, x2: g.x2, y2: g.y2, stroke: '#e0f2fe', 'stroke-width': 2 }));
      } else {
        const inside = op.swingInside !== false;
        const hingeLeft = op.hingeLeft !== false;
        let hx = g.x1;
        let hy = g.y1;
        let lx = g.x2;
        let ly = g.y2;
        let ax = g.x2;
        let ay = g.y2;
        if (op.wall === 'top') {
          hx = hingeLeft ? g.x1 : g.x2;
          hy = g.y1;
          lx = hx;
          ly = inside ? g.y1 + wPx : g.y1 - wPx;
          ax = hingeLeft ? g.x2 : g.x1;
          ay = g.y1;
        } else if (op.wall === 'bottom') {
          hx = hingeLeft ? g.x1 : g.x2;
          hy = g.y1;
          lx = hx;
          ly = inside ? g.y1 - wPx : g.y1 + wPx;
          ax = hingeLeft ? g.x2 : g.x1;
          ay = g.y1;
        } else if (op.wall === 'left') {
          hx = g.x1;
          hy = hingeLeft ? g.y1 : g.y2;
          lx = inside ? g.x1 + wPx : g.x1 - wPx;
          ly = hy;
          ax = g.x1;
          ay = hingeLeft ? g.y2 : g.y1;
        } else {
          hx = g.x1;
          hy = hingeLeft ? g.y1 : g.y2;
          lx = inside ? g.x1 - wPx : g.x1 + wPx;
          ly = hy;
          ax = g.x1;
          ay = hingeLeft ? g.y2 : g.y1;
        }
        const sweep =
          (op.wall === 'top' && inside === hingeLeft) ||
          (op.wall === 'bottom' && inside !== hingeLeft) ||
          (op.wall === 'left' && inside !== hingeLeft) ||
          (op.wall === 'right' && inside === hingeLeft)
            ? 0
            : 1;
        group.appendChild(
          svgEl('path', {
            d: `M ${hx} ${hy} L ${lx} ${ly} A ${wPx} ${wPx} 0 0 ${sweep} ${ax} ${ay} Z`,
            fill: selected ? 'rgba(79,70,229,0.14)' : 'rgba(148,163,184,0.12)',
            stroke: selected ? '#4f46e5' : '#64748b',
            'stroke-width': 1.2,
            'stroke-dasharray': '4 3',
          })
        );
        group.appendChild(svgEl('line', { x1: hx, y1: hy, x2: lx, y2: ly, stroke: selected ? '#4338ca' : '#334155', 'stroke-width': 3, 'stroke-linecap': 'round' }));
      }

      group.appendChild(svgEl('line', { x1: g.x1, y1: g.y1, x2: g.x2, y2: g.y2, stroke: 'transparent', 'stroke-width': 22 }));
      group.addEventListener('pointerdown', (e) => {
        if (tapeMode) return;
        e.stopPropagation();
        onSelect('opening', op.id);
        const pt = screenToWorld(e.clientX, e.clientY);
        drag = { kind: 'opening', id: op.id, startOffset: op.offsetMeters, startPointer: g.isHorizontal ? pt.x : pt.y, isHorizontal: g.isHorizontal };
      });
      els.layerOpenings.appendChild(group);
    }
  }

  // ---------- Maßketten ----------
  function drawDimension(parent, x1, y1, x2, y2, label, color = '#334155', textDy = -5) {
    const g = svgEl('g', { 'pointer-events': 'none' });
    g.appendChild(svgEl('line', { x1, y1, x2, y2, stroke: color, 'stroke-width': 1, 'stroke-dasharray': '5 3' }));
    const horizontal = Math.abs(y2 - y1) < Math.abs(x2 - x1);
    for (const [x, y] of [
      [x1, y1],
      [x2, y2],
    ]) {
      if (horizontal) g.appendChild(svgEl('line', { x1: x, y1: y - 4, x2: x, y2: y + 4, stroke: color, 'stroke-width': 1.4 }));
      else g.appendChild(svgEl('line', { x1: x - 4, y1: y, x2: x + 4, y2: y, stroke: color, 'stroke-width': 1.4 }));
    }
    const t = svgEl('text', {
      x: (x1 + x2) / 2,
      y: (y1 + y2) / 2 + textDy,
      'text-anchor': 'middle',
      fill: color,
      'font-size': 10,
      'font-weight': '600',
      'paint-order': 'stroke',
      stroke: '#ffffff',
      'stroke-width': 3,
      'stroke-linejoin': 'round',
    });
    t.textContent = label;
    g.appendChild(t);
    parent.appendChild(g);
  }

  function renderDimensions() {
    els.layerDimensions.innerHTML = '';
    const s = S();
    if (!s.showDimensions) return;
    for (const room of visibleRooms()) {
      const x = room.xMeters * SCALE;
      const y = room.yMeters * SCALE;
      const w = room.widthMeters * SCALE;
      const d = room.depthMeters * SCALE;
      drawDimension(els.layerDimensions, x, y - 14, x + w, y - 14, fmtMeters(room.widthMeters), '#1e293b', -4);
      drawDimension(els.layerDimensions, x - 14, y, x - 14, y + d, fmtMeters(room.depthMeters), '#1e293b', -4);
      for (const op of s.openings.filter((o) => o.roomId === room.id)) {
        const g = openingGeom(op, room);
        if (g.isHorizontal) {
          const dy = op.wall === 'top' ? y - 30 : y + d + 30;
          if (g.remBefore > 0.1) drawDimension(els.layerDimensions, x, dy, g.x1, dy, fmtMeters(g.remBefore), '#2563eb', -4);
          drawDimension(els.layerDimensions, g.x1, dy, g.x2, dy, fmtMeters(g.width), '#0284c7', -4);
          if (g.remAfter > 0.1) drawDimension(els.layerDimensions, g.x2, dy, x + w, dy, fmtMeters(g.remAfter), '#2563eb', -4);
        } else {
          const dx = op.wall === 'left' ? x - 30 : x + w + 30;
          if (g.remBefore > 0.1) drawDimension(els.layerDimensions, dx, y, dx, g.y1, fmtMeters(g.remBefore), '#2563eb', -4);
          drawDimension(els.layerDimensions, dx, g.y1, dx, g.y2, fmtMeters(g.width), '#0284c7', -4);
          if (g.remAfter > 0.1) drawDimension(els.layerDimensions, dx, g.y2, dx, y + d, fmtMeters(g.remAfter), '#2563eb', -4);
        }
      }
    }
  }

  // ---------- Möbel ----------
  function renderFurniture() {
    els.layerFurniture.innerHTML = '';
    els.layerRotateHandles.innerHTML = '';
    const s = S();
    for (const item of s.furniture) {
      const { issues } = checkItem(item, s.rooms, s.furniture, s.openings);
      const warn = issues.some((i) => i.level === 'warn');
      const selected = s.selected?.kind === 'furniture' && s.selected.id === item.id;
      const wPx = item.widthMeters * SCALE;
      const dPx = item.depthMeters * SCALE;
      const el = document.createElement('div');
      el.dataset.furnitureId = item.id;
      el.className = `furn${selected ? ' is-selected' : ''}${warn ? ' has-warning' : ''}`;
      el.style.left = `${item.xMeters * SCALE}px`;
      el.style.top = `${item.yMeters * SCALE}px`;
      el.style.width = `${wPx}px`;
      el.style.height = `${dPx}px`;
      el.style.backgroundColor = item.color || '#6366f1';
      el.style.transform = `rotate(${item.rotation || 0}deg)`;
      el.title = `${item.name} · ${fmtMeters(item.widthMeters)} × ${fmtMeters(item.depthMeters)}${issues.length ? '\n' + issues.map((i) => i.text).join('\n') : ''}`;

      const front = document.createElement('div');
      front.className = 'furn-front';
      el.appendChild(front);

      if (Math.min(wPx, dPx) >= 26) {
        const label = document.createElement('span');
        label.className = 'furn-label';
        label.style.fontSize = Math.min(wPx, dPx) < 40 ? '8.5px' : '10px';
        label.textContent = item.name;
        el.appendChild(label);
      }
      if (Math.min(wPx, dPx) >= 44 && Math.max(wPx, dPx) >= 60) {
        const dim = document.createElement('span');
        dim.className = 'furn-dim';
        dim.textContent = `${Math.round(item.widthMeters * 100)}×${Math.round(item.depthMeters * 100)}`;
        el.appendChild(dim);
      }

      el.addEventListener('pointerdown', (e) => {
        if (tapeMode || e.button !== 0) return;
        e.stopPropagation();
        e.preventDefault();
        onSelect('furniture', item.id, { switchTab: false });
        const pt = screenToWorld(e.clientX, e.clientY);
        drag = { kind: 'furniture', id: item.id, offsetX: pt.x - item.xMeters, offsetY: pt.y - item.yMeters, moved: false };
      });
      el.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        rotate(item.id, 90);
      });
      els.layerFurniture.appendChild(el);

      if (selected) {
        const cx = (item.xMeters + item.widthMeters / 2) * SCALE;
        const topY = item.yMeters * SCALE;
        const stem = document.createElement('div');
        stem.style.cssText = `position:absolute;left:${cx}px;top:${topY - 26}px;width:2px;height:26px;background:rgba(79,70,229,.8);pointer-events:none`;
        els.layerRotateHandles.appendChild(stem);
        const badge = document.createElement('button');
        badge.type = 'button';
        badge.title = 'Klick: 90° drehen · Ziehen: frei drehen';
        badge.textContent = '↻';
        badge.style.cssText = `position:absolute;left:${cx}px;top:${topY - 40}px;transform:translate(-50%,-50%);width:34px;height:34px;border-radius:999px;border:2px solid #fff;background:#4f46e5;color:#fff;font-weight:800;cursor:grab;pointer-events:auto;box-shadow:0 4px 10px rgba(15,23,42,.25);touch-action:none`;
        badge.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
          e.preventDefault();
          onSelect('furniture', item.id, { switchTab: false });
          const centerX = item.xMeters + item.widthMeters / 2;
          const centerY = item.yMeters + item.depthMeters / 2;
          const pt = screenToWorld(e.clientX, e.clientY);
          rotateDrag = {
            id: item.id,
            centerX,
            centerY,
            startAngle: (Math.atan2(pt.y - centerY, pt.x - centerX) * 180) / Math.PI,
            startRotation: item.rotation || 0,
            moved: false,
          };
        });
        els.layerRotateHandles.appendChild(badge);
      }
    }
  }

  function renderClearances() {
    els.layerClearances.innerHTML = '';
    const s = S();
    if (!s.showClearances) return;
    for (const item of s.furniture) {
      const room = roomOfItem(item, s.rooms);
      if (!room) continue;
      for (const op of s.openings.filter((o) => o.roomId === room.id && o.kind === 'door')) {
        const swing = doorSwingArea(op, room);
        if (!swing) continue;
        els.layerClearances.appendChild(
          svgEl('rect', {
            x: swing.xMeters * SCALE,
            y: swing.yMeters * SCALE,
            width: swing.widthMeters * SCALE,
            height: swing.depthMeters * SCALE,
            fill: 'rgba(251,191,36,0.10)',
            stroke: 'rgba(217,119,6,0.45)',
            'stroke-width': 1,
            'stroke-dasharray': '3 3',
            'pointer-events': 'none',
          })
        );
      }
    }
  }

  function renderTape() {
    els.layerTape.innerHTML = '';
    if (!tapePoints.length && !tapeCursor) return;
    const pts = [...tapePoints];
    if (tapeCursor) pts.push(tapeCursor);
    for (let i = 1; i < pts.length; i += 1) {
      const a = pts[i - 1];
      const b = pts[i];
      els.layerTape.appendChild(
        svgEl('line', {
          x1: a.x * SCALE,
          y1: a.y * SCALE,
          x2: b.x * SCALE,
          y2: b.y * SCALE,
          stroke: '#4f46e5',
          'stroke-width': 2,
          'stroke-dasharray': '6 4',
          'pointer-events': 'none',
        })
      );
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      const t = svgEl('text', {
        x: ((a.x + b.x) / 2) * SCALE,
        y: ((a.y + b.y) / 2) * SCALE - 8,
        'text-anchor': 'middle',
        fill: '#4338ca',
        'font-size': 12,
        'font-weight': '700',
        'paint-order': 'stroke',
        stroke: '#fff',
        'stroke-width': 4,
        'pointer-events': 'none',
      });
      t.textContent = `${len.toFixed(2).replace('.', ',')} m`;
      els.layerTape.appendChild(t);
    }
    for (const p of tapePoints) {
      els.layerTape.appendChild(svgEl('circle', { cx: p.x * SCALE, cy: p.y * SCALE, r: 5, fill: '#4f46e5', 'pointer-events': 'none' }));
    }
  }

  // ---------- Wandgriffe ----------
  function renderRoomHandles() {
    els.layerRoomHandles.innerHTML = '';
    const s = S();
    if (s.selected?.kind !== 'room') return;
    const room = s.rooms.find((r) => r.id === s.selected.id);
    if (!room) return;
    const x = room.xMeters * SCALE;
    const y = room.yMeters * SCALE;
    const w = room.widthMeters * SCALE;
    const d = room.depthMeters * SCALE;
    const add = (side, left, top, width, height, cls) => {
      const h = document.createElement('div');
      h.className = `wall-handle ${cls}`;
      h.style.left = `${left}px`;
      h.style.top = `${top}px`;
      h.style.width = `${width}px`;
      h.style.height = `${height}px`;
      h.title = side;
      h.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        e.preventDefault();
        const pt = screenToWorld(e.clientX, e.clientY);
        roomDrag = {
          side,
          id: room.id,
          startPointer: side === 'left' || side === 'right' ? pt.x : pt.y,
          startEdge: side === 'left' ? room.xMeters : side === 'right' ? room.xMeters + room.widthMeters : side === 'top' ? room.yMeters : room.yMeters + room.depthMeters,
        };
        h.classList.add('active');
      });
      els.layerRoomHandles.appendChild(h);
    };
    add('top', x + 12, y - 11, w - 24, 22, 'edge-h');
    add('bottom', x + 12, y + d - 11, w - 24, 22, 'edge-h');
    add('left', x - 11, y + 12, 22, d - 24, 'edge-v');
    add('right', x + w - 11, y + 12, 22, d - 24, 'edge-v');
  }

  // ---------- Foto ----------
  function renderPhoto() {
    const img = els.planPhoto;
    const p = S().photo;
    if (!img) return;
    if (!p || !p.visible) {
      img.classList.add('hidden');
      return;
    }
    img.classList.remove('hidden');
    if (img.dataset.src !== p.src) {
      img.src = p.src;
      img.dataset.src = p.src;
    }
    img.style.width = `${p.wPx * p.scale}px`;
    img.style.height = `${p.hPx * p.scale}px`;
    img.style.left = `${p.xM * SCALE}px`;
    img.style.top = `${p.yM * SCALE}px`;
    img.style.opacity = String(p.opacity ?? 0.45);
    img.style.transform = `rotate(${p.rotation || 0}deg)`;
  }

  // ---------- Zeichnen ----------
  function render() {
    updateStageSize();
    renderRooms();
    renderOpenings();
    renderDimensions();
    renderClearances();
    renderFurniture();
    renderRoomHandles();
    renderTape();
    renderPhoto();
    els.emptyHint?.classList.toggle('hidden', S().rooms.length > 0);
  }

  // ---------- Interaktion ----------
  function rotate(id, delta) {
    const item = S().furniture.find((f) => f.id === id);
    if (!item) return;
    store.change(() => {
      const rot = ((((item.rotation || 0) + delta) % 360) + 360) % 360;
      const cx = item.xMeters + item.widthMeters / 2;
      const cy = item.yMeters + item.depthMeters / 2;
      const swap = Math.round(rot / 90) % 2 === 1;
      if (rot % 90 === 0) {
        const w = swap ? item.depthMeters : item.widthMeters;
        const d = swap ? item.widthMeters : item.depthMeters;
        item.widthMeters = w;
        item.depthMeters = d;
        item.xMeters = Math.round((cx - w / 2) * 1000) / 1000;
        item.yMeters = Math.round((cy - d / 2) * 1000) / 1000;
      }
      item.rotation = rot;
    }, 'rotate');
  }

  function onPointerMove(e) {
    const pt = screenToWorld(e.clientX, e.clientY);
    if (tapeMode && tapePoints.length === 1) {
      tapeCursor = pt;
      renderTape();
    }
    if (roomDrag) {
      const coord = roomDrag.side === 'left' || roomDrag.side === 'right' ? pt.x : pt.y;
      const target = roomDrag.startEdge + (coord - roomDrag.startPointer);
      const snapped = S().snapCm ? Math.round(target / (S().snapCm / 100)) * (S().snapCm / 100) : target;
      const room = S().rooms.find((r) => r.id === roomDrag.id);
      if (room) {
        store.setWallPosition(room, roomDrag.side, Math.round(snapped * 1000) / 1000);
        render();
        const val = roomDrag.side === 'left' || roomDrag.side === 'right' ? room.widthMeters : room.depthMeters;
        els.wallTooltip.classList.remove('hidden');
        els.wallTooltip.textContent = `${fmtMeters(val)} · ${fmtArea(room.widthMeters * room.depthMeters)}`;
        els.wallTooltip.style.left = `${e.clientX - els.viewport.getBoundingClientRect().left + els.viewport.scrollLeft}px`;
        els.wallTooltip.style.top = `${e.clientY - els.viewport.getBoundingClientRect().top + els.viewport.scrollTop - 8}px`;
      }
      return;
    }
    if (rotateDrag) {
      const item = S().furniture.find((f) => f.id === rotateDrag.id);
      if (!item) return;
      const angle = (Math.atan2(pt.y - rotateDrag.centerY, pt.x - rotateDrag.centerX) * 180) / Math.PI;
      let next = rotateDrag.startRotation + (angle - rotateDrag.startAngle);
      next = ((next % 360) + 360) % 360;
      if (e.shiftKey) next = Math.round(next / 15) * 15;
      rotateDrag.moved = true;
      store.change(() => {
        item.rotation = Math.round(next * 10) / 10;
      }, 'rotate-live');
      return;
    }
    if (!drag) return;
    if (drag.kind === 'furniture') {
      const item = S().furniture.find((f) => f.id === drag.id);
      if (!item) return;
      let nx = pt.x - drag.offsetX;
      let ny = pt.y - drag.offsetY;
      if (!e.altKey && S().snapCm) {
        const step = S().snapCm / 100;
        nx = Math.round(nx / step) * step;
        ny = Math.round(ny / step) * step;
      }
      nx = Math.round(nx * 1000) / 1000;
      ny = Math.round(ny * 1000) / 1000;
      if (Math.abs(nx - item.xMeters) > 0.0005 || Math.abs(ny - item.yMeters) > 0.0005) drag.moved = true;
      store.change(() => {
        item.xMeters = nx;
        item.yMeters = ny;
      }, 'drag');
    } else if (drag.kind === 'opening') {
      const op = S().openings.find((o) => o.id === drag.id);
      const room = op && S().rooms.find((r) => r.id === op.roomId);
      if (!op || !room) return;
      const cur = drag.isHorizontal ? pt.x : pt.y;
      const span = drag.isHorizontal ? room.widthMeters : room.depthMeters;
      const maxOff = Math.max(0, span - op.widthMeters);
      let off = drag.startOffset + (cur - drag.startPointer);
      if (S().snapCm) off = Math.round(off / (S().snapCm / 100)) * (S().snapCm / 100);
      store.change(() => {
        op.offsetMeters = Math.min(Math.max(0, off), maxOff);
      }, 'opening-drag');
    } else if (drag.kind === 'photo') {
      const p = S().photo;
      if (!p) return;
      p.xM = drag.startX + (pt.x - drag.startPointerX);
      p.yM = drag.startY + (pt.y - drag.startPointerY);
      renderPhoto();
    }
  }

  function onPointerUp() {
    els.wallTooltip.classList.add('hidden');
    if (rotateDrag && !rotateDrag.moved) rotate(rotateDrag.id, 90);
    if (drag?.kind === 'furniture' && drag.moved) onChange('furniture-moved');
    drag = null;
    rotateDrag = null;
    if (roomDrag) {
      roomDrag = null;
      onChange('room-resized');
    }
    photoDrag = null;
  }

  function bind() {
    els.svg.addEventListener('pointerdown', (e) => {
      if (tapeMode) {
        const pt = screenToWorld(e.clientX, e.clientY);
        if (tapePoints.length >= 2) tapePoints = [];
        tapePoints.push(pt);
        if (tapePoints.length === 2) {
          const [a, b] = tapePoints;
          const len = Math.hypot(b.x - a.x, b.y - a.y);
          onMessage(`Maßband: ${len.toFixed(2).replace('.', ',')} m (${Math.round(len * 100)} cm)`, 'success');
          tapeCursor = null;
        }
        renderTape();
        return;
      }
      if (e.target.closest('[data-furniture-id]') || e.target.closest('.wall-handle') || e.target.closest('.room-hit') || e.target.closest('.opening')) return;
      onSelect(null, null);
    });
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    els.viewport.addEventListener(
      'wheel',
      (e) => {
        if (!e.ctrlKey && !e.metaKey) return;
        e.preventDefault();
        applyZoom(zoom + (e.deltaY < 0 ? 0.08 : -0.08));
      },
      { passive: false }
    );
    window.addEventListener('resize', () => {
      if (window.innerWidth < 1024) return;
      render();
    });
  }

  return {
    render,
    bind,
    applyZoom,
    fitToViewport,
    screenToWorld,
    rotate,
    getZoom: () => zoom,
    setTapeMode(on) {
      tapeMode = on;
      if (!on) {
        tapePoints = [];
        tapeCursor = null;
      }
      els.svg.style.cursor = on ? 'crosshair' : 'default';
      renderTape();
    },
    startPhotoDrag(clientX, clientY) {
      const p = S().photo;
      if (!p) return;
      const pt = screenToWorld(clientX, clientY);
      photoDrag = { startX: p.xM, startY: p.yM, startPointerX: pt.x, startPointerY: pt.y };
      drag = { kind: 'photo' };
    },
    get isDragging() {
      return !!drag;
    },
  };
}

export { livingArea };
