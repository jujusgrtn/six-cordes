// Rendu SVG du manche (vue de dessus), horizontal sur grand écran, vertical sur mobile.
import { stringName, stringNumber, openLabel, pcAt } from './theory.js';

const registry = new WeakMap();
const BREAKPOINT = 560; // largeur (px) du conteneur sous laquelle le manche passe à la verticale

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const r1 = (n) => Math.round(n * 10) / 10;
const cellWidth = (f, base) => base * (0.58 + 0.42 * Math.pow(2, -(f - 1) / 12));
const INLAYS = [3, 5, 7, 9, 15, 17];
const STRING_WIDTH = [2.8, 2.3, 1.9, 1.5, 1.2, 1];

/**
 * opts : from, to (cases), markers [{s,f,label,cls}], interactive, allowStrings, hitFrom, hitTo,
 *        activeStrings, describe(s,f), pressed(s,f) (sélection multiple), label, onSelect({s,f}),
 *        hideFretNumbers, hideStringLabels
 */
export function buildSVG(o, orient) {
  const H = orient === 'h';
  const from = o.from ?? 0;
  const to = o.to ?? 12;
  const LANE = H ? 30 : 26;
  const OPEN = from === 0 ? (H ? 42 : 36) : 0;
  const base = H ? 66 : 46;
  const SP = H ? 32 : 40;
  const C0 = H ? 18 : 30;
  const CEND = H ? 30 : 14;
  const first = Math.max(1, from);
  const lines = {};
  let p = LANE + OPEN;
  lines[first - 1] = p;
  for (let f = first; f <= to; f++) { p += cellWidth(f, base); lines[f] = p; }
  const alongLen = p + 8;
  const acrossLen = C0 + SP * 5 + CEND;
  const acr = (s) => C0 + SP * (H ? 5 - s : s);
  const center = (f) => (f === 0 ? LANE + OPEN / 2 : (lines[f - 1] + lines[f]) / 2);
  const P = (a, c) => (H ? [a, c] : [c, a]);
  const rect = (a1, a2, c1, c2, attrs) => {
    const [x, y] = P(a1, c1);
    const [w, h] = P(a2 - a1, c2 - c1);
    return `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" ${attrs}/>`;
  };
  const line = (a1, c1, a2, c2, attrs) => {
    const [x1, y1] = P(a1, c1);
    const [x2, y2] = P(a2, c2);
    return `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" ${attrs}/>`;
  };
  const text = (a, c, content, attrs = '') => {
    const [x, y] = P(a, c);
    return `<text x="${r1(x)}" y="${r1(y)}" text-anchor="middle" dy=".35em" ${attrs}>${esc(content)}</text>`;
  };
  const cTop = C0 - 14;
  const cBot = C0 + SP * 5 + 14;
  const active = o.activeStrings ? new Set(o.activeStrings) : null;
  const parts = [];

  if (OPEN) parts.push(rect(LANE, LANE + OPEN, cTop, cBot, 'class="open-zone" rx="6"'));
  parts.push(rect(lines[first - 1], lines[to], cTop, cBot, 'class="neck"'));

  for (let f = first; f <= to; f++) {
    const m = f % 12;
    if (m === 0) {
      [C0 + SP * 1.5, C0 + SP * 3.5].forEach((c) => { const [x, y] = P(center(f), c); parts.push(`<circle class="inlay" cx="${r1(x)}" cy="${r1(y)}" r="5"/>`); });
    } else if (INLAYS.includes(f)) {
      const [x, y] = P(center(f), C0 + SP * 2.5);
      parts.push(`<circle class="inlay" cx="${r1(x)}" cy="${r1(y)}" r="5"/>`);
    }
  }
  for (let f = first - 1; f <= to; f++) parts.push(line(lines[f], cTop, lines[f], cBot, `class="${f === 0 ? 'nut' : 'fret'}"`));

  for (let s = 0; s < 6; s++) {
    const off = active && !active.has(s) ? ' inactive' : '';
    parts.push(line(LANE + 2, acr(s), lines[to], acr(s), `class="string${off}" stroke-width="${STRING_WIDTH[s]}"`));
    if (!o.hideStringLabels) parts.push(text(LANE / 2, acr(s), openLabel(s), `class="str-label${off}"`));
  }
  for (let f = first; f <= to && !o.hideFretNumbers; f++) {
    const strong = INLAYS.includes(f) || f % 12 === 0 ? ' strong' : '';
    parts.push(text(center(f), H ? C0 + SP * 5 + 24 : C0 - 21, String(f), `class="fret-num${strong}"`));
  }

  for (const m of o.markers || []) {
    if (m.f < from || m.f > to) continue;
    const [x, y] = P(center(m.f), acr(m.s));
    const lab = m.label ?? '';
    const fs = lab.length > 3 ? 9 : lab.length > 2 ? 10.5 : 12;
    const r = m.cls && m.cls.includes('ghost') ? 9 : 13.5;
    parts.push(`<g class="mk ${esc(m.cls || '')}"><circle cx="${r1(x)}" cy="${r1(y)}" r="${r}"/>${lab ? `<text x="${r1(x)}" y="${r1(y)}" text-anchor="middle" dy=".35em" font-size="${fs}">${esc(lab)}</text>` : ''}</g>`);
  }

  if (o.interactive) {
    const allow = o.allowStrings ? new Set(o.allowStrings) : null;
    const hf = o.hitFrom ?? from;
    const ht = o.hitTo ?? to;
    for (let s = 0; s < 6; s++) {
      if (allow && !allow.has(s)) continue;
      for (let f = Math.max(hf, from); f <= Math.min(ht, to); f++) {
        const a1 = f === 0 ? LANE : lines[f - 1];
        const a2 = f === 0 ? LANE + OPEN : lines[f];
        const base = `Corde ${stringNumber(s)} (${stringName(s)}), ${f === 0 ? 'à vide' : `case ${f}`}`;
        const label = o.describe ? o.describe(s, f, base) : base;
        const pressed = o.pressed ? ` aria-pressed="${o.pressed(s, f)}"` : '';
        parts.push(rect(a1, a2, acr(s) - SP / 2, acr(s) + SP / 2, `class="hit" data-s="${s}" data-f="${f}" tabindex="0" role="button"${pressed} aria-label="${esc(label)}"`));
      }
    }
  }

  const [vw, vh] = P(alongLen, acrossLen);
  const role = o.interactive ? 'group' : 'img';
  return `<svg class="fb" viewBox="0 0 ${r1(vw)} ${r1(vh)}" role="${role}" aria-label="${esc(o.label || 'Manche de guitare')}">${parts.join('')}</svg>`;
}

function orientationFor(el) {
  const w = el.clientWidth || el.parentElement?.clientWidth || window.innerWidth;
  return w < BREAKPOINT ? 'v' : 'h';
}

function draw(el) {
  const opts = registry.get(el);
  const orient = opts.orientation || orientationFor(el);
  el.dataset.orient = orient;
  el.classList.toggle('is-v', orient === 'v');
  const focused = el.querySelector('.hit:focus');
  const key = focused ? [focused.dataset.s, focused.dataset.f] : null;
  el.innerHTML = buildSVG(opts, orient);
  if (key) el.querySelector(`.hit[data-s="${key[0]}"][data-f="${key[1]}"]`)?.focus();
}

export function mountFretboard(el, opts) {
  registry.set(el, opts);
  draw(el);
  if (el.dataset.fbBound) return;
  el.dataset.fbBound = '1';
  const pick = (t) => registry.get(el).onSelect?.({ s: Number(t.dataset.s), f: Number(t.dataset.f) });
  new ResizeObserver(() => { if (orientationFor(el) !== el.dataset.orient && !registry.get(el).orientation) draw(el); }).observe(el);
  el.addEventListener('click', (e) => { const t = e.target.closest('.hit'); if (t) pick(t); });
  el.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const t = e.target.closest('.hit');
    if (!t) return;
    e.preventDefault();
    e.stopPropagation();
    pick(t);
  });
}

export function updateFretboard(el, patch) {
  registry.set(el, { ...registry.get(el), ...patch });
  draw(el);
}

/** Petit diagramme d'accord vertical (4 cases). */
export function chordDiagramSVG(frets, rootPc) {
  const fretted = frets.filter((f) => f > 0);
  const maxF = fretted.length ? Math.max(...fretted) : 0;
  const minF = fretted.length ? Math.min(...fretted) : 1;
  const start = maxF <= 4 ? 1 : minF;
  const ROWS = 4; const SP = 16; const X0 = 22; const Y0 = 22; const RH = 20;
  const W = X0 + SP * 5 + 14;
  const Hh = Y0 + RH * ROWS + 8;
  const p = [];
  for (let i = 0; i <= ROWS; i++) {
    const y = Y0 + RH * i;
    p.push(`<line class="d-fret${i === 0 && start === 1 ? ' d-nut' : ''}" x1="${X0}" y1="${y}" x2="${X0 + SP * 5}" y2="${y}"/>`);
  }
  for (let s = 0; s < 6; s++) {
    const x = X0 + SP * s;
    p.push(`<line class="d-string" x1="${x}" y1="${Y0}" x2="${x}" y2="${Y0 + RH * ROWS}"/>`);
    if (frets[s] < 0) p.push(`<text class="d-mute" x="${x}" y="13" text-anchor="middle" dy=".35em">×</text>`);
    else if (frets[s] === 0) p.push(`<circle class="d-open" cx="${x}" cy="13" r="4.5"/>`);
    else {
      const cy = Y0 + RH * (frets[s] - start) + RH / 2;
      p.push(`<circle class="d-dot${pcAt(s, frets[s]) === rootPc ? ' root' : ''}" cx="${x}" cy="${cy}" r="6.5"/>`);
    }
  }
  if (start > 1) p.push(`<text class="d-pos" x="9" y="${Y0 + RH / 2}" text-anchor="middle" dy=".35em">${start}</text>`);
  return `<svg class="diagram" viewBox="0 0 ${W} ${Hh}" aria-hidden="true">${p.join('')}</svg>`;
}
