// Einstiegspunkt: verbindet Datenmodell, 2D-Plan, 3D-Modell, Seitenleiste und Assistent.

import './styles.css';
import { draftFromArea, livingArea, matchRoomId, roomArea, round3, fillForRoom, ROOM_FILLS, scaleRoomsToArea, planBounds } from './model.js';
import { createStore } from './moves.js';
import { createPlanView, fmtArea, fmtMeters } from './plan2d.js';
import { createView3D } from './view3d.js';
import { FURNITURE_CATALOG, makeFurniture, checkItem, roomOfItem } from './furniture.js';
import { detectFloorplan } from './floorplanDetect.js';
import { parseAreaTable, parseAreaCsv, parseTotalArea, sumRows } from './areaTable.js';
import * as storage from './storage.js';
import { downloadPng, printPlan, toCsv } from './export.js';

const $ = (id) => document.getElementById(id);
const els = {
  appTitle: $('app-title'),
  appArea: $('app-area'),
  appSub: $('app-sub'),
  status: $('status-banner'),
  statusMessage: $('status-message'),
  statusClose: $('status-close'),
  viewport: $('canvas-viewport'),
  stage: $('plan-stage'),
  svg: $('plan-svg'),
  layerRooms: $('layer-rooms'),
  layerSanitary: $('layer-sanitary'),
  layerClearances: $('layer-clearances'),
  layerOpenings: $('layer-openings'),
  layerDimensions: $('layer-dimensions'),
  layerTape: $('layer-tape'),
  layerFurniture: $('layer-furniture'),
  layerRotateHandles: $('layer-rotate-handles'),
  layerRoomHandles: $('layer-room-handles'),
  wallTooltip: $('wall-tooltip'),
  emptyHint: $('empty-hint'),
  emptyHintBtn: $('empty-hint-btn'),
  planPhoto: $('plan-photo'),
  zoomLabel: $('zoom-label'),
  zoomLabelMobile: $('m-zoom-label'),
  view3d: $('view3d'),
  canvas3d: $('canvas-3d'),
  sidebar: $('sidebar'),
  sidebarBackdrop: $('sidebar-backdrop'),
  mobileSelection: $('mobile-selection'),
  mobileSelName: $('mobile-sel-name'),
  // Objekt
  selectedEmpty: $('selected-empty'),
  selectedDetails: $('selected-details'),
  selColorDot: $('sel-color-dot'),
  selName: $('sel-name'),
  selMeta: $('sel-meta'),
  selBadge: $('sel-badge'),
  selFurnitureActions: $('sel-furniture-actions'),
  selOpeningControls: $('sel-opening-controls'),
  selOpeningWall: $('sel-opening-wall'),
  selOpeningWidth: $('sel-opening-width'),
  selOpeningOffset: $('sel-opening-offset'),
  selDoorSwingRow: $('sel-door-swing-row'),
  selRoomControls: $('sel-room-controls'),
  selRoomArea: $('sel-room-area'),
  selRoomW: $('sel-room-w'),
  selRoomD: $('sel-room-d'),
  selRoomX: $('sel-room-x'),
  selRoomY: $('sel-room-y'),
  selPosBox: $('sel-pos-box'),
  selRoomContext: $('sel-room-context'),
  selWarningBox: $('sel-warning-box'),
  selNameInput: $('sel-name-input'),
  selPosX: $('sel-pos-x'),
  selPosY: $('sel-pos-y'),
  selRotDeg: $('sel-rot-deg'),
  selHeight: $('sel-height'),
  selDimW: $('sel-dim-w'),
  selDimD: $('sel-dim-d'),
  placedCount: $('placed-furniture-count'),
  placedList: $('placed-furniture-list'),
  selClearancesList: $('sel-clearances-list'),
  // Katalog
  catalogList: $('catalog-list'),
  catalogSearch: $('catalog-search'),
  catalogFilter: $('catalog-filter'),
  catalogRoom: $('catalog-room'),
  // Räume
  areaList: $('area-list'),
  totalArea: $('total-area'),
  roomsEditor: $('rooms-editor-list'),
  openingsEditor: $('openings-editor-list'),
  // Setup-Tab
  photoControls: $('photo-controls'),
  photoHint: $('photo-hint'),
  photoOpacity: $('photo-opacity'),
  photoScale: $('photo-scale'),
  photoRotation: $('photo-rotation'),
  photoX: $('photo-x'),
  photoY: $('photo-y'),
  photoDragMode: $('photo-drag-mode'),
  photoInput: $('photo-input'),
  photoToggleWrap: $('photo-toggle-wrap'),
  togglePhoto: $('toggle-photo'),
  projectName: $('project-name'),
  projectTargetArea: $('project-target-area'),
  // Assistent
  setupModal: $('setup-modal'),
  setupClose: $('setup-close'),
  setupStep1: $('setup-step-1'),
  setupStep2: $('setup-step-2'),
  setupStep3: $('setup-step-3'),
  setupStepLabel: $('setup-step-label'),
  setupBack: $('setup-back'),
  setupNext: $('setup-next'),
  setupSample: $('setup-sample'),
  setupDrop: $('setup-drop'),
  setupPhotoInput: $('setup-photo-input'),
  setupCamera: $('setup-camera'),
  setupCameraInput: $('setup-camera-input'),
  setupPhotoImg: $('setup-photo-img'),
  setupPhotoEmpty: $('setup-photo-empty'),
  setupPhotoPreview: $('setup-photo-preview'),
  setupModeAuto: $('setup-mode-auto'),
  setupModeRooms: $('setup-mode-rooms'),
  setupModeArea: $('setup-mode-area'),
  setupAreaPanel: $('setup-area-panel'),
  setupRoomsPanel: $('setup-rooms-panel'),
  setupArea: $('setup-area'),
  setupBalcony: $('setup-balcony'),
  setupWc: $('setup-wc'),
  setupStorage: $('setup-storage'),
  setupName: $('setup-name'),
  setupRows: $('setup-rows'),
  setupAddRow: $('setup-add-row'),
  setupRoomsTotal: $('setup-rooms-total'),
  setupOcr: $('setup-ocr'),
  setupCsv: $('setup-csv'),
  setupOcrStatus: $('setup-ocr-status'),
  setupError: $('setup-error'),
  setupPreview: $('setup-preview'),
  setupPreviewMap: $('setup-preview-map'),
  setupStep3Title: $('setup-step3-title'),
  setupStep3Hint: $('setup-step3-hint'),
  setupStep3Note: $('setup-step3-note'),
  // Projekte
  projectsModal: $('projects-modal'),
  projectsList: $('projects-list'),
  // Toggles
  toggleDimensions: $('toggle-dimensions'),
  toggleClearances: $('toggle-clearances'),
  toggleSecondaryRooms: $('toggle-secondary-rooms'),
  toggleFurniture3d: $('toggle-furniture-3d'),
  toggleLabels3d: $('toggle-labels-3d'),
  selectWallHeight: $('select-wall-height'),
  snapStep: $('select-snap-step'),
  btnTape: $('btn-tool-tape'),
  btnUndo: $('btn-undo'),
  btnRedo: $('btn-redo'),
  btnView2d: $('btn-view-2d'),
  btnView3d: $('btn-view-3d'),
};

// ---------- Zustand ----------
const sample = buildSample();
const store = createStore({
  rooms: sample.rooms,
  openings: sample.openings,
  furniture: sample.furniture,
  project: sample.project,
  photo: null,
});
const state = store.state;

let view3d = null;
let currentProjectId = null;
let saveTimer = null;

// ---------- Meldungen ----------
let statusTimer = null;
function message(text, tone = 'info') {
  if (!els.status) return;
  els.statusMessage.textContent = text;
  els.status.className = `status ${tone === 'info' ? '' : tone}`;
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => els.status.classList.add('hidden'), 6000);
}
els.statusClose?.addEventListener('click', () => els.status.classList.add('hidden'));

// ---------- Beispielwohnung ----------
function buildSample() {
  const rooms = [
    { id: 'living', name: 'Wohnen', xMeters: 1.4, yMeters: 9.3, widthMeters: 4.0, depthMeters: 5.4, primary: true },
    { id: 'bedroom', name: 'Schlafen', xMeters: 1.4, yMeters: 2.35, widthMeters: 4.0, depthMeters: 3.9, primary: true },
    { id: 'hall', name: 'Flur', xMeters: 3.4, yMeters: 6.25, widthMeters: 2.0, depthMeters: 3.05 },
    { id: 'bath', name: 'Bad', xMeters: 1.4, yMeters: 6.25, widthMeters: 2.0, depthMeters: 3.05 },
    { id: 'kitchen', name: 'Küche', xMeters: 5.4, yMeters: 2.35, widthMeters: 2.5, depthMeters: 2.4 },
    { id: 'wc', name: 'WC', xMeters: 5.4, yMeters: 4.75, widthMeters: 1.15, depthMeters: 1.5 },
    { id: 'store', name: 'Abstell', xMeters: 5.4, yMeters: 6.25, widthMeters: 1.15, depthMeters: 0.9 },
    { id: 'balcony', name: 'Balkon', xMeters: 1.4, yMeters: 14.7, widthMeters: 4.4, depthMeters: 1.5, isBalcony: true },
  ].map((r) => ({ ...r, area: roomArea(r), fill: fillForRoom(r) }));

  const openings = [
    { id: 'op1', roomId: 'bedroom', kind: 'window', wall: 'top', offsetMeters: 0.85, widthMeters: 1.75, swingInside: true, hingeLeft: true },
    { id: 'op2', roomId: 'bedroom', kind: 'door', wall: 'bottom', offsetMeters: 2.25, widthMeters: 0.9, swingInside: true, hingeLeft: false },
    { id: 'op3', roomId: 'living', kind: 'door', wall: 'top', offsetMeters: 0.7, widthMeters: 0.9, swingInside: true, hingeLeft: false },
    { id: 'op4', roomId: 'living', kind: 'window', wall: 'bottom', offsetMeters: 0.7, widthMeters: 2.6, swingInside: true, hingeLeft: false },
    { id: 'op5', roomId: 'living', kind: 'window', wall: 'left', offsetMeters: 1.2, widthMeters: 1.8, swingInside: true, hingeLeft: true },
    { id: 'op6', roomId: 'hall', kind: 'door', wall: 'bottom', offsetMeters: 0.95, widthMeters: 0.95, swingInside: true, hingeLeft: true },
    { id: 'op7', roomId: 'bath', kind: 'door', wall: 'right', offsetMeters: 0.8, widthMeters: 0.8, swingInside: true, hingeLeft: false },
    { id: 'op8', roomId: 'kitchen', kind: 'window', wall: 'top', offsetMeters: 0.35, widthMeters: 1.5, swingInside: true, hingeLeft: true },
    { id: 'op9', roomId: 'kitchen', kind: 'door', wall: 'bottom', offsetMeters: 0.25, widthMeters: 0.8, swingInside: true, hingeLeft: true },
    { id: 'op10', roomId: 'wc', kind: 'door', wall: 'left', offsetMeters: 0.45, widthMeters: 0.7, swingInside: true, hingeLeft: true },
  ];

  const find = (id) => rooms.find((r) => r.id === id);
  const put = (catId, roomId, x, y, rotation = 0) => {
    const cat = FURNITURE_CATALOG.find((c) => c.id === catId);
    const room = find(roomId);
    const item = makeFurniture(cat, room, 5);
    return { ...item, xMeters: x, yMeters: y, rotation };
  };
  const furniture = [
    put('cat-bed-180', 'bedroom', 2.6, 2.6),
    put('cat-wardrobe-250', 'bedroom', 1.5, 5.6),
    put('cat-nightstand', 'bedroom', 2.1, 2.5),
    put('cat-sofa-3er', 'living', 1.6, 12.6),
    put('cat-coffee-table', 'living', 2.1, 11.5),
    put('cat-tv-board', 'living', 1.7, 9.6),
    put('cat-dining-table', 'living', 3.0, 10.6),
    put('cat-kitchen-row', 'kitchen', 5.5, 2.5),
    put('cat-fridge', 'kitchen', 7.3, 2.5),
    put('cat-shoe-rack', 'hall', 3.5, 6.4),
    put('cat-balcony-table', 'balcony', 2.2, 14.9),
    put('cat-balcony-lounger', 'balcony', 4.0, 14.9),
  ];
  return { rooms, openings, furniture, project: { name: 'Beispielwohnung · 3-Zimmer mit Balkon', area: livingArea(rooms), source: 'beispiel' } };
}

// ---------- Plan & 3D ----------
const plan = createPlanView({
  store,
  els,
  onChange: (reason) => {
    if (reason === 'room-resized' || reason === 'furniture-moved') renderSidebar();
    scheduleSave();
    if (state.viewMode === '3d') view3d?.build(state);
  },
  onSelect: (kind, id, opts) => selectEntity(kind, id, opts),
  onMessage: (text, tone) => message(text, tone),
});
plan.bind();

function ensureView3D() {
  if (!view3d) {
    view3d = createView3D(els.canvas3d);
    view3d.setWallHeight(els.selectWallHeight.value);
    view3d.setShowFurniture(els.toggleFurniture3d.checked);
    view3d.setShowLabels(els.toggleLabels3d.checked);
  }
  return view3d;
}

function setViewMode(mode) {
  state.viewMode = mode;
  const is3d = mode === '3d';
  els.view3d.classList.toggle('hidden', !is3d);
  els.viewport.classList.toggle('hidden', is3d);
  els.btnView2d.classList.toggle('is-active', !is3d);
  els.btnView3d.classList.toggle('is-active', is3d);
  els.btnView2d.setAttribute('aria-selected', String(!is3d));
  els.btnView3d.setAttribute('aria-selected', String(is3d));
  if (is3d) {
    const v = ensureView3D();
    v.setWallHeight(els.selectWallHeight.value);
    v.build(state);
    v.start();
  } else {
    view3d?.stop();
    plan.render();
  }
}

// ---------- Auswahl ----------
function selectEntity(kind, id, options = {}) {
  state.selected = kind && id ? { kind, id } : null;
  if (state.selected && options.switchTab !== false) switchTab('selected');
  plan.render();
  renderSidebar();
  syncMobileSelection();
  if (isMobile() && state.selected) openSidebar();
}

function isMobile() {
  return window.innerWidth < 1024;
}

function openSidebar() {
  els.sidebar.classList.add('is-open');
  els.sidebarBackdrop.classList.remove('hidden');
}
function closeSidebar() {
  els.sidebar.classList.remove('is-open');
  els.sidebarBackdrop.classList.add('hidden');
}

function syncMobileSelection() {
  const sel = state.selected;
  if (!sel) {
    els.mobileSelection.classList.add('hidden');
    return;
  }
  els.mobileSelection.classList.remove('hidden');
  let name = 'Auswahl';
  if (sel.kind === 'furniture') name = state.furniture.find((f) => f.id === sel.id)?.name || name;
  else if (sel.kind === 'room') name = state.rooms.find((r) => r.id === sel.id)?.name || name;
  else if (sel.kind === 'opening') {
    const op = state.openings.find((o) => o.id === sel.id);
    name = op ? `${op.kind === 'door' ? 'Tür' : 'Fenster'} · ${state.rooms.find((r) => r.id === op.roomId)?.name || ''}` : name;
  }
  els.mobileSelName.textContent = name;
  $('m-btn-rotate').style.visibility = sel.kind === 'furniture' ? 'visible' : 'hidden';
}

function switchTab(name) {
  document.querySelectorAll('.sidebar-tab').forEach((btn) => btn.classList.toggle('is-active', btn.dataset.tab === name));
  document.querySelectorAll('.tab-panel').forEach((panel) => panel.classList.toggle('hidden', panel.id !== `tab-${name}`));
  if (name === 'catalog') renderCatalog();
  if (name === 'rooms') renderRoomsTab();
  if (name === 'setup') syncPhotoControls();
}

// ---------- Kopfzeile ----------
function renderHeader() {
  els.appTitle.textContent = state.project?.name || 'Wohnungsplaner';
  els.appArea.textContent = fmtArea(livingArea(state.rooms));
  document.title = `${state.project?.name || 'Wohnungsplaner'} · Wohnungsplaner`;
}

// ---------- Seitenleiste ----------
function renderSidebar() {
  renderHeader();
  renderInspector();
  renderRoomsTab();
  syncPhotoControls();
  els.btnUndo.disabled = !store.canUndo();
  els.btnRedo.disabled = !store.canRedo();
}

function renderInspector() {
  const sel = state.selected;
  els.selectedEmpty.classList.toggle('hidden', !!sel);
  els.selectedDetails.classList.toggle('hidden', !sel);
  if (!sel) return;

  const isFurniture = sel.kind === 'furniture';
  const isRoom = sel.kind === 'room';
  const isOpening = sel.kind === 'opening';
  els.selFurnitureActions.classList.toggle('hidden', !isFurniture);
  els.selOpeningControls.classList.toggle('hidden', !isOpening);
  els.selRoomControls.classList.toggle('hidden', !isRoom);
  els.selPosBox.classList.toggle('hidden', !isFurniture);

  if (isFurniture) {
    const item = state.furniture.find((f) => f.id === sel.id);
    if (!item) return;
    const { room, issues } = checkItem(item, state.rooms, state.furniture, state.openings);
    els.selColorDot.style.background = item.color;
    els.selName.textContent = item.name;
    els.selBadge.textContent = item.type || 'Möbel';
    els.selMeta.textContent = `${fmtMeters(item.widthMeters)} × ${fmtMeters(item.depthMeters)} · ${Math.round(item.rotation || 0)}°`;
    els.selNameInput.value = item.name;
    els.selPosX.value = Math.round(item.xMeters * 100);
    els.selPosY.value = Math.round(item.yMeters * 100);
    els.selRotDeg.value = Math.round(item.rotation || 0);
    els.selHeight.value = (item.heightMeters || 0.75).toFixed(2);
    els.selDimW.value = item.widthMeters.toFixed(2);
    els.selDimD.value = item.depthMeters.toFixed(2);
    els.selRoomContext.textContent = room ? `in ${room.name}` : 'außerhalb der Räume';
    const warn = issues.filter((i) => i.level === 'warn');
    els.selWarningBox.classList.toggle('hidden', !warn.length);
    els.selWarningBox.textContent = warn.map((i) => i.text).join(' · ');
    els.placedCount.textContent = `${state.furniture.length} Stück`;
    els.placedList.innerHTML = '';
    for (const f of state.furniture) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `list-row${f.id === item.id ? ' is-selected' : ''}`;
      btn.innerHTML = `<span class="row-main"><span class="mini" style="background:${f.color}"></span><span>${f.name}</span></span><span class="row-side">${fmtMeters(f.widthMeters)}×${fmtMeters(f.depthMeters)}</span>`;
      btn.addEventListener('click', () => selectEntity('furniture', f.id, { switchTab: false }));
      els.placedList.appendChild(btn);
    }
    els.selClearancesList.innerHTML = issues.length
      ? issues.map((i) => `<div class="small" style="color:${i.level === 'warn' ? '#be123c' : '#92400e'}">• ${i.text}</div>`).join('')
      : '<div class="small" style="color:#047857">• Passt, keine Konflikte</div>';
    return;
  }

  if (isRoom) {
    const room = state.rooms.find((r) => r.id === sel.id);
    if (!room) return;
    els.selColorDot.style.background = room.fill || '#fff';
    els.selName.textContent = room.name;
    els.selBadge.textContent = room.isBalcony ? 'Balkon' : 'Raum';
    els.selMeta.textContent = `${fmtMeters(room.widthMeters)} × ${fmtMeters(room.depthMeters)}`;
    els.selRoomArea.textContent = fmtArea(room.area ?? room.widthMeters * room.depthMeters);
    els.selRoomW.value = room.widthMeters.toFixed(2);
    els.selRoomD.value = room.depthMeters.toFixed(2);
    els.selRoomX.value = Math.round(room.xMeters * 100);
    els.selRoomY.value = Math.round(room.yMeters * 100);
    return;
  }

  if (isOpening) {
    const op = state.openings.find((o) => o.id === sel.id);
    if (!op) return;
    const room = state.rooms.find((r) => r.id === op.roomId);
    els.selColorDot.style.background = op.kind === 'door' ? '#b45309' : '#0284c7';
    els.selName.textContent = op.kind === 'door' ? 'Tür' : 'Fenster';
    els.selBadge.textContent = op.kind === 'door' ? 'Tür' : 'Fenster';
    els.selMeta.textContent = `${room?.name || 'Raum'} · ${Math.round(op.widthMeters * 100)} cm`;
    els.selOpeningWall.value = op.wall;
    els.selOpeningWidth.value = Math.round(op.widthMeters * 100);
    els.selOpeningOffset.value = Math.round(op.offsetMeters * 100);
    els.selDoorSwingRow.classList.toggle('hidden', op.kind !== 'door');
    $('btn-swing-inside').classList.toggle('is-active', op.swingInside !== false);
    $('btn-swing-outside').classList.toggle('is-active', op.swingInside === false);
    $('btn-hinge-left').classList.toggle('is-active', op.hingeLeft !== false);
    $('btn-hinge-right').classList.toggle('is-active', op.hingeLeft === false);
  }
}

function renderRoomsTab() {
  const total = livingArea(state.rooms);
  els.totalArea.textContent = fmtArea(total);
  els.areaList.innerHTML = '';
  const sorted = [...state.rooms].sort((a, b) => (a.isBalcony ? 1 : 0) - (b.isBalcony ? 1 : 0));
  for (const room of sorted) {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = `list-row${state.selected?.kind === 'room' && state.selected.id === room.id ? ' is-selected' : ''}`;
    row.innerHTML = `<span class="row-main"><span class="mini" style="background:${room.fill || '#fff'}"></span><span>${room.name}${room.isBalcony ? ' (½)' : ''}</span></span><span class="row-side">${fmtArea(room.area ?? room.widthMeters * room.depthMeters)}</span>`;
    row.addEventListener('click', () => selectEntity('room', room.id, { switchTab: false }));
    els.areaList.appendChild(row);
  }
  const sum = document.createElement('div');
  sum.className = 'list-row';
  sum.style.cursor = 'default';
  sum.innerHTML = `<span class="strong">Wohnfläche (WoFlV)</span><span class="strong">${fmtArea(total)}</span>`;
  els.areaList.appendChild(sum);

  els.roomsEditor.innerHTML = '';
  for (const room of state.rooms) {
    const card = document.createElement('div');
    card.className = 'subcard';
    card.innerHTML = `
      <div class="row-between">
        <span class="strong small">${room.name}</span>
        <span class="small muted">${fmtArea(room.area ?? room.widthMeters * room.depthMeters)}</span>
      </div>
      <div class="grid2">
        <label class="lbl">Breite (m)<input data-room="${room.id}" data-dim="width" type="number" step="0.01" min="0.6" value="${room.widthMeters.toFixed(2)}"></label>
        <label class="lbl">Tiefe (m)<input data-room="${room.id}" data-dim="depth" type="number" step="0.01" min="0.6" value="${room.depthMeters.toFixed(2)}"></label>
      </div>`;
    els.roomsEditor.appendChild(card);
  }
  els.roomsEditor.querySelectorAll('input[data-room]').forEach((inp) => {
    inp.addEventListener('change', () => {
      const room = state.rooms.find((r) => r.id === inp.dataset.room);
      const val = parseFloat(inp.value);
      if (!room || !Number.isFinite(val) || val < 0.6) return;
      store.change(() => {
        if (inp.dataset.dim === 'width') store.setWallPosition(room, 'right', room.xMeters + val);
        else store.setWallPosition(room, 'bottom', room.yMeters + val);
      }, 'room-dim');
      plan.render();
      renderSidebar();
    });
  });

  els.openingsEditor.innerHTML = '';
  for (const op of state.openings) {
    const room = state.rooms.find((r) => r.id === op.roomId);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `list-row${state.selected?.kind === 'opening' && state.selected.id === op.id ? ' is-selected' : ''}`;
    btn.innerHTML = `<span class="row-main"><span>${op.kind === 'door' ? '🚪' : '🪟'}</span><span>${room?.name || 'Raum'}</span></span><span class="row-side">${Math.round(op.widthMeters * 100)} cm</span>`;
    btn.addEventListener('click', () => selectEntity('opening', op.id, { switchTab: false }));
    els.openingsEditor.appendChild(btn);
  }
}

function renderCatalog() {
  const filter = els.catalogFilter.querySelector('.chip.is-active')?.dataset.filter || 'alle';
  const q = els.catalogSearch.value.trim().toLowerCase();
  els.catalogList.innerHTML = '';
  for (const cat of FURNITURE_CATALOG) {
    if (filter !== 'alle' && cat.type !== filter) continue;
    if (q && !`${cat.name} ${cat.type}`.toLowerCase().includes(q)) continue;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cat-item';
    btn.innerHTML = `<span style="display:flex;align-items:center;gap:8px;min-width:0">
        <span class="cat-icon" style="background:${cat.color}">${cat.icon}</span>
        <span style="min-width:0"><span class="cat-name" style="display:block">${cat.name}</span>
        <span class="cat-meta">${cat.type} · ${Math.round(cat.widthMeters * 100)} × ${Math.round(cat.depthMeters * 100)} cm</span></span>
      </span><span class="badge">+ Einfügen</span>`;
    btn.addEventListener('click', () => addFurniture(cat));
    els.catalogList.appendChild(btn);
  }
  els.catalogRoom.innerHTML = '';
  for (const room of state.rooms) {
    const opt = document.createElement('option');
    opt.value = room.id;
    opt.textContent = `${room.name} (${fmtArea(room.area ?? room.widthMeters * room.depthMeters)})`;
    els.catalogRoom.appendChild(opt);
  }
}

function addFurniture(cat) {
  const roomId = els.catalogRoom.value || state.rooms[0]?.id;
  const room = state.rooms.find((r) => r.id === roomId) || state.rooms[0];
  if (!room) {
    message('Zuerst einen Grundriss anlegen.', 'warn');
    return;
  }
  const item = makeFurniture(cat, room, state.snapCm);
  store.change((s) => {
    s.furniture.push(item);
  }, 'furniture-add');
  state.selected = { kind: 'furniture', id: item.id };
  switchTab('selected');
  plan.render();
  renderSidebar();
  syncMobileSelection();
  message(`„${item.name}“ eingefügt.`, 'success');
  if (state.viewMode === '3d') view3d?.build(state);
}

// ---------- Foto-Unterlage ----------
function renderPhotoUnderlay() {
  plan.render();
  syncPhotoControls();
}

function syncPhotoControls() {
  const p = state.photo;
  els.photoControls.classList.toggle('hidden', !p);
  $('btn-photo-remove').classList.toggle('hidden', !p);
  els.photoToggleWrap.classList.toggle('hidden', !p);
  if (els.togglePhoto) els.togglePhoto.checked = !!(p && p.visible);
  els.photoHint.textContent = p
    ? 'Das Foto liegt halbtransparent unter dem Plan – Deckkraft, Größe und Lage sind einstellbar.'
    : 'Kein Foto hinterlegt. Der Plan stammt aus den Quadratmetern oder aus den erkannten Räumen.';
  if (!p) return;
  els.photoOpacity.value = Math.round((p.opacity ?? 0.45) * 100);
  els.photoScale.value = Math.round(((p.scale || p.baseScale) / (p.baseScale || p.scale || 1)) * 100);
  els.photoRotation.value = Math.round(p.rotation || 0);
  els.photoX.value = Math.round(p.xM * 100);
  els.photoY.value = Math.round(p.yM * 100);
}

/** Erste Seite einer PDF-Datei als Bild – damit Scans aus dem Exposé direkt nutzbar sind. */
async function pdfFirstPage(file) {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjs.getDocument({ data }).promise;
  const page = await pdf.getPage(1);
  const viewport = page.getViewport({ scale: 2 });
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: ctx, viewport }).promise;
  const src = canvas.toDataURL('image/jpeg', 0.85);
  return { src, wPx: canvas.width, hPx: canvas.height, isPdf: true };
}

async function fileToDataUrl(file, maxSide = 1800) {
  if (String(file.type) === 'application/pdf') {
    return pdfFirstPage(file);
  }
  const dataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(dataUrl);
  const k = Math.min(1, maxSide / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * k));
  const h = Math.max(1, Math.round(img.height * k));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  let src = canvas.toDataURL('image/jpeg', 0.78);
  if (src.length > 2_400_000) src = canvas.toDataURL('image/jpeg', 0.6);
  return { src, wPx: w, hPx: h };
}

const readFileAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error('Datei konnte nicht gelesen werden'));
    r.readAsDataURL(file);
  });

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Bild konnte nicht gelesen werden'));
    img.src = src;
  });

function setPhotoFromDataUrl(src, wPx, hPx) {
  const b = planBounds(state.rooms.length ? state.rooms : [{ xMeters: 0, yMeters: 0, widthMeters: 8, depthMeters: 6 }]);
  const baseScale = ((Math.max(b.width, 2) + 1) * 100) / Math.max(1, wPx);
  state.photo = { src, wPx, hPx, baseScale, scale: baseScale, rotation: 0, opacity: 0.45, visible: true, xM: b.x - 0.3, yM: b.y - 0.3 };
  renderPhotoUnderlay();
}

// ---------- Speichern ----------
function payload() {
  return {
    id: currentProjectId,
    rooms: state.rooms,
    openings: state.openings,
    furniture: state.furniture,
    project: state.project,
    photo: state.photo,
  };
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => storage.saveCurrent(payload()), 700);
}

function saveNow() {
  const p = payload();
  if (!p.id) p.id = `w-${Date.now().toString(36)}`;
  currentProjectId = p.id;
  storage.saveCurrent(p);
  storage.saveProject({ ...p, createdAt: p.createdAt || new Date().toISOString() });
  message('Wohnung gespeichert.', 'success');
  renderProjects();
}

function loadPlan(planData, { keepFurniture = false } = {}) {
  store.load(planData, { keepFurniture });
  currentProjectId = planData.project?.id || null;
  plan.render();
  renderSidebar();
  renderCatalog();
  plan.fitToViewport();
  if (state.viewMode === '3d') view3d?.build(state);
  scheduleSave();
}

// ---------- Assistent ----------
const setup = {
  step: 1,
  mode: 'auto',
  photo: null,
  rows: [],
  detection: null,
  ocrBusy: false,
};

function setupInputs() {
  return {
    area: parseFloat(els.setupArea.value),
    hasBalcony: els.setupBalcony.checked,
    hasWc: els.setupWc.checked,
    hasStorage: els.setupStorage.checked,
    name: els.setupName.value.trim(),
  };
}

function openSetup() {
  setup.step = 1;
  if (!setup.rows.length) setup.rows = defaultRows();
  renderSetupRows();
  els.setupModal.classList.remove('hidden');
  els.setupClose.classList.remove('hidden');
  renderSetupStep();
  if (!setup.photo && state.photo) {
    setup.photo = { src: state.photo.src, wPx: state.photo.wPx, hPx: state.photo.hPx };
  }
  renderSetupPhotoPreview();
}

function closeSetup() {
  els.setupModal.classList.add('hidden');
}

function defaultRows() {
  return [
    { name: 'Wohnen', w: '', d: '', area: '' },
    { name: 'Schlafen', w: '', d: '', area: '' },
    { name: 'Küche', w: '', d: '', area: '' },
    { name: 'Bad', w: '', d: '', area: '' },
    { name: 'Flur', w: '', d: '', area: '' },
  ];
}

function renderSetupStep() {
  [1, 2, 3].forEach((i) => {
    $(`setup-step-${i}`).classList.toggle('hidden', i !== setup.step);
    document.querySelector(`[data-step-dot="${i}"]`)?.classList.toggle('is-active', i === setup.step);
    document.querySelector(`[data-step-dot="${i}"]`)?.classList.toggle('is-done', i < setup.step);
  });
  els.setupStepLabel.textContent = `Schritt ${setup.step} von 3`;
  els.setupBack.classList.toggle('invisible', setup.step === 1);
  els.setupNext.textContent = setup.step === 3 ? 'Übernehmen' : 'Weiter';
  if (setup.step === 3) renderSetupPreview();
}

function setSetupMode(mode) {
  setup.mode = mode;
  els.setupModeAuto.classList.toggle('is-active', mode === 'auto');
  els.setupModeRooms.classList.toggle('is-active', mode === 'rooms');
  els.setupModeArea.classList.toggle('is-active', mode === 'area');
  els.setupAreaPanel.classList.toggle('hidden', mode === 'rooms');
  els.setupRoomsPanel.classList.toggle('hidden', mode !== 'rooms');
  if (mode === 'rooms') {
    els.setupStep3Title.textContent = '3. Räume prüfen';
    els.setupStep3Hint.textContent = 'Aus den eingetragenen Maßen wird ein rechteckiger Entwurf gebaut – jede Wand bleibt verschiebbar.';
    els.setupStep3Note.textContent = 'Die Summe ist die Wohnfläche laut Wohnflächenberechnung; Balkon zählt zur Hälfte.';
  } else if (mode === 'area') {
    els.setupStep3Title.textContent = '3. Entwurf prüfen';
    els.setupStep3Hint.textContent = 'Die Wohnfläche wird auf sinnvolle Raumanteile verteilt. Danach Wände ziehen und Möbel setzen.';
    els.setupStep3Note.textContent = 'Der Entwurf ist ein Vorschlag – jede Wand ist frei veränderbar.';
  } else {
    els.setupStep3Title.textContent = '3. Erkennung prüfen';
    els.setupStep3Hint.textContent = 'Räume, Türen und Fenster werden aus dem Foto gelesen und auf die Quadratmeter skaliert.';
    els.setupStep3Note.textContent = 'Bitte Räume und Öffnungen kurz gegenprüfen – alles bleibt danach frei anpassbar.';
  }
  renderSetupStep();
}

function renderSetupPhotoPreview() {
  const has = !!setup.photo;
  els.setupPhotoEmpty.classList.toggle('hidden', has);
  els.setupPhotoPreview.classList.toggle('hidden', !has);
  if (has) els.setupPhotoImg.src = setup.photo.src;
}

function renderSetupRows() {
  els.setupRows.innerHTML = '';
  setup.rows.forEach((row, idx) => {
    const el = document.createElement('div');
    el.className = 'setup-row';
    el.innerHTML = `
      <input data-row="${idx}" data-f="name" type="text" value="${escapeAttr(row.name)}" placeholder="Raum">
      <input data-row="${idx}" data-f="w" type="number" step="0.01" min="0" value="${row.w}" placeholder="–">
      <input data-row="${idx}" data-f="d" type="number" step="0.01" min="0" value="${row.d}" placeholder="–">
      <input data-row="${idx}" data-f="area" type="number" step="0.01" min="0" value="${row.area}" placeholder="–">
      <button class="row-del" data-remove="${idx}" type="button" title="Zeile entfernen">✕</button>`;
    els.setupRows.appendChild(el);
  });
  els.setupRows.querySelectorAll('input[data-f]').forEach((inp) => {
    inp.addEventListener('input', () => {
      const row = setup.rows[Number(inp.dataset.row)];
      const field = inp.dataset.f;
      row[field] = inp.value;
      if ((field === 'w' || field === 'd') && !row.areaTouched) {
        const w = parseFloat(String(row.w).replace(',', '.'));
        const d = parseFloat(String(row.d).replace(',', '.'));
        if (w > 0 && d > 0) {
          row.area = (Math.round(w * d * 100) / 100).toFixed(2);
          const areaInput = els.setupRows.querySelector(`input[data-row="${inp.dataset.row}"][data-f="area"]`);
          if (areaInput) areaInput.value = row.area;
        }
      }
      if (field === 'area') row.areaTouched = true;
      updateSetupTotal();
    });
  });
  els.setupRows.querySelectorAll('button[data-remove]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setup.rows.splice(Number(btn.dataset.remove), 1);
      renderSetupRows();
    });
  });
  updateSetupTotal();
}

function escapeAttr(v) {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

function updateSetupTotal() {
  const rows = setup.rows.filter((r) => String(r.name || '').trim() && rowAreaValue(r) > 0);
  els.setupRoomsTotal.textContent = fmtArea(sumRows(rows));
}

function rowAreaValue(row) {
  const a = parseFloat(String(row.area).replace(',', '.'));
  if (Number.isFinite(a) && a > 0) return a;
  const w = parseFloat(String(row.w).replace(',', '.'));
  const d = parseFloat(String(row.d).replace(',', '.'));
  return Number.isFinite(w) && Number.isFinite(d) ? Math.round(w * d * 100) / 100 : 0;
}

function setOcrStatus(text, tone = 'info') {
  els.setupOcrStatus.classList.toggle('hidden', !text);
  els.setupOcrStatus.textContent = text || '';
  els.setupOcrStatus.style.color = tone === 'error' ? '#be123c' : tone === 'ok' ? '#047857' : '#64748b';
}

async function runOcr() {
  if (setup.ocrBusy) return;
  if (!setup.photo) {
    setOcrStatus('Bitte zuerst ein Foto wählen.', 'error');
    return;
  }
  setup.ocrBusy = true;
  setOcrStatus('Lese Texterkennung … 0 %');
  try {
    const mod = await import('tesseract.js');
    const Tesseract = mod.default || mod;
    const worker = await Tesseract.createWorker('deu', 1, {
      logger: (m) => {
        if (m?.status === 'recognizing text') setOcrStatus(`Erkenne Text … ${Math.round(m.progress * 100)} %`);
      },
    });
    const { data } = await worker.recognize(setup.photo.src);
    await worker.terminate();
    const parsed = parseAreaTable(data?.text || '');
    const total = parseTotalArea(data?.text || '');
    if (total && !els.setupArea.value) els.setupArea.value = total.toFixed(2);
    if (!parsed.length) {
      setOcrStatus(total ? `Gesamtfläche ${total.toFixed(2)} m² erkannt, aber keine Raumzeilen. Bitte von Hand eintragen.` : 'Keine Zahlen erkannt – bitte die Werte von Hand eintragen.', 'error');
      return;
    }
    const used = new Set();
    for (const entry of parsed) {
      const norm = entry.name.toLowerCase().replace(/[^a-zäöüß]/g, '');
      let idx = setup.rows.findIndex((r, i) => !used.has(i) && rowAreaValue(r) === 0 && matchRoomId(r.name) === matchRoomId(entry.name));
      if (idx < 0) idx = setup.rows.findIndex((r, i) => !used.has(i) && matchRoomId(r.name) === matchRoomId(entry.name));
      if (idx < 0) {
        setup.rows.push({ name: entry.name, w: '', d: '', area: '' });
        idx = setup.rows.length - 1;
      }
      used.add(idx);
      setup.rows[idx].w = String(entry.w);
      setup.rows[idx].d = String(entry.d);
      setup.rows[idx].area = entry.area.toFixed(2);
      setup.rows[idx].areaTouched = true;
    }
    setSetupMode('rooms');
    renderSetupRows();
    setOcrStatus(`${parsed.length} Raumzeilen erkannt – bitte kurz prüfen.`, 'ok');
  } catch (err) {
    setOcrStatus('Texterkennung nicht möglich (offline?). Bitte die Zahlen von Hand eintragen.', 'error');
  } finally {
    setup.ocrBusy = false;
  }
}

async function runDetection(photo, targetArea) {
  const img = await loadImage(photo.src);
  return detectFloorplan(img, targetArea);
}

function renderSetupPreview() {
  els.setupPreview.innerHTML = '';
  els.setupPreviewMap.innerHTML = '';
  let rooms = [];
  let sum = 0;
  if (setup.mode === 'rooms') {
    const rows = setup.rows.filter((r) => String(r.name || '').trim() && rowAreaValue(r) > 0);
    for (const row of rows) {
      const div = document.createElement('div');
      const w = parseFloat(String(row.w).replace(',', '.'));
      const d = parseFloat(String(row.d).replace(',', '.'));
      div.innerHTML = `<span>${escapeAttr(row.name)}</span><span class="muted">${Number.isFinite(w) && Number.isFinite(d) ? `${w.toFixed(2).replace('.', ',')} × ${d.toFixed(2).replace('.', ',')} m · ` : ''}${fmtArea(rowAreaValue(row))}</span>`;
      els.setupPreview.appendChild(div);
    }
    sum = sumRows(rows);
    rooms = rows.map((r) => ({ name: r.name, area: rowAreaValue(r) }));
  } else if (setup.mode === 'auto' && setup.detection?.ok) {
    const det = setup.detection;
    for (const r of det.rooms) {
      const div = document.createElement('div');
      div.innerHTML = `<span>${escapeAttr(r.name)}${r.isBalcony ? ' (½)' : ''}</span><span class="muted">${r.widthMeters.toFixed(2).replace('.', ',')} × ${r.depthMeters.toFixed(2).replace('.', ',')} m · ${fmtArea(r.area)}</span>`;
      els.setupPreview.appendChild(div);
    }
    sum = det.area;
    rooms = det.rooms;
    for (const note of det.notes) {
      const p = document.createElement('div');
      p.className = 'small muted';
      p.style.padding = '6px 10px';
      p.textContent = note;
      els.setupPreview.appendChild(p);
    }
  } else {
    const inp = setupInputs();
    const draft = draftFromArea(inp.area, inp);
    for (const r of draft.rooms) {
      const div = document.createElement('div');
      div.innerHTML = `<span>${r.name}${r.isBalcony ? ' (½)' : ''}</span><span class="muted">${r.widthMeters.toFixed(2).replace('.', ',')} × ${r.depthMeters.toFixed(2).replace('.', ',')} m · ${fmtArea(r.area)}</span>`;
      els.setupPreview.appendChild(div);
    }
    sum = livingArea(draft.rooms);
    rooms = draft.rooms;
  }
  const totalDiv = document.createElement('div');
  totalDiv.className = 'sum';
  totalDiv.innerHTML = `<span>Wohnfläche</span><span>${fmtArea(sum)}</span>`;
  els.setupPreview.appendChild(totalDiv);

  // Vorschau-Karte
  if (rooms.length) {
    const w = 240;
    const h = 170;
    const sx = Math.max(...rooms.map((r) => (r.xMeters ?? 0) + (r.widthMeters ?? 3))) || 8;
    const sy = Math.max(...rooms.map((r) => (r.yMeters ?? 0) + (r.depthMeters ?? 3))) || 6;
    const k = Math.min(w / sx, h / sy) * 0.9;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    let x = 10;
    if (setup.mode === 'rooms') {
      rooms.forEach((r, i) => {
        const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        rect.setAttribute('x', String(x));
        rect.setAttribute('y', '40');
        rect.setAttribute('width', String(Math.max(16, (r.area / Math.max(sum, 1)) * (w - 30))));
        rect.setAttribute('height', '70');
        rect.setAttribute('rx', '3');
        rect.setAttribute('fill', ['#e0e7ff', '#fce7f3', '#ffedd5', '#cffafe', '#f1f5f9'][i % 5]);
        rect.setAttribute('stroke', '#94a3b8');
        svg.appendChild(rect);
        x += Math.max(16, (r.area / Math.max(sum, 1)) * (w - 30)) + 2;
      });
    } else {
      for (const r of rooms) {
        const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        rect.setAttribute('x', String((r.xMeters ?? 0) * k + 8));
        rect.setAttribute('y', String((r.yMeters ?? 0) * k + 8));
        rect.setAttribute('width', String((r.widthMeters ?? 3) * k));
        rect.setAttribute('height', String((r.depthMeters ?? 3) * k));
        rect.setAttribute('fill', ROOM_FILLS[matchRoomId(r.name)] || '#fff');
        rect.setAttribute('stroke', '#334155');
        rect.setAttribute('stroke-width', '3');
        svg.appendChild(rect);
      }
    }
    els.setupPreviewMap.appendChild(svg);
  }
}

async function applySetup() {
  const inp = setupInputs();
  const name = inp.name || 'Meine Wohnung';
  if (setup.mode === 'rooms') {
    const rows = setup.rows.filter((r) => String(r.name || '').trim() && rowAreaValue(r) > 0);
    const built = buildPlanFromRows(rows);
    loadPlan({
      rooms: built.rooms,
      openings: built.openings,
      project: { name, area: livingArea(built.rooms), source: 'rooms', id: currentProjectId },
      photo: setup.photo ? makePhoto(setup.photo) : null,
    });
    message(`${built.matched} Räume aus der Tabelle übernommen · ${fmtArea(livingArea(built.rooms))}.`, 'success');
  } else if (setup.mode === 'auto' && setup.detection?.ok) {
    const det = setup.detection;
    const rooms = det.rooms.map((r) => ({ ...r, area: roomArea(r), fill: fillForRoom(r) }));
    loadPlan({
      rooms,
      openings: det.openings,
      project: { name, area: livingArea(rooms), source: 'foto', id: currentProjectId },
      photo: setup.photo ? makePhoto(setup.photo) : null,
    });
    message(`Grundriss aus dem Foto erkannt: ${rooms.length} Räume · ${fmtArea(livingArea(rooms))}. Bitte kurz prüfen.`, 'success');
  } else {
    const draft = draftFromArea(inp.area, inp);
    const rooms = draft.rooms.map((r) => ({ ...r, area: roomArea(r), fill: fillForRoom(r) }));
    scaleRoomsToArea(rooms, inp.area).forEach((r, i) => Object.assign(rooms[i], r, { area: roomArea(r), fill: r.fill || fillForRoom(r) }));
    loadPlan({
      rooms,
      openings: draft.openings,
      project: { name, area: livingArea(rooms), source: 'qm', id: currentProjectId },
      photo: setup.photo ? makePhoto(setup.photo) : null,
    });
    message(`Entwurf mit ${fmtArea(livingArea(rooms))} erstellt – jetzt Wände ziehen und Möbel setzen.`, 'success');
  }
  closeSetup();
}

function makePhoto(photo) {
  const b = planBounds(state.rooms.length ? state.rooms : [{ xMeters: 0, yMeters: 0, widthMeters: 8, depthMeters: 6 }]);
  const baseScale = ((Math.max(b.width, 2) + 1) * 100) / Math.max(1, photo.wPx);
  return { src: photo.src, wPx: photo.wPx, hPx: photo.hPx, baseScale, scale: baseScale, rotation: 0, opacity: 0.45, visible: false, xM: b.x - 0.3, yM: b.y - 0.3 };
}

/** Baut einen Grundriss aus Raumzeilen (Länge × Breite). */
function buildPlanFromRows(rows) {
  const x0 = 1;
  let y = 1;
  const rooms = [];
  const openings = [];
  let matched = 0;
  const maxW = Math.max(...rows.map((r) => parseFloat(String(r.w).replace(',', '.')) || 3), 3);

  // zwei Spalten: große Räume links, kleine rechts
  const big = rows.filter((r) => rowAreaValue(r) >= 8);
  const small = rows.filter((r) => rowAreaValue(r) < 8);
  const place = (list, startX, width) => {
    let yy = 1;
    for (const row of list) {
      const w = parseFloat(String(row.w).replace(',', '.')) || 3;
      const d = parseFloat(String(row.d).replace(',', '.')) || Math.max(1.2, rowAreaValue(row) / w);
      const isBalcony = /balkon|loggia|terrasse/i.test(row.name);
      const id = `room-${rooms.length + 1}`;
      rooms.push({
        id,
        name: row.name,
        xMeters: round3(startX),
        yMeters: round3(yy),
        widthMeters: round3(Math.min(w, width)),
        depthMeters: round3(d),
        area: Math.round(Math.min(w, width) * d * 100) / 100,
        primary: !isBalcony && rowAreaValue(row) >= 10,
        isBalcony,
        fill: fillForRoom({ name: row.name, isBalcony }),
      });
      yy += d;
      matched += 1;
    }
    return yy;
  };
  const leftWidth = Math.max(...big.map((r) => parseFloat(String(r.w).replace(',', '.')) || 3), 3.2);
  const leftEnd = place(big, x0, leftWidth);
  place(small, x0 + leftWidth, Math.max(1.8, maxW * 0.7));
  y = leftEnd;

  // Türen: jeder Raum bekommt eine Tür zur Flurseite, Fenster an die Außenwand
  const hall = rooms.find((r) => matchRoomId(r.name) === 'hallway');
  for (const room of rooms) {
    const span = room.widthMeters;
    const type = matchRoomId(room.name);
    if (room.isBalcony) {
      openings.push({ id: `op-${room.id}-door`, roomId: room.id, kind: 'door', wall: 'top', offsetMeters: Math.max(0.05, span / 2 - 0.5), widthMeters: Math.min(1.8, span - 0.3), swingInside: true, hingeLeft: true });
      continue;
    }
    openings.push({ id: `op-${room.id}-door`, roomId: room.id, kind: 'door', wall: 'bottom', offsetMeters: Math.max(0.05, span / 2 - 0.45), widthMeters: 0.885, swingInside: true, hingeLeft: true });
    if (type !== 'hallway' && type !== 'wc') {
      openings.push({ id: `op-${room.id}-win`, roomId: room.id, kind: 'window', wall: 'top', offsetMeters: Math.max(0.05, span / 2 - 0.7), widthMeters: Math.min(1.4, span - 0.4), swingInside: true, hingeLeft: true });
    }
  }
  if (hall) hall.primary = false;
  return { rooms, openings, matched };
}

// ---------- Projekte ----------
function renderProjects() {
  const list = storage.loadProjects();
  els.projectsList.innerHTML = '';
  if (!list.length) {
    els.projectsList.innerHTML = '<p class="small muted">Noch keine Wohnung gespeichert.</p>';
    return;
  }
  for (const p of list.slice().reverse()) {
    const row = document.createElement('div');
    row.className = 'list-row';
    row.style.cursor = 'default';
    row.innerHTML = `<span class="row-main"><span class="strong">${escapeAttr(p.project?.name || 'Wohnung')}</span><span class="small muted">${fmtArea(livingArea(p.rooms || []))} · ${(p.rooms || []).length} Räume</span></span>`;
    const openBtn = document.createElement('button');
    openBtn.className = 'btn small btn-primary';
    openBtn.textContent = 'Öffnen';
    openBtn.addEventListener('click', () => {
      currentProjectId = p.id;
      loadPlan({ rooms: p.rooms, openings: p.openings, furniture: p.furniture, project: p.project, photo: p.photo });
      els.projectsModal.classList.add('hidden');
      message(`„${p.project?.name || 'Wohnung'}“ geladen.`, 'success');
    });
    const delBtn = document.createElement('button');
    delBtn.className = 'btn small btn-danger';
    delBtn.textContent = 'Löschen';
    delBtn.addEventListener('click', () => {
      storage.deleteProject(p.id);
      renderProjects();
      message('Wohnung aus der Liste entfernt.', 'info');
    });
    const side = document.createElement('span');
    side.style.display = 'flex';
    side.style.gap = '4px';
    side.append(openBtn, delBtn);
    row.appendChild(side);
    els.projectsList.appendChild(row);
  }
}

// ---------- Ereignisse ----------
function bindEvents() {
  // Tabs & Seitenleiste
  document.querySelectorAll('.sidebar-tab').forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));
  $('btn-close-sidebar').addEventListener('click', closeSidebar);
  els.sidebarBackdrop.addEventListener('click', closeSidebar);

  // Kopfzeile
  $('btn-new-plan').addEventListener('click', openSetup);
  els.emptyHintBtn.addEventListener('click', openSetup);
  $('btn-auto-detect').addEventListener('click', () => autoDetect());
  $('btn-auto-detect-2').addEventListener('click', () => autoDetect());
  $('btn-setup-open').addEventListener('click', openSetup);
  $('btn-sample').addEventListener('click', () => {
    loadPlan({ rooms: sample.rooms.map((r) => ({ ...r })), openings: sample.openings.map((o) => ({ ...o })), furniture: sample.furniture.map((f) => ({ ...f })), project: { ...sample.project }, photo: null });
    message('Beispielwohnung geladen.', 'success');
  });
  $('btn-undo').addEventListener('click', () => {
    if (store.undo()) {
      state.selected = null;
      plan.render();
      renderSidebar();
      if (state.viewMode === '3d') view3d?.build(state);
    }
  });
  $('btn-redo').addEventListener('click', () => {
    if (store.redo()) {
      state.selected = null;
      plan.render();
      renderSidebar();
      if (state.viewMode === '3d') view3d?.build(state);
    }
  });
  $('btn-save').addEventListener('click', saveNow);
  $('btn-export-json').addEventListener('click', () => {
    storage.download(`${storage.slug(state.project?.name)}.json`, JSON.stringify(payload(), null, 2));
    message('JSON-Datei heruntergeladen.', 'success');
  });
  $('btn-export-png').addEventListener('click', () => {
    downloadPng(state, `${storage.slug(state.project?.name)}.png`);
    message('PNG heruntergeladen.', 'success');
  });
  $('btn-export-pdf').addEventListener('click', () => {
    if (!printPlan(state)) message('Der Druckdialog konnte nicht geöffnet werden.', 'warn');
  });
  $('input-import-json').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data.rooms) || !data.rooms.length) throw new Error('keine Räume');
      currentProjectId = data.id || null;
      loadPlan({ rooms: data.rooms, openings: data.openings || [], furniture: data.furniture || [], project: data.project || { name: file.name.replace(/\.json$/, '') }, photo: data.photo || null });
      message('Plan importiert.', 'success');
    } catch (err) {
      message('Die Datei ist kein gültiger Wohnungsplan.', 'error');
    }
  });
  $('btn-projects').addEventListener('click', () => {
    renderProjects();
    els.projectsModal.classList.remove('hidden');
  });
  $('projects-close').addEventListener('click', () => els.projectsModal.classList.add('hidden'));
  $('projects-new').addEventListener('click', () => {
    els.projectsModal.classList.add('hidden');
    openSetup();
  });

  // Werkzeugleiste
  els.btnView2d.addEventListener('click', () => setViewMode('2d'));
  els.btnView3d.addEventListener('click', () => setViewMode('3d'));
  $('btn-zoom-in').addEventListener('click', () => plan.applyZoom(plan.getZoom() + 0.1));
  $('btn-zoom-out').addEventListener('click', () => plan.applyZoom(plan.getZoom() - 0.1));
  $('btn-zoom-fit').addEventListener('click', () => plan.fitToViewport());
  $('m-zoom-in').addEventListener('click', () => plan.applyZoom(plan.getZoom() + 0.1));
  $('m-zoom-out').addEventListener('click', () => plan.applyZoom(plan.getZoom() - 0.1));
  $('m-btn-fit').addEventListener('click', () => plan.fitToViewport());
  $('m-btn-menu').addEventListener('click', openSidebar);
  $('m-btn-details').addEventListener('click', openSidebar);
  $('m-btn-rotate').addEventListener('click', () => {
    if (state.selected?.kind === 'furniture') plan.rotate(state.selected.id, 90);
  });
  $('m-btn-delete').addEventListener('click', deleteSelected);

  els.btnTape.addEventListener('click', () => {
    const on = !els.btnTape.classList.contains('is-active');
    els.btnTape.classList.toggle('is-active', on);
    plan.setTapeMode(on);
    if (on) message('Maßband aktiv: zwei Punkte im Plan antippen.', 'info');
  });
  els.snapStep.addEventListener('change', () => {
    state.snapCm = parseInt(els.snapStep.value, 10) || 0;
  });
  els.toggleDimensions.addEventListener('change', () => {
    state.showDimensions = els.toggleDimensions.checked;
    plan.render();
  });
  els.toggleClearances.addEventListener('change', () => {
    state.showClearances = els.toggleClearances.checked;
    plan.render();
  });
  els.toggleSecondaryRooms.addEventListener('change', () => {
    state.showSecondaryRooms = els.toggleSecondaryRooms.checked;
    plan.render();
  });
  els.toggleFurniture3d.addEventListener('change', () => {
    ensureView3D().setShowFurniture(els.toggleFurniture3d.checked);
    view3d.build(state);
  });
  els.toggleLabels3d.addEventListener('change', () => {
    ensureView3D().setShowLabels(els.toggleLabels3d.checked);
    view3d.build(state);
  });
  els.selectWallHeight.addEventListener('change', () => {
    ensureView3D().setWallHeight(els.selectWallHeight.value);
    view3d.build(state);
  });
  $('btn-3d-iso').addEventListener('click', () => view3d?.resetView());

  // Objekt-Panel: Möbel
  $('btn-sel-rotate').addEventListener('click', () => {
    if (state.selected?.kind !== 'furniture') return;
    plan.rotate(state.selected.id, 90);
    renderInspector();
  });
  $('btn-sel-rotate-ccw').addEventListener('click', () => {
    if (state.selected?.kind !== 'furniture') return;
    plan.rotate(state.selected.id, -90);
    renderInspector();
  });
  $('btn-sel-rotate-15').addEventListener('click', () => {
    if (state.selected?.kind !== 'furniture') return;
    plan.rotate(state.selected.id, 15);
    renderInspector();
  });
  $('btn-sel-delete').addEventListener('click', deleteSelected);
  els.selNameInput.addEventListener('input', () => {
    const item = state.furniture.find((f) => f.id === state.selected?.id);
    if (!item) return;
    item.name = els.selNameInput.value;
    plan.render();
    syncMobileSelection();
  });
  const numeric = (el, apply) =>
    el.addEventListener('change', () => {
      const val = parseFloat(el.value);
      if (!Number.isFinite(val)) return;
      store.change(() => apply(val), 'edit');
      plan.render();
      renderSidebar();
      if (state.viewMode === '3d') view3d?.build(state);
    });
  numeric(els.selPosX, (v) => {
    const item = state.furniture.find((f) => f.id === state.selected?.id);
    if (item) item.xMeters = v / 100;
  });
  numeric(els.selPosY, (v) => {
    const item = state.furniture.find((f) => f.id === state.selected?.id);
    if (item) item.yMeters = v / 100;
  });
  numeric(els.selRotDeg, (v) => {
    const item = state.furniture.find((f) => f.id === state.selected?.id);
    if (item) item.rotation = ((v % 360) + 360) % 360;
  });
  numeric(els.selHeight, (v) => {
    const item = state.furniture.find((f) => f.id === state.selected?.id);
    if (item) item.heightMeters = Math.max(0.05, v);
  });
  numeric(els.selDimW, (v) => {
    const item = state.furniture.find((f) => f.id === state.selected?.id);
    if (item) item.widthMeters = Math.max(0.05, v);
  });
  numeric(els.selDimD, (v) => {
    const item = state.furniture.find((f) => f.id === state.selected?.id);
    if (item) item.depthMeters = Math.max(0.05, v);
  });

  // Objekt-Panel: Tür/Fenster
  els.selOpeningWall.addEventListener('change', () => {
    const op = state.openings.find((o) => o.id === state.selected?.id);
    if (!op) return;
    store.change(() => {
      op.wall = els.selOpeningWall.value;
      op.offsetMeters = 0.25;
    }, 'opening-wall');
    plan.render();
    renderSidebar();
    if (state.viewMode === '3d') view3d?.build(state);
  });
  numeric(els.selOpeningWidth, (v) => {
    const op = state.openings.find((o) => o.id === state.selected?.id);
    if (op) op.widthMeters = Math.max(0.4, v / 100);
  });
  numeric(els.selOpeningOffset, (v) => {
    const op = state.openings.find((o) => o.id === state.selected?.id);
    if (op) op.offsetMeters = Math.max(0, v / 100);
  });
  const setSwing = (inside) => {
    const op = state.openings.find((o) => o.id === state.selected?.id);
    if (!op) return;
    store.change(() => {
      op.swingInside = inside;
    }, 'swing');
    plan.render();
    renderSidebar();
  };
  const setHinge = (left) => {
    const op = state.openings.find((o) => o.id === state.selected?.id);
    if (!op) return;
    store.change(() => {
      op.hingeLeft = left;
    }, 'hinge');
    plan.render();
    renderSidebar();
  };
  $('btn-swing-inside').addEventListener('click', () => setSwing(true));
  $('btn-swing-outside').addEventListener('click', () => setSwing(false));
  $('btn-hinge-left').addEventListener('click', () => setHinge(true));
  $('btn-hinge-right').addEventListener('click', () => setHinge(false));
  $('btn-sel-opening-delete').addEventListener('click', deleteSelected);

  // Objekt-Panel: Raum
  numeric(els.selRoomW, (v) => {
    const room = state.rooms.find((r) => r.id === state.selected?.id);
    if (room && v >= 0.6) store.setWallPosition(room, 'right', room.xMeters + v);
  });
  numeric(els.selRoomD, (v) => {
    const room = state.rooms.find((r) => r.id === state.selected?.id);
    if (room && v >= 0.6) store.setWallPosition(room, 'bottom', room.yMeters + v);
  });
  numeric(els.selRoomX, (v) => {
    const room = state.rooms.find((r) => r.id === state.selected?.id);
    if (room) store.setWallPosition(room, 'left', v / 100);
  });
  numeric(els.selRoomY, (v) => {
    const room = state.rooms.find((r) => r.id === state.selected?.id);
    if (room) store.setWallPosition(room, 'top', v / 100);
  });
  $('btn-room-deselect').addEventListener('click', () => selectEntity(null, null));
  $('btn-room-delete').addEventListener('click', () => {
    const id = state.selected?.id;
    if (!id) return;
    store.removeRoom(id);
    plan.render();
    renderSidebar();
    message('Raum entfernt.', 'info');
  });
  $('btn-room-add-door').addEventListener('click', () => addOpeningToSelectedRoom('door'));
  $('btn-room-add-window').addEventListener('click', () => addOpeningToSelectedRoom('window'));

  // Räume-Tab
  $('btn-add-room').addEventListener('click', () => {
    store.addRoom({ name: 'Neuer Raum' });
    plan.render();
    renderSidebar();
    switchTab('selected');
  });
  $('btn-add-door').addEventListener('click', () => addOpeningToSelectedRoom('door', true));
  $('btn-add-window').addEventListener('click', () => addOpeningToSelectedRoom('window', true));

  // Katalog
  els.catalogSearch.addEventListener('input', renderCatalog);
  els.catalogFilter.querySelectorAll('.chip').forEach((chip) =>
    chip.addEventListener('click', () => {
      els.catalogFilter.querySelectorAll('.chip').forEach((c) => c.classList.toggle('is-active', c === chip));
      renderCatalog();
    })
  );

  // Foto-Unterlage
  $('btn-photo-add').addEventListener('click', () => els.photoInput.click());
  els.photoInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const img = await fileToDataUrl(file);
      setPhotoFromDataUrl(img.src, img.wPx, img.hPx);
      message('Foto hinzugefügt – es liegt unter dem Plan.', 'success');
      scheduleSave();
    } catch {
      message('Das Foto konnte nicht gelesen werden.', 'error');
    }
  });
  $('btn-photo-remove').addEventListener('click', () => {
    state.photo = null;
    plan.render();
    syncPhotoControls();
    scheduleSave();
  });
  $('btn-photo-fit').addEventListener('click', () => {
    const p = state.photo;
    if (!p) return;
    const b = planBounds(state.rooms);
    p.baseScale = ((Math.max(b.width, 2) + 1) * 100) / p.wPx;
    p.scale = p.baseScale;
    p.rotation = 0;
    p.xM = b.x - 0.3;
    p.yM = b.y - 0.3;
    plan.render();
    syncPhotoControls();
  });
  els.togglePhoto.addEventListener('change', () => {
    if (!state.photo) return;
    state.photo.visible = els.togglePhoto.checked;
    plan.render();
    scheduleSave();
  });
  els.photoOpacity.addEventListener('input', () => {
    if (!state.photo) return;
    state.photo.opacity = Math.min(1, Math.max(0.05, (parseFloat(els.photoOpacity.value) || 45) / 100));
    plan.render();
  });
  els.photoScale.addEventListener('input', () => {
    const p = state.photo;
    if (!p) return;
    p.scale = (p.baseScale || p.scale) * Math.min(3, Math.max(0.2, (parseFloat(els.photoScale.value) || 100) / 100));
    plan.render();
  });
  els.photoRotation.addEventListener('input', () => {
    if (!state.photo) return;
    state.photo.rotation = parseFloat(els.photoRotation.value) || 0;
    plan.render();
  });
  els.photoX.addEventListener('change', () => {
    if (!state.photo) return;
    state.photo.xM = (parseFloat(els.photoX.value) || 0) / 100;
    plan.render();
  });
  els.photoY.addEventListener('change', () => {
    if (!state.photo) return;
    state.photo.yM = (parseFloat(els.photoY.value) || 0) / 100;
    plan.render();
  });
  els.stage.addEventListener(
    'pointerdown',
    (e) => {
      if (!els.photoDragMode.checked || !state.photo) return;
      if (e.target.closest('[data-furniture-id]') || e.target.closest('.wall-handle')) return;
      e.stopPropagation();
      e.preventDefault();
      plan.startPhotoDrag(e.clientX, e.clientY);
    },
    true
  );

  // Projekt
  els.projectName.addEventListener('change', () => {
    store.change(() => {
      state.project.name = els.projectName.value.trim() || 'Meine Wohnung';
    }, 'project-name');
    renderHeader();
    scheduleSave();
  });
  $('btn-fit-area').addEventListener('click', () => {
    const target = parseFloat(els.projectTargetArea.value);
    if (!Number.isFinite(target) || target <= 0) {
      message('Bitte die Wohnfläche aus dem Exposé eintragen.', 'warn');
      return;
    }
    store.change(() => {
      state.rooms = scaleRoomsToArea(state.rooms, target).map((r) => ({ ...r, fill: r.fill || fillForRoom(r) }));
      state.project.area = livingArea(state.rooms);
    }, 'fit-area');
    plan.render();
    renderSidebar();
    if (state.viewMode === '3d') view3d?.build(state);
    message(`Plan auf ${fmtArea(target)} skaliert.`, 'success');
  });

  // Assistent
  els.setupClose.addEventListener('click', closeSetup);
  els.setupBack.addEventListener('click', () => {
    if (setup.step > 1) {
      setup.step -= 1;
      renderSetupStep();
    }
  });
  els.setupNext.addEventListener('click', async () => {
    els.setupError.classList.add('hidden');
    if (setup.step === 1) {
      setup.step = 2;
      setSetupMode(setup.photo ? 'auto' : setup.mode === 'auto' ? 'area' : setup.mode);
      renderSetupStep();
      return;
    }
    if (setup.step === 2) {
      if (setup.mode === 'auto') {
        if (!setup.photo) {
          els.setupError.textContent = 'Für die automatische Erkennung bitte zuerst ein Foto wählen – oder „Räume eintragen“/„Nur Gesamtfläche“ nutzen.';
          els.setupError.classList.remove('hidden');
          return;
        }
        els.setupNext.disabled = true;
        els.setupNext.textContent = 'Erkenne …';
        try {
          const area = parseFloat(els.setupArea.value);
          setup.detection = await runDetection(setup.photo, Number.isFinite(area) && area > 0 ? area : null);
          if (!setup.detection.ok) {
            els.setupError.textContent = setup.detection.notes.join(' ');
            els.setupError.classList.remove('hidden');
            els.setupNext.disabled = false;
            els.setupNext.textContent = 'Weiter';
            return;
          }
        } catch (err) {
          els.setupError.textContent = 'Die Erkennung ist fehlgeschlagen. Bitte Räume eintragen oder nur die Gesamtfläche nutzen.';
          els.setupError.classList.remove('hidden');
          els.setupNext.disabled = false;
          els.setupNext.textContent = 'Weiter';
          return;
        }
        els.setupNext.disabled = false;
        els.setupNext.textContent = 'Weiter';
      } else if (setup.mode === 'rooms') {
        const rows = setup.rows.filter((r) => String(r.name || '').trim() && rowAreaValue(r) > 0);
        const total = sumRows(rows);
        if (!rows.length || total < 8 || total > 500) {
          els.setupError.textContent = !rows.length ? 'Bitte mindestens einen Raum mit Maßen oder m² eintragen.' : 'Die Summe liegt außerhalb von 8 – 500 m². Bitte die Zahlen prüfen.';
          els.setupError.classList.remove('hidden');
          return;
        }
      } else {
        const area = parseFloat(els.setupArea.value);
        if (!Number.isFinite(area) || area < 8 || area > 500) {
          els.setupError.textContent = 'Bitte eine Wohnfläche zwischen 8 und 500 m² eintragen.';
          els.setupError.classList.remove('hidden');
          return;
        }
      }
      setup.step = 3;
      renderSetupStep();
      return;
    }
    await applySetup();
  });
  els.setupModeAuto.addEventListener('click', () => setSetupMode('auto'));
  els.setupModeRooms.addEventListener('click', () => setSetupMode('rooms'));
  els.setupModeArea.addEventListener('click', () => setSetupMode('area'));
  els.setupAddRow.addEventListener('click', () => {
    setup.rows.push({ name: '', w: '', d: '', area: '' });
    renderSetupRows();
  });
  els.setupOcr.addEventListener('click', runOcr);
  els.setupCsv.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const rows = parseAreaCsv(await file.text());
    if (!rows.length) {
      setOcrStatus('In der Datei wurden keine Raumzeilen gefunden.', 'error');
      return;
    }
    setup.rows = rows.map((r) => ({ name: r.name, w: String(r.w), d: String(r.d), area: r.area.toFixed(2), areaTouched: true }));
    setSetupMode('rooms');
    renderSetupRows();
    setOcrStatus(`${rows.length} Räume aus der Datei übernommen.`, 'ok');
  });
  els.setupArea.addEventListener('input', () => {
    if (setup.step === 3) renderSetupPreview();
  });
  els.setupSample.addEventListener('click', () => {
    loadPlan({ rooms: sample.rooms.map((r) => ({ ...r })), openings: sample.openings.map((o) => ({ ...o })), furniture: sample.furniture.map((f) => ({ ...f })), project: { ...sample.project }, photo: null });
    closeSetup();
    message('Beispielwohnung geladen.', 'success');
  });
  const onFile = async (file) => {
    if (!file) return;
    if (!/^image\//.test(file.type) && file.type !== 'application/pdf') {
      message('Bitte ein Bild (JPG, PNG, WebP) oder eine PDF-Datei wählen.', 'warn');
      return;
    }
    try {
      const img = await fileToDataUrl(file);
      setup.photo = img;
      renderSetupPhotoPreview();
      if (img.isPdf) message('PDF geladen – für die Erkennung wird die erste Seite als Bild genutzt.', 'info');
      els.setupArea.focus();
    } catch {
      message('Die Datei konnte nicht gelesen werden.', 'error');
    }
  };
  els.setupPhotoInput.addEventListener('change', (e) => onFile(e.target.files?.[0]));
  els.setupCamera.addEventListener('click', () => els.setupCameraInput.click());
  els.setupCameraInput.addEventListener('change', (e) => onFile(e.target.files?.[0]));
  ['dragover', 'dragenter'].forEach((ev) =>
    els.setupDrop.addEventListener(ev, (e) => {
      e.preventDefault();
      els.setupDrop.classList.add('is-over');
    })
  );
  ['dragleave', 'drop'].forEach((ev) =>
    els.setupDrop.addEventListener(ev, (e) => {
      e.preventDefault();
      els.setupDrop.classList.remove('is-over');
    })
  );
  els.setupDrop.addEventListener('drop', (e) => onFile(e.dataTransfer?.files?.[0]));

  // Tastatur
  window.addEventListener('keydown', (e) => {
    const tag = (e.target.tagName || '').toLowerCase();
    const typing = tag === 'input' || tag === 'textarea' || tag === 'select';
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) $('btn-redo').click();
      else $('btn-undo').click();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      saveNow();
      return;
    }
    if (typing) return;
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      deleteSelected();
    } else if (e.key.toLowerCase() === 'r' && state.selected?.kind === 'furniture') {
      plan.rotate(state.selected.id, e.shiftKey ? -90 : 90);
    } else if (e.key.toLowerCase() === 'm') {
      els.btnTape.click();
    } else if (e.key === 'Escape') {
      if (!els.setupModal.classList.contains('hidden')) closeSetup();
      else if (!els.projectsModal.classList.contains('hidden')) els.projectsModal.classList.add('hidden');
      else selectEntity(null, null);
    }
  });
}

function addOpeningToSelectedRoom(kind, needPick = false) {
  let roomId = state.selected?.kind === 'room' ? state.selected.id : null;
  if (!roomId && state.selected?.kind === 'opening') roomId = state.openings.find((o) => o.id === state.selected.id)?.roomId;
  if (!roomId) {
    roomId = state.rooms[0]?.id;
    if (!roomId) {
      message('Zuerst einen Raum anlegen.', 'warn');
      return;
    }
    if (needPick) message(`Tür/Fenster im ersten Raum (${state.rooms[0].name}) eingefügt – Wand im Objekt-Panel wählen.`, 'info');
  }
  const op = store.addOpening(roomId, kind, 'bottom');
  if (!op) return;
  plan.render();
  renderSidebar();
  syncMobileSelection();
  switchTab('selected');
  if (state.viewMode === '3d') view3d?.build(state);
}

function deleteSelected() {
  const sel = state.selected;
  if (!sel) return;
  if (sel.kind === 'furniture') {
    store.change((s) => {
      s.furniture = s.furniture.filter((f) => f.id !== sel.id);
    }, 'furniture-remove');
    state.selected = null;
    switchTab('selected');
    message('Möbelstück entfernt.', 'info');
  } else if (sel.kind === 'opening') {
    store.change((s) => {
      s.openings = s.openings.filter((o) => o.id !== sel.id);
    }, 'opening-remove');
    state.selected = null;
    message('Tür/Fenster entfernt.', 'info');
  } else if (sel.kind === 'room') {
    store.removeRoom(sel.id);
    message('Raum entfernt.', 'info');
  }
  plan.render();
  renderSidebar();
  syncMobileSelection();
  if (state.viewMode === '3d') view3d?.build(state);
}

async function autoDetect() {
  if (!state.photo?.src) {
    message('Kein Foto hinterlegt – bitte im Assistenten ein Foto wählen.', 'warn');
    openSetup();
    return;
  }
  message('Erkenne Grundriss …');
  try {
    const img = await loadImage(state.photo.src);
    const det = detectFloorplan(img, livingArea(state.rooms) || null);
    if (!det.ok) {
      message(det.notes.join(' '), 'warn');
      return;
    }
    const rooms = det.rooms.map((r) => ({ ...r, area: roomArea(r), fill: fillForRoom(r) }));
    loadPlan({
      rooms,
      openings: det.openings,
      project: { ...state.project, area: livingArea(rooms), source: 'foto' },
      photo: state.photo,
    });
    message(`${rooms.length} Räume erkannt · ${fmtArea(livingArea(rooms))}. Bitte prüfen.`, 'success');
  } catch (err) {
    message('Die Erkennung ist fehlgeschlagen.', 'error');
  }
}

// ---------- Start ----------
function init() {
  const saved = storage.loadCurrent();
  const legacy = saved ? null : storage.migrateLegacy();
  if (saved || legacy) {
    const data = saved || legacy;
    currentProjectId = data.id || null;
    state.rooms = (data.rooms || []).map((r) => ({ ...r, area: roomArea(r), fill: r.fill || fillForRoom(r) }));
    state.openings = data.openings || [];
    state.furniture = data.furniture || [];
    if (data.project) state.project = { ...state.project, ...data.project };
    state.project.area = livingArea(state.rooms);
    state.photo = data.photo || null;
  }
  setSetupMode('auto');
  bindEvents();
  plan.render();
  renderHeader();
  renderSidebar();
  renderCatalog();
  plan.fitToViewport();
  setTimeout(() => plan.fitToViewport(), 120);
  window.addEventListener('resize', () => {
    if (state.viewMode === '3d') view3d?.resize();
  });
  if (!state.rooms.length) {
    setTimeout(openSetup, 200);
  }
}

init();
