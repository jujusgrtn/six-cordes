// Six Cordes — application d'apprentissage du manche de guitare.
import * as T from './theory.js';
import { mountFretboard, updateFretboard, chordDiagramSVG } from './fretboard.js';
import * as audio from './audio.js';
import * as store from './store.js';
import { buildUnits, buildEarUnits, lessonStatus, flatLessons, findLesson, createSession, refreshOptions, questionFrom } from './lessons.js';

const main = document.getElementById('app');
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;

const ICON = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/></svg>',
  lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a5 5 0 0 0-5 5v3H5v12h14V10h-2V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 0 1 6 0v3z"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z"/></svg>',
  sound: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4z"/></svg>',
  stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6h12v12H6z"/></svg>',
  soundOn: '<svg class="snd-on" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>',
  soundOff: '<svg class="snd-off" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9zm13.6-.4L15.2 10l2 2-2 2 1.4 1.4 2-2 2 2 1.4-1.4-2-2 2-2-1.4-1.4-2 2z"/></svg>'
};
const PATH_OFFSETS = ['0rem', '2.5rem', '3.5rem', '2.5rem', '0rem', '-2.5rem', '-3.5rem', '-2.5rem'];
const PRAISE = ['Bravo !', 'Excellent !', 'Parfait !', 'Bien joué !', 'Super !', 'Exactement !'];
const stars = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

let cleanup = null;
let soundHook = null; // réaction de la vue affichée quand le son est coupé ou rétabli
let practiceConfig = { strings: [0, 1, 2, 3, 4, 5], frets: [0, 12], types: ['name', 'find'], choices: 4, count: 10 };

// ---------- Utilitaires ----------
function applySettings() {
  const s = store.getState().settings;
  T.setNotation(s.notation);
  audio.setSound(s.sound);
}

// ---------- Son : une seule source de vérité (settings.sound) ----------
const soundOn = () => store.getState().settings.sound;

function soundButton() {
  const on = soundOn();
  return `<button type="button" class="icon-btn sound-toggle" aria-pressed="${!on}" aria-label="${on ? 'Couper le son' : 'Activer le son'}">${ICON.soundOn}${ICON.soundOff}</button>`;
}

function syncSoundControls() {
  const on = soundOn();
  $$('.sound-toggle').forEach((b) => {
    b.setAttribute('aria-pressed', String(!on));
    b.setAttribute('aria-label', on ? 'Couper le son' : 'Activer le son');
  });
  const sw = $('#settings input[name="sound"]');
  if (sw) sw.checked = on;
}

function setSoundEnabled(on) {
  store.setSetting('sound', on);
  applySettings();
  if (!on) audio.stopProgression();
  syncSoundControls();
  soundHook?.(on);
}

function toggleSound() {
  setSoundEnabled(!soundOn());
}

function updateStats() {
  $('#stat-streak').textContent = store.currentStreak();
  $('#stat-xp').textContent = store.getState().xp;
}

function confirmDialog(title, text, okLabel = 'Confirmer') {
  const dlg = $('#dlg');
  $('#dlg-title').textContent = title;
  $('#dlg-text').textContent = text;
  $('#dlg-ok').textContent = okLabel;
  dlg.returnValue = '';
  return new Promise((resolve) => {
    dlg.addEventListener('close', () => resolve(dlg.returnValue === 'ok'), { once: true });
    dlg.showModal();
  });
}

const rootOptions = (selected) => T.ROOTS.map((r, i) => `<option value="${i}"${i === selected ? ' selected' : ''}>${esc(T.noteName(r))}</option>`).join('');

function noteChips(tones, rootPc) {
  return `<ul class="chips">${tones.map((t) => `<li class="chip${t.pc === rootPc ? ' is-root' : ''}"><strong>${esc(T.noteName(t.note))}</strong><span>${esc(T.ivLabel(t.iv.str))}</span></li>`).join('')}</ul>`;
}

// ---------- Parcours (unités et leçons) ----------
/** skip : { label, test(u) } — affiche le bouton de test de passage sur les unités concernées. */
function renderUnits(units, status, skip = null) {
  return units.map((u, ui) => `
    <section class="unit unit-${u.color}" aria-labelledby="unit-${u.id}">
      <header class="unit-head">
        <p class="kicker">Unité ${ui + 1}</p>
        <h2 id="unit-${u.id}">${esc(u.title)}</h2>
        <p>${esc(u.desc)}</p>
        ${skip?.test(u) ? `<a class="btn unit-skip" href="#/test/${u.id}">${esc(skip.label)}<span class="sr-only"> : ${esc(u.title)}</span></a>` : ''}
      </header>
      <ol class="path">
        ${u.lessons.map((l, li) => {
          const s = status.get(l.id);
          const icon = s.status === 'done' ? ICON.check : s.status === 'locked' ? ICON.lock : ICON.play;
          const sr = s.status === 'done' ? (s.skipped ? ' — passée par test' : ` — terminée, ${s.stars} sur 3 étoiles`) : s.status === 'locked' ? ' — verrouillée' : ' — à faire';
          const inner = `<span class="node-icon">${icon}</span><span class="sr-only">${esc(l.title + sr)}</span>`;
          const node = s.status === 'locked'
            ? `<span class="node-btn">${inner}</span>`
            : `<a class="node-btn" href="#/lecon/${l.id}">${inner}</a>`;
          const showStars = s.status === 'done' && !s.skipped;
          return `<li class="node is-${s.status}${s.skipped ? ' is-skipped' : ''}" style="--x: ${PATH_OFFSETS[li % PATH_OFFSETS.length]}">${node}<span class="node-title" aria-hidden="true">${esc(l.title)}</span>${showStars ? `<span class="node-stars" aria-hidden="true">${stars(s.stars)}</span>` : ''}</li>`;
        }).join('')}
      </ol>
    </section>`).join('');
}

/** Statuts de l'oreille : chaque unité se débloque indépendamment. */
const earStatus = (units) => new Map(units.flatMap((u) => lessonStatus([u])).map((x) => [x.id, x]));

// ---------- Vue : parcours ----------
function viewLearn() {
  document.title = 'Apprendre — Six Cordes';
  const units = buildUnits();
  const status = new Map(lessonStatus(units).map((x) => [x.id, x]));
  const { goal } = store.getState().settings;
  const tx = store.todayXp();
  const pct = Math.min(100, Math.round((tx / goal) * 100));

  const unitsHtml = renderUnits(units, status, { label: 'Passer à cette unité', test: (u) => status.get(u.lessons[0].id).status === 'locked' });
  const st = store.getState();
  const fresh = !st.settings.onboarded && st.xp === 0 && !Object.values(st.lessons).some((l) => l.done);

  const strChecks = [0, 1, 2, 3, 4, 5].map((s) => `<label class="check"><input type="checkbox" name="s" value="${s}"${practiceConfig.strings.includes(s) ? ' checked' : ''}><span>${esc(T.stringName(s))} <small>(${T.stringNumber(s)})</small></span></label>`).join('');
  const fr = practiceConfig.frets.join('-');
  const ty = practiceConfig.types.join(',');
  const sel = (v, cur) => (v === cur ? ' selected' : '');

  main.innerHTML = `<div class="view learn">
    <h1 class="sr-only">Apprendre le manche</h1>
    ${fresh ? `<section class="card onboard" id="onboard" aria-labelledby="onboard-title">
      <h2 id="onboard-title">Tu joues déjà de la guitare ?</h2>
      <p>Fais le test de niveau pour sauter les unités que tu maîtrises, ou commence depuis le début.</p>
      <div class="btn-row"><button class="btn ghost" type="button" id="beginner">Je débute</button><a class="btn primary" href="#/test/niveau">Test de niveau</a></div>
    </section>` : ''}
    <section class="card daily" aria-labelledby="daily-title">
      <div class="daily-text"><h2 id="daily-title">Objectif du jour</h2><p><strong>${tx}</strong> / ${goal} XP</p></div>
      <div class="bar" role="progressbar" aria-label="Objectif du jour" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span style="width: ${pct}%"></span></div>
    </section>
    ${unitsHtml}
    <section class="card practice" aria-labelledby="practice-title">
      <h2 id="practice-title">Entraînement libre</h2>
      <p>Compose ta propre série de 10 questions, sur les cordes et les cases de ton choix.</p>
      <form id="practice-form" novalidate>
        <fieldset class="checks"><legend>Cordes</legend>${strChecks}</fieldset>
        <div class="row">
          <label class="field"><span>Cases</span><select name="frets">
            <option value="0-5"${sel('0-5', fr)}>0 à 5</option><option value="0-7"${sel('0-7', fr)}>0 à 7</option>
            <option value="5-12"${sel('5-12', fr)}>5 à 12</option><option value="0-12"${sel('0-12', fr)}>0 à 12</option></select></label>
          <label class="field"><span>Questions</span><select name="types">
            <option value="name,find"${sel('name,find', ty)}>Mélange</option><option value="name"${sel('name', ty)}>Nommer la note</option>
            <option value="find"${sel('find', ty)}>Trouver la case</option></select></label>
          <label class="field"><span>Réponses</span><select name="choices">
            <option value="4"${practiceConfig.choices === 4 ? ' selected' : ''}>4 choix</option><option value="12"${practiceConfig.choices === 12 ? ' selected' : ''}>12 notes</option></select></label>
        </div>
        <p class="form-error" id="practice-error" role="alert" hidden>Choisis au moins une corde.</p>
        <button class="btn primary" type="submit">Commencer</button>
      </form>
    </section>
  </div>`;

  $('#practice-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const strings = fd.getAll('s').map(Number);
    if (!strings.length) { $('#practice-error').hidden = false; return; }
    practiceConfig = {
      strings,
      frets: String(fd.get('frets')).split('-').map(Number),
      types: String(fd.get('types')).split(','),
      choices: Number(fd.get('choices')),
      count: 10
    };
    location.hash = '#/entrainement';
  });

  $('#beginner')?.addEventListener('click', () => {
    store.setSetting('onboarded', true);
    $('#onboard').remove();
    main.focus({ preventScroll: true });
  });

  if (!fresh) $('.node.is-current')?.scrollIntoView({ block: 'center' });
}

// ---------- Vue : oreille ----------
function viewEar() {
  document.title = 'Oreille — Six Cordes';
  const units = buildEarUnits();
  const status = earStatus(units);
  main.innerHTML = `<div class="view learn">
    <header class="view-head"><h1>Oreille</h1><p>Entraîne-toi à reconnaître les notes, les intervalles et les accords à l’écoute. Chaque série se débloque indépendamment.</p></header>
    <div class="card notice" id="sound-notice"${soundOn() ? ' hidden' : ''}><p><strong>Le son est désactivé.</strong> Ces exercices se font à l’écoute.</p><button class="btn secondary" type="button" id="enable-sound">${ICON.sound}<span>Activer le son</span></button></div>
    ${renderUnits(units, status, { label: 'Passer cette unité', test: (u) => u.lessons.some((l) => status.get(l.id).status === 'locked') })}
  </div>`;
  $('#enable-sound').addEventListener('click', () => { setSoundEnabled(true); main.focus({ preventScroll: true }); });
  soundHook = (on) => { $('#sound-notice').hidden = on; };
}

function playEar(q) {
  if (q.mode === 'ref') { audio.play(q.notes[0]); audio.play(q.notes[1], 0.9); }
  else if (q.mode === 'mel') { audio.play(q.notes[0]); audio.play(q.notes[1], 0.75); }
  else if (q.mode === 'harm') { audio.play(q.notes[0], 0, 0.45); audio.play(q.notes[1], 0, 0.45); }
  else if (q.mode === 'seq') audio.sequence(q.notes, 0.55);
  else {
    const ch = T.CHORDS.find((c) => c.id === q.answer);
    const semis = ch.parsed.map((iv) => iv.semi);
    for (let k = 0; k < (q.inv || 0); k++) semis.push(semis.shift() + 12); // renversement : la basse monte d'une octave
    audio.strum(semis.map((x) => q.root + x), 0.045);
  }
}

const melodyLabel = (v) => v.split('-').map((pc) => T.pcName(Number(pc))).join(' – ');

function optionLabel(q, v) {
  if (q.type === 'ear-int') return T.EAR_INTERVALS[v];
  if (q.type === 'ear-mel') return melodyLabel(v);
  if (q.type === 'ear-chord') {
    const ch = T.CHORDS.find((c) => c.id === v);
    return ch.sym ? `${ch.name} (${T.ivLabel(ch.sym)})` : ch.name;
  }
  return T.pcName(v, true);
}

function earAnswerDetail(q) {
  if (q.type === 'ear-note') return `${T.pcName(q.answer, true)} (après ${T.pcName(q.notes[0])})`;
  if (q.type === 'ear-mel') return melodyLabel(q.answer);
  if (q.type === 'ear-int') {
    const ivs = { 1: 'b2', 2: '2', 3: 'b3', 4: '3', 5: '4', 6: 'b5', 7: '5', 8: 'b6', 9: '6', 10: 'b7', 11: '7', 12: '8' };
    const low = T.rootByPc(Math.min(...q.notes));
    const high = T.spell(low, T.parseInterval(ivs[q.answer]));
    return q.descending
      ? `${T.EAR_INTERVALS[q.answer]} ${q.answer === 6 ? 'descendant' : 'descendante'} : ${T.noteName(high)} → ${T.noteName(low)}`
      : `${T.EAR_INTERVALS[q.answer]} : ${T.noteName(low)} → ${T.noteName(high)}`;
  }
  const ch = T.CHORDS.find((c) => c.id === q.answer);
  const root = T.rootByPc(q.root);
  if (q.inv) {
    const bass = T.spell(root, ch.parsed[q.inv]);
    return `${T.chordName(root, ch)}/${T.noteName(bass)} — accord ${ch.name}, basse ${T.noteName(bass)}`;
  }
  return `${T.chordName(root, ch)} — accord ${ch.name}`;
}

/** « la quinte juste », « l’octave » */
const withArticle = (name) => (/^[aeiouéo]/i.test(name) ? `l’${name}` : `la ${name}`);
const where = (f) => (f === 0 ? 'à vide' : `case ${f}`);
const posText = (p) => `corde de ${T.stringName(p.s)}, ${where(p.f)}`;
const cellKey = (p) => `${p.s}-${p.f}`;
const BOARD_PICK = ['find', 'find-all', 'octave', 'interval'];

const TEST_TOTAL = 12;
const TEST_LIVES = 3;
const PLACEMENT_LIVES = 2;
const PLACEMENT_RUN = 4;
const PLACEMENT_START = 'c1';

// ---------- Vue : leçon ----------
// cfg.mode : 'lesson' (par défaut), 'test' (test de passage) ou 'placement' (test de niveau).
function viewLesson(cfg, lessonId) {
  if (cleanup) { cleanup(); cleanup = null; }
  document.title = `${cfg.title || 'Entraînement'} — Six Cordes`;
  const mode = cfg.mode || 'lesson';
  const session = mode === 'lesson'
    ? createSession(cfg)
    : { queue: mode === 'test' ? Array.from({ length: TEST_TOTAL }, (_, i) => questionFrom(cfg.pool, i)) : [], total: TEST_TOTAL, done: 0, wrong: new Set(), timeouts: 0, startedAt: Date.now() };
  session.answered = 0;
  session.right = 0;
  const maxLives = mode === 'test' ? TEST_LIVES : mode === 'placement' ? PLACEMENT_LIVES : 0;
  let lives = maxLives;
  const pl = mode === 'placement' ? { units: buildUnits(), run: 0, passed: -1, over: false, n: 0 } : null;
  if (pl) { pl.start = pl.units.findIndex((u) => u.id === PLACEMENT_START); pl.level = pl.start; }
  let q = null;
  let selected = null;
  let phase = 'answer';
  let timerId = null;
  let levelNote = '';

  main.innerHTML = `<div class="view lesson">
    <div class="lesson-top">
      <button class="icon-btn" type="button" id="quit" aria-label="${mode === 'lesson' ? 'Quitter la leçon' : 'Quitter le test'}">${ICON.close}</button>
      <div class="bar lesson-bar" id="lesson-bar" role="progressbar" aria-label="${mode === 'lesson' ? 'Progression de la leçon' : 'Progression du test'}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span style="width: 0%"></span></div>
      ${maxLives ? '<p class="lives" id="lives" role="status" aria-live="polite"></p>' : ''}
      ${soundButton()}
    </div>
    <div class="lesson-body">
      ${pl ? '<p class="level-tag" id="q-level"></p>' : ''}
      <div class="timer" id="q-timer" aria-live="off" hidden><div class="timer-track"><span></span></div><span class="timer-num"></span></div>
      <p class="sr-only" id="timer-alert" aria-live="assertive"></p>
      <p class="kicker" id="q-kicker"></p>
      <h1 class="prompt" id="q-prompt">Chargement…</h1>
      <div class="fb-wrap" id="q-fb"></div>
      <div class="ear-stage" id="q-ear" hidden></div>
      <div class="choices" id="q-choices" role="group" aria-label="Réponses possibles"></div>
    </div>
    <div class="lesson-foot" id="foot">
      <div class="foot-inner">
        <div class="feedback" id="feedback" role="status" aria-live="polite"></div>
        <button class="btn primary big" type="button" id="check" disabled>Vérifier</button>
      </div>
    </div>
  </div>`;

  const fbEl = $('#q-fb');
  const earEl = $('#q-ear');
  const choicesEl = $('#q-choices');
  const checkBtn = $('#check');
  const foot = $('#foot');
  const feedback = $('#feedback');
  const timerEl = $('#q-timer');

  // Options d'affichage du manche pour la question en cours
  function board(extra) {
    const c = q.cfg;
    const frets = c.frets || [0, 0];
    const openOnly = frets[0] === 0 && frets[1] === 0;
    return { from: frets[0], to: openOnly ? 3 : frets[1], hideFretNumbers: c.hideFretNumbers, hideStringLabels: c.hideStringLabels, ...extra };
  }

  function renderLives() {
    const el = $('#lives');
    if (!el) return;
    const hearts = '<span class="heart">♥</span>'.repeat(lives) + '<span class="heart is-lost">♥</span>'.repeat(maxLives - lives);
    el.innerHTML = `<span aria-hidden="true">${hearts}</span><span class="sr-only">${plural(lives, 'vie')} ${lives > 1 ? 'restantes' : 'restante'}</span>`;
  }

  function setProgress() {
    const ratio = pl
      ? (pl.level - pl.start + (pl.over ? 0 : pl.run / PLACEMENT_RUN)) / (pl.units.length - pl.start)
      : session.done / session.total;
    const pct = Math.min(100, Math.round(ratio * 100));
    const bar = $('#lesson-bar');
    bar.setAttribute('aria-valuenow', String(pct));
    bar.firstElementChild.style.width = `${pct}%`;
  }

  // ----- Compte à rebours (option timer) -----
  function stopTimer() {
    if (timerId) clearInterval(timerId);
    timerId = null;
  }
  function startTimer(secs) {
    stopTimer();
    const end = performance.now() + secs * 1000;
    const track = $('.timer-track span', timerEl);
    const num = $('.timer-num', timerEl);
    let warned = false;
    $('#timer-alert').textContent = '';
    timerEl.hidden = false;
    timerEl.classList.remove('is-low');
    const tick = () => {
      const left = Math.max(0, end - performance.now());
      num.textContent = `${Math.ceil(left / 1000)} s`;
      track.style.width = `${(left / (secs * 1000)) * 100}%`;
      if (!warned && left <= 3000) {
        warned = true;
        timerEl.classList.add('is-low');
        $('#timer-alert').textContent = 'Plus que 3 secondes';
      }
      if (left <= 0) {
        stopTimer();
        if (phase === 'answer') verify(true);
      }
    };
    tick();
    timerId = setInterval(tick, 100);
  }

  function renderChoices() {
    const many = q.options.length > 9;
    const wide = (q.type.startsWith('ear-') && q.type !== 'ear-note');
    choicesEl.className = `choices${many ? ' is-12' : ''}${wide ? ' is-wide' : ''}`;
    choicesEl.innerHTML = q.options.map((v, i) => `<button type="button" class="choice" data-v="${esc(v)}" aria-pressed="false">${many ? '' : `<kbd aria-hidden="true">${i + 1}</kbd>`}<span>${esc(optionLabel(q, v))}</span></button>`).join('');
    choicesEl.hidden = false;
  }

  function renderEarStage() {
    earEl.innerHTML = soundOn()
      ? `<button class="ear-play" type="button" id="ear-replay">${ICON.sound}<span>Réécouter</span></button><p class="hint">Raccourci clavier : R</p>`
      : `<p><strong>Le son est désactivé.</strong></p><button class="btn secondary" type="button" id="ear-enable">${ICON.sound}<span>Activer le son</span></button>`;
    $('#ear-replay')?.addEventListener('click', () => playEar(q));
    $('#ear-enable')?.addEventListener('click', () => { setSoundEnabled(true); $('#ear-replay')?.focus(); });
  }

  function hideBoardAndChoices() {
    choicesEl.hidden = true;
    choicesEl.innerHTML = '';
  }

  /** Manche interactif : une case (find, octave, interval) ou plusieurs (find-all). */
  function pickBoard(opts) {
    const multi = q.type === 'find-all';
    selected = multi ? new Set() : null;
    const markersFor = () => {
      const base = opts.fixed || [];
      if (multi) return [...base, ...[...selected].map((k) => { const [s, f] = k.split('-').map(Number); return { s, f, cls: 'selected' }; })];
      return selected ? [...base, { ...selected, cls: 'selected' }] : base;
    };
    mountFretboard(fbEl, board({
      markers: markersFor(),
      interactive: true,
      allowStrings: opts.strings,
      activeStrings: opts.strings,
      hitFrom: q.cfg.frets[0],
      hitTo: q.cfg.frets[1],
      label: opts.label,
      pressed: multi ? (s, f) => selected.has(`${s}-${f}`) : undefined,
      onSelect: (cell) => {
        if (phase !== 'answer') return;
        if (multi) {
          const k = cellKey(cell);
          if (selected.has(k)) selected.delete(k); else selected.add(k);
          checkBtn.disabled = selected.size === 0;
        } else {
          selected = cell;
          checkBtn.disabled = false;
        }
        updateFretboard(fbEl, { markers: markersFor() });
      }
    }));
  }

  function take() {
    if (mode === 'test' && lives <= 0) return null;
    if (!pl) return session.queue.shift() || null;
    if (pl.over) return null;
    const unit = pl.units[pl.level];
    $('#q-level').textContent = `Niveau testé : unité ${pl.level + 1} · ${unit.title}`;
    return questionFrom(unit.lessons, pl.n++);
  }

  /** Effets d'une réponse selon le mode : question reposée, vie perdue ou changement de niveau. */
  function record(ok) {
    session.answered += 1;
    if (ok) session.right += 1;
    levelNote = '';
    if (mode === 'lesson') {
      if (ok) session.done += 1;
      else { session.wrong.add(q.id); session.queue.push({ ...q, retry: true }); }
    } else if (mode === 'test') {
      session.done += 1;
      if (!ok) { lives -= 1; renderLives(); }
    } else if (ok) {
      pl.run += 1;
      if (pl.run >= PLACEMENT_RUN) {
        pl.passed = pl.level;
        pl.level += 1;
        pl.run = 0;
        if (pl.level >= pl.units.length) pl.over = true;
        else {
          levelNote = `Niveau réussi ! Suivant : ${pl.units[pl.level].title}`;
          if (lives < maxLives) { lives = maxLives; renderLives(); }
        }
      }
    } else {
      pl.run = 0;
      lives -= 1;
      renderLives();
      if (lives <= 0) pl.over = true;
    }
  }

  function next() {
    stopTimer();
    timerEl.hidden = true;
    q = take();
    selected = null;
    phase = 'answer';
    if (!q) { finish(); return; }
    if (q.retry) refreshOptions(q);
    const c = q.cfg;
    foot.dataset.state = '';
    feedback.innerHTML = '';
    checkBtn.textContent = 'Vérifier';
    checkBtn.disabled = true;
    const again = q.retry ? 'À revoir · ' : '';
    const isEar = q.type.startsWith('ear-');
    fbEl.hidden = isEar || q.type === 'degree';
    earEl.hidden = !isEar;
    const kicker = $('#q-kicker');
    const prompt = $('#q-prompt');

    if (isEar) {
      const ref = T.pcName(48);
      const texts = {
        'ear-note': [`Référence : ${ref}`, 'Quelle est la seconde note ?'],
        'ear-int': [q.mode === 'harm' ? 'Deux notes ensemble' : q.descending ? 'Deux notes successives, en descendant' : 'Deux notes successives', 'Quel est cet intervalle ?'],
        'ear-chord': [q.inv ? 'Écoute l’accord renversé' : 'Écoute l’accord', 'Quel type d’accord est-ce ?'],
        'ear-mel': ['Trois notes successives', 'Quelle mélodie as-tu entendue ?']
      }[q.type];
      kicker.textContent = again + texts[0];
      prompt.textContent = texts[1];
      renderEarStage();
      renderChoices();
      const current = q;
      if (soundOn()) setTimeout(() => { if (q === current && phase === 'answer') playEar(current); }, 250);
    } else if (q.type === 'name') {
      const parts = [];
      if (!c.hideStringLabels) parts.push(`Corde de ${T.stringName(q.cell.s)}`);
      if (!c.hideFretNumbers) parts.push(where(q.cell.f));
      kicker.textContent = again + (parts.join(' · ') || 'Sans repères');
      prompt.textContent = 'Quelle est cette note ?';
      mountFretboard(fbEl, board({ markers: [{ ...q.cell, label: '?', cls: 'target' }], activeStrings: [q.cell.s], label: `Note à identifier : corde ${T.stringName(q.cell.s)}, ${where(q.cell.f)}` }));
      renderChoices();
    } else if (q.type === 'degree') {
      kicker.textContent = `${again}Degrés`;
      prompt.innerHTML = `Quelle est ${esc(withArticle(T.IV_NAMES[q.iv.str]))} de <strong>${esc(T.noteName(q.root))}</strong> ?`;
      renderChoices();
    } else {
      hideBoardAndChoices();
      const target = esc(T.pcName(q.pc, true));
      if (q.type === 'find') {
        kicker.textContent = `${again}Trouve la case`;
        prompt.innerHTML = q.strings.length > 1
          ? `Quelle corde à vide donne <strong>${target}</strong> ?`
          : `Touche <strong>${target}</strong> sur la corde de ${esc(T.stringName(q.strings[0]))}`;
        pickBoard({ strings: q.strings, label: 'Manche : touche la bonne case' });
      } else if (q.type === 'find-all') {
        const names = q.strings.map((s) => T.stringName(s));
        const on = q.strings.length === 6 ? '' : q.strings.length === 1 ? ` sur la corde de ${names[0]}` : ` sur les cordes de ${names.slice(0, -1).join(', de ')} et de ${names[names.length - 1]}`;
        kicker.textContent = `${again}Toutes les positions`;
        prompt.innerHTML = `Touche tous les <strong>${target}</strong> entre les cases ${c.frets[0]} et ${c.frets[1]}${esc(on)}`;
        pickBoard({ strings: q.strings, label: 'Manche : touche toutes les positions de la note, puis vérifie' });
      } else {
        const rootName = T.noteName(T.rootByPc(q.pc));
        const fixed = [{ ...q.cell, label: rootName, cls: 'target' }];
        if (q.type === 'octave') {
          kicker.textContent = `${again}Octaves`;
          prompt.textContent = 'Touche la même note une octave plus haut';
        } else {
          kicker.textContent = `${again}Intervalles · fondamentale ${rootName}`;
          prompt.innerHTML = `Touche <strong>${esc(withArticle(T.IV_NAMES[q.iv.str]))}</strong> au-dessus`;
        }
        pickBoard({ strings: c.strings, fixed, label: `Manche : la note marquée est ${rootName}, ${posText(q.cell)}` });
      }
    }
    if (c.timer) startTimer(c.timer);
  }

  const hasAnswer = () => (selected instanceof Set ? selected.size > 0 : selected !== null);

  function verify(timeUp = false) {
    if (phase === 'feedback') { next(); return; }
    if (!timeUp && !hasAnswer()) return;
    stopTimer();
    const sel = timeUp ? null : selected;
    let ok = false;
    let detail;
    if (q.type === 'find') {
      ok = Boolean(sel) && T.pcAt(sel.s, sel.f) === q.pc;
      const markers = q.answers.map((a) => ({ ...a, label: T.pcName(q.pc), cls: 'correct' }));
      if (sel && !ok) markers.push({ ...sel, label: T.pcName(T.pcAt(sel.s, sel.f)), cls: 'wrong' });
      updateFretboard(fbEl, { markers, interactive: false });
      const ref = ok ? sel : q.answers[0];
      audio.play(T.midiAt(ref.s, ref.f));
      detail = `${esc(T.pcName(q.pc, true))} — ${q.answers.map((a) => (q.strings.length > 1 ? `corde de ${T.stringName(a.s)}` : where(a.f))).map(esc).join(' ou ')}`;
    } else if (q.type === 'find-all') {
      const chosen = sel || new Set();
      const good = new Set(q.answers.map(cellKey));
      const label = T.pcName(q.pc);
      const markers = q.answers.map((a) => ({ ...a, label, cls: chosen.has(cellKey(a)) ? 'correct' : 'missed' }));
      const wrong = [...chosen].filter((k) => !good.has(k));
      wrong.forEach((k) => { const [s, f] = k.split('-').map(Number); markers.push({ s, f, label: T.pcName(T.pcAt(s, f)), cls: 'wrong' }); });
      const missed = q.answers.length - (chosen.size - wrong.length);
      ok = wrong.length === 0 && missed === 0;
      updateFretboard(fbEl, { markers, interactive: false, pressed: undefined });
      audio.play(T.midiAt(q.answers[0].s, q.answers[0].f));
      const bits = [];
      if (missed) bits.push(`${missed} oubliée${missed > 1 ? 's' : ''} (en pointillés)`);
      if (wrong.length) bits.push(`${wrong.length} en trop (en rouge)`);
      detail = `${esc(plural(q.answers.length, 'position'))} pour ${esc(T.pcName(q.pc, true))}${bits.length ? ` : ${esc(bits.join(', '))}` : ''}`;
    } else if (q.type === 'octave' || q.type === 'interval') {
      ok = Boolean(sel) && T.midiAt(sel.s, sel.f) === q.target;
      const root = T.rootByPc(q.pc);
      const answerNote = T.spell(root, q.iv);
      const markers = [{ ...q.cell, label: T.noteName(root), cls: 'root' }, ...q.answers.map((a) => ({ ...a, label: T.noteName(answerNote), cls: 'correct' }))];
      if (sel && !ok) markers.push({ ...sel, label: T.pcName(T.pcAt(sel.s, sel.f)), cls: 'wrong' });
      updateFretboard(fbEl, { markers, interactive: false });
      audio.sequence([T.midiAt(q.cell.s, q.cell.f), q.target], 0.45);
      const placesTxt = q.answers.map(posText).join(' ou ');
      detail = q.type === 'octave'
        ? esc(`${T.noteName(answerNote)} — ${placesTxt}`)
        : esc(`${T.noteName(answerNote)}, ${T.IV_NAMES[q.iv.str]} de ${T.noteName(root)} — ${placesTxt}`);
    } else {
      ok = sel !== null && sel === String(q.answer);
      $$('.choice', choicesEl).forEach((b) => {
        b.disabled = true;
        if (b.dataset.v === String(q.answer)) b.classList.add('is-correct');
        else if (b.dataset.v === sel) b.classList.add('is-wrong');
      });
      if (q.type === 'name') {
        updateFretboard(fbEl, { markers: [{ ...q.cell, label: T.pcName(q.pc), cls: 'correct' }] });
        audio.play(T.midiAt(q.cell.s, q.cell.f));
        detail = esc(T.pcName(q.pc, true));
      } else if (q.type === 'degree') {
        detail = esc(`${T.noteName(T.spell(q.root, q.iv))}, ${T.IV_NAMES[q.iv.str]} de ${T.noteName(q.root)}`);
      } else {
        detail = esc(earAnswerDetail(q));
      }
    }
    if (timeUp) session.timeouts += 1;
    record(ok);
    const note = levelNote ? `<span>${esc(levelNote)}</span>` : '';
    if (ok) {
      foot.dataset.state = 'correct';
      const extra = q.type.startsWith('ear-') || q.type === 'degree' || q.type === 'interval' ? `<span>${detail}</span>` : '';
      feedback.innerHTML = `<strong>${PRAISE[Math.floor(Math.random() * PRAISE.length)]}</strong>${extra}${note}`;
    } else {
      foot.dataset.state = 'wrong';
      feedback.innerHTML = `<strong>${timeUp ? 'Temps écoulé !' : 'Pas tout à fait…'}</strong><span>Bonne réponse : ${detail}</span>`;
    }
    setProgress();
    phase = 'feedback';
    checkBtn.textContent = 'Continuer';
    checkBtn.disabled = false;
    checkBtn.focus();
  }

  const elapsed = () => {
    const secs = Math.round((Date.now() - session.startedAt) / 1000);
    return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  };

  function finishTest() {
    const back = cfg.back || '#/apprendre';
    if (lives <= 0) {
      main.innerHTML = `<div class="view done">
        <div class="done-card card">
          <p class="kicker">Test de passage</p>
          <h1>Pas encore…</h1>
          <p class="done-text">Tu as utilisé tes ${TEST_LIVES} vies. Révise les leçons précédentes, puis retente ta chance quand tu veux : chaque essai te fait progresser.</p>
          <div class="btn-col">
            <button class="btn primary big" type="button" id="retry">Réessayer</button>
            <a class="btn ghost" href="${back}">${esc(cfg.backLabel || 'Retour au parcours')}</a>
          </div>
        </div>
      </div>`;
      $('#retry').addEventListener('click', () => viewLesson(cfg, null));
      $('#retry').focus();
      return;
    }
    store.markSkipped(cfg.skipIds);
    store.recordLesson(null, { xp: 20, stars: 0 });
    updateStats();
    audio.sequence([52, 56, 59, 64], 0.12);
    main.innerHTML = `<div class="view done">
      <div class="done-card card">
        <p class="kicker">Test de passage réussi</p>
        <h1>${esc(cfg.successTitle)}</h1>
        <p class="done-text">${esc(cfg.successText)}</p>
        <dl class="done-stats">
          <div><dt>XP gagnés</dt><dd>+20</dd></div>
          <div><dt>Réussite</dt><dd>${session.right}/${TEST_TOTAL}</dd></div>
          <div><dt>Temps</dt><dd>${elapsed()}</dd></div>
        </dl>
        <div class="btn-col"><a class="btn primary big" href="${back}">Continuer</a></div>
      </div>
    </div>`;
    $('.done .btn.primary').focus();
  }

  function finishPlacement() {
    const { units } = pl;
    if (pl.passed >= 0) store.markSkipped(flatLessons(units.slice(0, pl.passed + 1)).map((l) => l.id));
    store.setSetting('onboarded', true);
    const cur = lessonStatus(units).find((x) => x.status === 'current');
    const idx = cur ? units.findIndex((u) => u.lessons.some((l) => l.id === cur.id)) : -1;
    audio.sequence([52, 56, 59, 64], 0.12);
    main.innerHTML = `<div class="view done">
      <div class="done-card card">
        <p class="kicker">Test de niveau terminé</p>
        <h1>${idx >= 0 ? `Tu commences à l’unité ${idx + 1}` : 'Tu as validé tout le parcours !'}</h1>
        <p class="done-text">${idx >= 0 ? esc(units[idx].title) : 'Bravo : toutes les unités sont débloquées.'}</p>
        <dl class="done-stats">
          <div><dt>Unités passées</dt><dd>${pl.passed >= 0 ? pl.passed + 1 : 0}</dd></div>
          <div><dt>Réussite</dt><dd>${session.right}/${session.answered}</dd></div>
          <div><dt>Temps</dt><dd>${elapsed()}</dd></div>
        </dl>
        <div class="btn-col"><a class="btn primary big" href="#/apprendre">Commencer</a></div>
      </div>
    </div>`;
    $('.done .btn.primary').focus();
  }

  function finish() {
    stopTimer();
    if (mode === 'test') { finishTest(); return; }
    if (mode === 'placement') { finishPlacement(); return; }
    const firstTry = session.total - session.wrong.size;
    const acc = firstTry / session.total;
    const nStars = acc >= 0.9 ? 3 : acc >= 0.7 ? 2 : 1;
    const timeBonus = cfg.timer && session.timeouts === 0 ? 5 : 0;
    const xp = 10 + (session.wrong.size === 0 ? 5 : 0) + timeBonus;
    store.recordLesson(lessonId, { xp, stars: nStars });
    updateStats();
    const time = elapsed();
    audio.sequence([52, 56, 59, 64], 0.12);
    main.innerHTML = `<div class="view done">
      <div class="done-card card">
        <p class="kicker">${lessonId ? 'Leçon terminée' : 'Entraînement terminé'}</p>
        <h1>${acc === 1 ? 'Sans faute !' : acc >= 0.7 ? 'Bien joué !' : 'Continue comme ça !'}</h1>
        <p class="big-stars"><span aria-hidden="true">${stars(nStars)}</span><span class="sr-only">${nStars} sur 3 étoiles</span></p>
        <dl class="done-stats">
          <div><dt>XP gagnés</dt><dd>+${xp}</dd></div>
          <div><dt>Précision</dt><dd>${Math.round(acc * 100)} %</dd></div>
          <div><dt>Temps</dt><dd>${time}</dd></div>
        </dl>
        ${timeBonus ? '<p class="bonus">Bonus de rapidité : +5 XP</p>' : ''}
        <div class="btn-col">
          <a class="btn primary big" href="${cfg.back || '#/apprendre'}">Continuer</a>
          <button class="btn ghost" type="button" id="retry">Recommencer</button>
        </div>
      </div>
    </div>`;
    $('#retry').addEventListener('click', () => viewLesson(cfg, lessonId));
    $('.done .btn.primary').focus();
  }

  choicesEl.addEventListener('click', (e) => {
    const b = e.target.closest('.choice');
    if (!b || phase !== 'answer') return;
    selected = b.dataset.v;
    $$('.choice', choicesEl).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    checkBtn.disabled = false;
  });
  checkBtn.addEventListener('click', () => verify());
  $('#quit').addEventListener('click', async () => {
    const back = cfg.back || '#/apprendre';
    if (session.answered === 0) { location.hash = back; return; }
    const ok = mode === 'lesson'
      ? await confirmDialog('Quitter la leçon ?', 'Ta progression dans cette leçon sera perdue.', 'Quitter')
      : await confirmDialog('Quitter le test ?', 'Ce test ne sera pas pris en compte. Tu pourras le repasser quand tu veux.', 'Quitter');
    if (ok) location.hash = back;
  });

  const onKey = (e) => {
    if (!main.contains(checkBtn) || $('#dlg').open) return;
    if (e.key === 'Enter') {
      if (e.target.closest('button, a, input, select, .hit')) return;
      if (!checkBtn.disabled) { e.preventDefault(); verify(); }
    } else if (/^[1-9]$/.test(e.key) && phase === 'answer' && q?.options) {
      $$('.choice', choicesEl)[Number(e.key) - 1]?.click();
    } else if ((e.key === 'r' || e.key === 'R') && q?.type.startsWith('ear-') && !e.target.closest('input, select, textarea')) {
      playEar(q);
    }
  };
  document.addEventListener('keydown', onKey);
  cleanup = () => { document.removeEventListener('keydown', onKey); stopTimer(); };
  soundHook = (on) => {
    if (!q?.type.startsWith('ear-') || !main.contains(earEl)) return;
    renderEarStage();
    if (on && phase === 'answer') playEar(q);
  };

  renderLives();
  next();
  $('#quit').focus();
}

// ---------- Vue : gammes ----------
const scaleState = { root: 0, type: 'major', show: 'notes', frets: 12, pos: 'all' };

function viewScales() {
  document.title = 'Gammes — Six Cordes';
  main.innerHTML = `<div class="view tool">
    <header class="view-head"><h1>Gammes</h1><p>Visualise une gamme sur tout le manche ou position par position (système CAGED). Touche une case pour l’écouter.</p></header>
    <form class="controls card" id="sc-form">
      <label class="field"><span>Tonique</span><select name="root">${rootOptions(scaleState.root)}</select></label>
      <label class="field"><span>Gamme</span><select name="type">${T.SCALES.map((s) => `<option value="${s.id}"${s.id === scaleState.type ? ' selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
      <label class="field"><span>Position</span><select name="pos" id="sc-pos"></select></label>
      <fieldset class="field seg"><legend>Étiquettes</legend>
        <label><input type="radio" name="show" value="notes"${scaleState.show === 'notes' ? ' checked' : ''}><span>Notes</span></label>
        <label><input type="radio" name="show" value="intervals"${scaleState.show === 'intervals' ? ' checked' : ''}><span>Intervalles</span></label>
      </fieldset>
      <label class="field"><span>Cases</span><select name="frets"><option value="12"${scaleState.frets === 12 ? ' selected' : ''}>0 à 12</option><option value="15"${scaleState.frets === 15 ? ' selected' : ''}>0 à 15</option></select></label>
    </form>
    <section class="card info" id="sc-info" aria-live="polite"></section>
    <div class="fb-wrap" id="sc-fb"></div>
  </div>`;

  const fbEl = $('#sc-fb');
  function update() {
    const root = T.ROOTS[scaleState.root];
    const scale = T.SCALES.find((s) => s.id === scaleState.type);
    const tones = T.spelledTones(root, scale);
    const byPc = new Map(tones.map((t) => [t.pc, t]));
    const rootPc = T.pcOf(root);
    const positions = T.scalePositions(rootPc, scale);
    const posLabel = (p, i) => `Position ${i + 1} · cases ${p.from} à ${p.to} · forme ${T.shapeName(p.letter)}`;
    $('#sc-pos').innerHTML = `<option value="all"${scaleState.pos === 'all' ? ' selected' : ''}>Tout le manche</option>`
      + positions.map((p, i) => `<option value="${i}"${String(i) === scaleState.pos ? ' selected' : ''}>${esc(posLabel(p, i))}</option>`).join('');
    const pos = scaleState.pos === 'all' ? null : positions[Number(scaleState.pos)];
    const inPos = pos ? new Set(pos.cells.map((c) => `${c.s}-${c.f}`)) : null;
    const to = Math.max(scaleState.frets, pos ? pos.to : 0);
    const markers = [];
    for (let s = 0; s < 6; s++) {
      for (let f = 0; f <= to; f++) {
        const t = byPc.get(T.pcAt(s, f));
        if (!t) continue;
        const ghost = inPos && !inPos.has(`${s}-${f}`);
        const label = ghost ? '' : scaleState.show === 'notes' ? T.noteName(t.note) : T.ivLabel(t.iv.str);
        markers.push({ s, f, label, cls: `${t.pc === rootPc ? 'root' : 'tone'}${ghost ? ' ghost' : ''}` });
      }
    }
    const title = `${T.noteName(root)} ${scale.name}`;
    mountFretboard(fbEl, {
      from: 0, to, markers, interactive: true,
      label: `Gamme de ${title}${pos ? `, position ${Number(scaleState.pos) + 1}` : ''} sur le manche`,
      describe: (s, f, base) => { const t = byPc.get(T.pcAt(s, f)); return t ? `${base} : ${T.noteName(t.note)} (${T.ivLabel(t.iv.str)})` : base; },
      onSelect: ({ s, f }) => audio.play(T.midiAt(s, f))
    });
    const posText = pos
      ? `<p class="pos-note"><strong>${esc(posLabel(pos, Number(scaleState.pos)))}</strong> — forme de l’accord de ${esc(T.shapeName(pos.letter))} déplacée sur ${esc(T.noteName(root))}. Les points estompés appartiennent aux autres positions.</p>`
      : '';
    $('#sc-info').innerHTML = `
      <h2>Gamme de ${esc(title)}</h2>
      <p>${esc(scale.desc)}</p>
      ${posText}
      ${noteChips(tones, rootPc)}
      <button class="btn secondary" type="button" id="sc-play">${ICON.sound}<span>${pos ? 'Écouter la position' : 'Écouter la gamme'}</span></button>`;
    $('#sc-play').addEventListener('click', () => {
      if (pos) {
        audio.sequence(pos.cells.map((c) => T.midiAt(c.s, c.f)).sort((x, y) => x - y), 0.22);
        return;
      }
      const start = 40 + T.mod12(rootPc - 4);
      audio.sequence([...scale.parsed.map((iv) => start + iv.semi), start + 12]);
    });
  }
  $('#sc-form').addEventListener('change', (e) => {
    const fd = new FormData(e.currentTarget);
    scaleState.root = Number(fd.get('root'));
    scaleState.type = String(fd.get('type'));
    scaleState.show = String(fd.get('show'));
    scaleState.frets = Number(fd.get('frets'));
    scaleState.pos = String(fd.get('pos'));
    update();
  });
  update();
}

// ---------- Vue : accords ----------
const chordState = { tab: 'find', root: 0, type: 'maj', voicing: 0, picks: new Map() };

function viewChords() {
  document.title = 'Accords — Six Cordes';
  main.innerHTML = `<div class="view tool">
    <header class="view-head"><h1>Accords</h1><p>Trouve les doigtés d’un accord, fais reconnaître un accord à partir des cases que tu touches, ou travaille des suites d’accords avec un accompagnement.</p></header>
    <div class="seg-tabs" role="group" aria-label="Mode">
      <button type="button" class="tab" data-tab="find" aria-pressed="${chordState.tab === 'find'}">Trouver</button>
      <button type="button" class="tab" data-tab="identify" aria-pressed="${chordState.tab === 'identify'}">Identifier</button>
      <button type="button" class="tab" data-tab="prog" aria-pressed="${chordState.tab === 'prog'}">Suites</button>
    </div>
    <div id="ch-panel"></div>
  </div>`;
  $$('.seg-tabs .tab').forEach((b) => b.addEventListener('click', () => {
    chordState.tab = b.dataset.tab;
    $$('.seg-tabs .tab').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    renderPanel();
  }));
  renderPanel();
}

function renderPanel() {
  const panel = $('#ch-panel');
  audio.stopProgression();
  soundHook = null;
  if (chordState.tab === 'find') renderFindPanel(panel);
  else if (chordState.tab === 'prog') renderProgressionPanel(panel);
  else renderIdentifyPanel(panel);
}

const progState = { prog: 'pop', key: 0, bpm: 90, loop: true, playing: false };

function renderProgressionPanel(panel) {
  progState.playing = false;
  panel.innerHTML = `
    <form class="controls card" id="pg-form">
      <label class="field"><span>Tonalité</span><select name="key">${rootOptions(progState.key)}</select></label>
      <label class="field"><span>Suite</span><select name="prog">${T.PROGRESSIONS.map((p) => `<option value="${p.id}"${p.id === progState.prog ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
      <div class="field"><span><label for="pg-bpm">Tempo</label> : <output id="pg-bpm-out" for="pg-bpm">${progState.bpm}</output> BPM</span>
        <input class="range" type="range" id="pg-bpm" name="bpm" min="50" max="160" step="5" value="${progState.bpm}"></div>
      <label class="switch"><input type="checkbox" name="loop"${progState.loop ? ' checked' : ''}><span>Jouer en boucle</span></label>
    </form>
    <div class="btn-row"><button class="btn primary" type="button" id="pg-play"></button></div>
    <p class="hint">Une mesure de 4 temps par accord. Touche un accord pour l’entendre seul.</p>
    <ol class="prog" id="pg-chords"></ol>`;
  let chords = [];

  const playBtn = $('#pg-play');
  const setPlayBtn = () => {
    playBtn.innerHTML = progState.playing ? `${ICON.stop}<span>Arrêter</span>` : `${ICON.play}<span>Lancer l’accompagnement</span>`;
  };
  const highlight = (i) => $$('.prog-chord').forEach((b, k) => {
    b.classList.toggle('is-playing', k === i);
    if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
  });

  function start() {
    const bars = chords.map((c) => c.midis);
    progState.playing = audio.startProgression(bars, {
      bpm: progState.bpm,
      loop: progState.loop,
      onBar: highlight,
      onEnd: () => { progState.playing = false; highlight(-1); setPlayBtn(); }
    });
    setPlayBtn();
  }
  function stop() {
    audio.stopProgression();
    progState.playing = false;
    highlight(-1);
    setPlayBtn();
  }

  function update() {
    const prog = T.PROGRESSIONS.find((p) => p.id === progState.prog);
    chords = T.progressionChords(T.ROOTS[progState.key], prog).map((c) => {
      const rootPc = T.pcOf(c.root);
      const v = T.findVoicings(rootPc, c.chord)[0];
      const midis = v
        ? v.frets.map((f, s) => (f >= 0 ? T.midiAt(s, f) : null)).filter((m) => m !== null)
        : c.chord.parsed.map((iv) => 48 + rootPc + iv.semi);
      return { ...c, rootPc, voicing: v, midis };
    });
    $('#pg-chords').innerHTML = chords.map((c, i) => `<li><button type="button" class="prog-chord" data-i="${i}" aria-label="Mesure ${i + 1} : ${esc(c.roman)}, ${esc(c.name)}${c.voicing ? `, doigté ${esc(T.fretsText(c.voicing.frets).replace(/×/g, 'x'))}` : ''}">
      <span class="roman" aria-hidden="true">${esc(c.roman)}</span>
      <strong aria-hidden="true">${esc(c.name)}</strong>
      ${c.voicing ? chordDiagramSVG(c.voicing.frets, c.rootPc) : ''}
    </button></li>`).join('');
    if (progState.playing) start();
  }

  playBtn.addEventListener('click', () => (progState.playing ? stop() : start()));
  soundHook = (on) => { if (!on && progState.playing) stop(); };
  $('#pg-chords').addEventListener('click', (e) => {
    const b = e.target.closest('.prog-chord');
    if (!b) return;
    audio.strum(chords[Number(b.dataset.i)].midis);
  });
  $('#pg-bpm').addEventListener('input', (e) => { $('#pg-bpm-out').textContent = e.target.value; });
  $('#pg-form').addEventListener('change', (e) => {
    const fd = new FormData(e.currentTarget);
    progState.key = Number(fd.get('key'));
    progState.prog = String(fd.get('prog'));
    progState.bpm = Number(fd.get('bpm'));
    progState.loop = fd.get('loop') === 'on';
    update();
  });
  setPlayBtn();
  update();
}

function renderFindPanel(panel) {
  panel.innerHTML = `
    <form class="controls card" id="ch-form">
      <label class="field"><span>Fondamentale</span><select name="root">${rootOptions(chordState.root)}</select></label>
      <label class="field"><span>Type</span><select name="type">${T.CHORDS.map((c) => `<option value="${c.id}"${c.id === chordState.type ? ' selected' : ''}>${esc(c.name)}${c.sym ? ` (${esc(T.ivLabel(c.sym))})` : ''}</option>`).join('')}</select></label>
    </form>
    <section class="card info" id="ch-info" aria-live="polite"></section>
    <h2 class="section-title">Doigtés</h2>
    <ul class="voicings" id="ch-voicings"></ul>
    <h2 class="section-title">Notes de l’accord sur le manche</h2>
    <div class="fb-wrap" id="ch-fb"></div>`;
  const fbEl = $('#ch-fb');
  let voicings = [];
  let tones = [];
  let rootPc = 0;

  function drawBoard() {
    const v = voicings[chordState.voicing];
    const byPc = new Map(tones.map((t) => [t.pc, t]));
    const markers = [];
    for (let s = 0; s < 6; s++) {
      for (let f = 0; f <= 12; f++) {
        const t = byPc.get(T.pcAt(s, f));
        if (!t) continue;
        const inVoicing = v && v.frets[s] === f;
        markers.push({ s, f, label: inVoicing ? T.noteName(t.note) : '', cls: `${t.pc === rootPc ? 'root' : 'tone'}${inVoicing ? '' : ' ghost'}` });
      }
    }
    mountFretboard(fbEl, {
      from: 0, to: 12, markers, interactive: true,
      label: 'Notes de l’accord sur le manche',
      describe: (s, f, base) => { const t = byPc.get(T.pcAt(s, f)); return t ? `${base} : ${T.noteName(t.note)}` : base; },
      onSelect: ({ s, f }) => audio.play(T.midiAt(s, f))
    });
  }

  function update() {
    const root = T.ROOTS[chordState.root];
    const ch = T.CHORDS.find((c) => c.id === chordState.type);
    rootPc = T.pcOf(root);
    tones = T.spelledTones(root, ch);
    voicings = T.findVoicings(rootPc, ch);
    if (chordState.voicing >= voicings.length) chordState.voicing = 0;
    $('#ch-info').innerHTML = `
      <h2>${esc(T.chordName(root, ch))} <small>— ${esc(T.noteName(root))} ${esc(ch.name)}</small></h2>
      <p>Formule : ${ch.parsed.map((iv) => esc(T.ivLabel(iv.str))).join(' – ')}</p>
      ${noteChips(tones, rootPc)}`;
    $('#ch-voicings').innerHTML = voicings.length
      ? voicings.map((v, i) => `<li><button type="button" class="voicing" data-i="${i}" aria-pressed="${i === chordState.voicing}" aria-label="Doigté ${i + 1} : ${esc(T.fretsText(v.frets).replace(/×/g, 'x'))}">${chordDiagramSVG(v.frets, rootPc)}<span class="v-frets" aria-hidden="true">${esc(T.fretsText(v.frets))}</span></button></li>`).join('')
      : '<li class="empty">Aucun doigté trouvé dans les 12 premières cases.</li>';
    drawBoard();
  }

  $('#ch-voicings').addEventListener('click', (e) => {
    const b = e.target.closest('.voicing');
    if (!b) return;
    chordState.voicing = Number(b.dataset.i);
    $$('.voicing').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    drawBoard();
    const v = voicings[chordState.voicing];
    audio.strum(v.frets.map((f, s) => (f >= 0 ? T.midiAt(s, f) : null)).filter((m) => m !== null));
  });
  $('#ch-form').addEventListener('change', (e) => {
    const fd = new FormData(e.currentTarget);
    chordState.root = Number(fd.get('root'));
    chordState.type = String(fd.get('type'));
    chordState.voicing = 0;
    update();
  });
  update();
}

function renderIdentifyPanel(panel) {
  panel.innerHTML = `
    <p class="hint">Touche une case par corde (touche-la à nouveau pour l’enlever). Les cordes sans note sont considérées comme étouffées.</p>
    <section class="card info" id="id-result" aria-live="polite"></section>
    <div class="btn-row">
      <button class="btn secondary" type="button" id="id-play">${ICON.sound}<span>Écouter</span></button>
      <button class="btn ghost" type="button" id="id-clear">Effacer</button>
    </div>
    <div class="fb-wrap" id="id-fb"></div>`;
  const fbEl = $('#id-fb');
  const picks = chordState.picks;
  const positions = () => [...picks.entries()].map(([s, f]) => ({ s, f }));

  function update() {
    const pos = positions();
    const results = T.identifyChord(pos);
    const best = results[0];
    const rootPc = best ? T.pcOf(best.root) : null;
    mountFretboard(fbEl, {
      from: 0, to: 12, interactive: true,
      label: 'Manche : compose ton accord',
      markers: pos.map((p) => ({ ...p, label: T.pcName(T.pcAt(p.s, p.f)), cls: T.pcAt(p.s, p.f) === rootPc ? 'root' : 'tone' })),
      describe: (s, f, base) => (picks.get(s) === f ? `${base}, sélectionnée` : base),
      onSelect: ({ s, f }) => {
        if (picks.get(s) === f) picks.delete(s);
        else { picks.set(s, f); audio.play(T.midiAt(s, f)); }
        update();
      }
    });
    const res = $('#id-result');
    const shape = [0, 1, 2, 3, 4, 5].map((s) => (picks.has(s) ? picks.get(s) : -1));
    const notes = [...new Set(pos.sort((a, b) => T.midiAt(a.s, a.f) - T.midiAt(b.s, b.f)).map((p) => T.pcName(T.pcAt(p.s, p.f))))];
    if (pos.length < 2) {
      res.innerHTML = '<h2>Compose un accord</h2><p>Ajoute au moins deux notes sur le manche.</p>';
    } else if (!best) {
      res.innerHTML = `<h2>Accord non reconnu</h2><p>Notes : ${notes.map(esc).join(', ')} · Doigté : ${esc(T.fretsText(shape))}</p>`;
    } else {
      const others = results.slice(1).map(T.identifiedName);
      res.innerHTML = `<p class="kicker">Accord détecté</p>
        <h2 class="detected">${esc(T.identifiedName(best))} <small>— ${esc(T.noteName(best.root))} ${esc(best.chord.name)}${best.bassNote ? `, basse ${esc(T.noteName(best.bassNote))}` : ''}</small></h2>
        <p>Notes : ${notes.map(esc).join(', ')} · Doigté : ${esc(T.fretsText(shape))}</p>
        ${others.length ? `<p class="muted">Autres lectures possibles : ${others.map(esc).join(', ')}</p>` : ''}`;
    }
  }
  $('#id-play').addEventListener('click', () => audio.strum(positions().map((p) => T.midiAt(p.s, p.f)).sort((a, b) => a - b)));
  $('#id-clear').addEventListener('click', () => { picks.clear(); update(); });
  update();
}

// ---------- Vue : profil ----------
function viewProfile() {
  document.title = 'Profil — Six Cordes';
  const st = store.getState();
  const all = flatLessons([...buildUnits(), ...buildEarUnits()]);
  const total = all.length;
  const done = all.filter((l) => st.lessons[l.id]?.done).length;
  const streak = store.currentStreak();
  const s = st.settings;
  main.innerHTML = `<div class="view profile">
    <header class="view-head"><h1>Profil</h1></header>
    <ul class="stat-grid">
      <li class="card stat-card"><span class="stat-emoji" aria-hidden="true">🔥</span><strong>${streak}</strong><span>${streak > 1 ? 'jours de série' : 'jour de série'}</span></li>
      <li class="card stat-card"><span class="stat-emoji" aria-hidden="true">⚡</span><strong>${st.xp}</strong><span>XP au total</span></li>
      <li class="card stat-card"><span class="stat-emoji" aria-hidden="true">🎯</span><strong>${store.todayXp()}</strong><span>XP aujourd’hui</span></li>
      <li class="card stat-card"><span class="stat-emoji" aria-hidden="true">🎸</span><strong>${done}/${total}</strong><span>leçons terminées</span></li>
    </ul>
    <form class="card settings" id="settings">
      <h2>Réglages</h2>
      <fieldset class="field seg"><legend>Nom des notes</legend>
        <label><input type="radio" name="notation" value="latin"${s.notation === 'latin' ? ' checked' : ''}><span>Do Ré Mi</span></label>
        <label><input type="radio" name="notation" value="anglo"${s.notation === 'anglo' ? ' checked' : ''}><span>C D E</span></label>
      </fieldset>
      <label class="switch"><input type="checkbox" name="sound"${s.sound ? ' checked' : ''}><span>Son activé</span></label>
      <label class="field"><span>Objectif quotidien</span><select name="goal">${[10, 20, 30, 50].map((g) => `<option value="${g}"${g === s.goal ? ' selected' : ''}>${g} XP</option>`).join('')}</select></label>
    </form>
    <section class="card" aria-labelledby="level-title">
      <h2 id="level-title">Test de niveau</h2>
      <p>Tu progresses vite ? Refais le test pour débloquer les unités que tu maîtrises déjà. Tes leçons terminées et tes étoiles sont conservées.</p>
      <a class="btn secondary" href="#/test/niveau">Refaire le test de niveau</a>
    </section>
    <section class="card danger-zone" aria-labelledby="reset-title">
      <h2 id="reset-title">Réinitialiser</h2>
      <p>Efface l’XP, la série et les leçons terminées. Tes réglages sont conservés.</p>
      <button class="btn danger" type="button" id="reset">Effacer ma progression</button>
    </section>
    <section class="card offline-card" aria-labelledby="offline-title">
      <h2 id="offline-title">Hors ligne et installation</h2>
      <p id="offline-status" aria-live="polite">${esc(offlineStatusText())}</p>
      <button class="btn secondary" type="button" id="install"${installPrompt ? '' : ' hidden'}>Installer l’application</button>
      <p class="muted">Sur iPhone ou iPad : dans Safari, bouton Partager puis « Sur l’écran d’accueil ». La progression reste enregistrée dans ce navigateur.</p>
    </section>
    <p class="about">Accordage standard : ${[0, 1, 2, 3, 4, 5].map((x) => esc(T.openLabel(x))).join(' – ')}. Ta progression est enregistrée uniquement dans ce navigateur.</p>
  </div>`;
  $('#settings').addEventListener('change', (e) => {
    const fd = new FormData(e.currentTarget);
    store.setSetting('notation', String(fd.get('notation')));
    store.setSetting('goal', Number(fd.get('goal')));
    if (e.target.name === 'sound') setSoundEnabled(e.target.checked);
    else applySettings();
    if (e.target.name === 'notation') viewProfile();
  });
  $('#install').addEventListener('click', async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice.catch(() => null);
    installPrompt = null;
    $('#install').hidden = true;
  });
  $('#reset').addEventListener('click', async () => {
    if (await confirmDialog('Effacer ta progression ?', 'Cette action est définitive : XP, série et leçons terminées seront remis à zéro.', 'Effacer')) {
      store.resetProgress();
      updateStats();
      viewProfile();
    }
  });
}

// ---------- Hors ligne (service worker) et installation ----------
let installPrompt = null;
let offlineReady = false;

function offlineStatusText() {
  if (!('serviceWorker' in navigator)) return 'Ce navigateur ne permet pas le mode hors ligne.';
  if (window.matchMedia('(display-mode: standalone)').matches) return '✓ Application installée et disponible hors ligne.';
  if (offlineReady) return '✓ L’application est disponible hors ligne sur cet appareil.';
  return 'Préparation du mode hors ligne…';
}

function refreshOffline() {
  $('#offline-badge').hidden = navigator.onLine;
  const status = $('#offline-status');
  if (status) status.textContent = offlineStatusText();
  const btn = $('#install');
  if (btn) btn.hidden = !installPrompt;
}

function setupOffline() {
  window.addEventListener('online', refreshOffline);
  window.addEventListener('offline', refreshOffline);
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installPrompt = e; refreshOffline(); });
  window.addEventListener('appinstalled', () => { installPrompt = null; refreshOffline(); });
  refreshOffline();
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  navigator.serviceWorker.register('./sw.js')
    .then(() => navigator.serviceWorker.ready)
    .then(() => { offlineReady = true; refreshOffline(); })
    .catch(() => { /* mode hors ligne indisponible : l'app fonctionne normalement en ligne */ });
}

// ---------- Tests de passage et de niveau ----------
function openTest(arg) {
  if (arg === 'niveau') {
    viewLesson({ mode: 'placement', title: 'Test de niveau', back: '#/apprendre' }, null);
    return;
  }
  const units = buildUnits();
  const idx = units.findIndex((u) => u.id === arg);
  if (idx >= 0) {
    const status = new Map(lessonStatus(units).map((x) => [x.id, x]));
    const unit = units[idx];
    if (status.get(unit.lessons[0].id).status !== 'locked') { location.replace('#/apprendre'); return; }
    const before = units.slice(0, idx);
    const pending = before.filter((u) => u.lessons.some((l) => status.get(l.id).status !== 'done'));
    viewLesson({
      mode: 'test',
      title: `Test de passage : ${unit.title}`,
      back: '#/apprendre',
      pool: flatLessons([...pending, unit]),
      skipIds: flatLessons(before).map((l) => l.id),
      successTitle: 'Unité débloquée !',
      successText: `Tu peux commencer l’unité ${idx + 1} : ${unit.title}.`
    }, null);
    return;
  }
  const ears = buildEarUnits();
  const unit = ears.find((u) => u.id === arg);
  const status = earStatus(ears);
  if (!unit || !unit.lessons.some((l) => status.get(l.id).status === 'locked')) { location.replace(unit ? '#/oreille' : '#/apprendre'); return; }
  viewLesson({
    mode: 'test',
    title: `Test de passage : ${unit.title}`,
    back: '#/oreille',
    backLabel: 'Retour à l’oreille',
    pool: unit.lessons,
    skipIds: unit.lessons.map((l) => l.id),
    successTitle: 'Unité validée !',
    successText: `Toutes les leçons de « ${unit.title} » sont débloquées. Tu peux les rejouer pour gagner des étoiles.`
  }, null);
}

// ---------- Routeur ----------
function router() {
  if (cleanup) { cleanup(); cleanup = null; }
  soundHook = null;
  audio.stopProgression();
  const [name, arg] = location.hash.replace(/^#\/?/, '').split('/');
  const inLesson = name === 'lecon' || name === 'entrainement' || name === 'test';
  document.body.classList.toggle('in-lesson', inLesson);
  $$('.tabbar a').forEach((a) => {
    if (a.dataset.route === (name || 'apprendre')) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  window.scrollTo(0, 0);

  if (name === 'lecon') {
    const units = buildUnits();
    const ears = buildEarUnits();
    const lesson = findLesson(units, arg) || findLesson(ears, arg);
    const st = lesson && (lesson.kind === 'ear' ? earStatus(ears).get(arg) : lessonStatus(units).find((x) => x.id === arg));
    if (!lesson || st.status === 'locked') { location.replace(lesson?.back || '#/apprendre'); return; }
    viewLesson(lesson, lesson.id);
  } else if (name === 'entrainement') viewLesson(practiceConfig, null);
  else if (name === 'test') openTest(arg);
  else if (name === 'oreille') viewEar();
  else if (name === 'gammes') viewScales();
  else if (name === 'accords') viewChords();
  else if (name === 'profil') viewProfile();
  else viewLearn();
  if (!inLesson) main.focus({ preventScroll: true });
}

// Bouton son (barre du haut et leçons) et raccourci M
document.addEventListener('click', (e) => {
  if (e.target.closest('.sound-toggle')) toggleSound();
});
document.addEventListener('keydown', (e) => {
  if ((e.key !== 'm' && e.key !== 'M') || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (e.target.closest?.('input, select, textarea') || $('#dlg').open) return;
  e.preventDefault();
  toggleSound();
});

applySettings();
syncSoundControls();
updateStats();
setupOffline();
window.addEventListener('hashchange', router);
if (!location.hash) history.replaceState(null, '', '#/apprendre');
router();
