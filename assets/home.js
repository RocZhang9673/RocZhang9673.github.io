import { Bird, Sprite, still } from './sprite.js';
import { screenPicture } from './picture.js';
import { intro, turnTo } from './board.js';
import { svg } from './pixels.js';
import pictures from './art/posts.js';
import scenery from './art/scenery.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const posts = JSON.parse($('#posts').textContent), last = posts.length - 1;
const land = $('.land'), view = $('.view'), world = $('.world'), display = $('.display'), go = $('.bar .go'), walkKey = $('#walk');
const f = Object.fromEntries($$('[data-f]').map(e => [e.dataset.f, e]));
const cols = []; $$('.col').forEach(c => { cols[+c.dataset.i] = c; });
const years = Object.fromEntries($$('.yr').map(e => [e.dataset.y, e]));
const picture = screenPicture($('.pic', display));
let loaded = -1, only = null, tour = 0;

/* where things are, in the land's own pixels */
const FLOOR = parseInt(getComputedStyle(land).getPropertyValue('--floor'));
const ground = () => world.offsetHeight - FLOOR;
const within = e => { let x = 0; for (let n = e; n && n !== world; n = n.offsetParent) x += n.offsetLeft; return x; };
const heightOf = i => cols[i].classList.contains('off') ? 8 : parseInt(cols[i].style.getPropertyValue('--h'));
const spot = i => ({ x: Math.round(within(cols[i]) + cols[i].offsetWidth / 2), y: ground() - heightOf(i) });
const highest = (a, b) => Math.min(...cols.slice(Math.min(a, b), Math.max(a, b) + 1).map((_, k) => spot(Math.min(a, b) + k).y));
const listed = () => posts.map((_, i) => i).filter(i => !only || posts[i].g === only);

const bird = new Bird(world, 2);

/* the screen is a departures board: what changes, turns over */
const label = { turns: 3, step: 40 };
const dark = () => Object.values(years).forEach(y => y.classList.remove('now'));
function show(i, turning = true) {
  const p = posts[i], put = (e, html, how) => { if (turning) turnTo(e, html, how); else e.innerHTML = html; };
  cols.forEach((c, n) => c.classList.toggle('now', n === i)); dark(); years[p.y].classList.add('now');
  f.t.classList.remove('year'); f.t.classList.toggle('long', p.z); put(f.t, p.t); // escaped at build time, like everything in here
  put(f.d, p.d, label); put(f.c, p.c, label); put(f.n, p.n, label);
  f.o.textContent = p.o; f.o.lang = /[\u3400-\u9fff]/.test(p.o) ? 'zh-Hans' : 'en';
  go.href = display.href = p.h; go.removeAttribute('aria-disabled'); picture.show(p.k, p.g); fit();
}
// a long title leaves room for one line of the opening
function fit() {
  const box = $('.words').getBoundingClientRect(), L = parseFloat(getComputedStyle(f.o).lineHeight);
  const end = box.height ? box.bottom : display.getBoundingClientRect().bottom - 8; // on phones the words have no box of their own
  f.o.style.webkitLineClamp = Math.max(1, Math.min(2, Math.floor((end - f.o.getBoundingClientRect().top + 2) / L)));
}
function showSilent(y) { // nothing was written: an empty screen, only the years go by
  if (!f.t.classList.contains('year')) { f.t.classList.add('year'); f.d.textContent = f.c.textContent = f.n.textContent = ''; f.o.textContent = 'No posts'; f.o.lang = 'en'; picture.show(null); }
  turnTo(f.t, String(y)); dark(); years[y].classList.add('now');
  go.removeAttribute('href'); display.removeAttribute('href'); go.setAttribute('aria-disabled', 'true');
}
function load(i) {
  if (i === loaded) { bird.stir(); return; }
  const from = Math.max(0, loaded); show(i); loaded = i; keep();
  const { x, y } = spot(i); bird.go(x, y, { over: highest(from, i) });
}
const keep = () => history.replaceState({ only, loaded }, ''); // so that coming back finds the page as it was

/* the view: opens at the recent end, and says so when there is more to either side */
const edges = () => {
  const max = view.scrollWidth - view.clientWidth, more = max > 1;
  land.classList.toggle('more-old', more && view.scrollLeft > 4); land.classList.toggle('more-new', more && view.scrollLeft < max - 4);
  more ? view.setAttribute('tabindex', '0') : view.removeAttribute('tabindex');
};
const slide = d => view.scrollBy({ left: d * view.clientWidth * .8, behavior: still() ? 'auto' : 'smooth' });
$('.edge.old').addEventListener('click', () => slide(-1)); $('.edge.new').addEventListener('click', () => slide(1));
view.addEventListener('scroll', edges, { passive: true });
const follow = (x, smooth = true) => view.scrollTo({ left: x - view.clientWidth / 2, behavior: smooth && !still() ? 'smooth' : 'auto' });

/* clouds hang over the years in which nothing was written */
const clouds = $$('.yr.none').map((e, i) => { const c = new Sprite(world, scenery, 2, 'bit drift'); c.play(i % 2 ? 'cloud2' : 'cloud1'); return { c, e, i }; });
function settle() {
  if (tour) stop();
  clouds.forEach(({ c, e, i }) => c.place(within(e) + 20 - scenery.w, 26 + i % 2 * 34));
  bird.halt(); const { x, y } = spot(loaded); bird.place(x, y); bird.rest(); follow(x, false); edges(); fit();
}

/* categories: the other columns sink into the ground */
const keys = $$('.switches .btn');
function choose(group) {
  only = group;
  keys.forEach(k => k.setAttribute('aria-pressed', k.dataset.group === only));
  cols.forEach((c, i) => { const out = !!only && posts[i].g !== only; c.classList.toggle('off', out); c.inert = out; });
  name();
}
const name = () => {
  const list = listed(), key = keys.find(k => k.dataset.group === only);
  $('span', walkKey).innerHTML = tour ? 'Stop' : `Walk<i> through</i> ${only ? `${list.length} ${$('span', key).textContent} post${list.length > 1 ? 's' : ''}` : `${posts[last].y - posts[0].y} years`}`;
  walkKey.disabled = list.length < 2; walkKey.classList.toggle('on', !!tour);
};
keys.forEach(k => {
  k.setAttribute('role', 'button');
  k.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); if (tour) stop();
    choose(only === k.dataset.group ? null : k.dataset.group);
    const to = !only || posts[loaded].g === only ? loaded : listed().at(-1);
    if (to === loaded) { const { x, y } = spot(to); bird.go(x, y); keep(); } else load(to);
    if (only) follow(spot(to).x);
  });
  k.addEventListener('keydown', e => { if (e.key === ' ') { e.preventDefault(); if (!e.repeat) k.click(); } });
});

/* pointing at a column calls the bird to it, and its post stays on the screen */
cols.forEach((c, i) => {
  const call = () => { if (!tour) load(i); };
  // wait until the pointer rests, so crossing other columns on the way to the button changes nothing
  let aim;
  c.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') aim = setTimeout(call, 120); });
  c.addEventListener('pointerleave', () => clearTimeout(aim));
  // touch has no hover: the first tap calls the bird, a second tap (or the button) opens the post
  let touch = false;
  c.addEventListener('pointerdown', e => { touch = e.pointerType === 'touch'; });
  c.addEventListener('click', e => { if (touch && e.detail && i !== loaded) { e.preventDefault(); if (tour) stop(); load(i); } });
  c.addEventListener('focus', () => c.matches(':focus-visible') && call());
});
document.addEventListener('pointermove', () => bird.stir(), { passive: true });

/* the walk: every post in order, on foot; the silent years take a flight */
const STAY = 1300, YEAR = 800;
const wait = ms => new Promise(r => setTimeout(r, ms));
async function start() {
  const me = tour = performance.now(), list = listed(); name();
  land.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' });
  for (const [n, i] of list.entries()) {
    const gap = n ? posts[i].y - posts[list[n - 1]].y - 1 : 0, from = loaded, to = spot(i);
    if (gap > 0) {
      cols[from].classList.remove('now');
      let y = 0; const pass = t => { const now = posts[from].y + Math.min(gap, Math.floor(t * (gap + 1)) + 1); if (now !== y) showSilent(y = now); };
      if (still()) for (let k = 0; k < gap; k++) { pass(k / (gap + 1)); await wait(YEAR); if (tour !== me) return; }
      follow(still() ? to.x : bird.x);
      await bird.go(to.x, to.y, { over: highest(from, i), ms: YEAR * (gap + 1), on: t => { if (tour === me) { pass(t); follow(bird.x, false); } } });
    } else if (i !== from) { follow(to.x); await bird.go(to.x, to.y, { over: highest(from, i) }); }
    if (tour !== me) return;
    show(i); loaded = i;
    await wait(STAY); if (tour !== me) return;
  }
  stop(); bird.cheer();
}
function stop() {
  tour = 0; name(); show(loaded); keep();
  const { x, y } = spot(loaded); if (bird.x !== x || bird.y !== y) bird.go(x, y);
  follow(x);
}
walkKey.addEventListener('click', () => tour ? stop() : start());
addEventListener('keydown', e => e.key === 'Escape' && tour && stop());
document.addEventListener('visibilitychange', () => document.hidden && tour && stop());

/* a cover that does not load gives way to the picture of its post */
$$('.thumb img').forEach(img => {
  const lost = () => { const a = img.parentElement, p = posts.find(p => p.h === a.getAttribute('href')); if (!p?.k) return a.remove(); a.className = 'stamp'; a.innerHTML = svg(pictures.icons[p.k][0]); };
  if (img.complete && !img.naturalWidth) lost(); else img.addEventListener('error', lost);
});

/* begin, or go on where the reader left */
const was = history.state;
choose(keys.some(k => k.dataset.group === was?.only) ? was.only : null);
loaded = listed().includes(was?.loaded) ? was.loaded : listed().at(-1); show(loaded, false);
settle(); intro();
let wide = view.clientWidth;
new ResizeObserver(() => { if (view.clientWidth !== wide) { wide = view.clientWidth; settle(); } }).observe(view);
document.fonts?.ready.then(() => tour || settle());
