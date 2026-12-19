// Progression et réglages enregistrés dans le navigateur (localStorage).
const KEY = 'six-cordes:v1';
const DEFAULT = {
  xp: 0,
  streak: 0,
  lastDay: null,
  daily: { date: null, xp: 0 },
  lessons: {},
  settings: { notation: 'latin', sound: true, goal: 30, onboarded: false }
};

const clone = (o) => JSON.parse(JSON.stringify(o));

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      return { ...clone(DEFAULT), ...d, settings: { ...DEFAULT.settings, ...d.settings }, daily: { ...DEFAULT.daily, ...d.daily } };
    }
  } catch (e) { /* stockage indisponible : on repart de zéro */ }
  return clone(DEFAULT);
}

let state = load();

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* mode privé */ }
}

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const dayDiff = (a, b) => Math.round((new Date(`${b}T12:00:00`) - new Date(`${a}T12:00:00`)) / 86400000);

export const getState = () => state;

export function currentStreak() {
  if (!state.lastDay) return 0;
  return dayDiff(state.lastDay, today()) <= 1 ? state.streak : 0;
}

export const todayXp = () => (state.daily.date === today() ? state.daily.xp : 0);

export function recordLesson(id, { xp, stars }) {
  const t = today();
  if (state.lastDay !== t) {
    state.streak = state.lastDay && dayDiff(state.lastDay, t) === 1 ? state.streak + 1 : 1;
    state.lastDay = t;
  }
  state.xp += xp;
  if (state.daily.date !== t) state.daily = { date: t, xp: 0 };
  state.daily.xp += xp;
  if (id) {
    const prev = state.lessons[id];
    state.lessons[id] = { done: true, stars: Math.max(stars, prev?.stars || 0), count: (prev?.count || 0) + 1 };
  }
  save();
}

/** Leçons validées par un test : terminées sans étoile, sans écraser une leçon déjà réussie. */
export function markSkipped(ids) {
  for (const id of ids) {
    if (!state.lessons[id]?.done) state.lessons[id] = { done: true, stars: 0, skipped: true };
  }
  save();
}

export function setSetting(k, v) {
  state.settings[k] = v;
  save();
}

export function resetProgress() {
  const { settings } = state;
  state = clone(DEFAULT);
  state.settings = settings;
  save();
}
