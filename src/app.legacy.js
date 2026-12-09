    (function () {
      'use strict';

      const SCALE = 100; // 1,00 m = 100 px
      const STORAGE_KEY = 'wohnungsplaner_werne_v8';
      const LEGACY_STORAGE_KEYS = [
        'wohnungsplaner_werne_horster8_v1',
        'wohnungsplaner_werne_v1',
        'wohnungsplaner_werne_v2',
        'wohnungsplaner_werne_v3',
        'wohnungsplaner_werne_v4',
        'wohnungsplaner_werne_v5',
        'wohnungsplaner_werne_v6',
        'wohnungsplaner_werne_v7',
      ];
      const WALL_THICKNESS = 12; // 12 cm optische Wandstärke

      // Exakte Raumgeometrie mit durchgehender gerader Ostwand (x = 1,40 + 4,01 = 5,41 m)
      // über Schlafen, Flur und Wohnen ohne Kante oder Versatz im Wohnzimmer-/Flurbereich.
      const INITIAL_ROOMS = [
        {
          id: 'bedroom',
          name: 'Schlafen',
          widthMeters: 4.01,
          depthMeters: 3.885,
          officialArea: 15.58,
          officialWidth: 4.01,
          officialDepth: 3.885,
          xMeters: 1.40,
          yMeters: 2.35,
          primary: true,
          fill: '#ffffff',
        },
        {
          id: 'bathroom',
          name: 'Bad',
          widthMeters: 2.01,
          depthMeters: 3.14,
          officialArea: 5.06,
          officialWidth: 2.01,
          officialDepth: 2.51,
          xMeters: 1.40,
          yMeters: 6.235,
          primary: false,
          fill: '#f8fafc',
        },
        {
          id: 'hallway',
          name: 'Flur',
          widthMeters: 2.00,
          depthMeters: 3.14,
          officialArea: 7.87,
          officialWidth: 2.51,
          officialDepth: 3.135,
          xMeters: 3.41,
          yMeters: 6.235,
          primary: false,
          fill: '#f8fafc',
        },
        {
          id: 'living',
          name: 'Wohnen',
          widthMeters: 4.01,
          depthMeters: 5.385,
          officialArea: 21.59,
          officialWidth: 4.01,
          officialDepth: 5.385,
          xMeters: 1.40,
          yMeters: 9.375,
          primary: true,
          fill: '#ffffff',
        },
        {
          id: 'balcony_south',
          name: 'Balkon / Loggia Süd',
          widthMeters: 4.385,
          depthMeters: 1.50,
          officialArea: 3.29,
          officialWidth: 4.385,
          officialDepth: 1.50,
          xMeters: 1.40,
          yMeters: 14.76,
          primary: false,
          isBalcony: true,
          fill: '#f0fdf4',
        },
        {
          id: 'kitchen',
          name: 'Küche',
          widthMeters: 2.51,
          depthMeters: 2.385,
          officialArea: 5.99,
          officialWidth: 2.51,
          officialDepth: 2.385,
          xMeters: 5.41,
          yMeters: 2.35,
          primary: false,
          fill: '#f8fafc',
        },
        {
          id: 'balcony_north',
          name: 'Balkon Nord',
          widthMeters: 2.385,
          depthMeters: 1.375,
          officialArea: 1.64,
          officialWidth: 2.385,
          officialDepth: 1.375,
          xMeters: 5.41,
          yMeters: 0.83,
          primary: false,
          isBalcony: true,
          fill: '#f0fdf4',
        },
        {
          id: 'wc',
          name: 'WC',
          widthMeters: 1.135,
          depthMeters: 1.51,
          officialArea: 1.71,
          officialWidth: 1.135,
          officialDepth: 1.51,
          xMeters: 5.41,
          yMeters: 4.735,
          primary: false,
          fill: '#f8fafc',
        },
        {
          id: 'storage',
          name: 'Abst.',
          widthMeters: 1.135,
          depthMeters: 0.885,
          officialArea: 1.00,
          officialWidth: 1.135,
          officialDepth: 0.885,
          xMeters: 5.41,
          yMeters: 6.245,
          primary: false,
          fill: '#f8fafc',
        },
      ];

      // Türen & Fenster gemäß Grundriss
      const INITIAL_OPENINGS = [
        { id: 'op-bed-win', roomId: 'bedroom', kind: 'window', wall: 'top', offsetMeters: 0.85, widthMeters: 1.75, swingInside: true, hingeLeft: true },
        { id: 'op-bed-door', roomId: 'bedroom', kind: 'door', wall: 'bottom', offsetMeters: 2.25, widthMeters: 0.90, swingInside: true, hingeLeft: false },
        { id: 'op-liv-door', roomId: 'living', kind: 'door', wall: 'top', offsetMeters: 2.25, widthMeters: 0.90, swingInside: true, hingeLeft: false },
        { id: 'op-liv-balc', roomId: 'living', kind: 'door', wall: 'bottom', offsetMeters: 0.71, widthMeters: 2.59, swingInside: true, hingeLeft: false },
        { id: 'op-bad-door', roomId: 'bathroom', kind: 'door', wall: 'right', offsetMeters: 0.80, widthMeters: 0.80, swingInside: true, hingeLeft: false },
        { id: 'op-kit-door', roomId: 'kitchen', kind: 'door', wall: 'bottom', offsetMeters: 0.25, widthMeters: 0.80, swingInside: true, hingeLeft: true },
        { id: 'op-kit-win', roomId: 'kitchen', kind: 'window', wall: 'top', offsetMeters: 0.35, widthMeters: 1.50, swingInside: true, hingeLeft: true },
        { id: 'op-wc-door', roomId: 'wc', kind: 'door', wall: 'left', offsetMeters: 0.45, widthMeters: 0.70, swingInside: true, hingeLeft: true },
        { id: 'op-ab-door', roomId: 'storage', kind: 'door', wall: 'left', offsetMeters: 0.12, widthMeters: 0.65, swingInside: false, hingeLeft: true },
        { id: 'op-apt-entry', roomId: 'hallway', kind: 'door', wall: 'bottom', offsetMeters: 0.95, widthMeters: 0.95, swingInside: true, hingeLeft: true },
      ];
      // Möbelkatalog
      const FURNITURE_CATALOG = [
        // Schlafen
        { id: 'cat-bed-180', name: 'Doppelbett (1,80×2,00 m)', widthMeters: 1.80, depthMeters: 2.00, color: '#6366f1', type: 'Bett', room: 'bedroom', icon: '🛏️' },
        { id: 'cat-bed-160', name: 'Doppelbett (1,60×2,00 m)', widthMeters: 1.60, depthMeters: 2.00, color: '#818cf8', type: 'Bett', room: 'bedroom', icon: '🛏️' },
        { id: 'cat-bed-200', name: 'Kingsize-Bett (2,00×2,00 m)', widthMeters: 2.00, depthMeters: 2.00, color: '#4f46e5', type: 'Bett', room: 'bedroom', icon: '🛏️' },
        { id: 'cat-wardrobe-300', name: 'Kleiderschrank (3,00×0,60 m)', widthMeters: 3.00, depthMeters: 0.60, color: '#0ea5e9', type: 'Schrank', room: 'bedroom', icon: '🚪' },
        { id: 'cat-wardrobe-250', name: 'Kleiderschrank (2,50×0,60 m)', widthMeters: 2.50, depthMeters: 0.60, color: '#0284c7', type: 'Schrank', room: 'bedroom', icon: '🚪' },
        { id: 'cat-wardrobe-200', name: 'Kleiderschrank (2,00×0,60 m)', widthMeters: 2.00, depthMeters: 0.60, color: '#38bdf8', type: 'Schrank', room: 'bedroom', icon: '🚪' },
        { id: 'cat-nightstand', name: 'Nachttisch (0,45×0,40 m)', widthMeters: 0.45, depthMeters: 0.40, color: '#64748b', type: 'Schrank', room: 'bedroom', icon: '🪑' },
        { id: 'cat-dresser-120', name: 'Kommode (1,20×0,45 m)', widthMeters: 1.20, depthMeters: 0.45, color: '#14b8a6', type: 'Schrank', room: 'bedroom', icon: '🗄️' },

        // Wohnen
        { id: 'cat-aquarium', name: 'Aquarium (1,20×0,50 m)', widthMeters: 1.20, depthMeters: 0.50, color: '#0ea5e9', type: 'Aquarium', room: 'living', icon: '🐠' },
        { id: 'cat-long-cabinet-178', name: 'Langer Schrank (1,78×0,45 m)', widthMeters: 1.78, depthMeters: 0.45, color: '#334155', type: 'Schrank', room: 'living', icon: '🗄️' },
        { id: 'cat-tall-cabinet-110', name: 'Hoher Schrank (1,10×0,50 m)', widthMeters: 1.10, depthMeters: 0.50, color: '#0284c7', type: 'Schrank', room: 'living', icon: '🚪' },
        { id: 'cat-sofa-3er', name: '3er-Sofa (2,20×0,95 m)', widthMeters: 2.20, depthMeters: 0.95, color: '#f59e0b', type: 'Sitzmöbel', room: 'living', icon: '🛋️' },
        { id: 'cat-sofa-l', name: 'Ecksofa L-Form (2,60×1,65 m)', widthMeters: 2.60, depthMeters: 1.65, color: '#d97706', type: 'Sitzmöbel', room: 'living', icon: '🛋️' },
        { id: 'cat-armchair', name: 'Sessel (0,85×0,85 m)', widthMeters: 0.85, depthMeters: 0.85, color: '#fbbf24', type: 'Sitzmöbel', room: 'living', icon: '💺' },
        { id: 'cat-coffee-table', name: 'Couchtisch (1,10×0,65 m)', widthMeters: 1.10, depthMeters: 0.65, color: '#b45309', type: 'Tisch', room: 'living', icon: '🪵' },
        { id: 'cat-tv-board', name: 'TV-Lowboard (1,80×0,45 m)', widthMeters: 1.80, depthMeters: 0.45, color: '#334155', type: 'Schrank', room: 'living', icon: '📺' },
        { id: 'cat-dining-table', name: 'Esstisch (1,60×0,90 m)', widthMeters: 1.60, depthMeters: 0.90, color: '#10b981', type: 'Tisch', room: 'living', icon: '🍽️' },
        { id: 'cat-chair', name: 'Stuhl (0,45×0,45 m)', widthMeters: 0.45, depthMeters: 0.45, color: '#34d399', type: 'Sitzmöbel', room: 'living', icon: '🪑' },
        { id: 'cat-desk', name: 'Schreibtisch (1,40×0,70 m)', widthMeters: 1.40, depthMeters: 0.70, color: '#8b5cf6', type: 'Tisch', room: 'living', icon: '💻' },
        { id: 'cat-bookshelf', name: 'Regal / Highboard (0,90×0,40 m)', widthMeters: 0.90, depthMeters: 0.40, color: '#64748b', type: 'Schrank', room: 'living', icon: '📚' },

        // Balkon / Flur
        { id: 'cat-balcony-table', name: 'Balkontisch (0,80×0,80 m)', widthMeters: 0.80, depthMeters: 0.80, color: '#16a34a', type: 'Balkon', room: 'balcony_south', icon: '🌿' },
        { id: 'cat-balcony-lounger', name: 'Balkon-Lounge (1,40×0,75 m)', widthMeters: 1.40, depthMeters: 0.75, color: '#22c55e', type: 'Balkon', room: 'balcony_south', icon: '☀️' },
        { id: 'cat-shoe-rack', name: 'Schuhschrank Flur (1,00×0,35 m)', widthMeters: 1.00, depthMeters: 0.35, color: '#475569', type: 'Schrank', room: 'hallway', icon: '👟' },
      ];

      // Preset 1: Original-Grundriss + Ihre individuellen Möbel
      function createOriginalPresetFurniture() {
        const bx = 1.40;
        const by = 2.35;
        const lx = 1.40;
        const ly = 9.375;

        return [
          // Schlafzimmer (4,01 x 3,885 m): Doppelbett 1,80 x 2,00 m + 2× Nachttisch + Kleiderschrank 2,50 x 0,60 m
          {
            id: 'f-orig-bed',
            name: 'Doppelbett',
            widthMeters: 1.80,
            depthMeters: 2.00,
            xMeters: Number((bx + 0.12).toFixed(3)),
            yMeters: Number((by + 0.70).toFixed(3)),
            rotation: 90,
            color: '#6366f1',
            type: 'Bett',
          },
          {
            id: 'f-orig-nightstand-1',
            name: 'Nachttisch 1',
            widthMeters: 0.45,
            depthMeters: 0.40,
            xMeters: Number((bx + 0.12).toFixed(3)),
            yMeters: Number((by + 0.22).toFixed(3)),
            rotation: 90,
            color: '#64748b',
            type: 'Schrank',
          },
          {
            id: 'f-orig-nightstand-2',
            name: 'Nachttisch 2',
            widthMeters: 0.45,
            depthMeters: 0.40,
            xMeters: Number((bx + 0.12).toFixed(3)),
            yMeters: Number((by + 2.65).toFixed(3)),
            rotation: 90,
            color: '#64748b',
            type: 'Schrank',
          },
          {
            id: 'f-orig-wardrobe',
            name: 'Kleiderschrank',
            widthMeters: 2.50,
            depthMeters: 0.60,
            xMeters: Number((bx + 3.35).toFixed(3)),
            yMeters: Number((by + 0.25).toFixed(3)),
            rotation: 90,
            color: '#0ea5e9',
            type: 'Schrank',
          },
          // Wohnzimmer (4,01 x 5,385 m)
          {
            id: 'f-orig-sofa',
            name: '3er-Sofa',
            widthMeters: 2.20,
            depthMeters: 0.95,
            xMeters: Number((lx + 0.12).toFixed(3)),
            yMeters: Number((ly + 1.15).toFixed(3)),
            rotation: 90,
            color: '#f59e0b',
            type: 'Sitzmöbel',
          },
          {
            id: 'f-orig-armchair',
            name: 'Sessel',
            widthMeters: 0.85,
            depthMeters: 0.85,
            xMeters: Number((lx + 1.05).toFixed(3)),
            yMeters: Number((ly + 0.12).toFixed(3)),
            rotation: 0,
            color: '#fbbf24',
            type: 'Sitzmöbel',
          },
          {
            id: 'f-orig-coffee',
            name: 'Couchtisch',
            widthMeters: 1.10,
            depthMeters: 0.65,
            xMeters: Number((lx + 1.30).toFixed(3)),
            yMeters: Number((ly + 1.45).toFixed(3)),
            rotation: 90,
            color: '#b45309',
            type: 'Tisch',
          },
          {
            id: 'f-orig-aquarium',
            name: 'Aquarium',
            widthMeters: 1.20,
            depthMeters: 0.50,
            xMeters: Number((lx + 1.45).toFixed(3)),
            yMeters: Number((ly + 3.45).toFixed(3)),
            rotation: 0,
            color: '#0ea5e9',
            type: 'Aquarium',
          },
          {
            id: 'f-orig-long-cabinet',
            name: 'Langer Schrank',
            widthMeters: 1.78,
            depthMeters: 0.45,
            xMeters: Number((lx + 3.48).toFixed(3)),
            yMeters: Number((ly + 0.15).toFixed(3)),
            rotation: 90,
            color: '#334155',
            type: 'Schrank',
          },
          {
            id: 'f-orig-tall-cabinet-1',
            name: 'Hoher Schrank 1',
            widthMeters: 1.10,
            depthMeters: 0.50,
            xMeters: Number((lx + 3.43).toFixed(3)),
            yMeters: Number((ly + 2.00).toFixed(3)),
            rotation: 90,
            color: '#0284c7',
            type: 'Schrank',
          },
          {
            id: 'f-orig-tall-cabinet-2',
            name: 'Hoher Schrank 2',
            widthMeters: 1.10,
            depthMeters: 0.50,
            xMeters: Number((lx + 3.43).toFixed(3)),
            yMeters: Number((ly + 3.15).toFixed(3)),
            rotation: 90,
            color: '#0284c7',
            type: 'Schrank',
          },
        ];
      }

      // Preset 2: Alternativ-Vorschlag mit Homeoffice & Balkon-Lounge
      function createAltPresetFurniture() {
        const bx = 1.40;
        const by = 2.35;
        const lx = 1.40;
        const ly = 9.375;

        return [
          {
            id: 'f-alt-bed',
            name: 'Doppelbett',
            widthMeters: 1.80,
            depthMeters: 2.00,
            xMeters: Number((bx + 0.70).toFixed(3)),
            yMeters: Number((by + 0.08).toFixed(3)),
            rotation: 0,
            color: '#6366f1',
            type: 'Bett',
          },
          {
            id: 'f-alt-nt1',
            name: 'Nachttisch 1',
            widthMeters: 0.45,
            depthMeters: 0.40,
            xMeters: Number((bx + 0.18).toFixed(3)),
            yMeters: Number((by + 0.10).toFixed(3)),
            rotation: 0,
            color: '#64748b',
            type: 'Schrank',
          },
          {
            id: 'f-alt-nt2',
            name: 'Nachttisch 2',
            widthMeters: 0.45,
            depthMeters: 0.40,
            xMeters: Number((bx + 2.57).toFixed(3)),
            yMeters: Number((by + 0.10).toFixed(3)),
            rotation: 0,
            color: '#64748b',
            type: 'Schrank',
          },
          {
            id: 'f-alt-wardrobe',
            name: 'Kleiderschrank',
            widthMeters: 2.50,
            depthMeters: 0.60,
            xMeters: Number((bx + 3.35).toFixed(3)),
            yMeters: Number((by + 0.95).toFixed(3)),
            rotation: 90,
            color: '#0ea5e9',
            type: 'Schrank',
          },
          {
            id: 'f-alt-aquarium',
            name: 'Aquarium',
            widthMeters: 1.20,
            depthMeters: 0.50,
            xMeters: Number((lx + 2.65).toFixed(3)),
            yMeters: Number((ly + 2.90).toFixed(3)),
            rotation: 0,
            color: '#0ea5e9',
            type: 'Aquarium',
          },
          {
            id: 'f-alt-sofa',
            name: '3er-Sofa',
            widthMeters: 2.20,
            depthMeters: 0.95,
            xMeters: Number((lx + 0.10).toFixed(3)),
            yMeters: Number((ly + 2.65).toFixed(3)),
            rotation: 0,
            color: '#f59e0b',
            type: 'Sitzmöbel',
          },
          {
            id: 'f-alt-long-cabinet',
            name: 'Langer Schrank',
            widthMeters: 1.78,
            depthMeters: 0.45,
            xMeters: Number((lx + 3.48).toFixed(3)),
            yMeters: Number((ly + 0.15).toFixed(3)),
            rotation: 90,
            color: '#334155',
            type: 'Schrank',
          },
          {
            id: 'f-alt-tall-cabinet-1',
            name: 'Hoher Schrank 1',
            widthMeters: 1.10,
            depthMeters: 0.50,
            xMeters: Number((lx + 3.43).toFixed(3)),
            yMeters: Number((ly + 2.00).toFixed(3)),
            rotation: 90,
            color: '#0284c7',
            type: 'Schrank',
          },
          {
            id: 'f-alt-tall-cabinet-2',
            name: 'Hoher Schrank 2',
            widthMeters: 1.10,
            depthMeters: 0.50,
            xMeters: Number((lx + 3.43).toFixed(3)),
            yMeters: Number((ly + 3.15).toFixed(3)),
            rotation: 90,
            color: '#0284c7',
            type: 'Schrank',
          },
          {
            id: 'f-alt-desk',
            name: 'Homeoffice-Tisch',
            widthMeters: 1.40,
            depthMeters: 0.70,
            xMeters: Number((lx + 0.12).toFixed(3)),
            yMeters: Number((ly + 0.12).toFixed(3)),
            rotation: 0,
            color: '#8b5cf6',
            type: 'Tisch',
          },
          {
            id: 'f-alt-balcony',
            name: 'Balkon-Set',
            widthMeters: 1.40,
            depthMeters: 0.80,
            xMeters: 1.30,
            yMeters: 14.45,
            rotation: 0,
            color: '#16a34a',
            type: 'Balkon',
          },
        ];
      }
      // Anwendungszustand
      const state = {
        rooms: JSON.parse(JSON.stringify(INITIAL_ROOMS)),
        openings: JSON.parse(JSON.stringify(INITIAL_OPENINGS)),
        furniture: createOriginalPresetFurniture(),
        selected: null, // { kind: 'furniture' | 'opening', id: string }
        zoom: 0.82,
        snapCm: 10,
        showDimensions: true,
        showClearances: true,
        showSecondaryRooms: true,
        tapeMode: false,
        tapePoints: [],
        tapeCursor: null,
        spacePressed: false,
        drag: null,
        dragging: null,
        rotating: null,
        roomDrag: null,
        project: { name: 'ETW Horster Str. 8, I. OG links · 59368 Werne', area: 63.73, source: 'beispiel' },
        photo: null,
        photoDrag: null,
        setupComplete: false,
      };

      // DOM-Referenzen
      const els = {
        viewport: document.getElementById('canvas-viewport'),
        stage: document.getElementById('plan-stage'),
        svg: document.getElementById('plan-svg'),
        layerRooms: document.getElementById('layer-rooms'),
        layerSanitary: document.getElementById('layer-sanitary'),
        layerClearances: document.getElementById('layer-clearances'),
        layerOpenings: document.getElementById('layer-openings'),
        layerDimensions: document.getElementById('layer-dimensions'),
        layerTape: document.getElementById('layer-tape'),
        layerFurniture: document.getElementById('layer-furniture'),
        layerRotateHandles: document.getElementById('layer-rotate-handles'),
        statusBanner: document.getElementById('status-banner'),
        statusMessage: document.getElementById('status-message'),
        statusClose: document.getElementById('status-close'),
        zoomLabel: document.getElementById('zoom-label'),
        btnToolTape: document.getElementById('btn-tool-tape'),
        selectSnapStep: document.getElementById('select-snap-step'),
        toggleDimensions: document.getElementById('toggle-dimensions'),
        toggleClearances: document.getElementById('toggle-clearances'),
        toggleSecondaryRooms: document.getElementById('toggle-secondary-rooms'),
        selectedEmpty: document.getElementById('selected-empty'),
        selectedDetails: document.getElementById('selected-details'),
        selColorDot: document.getElementById('sel-color-dot'),
        selName: document.getElementById('sel-name'),
        selMeta: document.getElementById('sel-meta'),
        selBadge: document.getElementById('sel-badge'),
        selFurnitureActions: document.getElementById('sel-furniture-actions'),
        selOpeningControls: document.getElementById('sel-opening-controls'),
        selOpeningWall: document.getElementById('sel-opening-wall'),
        selOpeningWidth: document.getElementById('sel-opening-width'),
        selDoorSwingRow: document.getElementById('sel-door-swing-row'),
        selPosBox: document.getElementById('sel-pos-box'),
        selRoomContext: document.getElementById('sel-room-context'),
        selWarningBox: document.getElementById('sel-warning-box'),
        selNameInput: document.getElementById('sel-name-input'),
        selPosX: document.getElementById('sel-pos-x'),
        selPosY: document.getElementById('sel-pos-y'),
        selRotDeg: document.getElementById('sel-rot-deg'),
        selDimW: document.getElementById('sel-dim-w'),
        selDimD: document.getElementById('sel-dim-d'),
        placedFurnitureCount: document.getElementById('placed-furniture-count'),
        placedFurnitureList: document.getElementById('placed-furniture-list'),
        selClearancesList: document.getElementById('sel-clearances-list'),
        catalogBedroom: document.getElementById('catalog-bedroom'),
        catalogLiving: document.getElementById('catalog-living'),
        catalogOutdoor: document.getElementById('catalog-outdoor'),
        roomsEditorList: document.getElementById('rooms-editor-list'),
        openingsEditorList: document.getElementById('openings-editor-list'),
        totalArea: document.getElementById('total-area'),
        layerRoomHandles: document.getElementById('layer-room-handles'),
        wallTooltip: document.getElementById('wall-tooltip'),
        selRoomControls: document.getElementById('sel-room-controls'),
        selRoomArea: document.getElementById('sel-room-area'),
        selRoomW: document.getElementById('sel-room-w'),
        selRoomD: document.getElementById('sel-room-d'),
        selRoomX: document.getElementById('sel-room-x'),
        selRoomY: document.getElementById('sel-room-y'),
        selOpeningOffset: document.getElementById('sel-opening-offset'),
        btnSwingInside: document.getElementById('btn-swing-inside'),
        btnSwingOutside: document.getElementById('btn-swing-outside'),
        btnHingeLeft: document.getElementById('btn-hinge-left'),
        btnHingeRight: document.getElementById('btn-hinge-right'),
        sidebar: document.getElementById('sidebar'),
        sidebarBackdrop: document.getElementById('sidebar-backdrop'),
        mobileSelection: document.getElementById('mobile-selection'),
        mobileSelName: document.getElementById('mobile-sel-name'),
        zoomLabelMobile: document.getElementById('m-zoom-label'),
        planPhoto: document.getElementById('plan-photo'),
        areaList: document.getElementById('area-list'),
        appTitle: document.getElementById('app-title'),
        appArea: document.getElementById('app-area'),
        setupModal: document.getElementById('setup-modal'),
        setupStep1: document.getElementById('setup-step-1'),
        setupStep2: document.getElementById('setup-step-2'),
        setupStep3: document.getElementById('setup-step-3'),
        setupBack: document.getElementById('setup-back'),
        setupNext: document.getElementById('setup-next'),
        setupSample: document.getElementById('setup-sample'),
        setupClose: document.getElementById('setup-close'),
        setupPhotoInput: document.getElementById('setup-photo-input'),
        setupCamera: document.getElementById('setup-camera'),
        setupCameraInput: document.getElementById('setup-camera-input'),
        setupPhotoImg: document.getElementById('setup-photo-img'),
        setupPhotoEmpty: document.getElementById('setup-photo-empty'),
        setupPhotoPreview: document.getElementById('setup-photo-preview'),
        setupArea: document.getElementById('setup-area'),
        setupName: document.getElementById('setup-name'),
        setupBalcony: document.getElementById('setup-balcony'),
        setupWc: document.getElementById('setup-wc'),
        setupError: document.getElementById('setup-error'),
        setupPreview: document.getElementById('setup-preview'),
        setupDrop: document.getElementById('setup-drop'),
        setupModeRooms: document.getElementById('setup-mode-rooms'),
        setupModeArea: document.getElementById('setup-mode-area'),
        setupRoomsPanel: document.getElementById('setup-rooms-panel'),
        setupAreaPanel: document.getElementById('setup-area-panel'),
        setupRows: document.getElementById('setup-rows'),
        setupAddRow: document.getElementById('setup-add-row'),
        setupRoomsTotal: document.getElementById('setup-rooms-total'),
        setupOcr: document.getElementById('setup-ocr'),
        setupOcrStatus: document.getElementById('setup-ocr-status'),
        setupStep3Title: document.getElementById('setup-step3-title'),
        setupStep3Hint: document.getElementById('setup-step3-hint'),
        setupStep3Note: document.getElementById('setup-step3-note'),
        photoInput: document.getElementById('photo-input'),
        photoControls: document.getElementById('photo-controls'),
        photoHint: document.getElementById('photo-hint'),
        photoOpacity: document.getElementById('photo-opacity'),
        photoScale: document.getElementById('photo-scale'),
        photoRotation: document.getElementById('photo-rotation'),
        photoX: document.getElementById('photo-x'),
        photoY: document.getElementById('photo-y'),
        photoDragMode: document.getElementById('photo-drag-mode'),
        togglePhoto: document.getElementById('toggle-photo'),
        photoToggleWrap: document.getElementById('photo-toggle-wrap'),
        btnPhotoAdd: document.getElementById('btn-photo-add'),
        btnPhotoFit: document.getElementById('btn-photo-fit'),
        btnPhotoRemove: document.getElementById('btn-photo-remove'),
      };

      // Hilfsfunktionen
      function fmtMeters(val) {
        const rounded = Math.round(val * 1000) / 1000;
        const decimals = Math.abs(rounded * 100 - Math.round(rounded * 100)) > 0.05 ? 3 : 2;
        return rounded.toFixed(decimals).replace('.', ',') + ' m';
      }

      function fmtCm(valMeters) {
        return Math.round(valMeters * 100) + ' cm';
      }

      function clamp(val, min, max) {
        return Math.max(min, Math.min(max, val));
      }

      function snapMeters(valMeters) {
        if (!state.snapCm || state.snapCm <= 0) {
          return Math.round(valMeters * 100) / 100;
        }
        const stepMeters = state.snapCm / 100;
        return Math.round(valMeters / stepMeters) * stepMeters;
      }

      function generateId(prefix) {
        return prefix + '-' + Math.random().toString(36).slice(2, 9);
      }

      let statusTimeout = null;
      function showMessage(text, tone = 'info') {
        if (!els.statusBanner || !els.statusMessage) return;
        els.statusMessage.textContent = text;
        els.statusBanner.classList.remove('hidden', 'bg-brand-50', 'border-brand-200', 'text-brand-900', 'bg-emerald-50', 'border-emerald-200', 'text-emerald-900', 'bg-amber-50', 'border-amber-200', 'text-amber-900', 'bg-rose-50', 'border-rose-200', 'text-rose-900');
        if (tone === 'success') {
          els.statusBanner.classList.add('bg-emerald-50', 'border-emerald-200', 'text-emerald-900');
        } else if (tone === 'warn') {
          els.statusBanner.classList.add('bg-amber-50', 'border-amber-200', 'text-amber-900');
        } else if (tone === 'error') {
          els.statusBanner.classList.add('bg-rose-50', 'border-rose-200', 'text-rose-900');
        } else {
          els.statusBanner.classList.add('bg-brand-50', 'border-brand-200', 'text-brand-900');
        }
        clearTimeout(statusTimeout);
        statusTimeout = setTimeout(() => {
          els.statusBanner.classList.add('hidden');
        }, 4500);
      }

      if (els.statusClose) {
        els.statusClose.addEventListener('click', () => els.statusBanner.classList.add('hidden'));
      }

      function getVisibleRooms() {
        return state.showSecondaryRooms ? state.rooms : state.rooms.filter((r) => r.primary);
      }

      // ---------- Wände verschieben, kürzen, verlängern ----------
      const MIN_ROOM_METERS = 0.6;

      function round3(val) {
        return Number(val.toFixed(3));
      }

      function getRoomEdge(room, side) {
        if (side === 'left') return room.xMeters;
        if (side === 'right') return room.xMeters + room.widthMeters;
        if (side === 'top') return room.yMeters;
        return room.yMeters + room.depthMeters;
      }

      // Räume, die auf derselben Wandlinie liegen und den Raum überlappen
      function roomsSharingEdge(room, side, coord) {
        const horizontal = side === 'left' || side === 'right';
        const opposing = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' }[side];
        const lo = horizontal ? room.yMeters : room.xMeters;
        const hi = lo + (horizontal ? room.depthMeters : room.widthMeters);
        const result = [];
        for (const other of state.rooms) {
          if (other.id === room.id) continue;
          if (Math.abs(getRoomEdge(other, opposing) - coord) > 0.02) continue;
          const olo = horizontal ? other.yMeters : other.xMeters;
          const ohi = olo + (horizontal ? other.depthMeters : other.widthMeters);
          if (Math.min(hi, ohi) - Math.max(lo, olo) > 0.05) result.push(other);
        }
        return result;
      }

      // Setzt eine Wand auf eine neue Position; angrenzende Räume wandern mit
      function setWallPosition(room, side, targetCoord, opts = {}) {
        const horizontal = side === 'left' || side === 'right';
        const coordKey = horizontal ? 'xMeters' : 'yMeters';
        const sizeKey = horizontal ? 'widthMeters' : 'depthMeters';
        const current = getRoomEdge(room, side);
        const neighbours = roomsSharingEdge(room, side, current);

        let delta = (opts.free ? targetCoord : snapMeters(targetCoord)) - current;
        if (!Number.isFinite(delta)) return false;

        let minDelta = -Infinity;
        let maxDelta = Infinity;
        if (side === 'right' || side === 'bottom') {
          minDelta = Math.max(minDelta, MIN_ROOM_METERS - room[sizeKey]);
          for (const n of neighbours) maxDelta = Math.min(maxDelta, n[sizeKey] - MIN_ROOM_METERS);
        } else {
          maxDelta = Math.min(maxDelta, room[sizeKey] - MIN_ROOM_METERS);
          for (const n of neighbours) minDelta = Math.max(minDelta, MIN_ROOM_METERS - n[sizeKey]);
          minDelta = Math.max(minDelta, -room[coordKey]);
        }

        delta = Math.max(minDelta, Math.min(maxDelta, delta));
        if (!Number.isFinite(delta) || Math.abs(delta) < 0.0005) return false;

        if (side === 'right' || side === 'bottom') {
          room[sizeKey] = round3(room[sizeKey] + delta);
        } else {
          room[coordKey] = round3(room[coordKey] + delta);
          room[sizeKey] = round3(room[sizeKey] - delta);
        }

        const nCoordKey = horizontal ? 'xMeters' : 'yMeters';
        const nSizeKey = horizontal ? 'widthMeters' : 'depthMeters';
        for (const n of neighbours) {
          if (side === 'right' || side === 'bottom') {
            n[nCoordKey] = round3(n[nCoordKey] + delta);
            n[nSizeKey] = round3(n[nSizeKey] - delta);
          } else {
            n[nSizeKey] = round3(n[nSizeKey] + delta);
          }
        }
        return true;
      }

      // Griffe an den vier Wänden des ausgewählten Raums
      function renderRoomHandles() {
        if (!els.layerRoomHandles) return;
        els.layerRoomHandles.innerHTML = '';
        if (state.selected?.kind !== 'room') return;
        const room = state.rooms.find((r) => r.id === state.selected.id);
        if (!room) return;

        const x = room.xMeters * SCALE;
        const y = room.yMeters * SCALE;
        const w = room.widthMeters * SCALE;
        const d = room.depthMeters * SCALE;
        const HIT = 34; // Trefferbreite für Finger

        const addHandle = (side, left, top, width, height, cls) => {
          const el = document.createElement('div');
          el.className = 'wall-handle drag-none ' + cls;
          el.dataset.roomId = room.id;
          el.dataset.side = side;
          el.style.left = `${left}px`;
          el.style.top = `${top}px`;
          el.style.width = `${width}px`;
          el.style.height = `${height}px`;
          el.addEventListener('pointerdown', onRoomHandlePointerDown);
          els.layerRoomHandles.appendChild(el);
        };

        addHandle('left', x - HIT / 2, y, HIT, d, 'edge-v');
        addHandle('right', x + w - HIT / 2, y, HIT, d, 'edge-v');
        addHandle('top', x, y - HIT / 2, w, HIT, 'edge-h');
        addHandle('bottom', x, y + d - HIT / 2, w, HIT, 'edge-h');

        // Beschriftung der Wandlängen
        const label = document.createElement('div');
        label.className = 'absolute pointer-events-none text-[10px] font-bold text-brand-700 bg-white/90 rounded px-1';
        label.style.left = `${x + w / 2}px`;
        label.style.top = `${y - 26}px`;
        label.style.transform = 'translateX(-50%)';
        label.textContent = `${room.name}: ${fmtMeters(room.widthMeters)} × ${fmtMeters(room.depthMeters)}`;
        els.layerRoomHandles.appendChild(label);
      }

      function onRoomHandlePointerDown(e) {
        if (e.button !== undefined && e.button !== 0) return;
        e.stopPropagation();
        e.preventDefault();
        const roomId = e.currentTarget.dataset.roomId;
        const side = e.currentTarget.dataset.side;
        const room = state.rooms.find((r) => r.id === roomId);
        if (!room) return;
        const pt = screenToWorld(e.clientX, e.clientY);
        state.roomDrag = {
          roomId,
          side,
          startCoord: side === 'left' || side === 'right' ? pt.x : pt.y,
          startEdge: getRoomEdge(room, side),
        };
        e.currentTarget.classList.add('active');
        showWallTooltip(room, side);
      }

      function showWallTooltip(room, side) {
        if (!els.wallTooltip) return;
        const horizontal = side === 'left' || side === 'right';
        const edge = getRoomEdge(room, side);
        const size = horizontal ? room.widthMeters : room.depthMeters;
        const labels = { left: 'Linke Wand', right: 'Rechte Wand', top: 'Obere Wand', bottom: 'Untere Wand' };
        els.wallTooltip.textContent = `${labels[side]}: ${fmtMeters(edge)} · Raum ${fmtMeters(size)}`;
        els.wallTooltip.style.left = `${horizontal ? edge * SCALE : (room.xMeters + room.widthMeters / 2) * SCALE}px`;
        els.wallTooltip.style.top = `${horizontal ? (room.yMeters + room.depthMeters / 2) * SCALE : edge * SCALE}px`;
        els.wallTooltip.classList.remove('hidden');
      }

      function hideWallTooltip() {
        if (els.wallTooltip) els.wallTooltip.classList.add('hidden');
      }

      // Aktiven Zustand eines Umschalt-Buttons einfärben
      function paintToggle(btn, active) {
        if (!btn) return;
        btn.classList.toggle('bg-brand-600', active);
        btn.classList.toggle('text-white', active);
        btn.classList.toggle('border-brand-600', active);
        btn.classList.toggle('bg-white', !active);
        btn.classList.toggle('text-slate-700', !active);
        btn.classList.toggle('border-slate-300', !active);
      }

      // ---------- Handy-Bedienung ----------
      function isMobile() {
        return window.matchMedia('(max-width: 1023px)').matches;
      }

      function openSidebar() {
        if (!els.sidebar) return;
        els.sidebar.classList.remove('translate-x-full');
        if (els.sidebarBackdrop) els.sidebarBackdrop.classList.remove('hidden');
      }

      function closeSidebar() {
        if (!els.sidebar || !isMobile()) return;
        els.sidebar.classList.add('translate-x-full');
        if (els.sidebarBackdrop) els.sidebarBackdrop.classList.add('hidden');
      }

      function syncMobileSelection() {
        if (!els.mobileSelection) return;
        const sel = state.selected;
        let label = '';
        if (sel?.kind === 'furniture') label = state.furniture.find((f) => f.id === sel.id)?.name || '';
        else if (sel?.kind === 'opening') label = 'Tür / Fenster';
        else if (sel?.kind === 'room') label = state.rooms.find((r) => r.id === sel.id)?.name || '';
        if (label) {
          els.mobileSelName.textContent = label;
          els.mobileSelection.classList.remove('hidden');
        } else {
          els.mobileSelection.classList.add('hidden');
        }
      }

      function applyZoom(next) {
        state.zoom = clamp(Number(next.toFixed(3)), 0.15, 2);
        els.stage.style.transform = `scale(${state.zoom})`;
        els.stage.style.transformOrigin = 'top left';
        const label = `${Math.round(state.zoom * 100)}%`;
        if (els.zoomLabel) els.zoomLabel.textContent = label;
        if (els.zoomLabelMobile) els.zoomLabelMobile.textContent = label;
      }

      function fitToViewport() {
        const b = planBounds();
        const vw = els.viewport.clientWidth - 28;
        const planWidthPx = Math.max(b.width, 2) * SCALE;
        const z = vw > 120 ? vw / planWidthPx : 1;
        applyZoom(clamp(z, 0.15, 1.6));
        if (els.viewport && typeof els.viewport.scrollTo === 'function') {
          els.viewport.scrollTo({
            left: Math.max(0, (b.x - 0.3) * SCALE * state.zoom),
            top: Math.max(0, (b.y - 0.3) * SCALE * state.zoom),
            behavior: 'auto',
          });
        }
      }

      // Rotierte Bounding-Box eines Möbelstücks
      function getRotatedBounds(item) {
        const w = item.widthMeters;
        const d = item.depthMeters;
        const rad = ((item.rotation || 0) * Math.PI) / 180;
        const cos = Math.abs(Math.cos(rad));
        const sin = Math.abs(Math.sin(rad));
        const effW = w * cos + d * sin;
        const effD = w * sin + d * cos;
        const cx = item.xMeters + w / 2;
        const cy = item.yMeters + d / 2;
        return {
          left: cx - effW / 2,
          top: cy - effD / 2,
          right: cx + effW / 2,
          bottom: cy + effD / 2,
          width: effW,
          depth: effD,
          cx,
          cy,
        };
      }

      // Lokales Hit-Testing in den gedrehten Möbelkoordinaten [-w/2, w/2] x [-d/2, d/2]
      function hitTestFurnitureLocal(item, worldPt) {
        const cx = item.xMeters + item.widthMeters / 2;
        const cy = item.yMeters + item.depthMeters / 2;
        const dx = worldPt.x - cx;
        const dy = worldPt.y - cy;
        const rad = -((item.rotation || 0) * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        const localX = dx * cos - dy * sin;
        const localY = dx * sin + dy * cos;
        const halfW = item.widthMeters / 2;
        const halfD = item.depthMeters / 2;
        return Math.abs(localX) <= halfW && Math.abs(localY) <= halfD;
      }

      function findFurnitureAtWorldPoint(worldPt) {
        if (state.selected?.kind === 'furniture') {
          const selItem = state.furniture.find((f) => f.id === state.selected.id);
          if (selItem && hitTestFurnitureLocal(selItem, worldPt)) {
            return selItem;
          }
        }
        for (let i = state.furniture.length - 1; i >= 0; i--) {
          const item = state.furniture[i];
          if (hitTestFurnitureLocal(item, worldPt)) {
            return item;
          }
        }
        return null;
      }

      function findContainingRoom(item) {
        const b = getRotatedBounds(item);
        const visibleRooms = getVisibleRooms();
        let bestRoom = null;
        let bestOverlap = 0;

        for (const room of visibleRooms) {
          const rx1 = room.xMeters;
          const ry1 = room.yMeters;
          const rx2 = room.xMeters + room.widthMeters;
          const ry2 = room.yMeters + room.depthMeters;
          const overlapW = Math.max(0, Math.min(b.right, rx2) - Math.max(b.left, rx1));
          const overlapD = Math.max(0, Math.min(b.bottom, ry2) - Math.max(b.top, ry1));
          const area = overlapW * overlapD;
          if (area > bestOverlap) {
            bestOverlap = area;
            bestRoom = room;
          }
        }
        return bestRoom;
      }

      function getOpeningGeometry(opening, room) {
        const rx = room.xMeters;
        const ry = room.yMeters;
        const rw = room.widthMeters;
        const rd = room.depthMeters;
        const w = opening.widthMeters;

        if (opening.wall === 'top' || opening.wall === 'bottom') {
          const maxOff = Math.max(0, rw - w);
          const off = clamp(opening.offsetMeters, 0, maxOff);
          const y = opening.wall === 'top' ? ry : ry + rd;
          return {
            x1: rx + off,
            y1: y,
            x2: rx + off + w,
            y2: y,
            offset: off,
            remBefore: off,
            remAfter: Math.max(0, rw - (off + w)),
            isHorizontal: true,
          };
        } else {
          const maxOff = Math.max(0, rd - w);
          const off = clamp(opening.offsetMeters, 0, maxOff);
          const x = opening.wall === 'left' ? rx : rx + rw;
          return {
            x1: x,
            y1: ry + off,
            x2: x,
            y2: ry + off + w,
            offset: off,
            remBefore: off,
            remAfter: Math.max(0, rd - (off + w)),
            isHorizontal: false,
          };
        }
      }

      function getDoorSwingRect(opening, room) {
        const g = getOpeningGeometry(opening, room);
        const w = opening.widthMeters;
        const inside = opening.swingInside !== false;
        if (opening.wall === 'top') {
          return { left: g.x1, right: g.x2, top: inside ? g.y1 : g.y1 - w, bottom: inside ? g.y1 + w : g.y1 };
        }
        if (opening.wall === 'bottom') {
          return { left: g.x1, right: g.x2, top: inside ? g.y1 - w : g.y1, bottom: inside ? g.y1 : g.y1 + w };
        }
        if (opening.wall === 'left') {
          return { left: inside ? g.x1 : g.x1 - w, right: inside ? g.x1 + w : g.x1, top: g.y1, bottom: g.y2 };
        }
        return { left: inside ? g.x1 - w : g.x1, right: inside ? g.x1 : g.x1 + w, top: g.y1, bottom: g.y2 };
      }

      function analyzeItemIssues(item) {
        const warnings = [];
        const b = getRotatedBounds(item);
        const room = findContainingRoom(item);

        if (!room) {
          warnings.push('Liegt außerhalb eines Raumes.');
          return { warnings, room: null, outOfBounds: true, collidesFurniture: false, blocksDoor: false };
        }

        const tol = 0.015;
        const outOfBounds =
          b.left < room.xMeters - tol ||
          b.top < room.yMeters - tol ||
          b.right > room.xMeters + room.widthMeters + tol ||
          b.bottom > room.yMeters + room.depthMeters + tol;

        if (outOfBounds) {
          warnings.push(`Ragt über die Wand von „${room.name}“ hinaus.`);
        }

        let collidesFurniture = false;
        for (const other of state.furniture) {
          if (other.id === item.id) continue;
          const ob = getRotatedBounds(other);
          const overlapX = Math.min(b.right, ob.right) - Math.max(b.left, ob.left);
          const overlapY = Math.min(b.bottom, ob.bottom) - Math.max(b.top, ob.top);
          if (overlapX > 0.015 && overlapY > 0.015) {
            collidesFurniture = true;
            warnings.push(`Überschneidet sich mit „${other.name}“.`);
            break;
          }
        }

        let blocksDoor = false;
        const roomDoors = state.openings.filter((o) => o.roomId === room.id && o.kind === 'door');
        for (const door of roomDoors) {
          const sr = getDoorSwingRect(door, room);
          const overlapX = Math.min(b.right, sr.right) - Math.max(b.left, sr.left);
          const overlapY = Math.min(b.bottom, sr.bottom) - Math.max(b.top, sr.top);
          if (overlapX > 0.02 && overlapY > 0.02) {
            blocksDoor = true;
            warnings.push('Blockiert den Schwenkbereich einer Tür.');
            break;
          }
        }

        return { warnings, room, outOfBounds, collidesFurniture, blocksDoor };
      }

      function computeClearances(item) {
        const room = findContainingRoom(item);
        if (!room) return [];
        const b = getRotatedBounds(item);
        const itemsInRoom = state.furniture.filter((f) => f.id !== item.id && findContainingRoom(f)?.id === room.id);

        const directions = [
          { key: 'left', label: 'Links (West)' },
          { key: 'right', label: 'Rechts (Ost)' },
          { key: 'top', label: 'Oben (Nord)' },
          { key: 'bottom', label: 'Unten (Süd)' },
        ];

        return directions.map((dir) => {
          let dist = 0;
          let target = 'Wand';
          let x1 = 0, y1 = 0, x2 = 0, y2 = 0;

          if (dir.key === 'left') {
            dist = Math.max(0, b.left - room.xMeters);
            x1 = room.xMeters;
            x2 = b.left;
            y1 = y2 = b.cy;
            for (const other of itemsInRoom) {
              const ob = getRotatedBounds(other);
              const overlapY = Math.min(b.bottom, ob.bottom) - Math.max(b.top, ob.top);
              if (overlapY > 0.05 && ob.right <= b.left + 0.01) {
                const d = Math.max(0, b.left - ob.right);
                if (d < dist) {
                  dist = d;
                  target = other.name;
                  x1 = ob.right;
                }
              }
            }
          } else if (dir.key === 'right') {
            dist = Math.max(0, room.xMeters + room.widthMeters - b.right);
            x1 = b.right;
            x2 = room.xMeters + room.widthMeters;
            y1 = y2 = b.cy;
            for (const other of itemsInRoom) {
              const ob = getRotatedBounds(other);
              const overlapY = Math.min(b.bottom, ob.bottom) - Math.max(b.top, ob.top);
              if (overlapY > 0.05 && ob.left >= b.right - 0.01) {
                const d = Math.max(0, ob.left - b.right);
                if (d < dist) {
                  dist = d;
                  target = other.name;
                  x2 = ob.left;
                }
              }
            }
          } else if (dir.key === 'top') {
            dist = Math.max(0, b.top - room.yMeters);
            y1 = room.yMeters;
            y2 = b.top;
            x1 = x2 = b.cx;
            for (const other of itemsInRoom) {
              const ob = getRotatedBounds(other);
              const overlapX = Math.min(b.right, ob.right) - Math.max(b.left, ob.left);
              if (overlapX > 0.05 && ob.bottom <= b.top + 0.01) {
                const d = Math.max(0, b.top - ob.bottom);
                if (d < dist) {
                  dist = d;
                  target = other.name;
                  y1 = ob.bottom;
                }
              }
            }
          } else if (dir.key === 'bottom') {
            dist = Math.max(0, room.yMeters + room.depthMeters - b.bottom);
            y1 = b.bottom;
            y2 = room.yMeters + room.depthMeters;
            x1 = x2 = b.cx;
            for (const other of itemsInRoom) {
              const ob = getRotatedBounds(other);
              const overlapX = Math.min(b.right, ob.right) - Math.max(b.left, ob.left);
              if (overlapX > 0.05 && ob.top >= b.bottom - 0.01) {
                const d = Math.max(0, ob.top - b.bottom);
                if (d < dist) {
                  dist = d;
                  target = other.name;
                  y2 = ob.top;
                }
              }
            }
          }

          return { ...dir, distMeters: dist, target, x1, y1, x2, y2 };
        });
      }

      // SVG-Element-Helfer
      function svgEl(tag, attrs = {}) {
        const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
        for (const [k, v] of Object.entries(attrs)) {
          el.setAttribute(k, String(v));
        }
        return el;
      }

      function renderRoomsAndSanitary() {
        els.layerRooms.innerHTML = '';
        els.layerSanitary.innerHTML = '';
        const rooms = getVisibleRooms();

        for (const room of rooms) {
          const x = room.xMeters * SCALE;
          const y = room.yMeters * SCALE;
          const w = room.widthMeters * SCALE;
          const d = room.depthMeters * SCALE;

          // Raumfläche
          const rect = svgEl('rect', {
            x,
            y,
            width: w,
            height: d,
            fill: room.fill || '#ffffff',
            stroke: room.isBalcony ? '#16a34a' : '#1e293b',
            'stroke-width': room.isBalcony ? 3 : WALL_THICKNESS,
            'stroke-dasharray': room.isBalcony ? '8 4' : 'none',
            rx: 2,
          });
          els.layerRooms.appendChild(rect);

          // Raumtitel & Fläche
          const area = room.officialArea || Number((room.widthMeters * room.depthMeters).toFixed(2));
          const title = svgEl('text', {
            x: x + w / 2,
            y: y + (room.primary ? 28 : d / 2 - 4),
            'text-anchor': 'middle',
            fill: room.primary ? '#0f172a' : '#475569',
            'font-size': room.primary ? '15' : '12',
            'font-weight': '700',
            'pointer-events': 'none',
          });
          title.textContent = room.name;
          els.layerRooms.appendChild(title);

          const sub = svgEl('text', {
            x: x + w / 2,
            y: y + (room.primary ? 45 : d / 2 + 12),
            'text-anchor': 'middle',
            fill: '#64748b',
            'font-size': room.primary ? '11.5' : '10',
            'font-weight': '500',
            'pointer-events': 'none',
          });
          // Bemaßung: Werte aus der Wohnflächenberechnung haben Vorrang vor der Geometrie
          const labelW = room.officialWidth || room.widthMeters;
          const labelD = room.officialDepth || room.depthMeters;
          const labelA = room.officialArea || area;
          sub.textContent = `${fmtMeters(labelW)} × ${fmtMeters(labelD)} (${labelA.toFixed(2).replace('.', ',')} m²)`;
          els.layerRooms.appendChild(sub);

          // Fest installierte Sanitärobjekte & Küchenzeile als Orientierung in Nebenräumen
          if (!room.primary) {
            if (room.id === 'bathroom') {
              // Badewanne unten (1,70 x 0,75 m)
              els.layerSanitary.appendChild(svgEl('rect', {
                x: x + 12,
                y: y + d - 82,
                width: 170,
                height: 70,
                rx: 10,
                fill: 'url(#sanitary-hatch)',
                stroke: '#94a3b8',
                'stroke-width': 1.5,
              }));
              // Waschbecken oben
              els.layerSanitary.appendChild(svgEl('ellipse', {
                cx: x + 85,
                cy: y + 32,
                rx: 28,
                ry: 20,
                fill: '#f1f5f9',
                stroke: '#94a3b8',
                'stroke-width': 1.5,
              }));
              // WC links
              els.layerSanitary.appendChild(svgEl('rect', {
                x: x + 10,
                y: y + 105,
                width: 48,
                height: 36,
                rx: 8,
                fill: '#f1f5f9',
                stroke: '#94a3b8',
                'stroke-width': 1.5,
              }));
            } else if (room.id === 'kitchen') {
              // Küchenzeile rechts (0,60 m tief)
              els.layerSanitary.appendChild(svgEl('rect', {
                x: x + w - 64,
                y: y + 10,
                width: 56,
                height: d - 20,
                fill: 'url(#sanitary-hatch)',
                stroke: '#94a3b8',
                'stroke-width': 1.5,
              }));
            } else if (room.id === 'wc') {
              els.layerSanitary.appendChild(svgEl('rect', {
                x: x + 10,
                y: y + 16,
                width: 46,
                height: 34,
                rx: 8,
                fill: '#f1f5f9',
                stroke: '#94a3b8',
                'stroke-width': 1.5,
              }));
            }
          }
        }

        // Durchgehende Wandlinien aus der aktuellen Geometrie ableiten,
        // damit sie beim Verschieben einer Wand automatisch mitwandern.
        const bedroom = state.rooms.find((r) => r.id === 'bedroom');
        const living = state.rooms.find((r) => r.id === 'living');

        if (bedroom && living) {
          const eastX = (bedroom.xMeters + bedroom.widthMeters) * SCALE;
          els.layerRooms.appendChild(svgEl('line', {
            x1: eastX,
            y1: bedroom.yMeters * SCALE - WALL_THICKNESS / 2,
            x2: eastX,
            y2: (living.yMeters + living.depthMeters) * SCALE + WALL_THICKNESS / 2,
            stroke: '#1e293b',
            'stroke-width': WALL_THICKNESS,
            'stroke-linecap': 'square',
          }));

          const livingTopY = living.yMeters * SCALE;
          els.layerRooms.appendChild(svgEl('line', {
            x1: living.xMeters * SCALE - WALL_THICKNESS / 2,
            y1: livingTopY,
            x2: eastX + WALL_THICKNESS / 2,
            y2: livingTopY,
            stroke: '#1e293b',
            'stroke-width': WALL_THICKNESS,
            'stroke-linecap': 'square',
          }));
        }
      }
      function renderOpenings() {
        els.layerOpenings.innerHTML = '';
        const visibleRoomIds = new Set(getVisibleRooms().map((r) => r.id));

        for (const op of state.openings) {
          if (!visibleRoomIds.has(op.roomId)) continue;
          const room = state.rooms.find((r) => r.id === op.roomId);
          if (!room) continue;

          const g = getOpeningGeometry(op, room);
          const x1 = g.x1 * SCALE;
          const y1 = g.y1 * SCALE;
          const x2 = g.x2 * SCALE;
          const y2 = g.y2 * SCALE;
          const wPx = op.widthMeters * SCALE;
          const isSelected = state.selected?.kind === 'opening' && state.selected?.id === op.id;

          const group = svgEl('g', {
            class: 'cursor-pointer',
            'data-opening-id': op.id,
          });

          // Wanddurchbruch (weißer Hintergrund)
          group.appendChild(svgEl('line', {
            x1,
            y1,
            x2,
            y2,
            stroke: '#ffffff',
            'stroke-width': WALL_THICKNESS + 3,
            'stroke-linecap': 'butt',
          }));

          if (op.kind === 'window') {
            // Fenster-Rahmen & Lichtkegel
            group.appendChild(svgEl('line', {
              x1,
              y1,
              x2,
              y2,
              stroke: isSelected ? '#2563eb' : '#0284c7',
              'stroke-width': 6,
            }));
            group.appendChild(svgEl('line', {
              x1,
              y1,
              x2,
              y2,
              stroke: '#e0f2fe',
              'stroke-width': 2,
            }));

            // Dezenter Tageslicht-Einfall
            if (g.isHorizontal) {
              const ly = op.wall === 'top' ? y1 + 6 : y1 - 46;
              group.appendChild(svgEl('rect', {
                x: x1,
                y: ly,
                width: wPx,
                height: 40,
                fill: 'url(#window-light-grad)',
                'pointer-events': 'none',
              }));
            }
          } else {
            // Türblatt & Schwenkviertelkreis
            const inside = op.swingInside !== false;
            const hingeLeft = op.hingeLeft !== false;
            let hx = x1, hy = y1, lx = x2, ly = y2, ax = x2, ay = y2;

            if (op.wall === 'top') {
              hx = hingeLeft ? x1 : x2;
              hy = y1;
              lx = hx;
              ly = inside ? y1 + wPx : y1 - wPx;
              ax = hingeLeft ? x2 : x1;
              ay = y1;
            } else if (op.wall === 'bottom') {
              hx = hingeLeft ? x1 : x2;
              hy = y1;
              lx = hx;
              ly = inside ? y1 - wPx : y1 + wPx;
              ax = hingeLeft ? x2 : x1;
              ay = y1;
            } else if (op.wall === 'left') {
              hx = x1;
              hy = hingeLeft ? y1 : y2;
              lx = inside ? x1 + wPx : x1 - wPx;
              ly = hy;
              ax = x1;
              ay = hingeLeft ? y2 : y1;
            } else {
              hx = x1;
              hy = hingeLeft ? y1 : y2;
              lx = inside ? x1 - wPx : x1 + wPx;
              ly = hy;
              ax = x1;
              ay = hingeLeft ? y2 : y1;
            }

            // Schwenkbereich-Fläche
            const sweepFlag =
              (op.wall === 'top' && inside === hingeLeft) ||
              (op.wall === 'bottom' && inside !== hingeLeft) ||
              (op.wall === 'left' && inside !== hingeLeft) ||
              (op.wall === 'right' && inside === hingeLeft)
                ? 0
                : 1;

            const arcPath = `M ${hx} ${hy} L ${lx} ${ly} A ${wPx} ${wPx} 0 0 ${sweepFlag} ${ax} ${ay} Z`;
            group.appendChild(svgEl('path', {
              d: arcPath,
              fill: isSelected ? 'rgba(37, 99, 235, 0.14)' : 'rgba(148, 163, 184, 0.12)',
              stroke: isSelected ? '#2563eb' : '#64748b',
              'stroke-width': 1.2,
              'stroke-dasharray': '4 3',
            }));

            // Türblatt
            group.appendChild(svgEl('line', {
              x1: hx,
              y1: hy,
              x2: lx,
              y2: ly,
              stroke: isSelected ? '#1d4ed8' : '#334155',
              'stroke-width': 3,
              'stroke-linecap': 'round',
            }));
          }

          // Greif-Zone zum Verschieben entlang der Wand
          group.appendChild(svgEl('line', {
            x1,
            y1,
            x2,
            y2,
            stroke: 'transparent',
            'stroke-width': 20,
          }));

          group.addEventListener('pointerdown', (e) => {
            if (state.tapeMode) return;
            e.stopPropagation();
            selectEntity('opening', op.id);
            const pt = screenToWorld(e.clientX, e.clientY);
            state.drag = {
              kind: 'opening',
              id: op.id,
              startOffset: op.offsetMeters,
              startPointer: g.isHorizontal ? pt.x : pt.y,
              isHorizontal: g.isHorizontal,
            };
          });

          els.layerOpenings.appendChild(group);
        }
      }

      function drawDimensionLine(parent, x1, y1, x2, y2, label, color = '#475569', offsetTextY = -5) {
        const g = svgEl('g', { 'pointer-events': 'none' });
        g.appendChild(svgEl('line', {
          x1,
          y1,
          x2,
          y2,
          stroke: color,
          'stroke-width': 1.2,
        }));

        const isHoriz = Math.abs(y2 - y1) < 1;
        if (isHoriz) {
          g.appendChild(svgEl('line', { x1, y1: y1 - 4, x2: x1, y2: y1 + 4, stroke: color, 'stroke-width': 1.2 }));
          g.appendChild(svgEl('line', { x1: x2, y1: y2 - 4, x2: x2, y2: y2 + 4, stroke: color, 'stroke-width': 1.2 }));
        } else {
          g.appendChild(svgEl('line', { x1: x1 - 4, y1, x2: x1 + 4, y2: y1, stroke: color, 'stroke-width': 1.2 }));
          g.appendChild(svgEl('line', { x1: x2 - 4, y1: y2, x2: x2 + 4, y2: y2, stroke: color, 'stroke-width': 1.2 }));
        }

        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        const txt = svgEl('text', {
          x: isHoriz ? mx : mx - 6,
          y: isHoriz ? my + offsetTextY : my,
          'text-anchor': isHoriz ? 'middle' : 'end',
          'dominant-baseline': isHoriz ? 'auto' : 'middle',
          fill: color,
          'font-size': '10.5',
          'font-weight': '600',
        });
        txt.textContent = label;
        g.appendChild(txt);
        parent.appendChild(g);
      }

      function renderDimensions() {
        els.layerDimensions.innerHTML = '';
        if (!state.showDimensions) return;

        const bedroom = state.rooms.find((r) => r.id === 'bedroom');
        const living = state.rooms.find((r) => r.id === 'living');

        if (bedroom) {
          const bx = bedroom.xMeters * SCALE;
          const by = bedroom.yMeters * SCALE;
          const bw = bedroom.widthMeters * SCALE;
          const bd = bedroom.depthMeters * SCALE;

          // Außenmaßketten Schlafen
          drawDimensionLine(els.layerDimensions, bx, by - 36, bx + bw, by - 36, fmtMeters(bedroom.widthMeters), '#1e293b', -6);
          drawDimensionLine(els.layerDimensions, bx - 32, by, bx - 32, by + bd, fmtMeters(bedroom.depthMeters), '#1e293b', -6);

          // Wandabschnitte Nord (Fenster) & Süd (Tür)
          const bedOps = state.openings.filter((o) => o.roomId === 'bedroom');
          for (const op of bedOps) {
            const g = getOpeningGeometry(op, bedroom);
            if (op.wall === 'top') {
              if (g.remBefore > 0.1) drawDimensionLine(els.layerDimensions, bx, by - 16, g.x1 * SCALE, by - 16, fmtMeters(g.remBefore), '#2563eb', -4);
              drawDimensionLine(els.layerDimensions, g.x1 * SCALE, by - 16, g.x2 * SCALE, by - 16, fmtMeters(op.widthMeters), '#0284c7', -4);
              if (g.remAfter > 0.1) drawDimensionLine(els.layerDimensions, g.x2 * SCALE, by - 16, bx + bw, by - 16, fmtMeters(g.remAfter), '#2563eb', -4);
            } else if (op.wall === 'bottom') {
              if (g.remBefore > 0.1) drawDimensionLine(els.layerDimensions, bx, by + bd - 12, g.x1 * SCALE, by + bd - 12, fmtMeters(g.remBefore), '#2563eb', -4);
              if (g.remAfter > 0.1) drawDimensionLine(els.layerDimensions, g.x2 * SCALE, by + bd - 12, bx + bw, by + bd - 12, fmtMeters(g.remAfter), '#2563eb', -4);
            }
          }
        }

        if (living) {
          const lx = living.xMeters * SCALE;
          const ly = living.yMeters * SCALE;
          const lw = living.widthMeters * SCALE;
          const ld = living.depthMeters * SCALE;

          // Außenmaßketten Wohnen
          drawDimensionLine(els.layerDimensions, lx - 32, ly, lx - 32, ly + ld, fmtMeters(living.depthMeters), '#1e293b', -6);
          drawDimensionLine(els.layerDimensions, lx, ly + ld + 22, lx + lw, ly + ld + 22, fmtMeters(living.widthMeters), '#1e293b', 13);

          // Wandabschnitte Nord (Flurtür) & Süd (Balkontür)
          const livOps = state.openings.filter((o) => o.roomId === 'living');
          for (const op of livOps) {
            const g = getOpeningGeometry(op, living);
            if (op.wall === 'top') {
              if (g.remBefore > 0.1) drawDimensionLine(els.layerDimensions, lx, ly + 16, g.x1 * SCALE, ly + 16, fmtMeters(g.remBefore), '#2563eb', -4);
              if (g.remAfter > 0.1) drawDimensionLine(els.layerDimensions, g.x2 * SCALE, ly + 16, lx + lw, ly + 16, fmtMeters(g.remAfter), '#2563eb', -4);
            } else if (op.wall === 'bottom') {
              if (g.remBefore > 0.1) drawDimensionLine(els.layerDimensions, lx, ly + ld - 12, g.x1 * SCALE, ly + ld - 12, fmtMeters(g.remBefore), '#2563eb', -4);
              if (g.remAfter > 0.1) drawDimensionLine(els.layerDimensions, g.x2 * SCALE, ly + ld - 12, lx + lw, ly + ld - 12, fmtMeters(g.remAfter), '#2563eb', -4);
            }
          }
        }
      }

      function renderClearancesLayer() {
        els.layerClearances.innerHTML = '';
        if (!state.showClearances) return;
        if (state.selected?.kind !== 'furniture') return;

        const item = state.furniture.find((f) => f.id === state.selected.id);
        if (!item) return;

        const clearances = computeClearances(item);
        for (const c of clearances) {
          if (c.distMeters < 0.03) continue;
          const x1 = c.x1 * SCALE;
          const y1 = c.y1 * SCALE;
          const x2 = c.x2 * SCALE;
          const y2 = c.y2 * SCALE;
          const isTight = c.distMeters < 0.6;
          const strokeColor = isTight ? '#e11d48' : '#059669';

          els.layerClearances.appendChild(svgEl('line', {
            x1,
            y1,
            x2,
            y2,
            stroke: strokeColor,
            'stroke-width': 1.6,
            'stroke-dasharray': '4 3',
          }));

          const mx = (x1 + x2) / 2;
          const my = (y1 + y2) / 2;
          const pill = svgEl('rect', {
            x: mx - 24,
            y: my - 9,
            width: 48,
            height: 18,
            rx: 6,
            fill: '#ffffff',
            stroke: strokeColor,
            'stroke-width': 1,
          });
          els.layerClearances.appendChild(pill);

          const txt = svgEl('text', {
            x: mx,
            y: my + 3.5,
            'text-anchor': 'middle',
            fill: strokeColor,
            'font-size': '10',
            'font-weight': '700',
          });
          txt.textContent = fmtCm(c.distMeters);
          els.layerClearances.appendChild(txt);
        }
      }

      function renderTapeLayer() {
        els.layerTape.innerHTML = '';
        if (state.tapePoints.length === 0) return;

        const p1 = state.tapePoints[0];
        const p2 = state.tapePoints[1] || state.tapeCursor;
        if (!p2) {
          els.layerTape.appendChild(svgEl('circle', {
            cx: p1.x * SCALE,
            cy: p1.y * SCALE,
            r: 5,
            fill: '#2563eb',
          }));
          return;
        }

        const x1 = p1.x * SCALE;
        const y1 = p1.y * SCALE;
        const x2 = p2.x * SCALE;
        const y2 = p2.y * SCALE;
        const distMeters = Math.hypot(p2.x - p1.x, p2.y - p1.y);

        els.layerTape.appendChild(svgEl('line', {
          x1,
          y1,
          x2,
          y2,
          stroke: '#2563eb',
          'stroke-width': 2.5,
          'stroke-dasharray': '6 3',
        }));

        els.layerTape.appendChild(svgEl('circle', { cx: x1, cy: y1, r: 4.5, fill: '#2563eb' }));
        els.layerTape.appendChild(svgEl('circle', { cx: x2, cy: y2, r: 4.5, fill: '#2563eb' }));

        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2 - 14;
        els.layerTape.appendChild(svgEl('rect', {
          x: mx - 42,
          y: my - 11,
          width: 84,
          height: 22,
          rx: 8,
          fill: '#1e3a8a',
        }));
        const label = svgEl('text', {
          x: mx,
          y: my + 4,
          'text-anchor': 'middle',
          fill: '#ffffff',
          'font-size': '11',
          'font-weight': '700',
        });
        label.textContent = `${fmtMeters(distMeters)} (${fmtCm(distMeters)})`;
        els.layerTape.appendChild(label);
      }
      function renderFurnitureLayer() {
        els.layerFurniture.innerHTML = '';
        if (els.layerRotateHandles) {
          els.layerRotateHandles.innerHTML = '';
        }

        for (const item of state.furniture) {
          const isSelected = state.selected?.kind === 'furniture' && state.selected?.id === item.id;
          const issues = analyzeItemIssues(item);
          const hasWarning = issues.warnings.length > 0;

          const wPx = item.widthMeters * SCALE;
          const dPx = item.depthMeters * SCALE;
          const leftPx = item.xMeters * SCALE;
          const topPx = item.yMeters * SCALE;

          const el = document.createElement('div');
          el.dataset.furnitureId = item.id;
          el.className =
            'drag-none pointer-events-auto absolute rounded-lg flex flex-col items-center justify-center text-center px-1 select-none cursor-grab active:cursor-grabbing transition-shadow ' +
            (isSelected
              ? 'ring-2 ring-brand-600 ring-offset-1 shadow-lg z-20'
              : hasWarning
              ? 'ring-2 ring-rose-500 shadow-md z-10'
              : 'shadow-xs hover:shadow-md z-10');

          el.style.left = `${leftPx}px`;
          el.style.top = `${topPx}px`;
          el.style.width = `${wPx}px`;
          el.style.height = `${dPx}px`;
          el.style.transform = `rotate(${item.rotation || 0}deg)`;
          el.style.transformOrigin = 'center center';
          el.style.backgroundColor = item.color || '#6366f1';
          el.style.border = hasWarning ? '2px solid #e11d48' : '1.5px solid rgba(15, 23, 42, 0.25)';

          // Klar erkennbare Vorderseite / Türfront-Markierung
          const frontBar = document.createElement('div');
          frontBar.className = 'absolute top-0 left-1 right-1 h-1.5 rounded-b bg-amber-200/90 border-b border-amber-950/30 pointer-events-none flex items-center justify-center';
          frontBar.title = 'Vorderseite / Türfront';
          el.appendChild(frontBar);

          const frontTag = document.createElement('span');
          frontTag.className = 'absolute top-1.5 left-1/2 -translate-x-1/2 px-1 rounded bg-slate-950/55 text-[8px] font-bold tracking-wider uppercase text-amber-100 pointer-events-none';
          frontTag.textContent = 'FRONT';
          if (wPx >= 48 && dPx >= 36) {
            el.appendChild(frontTag);
          }

          const minSide = Math.min(wPx, dPx);
          const titleSpan = document.createElement('span');
          titleSpan.className = 'text-white font-semibold leading-tight drop-shadow-xs pointer-events-none truncate max-w-full';
          titleSpan.style.fontSize = minSide < 42 ? '9px' : '11px';
          titleSpan.textContent = item.name;
          el.appendChild(titleSpan);

          if (Math.max(wPx, dPx) >= 55 && minSide >= 32) {
            const dimSpan = document.createElement('span');
            dimSpan.className = 'text-white/90 font-medium leading-tight pointer-events-none truncate max-w-full';
            dimSpan.style.fontSize = '9.5px';
            dimSpan.textContent = `${fmtMeters(item.widthMeters)} × ${fmtMeters(item.depthMeters)}`;
            el.appendChild(dimSpan);
          }

          el.addEventListener('pointerdown', (e) => {
            if (state.tapeMode || state.spacePressed || e.button !== 0) return;
            e.stopPropagation();
            e.preventDefault();
            const worldPt = screenToWorld(e.clientX, e.clientY);
            const hitItem = findFurnitureAtWorldPoint(worldPt) || item;
            selectEntity('furniture', hitItem.id, { switchTab: false });
            const dragInfo = {
              kind: 'furniture',
              id: hitItem.id,
              offsetX: worldPt.x - hitItem.xMeters,
              offsetY: worldPt.y - hitItem.yMeters,
              moved: false,
            };
            state.drag = dragInfo;
            state.dragging = dragInfo;
          });

          el.addEventListener('click', (e) => {
            e.stopPropagation();
            if (state.drag?.moved || state.dragging?.moved) {
              return;
            }
            selectEntity('furniture', item.id, { switchTab: true });
          });

          el.addEventListener('dblclick', (e) => {
            e.stopPropagation();
            e.preventDefault();
            selectEntity('furniture', item.id, { switchTab: false });
            rotateSelectedFurniture(90);
          });

          els.layerFurniture.appendChild(el);

          // Ausrufezeichen-Dreh-Handle (!) direkt am ausgewählten Möbelstück
          if (isSelected && els.layerRotateHandles) {
            const b = getRotatedBounds(item);
            const centerX = b.cx;
            const centerY = b.cy;
            const handleX = b.cx * SCALE;
            const handleY = b.top * SCALE - 30;
            const stemTop = handleY + 20;
            const stemBottom = b.top * SCALE;
            const stemHeight = Math.max(2, stemBottom - stemTop);

            const stem = document.createElement('div');
            stem.className = 'absolute w-0.5 bg-brand-600/80 pointer-events-none';
            stem.style.left = `${handleX}px`;
            stem.style.top = `${stemTop}px`;
            stem.style.height = `${stemHeight}px`;
            els.layerRotateHandles.appendChild(stem);

            const badge = document.createElement('button');
            badge.type = 'button';
            badge.setAttribute('aria-label', 'Möbel drehen (Klick: +90°, Ziehen: frei drehen)');
            badge.title = 'Klick: +90° drehen · Ziehen: frei drehen · Shift: 15°-Raster';
            badge.className =
              'drag-none pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center font-extrabold text-lg shadow-lg border-2 border-white cursor-grab active:cursor-grabbing transition-transform hover:scale-110 ' +
              (hasWarning ? 'bg-rose-600 text-white' : 'bg-brand-600 text-white');
            badge.style.left = `${handleX}px`;
            badge.style.top = `${handleY}px`;
            badge.style.minWidth = '40px';
            badge.style.minHeight = '40px';
            badge.textContent = '!';

            badge.addEventListener('pointerdown', (e) => {
              if (e.button !== 0) return;
              e.stopPropagation();
              e.preventDefault();
              selectEntity('furniture', item.id, { switchTab: false });
              // Bezugspunkt ist die Möbelmitte – unabhängig von der Badge-Position
              const startPt = screenToWorld(e.clientX, e.clientY);
              const startPointerAngle = (Math.atan2(startPt.y - centerY, startPt.x - centerX) * 180) / Math.PI;
              const rotInfo = {
                kind: 'rotate',
                id: item.id,
                centerX,
                centerY,
                startPointerAngle,
                startRotation: item.rotation || 0,
                moved: false,
              };
              state.rotating = rotInfo;
              state.drag = rotInfo;
            });

            els.layerRotateHandles.appendChild(badge);
          }
        }
      }

      function renderPlacedFurnitureList() {
        if (!els.placedFurnitureList || !els.placedFurnitureCount) return;
        els.placedFurnitureCount.textContent = `${state.furniture.length} Stück`;
        els.placedFurnitureList.innerHTML = '';

        for (const item of state.furniture) {
          const isSel = state.selected?.kind === 'furniture' && state.selected?.id === item.id;
          const room = findContainingRoom(item);
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className =
            'w-full text-left px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 transition ' +
            (isSel
              ? 'bg-brand-50 border-brand-300 text-brand-900 font-semibold'
              : 'bg-white border-slate-200 hover:bg-slate-100 text-slate-700');

          btn.innerHTML = `
            <span class="flex items-center gap-1.5 truncate">
              <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${item.color}"></span>
              <span class="truncate">${item.name}</span>
            </span>
            <span class="text-[11px] text-slate-500 shrink-0">${fmtMeters(item.widthMeters)}×${fmtMeters(item.depthMeters)}${room ? ' · ' + room.name : ''}</span>
          `;
          btn.addEventListener('click', () => {
            selectEntity('furniture', item.id);
          });
          els.placedFurnitureList.appendChild(btn);
        }
      }

      function renderInspector() {
        renderPlacedFurnitureList();

        if (!state.selected) {
          els.selectedEmpty.classList.remove('hidden');
          els.selectedDetails.classList.add('hidden');
          return;
        }

        els.selectedEmpty.classList.add('hidden');
        els.selectedDetails.classList.remove('hidden');
        els.selRoomControls?.classList.add('hidden');

        if (state.selected.kind === 'room') {
          const room = state.rooms.find((r) => r.id === state.selected.id);
          if (!room) {
            state.selected = null;
            renderInspector();
            return;
          }

          els.selFurnitureActions.classList.add('hidden');
          els.selOpeningControls.classList.add('hidden');
          els.selPosBox?.classList.add('hidden');
          els.selRoomControls?.classList.remove('hidden');

          els.selColorDot.style.backgroundColor = room.fill || '#ffffff';
          els.selName.textContent = room.name;
          els.selMeta.textContent = `${fmtMeters(room.widthMeters)} × ${fmtMeters(room.depthMeters)}`;
          if (els.selBadge) els.selBadge.textContent = 'Raum';
          els.selRoomArea.textContent = `${(room.widthMeters * room.depthMeters).toFixed(2).replace('.', ',')} m²`;
          els.selRoomW.value = Number(room.widthMeters.toFixed(2));
          els.selRoomD.value = Number(room.depthMeters.toFixed(2));
          els.selRoomX.value = Math.round(room.xMeters * 100);
          els.selRoomY.value = Math.round(room.yMeters * 100);
          return;
        }

        if (state.selected.kind === 'furniture') {
          const item = state.furniture.find((f) => f.id === state.selected.id);
          if (!item) {
            state.selected = null;
            renderInspector();
            return;
          }

          els.selFurnitureActions.classList.remove('hidden');
          els.selOpeningControls.classList.add('hidden');
          els.selPosBox?.classList.remove('hidden');

          els.selColorDot.style.backgroundColor = item.color;
          els.selName.textContent = item.name;
          els.selMeta.textContent = `${fmtMeters(item.widthMeters)} × ${fmtMeters(item.depthMeters)} · ${item.rotation || 0}°`;
          if (els.selBadge) els.selBadge.textContent = item.type || 'Möbel';

          const issues = analyzeItemIssues(item);
          els.selRoomContext.textContent = issues.room ? `Raum: ${issues.room.name}` : 'Außerhalb';

          if (issues.warnings.length > 0) {
            els.selWarningBox.classList.remove('hidden');
            els.selWarningBox.textContent = '⚠️ ' + issues.warnings.join(' ');
          } else {
            els.selWarningBox.classList.add('hidden');
          }

          els.selNameInput.value = item.name;
          els.selPosX.value = Math.round(item.xMeters * 100);
          els.selPosY.value = Math.round(item.yMeters * 100);
          els.selRotDeg.value = item.rotation || 0;
          els.selDimW.value = Number(item.widthMeters.toFixed(2));
          els.selDimD.value = Number(item.depthMeters.toFixed(2));

          const clearances = computeClearances(item);
          els.selClearancesList.innerHTML = '';
          if (clearances.length === 0) {
            els.selClearancesList.innerHTML = '<div class="text-slate-400">Bitte in einen Raum ziehen, um Abstände zu prüfen.</div>';
          } else {
            for (const c of clearances) {
              const ok = c.distMeters >= 0.6;
              const row = document.createElement('div');
              row.className = 'flex items-center justify-between py-1 px-2 rounded-lg bg-slate-50 border border-slate-200/80';
              row.innerHTML = `
                <span class="text-slate-600">${c.label} <span class="text-slate-400">(${c.target})</span></span>
                <span class="font-bold ${ok ? 'text-emerald-700' : 'text-rose-600'}">${fmtMeters(c.distMeters)}</span>
              `;
              els.selClearancesList.appendChild(row);
            }
          }
        } else if (state.selected.kind === 'opening') {
          const op = state.openings.find((o) => o.id === state.selected.id);
          if (!op) {
            state.selected = null;
            renderInspector();
            return;
          }

          const room = state.rooms.find((r) => r.id === op.roomId);
          els.selFurnitureActions.classList.add('hidden');
          els.selOpeningControls.classList.remove('hidden');
          els.selPosBox?.classList.add('hidden');

          els.selColorDot.style.backgroundColor = op.kind === 'door' ? '#334155' : '#0284c7';
          els.selName.textContent = op.kind === 'door' ? 'Tür' : 'Fenster';
          els.selMeta.textContent = `${room ? room.name : ''} · Breite ${fmtMeters(op.widthMeters)}`;
          if (els.selBadge) els.selBadge.textContent = op.kind === 'door' ? 'Tür' : 'Fenster';

          els.selOpeningWall.value = op.wall;
          els.selOpeningWidth.value = Math.round(op.widthMeters * 100);
          if (els.selOpeningOffset) {
            els.selOpeningOffset.value = Math.round(op.offsetMeters * 100);
            const maxOffset = Math.max(0, (op.wall === 'top' || op.wall === 'bottom' ? (room ? room.widthMeters : 6) : (room ? room.depthMeters : 6)) - op.widthMeters);
            els.selOpeningOffset.max = String(Math.round(maxOffset * 100));
          }
          els.selDoorSwingRow.classList.toggle('hidden', op.kind !== 'door');
          const swingInside = op.swingInside !== false;
          const hingeLeft = op.hingeLeft !== false;
          paintToggle(els.btnSwingInside, swingInside);
          paintToggle(els.btnSwingOutside, !swingInside);
          paintToggle(els.btnHingeLeft, hingeLeft);
          paintToggle(els.btnHingeRight, !hingeLeft);
          els.selClearancesList.innerHTML = '<div class="text-slate-500">Ziehen Sie die Öffnung direkt entlang der Wand im Grundriss – oder geben Sie die Position oben in cm ein.</div>';
        }
      }

      function renderCatalog() {
        const containers = {
          bedroom: els.catalogBedroom,
          living: els.catalogLiving,
          balcony_south: els.catalogOutdoor,
          hallway: els.catalogOutdoor,
        };
        if (els.catalogBedroom) els.catalogBedroom.innerHTML = '';
        if (els.catalogLiving) els.catalogLiving.innerHTML = '';
        if (els.catalogOutdoor) els.catalogOutdoor.innerHTML = '';

        for (const cat of FURNITURE_CATALOG) {
          const targetBox = containers[cat.room] || els.catalogLiving;
          if (!targetBox) continue;

          const card = document.createElement('button');
          card.type = 'button';
          card.draggable = true;
          card.className =
            'w-full text-left p-2.5 rounded-xl border border-slate-200 bg-white hover:border-brand-400 hover:bg-brand-50/40 transition flex items-center justify-between gap-2 group';

          card.innerHTML = `
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="w-8 h-8 rounded-lg flex items-center justify-center text-base shrink-0 text-white shadow-2xs" style="background:${cat.color}">${cat.icon}</span>
              <div class="min-w-0">
                <div class="text-xs font-semibold text-slate-800 group-hover:text-brand-700 truncate">${cat.name}</div>
                <div class="text-[11px] text-slate-500">${cat.type} · ${fmtMeters(cat.widthMeters)} × ${fmtMeters(cat.depthMeters)}</div>
              </div>
            </div>
            <span class="px-2 py-1 rounded-lg bg-slate-100 group-hover:bg-brand-600 group-hover:text-white text-[11px] font-semibold text-slate-700 shrink-0 transition">+ Einfügen</span>
          `;

          card.addEventListener('click', () => {
            addFurnitureFromCatalog(cat);
          });

          card.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('application/json', JSON.stringify(cat));
          });

          targetBox.appendChild(card);
        }
      }

      function renderRoomsEditor() {
        if (!els.roomsEditorList) return;
        els.roomsEditorList.innerHTML = '';

        const sorted = [...state.rooms].sort((a, b) => (b.primary ? 1 : 0) - (a.primary ? 1 : 0));

        for (const room of sorted) {
          const isSel = state.selected?.kind === 'room' && state.selected.id === room.id;
          const card = document.createElement('div');
          card.className = 'rounded-xl border p-2.5 space-y-2 ' + (isSel ? 'border-brand-400 bg-brand-50/60' : 'border-slate-200 bg-white');
          card.innerHTML = `
            <button type="button" class="room-select w-full flex items-center justify-between gap-2 text-left" data-room-id="${room.id}">
              <span class="flex items-center gap-2 min-w-0">
                <span class="w-2.5 h-2.5 rounded-sm shrink-0 border border-slate-400" style="background:${room.fill || '#ffffff'}"></span>
                <span class="text-xs font-semibold text-slate-800 truncate">${room.name}</span>
              </span>
              <span class="text-[11px] font-semibold text-brand-700 shrink-0">${(room.officialArea || room.widthMeters * room.depthMeters).toFixed(2).replace('.', ',')} m²</span>
            </button>
            <div class="grid grid-cols-2 gap-1.5">
              <label class="block text-[10.5px] text-slate-500">Breite (m)
                <input data-room-id="${room.id}" data-dim="width" type="number" step="0.01" min="0.6" value="${room.widthMeters.toFixed(2)}" class="room-dim-input mt-0.5 w-full text-xs rounded-lg border border-slate-300 bg-white px-2 py-1" />
              </label>
              <label class="block text-[10.5px] text-slate-500">Tiefe (m)
                <input data-room-id="${room.id}" data-dim="depth" type="number" step="0.01" min="0.6" value="${room.depthMeters.toFixed(2)}" class="room-dim-input mt-0.5 w-full text-xs rounded-lg border border-slate-300 bg-white px-2 py-1" />
              </label>
            </div>
          `;
          els.roomsEditorList.appendChild(card);
        }

        els.roomsEditorList.querySelectorAll('.room-select').forEach((btn) => {
          btn.addEventListener('click', () => {
            selectEntity('room', btn.dataset.roomId, { switchTab: isMobile() });
            renderRoomsEditor();
            if (isMobile()) closeSidebar();
          });
        });

        els.roomsEditorList.querySelectorAll('.room-dim-input').forEach((inp) => {
          inp.addEventListener('change', (e) => {
            const room = state.rooms.find((r) => r.id === e.target.dataset.roomId);
            const val = parseFloat(e.target.value);
            if (!room || isNaN(val) || val < MIN_ROOM_METERS) return;
            if (e.target.dataset.dim === 'width') {
              setWallPosition(room, 'right', room.xMeters + val);
            } else {
              setWallPosition(room, 'bottom', room.yMeters + val);
            }
            renderAll();
            renderRoomsEditor();
          });
        });

        renderAreaList();

        if (els.totalArea) {
          const total = state.rooms
            .filter((r) => r.primary)
            .reduce((sum, r) => sum + (r.officialArea || r.widthMeters * r.depthMeters), 0);
          els.totalArea.textContent = `${total.toFixed(2).replace('.', ',')} m²`;
        }

        renderOpeningsList();
      }

      function renderOpeningsList() {
        if (!els.openingsEditorList) return;
        els.openingsEditorList.innerHTML = '';
        for (const op of state.openings) {
          const room = state.rooms.find((r) => r.id === op.roomId);
          const isSel = state.selected?.kind === 'opening' && state.selected.id === op.id;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className =
            'w-full flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left ' +
            (isSel ? 'border-brand-400 bg-brand-50 text-brand-900' : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700');
          btn.innerHTML = `
            <span class="truncate text-xs font-medium">${op.kind === 'door' ? '🚪 Tür' : '🪟 Fenster'}${room ? ' · ' + room.name : ''}</span>
            <span class="text-[11px] text-slate-500 shrink-0">${Math.round(op.widthMeters * 100)} cm</span>
          `;
          btn.addEventListener('click', () => {
            // Türen werden im Objekt-Panel eingestellt (Schwenkrichtung, Anschlag, Position)
            selectEntity('opening', op.id);
            renderRoomsEditor();
            if (isMobile()) closeSidebar();
          });
          els.openingsEditorList.appendChild(btn);
        }
      }

      function renderAll() {
        applyZoom(state.zoom);
        renderRoomsAndSanitary();
        renderOpenings();
        renderDimensions();
        renderFurnitureLayer();
        renderClearancesLayer();
        renderTapeLayer();
        renderRoomHandles();
        renderInspector();
        syncMobileSelection();
        updateStageSize();
      }

      function selectEntity(kind, id, options = {}) {
        const shouldSwitchTab = options.switchTab !== false;
        state.selected = kind && id ? { kind, id } : null;
        if (state.selected && shouldSwitchTab) {
          switchSidebarTab('selected');
        }
        renderFurnitureLayer();
        renderOpenings();
        renderClearancesLayer();
        renderRoomHandles();
        renderInspector();
        syncMobileSelection();
      }

      function switchSidebarTab(tabName) {
        document.querySelectorAll('.sidebar-tab').forEach((btn) => {
          const active = btn.dataset.tab === tabName;
          btn.classList.toggle('bg-white', active);
          btn.classList.toggle('text-brand-700', active);
          btn.classList.toggle('shadow-xs', active);
          btn.classList.toggle('border', active);
          btn.classList.toggle('border-slate-200/80', active);
          btn.classList.toggle('text-slate-600', !active);
        });
        document.querySelectorAll('.tab-panel').forEach((panel) => {
          panel.classList.toggle('hidden', panel.id !== `tab-${tabName}`);
        });
      }

      function addFurnitureFromCatalog(cat, customCoordsMeters = null) {
        const targetRoom = state.rooms.find((r) => r.id === cat.room) || state.rooms.find((r) => r.id === 'living');
        const xMeters = customCoordsMeters
          ? snapMeters(customCoordsMeters.x - cat.widthMeters / 2)
          : Number((targetRoom.xMeters + Math.max(0.1, (targetRoom.widthMeters - cat.widthMeters) / 2)).toFixed(3));
        const yMeters = customCoordsMeters
          ? snapMeters(customCoordsMeters.y - cat.depthMeters / 2)
          : Number((targetRoom.yMeters + Math.max(0.1, (targetRoom.depthMeters - cat.depthMeters) / 2)).toFixed(3));

        const newItem = {
          id: generateId('furn'),
          name: cat.name.replace(/\s*\([^)]*\)/, ''),
          widthMeters: cat.widthMeters,
          depthMeters: cat.depthMeters,
          xMeters,
          yMeters,
          rotation: 0,
          color: cat.color || '#6366f1',
          type: cat.type || 'Möbel',
        };
        state.furniture.push(newItem);
        selectEntity('furniture', newItem.id);
        showMessage(`„${newItem.name}“ (${fmtMeters(newItem.widthMeters)} × ${fmtMeters(newItem.depthMeters)}) eingefügt.`, 'success');
      }

      function rotateSelectedFurniture(deltaDeg = 90) {
        if (state.selected?.kind !== 'furniture') return;
        const item = state.furniture.find((f) => f.id === state.selected.id);
        if (!item) return;
        const currentRot = Number.isFinite(Number(item.rotation)) ? Number(item.rotation) : 0;
        const nextRot = ((currentRot + deltaDeg) % 360 + 360) % 360;
        item.rotation = Math.round(nextRot * 100) / 100;
        renderFurnitureLayer();
        renderClearancesLayer();
        renderInspector();
      }

      function deleteSelectedEntity() {
        if (!state.selected) return;
        if (state.selected.kind === 'furniture') {
          state.furniture = state.furniture.filter((f) => f.id !== state.selected.id);
          state.selected = null;
          renderAll();
          showMessage('Möbelstück entfernt.', 'info');
        } else if (state.selected.kind === 'opening') {
          state.openings = state.openings.filter((o) => o.id !== state.selected.id);
          state.selected = null;
          renderAll();
          showMessage('Tür/Fenster entfernt.', 'info');
        }
      }
      // Bildschirm-Pixel → Plan-Meter. Rechnet über die tatsächlich gerenderte SVG-Größe,
      // damit die Position bei jedem Zoom (CSS-scale) exakt unter dem Zeiger bleibt.
      function screenToWorld(clientX, clientY) {
        const rect = els.svg.getBoundingClientRect();
        const vbW = (els.svg.viewBox && els.svg.viewBox.baseVal && els.svg.viewBox.baseVal.width) || (els.svg.width && els.svg.width.baseVal && els.svg.width.baseVal.value) || 1180;
        const vbH = (els.svg.viewBox && els.svg.viewBox.baseVal && els.svg.viewBox.baseVal.height) || (els.svg.height && els.svg.height.baseVal && els.svg.height.baseVal.value) || 1520;
        const kx = rect.width ? vbW / rect.width : 1;
        const ky = rect.height ? vbH / rect.height : 1;
        return {
          x: ((clientX - rect.left) * kx) / SCALE,
          y: ((clientY - rect.top) * ky) / SCALE,
        };
      }

      function clientToPlanMeters(clientX, clientY) {
        return screenToWorld(clientX, clientY);
      }

      function getActiveDrag() {
        return state.dragging || state.drag;
      }

      function handlePointerMoveAt(clientX, clientY, e) {
        if (state.tapeMode && state.tapePoints.length === 1) {
          const pt = screenToWorld(clientX, clientY);
          state.tapeCursor = { x: snapMeters(pt.x), y: snapMeters(pt.y) };
          renderTapeLayer();
          return;
        }

        const roomDrag = state.roomDrag;
        if (roomDrag) {
          const room = state.rooms.find((r) => r.id === roomDrag.roomId);
          if (!room) return;
          if (e && typeof e.preventDefault === 'function') e.preventDefault();
          const pt = screenToWorld(clientX, clientY);
          const coord = roomDrag.side === 'left' || roomDrag.side === 'right' ? pt.x : pt.y;
          const target = roomDrag.startEdge + (coord - roomDrag.startCoord);
          if (setWallPosition(room, roomDrag.side, target, { free: !!(e && e.altKey) })) {
            renderRoomsAndSanitary();
            renderRoomHandles();
            renderDimensions();
            renderOpenings();
            renderInspector();
            showWallTooltip(room, roomDrag.side);
          }
          return;
        }

        const activeRotate = state.rotating || (state.drag?.kind === 'rotate' ? state.drag : null);
        if (activeRotate) {
          const item = state.furniture.find((f) => f.id === activeRotate.id);
          if (!item) return;
          if (e && typeof e.preventDefault === 'function') {
            e.preventDefault();
          }
          const pt = screenToWorld(clientX, clientY);
          const pointerAngle = (Math.atan2(pt.y - activeRotate.centerY, pt.x - activeRotate.centerX) * 180) / Math.PI;
          const deltaDeg = pointerAngle - activeRotate.startPointerAngle;
          if (Math.abs(deltaDeg) > 1.5) {
            activeRotate.moved = true;
          }
          if (activeRotate.moved) {
            let rawAngle = (((activeRotate.startRotation + deltaDeg) % 360) + 360) % 360;
            if (e && e.shiftKey) {
              rawAngle = (Math.round(rawAngle / 15) * 15) % 360;
            }
            item.rotation = Math.round(rawAngle);
            renderFurnitureLayer();
            renderClearancesLayer();
            renderInspector();
          }
          return;
        }

        const activeDrag = getActiveDrag();
        if (!activeDrag) return;

        if (activeDrag.kind === 'pan') {
          els.viewport.scrollLeft = activeDrag.scrollLeft - (clientX - activeDrag.startX);
          els.viewport.scrollTop = activeDrag.scrollTop - (clientY - activeDrag.startY);
          return;
        }

        if (activeDrag.kind === 'furniture') {
          const item = state.furniture.find((f) => f.id === activeDrag.id);
          if (!item) return;
          if (e && typeof e.preventDefault === 'function') {
            e.preventDefault();
          }
          const pt = screenToWorld(clientX, clientY);
          let nextX = pt.x - activeDrag.offsetX;
          let nextY = pt.y - activeDrag.offsetY;
          // Raster einrasten (Alt gedrückt = frei verschieben)
          if (!(e && e.altKey)) {
            nextX = snapMeters(nextX);
            nextY = snapMeters(nextY);
          }
          nextX = Number(nextX.toFixed(3));
          nextY = Number(nextY.toFixed(3));
          if (Math.abs(nextX - item.xMeters) > 0.0005 || Math.abs(nextY - item.yMeters) > 0.0005) {
            activeDrag.moved = true;
          }
          item.xMeters = nextX;
          item.yMeters = nextY;
          renderFurnitureLayer();
          renderClearancesLayer();
          renderInspector();
        } else if (activeDrag.kind === 'opening') {
          const op = state.openings.find((o) => o.id === activeDrag.id);
          if (!op) return;
          const room = state.rooms.find((r) => r.id === op.roomId);
          if (!room) return;
          const pt = screenToWorld(clientX, clientY);
          const currentPointer = activeDrag.isHorizontal ? pt.x : pt.y;
          const delta = currentPointer - activeDrag.startPointer;
          const maxLen = activeDrag.isHorizontal ? room.widthMeters : room.depthMeters;
          const maxOff = Math.max(0, maxLen - op.widthMeters);
          op.offsetMeters = Number(clamp(snapMeters(activeDrag.startOffset + delta), 0, maxOff).toFixed(3));
          renderOpenings();
          renderDimensions();
          renderInspector();
        }
      }

      function handlePointerUp() {
        const finishedDrag = getActiveDrag();
        const finishedRotate = state.rotating;
        const finishedRoomDrag = state.roomDrag;
        state.drag = null;
        state.dragging = null;
        state.rotating = null;
        state.roomDrag = null;
        hideWallTooltip();

        // Klick ohne Ziehen am Dreh-Handle = +90° drehen
        if (finishedRotate && !finishedRotate.moved) {
          state.selected = { kind: 'furniture', id: finishedRotate.id };
          rotateSelectedFurniture(90);
        }
        if (finishedRoomDrag) {
          renderRoomsEditor();
          renderAll();
        } else if ((finishedDrag?.kind === 'furniture' && finishedDrag.moved) || finishedRotate?.moved) {
          renderInspector();
        }
      }

      // Globale Maus-Events für Ziehen, Drehen & Maßband (einmalig registriert)
      window.addEventListener('pointermove', (e) => {
        if (!getActiveDrag() && !state.rotating && !state.roomDrag && !(state.tapeMode && state.tapePoints.length === 1)) return;
        handlePointerMoveAt(e.clientX, e.clientY, e);
      });

      window.addEventListener('pointerup', handlePointerUp);
      window.addEventListener('pointercancel', handlePointerUp);

      // Klick auf Arbeitsfläche (Möbel treffen, Deselektieren, Schwenken oder Maßband)
      els.svg.addEventListener('pointerdown', (e) => {
        if (state.spacePressed || e.button === 1 || e.button === 2) {
          e.preventDefault();
          const panInfo = {
            kind: 'pan',
            startX: e.clientX,
            startY: e.clientY,
            scrollLeft: els.viewport.scrollLeft,
            scrollTop: els.viewport.scrollTop,
          };
          state.drag = panInfo;
          state.dragging = panInfo;
          return;
        }

        if (state.tapeMode) {
          const pt = screenToWorld(e.clientX, e.clientY);
          const snapped = { x: snapMeters(pt.x), y: snapMeters(pt.y) };
          if (state.tapePoints.length === 0 || state.tapePoints.length === 2) {
            state.tapePoints = [snapped];
            state.tapeCursor = snapped;
          } else {
            state.tapePoints.push(snapped);
            state.tapeCursor = null;
          }
          renderTapeLayer();
          return;
        }

        if (e.button === 0) {
          const worldPt = screenToWorld(e.clientX, e.clientY);
          const hitItem = findFurnitureAtWorldPoint(worldPt);
          if (hitItem) {
            e.preventDefault();
            selectEntity('furniture', hitItem.id, { switchTab: false });
            const dragInfo = {
              kind: 'furniture',
              id: hitItem.id,
              offsetX: worldPt.x - hitItem.xMeters,
              offsetY: worldPt.y - hitItem.yMeters,
              moved: false,
            };
            state.drag = dragInfo;
            state.dragging = dragInfo;
            return;
          }
        }

        selectEntity(null, null);
        // Auf Touch-Geräten übernimmt der Browser das Schieben (nativer Scroll)
        if (e.pointerType && e.pointerType !== 'mouse') return;
        const panInfo = {
          kind: 'pan',
          startX: e.clientX,
          startY: e.clientY,
          scrollLeft: els.viewport.scrollLeft,
          scrollTop: els.viewport.scrollTop,
        };
        state.drag = panInfo;
        state.dragging = panInfo;
      });

      els.viewport.addEventListener('pointerdown', (e) => {
        if (state.spacePressed || e.button === 1 || e.button === 2) {
          e.preventDefault();
          const panInfo = {
            kind: 'pan',
            startX: e.clientX,
            startY: e.clientY,
            scrollLeft: els.viewport.scrollLeft,
            scrollTop: els.viewport.scrollTop,
          };
          state.drag = panInfo;
          state.dragging = panInfo;
        }
      });

      els.viewport.addEventListener('contextmenu', (e) => {
        if (e.button === 2) {
          e.preventDefault();
        }
      });

      // Drag & Drop aus dem Katalog auf den Grundriss
      els.viewport.addEventListener('dragover', (e) => {
        e.preventDefault();
      });

      els.viewport.addEventListener('drop', (e) => {
        e.preventDefault();
        const raw = e.dataTransfer.getData('application/json');
        if (!raw) return;
        try {
          const cat = JSON.parse(raw);
          const pt = screenToWorld(e.clientX, e.clientY);
          addFurnitureFromCatalog(cat, pt);
        } catch (err) {
          // Ignorieren
        }
      });

      // Tastatur-Steuerung
      window.addEventListener('keydown', (e) => {
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

        if (e.code === 'Space') {
          state.spacePressed = true;
          els.viewport.style.cursor = 'grab';
        } else if (e.key === 'r' || e.key === 'R') {
          e.preventDefault();
          rotateSelectedFurniture(e.shiftKey ? -90 : 90);
        } else if (e.key === 'Delete' || e.key === 'Backspace') {
          e.preventDefault();
          deleteSelectedEntity();
        } else if (e.key === 'm' || e.key === 'M') {
          toggleTapeMode();
        } else if (e.key === 'Escape') {
          if (state.tapeMode) {
            toggleTapeMode(false);
          } else {
            selectEntity(null, null);
          }
        } else if (state.selected?.kind === 'furniture' && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
          e.preventDefault();
          const item = state.furniture.find((f) => f.id === state.selected.id);
          if (!item) return;
          const step = e.shiftKey ? 0.01 : 0.05;
          if (e.key === 'ArrowLeft') item.xMeters = Number((item.xMeters - step).toFixed(3));
          if (e.key === 'ArrowRight') item.xMeters = Number((item.xMeters + step).toFixed(3));
          if (e.key === 'ArrowUp') item.yMeters = Number((item.yMeters - step).toFixed(3));
          if (e.key === 'ArrowDown') item.yMeters = Number((item.yMeters + step).toFixed(3));
          renderFurnitureLayer();
          renderClearancesLayer();
          renderInspector();
        }
      });

      window.addEventListener('keyup', (e) => {
        if (e.code === 'Space') {
          state.spacePressed = false;
          els.viewport.style.cursor = '';
        }
      });

      function toggleTapeMode(forceVal) {
        state.tapeMode = typeof forceVal === 'boolean' ? forceVal : !state.tapeMode;
        state.tapePoints = [];
        state.tapeCursor = null;
        els.btnToolTape.classList.toggle('bg-brand-600', state.tapeMode);
        els.btnToolTape.classList.toggle('text-white', state.tapeMode);
        els.btnToolTape.classList.toggle('border-brand-600', state.tapeMode);
        els.btnToolTape.classList.toggle('bg-white', !state.tapeMode);
        els.btnToolTape.classList.toggle('text-slate-700', !state.tapeMode);
        els.svg.style.cursor = state.tapeMode ? 'crosshair' : 'default';
        renderTapeLayer();
        if (state.tapeMode) {
          showMessage('Maßband aktiv: Klicken Sie Start- und Endpunkt im Grundriss an (ESC zum Beenden).', 'info');
        }
      }
      // Sidebar-Tabs
      document.querySelectorAll('.sidebar-tab').forEach((btn) => {
        btn.addEventListener('click', () => switchSidebarTab(btn.dataset.tab));
      });

      // Inspector Inputs
      document.getElementById('btn-sel-rotate').addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        rotateSelectedFurniture(90);
      });
      document.getElementById('btn-sel-rotate-ccw').addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        rotateSelectedFurniture(-90);
      });
      document.getElementById('btn-sel-rotate-15').addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        rotateSelectedFurniture(15);
      });
      document.getElementById('btn-sel-delete').addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        deleteSelectedEntity();
      });

      els.selNameInput.addEventListener('input', () => {
        const item = state.furniture.find((f) => f.id === state.selected?.id);
        if (!item) return;
        item.name = els.selNameInput.value;
        renderFurnitureLayer();
        renderPlacedFurnitureList();
        els.selName.textContent = item.name || 'Möbelstück';
      });

      els.selPosX.addEventListener('change', () => {
        const item = state.furniture.find((f) => f.id === state.selected?.id);
        if (!item) return;
        item.xMeters = Number((parseFloat(els.selPosX.value || 0) / 100).toFixed(3));
        renderAll();
      });

      els.selPosY.addEventListener('change', () => {
        const item = state.furniture.find((f) => f.id === state.selected?.id);
        if (!item) return;
        item.yMeters = Number((parseFloat(els.selPosY.value || 0) / 100).toFixed(3));
        renderAll();
      });

      els.selRotDeg.addEventListener('input', () => {
        const item = state.furniture.find((f) => f.id === state.selected?.id);
        if (!item) return;
        const parsed = parseFloat(els.selRotDeg.value);
        if (Number.isNaN(parsed)) return;
        item.rotation = ((parsed % 360) + 360) % 360;
        renderFurnitureLayer();
        renderClearancesLayer();
        els.selMeta.textContent = `${fmtMeters(item.widthMeters)} × ${fmtMeters(item.depthMeters)} · ${item.rotation || 0}°`;
      });

      els.selRotDeg.addEventListener('change', () => {
        const item = state.furniture.find((f) => f.id === state.selected?.id);
        if (!item) return;
        const parsed = parseFloat(els.selRotDeg.value);
        item.rotation = Number.isNaN(parsed) ? 0 : ((parsed % 360) + 360) % 360;
        renderAll();
      });

      els.selDimW.addEventListener('change', () => {
        const item = state.furniture.find((f) => f.id === state.selected?.id);
        const val = parseFloat(els.selDimW.value);
        if (!item || isNaN(val) || val < 0.05) return;
        item.widthMeters = Number(val.toFixed(3));
        renderAll();
      });

      els.selDimD.addEventListener('change', () => {
        const item = state.furniture.find((f) => f.id === state.selected?.id);
        const val = parseFloat(els.selDimD.value);
        if (!item || isNaN(val) || val < 0.05) return;
        item.depthMeters = Number(val.toFixed(3));
        renderAll();
      });

      // Öffnungen bearbeiten & hinzufügen
      els.selOpeningWall.addEventListener('change', () => {
        const op = state.openings.find((o) => o.id === state.selected?.id);
        if (!op) return;
        op.wall = els.selOpeningWall.value;
        op.offsetMeters = 0.25;
        renderAll();
      });

      els.selOpeningWidth.addEventListener('change', () => {
        const op = state.openings.find((o) => o.id === state.selected?.id);
        const val = parseFloat(els.selOpeningWidth.value);
        if (!op || isNaN(val) || val < 40) return;
        op.widthMeters = Number((val / 100).toFixed(3));
        renderAll();
      });

      const setSwing = (inside) => {
        const op = state.openings.find((o) => o.id === state.selected?.id);
        if (!op) return;
        op.swingInside = inside;
        renderAll();
        renderRoomsEditor();
      };

      const setHinge = (left) => {
        const op = state.openings.find((o) => o.id === state.selected?.id);
        if (!op) return;
        op.hingeLeft = left;
        renderAll();
      };

      els.btnSwingInside?.addEventListener('click', () => setSwing(true));
      els.btnSwingOutside?.addEventListener('click', () => setSwing(false));
      els.btnHingeLeft?.addEventListener('click', () => setHinge(true));
      els.btnHingeRight?.addEventListener('click', () => setHinge(false));

      els.selOpeningOffset?.addEventListener('change', () => {
        const op = state.openings.find((o) => o.id === state.selected?.id);
        const room = op ? state.rooms.find((r) => r.id === op.roomId) : null;
        const val = parseFloat(els.selOpeningOffset.value);
        if (!op || !room || isNaN(val)) return;
        const horizontal = op.wall === 'top' || op.wall === 'bottom';
        const maxOff = Math.max(0, (horizontal ? room.widthMeters : room.depthMeters) - op.widthMeters);
        op.offsetMeters = Number(clamp(val / 100, 0, maxOff).toFixed(3));
        renderAll();
      });

      document.getElementById('btn-sel-opening-delete').addEventListener('click', deleteSelectedEntity);

      // Eigenes Möbelstück hinzufügen
      const customColorInput = document.getElementById('custom-color');
      const customColorHex = document.getElementById('custom-color-hex');
      customColorInput.addEventListener('input', () => {
        customColorHex.textContent = customColorInput.value;
      });

      document.getElementById('btn-add-custom').addEventListener('click', () => {
        const name = document.getElementById('custom-name').value.trim();
        const widthCm = parseFloat(document.getElementById('custom-width').value);
        const depthCm = parseFloat(document.getElementById('custom-depth').value);
        const type = document.getElementById('custom-type').value;
        const color = customColorInput.value;
        const room = document.getElementById('custom-room').value;

        if (!name) {
          showMessage('Bitte geben Sie eine Bezeichnung ein.', 'warn');
          return;
        }
        if (isNaN(widthCm) || widthCm < 5 || isNaN(depthCm) || depthCm < 5) {
          showMessage('Bitte gültige Maße in Zentimetern eingeben.', 'warn');
          return;
        }

        addFurnitureFromCatalog({
          name,
          widthMeters: Number((widthCm / 100).toFixed(3)),
          depthMeters: Number((depthCm / 100).toFixed(3)),
          color,
          type,
          room,
        });
        document.getElementById('custom-name').value = '';
      });

      // Toolbar & Presets
      els.btnToolTape.addEventListener('click', () => toggleTapeMode());

      els.selectSnapStep.addEventListener('change', () => {
        state.snapCm = parseInt(els.selectSnapStep.value, 10) || 0;
      });

      els.toggleDimensions.addEventListener('change', () => {
        state.showDimensions = els.toggleDimensions.checked;
        renderDimensions();
      });

      els.toggleClearances.addEventListener('change', () => {
        state.showClearances = els.toggleClearances.checked;
        renderClearancesLayer();
      });

      els.toggleSecondaryRooms.addEventListener('change', () => {
        state.showSecondaryRooms = els.toggleSecondaryRooms.checked;
        renderAll();
      });

      document.getElementById('btn-zoom-in').addEventListener('click', () => applyZoom(state.zoom + 0.1));
      document.getElementById('btn-zoom-out').addEventListener('click', () => applyZoom(state.zoom - 0.1));
      document.getElementById('btn-zoom-fit').addEventListener('click', fitToViewport);

      document.getElementById('btn-preset-original').addEventListener('click', () => {
        state.furniture = createOriginalPresetFurniture();
        state.selected = null;
        renderAll();
        showMessage('Original-Grundriss mit Aquarium (1,20×0,50 m), langem Schrank (1,78 m), zwei hohen Schränken (1,10×0,50 m) & Doppelbett (1,80×2,00 m) geladen.', 'success');
      });

      document.getElementById('btn-preset-alt').addEventListener('click', () => {
        state.furniture = createAltPresetFurniture();
        state.selected = null;
        renderAll();
        showMessage('Alternativ-Vorschlag „Stauraum & Homeoffice“ geladen.', 'success');
      });

      document.getElementById('btn-preset-empty').addEventListener('click', () => {
        state.furniture = [];
        state.selected = null;
        renderAll();
        showMessage('Alle Möbel wurden entfernt.', 'info');
      });

      document.getElementById('btn-reset-current').addEventListener('click', () => {
        try {
          localStorage.removeItem(STORAGE_KEY);
          LEGACY_STORAGE_KEYS.forEach((k) => localStorage.removeItem(k));
        } catch (err) {
          // Ignorieren
        }
        state.rooms = JSON.parse(JSON.stringify(INITIAL_ROOMS));
        state.openings = JSON.parse(JSON.stringify(INITIAL_OPENINGS));
        state.furniture = createOriginalPresetFurniture();
        state.selected = null;
        state.project = { name: 'ETW Horster Str. 8, I. OG links · 59368 Werne', area: 63.73, source: 'beispiel' };
        applyProject();
        updateStageSize();
        renderCatalog();
        renderRoomsEditor();
        renderAll();
        showMessage('Auf aktuellen Stand zurückgesetzt: Aquarium (1,20×0,50 m), langer Schrank (1,78 m), zwei hohe Schränke (1,10×0,50 m) & Bett (1,80×2,00 m) sind aktiv.', 'success');
      });

      // Speichern, Laden, JSON & PNG Export
      document.getElementById('btn-save').addEventListener('click', () => {
        if (saveToStorage()) showMessage('Wohnungsplan im Browser gespeichert.', 'success');
        else showMessage('Speichern im Browser nicht möglich.', 'error');
      });

      document.getElementById('btn-load').addEventListener('click', () => {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (!raw) {
            showMessage('Kein gespeicherter Stand vorhanden.', 'warn');
            return;
          }
          const parsed = JSON.parse(raw);
          if (parsed.rooms) state.rooms = parsed.rooms;
          if (parsed.openings) state.openings = parsed.openings;
          if (parsed.furniture) state.furniture = parsed.furniture;
          if (parsed.project) state.project = parsed.project;
          if (parsed.photo && parsed.photo.src) state.photo = parsed.photo;
          if (parsed.setupComplete === true) state.setupComplete = true;
          state.selected = null;
          applyProject();
          updateStageSize();
          renderPhoto();
          syncPhotoControls();
          renderAll();
          renderRoomsEditor();
          showMessage('Gespeicherter Stand geladen.', 'success');
        } catch (err) {
          showMessage('Fehler beim Laden des Speicherstands.', 'error');
        }
      });

      document.getElementById('btn-export-json').addEventListener('click', () => {
        const dataStr = JSON.stringify({ rooms: state.rooms, openings: state.openings, furniture: state.furniture }, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'wohnungsplaner-horsterstr8-werne.json';
        a.click();
        URL.revokeObjectURL(url);
      });

      document.getElementById('input-import-json').addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(String(reader.result));
            if (Array.isArray(parsed.furniture)) state.furniture = parsed.furniture;
            if (Array.isArray(parsed.rooms)) state.rooms = parsed.rooms;
            if (Array.isArray(parsed.openings)) state.openings = parsed.openings;
            state.selected = null;
            renderAll();
            showMessage('JSON-Plan erfolgreich importiert.', 'success');
          } catch (err) {
            showMessage('Ungültige JSON-Datei.', 'error');
          }
        };
        reader.readAsText(file);
        e.target.value = '';
      });

      document.getElementById('btn-export-png').addEventListener('click', () => {
        const canvas = document.createElement('canvas');
        canvas.width = 1100;
        canvas.height = 1650;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 20px Inter, sans-serif';
        ctx.fillText(`${state.project?.name || 'Wohnungsplaner'} (${fmtArea(state.project?.area)})`, 40, 42);

        for (const room of getVisibleRooms()) {
          const x = room.xMeters * SCALE;
          const y = room.yMeters * SCALE;
          const w = room.widthMeters * SCALE;
          const d = room.depthMeters * SCALE;
          ctx.fillStyle = room.fill || '#ffffff';
          ctx.fillRect(x, y, w, d);
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = room.primary ? 6 : 3;
          ctx.strokeRect(x, y, w, d);
          ctx.fillStyle = '#0f172a';
          ctx.font = 'bold 14px Inter, sans-serif';
          ctx.fillText(`${room.name} (${fmtMeters(room.widthMeters)} × ${fmtMeters(room.depthMeters)})`, x + 12, y + 24);
        }

        for (const item of state.furniture) {
          const w = item.widthMeters * SCALE;
          const d = item.depthMeters * SCALE;
          const cx = item.xMeters * SCALE + w / 2;
          const cy = item.yMeters * SCALE + d / 2;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(((item.rotation || 0) * Math.PI) / 180);
          ctx.fillStyle = item.color || '#6366f1';
          ctx.fillRect(-w / 2, -d / 2, w, d);
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(-w / 2, -d / 2, w, d);
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 11px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(item.name, 0, 0);
          ctx.font = '10px Inter, sans-serif';
          ctx.fillText(`${fmtMeters(item.widthMeters)}×${fmtMeters(item.depthMeters)}`, 0, 13);
          ctx.restore();
        }

        const link = document.createElement('a');
        link.download = 'grundriss.png';
        link.href = canvas.toDataURL('image/png');
        link.click();
        showMessage('Grundriss als PNG heruntergeladen.', 'success');
      });

      // ---------- Raum-Eingabefelder ----------
      const activeRoom = () => state.rooms.find((r) => r.id === state.selected?.id);

      const applyRoomInput = (side, fractionOfMeter) => {
        const room = activeRoom();
        if (!room || isNaN(fractionOfMeter)) return;
        setWallPosition(room, side, fractionOfMeter);
        renderAll();
        renderRoomsEditor();
      };

      els.selRoomW?.addEventListener('change', () => {
        const room = activeRoom();
        const val = parseFloat(els.selRoomW.value);
        if (!room || isNaN(val) || val < MIN_ROOM_METERS) return;
        applyRoomInput('right', room.xMeters + val);
      });

      els.selRoomD?.addEventListener('change', () => {
        const room = activeRoom();
        const val = parseFloat(els.selRoomD.value);
        if (!room || isNaN(val) || val < MIN_ROOM_METERS) return;
        applyRoomInput('bottom', room.yMeters + val);
      });

      els.selRoomX?.addEventListener('change', () => {
        const room = activeRoom();
        const val = parseFloat(els.selRoomX.value);
        if (!room || isNaN(val)) return;
        applyRoomInput('left', val / 100);
      });

      els.selRoomY?.addEventListener('change', () => {
        const room = activeRoom();
        const val = parseFloat(els.selRoomY.value);
        if (!room || isNaN(val)) return;
        applyRoomInput('top', val / 100);
      });

      document.getElementById('btn-room-deselect')?.addEventListener('click', () => {
        selectEntity(null, null);
      });

      // ---------- Handy-Bedienung ----------
      document.getElementById('m-btn-menu')?.addEventListener('click', openSidebar);
      document.getElementById('btn-close-sidebar')?.addEventListener('click', closeSidebar);
      els.sidebarBackdrop?.addEventListener('click', closeSidebar);
      document.getElementById('m-zoom-in')?.addEventListener('click', () => applyZoom(state.zoom + 0.1));
      document.getElementById('m-zoom-out')?.addEventListener('click', () => applyZoom(state.zoom - 0.1));
      document.getElementById('m-btn-fit')?.addEventListener('click', fitToViewport);
      document.getElementById('m-btn-details')?.addEventListener('click', () => {
        if (state.selected) switchSidebarTab('selected');
        openSidebar();
      });
      document.getElementById('m-btn-rotate')?.addEventListener('click', () => rotateSelectedFurniture(90));
      document.getElementById('m-btn-delete')?.addEventListener('click', deleteSelectedEntity);

      let wasMobile = isMobile();
      window.addEventListener('resize', () => {
        const nowMobile = isMobile();
        if (!nowMobile && els.sidebarBackdrop) els.sidebarBackdrop.classList.add('hidden');
        if (nowMobile !== wasMobile) {
          wasMobile = nowMobile;
          if (nowMobile) {
            els.sidebar?.classList.add('translate-x-full');
            if (els.sidebarBackdrop) els.sidebarBackdrop.classList.add('hidden');
          } else {
            els.sidebar?.classList.remove('translate-x-full');
          }
          fitToViewport();
        }
      });

      // ---------- Projekt, Foto-Unterlage & Start-Assistent ----------
      const SETUP_DEFAULT_AREA = 63.7;
      let setupStep = 1;
      let setupPhoto = null;
      let stageW = 1180;
      let stageH = 1520;

      function round3(v) {
        return Math.round(v * 1000) / 1000;
      }

      function fmtArea(v) {
        return `${(Number(v) || 0).toFixed(2).replace('.', ',')} m²`;
      }

      function planBounds() {
        if (!state.rooms.length) return { x: 0.9, y: 0.9, width: 8, depth: 7 };
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        for (const r of state.rooms) {
          minX = Math.min(minX, r.xMeters);
          minY = Math.min(minY, r.yMeters);
          maxX = Math.max(maxX, r.xMeters + r.widthMeters);
          maxY = Math.max(maxY, r.yMeters + r.depthMeters);
        }
        return { x: minX, y: minY, width: maxX - minX, depth: maxY - minY };
      }

      function applyProject() {
        const p = state.project || {};
        if (els.appTitle) els.appTitle.textContent = p.name || 'Wohnungsplaner';
        if (els.appArea) els.appArea.textContent = `${fmtArea(p.area)} Gesamt`;
        document.title = (p.name ? `${p.name} · ` : '') + 'Wohnungsplaner';
      }

      // Bühne wächst mit, wenn der Entwurf größer ist als das Standardblatt
      function updateStageSize() {
        let maxX = 11.8;
        let maxY = 15.2;
        for (const r of state.rooms) {
          maxX = Math.max(maxX, r.xMeters + r.widthMeters + 0.6);
          maxY = Math.max(maxY, r.yMeters + r.depthMeters + 0.6);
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

      // Vorläufiger Entwurf: Räume flügen sich rechteckig, Innenfläche = Eingabe
      function buildDraftLayout(areaInput, options = {}) {
        const area = clamp(Number(areaInput) || SETUP_DEFAULT_AREA, 15, 200);
        const hasBalcony = options.hasBalcony !== false;
        const hasWC = options.hasWC !== false;

        const W = round3(Math.sqrt(area * 1.15));
        const D = round3(area / W);
        const x0 = 0.9;
        let top = 0.9;
        const rooms = [];
        const openings = [];

        const addRoom = (id, name, x, y, w, d, extra = {}) => {
          rooms.push({ id, name, xMeters: round3(x), yMeters: round3(y), widthMeters: round3(w), depthMeters: round3(d), fill: '#ffffff', ...extra });
        };

        // Flächenanteile in Prozent der Wohnfläche
        const shares = hasWC
          ? { living: 34, bedroom: 26, kitchen: 10, bath: 7.5, wc: 3, hall: 19.5 }
          : { living: 34, bedroom: 26, kitchen: 10, bath: 8.5, wc: 0, hall: 21.5 };
        const leftShare = shares.living + shares.bedroom; // 60 %
        const Wl = (W * leftShare) / 100;
        const Wr = W - Wl;

        // Balkon über dem Wohnzimmer
        if (hasBalcony) {
          addRoom('balcony_south', 'Balkon', x0, top, Wl, 1.25, { isBalcony: true, primary: false, fill: '#f0fdf4' });
          top += 1.25;
        }

        // Linke Spalte: Wohnen über Schlafen
        const livingDepth = (area * (shares.living / 100)) / Wl;
        addRoom('living', 'Wohnen', x0, top, Wl, livingDepth, { primary: true, fill: '#ffffff' });
        addRoom('bedroom', 'Schlafen', x0, top + livingDepth, Wl, D - livingDepth, { primary: true, fill: '#ffffff' });

        // Rechte Spalte: Küche / Bad + WC / Flur
        const xR = x0 + Wl;
        const kitchenDepth = (area * (shares.kitchen / 100)) / Wr;
        addRoom('kitchen', 'Küche', xR, top, Wr, kitchenDepth, { primary: false, fill: '#f8fafc' });

        const bathArea = (area * shares.bath) / 100;
        const wcArea = (area * shares.wc) / 100;
        const bathBand = (bathArea + wcArea) / Wr;
        const bathW = hasWC ? (Wr * bathArea) / (bathArea + wcArea) : Wr;
        const bathY = top + kitchenDepth;
        addRoom('bathroom', 'Bad', xR, bathY, bathW, bathBand, { primary: false, fill: '#f8fafc' });
        if (hasWC) addRoom('wc', 'Gäste-WC', xR + bathW, bathY, Wr - bathW, bathBand, { primary: false, fill: '#f8fafc' });

        const hallY = bathY + bathBand;
        addRoom('hallway', 'Flur', xR, hallY, Wr, Math.max(0.8, top + D - hallY), { primary: false, fill: '#f8fafc' });

        const pushOpening = (roomId, kind, wall, widthMeters, ratio = 0.5) => {
          const room = rooms.find((r) => r.id === roomId);
          if (!room) return;
          const span = wall === 'top' || wall === 'bottom' ? room.widthMeters : room.depthMeters;
          const w = Math.min(widthMeters, Math.max(0.45, span - 0.3));
          const offset = Math.max(0.05, (span - w) * ratio);
          openings.push({
            id: `op-${roomId}-${kind}-${wall}`,
            roomId,
            kind,
            wall,
            offsetMeters: round3(offset),
            widthMeters: round3(w),
            swingInside: true,
            hingeLeft: false,
          });
        };

        // Türen
        if (hasBalcony) pushOpening('living', 'door', 'top', 2.0, 0.5);
        else pushOpening('living', 'window', 'top', 2.0, 0.5);
        pushOpening('bedroom', 'door', 'top', 1.15, 0.6);
        pushOpening('bedroom', 'door', 'right', 0.9, 0.3);
        pushOpening('hallway', 'door', 'bottom', 0.95, 0.5);
        pushOpening('kitchen', 'door', 'bottom', 0.85, 0.6);
        pushOpening('bathroom', 'door', 'bottom', 0.7, 0.5);
        if (hasWC) pushOpening('wc', 'door', 'bottom', 0.65, 0.5);
        // Fenster an den Außenwänden
        pushOpening('living', 'window', 'left', 1.8, 0.5);
        pushOpening('bedroom', 'window', 'left', 1.6, 0.5);
        pushOpening('kitchen', 'window', 'right', 1.0, 0.5);
        pushOpening('bathroom', 'window', 'right', 0.7, 0.5);
        if (hasWC) pushOpening('wc', 'window', 'right', 0.6, 0.5);

        return { rooms, openings, width: W, depth: D, indoorArea: round3(W * D) };
      }

      // ----- Foto als Unterlage -----
      function renderPhoto() {
        const img = els.planPhoto;
        if (!img) return;
        const p = state.photo;
        if (!p || !p.visible) {
          img.style.display = 'none';
          return;
        }
        img.style.display = 'block';
        if (img.dataset.src !== p.src) {
          img.src = p.src;
          img.dataset.src = p.src;
        }
        img.style.width = `${p.wPx * p.scale}px`;
        img.style.height = `${p.hPx * p.scale}px`;
        img.style.left = `${p.xM * SCALE}px`;
        img.style.top = `${p.yM * SCALE}px`;
        img.style.opacity = String(p.opacity);
        img.style.transform = `rotate(${p.rotation || 0}deg)`;
      }

      function hidePhotoUnderlay() {
        if (!state.photo) return;
        state.photo.visible = false;
        renderPhoto();
        syncPhotoControls();
      }

      function syncPhotoControls() {
        const p = state.photo;
        els.photoControls?.classList.toggle('hidden', !p);
        els.btnPhotoRemove?.classList.toggle('hidden', !p);
        els.photoToggleWrap?.classList.toggle('hidden', !p);
        if (els.togglePhoto) els.togglePhoto.checked = !!(p && p.visible);
        if (els.photoHint) {
          els.photoHint.textContent = p
            ? 'Foto liegt halbtransparent unter dem Plan. Deckkraft, Größe, Drehung und Position stellst du hier ein.'
            : 'Kein Foto hinterlegt – der Plan stammt aus deinen Quadratmetern.';
        }
        if (!p) return;
        if (els.photoOpacity) els.photoOpacity.value = Math.round(p.opacity * 100);
        if (els.photoScale) els.photoScale.value = Math.round((p.scale / (p.baseScale || p.scale)) * 100);
        if (els.photoRotation) els.photoRotation.value = Math.round(p.rotation || 0);
        if (els.photoX) els.photoX.value = Math.round(p.xM * 100);
        if (els.photoY) els.photoY.value = Math.round(p.yM * 100);
      }

      function setPhotoFromDataUrl(src, wPx, hPx) {
        const b = planBounds();
        const baseScale = (Math.max(b.width, 2) * SCALE) / wPx;
        state.photo = { src, wPx, hPx, baseScale, scale: baseScale, rotation: 0, opacity: 0.4, visible: true, xM: b.x, yM: b.y };
        renderPhoto();
        syncPhotoControls();
      }

      function fitPhotoToPlan() {
        const p = state.photo;
        if (!p) return;
        const b = planBounds();
        p.baseScale = (Math.max(b.width, 2) * SCALE) / p.wPx;
        p.scale = p.baseScale;
        p.rotation = 0;
        p.xM = b.x;
        p.yM = b.y;
        renderPhoto();
        syncPhotoControls();
      }

      function loadPhotoFile(file, applyNow) {
        if (!file || !String(file.type || '').startsWith('image/')) return;
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            const maxSide = 1600;
            const factor = Math.min(1, maxSide / Math.max(img.width, img.height));
            const w = Math.max(1, Math.round(img.width * factor));
            const h = Math.max(1, Math.round(img.height * factor));
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            canvas.getContext('2d').drawImage(img, 0, 0, w, h);
            let dataUrl = canvas.toDataURL('image/jpeg', 0.72);
            try {
              if (dataUrl.length > 2200000) dataUrl = canvas.toDataURL('image/jpeg', 0.55);
            } catch (err) {
              // Ignorieren – Originaldaten bleiben nutzbar
            }
            setupPhoto = { src: dataUrl, wPx: w, hPx: h };
            if (els.setupPhotoImg) els.setupPhotoImg.src = dataUrl;
            els.setupPhotoEmpty?.classList.add('hidden');
            els.setupPhotoPreview?.classList.remove('hidden');
            renderSetupStep();
            if (applyNow) {
              setPhotoFromDataUrl(dataUrl, w, h);
              showMessage('Foto geladen – es liegt jetzt als Unterlage unter dem Plan.', 'success');
            }
          };
          img.onerror = () => showMessage('Das Bild konnte nicht gelesen werden.', 'error');
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      }

      // ----- Start-Assistent -----
      const SETUP_ROOM_NAMES = ['Wohnen', 'Schlafen', 'Küche', 'Bad', 'WC', 'Ab.', 'Flur', 'Loggia', 'Balkon'];
      const ROOM_MATCHES = [
        [/wohn|stube|living/i, 'living'],
        [/schlaf|kinder|jugend|zimmer/i, 'bedroom'],
        [/k[üu]ch|koche/i, 'kitchen'],
        [/bad|dusch/i, 'bathroom'],
        [/^(wc|gä|ga)/i, 'wc'],
        [/abstell|kammer|schrank|^ab/i, 'storage'],
        [/flur|diele|gang|korridor/i, 'hallway'],
        [/loggia|balkon|terrasse|freisitz/i, 'balcony'],
      ];
      let setupMode = 'rooms';
      let setupRows = [];
      let ocrBusy = false;

      function setupInputs() {
        return {
          area: parseFloat(els.setupArea?.value),
          hasBalcony: !!els.setupBalcony?.checked,
          hasWC: !!els.setupWc?.checked,
          name: (els.setupName?.value || '').trim(),
        };
      }

      function escapeAttr(v) {
        return String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      }

      function fmtNum(v, dec = 2) {
        return (Number(v) || 0).toFixed(dec).replace('.', ',');
      }

      function rowNumber(row, key) {
        const v = parseFloat(String(row[key] ?? '').replace(',', '.'));
        return isFinite(v) && v > 0 ? v : 0;
      }

      function rowArea(row) {
        const a = rowNumber(row, 'area');
        return a > 0 ? a : rowNumber(row, 'w') * rowNumber(row, 'd');
      }

      function setupRowsTotal() {
        return setupRows.reduce((sum, r) => sum + rowArea(r), 0);
      }

      function resetSetupRows() {
        setupRows = SETUP_ROOM_NAMES.map((name) => ({ name, w: '', d: '', area: '' }));
        renderSetupRows();
      }

      function renderSetupRows() {
        const box = els.setupRows;
        if (!box) return;
        box.innerHTML = '';
        setupRows.forEach((row, idx) => {
          const el = document.createElement('div');
          el.className = 'grid grid-cols-[1fr_58px_58px_54px_22px] gap-1 items-center px-1.5 py-1';
          el.innerHTML =
            `<input data-row="${idx}" data-f="name" type="text" value="${escapeAttr(row.name)}" placeholder="Raum" class="w-full text-[11px] font-medium rounded border border-transparent hover:border-slate-300 focus:border-brand-400 focus:outline-none px-1 py-1" />` +
            `<input data-row="${idx}" data-f="w" type="number" step="0.01" min="0" value="${row.w}" placeholder="–" class="w-full text-[11px] rounded border border-slate-200 px-1 py-1 focus:border-brand-400 focus:outline-none" />` +
            `<input data-row="${idx}" data-f="d" type="number" step="0.01" min="0" value="${row.d}" placeholder="–" class="w-full text-[11px] rounded border border-slate-200 px-1 py-1 focus:border-brand-400 focus:outline-none" />` +
            `<input data-row="${idx}" data-f="area" type="number" step="0.01" min="0" value="${row.area}" placeholder="–" class="w-full text-[11px] rounded border border-slate-200 px-1 py-1 text-right focus:border-brand-400 focus:outline-none" />` +
            `<button data-remove="${idx}" type="button" class="text-slate-300 hover:text-rose-600 text-xs leading-none" title="Zeile entfernen">✕</button>`;
          box.appendChild(el);
        });

        box.querySelectorAll('input[data-f]').forEach((inp) => {
          inp.addEventListener('input', () => {
            const row = setupRows[Number(inp.dataset.row)];
            const field = inp.dataset.f;
            row[field] = inp.value;
            if ((field === 'w' || field === 'd') && !row.areaTouched) {
              const w = rowNumber(row, 'w');
              const d = rowNumber(row, 'd');
              if (w > 0 && d > 0) {
                row.area = String(Math.round(w * d * 100) / 100);
                const areaInput = box.querySelector(`input[data-row="${inp.dataset.row}"][data-f="area"]`);
                if (areaInput) areaInput.value = row.area;
              }
            }
            if (field === 'area') row.areaTouched = true;
            updateSetupTotal();
          });
        });

        box.querySelectorAll('button[data-remove]').forEach((btn) => {
          btn.addEventListener('click', () => {
            setupRows.splice(Number(btn.dataset.remove), 1);
            renderSetupRows();
          });
        });

        updateSetupTotal();
      }

      function updateSetupTotal() {
        if (els.setupRoomsTotal) els.setupRoomsTotal.textContent = fmtArea(setupRowsTotal());
      }

      // ----- Übernahme aus der Wohnflächenberechnung -----
      function buildPlanFromRows(rows) {
        const rooms = JSON.parse(JSON.stringify(INITIAL_ROOMS));
        const openings = JSON.parse(JSON.stringify(INITIAL_OPENINGS));
        state.rooms = rooms;
        state.openings = openings;

        // Tabelle den Räumen zuordnen
        const dims = {};
        let matched = 0;
        let balconyCount = 0;
        for (const row of rows) {
          const name = String(row.name || '').trim();
          let targetId = null;
          for (const [re, id] of ROOM_MATCHES) {
            if (re.test(name)) {
              targetId = id;
              break;
            }
          }
          if (!targetId) continue;
          let id = targetId;
          if (id === 'balcony') {
            id = balconyCount === 0 ? 'balcony_south' : balconyCount === 1 ? 'balcony_north' : null;
            balconyCount += 1;
          }
          if (!id || dims[id]) continue;
          dims[id] = {
            name,
            w: rowNumber(row, 'w'),
            d: rowNumber(row, 'd'),
            area: Math.round(rowArea(row) * 100) / 100,
          };
          matched += 1;
        }

        const g = (id) => {
          const room = rooms.find((r) => r.id === id) || { widthMeters: 2, depthMeters: 2, name: id };
          const t = dims[id];
          return {
            w: t && t.w > 0 ? t.w : room.widthMeters,
            d: t && t.d > 0 ? t.d : room.depthMeters,
            name: t ? t.name : room.name,
            area: t ? t.area : room.officialArea || room.widthMeters * room.depthMeters,
          };
        };

        const bedroom = g('bedroom');
        const living = g('living');
        const kitchen = g('kitchen');
        const bath = g('bathroom');
        const wc = g('wc');
        const storage = g('storage');
        const hall = g('hallway');
        const south = g('balcony_south');
        const north = g('balcony_north');

        // Grundriss wie auf dem Original-Blatt: linke Spalte Schlafen / Bad+Flur / Wohnen,
        // rechte Spalte Küche / WC / Abstell, Balkone oben und unten.
        const x0 = 1.4;
        const yTop = 2.35;
        const Wl = Math.max(0.9, bedroom.w, living.w);
        const bathW = Math.min(Math.max(0.6, bath.w), Math.max(0.6, Wl - 0.6));
        const bandH = Math.max(bath.d, hall.d);
        const xRight = x0 + Wl;
        const yBand = yTop + bedroom.d;
        const yLiving = yBand + bandH;
        const yBottom = yLiving + living.d;

        const place = (id, x, y, w, d, name, area) => {
          const room = rooms.find((r) => r.id === id);
          if (!room) return;
          room.xMeters = Math.round(x * 1000) / 1000;
          room.yMeters = Math.round(y * 1000) / 1000;
          room.widthMeters = Math.round(w * 1000) / 1000;
          room.depthMeters = Math.round(d * 1000) / 1000;
          if (name) room.name = name;
          room.officialArea = Math.round((area || w * d) * 100) / 100;
        };

        place('bedroom', x0, yTop, Wl, bedroom.d, bedroom.name, bedroom.area);
        place('bathroom', x0, yBand, bathW, bandH, bath.name, bath.area);
        place('hallway', x0 + bathW, yBand, Math.max(0.6, Wl - bathW), bandH, hall.name, hall.area);
        place('living', x0, yLiving, Wl, living.d, living.name, living.area);
        place('kitchen', xRight, yTop, kitchen.w, kitchen.d, kitchen.name, kitchen.area);
        place('wc', xRight, yTop + kitchen.d, wc.w, wc.d, wc.name, wc.area);
        place('storage', xRight, yTop + kitchen.d + wc.d, storage.w, storage.d, storage.name, storage.area);
        place('balcony_south', x0, yBottom, south.w, south.d, south.name, south.area);
        place('balcony_north', xRight, yTop - north.d - 0.15, north.w, north.d, north.name, north.area);

        // Öffnungen an die neuen Wandlängen anpassen
        for (const op of openings) {
          const room = rooms.find((r) => r.id === op.roomId);
          if (!room) continue;
          const span = op.wall === 'top' || op.wall === 'bottom' ? room.widthMeters : room.depthMeters;
          op.widthMeters = Math.min(op.widthMeters, Math.max(0.45, span - 0.2));
          op.offsetMeters = clamp(op.offsetMeters, 0.02, Math.max(0.02, span - op.widthMeters - 0.02));
        }

        return { rooms, openings, matched };
      }

      // ----- Foto auslesen (OCR) -----
      function setOcrStatus(text, tone) {
        if (!els.setupOcrStatus) return;
        if (!text) {
          els.setupOcrStatus.classList.add('hidden');
          return;
        }
        els.setupOcrStatus.textContent = text;
        els.setupOcrStatus.classList.remove('hidden');
        els.setupOcrStatus.className =
          'text-[11px] ' + (tone === 'error' ? 'text-rose-700' : tone === 'ok' ? 'text-emerald-700' : 'text-slate-500');
      }

      function loadScriptOnce(src) {
        return new Promise((resolve, reject) => {
          const existing = document.querySelector(`script[data-ext="${src}"]`);
          if (existing) {
            if (existing.dataset.loaded === '1') resolve();
            else existing.addEventListener('load', () => resolve());
            return;
          }
          const el = document.createElement('script');
          el.src = src;
          el.async = true;
          el.dataset.ext = src;
          el.onload = () => {
            el.dataset.loaded = '1';
            resolve();
          };
          el.onerror = () => reject(new Error('script load failed'));
          document.head.appendChild(el);
        });
      }

      function prepareOcrCanvas(src) {
        return new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => {
            const target = 1900;
            const scale = Math.max(1, Math.min(3, target / Math.max(1, img.width)));
            const w = Math.round(img.width * scale);
            const h = Math.round(img.height * scale);
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, w, h);
            const data = ctx.getImageData(0, 0, w, h);
            const px = data.data;
            for (let i = 0; i < px.length; i += 4) {
              const g = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
              const v = Math.max(0, Math.min(255, (g - 95) * 1.9));
              px[i] = px[i + 1] = px[i + 2] = v;
            }
            ctx.putImageData(data, 0, 0);
            resolve(canvas);
          };
          img.onerror = reject;
          img.src = src;
        });
      }

      function parseAreaTable(rawText) {
        const text = String(rawText || '')
          .replace(/[|_]/g, ' ')
          .replace(/[ \t]+/g, ' ');
        const rows = [];
        const re = /([A-Za-zÄÖÜäöüß][A-Za-zÄÖÜäöüß.\-]{1,18})\s+(\d{1,2}[.,]\d{1,3})\s*[x×*]\s*(\d{1,2}[.,]\d{1,3})(?:\s*[x×*]\s*(\d{1,2}[.,]\d{1,2}))?\s+(\d{1,3}[.,]\d{1,2})/g;
        let m;
        const num = (s) => parseFloat(String(s).replace(',', '.'));
        // Häufiger OCR-Fehler: eine führende „1“ klebt am Maß (14,385 statt 4,385).
        // Wenn die Fläche mit der korrigierten Zahl besser passt, wird sie genommen.
        const variants = (v) => {
          const list = [v];
          const s = String(Math.round(v * 1000) / 1000);
          if (s.length > 2 && s.charAt(0) === '1') list.push(parseFloat(s.slice(1)));
          if (v > 20) list.push(v / 10);
          return list.filter((x) => isFinite(x) && x > 0.2 && x < 20);
        };
        while ((m = re.exec(text)) !== null) {
          const w = num(m[2]);
          const d = num(m[3]);
          const area = num(m[5]);
          const factor = m[4] ? num(m[4]) : 1;
          if (!(w > 0.3 && d > 0.3 && area > 0.4 && area < 120)) continue;
          let best = { w, d, err: Infinity };
          for (const cw of variants(w)) {
            for (const cd of variants(d)) {
              const err = Math.abs(cw * cd * (factor || 1) - area) / area;
              if (err < best.err - 1e-6) best = { w: cw, d: cd, err };
            }
          }
          rows.push({ name: m[1].trim(), w: best.w, d: best.d, factor, area });
        }
        return rows;
      }

      function applyOcrRows(parsed) {
        const sameName = (row, norm) => {
          const rn = String(row.name || '').toLowerCase().replace(/[^a-zäöüß]/g, '');
          return !!(rn && norm && (rn.startsWith(norm.slice(0, 4)) || norm.startsWith(rn.slice(0, 4))));
        };
        const used = new Set();
        for (const entry of parsed) {
          const norm = String(entry.name || '').toLowerCase().replace(/[^a-zäöüß]/g, '');
          let idx = setupRows.findIndex((r, i) => !used.has(i) && rowArea(r) === 0 && sameName(r, norm));
          if (idx < 0) idx = setupRows.findIndex((r, i) => !used.has(i) && sameName(r, norm));
          let row;
          if (idx < 0) {
            row = { name: entry.name, w: '', d: '', area: '' };
            setupRows.push(row);
            idx = setupRows.length - 1;
          } else {
            row = setupRows[idx];
          }
          used.add(idx);
          row.w = String(entry.w);
          row.d = String(entry.d);
          row.area = String(Math.round(entry.area * 100) / 100);
          row.areaTouched = true;
        }
        renderSetupRows();
        renderSetupPreview();
      }

      async function runSetupOcr() {
        if (ocrBusy) return;
        if (!setupPhoto) {
          setOcrStatus('Bitte zuerst in Schritt 1 ein Foto wählen (oder die Zahlen von Hand eintragen).', 'error');
          return;
        }
        ocrBusy = true;
        setOcrStatus('Lese Programm … 0 %');
        try {
          await loadScriptOnce('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js');
          if (!window.Tesseract) throw new Error('Tesseract fehlt');
          setOcrStatus('Erkenne Text … 0 %');
          const canvas = await prepareOcrCanvas(setupPhoto.src);
          const worker = await window.Tesseract.createWorker('deu', 1, {
            logger: (m) => {
              if (m && m.status === 'recognizing text') setOcrStatus(`Erkenne Text … ${Math.round(m.progress * 100)} %`);
            },
          });
          const { data } = await worker.recognize(canvas);
          await worker.terminate();
          const parsed = parseAreaTable(data && data.text);
          if (!parsed.length) {
            setOcrStatus('Keine Zahlen erkannt – bitte die Werte von Hand eintragen.', 'error');
            return;
          }
          applyOcrRows(parsed);
          setOcrStatus(`${parsed.length} Räume erkannt – bitte kurz prüfen und ggf. korrigieren.`, 'ok');
        } catch (err) {
          setOcrStatus('Automatische Erkennung nicht möglich (offline?). Bitte die Zahlen von Hand eintragen.', 'error');
        } finally {
          ocrBusy = false;
        }
      }

      function renderSetupPreview() {
        const box = els.setupPreview;
        if (!box) return;
        box.innerHTML = '';
        if (setupMode === 'rooms') {
          const rows = setupRows.filter((r) => String(r.name || '').trim() && rowArea(r) > 0);
          for (const row of rows) {
            const w = rowNumber(row, 'w');
            const d = rowNumber(row, 'd');
            const dims = w > 0 && d > 0 ? `${fmtNum(w)} × ${fmtNum(d)} m` : 'Maße folgen';
            const item = document.createElement('div');
            item.className = 'flex items-center justify-between gap-3 px-3 py-1.5';
            item.innerHTML = `<span class="text-slate-700">${escapeAttr(row.name)}</span><span class="text-slate-500 tabular-nums shrink-0">${dims} · ${fmtArea(rowArea(row))}</span>`;
            box.appendChild(item);
          }
          const sum = document.createElement('div');
          sum.className = 'flex items-center justify-between gap-3 px-3 py-2 bg-slate-50 font-semibold text-slate-900';
          sum.innerHTML = `<span>Wohnfläche</span><span class="tabular-nums">${fmtArea(setupRowsTotal())}</span>`;
          box.appendChild(sum);
          return;
        }
        const inp = setupInputs();
        const draft = buildDraftLayout(inp.area, inp);
        for (const room of draft.rooms) {
          const a = room.widthMeters * room.depthMeters;
          const row = document.createElement('div');
          row.className = 'flex items-center justify-between gap-3 px-3 py-1.5';
          row.innerHTML = `<span class="text-slate-700">${room.name}</span><span class="text-slate-500 tabular-nums shrink-0">${fmtMeters(room.widthMeters)} × ${fmtMeters(room.depthMeters)} · ${a.toFixed(2).replace('.', ',')} m²</span>`;
          box.appendChild(row);
        }
        const indoor = draft.rooms.filter((r) => !r.isBalcony).reduce((s, r) => s + r.widthMeters * r.depthMeters, 0);
        const sum = document.createElement('div');
        sum.className = 'flex items-center justify-between gap-3 px-3 py-2 bg-slate-50 font-semibold text-slate-900';
        sum.innerHTML = `<span>Wohnfläche</span><span class="tabular-nums">${indoor.toFixed(2).replace('.', ',')} m²</span>`;
        box.appendChild(sum);
      }

      function renderSetupPhotoPreview() {
        const has = !!setupPhoto;
        els.setupPhotoEmpty?.classList.toggle('hidden', has);
        els.setupPhotoPreview?.classList.toggle('hidden', !has);
        if (has && els.setupPhotoImg) els.setupPhotoImg.src = setupPhoto.src;
      }

      function renderSetupStep() {
        [1, 2, 3].forEach((i) => {
          const sec = els[`setupStep${i}`];
          if (sec) sec.classList.toggle('hidden', i !== setupStep);
          const dot = document.querySelector(`[data-step-dot="${i}"]`);
          if (dot) dot.className = 'setup-dot' + (i === setupStep ? ' is-active' : i < setupStep ? ' is-done' : '');
        });
        els.setupBack?.classList.toggle('invisible', setupStep === 1);
        if (els.setupNext) {
          els.setupNext.textContent = setupStep === 3 ? 'Maße übernehmen' : 'Weiter';
        }
        syncSetupMode();
        if (setupStep === 3) renderSetupPreview();
        renderSetupPhotoPreview();
      }

      function syncSetupMode() {
        const roomsMode = setupMode === 'rooms';
        els.setupRoomsPanel?.classList.toggle('hidden', !roomsMode);
        els.setupAreaPanel?.classList.toggle('hidden', roomsMode);
        if (els.setupModeRooms) {
          els.setupModeRooms.className = `px-2.5 py-1 ${roomsMode ? 'bg-brand-600 text-white' : 'bg-white text-slate-600'}`;
        }
        if (els.setupModeArea) {
          els.setupModeArea.className = `px-2.5 py-1 ${roomsMode ? 'bg-white text-slate-600' : 'bg-brand-600 text-white'}`;
        }
        if (els.setupStep3Title) els.setupStep3Title.textContent = '3. Bemaßung prüfen';
        if (els.setupStep3Hint) {
          els.setupStep3Hint.textContent =
            'Der Grundriss bleibt wie auf dem Foto. Diese Werte erscheinen als Maße und Flächen im Modell – nichts wird verschoben oder neu erfunden.';
        }
        if (els.setupStep3Note) {
          els.setupStep3Note.textContent = 'Die Summe unten ist die Wohnfläche laut Wohnflächenberechnung.';
        }
      }

      function openSetup() {
        setupStep = 1;
        if (!setupRows.length) resetSetupRows();
        else renderSetupRows();
        if (!setupPhoto && state.photo) setupPhoto = { src: state.photo.src, wPx: state.photo.wPx, hPx: state.photo.hPx };
        els.setupClose?.classList.remove('hidden');
        els.setupModal?.classList.remove('hidden');
        renderSetupStep();
      }

      function closeSetup() {
        els.setupModal?.classList.add('hidden');
        // Schließen ohne Auswahl = aktuellen Grundriss behalten
        if (!state.setupComplete) {
          state.setupComplete = true;
          saveToStorage();
        }
      }

      function saveToStorage() {
        try {
          localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({
              rooms: state.rooms,
              openings: state.openings,
              furniture: state.furniture,
              project: state.project,
              photo: state.photo,
              setupComplete: state.setupComplete,
            })
          );
          return true;
        } catch (err) {
          return false;
        }
      }

      function applyRoomTable() {
        const inp = setupInputs();
        const rows = setupRows.filter((r) => String(r.name || '').trim() && rowArea(r) > 0);
        const total = Math.round(rows.reduce((sum, r) => sum + rowArea(r), 0) * 100) / 100;

        // Der Grundriss bleibt wie auf dem Foto (Modell). Die Tabelle ist reine Bemaßung
        // und verschiebt keine Wände.
        const rooms = JSON.parse(JSON.stringify(INITIAL_ROOMS));
        const openings = JSON.parse(JSON.stringify(INITIAL_OPENINGS));
        const used = new Set();
        let balconyCount = 0;
        let matched = 0;

        for (const row of rows) {
          const name = String(row.name || '').trim();
          let targetId = null;
          for (const [re, id] of ROOM_MATCHES) {
            if (re.test(name)) {
              targetId = id;
              break;
            }
          }
          if (!targetId) continue;
          let id = targetId;
          if (id === 'balcony') {
            id = balconyCount === 0 ? 'balcony_south' : balconyCount === 1 ? 'balcony_north' : null;
            balconyCount += 1;
          }
          if (!id || used.has(id)) continue;
          const room = rooms.find((r) => r.id === id);
          if (!room) continue;
          used.add(id);
          matched += 1;
          room.officialWidth = rowNumber(row, 'w') || room.widthMeters;
          room.officialDepth = rowNumber(row, 'd') || room.depthMeters;
          room.officialArea = Math.round(rowArea(row) * 100) / 100;
        }

        state.rooms = rooms;
        state.openings = openings;
        state.furniture = [];
        state.selected = null;
        state.project = { name: inp.name || 'Meine Wohnung', area: total, source: 'foto' };
        state.setupComplete = true;
        if (setupPhoto) setPhotoFromDataUrl(setupPhoto.src, setupPhoto.wPx, setupPhoto.hPx);
        else state.photo = null;
        updateStageSize();
        applyProject();
        renderCatalog();
        renderRoomsEditor();
        renderAll();
        hidePhotoUnderlay();
        renderPhoto();
        syncPhotoControls();
        fitToViewport();
        saveToStorage();
        closeSetup();
        showMessage(`Grundriss aus dem Foto · ${matched} Räume mit ${fmtArea(total)} bemaßt – Wände und Türen wie gewohnt anpassbar. Foto bei Bedarf über „Foto“ in der Leiste einblenden.`, 'success');
      }

      function applySetupDraft() {
        if (setupMode === 'rooms') {
          applyRoomTable();
          return;
        }
        const inp = setupInputs();
        const draft = buildDraftLayout(inp.area, inp);
        state.rooms = draft.rooms;
        state.openings = draft.openings;
        state.furniture = [];
        state.selected = null;
        state.project = { name: inp.name || 'Meine Wohnung', area: round3(draft.indoorArea), source: setupPhoto ? 'foto' : 'qm' };
        state.setupComplete = true;
        if (setupPhoto) setPhotoFromDataUrl(setupPhoto.src, setupPhoto.wPx, setupPhoto.hPx);
        else state.photo = null;
        updateStageSize();
        applyProject();
        renderCatalog();
        renderRoomsEditor();
        renderAll();
        hidePhotoUnderlay();
        renderPhoto();
        syncPhotoControls();
        fitToViewport();
        saveToStorage();
        closeSetup();
        showMessage(`Vorläufiger Entwurf mit ${fmtArea(state.project.area)} erstellt – jetzt Wände ziehen und Türen einstellen. Foto bei Bedarf über „Foto“ in der Leiste einblenden.`, 'success');
      }

      function applySampleFlat() {
        state.rooms = JSON.parse(JSON.stringify(INITIAL_ROOMS));
        state.openings = JSON.parse(JSON.stringify(INITIAL_OPENINGS));
        state.furniture = createOriginalPresetFurniture();
        state.selected = null;
        state.project = { name: 'ETW Horster Str. 8, I. OG links · 59368 Werne', area: 63.73, source: 'beispiel' };
        state.setupComplete = true;
        if (setupPhoto) setPhotoFromDataUrl(setupPhoto.src, setupPhoto.wPx, setupPhoto.hPx);
        updateStageSize();
        applyProject();
        renderCatalog();
        renderRoomsEditor();
        renderAll();
        hidePhotoUnderlay();
        renderPhoto();
        syncPhotoControls();
        fitToViewport();
        saveToStorage();
        closeSetup();
        showMessage('Beispielwohnung geladen · Foto über „Foto“ in der Leiste einblendbar.', 'success');
      }

      // Assistent
      document.getElementById('btn-new-plan')?.addEventListener('click', openSetup);
      els.setupClose?.addEventListener('click', closeSetup);
      els.setupBack?.addEventListener('click', () => {
        if (setupStep > 1) {
          setupStep -= 1;
          renderSetupStep();
        }
      });
      els.setupNext?.addEventListener('click', () => {
        if (setupStep === 1) {
          setupStep = 2;
          renderSetupStep();
          return;
        }
        if (setupStep === 2) {
          let valid = true;
          let msg = '';
          if (setupMode === 'rooms') {
            const rows = setupRows.filter((r) => String(r.name || '').trim() && rowArea(r) > 0);
            const total = setupRowsTotal();
            valid = rows.length >= 1 && total >= 8 && total <= 500;
            msg = rows.length < 1 ? 'Bitte mindestens einen Raum mit Maßen oder m² eintragen.' : 'Die Summe liegt außerhalb von 8 – 500 m². Bitte die Zahlen prüfen.';
          } else {
            const inp = setupInputs();
            valid = !isNaN(inp.area) && inp.area >= 15 && inp.area <= 200;
            msg = 'Bitte eine Wohnfläche zwischen 15 und 200 m² eintragen.';
          }
          els.setupError?.classList.toggle('hidden', valid);
          if (!valid && els.setupError) els.setupError.textContent = msg;
          if (!valid) return;
          setupStep = 3;
          renderSetupStep();
          return;
        }
        applySetupDraft();
      });
      els.setupSample?.addEventListener('click', applySampleFlat);
      els.setupModeRooms?.addEventListener('click', () => {
        setupMode = 'rooms';
        syncSetupMode();
        els.setupError?.classList.add('hidden');
        if (setupStep === 3) renderSetupPreview();
      });
      els.setupModeArea?.addEventListener('click', () => {
        setupMode = 'area';
        syncSetupMode();
        els.setupError?.classList.add('hidden');
        if (setupStep === 3) renderSetupPreview();
      });
      els.setupAddRow?.addEventListener('click', () => {
        setupRows.push({ name: '', w: '', d: '', area: '' });
        renderSetupRows();
      });
      els.setupOcr?.addEventListener('click', runSetupOcr);
      els.setupPhotoInput?.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) loadPhotoFile(file, false);
      });
      els.setupCamera?.addEventListener('click', () => els.setupCameraInput?.click());
      els.setupCameraInput?.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) loadPhotoFile(file, false);
      });
      ['dragover', 'dragenter'].forEach((ev) => {
        els.setupDrop?.addEventListener(ev, (e) => {
          e.preventDefault();
          els.setupDrop.classList.add('border-brand-400', 'bg-brand-50/40');
        });
      });
      ['dragleave', 'drop'].forEach((ev) => {
        els.setupDrop?.addEventListener(ev, (e) => {
          e.preventDefault();
          els.setupDrop.classList.remove('border-brand-400', 'bg-brand-50/40');
        });
      });
      els.setupDrop?.addEventListener('drop', (e) => {
        const file = e.dataTransfer?.files && e.dataTransfer.files[0];
        if (file) loadPhotoFile(file, false);
      });
      els.setupArea?.addEventListener('input', () => {
        if (setupStep === 3) renderSetupPreview();
      });

      // Foto-Bedienung im Seitenmenü
      els.btnPhotoAdd?.addEventListener('click', () => els.photoInput?.click());
      els.photoInput?.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) loadPhotoFile(file, true);
      });
      els.btnPhotoRemove?.addEventListener('click', () => {
        state.photo = null;
        setupPhoto = null;
        renderPhoto();
        syncPhotoControls();
        showMessage('Foto entfernt.', 'info');
      });
      els.btnPhotoFit?.addEventListener('click', fitPhotoToPlan);
      els.togglePhoto?.addEventListener('change', () => {
        if (!state.photo) return;
        state.photo.visible = !!els.togglePhoto.checked;
        if (!state.photo.visible && els.photoDragMode) els.photoDragMode.checked = false;
        renderPhoto();
        syncPhotoControls();
        saveToStorage();
      });
      els.photoOpacity?.addEventListener('input', () => {
        if (!state.photo) return;
        state.photo.opacity = clamp((parseFloat(els.photoOpacity.value) || 55) / 100, 0.05, 1);
        renderPhoto();
      });
      els.photoScale?.addEventListener('input', () => {
        const p = state.photo;
        if (!p) return;
        p.scale = (p.baseScale || p.scale) * clamp((parseFloat(els.photoScale.value) || 100) / 100, 0.2, 3);
        renderPhoto();
      });
      els.photoRotation?.addEventListener('input', () => {
        if (!state.photo) return;
        state.photo.rotation = parseFloat(els.photoRotation.value) || 0;
        renderPhoto();
      });
      els.photoX?.addEventListener('change', () => {
        if (!state.photo) return;
        state.photo.xM = (parseFloat(els.photoX.value) || 0) / 100;
        renderPhoto();
      });
      els.photoY?.addEventListener('change', () => {
        if (!state.photo) return;
        state.photo.yM = (parseFloat(els.photoY.value) || 0) / 100;
        renderPhoto();
      });

      // Foto mit der Maus/dem Finger verschieben (nur im Modus „Foto verschieben“)
      els.stage?.addEventListener(
        'pointerdown',
        (e) => {
          if (!els.photoDragMode?.checked || !state.photo) return;
          if (e.target.closest('[data-furniture-id]') || e.target.closest('.wall-handle')) return;
          e.stopPropagation();
          e.preventDefault();
          const pt = screenToWorld(e.clientX, e.clientY);
          state.photoDrag = { startX: pt.x, startY: pt.y, origX: state.photo.xM, origY: state.photo.yM };
        },
        true
      );
      window.addEventListener('pointermove', (e) => {
        if (!state.photoDrag || !state.photo) return;
        const pt = screenToWorld(e.clientX, e.clientY);
        state.photo.xM = state.photoDrag.origX + (pt.x - state.photoDrag.startX);
        state.photo.yM = state.photoDrag.origY + (pt.y - state.photoDrag.startY);
        renderPhoto();
      });
      window.addEventListener('pointerup', () => {
        if (!state.photoDrag) return;
        state.photoDrag = null;
        syncPhotoControls();
      });

      // Raumliste im Bereich „Flächen“
      function renderAreaList() {
        const box = els.areaList;
        if (!box) return;
        box.innerHTML = '';
        const rooms = [...state.rooms].sort((a, b) => (a.isBalcony ? 1 : 0) - (b.isBalcony ? 1 : 0));
        const areaOf = (room) => room.officialArea || room.widthMeters * room.depthMeters;
        for (const room of rooms) {
          const a = areaOf(room);
          const w = room.officialWidth || room.widthMeters;
          const d = room.officialDepth || room.depthMeters;
          const row = document.createElement('div');
          row.className = 'py-1.5 flex items-center justify-between gap-2' + (room.isBalcony ? ' text-slate-500' : '');
          row.innerHTML = `<span class="truncate">${room.name} <span class="text-slate-400">(${fmtMeters(w)} × ${fmtMeters(d)})</span></span><span class="font-semibold tabular-nums shrink-0">${a.toFixed(2).replace('.', ',')} m²</span>`;
          box.appendChild(row);
        }
        const indoor = state.rooms.filter((r) => !r.isBalcony).reduce((s, r) => s + areaOf(r), 0);
        const foot = document.createElement('div');
        foot.className = 'py-1.5 flex items-center justify-between gap-2 font-semibold text-slate-900';
        foot.innerHTML = `<span>Summe Räume (ohne Balkon)</span><span class="tabular-nums">${indoor.toFixed(2).replace('.', ',')} m²</span>`;
        box.appendChild(foot);
      }

      // Initialisierung beim Start
      function init() {
        try {
          LEGACY_STORAGE_KEYS.forEach((k) => localStorage.removeItem(k));
          const saved = localStorage.getItem(STORAGE_KEY);
          if (saved) {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed.rooms)) state.rooms = parsed.rooms;
            if (Array.isArray(parsed.openings)) state.openings = parsed.openings;
            if (Array.isArray(parsed.furniture)) state.furniture = parsed.furniture;
            if (parsed.project) state.project = parsed.project;
            if (parsed.photo && parsed.photo.src) state.photo = parsed.photo;
            if (parsed.setupComplete === true || Array.isArray(parsed.rooms)) state.setupComplete = true;
          }
        } catch (err) {
          // Standardzustand verwenden
        }

        applyProject();
        updateStageSize();
        renderCatalog();
        renderRoomsEditor();
        renderAll();
        renderPhoto();
        syncPhotoControls();
        fitToViewport();
        setTimeout(fitToViewport, 80);
        if (!state.setupComplete) {
          setupPhoto = state.photo ? { src: state.photo.src, wPx: state.photo.wPx, hPx: state.photo.hPx } : null;
          openSetup();
        }
      }

      init();
    })();
