// Parcours d'apprentissage et génération des questions.
import { stringName, stringNumber, pcAt, pcName } from './theory.js';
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
    return { id: l.id, status, stars: rec?.stars || 0 };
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

function makeQuestion(type, cell, cfg, id) {
  const pc = pcAt(cell.s, cell.f);
  if (type === 'name') return { id, type, cell, pc, answer: pc, options: makeOptions(pc, cfg.choices || 4) };
  const openOnly = cfg.frets[0] === 0 && cfg.frets[1] === 0;
  const strings = openOnly ? cfg.strings : [cell.s];
  const answers = [];
  for (const s of strings) for (let f = cfg.frets[0]; f <= cfg.frets[1]; f++) if (pcAt(s, f) === pc) answers.push({ s, f });
  return { id, type, cell, pc, strings, answers };
}

/** Réponses proposées tirées d'un ensemble, dans l'ordre de l'ensemble. */
export function optionsFrom(pool, answer, n) {
  if (!n || n >= pool.length) return [...pool];
  const keep = new Set([answer, ...shuffle(pool.filter((x) => x !== answer)).slice(0, n - 1)]);
  return pool.filter((x) => keep.has(x));
}

/** Nouveau tirage des réponses proposées (question reposée après une erreur). */
export function refreshOptions(q, cfg) {
  if (q.type === 'name') q.options = makeOptions(q.answer, cfg.choices || 4);
  else if (q.type.startsWith('ear')) q.options = optionsFrom(cfg.pool, q.answer, cfg.choices);
}

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function makeEarQuestion(cfg, id) {
  const answer = pick(cfg.pool);
  const options = optionsFrom(cfg.pool, answer, cfg.choices);
  if (cfg.mode === 'note') return { id, type: 'ear-note', answer, options, notes: [48, 48 + answer], mode: 'ref' };
  const base = 45 + Math.floor(Math.random() * 10);
  if (cfg.mode === 'interval') return { id, type: 'ear-int', answer, options, notes: [base, base + answer], mode: cfg.harmonic ? 'harm' : 'mel' };
  return { id, type: 'ear-chord', answer, options, root: base, mode: 'chord' };
}

export function createSession(cfg) {
  if (cfg.kind === 'ear') {
    const count = cfg.count || 10;
    const queue = [];
    for (let i = 0; i < count; i++) {
      let q;
      let guard = 0;
      do { q = makeEarQuestion(cfg, i); } while (queue.length && queue[queue.length - 1].answer === q.answer && cfg.pool.length > 2 && guard++ < 10);
      queue.push(q);
    }
    return { cfg, queue, total: count, done: 0, wrong: new Set(), startedAt: Date.now() };
  }
  const cells = [];
  for (const s of cfg.strings) for (let f = cfg.frets[0]; f <= cfg.frets[1]; f++) cells.push({ s, f });
  const count = cfg.count || 10;
  const queue = [];
  let last = null;
  for (let i = 0; i < count; i++) {
    let c;
    let guard = 0;
    do { c = cells[Math.floor(Math.random() * cells.length)]; }
    while (cells.length > 1 && last && c.s === last.s && c.f === last.f && guard++ < 20);
    last = c;
    const type = cfg.types[Math.floor(Math.random() * cfg.types.length)];
    queue.push(makeQuestion(type, c, cfg, i));
  }
  return { cfg, queue, total: count, done: 0, wrong: new Set(), startedAt: Date.now() };
}
