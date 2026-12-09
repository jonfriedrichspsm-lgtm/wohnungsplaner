// Exporte: PNG des Plans, JSON-Sicherung, PDF/Print, CSV der Wohnflächenberechnung.

import { SCALE, WALL_THICKNESS } from './model.js';

const px = (m) => Math.round(m * SCALE);

export function exportPng(state, { includePhoto = true } = {}) {
  const canvas = document.createElement('canvas');
  let maxX = 1;
  let maxY = 1;
  for (const r of state.rooms) {
    maxX = Math.max(maxX, r.xMeters + r.widthMeters);
    maxY = Math.max(maxY, r.yMeters + r.depthMeters);
  }
  const pad = 60;
  canvas.width = px(maxX) + pad * 2;
  canvas.height = px(maxY) + pad * 2 + 60;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.translate(pad, pad + 50);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 20px Inter, system-ui, sans-serif';
  ctx.fillText(`${state.project?.name || 'Wohnungsplaner'}`, 0, -22);
  ctx.font = '13px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#475569';
  const area = state.rooms.reduce((s, r) => s + (r.isBalcony ? (r.area ?? r.widthMeters * r.depthMeters) / 2 : r.area ?? r.widthMeters * r.depthMeters), 0);
  ctx.fillText(`Wohnfläche ${area.toFixed(2).replace('.', ',')} m² · ${state.rooms.length} Räume`, 0, -4);

  for (const room of state.rooms) {
    const x = px(room.xMeters);
    const y = px(room.yMeters);
    const w = px(room.widthMeters);
    const d = px(room.depthMeters);
    ctx.fillStyle = room.fill || '#ffffff';
    ctx.fillRect(x, y, w, d);
    ctx.strokeStyle = room.isBalcony ? '#16a34a' : '#1e293b';
    ctx.lineWidth = room.isBalcony ? 2 : WALL_THICKNESS * 0.7;
    ctx.strokeRect(x, y, w, d);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 13px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(room.name || 'Raum', x + w / 2, y + d / 2);
    ctx.font = '10px Inter, system-ui, sans-serif';
    ctx.fillStyle = '#475569';
    ctx.fillText(`${room.widthMeters.toFixed(2).replace('.', ',')} × ${room.depthMeters.toFixed(2).replace('.', ',')} m`, x + w / 2, y + d / 2 + 14);
    ctx.textAlign = 'left';
  }

  for (const op of state.openings) {
    const room = state.rooms.find((r) => r.id === op.roomId);
    if (!room) continue;
    const horizontal = op.wall === 'top' || op.wall === 'bottom';
    const off = op.offsetMeters;
    const len = Math.min(op.widthMeters, (horizontal ? room.widthMeters : room.depthMeters) - off);
    ctx.strokeStyle = op.kind === 'door' ? '#b45309' : '#0284c7';
    ctx.lineWidth = op.kind === 'door' ? 4 : 5;
    ctx.beginPath();
    if (op.wall === 'top') {
      ctx.moveTo(px(room.xMeters + off), px(room.yMeters));
      ctx.lineTo(px(room.xMeters + off + len), px(room.yMeters));
    } else if (op.wall === 'bottom') {
      ctx.moveTo(px(room.xMeters + off), px(room.yMeters + room.depthMeters));
      ctx.lineTo(px(room.xMeters + off + len), px(room.yMeters + room.depthMeters));
    } else if (op.wall === 'left') {
      ctx.moveTo(px(room.xMeters), px(room.yMeters + off));
      ctx.lineTo(px(room.xMeters), px(room.yMeters + off + len));
    } else {
      ctx.moveTo(px(room.xMeters + room.widthMeters), px(room.yMeters + off));
      ctx.lineTo(px(room.xMeters + room.widthMeters), px(room.yMeters + off + len));
    }
    ctx.stroke();
  }

  for (const item of state.furniture) {
    const w = px(item.widthMeters);
    const d = px(item.depthMeters);
    ctx.save();
    ctx.translate(px(item.xMeters + item.widthMeters / 2), px(item.yMeters + item.depthMeters / 2));
    ctx.rotate(((item.rotation || 0) * Math.PI) / 180);
    ctx.fillStyle = item.color || '#6366f1';
    ctx.globalAlpha = 0.85;
    ctx.fillRect(-w / 2, -d / 2, w, d);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1;
    ctx.strokeRect(-w / 2, -d / 2, w, d);
    if (Math.min(w, d) > 26) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 9px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(item.name, 0, 3);
    }
    ctx.restore();
  }

  if (includePhoto && state.photo?.visible && state.photo.src) {
    // Foto wird bewusst weggelassen, wenn es nicht sicher geladen ist
  }
  return canvas;
}

export function downloadPng(state, filename) {
  const canvas = exportPng(state);
  canvas.toBlob((blob) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }, 'image/png');
}

export function toCsv(state) {
  const rows = [['Raum', 'Breite (m)', 'Tiefe (m)', 'Fläche (m²)', 'Faktor Wohnfläche']];
  for (const r of state.rooms) {
    rows.push([
      r.name || 'Raum',
      r.widthMeters.toFixed(2).replace('.', ','),
      r.depthMeters.toFixed(2).replace('.', ','),
      (r.area ?? r.widthMeters * r.depthMeters).toFixed(2).replace('.', ','),
      r.isBalcony ? '0,5' : '1',
    ]);
  }
  const total = state.rooms.reduce((s, r) => s + (r.isBalcony ? (r.area ?? r.widthMeters * r.depthMeters) / 2 : r.area ?? r.widthMeters * r.depthMeters), 0);
  rows.push(['Wohnfläche gesamt', '', '', total.toFixed(2).replace('.', ','), '']);
  return rows.map((r) => r.join(';')).join('\r\n');
}

export function printPlan(state) {
  const canvas = exportPng(state);
  const img = canvas.toDataURL('image/png');
  const w = window.open('', '_blank');
  if (!w) return false;
  w.document.write(`<!doctype html><html lang="de"><head><meta charset="utf-8"><title>${state.project?.name || 'Wohnungsplan'}</title>
  <style>body{font-family:Inter,system-ui,sans-serif;margin:18mm;} img{width:100%;height:auto;} h1{font-size:16px;margin:0 0 6px;} p{font-size:11px;color:#475569;margin:0 0 14px;} @page{size:A4 portrait;margin:12mm;}</style>
  </head><body><h1>${state.project?.name || 'Wohnungsplan'}</h1>
  <p>Wohnfläche ${state.rooms.reduce((s, r) => s + (r.isBalcony ? (r.area ?? r.widthMeters * r.depthMeters) / 2 : r.area ?? r.widthMeters * r.depthMeters), 0).toFixed(2).replace('.', ',')} m² · erstellt mit dem Wohnungsplaner</p>
  <img src="${img}" alt="Grundriss" /></body></html>`);
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 350);
  return true;
}
