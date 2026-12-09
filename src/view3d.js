// 3D-Modell der Wohnung mit three.js: Wände, Böden, Türen, Fenster, Möbel, Raumnamen.
// Die Geometrie kommt aus demselben Datenmodell wie der 2D-Plan – ändert sich dort etwas,
// wird hier neu aufgebaut.

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { planBounds, wallSegments, dedupeOpenings } from './model.js';

const WALL_COLOR = 0xf1f5f9;
const WALL_TOP = 0xcbd5e1;

export function createView3D(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xeaf1fb);

  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 500);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.minDistance = 2;
  controls.maxDistance = 90;
  controls.screenSpacePanning = false;

  // Licht
  const hemi = new THREE.HemisphereLight(0xffffff, 0x94a3b8, 1.15);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(8, 18, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 80;
  sun.shadow.camera.left = -25;
  sun.shadow.camera.right = 25;
  sun.shadow.camera.top = 25;
  sun.shadow.camera.bottom = -25;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xffffff, 0.35);
  fill.position.set(-10, 8, -12);
  scene.add(fill);

  // Boden (Gelände)
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 1 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  scene.add(ground);
  const grid = new THREE.GridHelper(120, 120, 0xcbd5e1, 0xe2e8f0);
  grid.position.y = -0.01;
  scene.add(grid);

  const root = new THREE.Group();
  scene.add(root);

  let wallHeight = 2.7;
  let showFurniture = true;
  let showLabels = true;
  let labels = [];
  let bounds = { width: 8, depth: 6, x: 0, y: 0 };

  const labelCanvas = () => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    return c;
  };

  function makeLabel(text, sub) {
    const c = labelCanvas();
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = 'rgba(15,23,42,0.72)';
    const r = 28;
    ctx.beginPath();
    ctx.roundRect?.(6, 6, c.width - 12, c.height - 12, r);
    if (!ctx.roundRect) ctx.rect(6, 6, c.width - 12, c.height - 12);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(text, c.width / 2, sub ? 58 : 78);
    if (sub) {
      ctx.font = '600 28px Inter, system-ui, sans-serif';
      ctx.fillStyle = '#c7d2fe';
      ctx.fillText(sub, c.width / 2, 96);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    sprite.scale.set(2.2, 0.55, 1);
    return sprite;
  }

  function clear() {
    for (const child of [...root.children]) {
      root.remove(child);
      child.traverse?.((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of mats) {
            if (m.map) m.map.dispose();
            m.dispose();
          }
        }
      });
    }
    labels = [];
  }

  function floorColorFor(room) {
    const name = (room.name || '').toLowerCase();
    if (room.isBalcony) return 0xc7e9d0;
    if (/bad|wc|dusch|toilette/.test(name)) return 0xdbeafe;
    if (/küch|kuch|koch/.test(name)) return 0xfde9d3;
    if (/schlaf/.test(name)) return 0xe9e3fb;
    if (/wohn/.test(name)) return 0xf6e8cf;
    return 0xf1f5f9;
  }

  function addRoomFloor(room) {
    const shape = new THREE.Shape();
    shape.moveTo(room.xMeters, room.yMeters);
    shape.lineTo(room.xMeters + room.widthMeters, room.yMeters);
    shape.lineTo(room.xMeters + room.widthMeters, room.yMeters + room.depthMeters);
    shape.lineTo(room.xMeters, room.yMeters + room.depthMeters);
    shape.closePath();
    const geo = new THREE.ShapeGeometry(shape);
    const mat = new THREE.MeshStandardMaterial({ color: floorColorFor(room), roughness: 0.85, metalness: 0.02 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.y = 0.01;
    mesh.receiveShadow = true;
    root.add(mesh);

    if (showLabels) {
      const sprite = makeLabel(room.name || 'Raum', `${(room.area ?? room.widthMeters * room.depthMeters).toFixed(2).replace('.', ',')} m²`);
      sprite.position.set(room.xMeters + room.widthMeters / 2, Math.min(wallHeight, 2.2) * 0.55, room.yMeters + room.depthMeters / 2);
      root.add(sprite);
      labels.push(sprite);
    }
  }

  function addWall(seg) {
    const { x1, y1, x2, y2, thickness, kind } = seg;
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (len < 0.02) return;
    const h = kind === 'balkon' ? Math.min(1.1, wallHeight) : wallHeight;
    const geo = new THREE.BoxGeometry(len, h, thickness);
    const isInnen = kind === 'innen';
    const mat = new THREE.MeshStandardMaterial({
      color: kind === 'balkon' ? 0xdbeafe : WALL_COLOR,
      roughness: 0.9,
      metalness: 0.0,
      transparent: kind === 'balkon',
      opacity: kind === 'balkon' ? 0.55 : 1,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.position.set((x1 + x2) / 2, h / 2, (y1 + y2) / 2);
    const angle = Math.atan2(y2 - y1, x2 - x1);
    mesh.rotation.y = -angle;
    root.add(mesh);

    // dunkle Oberkante, damit Wände im Grundriss lesbar bleiben
    const top = new THREE.Mesh(
      new THREE.BoxGeometry(len, 0.03, thickness * 1.02),
      new THREE.MeshStandardMaterial({ color: isInnen ? WALL_TOP : 0x94a3b8, roughness: 0.8 })
    );
    top.position.set((x1 + x2) / 2, h + 0.015, (y1 + y2) / 2);
    top.rotation.y = -angle;
    root.add(top);
  }

  function addOpenings(openings) {
    for (const op of openings) {
      const { x, y, horizontal, width } = op.placement;
      const isDoor = op.kind === 'door';
      const h = isDoor ? Math.min(2.05, wallHeight - 0.2) : Math.min(1.3, wallHeight - 0.6);
      const sill = isDoor ? 0 : Math.min(0.9, wallHeight - h - 0.1);
      const geo = new THREE.BoxGeometry(horizontal ? width : 0.06, h, horizontal ? 0.06 : width);
      const mat = new THREE.MeshStandardMaterial({
        color: isDoor ? 0xa16207 : 0x7dd3fc,
        roughness: 0.4,
        metalness: isDoor ? 0.1 : 0.25,
        transparent: !isDoor,
        opacity: isDoor ? 1 : 0.55,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, sill + h / 2, y);
      mesh.castShadow = isDoor;
      root.add(mesh);
      // Rahmen
      const frameMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
      const frame = new THREE.Mesh(new THREE.BoxGeometry(horizontal ? width + 0.08 : 0.12, 0.06, horizontal ? 0.12 : width + 0.08), frameMat);
      frame.position.set(x, sill + h + 0.03, y);
      root.add(frame);
    }
  }

  function addFurniture(furniture) {
    if (!showFurniture) return;
    for (const item of furniture) {
      const h = item.heightMeters || 0.75;
      const geo = new THREE.BoxGeometry(item.widthMeters, h, item.depthMeters);
      const color = new THREE.Color(item.color || '#6366f1');
      const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.65, metalness: 0.05 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.position.set(item.xMeters + item.widthMeters / 2, h / 2 + 0.01, item.yMeters + item.depthMeters / 2);
      mesh.rotation.y = -((item.rotation || 0) * Math.PI) / 180;
      root.add(mesh);
    }
  }

  function build(state) {
    clear();
    if (!state.rooms.length) {
      renderer.render(scene, camera);
      return;
    }
    bounds = planBounds(state.rooms);
    for (const room of state.rooms) addRoomFloor(room);
    for (const seg of wallSegments(state.rooms)) addWall(seg);
    addOpenings(dedupeOpenings(state.openings, state.rooms));
    addFurniture(state.furniture);
    fit();
  }

  function fit() {
    const cx = bounds.x + bounds.width / 2;
    const cz = bounds.y + bounds.depth / 2;
    // Abstand so wählen, dass die ganze Wohnung im Bild liegt – auch bei langen Grundrissen.
    const canvasRect = canvas.parentElement?.getBoundingClientRect();
    const aspect = canvasRect && canvasRect.height > 0 ? canvasRect.width / canvasRect.height : 1.6;
    camera.aspect = aspect;
    camera.fov = 42;
    camera.updateProjectionMatrix();
    const vFov = (camera.fov * Math.PI) / 180;
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
    const radius = Math.max(2, Math.hypot(bounds.width, bounds.depth) / 2);
    const distance = Math.max(radius / Math.tan(vFov / 2), radius / Math.tan(hFov / 2)) * 1.25 + 1.5;
    controls.target.set(cx, 0.9, cz);
    const dir = new THREE.Vector3(0.62, 0.95, 0.9).normalize();
    camera.position.copy(controls.target).addScaledVector(dir, distance);
    camera.lookAt(controls.target);
    controls.update();
    resize();
  }

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width));
    const h = Math.max(1, Math.floor(rect.height));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }

  let raf = 0;
  function loop() {
    raf = requestAnimationFrame(loop);
    controls.update();
    renderer.render(scene, camera);
  }

  function start() {
    if (!raf) loop();
    resize();
  }
  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
  }

  return {
    build,
    start,
    stop,
    resize,
    resetView: fit,
    setWallHeight(v) {
      wallHeight = Number(v) || 2.7;
    },
    setShowFurniture(v) {
      showFurniture = !!v;
    },
    setShowLabels(v) {
      showLabels = !!v;
    },
    get wallHeight() {
      return wallHeight;
    },
  };
}
