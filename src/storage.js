// Speichern im Browser: mehrere Wohnungen, plus Auto-Speichern des aktuellen Stands.

const PROJECTS_KEY = 'wohnungsplaner.projects.v1';
const CURRENT_KEY = 'wohnungsplaner.current.v1';
const LEGACY_KEYS = ['wohnungsplaner_werne_v8'];

const safeParse = (raw, fallback) => {
  try {
    return JSON.parse(raw) ?? fallback;
  } catch {
    return fallback;
  }
};

export function loadProjects() {
  return safeParse(localStorage.getItem(PROJECTS_KEY), []);
}

export function saveProjects(list) {
  localStorage.setItem(PROJECTS_KEY, JSON.stringify(list));
}

export function saveProject(project) {
  const list = loadProjects();
  const idx = list.findIndex((p) => p.id === project.id);
  const entry = { ...project, updatedAt: new Date().toISOString() };
  if (idx >= 0) list[idx] = entry;
  else list.push(entry);
  saveProjects(list);
  return entry;
}

export function deleteProject(id) {
  saveProjects(loadProjects().filter((p) => p.id !== id));
}

/** Autospeichern des aktuellen Stands (inkl. Foto). */
export function saveCurrent(payload) {
  try {
    localStorage.setItem(CURRENT_KEY, JSON.stringify(payload));
    return true;
  } catch (err) {
    // Speicher voll (meist wegen großer Fotos): ohne Foto erneut versuchen
    try {
      const { photo, ...rest } = payload;
      localStorage.setItem(CURRENT_KEY, JSON.stringify(rest));
      return true;
    } catch {
      return false;
    }
  }
}

export function loadCurrent() {
  return safeParse(localStorage.getItem(CURRENT_KEY), null);
}

export function clearCurrent() {
  localStorage.removeItem(CURRENT_KEY);
}

/** Übernimmt einen alten Stand aus dem Konzept-HTML, falls vorhanden. */
export function migrateLegacy() {
  if (loadCurrent()) return null;
  for (const key of LEGACY_KEYS) {
    const raw = localStorage.getItem(key);
    if (!raw) continue;
    const data = safeParse(raw, null);
    if (!data || !Array.isArray(data.rooms) || !data.rooms.length) continue;
    const rooms = data.rooms.map((r) => ({
      ...r,
      area: r.officialArea ?? Math.round(r.widthMeters * r.depthMeters * 100) / 100,
      name: r.name || 'Raum',
    }));
    return { rooms, openings: data.openings || [], furniture: data.furniture || [], project: data.project || null, photo: data.photo || null };
  }
  return null;
}

export function download(filename, content, type = 'application/json') {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export const slug = (name) =>
  (name || 'wohnung')
    .toLowerCase()
    .replace(/[äöüß]/g, (c) => ({ ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' }[c]))
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48) || 'wohnung';
