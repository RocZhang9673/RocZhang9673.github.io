import { Bird } from './sprite.js';
import { intro, turnTo } from './board.js';
// The four switches filter in place. The hash keeps the state, so #code can be linked to.
const $$ = s => [...document.querySelectorAll(s)], f = Object.fromEntries($$('[data-f]').map(e => [e.dataset.f, e]));
const keys = $$('.switches .btn'), rows = $$('.index li[data-group]');
const nameOf = k => new URL(k.href).hash.slice(1);
const put = (e, t) => first ? e.textContent = t : turnTo(e, t, { turns: 3 });
let first = true;
function apply() {
  if (location.hash === '#main') return;
  const on = keys.find(k => nameOf(k) === location.hash.slice(1).toLowerCase());
  keys.forEach(k => k.setAttribute('aria-pressed', k === on));
  rows.forEach(r => { r.hidden = on && r.dataset.group !== on.dataset.group; });
  $$('.year').forEach(y => { y.hidden = !y.querySelector('li[data-group]:not([hidden])'); });
  $$('.quiet').forEach(q => { q.hidden = !!on; });
  const seen = rows.filter(r => !r.hidden), days = seen.map(r => r.dataset.date).sort();
  put(f.count, `${seen.length} ${on ? on.querySelector('span').textContent + ' ' : ''}post${seen.length === 1 ? '' : 's'}`);
  put(f.range, days.length > 1 ? `${days[0]} – ${days.at(-1)}` : days[0]);
  put(f.words, seen.reduce((s, r) => s + +r.dataset.size, 0).toLocaleString('en-US'));
  first = false;
}
keys.forEach(k => {
  k.setAttribute('role', 'button');
  k.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const off = k.getAttribute('aria-pressed') === 'true';
    history.replaceState(null, '', off ? location.pathname : '#' + nameOf(k));
    apply();
  });
  k.addEventListener('keydown', e => { if (e.key === ' ') { e.preventDefault(); if (!e.repeat) k.click(); } });
});
addEventListener('hashchange', () => {
  if (location.hash === '#main') return; // the skip link, not a filter
  apply(); scrollTo(0, 0);
  keys.find(k => k.getAttribute('aria-pressed') === 'true')?.focus({ preventScroll: true });
});
apply(); intro();

/* the longest silence is where the bird sleeps */
const nest = $$('.quiet .fallow').sort((a, b) => b.dataset.n - a.dataset.n)[0];
if (nest) {
  const bird = new Bird(nest, 2); bird.face = -1; bird.place(120, 0); bird.sleep(); // the ground may be hidden by a filter now, so nothing is measured
  bird.stir = () => { bird.calmSince = performance.now() - 21000; if (bird.clip === 'sleep') bird.rest(); }; // it goes back to sleep soon
}
