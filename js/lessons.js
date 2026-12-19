// Parcours d'apprentissage et génération des questions.
import { stringName, stringNumber, pcAt, pcName, midiAt, mod12, pcOf, parseInterval, ROOTS } from './theory.js';
import { getState } from './store.js';

const ALL = [0, 1, 2, 3, 4, 5];
const STRING_TIPS = [
  'La plus grave. Ses notes servent de fondamentale à beaucoup d’accords barrés.',
  'Deuxième repère des accords barrés : à connaître par cœur.',
  'Comme sur les cordes graves : 5 cases plus haut que la corde précédente.',
  'Attention : la corde de Si n’est qu’à 4 cases au-dessus de celle-ci.',
  'Le seul écart de 4 cases avec la corde précédente : décale tes repères d’une case.',
  'Bonne nouvelle : mêmes notes que la corde de Mi grave, deux octaves plus haut.'
];
const COLORS = ['blue', 'amber', 'purple', 'pink', 'teal', 'green'];

export function buildUnits() {
  const units = [{
    id: 'vide',
    title: 'Les cordes à vide',
    desc: 'Les 6 notes jouées sans appuyer : la base de tout le reste.',
    color: 'green',
    lessons: [
      { id: 'vide-1', title: 'Découverte', strings: ALL, frets: [0, 0], types: ['name'], choices: 4, count: 8 },
      { id: 'vide-2', title: 'Dans l’autre sens', strings: ALL, frets: [0, 0], types: ['find'], count: 8 },
      { id: 'vide-3', title: 'Révision', strings: ALL, frets: [0, 0], types: ['name', 'find'], choices: 6, count: 10 }
    ]
  }];
  ALL.forEach((s, i) => units.push({
    id: `c${s}`,
    title: `Corde de ${stringName(s)} (n° ${stringNumber(s)})`,
    desc: STRING_TIPS[s],
    color: COLORS[i],
    lessons: [
      { id: `c${s}-1`, title: 'Cases 0 à 5', strings: [s], frets: [0, 5], types: ['name'], choices: 4 },
      { id: `c${s}-2`, title: 'Trouve la case', strings: [s], frets: [0, 5], types: ['find'] },
      { id: `c${s}-3`, title: 'Cases 5 à 12', strings: [s], frets: [5, 12], types: ['name', 'find'], choices: 4 },
      { id: `c${s}-4`, title: 'Toute la corde', strings: [s], frets: [0, 12], types: ['name', 'find'], choices: 12 }
    ]
  }));
  units.push({
    id: 'manche',
    title: 'Tout le manche',
    desc: 'Toutes les cordes mélangées, jusqu’à la case 12.',
    color: 'red',
    lessons: [
      { id: 'm-1', title: 'Cordes graves', strings: [0, 1, 2], frets: [0, 12], types: ['name', 'find'], choices: 12 },
      { id: 'm-2', title: 'Cordes aiguës', strings: [3, 4, 5], frets: [0, 12], types: ['name', 'find'], choices: 12 },
      { id: 'm-3', title: 'Le manche entier', strings: ALL, frets: [0, 12], types: ['name', 'find'], choices: 12, count: 15 }
    ]
  }, {
    id: 'haut',
    title: 'Haut du manche',
    desc: 'Au-delà de la case 12, les notes recommencent : la case 13 sonne comme la case 1, une octave plus haut.',
    color: 'blue',
    lessons: [
      { id: 'h-1', title: 'Cordes graves, cases 12 à 15', strings: [0, 1, 2], frets: [12, 15], types: ['name', 'find'], choices: 12 },
      { id: 'h-2', title: 'Cordes aiguës, cases 12 à 15', strings: [3, 4, 5], frets: [12, 15], types: ['name', 'find'], choices: 12 },
      { id: 'h-3', title: 'Toutes les cordes, cases 12 à 15', strings: ALL, frets: [12, 15], types: ['name', 'find'], choices: 12 },
      { id: 'h-4', title: 'Le manche de 0 à 15', strings: ALL, frets: [0, 15], types: ['name', 'find'], choices: 12, count: 15 }
    ]
  }, {
    id: 'reperes',
    title: 'Repères avancés',
    desc: 'Toutes les positions d’une note, les octaves, les intervalles et les degrés.',
    color: 'purple',
    lessons: [
      { id: 'r-1', title: 'Toutes les positions : 1 ou 2 cordes', strings: ALL, span: 2, frets: [0, 12], types: ['find-all'], count: 8 },
      { id: 'r-2', title: 'Toutes les positions : tout le manche', strings: ALL, frets: [0, 12], types: ['find-all'], count: 6 },
      { id: 'r-3', title: 'Octaves', strings: ALL, frets: [0, 12], types: ['octave'] },
      { id: 'r-4', title: 'Intervalles sur le manche', strings: ALL, frets: [0, 12], types: ['interval'], intervals: ['b3', '3', '4', '5', '8'] },
      { id: 'r-5', title: 'Degrés', types: ['degree'], degrees: ['b3', '3', '4', '5', '6', 'b7', '7'], choices: 4 }
    ]
  }, {
    id: 'expert',
    title: 'Expert',
    desc: 'Tout le manche jusqu’à la case 15, de moins en moins de repères, puis contre la montre.',
    color: 'amber',
    lessons: [
      { id: 'e-1', title: 'Sans numéros de cases', strings: ALL, frets: [0, 15], types: ['name', 'find'], choices: 12, hideFretNumbers: true },
      { id: 'e-2', title: 'Sans aucun repère', strings: ALL, frets: [0, 15], types: ['name', 'find'], choices: 12, hideFretNumbers: true, hideStringLabels: true },
      { id: 'e-3', title: 'Contre-la-montre', strings: ALL, frets: [0, 15], types: ['name', 'find'], choices: 12, timer: 6, count: 15 }
    ]
  });
  return units;
}

export function buildEarUnits() {
  const n = (pc) => pcName(pc);
  const EAR = { kind: 'ear', back: '#/oreille' };
  return [{
    id: 'o-notes',
    title: 'Reconnaître les notes',
    desc: `La note de référence (${n(0)}) est jouée, puis une seconde note : retrouve laquelle.`,
    color: 'teal',
    lessons: [
      { ...EAR, id: 'o-n1', title: `${n(0)}, ${n(4)}, ${n(7)}`, mode: 'note', pool: [0, 4, 7], choices: 3, count: 8 },
      { ...EAR, id: 'o-n2', title: 'Notes naturelles', mode: 'note', pool: [0, 2, 4, 5, 7, 9, 11], choices: 4 },
      { ...EAR, id: 'o-n3', title: 'Toutes les notes', mode: 'note', pool: [...Array(12).keys()], choices: 12 }
    ]
  }, {
    id: 'o-int',
    title: 'Les intervalles',
    desc: 'Deux notes sont jouées : identifie l’écart qui les sépare.',
    color: 'purple',
    lessons: [
      { ...EAR, id: 'o-i1', title: 'Tierces, quinte, octave', mode: 'interval', pool: [3, 4, 7, 12], choices: 4 },
      { ...EAR, id: 'o-i2', title: 'Quartes et sixtes', mode: 'interval', pool: [3, 4, 5, 7, 8, 9, 12], choices: 4 },
      { ...EAR, id: 'o-i3', title: 'Tous les intervalles', mode: 'interval', pool: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], choices: 6 },
      { ...EAR, id: 'o-i4', title: 'Notes simultanées', mode: 'interval', pool: [3, 4, 5, 7, 8, 9, 12], harmonic: true, choices: 4 }
    ]
  }, {
    id: 'o-acc',
    title: 'Les accords',
    desc: 'Un accord est joué : reconnais sa couleur.',
    color: 'pink',
    lessons: [
      { ...EAR, id: 'o-a1', title: 'Majeur ou mineur', mode: 'chord', pool: ['maj', 'min'], choices: 2, count: 8 },
      { ...EAR, id: 'o-a2', title: 'Diminué et augmenté', mode: 'chord', pool: ['maj', 'min', 'dim', 'aug'], choices: 4 },
      { ...EAR, id: 'o-a3', title: 'Accords de septième', mode: 'chord', pool: ['7', 'maj7', 'm7', 'm7b5'], choices: 4 },
      { ...EAR, id: 'o-a4', title: 'Accords suspendus', mode: 'chord', pool: ['maj', 'min', 'sus2', 'sus4'], choices: 4 }
    ]
  }, {
    id: 'o-exp',
    title: 'Oreille experte',
    desc: 'Intervalles descendants, accords enrichis, renversements et petites mélodies.',
    color: 'amber',
    lessons: [
      { ...EAR, id: 'o-x1', title: 'Intervalles descendants', mode: 'interval', pool: [3, 4, 5, 7, 8, 9, 12], descending: true, choices: 4 },
      { ...EAR, id: 'o-x2', title: 'Septièmes et neuvièmes', mode: 'chord', pool: ['7', 'maj7', 'm7', '9', 'add9', '7sus4'], choices: 4 },
      { ...EAR, id: 'o-x3', title: 'Renversements', mode: 'chord', pool: ['maj', 'min'], inversions: true, choices: 2 },
      { ...EAR, id: 'o-x4', title: 'Mélodies de 3 notes', mode: 'melody', pool: [0, 2, 4, 5, 7, 9, 11], choices: 4, count: 8 }
    ]
  }];
}

export const flatLessons = (units) => units.flatMap((u) => u.lessons);
export const findLesson = (units, id) => flatLessons(units).find((l) => l.id === id) || null;

/** Statut de chaque leçon : done, current (prochaine à faire) ou locked. */
export function lessonStatus(units) {
  const st = getState();
  let prevDone = true;
  return flatLessons(units).map((l) => {
    const rec = st.lessons[l.id];
    const done = Boolean(rec?.done);
    const status = done ? 'done' : prevDone ? 'current' : 'locked';
    prevDone = done;
    return { id: l.id, status, stars: rec?.stars || 0, skipped: Boolean(rec?.skipped) };
  });
}

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function makeOptions(pc, n) {
  if (n >= 12) return [...Array(12).keys()];
  const others = shuffle([...Array(12).keys()].filter((p) => p !== pc)).slice(0, n - 1);
  return shuffle([pc, ...others]);
}

/** Réponses proposées tirées d'un ensemble, dans l'ordre de l'ensemble. */
export function optionsFrom(pool, answer, n) {
  if (!n || n >= pool.length) return [...pool];
  const keep = new Set([answer, ...shuffle(pool.filter((x) => x !== answer)).slice(0, n - 1)]);
  return pool.filter((x) => keep.has(x));
}

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

/** Positions { s, f } des cordes et cases données qui vérifient test(s, f). */
export function positionsWhere(strings, [lo, hi], test) {
  const out = [];
  for (const s of strings) for (let f = lo; f <= hi; f++) if (test(s, f)) out.push({ s, f });
  return out;
}

/** Cordes d'une question « toutes les positions » : 1 à span cordes voisines, ou toutes. */
function stringsFor(cfg) {
  if (!cfg.span) return cfg.strings;
  const n = 1 + Math.floor(Math.random() * Math.min(cfg.span, cfg.strings.length));
  const start = Math.floor(Math.random() * (cfg.strings.length - n + 1));
  return cfg.strings.slice(start, start + n);
}

// ---------- Mélodies de 3 notes ----------
const melKey = (pcs) => pcs.join('-');

function melodyOptions(answer, pool, n) {
  const pcs = answer.split('-').map(Number);
  const set = new Set([answer]);
  for (let guard = 0; set.size < n && guard < 200; guard++) {
    const v = [...pcs];
    const idx = Math.random() < 0.5 ? [1] : Math.random() < 0.5 ? [2] : [1, 2];
    idx.forEach((i) => { v[i] = pick(pool.filter((p) => p !== pcs[i])); });
    if (v[1] !== v[0] && v[2] !== v[1]) set.add(melKey(v));
  }
  return shuffle([...set]);
}

/** Nouveau tirage des réponses proposées (question reposée après une erreur). */
export function refreshOptions(q) {
  const cfg = q.cfg;
  if (q.type === 'name' || q.type === 'degree') q.options = makeOptions(q.answer, cfg.choices || 4);
  else if (q.type === 'ear-mel') q.options = melodyOptions(q.answer, cfg.pool, cfg.choices || 4);
  else if (q.type.startsWith('ear')) q.options = optionsFrom(cfg.pool, q.answer, cfg.choices);
}

// ---------- Questions sur le manche ----------
function boardQuestion(type, cfg, id, last) {
  if (type === 'degree') {
    const root = pick(ROOTS);
    const iv = parseInterval(pick(cfg.degrees));
    const answer = mod12(pcOf(root) + iv.semi);
    return { id, type, root, iv, answer, options: makeOptions(answer, cfg.choices || 4) };
  }
  let q = null;
  for (let guard = 0; guard < 60 && !q; guard++) {
    const strings = type === 'find-all' ? stringsFor(cfg) : cfg.strings;
    const cells = positionsWhere(strings, cfg.frets, () => true);
    const cell = pick(cells);
    if (last && cells.length > 1 && cell.s === last.s && cell.f === last.f && guard < 59) continue;
    const pc = pcAt(cell.s, cell.f);
    if (type === 'name') q = { id, type, cell, pc, answer: pc, options: makeOptions(pc, cfg.choices || 4) };
    else if (type === 'find') {
      const openOnly = cfg.frets[0] === 0 && cfg.frets[1] === 0;
      const on = openOnly ? cfg.strings : [cell.s];
      q = { id, type, cell, pc, strings: on, answers: positionsWhere(on, cfg.frets, (s, f) => pcAt(s, f) === pc) };
    } else if (type === 'find-all') {
      q = { id, type, cell, pc, strings, answers: positionsWhere(strings, cfg.frets, (s, f) => pcAt(s, f) === pc) };
    } else {
      // octave ou intervalle : la note visée doit exister dans la plage de cases
      const iv = parseInterval(type === 'octave' ? '8' : pick(cfg.intervals));
      const target = midiAt(cell.s, cell.f) + iv.semi;
      const answers = positionsWhere(cfg.strings, cfg.frets, (s, f) => midiAt(s, f) === target);
      if (answers.length) q = { id, type, cell, pc, iv, target, answers };
    }
  }
  return q;
}

// ---------- Questions d'oreille ----------
function earQuestion(cfg, id) {
  if (cfg.mode === 'melody') {
    const pcs = [pick(cfg.pool)];
    while (pcs.length < 3) { const p = pick(cfg.pool); if (p !== pcs[pcs.length - 1]) pcs.push(p); }
    const answer = melKey(pcs);
    return { id, type: 'ear-mel', answer, options: melodyOptions(answer, cfg.pool, cfg.choices || 4), notes: pcs.map((p) => 60 + p), mode: 'seq' };
  }
  const answer = pick(cfg.pool);
  const options = optionsFrom(cfg.pool, answer, cfg.choices);
  if (cfg.mode === 'note') return { id, type: 'ear-note', answer, options, notes: [48, 48 + answer], mode: 'ref' };
  const base = 45 + Math.floor(Math.random() * 10);
  if (cfg.mode === 'interval') {
    const notes = cfg.descending ? [base + answer, base] : [base, base + answer];
    return { id, type: 'ear-int', answer, options, notes, mode: cfg.harmonic ? 'harm' : 'mel', descending: Boolean(cfg.descending) };
  }
  const inv = cfg.inversions ? 1 + Math.floor(Math.random() * 2) : 0;
  return { id, type: 'ear-chord', answer, options, root: base, inv, mode: 'chord' };
}

/** count questions pour une leçon ; chaque question garde sa config (q.cfg). */
export function makeQuestions(cfg, count) {
  const queue = [];
  let last = null;
  for (let i = 0; i < count; i++) {
    let q;
    if (cfg.kind === 'ear') {
      let guard = 0;
      do { q = earQuestion(cfg, i); } while (queue.length && queue[queue.length - 1].answer === q.answer && cfg.pool.length > 2 && guard++ < 10);
    } else {
      const type = pick(cfg.types);
      q = boardQuestion(type, cfg, i, last) || boardQuestion('name', { ...cfg, choices: cfg.choices || 4 }, i, null);
      last = q.cell || null;
    }
    q.cfg = cfg;
    queue.push(q);
  }
  return queue;
}

/** Une question tirée d'une leçon prise au hasard (tests de passage et de niveau). */
export function questionFrom(cfgs, id) {
  const q = makeQuestions(pick(cfgs), 1)[0];
  q.id = id;
  return q;
}

export function createSession(cfg) {
  const count = cfg.count || 10;
  return { cfg, queue: makeQuestions(cfg, count), total: count, done: 0, wrong: new Set(), timeouts: 0, startedAt: Date.now() };
}
