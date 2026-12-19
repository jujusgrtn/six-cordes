// Théorie musicale : notes, intervalles, gammes, accords et manche de guitare.

export const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];
const NAMES = {
  latin: ['Do', 'Ré', 'Mi', 'Fa', 'Sol', 'La', 'Si'],
  anglo: ['C', 'D', 'E', 'F', 'G', 'A', 'B']
};
const ACCIDENTALS = { '-2': '♭♭', '-1': '♭', '0': '', '1': '♯', '2': '♯♯' };
const MAJOR_SEMI = [0, 2, 4, 5, 7, 9, 11];

let notation = 'latin';
export const setNotation = (n) => { notation = n === 'anglo' ? 'anglo' : 'latin'; };
export const getNotation = () => notation;

export const mod12 = (n) => ((n % 12) + 12) % 12;
export const note = (l, a = 0) => ({ l, a });
export const pcOf = (n) => mod12(LETTER_PC[n.l] + n.a);
export const noteName = (n) => NAMES[notation][n.l] + (ACCIDENTALS[n.a] ?? '');

const SHARP = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [3, 0], [3, 1], [4, 0], [4, 1], [5, 0], [5, 1], [6, 0]];
const FLAT = [[0, 0], [1, -1], [1, 0], [2, -1], [2, 0], [3, 0], [4, -1], [4, 0], [5, -1], [5, 0], [6, -1], [6, 0]];
export const sharpOf = (pc) => note(...SHARP[mod12(pc)]);
export const flatOf = (pc) => note(...FLAT[mod12(pc)]);

/** Nom d'une classe de hauteur (0-11). both=true : « Fa♯/Sol♭ ». */
export function pcName(pc, both = false) {
  const s = sharpOf(pc);
  if (s.a === 0) return noteName(s);
  return both ? `${noteName(s)}/${noteName(flatOf(pc))}` : noteName(s);
}

/** Toniques proposées, avec l'orthographe la plus courante. */
export const ROOTS = [[0, 0], [0, 1], [1, 0], [2, -1], [2, 0], [3, 0], [3, 1], [4, 0], [5, -1], [5, 0], [6, -1], [6, 0]]
  .map(([l, a]) => note(l, a));
export const rootByPc = (pc) => ROOTS.find((r) => pcOf(r) === mod12(pc));

/** « b3 » → { deg: 3, semi: 3, str: 'b3' } */
export function parseInterval(str) {
  const m = /^(b{1,2}|#{1,2})?(\d+)$/.exec(str);
  if (!m) throw new Error(`Intervalle invalide : ${str}`);
  const acc = !m[1] ? 0 : m[1][0] === 'b' ? -m[1].length : m[1].length;
  const deg = Number(m[2]);
  const semi = MAJOR_SEMI[(deg - 1) % 7] + 12 * Math.floor((deg - 1) / 7) + acc;
  return { deg, semi, str };
}

/** Orthographie la note située à l'intervalle iv de root (lettres consécutives). */
export function spell(root, iv) {
  const l = (root.l + iv.deg - 1) % 7;
  const target = mod12(pcOf(root) + iv.semi);
  const a = mod12(target - LETTER_PC[l] + 6) - 6;
  return note(l, a);
}

export const ivLabel = (s) => s.replace(/b/g, '♭').replace(/#/g, '♯');

export const IV_NAMES = {
  1: 'fondamentale', b2: 'seconde mineure', 2: 'seconde majeure', b3: 'tierce mineure',
  3: 'tierce majeure', 4: 'quarte juste', '#4': 'quarte augmentée', b5: 'quinte diminuée',
  5: 'quinte juste', '#5': 'quinte augmentée', b6: 'sixte mineure', 6: 'sixte majeure',
  bb7: 'septième diminuée', b7: 'septième mineure', 7: 'septième majeure', 8: 'octave', 9: 'neuvième'
};

const withParsed = (list) => list.map((x) => ({ ...x, parsed: x.ivs.split(' ').map(parseInterval) }));

export const SCALES = withParsed([
  { id: 'major', name: 'majeure', ivs: '1 2 3 4 5 6 7', desc: 'La gamme de référence, au caractère lumineux et stable. Toute l’harmonie tonale en découle.' },
  { id: 'minor', name: 'mineure naturelle', ivs: '1 2 b3 4 5 b6 b7', desc: 'Couleur plus sombre. Elle partage ses notes avec la gamme majeure située une tierce mineure au-dessus.' },
  { id: 'harmonic', name: 'mineure harmonique', ivs: '1 2 b3 4 5 b6 7', desc: 'Mineure avec une septième majeure : l’écart entre 6e et 7e lui donne une couleur orientale.' },
  { id: 'melodic', name: 'mineure mélodique', ivs: '1 2 b3 4 5 6 7', desc: 'Mineure avec 6e et 7e majeures, très utilisée en jazz.' },
  { id: 'pentaMaj', name: 'pentatonique majeure', ivs: '1 2 3 5 6', desc: 'Cinq notes sans demi-ton : facile à faire sonner en pop, country ou rock.' },
  { id: 'pentaMin', name: 'pentatonique mineure', ivs: '1 b3 4 5 b7', desc: 'La gamme d’improvisation la plus jouée en rock et en blues.' },
  { id: 'blues', name: 'blues', ivs: '1 b3 4 b5 5 b7', desc: 'Pentatonique mineure enrichie de la quinte diminuée, la « blue note ».' },
  { id: 'dorian', name: 'mode dorien', ivs: '1 2 b3 4 5 6 b7', desc: 'Mineur avec sixte majeure : sonorité funk et jazz modal.' },
  { id: 'phrygian', name: 'mode phrygien', ivs: '1 b2 b3 4 5 b6 b7', desc: 'Mineur avec seconde mineure : couleur espagnole, flamenco, metal.' },
  { id: 'lydian', name: 'mode lydien', ivs: '1 2 3 #4 5 6 7', desc: 'Majeur avec quarte augmentée : sonorité aérienne, fréquente dans les musiques de film.' },
  { id: 'mixolydian', name: 'mode mixolydien', ivs: '1 2 3 4 5 6 b7', desc: 'Majeur avec septième mineure : idéal sur les accords de septième en rock et blues.' },
  { id: 'locrian', name: 'mode locrien', ivs: '1 b2 b3 4 b5 b6 b7', desc: 'Le mode le plus instable, associé à l’accord demi-diminué.' }
]);

export const CHORDS = withParsed([
  { id: 'maj', sym: '', name: 'majeur', ivs: '1 3 5' },
  { id: 'min', sym: 'm', name: 'mineur', ivs: '1 b3 5' },
  { id: '7', sym: '7', name: 'septième', ivs: '1 3 5 b7' },
  { id: 'maj7', sym: 'maj7', name: 'septième majeure', ivs: '1 3 5 7' },
  { id: 'm7', sym: 'm7', name: 'mineur septième', ivs: '1 b3 5 b7' },
  { id: 'm7b5', sym: 'm7b5', name: 'demi-diminué', ivs: '1 b3 b5 b7' },
  { id: 'dim', sym: 'dim', name: 'diminué', ivs: '1 b3 b5' },
  { id: 'dim7', sym: 'dim7', name: 'septième diminuée', ivs: '1 b3 b5 bb7' },
  { id: 'aug', sym: 'aug', name: 'augmenté', ivs: '1 3 #5' },
  { id: 'sus2', sym: 'sus2', name: 'suspendu 2', ivs: '1 2 5' },
  { id: 'sus4', sym: 'sus4', name: 'suspendu 4', ivs: '1 4 5' },
  { id: '7sus4', sym: '7sus4', name: 'septième sus4', ivs: '1 4 5 b7' },
  { id: '6', sym: '6', name: 'sixte', ivs: '1 3 5 6' },
  { id: 'm6', sym: 'm6', name: 'mineur sixte', ivs: '1 b3 5 6' },
  { id: 'add9', sym: 'add9', name: 'add9', ivs: '1 3 5 9' },
  { id: '9', sym: '9', name: 'neuvième', ivs: '1 3 5 b7 9' },
  { id: '5', sym: '5', name: 'power chord', ivs: '1 5' }
]);

export function chordName(root, ch) {
  const r = noteName(root);
  const sym = ivLabel(ch.sym);
  if (!sym) return r;
  if (notation === 'anglo' || /^\d/.test(sym)) return r + sym;
  return `${r} ${sym}`;
}

/** Notes orthographiées d'une gamme ou d'un accord : [{ note, iv, pc }] */
export function spelledTones(root, item) {
  return item.parsed.map((iv) => {
    const n = spell(root, iv);
    return { note: n, iv, pc: pcOf(n) };
  });
}

// ---------- Manche (accordage standard) ----------
export const TUNING = [40, 45, 50, 55, 59, 64]; // MIDI : Mi2 La2 Ré3 Sol3 Si3 Mi4
export const OPEN_NOTES = [note(2), note(5), note(1), note(4), note(6), note(2)];
export const midiAt = (s, f) => TUNING[s] + f;
export const pcAt = (s, f) => mod12(midiAt(s, f));
export const stringNumber = (s) => 6 - s;
export function stringName(s) {
  const n = noteName(OPEN_NOTES[s]);
  if (s === 0) return `${n} grave`;
  if (s === 5) return `${n} aigu`;
  return n;
}
export const openLabel = (s) => noteName(OPEN_NOTES[s]);

// ---------- Identification d'accord ----------
/** positions : [{ s, f }] (une par corde). Renvoie les noms candidats, du plus probable au moins probable. */
export function identifyChord(positions) {
  const sorted = [...positions].sort((a, b) => midiAt(a.s, a.f) - midiAt(b.s, b.f));
  const pcs = [...new Set(sorted.map((p) => pcAt(p.s, p.f)))];
  if (pcs.length < 2) return [];
  const bass = pcAt(sorted[0].s, sorted[0].f);
  const out = [];
  for (const rootPc of pcs) {
    for (const ch of CHORDS) {
      const chordPcs = ch.parsed.map((iv) => mod12(rootPc + iv.semi));
      const set = new Set(chordPcs);
      if (!pcs.every((p) => set.has(p))) continue;
      const missing = chordPcs.filter((p) => !pcs.includes(p));
      let score;
      if (missing.length === 0) score = 100;
      else if (missing.length === 1 && missing[0] === mod12(rootPc + 7) && ch.parsed.length >= 4) score = 70;
      else continue;
      score -= ch.parsed.length;
      if (rootPc === bass) score += 15;
      const root = rootByPc(rootPc);
      let bassNote = null;
      if (rootPc !== bass) {
        const iv = ch.parsed.find((x) => mod12(rootPc + x.semi) === bass);
        bassNote = iv ? spell(root, iv) : sharpOf(bass);
      }
      out.push({ root, chord: ch, bassNote, score });
    }
  }
  out.sort((a, b) => b.score - a.score);
  return out.slice(0, 5);
}

export function identifiedName(r) {
  return chordName(r.root, r.chord) + (r.bassNote ? `/${noteName(r.bassNote)}` : '');
}

// ---------- Recherche de doigtés ----------
function fingersNeeded(frets) {
  const fretted = frets.map((f, s) => ({ f, s })).filter((x) => x.f > 0);
  if (!fretted.length) return 0;
  const minF = Math.min(...fretted.map((x) => x.f));
  const atMin = fretted.filter((x) => x.f === minF);
  const lowestBarreString = Math.min(...atMin.map((x) => x.s));
  const openAbove = frets.some((f, s) => f === 0 && s > lowestBarreString);
  if (atMin.length >= 2 && !openAbove) return 1 + fretted.filter((x) => x.f > minF).length;
  return fretted.length;
}

/** Cherche des doigtés jouables (fondamentale à la basse, cordes jouées contiguës, 4 doigts max). */
export function findVoicings(rootPc, ch, { maxFret = 12, limit = 6 } = {}) {
  const chordPcs = ch.parsed.map((iv) => mod12(rootPc + iv.semi));
  const fifthPc = mod12(rootPc + 7);
  const required = chordPcs.filter((pc) => !(ch.parsed.length >= 4 && pc === fifthPc && ch.parsed.some((iv) => iv.str === '5')));
  const minStrings = ch.parsed.length <= 2 ? 2 : 4;
  const found = new Map();

  for (let w = 1; w <= maxFret - 3; w++) {
    const options = [];
    for (let s = 0; s < 6; s++) {
      const opts = [-1];
      if (chordPcs.includes(pcAt(s, 0))) opts.push(0);
      for (let f = w; f <= w + 3; f++) if (chordPcs.includes(pcAt(s, f))) opts.push(f);
      options.push(opts);
    }
    const frets = [];
    const walk = (s) => {
      if (s === 6) { evaluate([...frets]); return; }
      for (const f of options[s]) { frets[s] = f; walk(s + 1); }
    };
    walk(0);
  }

  function evaluate(frets) {
    const sounding = frets.map((f, s) => ({ f, s })).filter((x) => x.f >= 0);
    if (sounding.length < minStrings) return;
    const first = sounding[0].s;
    const last = sounding[sounding.length - 1].s;
    if (last - first + 1 !== sounding.length) return; // cordes jouées contiguës
    if (pcAt(first, frets[first]) !== rootPc) return; // fondamentale à la basse
    const present = new Set(sounding.map((x) => pcAt(x.s, x.f)));
    if (!required.every((pc) => present.has(pc))) return;
    const fretted = sounding.filter((x) => x.f > 0).map((x) => x.f);
    if (fretted.length && Math.max(...fretted) - Math.min(...fretted) > 3) return;
    const hasOpen = sounding.some((x) => x.f === 0);
    if (hasOpen && fretted.length && Math.max(...fretted) > 3) return; // cordes à vide : seulement près du sillet
    const fingers = fingersNeeded(frets);
    if (fingers > 4) return;
    const key = frets.join(',');
    if (found.has(key)) return;
    const opens = sounding.filter((x) => x.f === 0).length;
    const minF = fretted.length ? Math.min(...fretted) : 0;
    const score = sounding.length * 3 + opens - fingers - minF * 0.15;
    found.set(key, { frets, score, minF, fingers });
  }

  const sorted = [...found.values()].sort((a, b) => b.score - a.score);
  const picked = [];
  for (const v of sorted) {
    const similar = picked.some((p) => Math.abs(p.minF - v.minF) <= 2 && p.frets.filter((f, i) => f === v.frets[i]).length >= 4);
    if (!similar) picked.push(v);
    if (picked.length >= limit) break;
  }
  return picked.sort((a, b) => a.minF - b.minF || b.score - a.score);
}

export const fretsText = (frets) => frets.map((f) => (f < 0 ? '×' : String(f))).join(' ');

// ---------- Oreille : intervalles ----------
export const EAR_INTERVALS = {
  1: 'Seconde mineure', 2: 'Seconde majeure', 3: 'Tierce mineure', 4: 'Tierce majeure',
  5: 'Quarte juste', 6: 'Triton', 7: 'Quinte juste', 8: 'Sixte mineure',
  9: 'Sixte majeure', 10: 'Septième mineure', 11: 'Septième majeure', 12: 'Octave'
};

// ---------- Suites d'accords ----------
export const PROGRESSIONS = [
  { id: 'pop', name: 'Pop : I – V – vi – IV', steps: [['1', 'maj'], ['5', 'maj'], ['6', 'min'], ['4', 'maj']] },
  { id: 'fifties', name: 'Années 50 : I – vi – IV – V', steps: [['1', 'maj'], ['6', 'min'], ['4', 'maj'], ['5', 'maj']] },
  { id: 'jazz', name: 'Jazz : ii – V – I', steps: [['2', 'm7'], ['5', '7'], ['1', 'maj7'], ['1', 'maj7']] },
  { id: 'blues', name: 'Blues 12 mesures', steps: [['1', '7'], ['1', '7'], ['1', '7'], ['1', '7'], ['4', '7'], ['4', '7'], ['1', '7'], ['1', '7'], ['5', '7'], ['4', '7'], ['1', '7'], ['5', '7']] },
  { id: 'canon', name: 'Canon de Pachelbel', steps: [['1', 'maj'], ['5', 'maj'], ['6', 'min'], ['3', 'min'], ['4', 'maj'], ['1', 'maj'], ['4', 'maj'], ['5', 'maj']] },
  { id: 'rock', name: 'Rock : I – ♭VII – IV – I', steps: [['1', 'maj'], ['b7', 'maj'], ['4', 'maj'], ['1', 'maj']] },
  { id: 'minorpop', name: 'Mineur : i – ♭VI – ♭III – ♭VII', steps: [['1', 'min'], ['b6', 'maj'], ['b3', 'maj'], ['b7', 'maj']] },
  { id: 'andalouse', name: 'Cadence andalouse : i – ♭VII – ♭VI – V', steps: [['1', 'min'], ['b7', 'maj'], ['b6', 'maj'], ['5', 'maj']] }
];

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const MINOR_QUALITIES = ['min', 'm7', 'm7b5', 'dim', 'm6', 'dim7'];

export function romanOf(deg, chId) {
  const iv = parseInterval(deg);
  const acc = deg.startsWith('b') ? '♭' : deg.startsWith('#') ? '♯' : '';
  let r = ROMAN[(iv.deg - 1) % 7];
  if (MINOR_QUALITIES.includes(chId)) r = r.toLowerCase();
  const suffix = { '7': '7', maj7: 'maj7', m7: '7', m7b5: 'ø7', dim: '°' }[chId] || '';
  return acc + r + suffix;
}

/** Accords d'une suite dans une tonalité : [{ root, chord, roman, name }] */
export function progressionChords(key, prog) {
  return prog.steps.map(([deg, chId]) => {
    const chord = CHORDS.find((c) => c.id === chId);
    const root = spell(key, parseInterval(deg));
    return { root, chord, roman: romanOf(deg, chId), name: chordName(root, chord) };
  });
}

// ---------- Positions de gammes (système CAGED) ----------
// Décalage de la case de départ de chaque forme par rapport à la tonique sur la corde de Mi grave.
const CAGED = {
  major: [['C', -8], ['A', -6], ['G', -3], ['E', -1], ['D', 2]],
  minor: [['E', 0], ['D', 2], ['C', 4], ['A', 7], ['G', -3]]
};
const SHAPE_LETTER = { C: 0, D: 1, E: 2, G: 4, A: 5 };

export const shapeName = (letter) => noteName(note(letter));

/** 5 positions de la gamme, chacune sur une fenêtre de 4 cases (+1 en extension), triées par case. */
export function scalePositions(rootPc, scale) {
  const family = scale.parsed.some((iv) => iv.str === '3') ? 'major' : 'minor';
  const R = mod12(rootPc - 4);
  const pcs = new Set(scale.parsed.map((iv) => mod12(rootPc + iv.semi)));
  return CAGED[family].map(([shape, off]) => {
    const a = mod12(R + off);
    const cells = [];
    const seen = new Map();
    for (let s = 0; s < 6; s++) {
      for (let f = a; f <= a + 4; f++) {
        if (!pcs.has(pcAt(s, f))) continue;
        const m = midiAt(s, f);
        const core = f <= a + 3;
        if (seen.has(m)) {
          const i = seen.get(m);
          if (!cells[i].core && core) cells[i] = { s, f, core };
          continue;
        }
        seen.set(m, cells.length);
        cells.push({ s, f, core });
      }
    }
    const frets = cells.map((c) => c.f);
    return { letter: SHAPE_LETTER[shape], a, from: Math.min(...frets), to: Math.max(...frets), cells };
  }).sort((x, y) => x.a - y.a);
}
