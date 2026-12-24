import { Bird, still } from './sprite.js';
import { screenPicture } from './picture.js';
import { intro } from './board.js';
import './comments.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const EYE = 96; // where the reader is taken to be: just under the top of the window, where links land
const prose = $('.prose'), rail = $('.rail'), inner = $('.rail .in'), scrub = $('.scrub');

/* images: zoom, and an honest placeholder when a host is gone. The page shows a light copy; the zoom starts with it and goes on to the original */
const zoom = $('.zoom'); let from;
$$('.prose img, .intro img').forEach(img => {
  const lost = () => { const d = document.createElement('span'); d.className = 'lost'; d.lang = 'en'; d.textContent = 'This image is gone'; img.replaceWith(d); };
  if (img.complete && !img.naturalWidth) lost(); else img.addEventListener('error', lost);
  if (!img.closest('a')) {
    const open = () => { const big = $('img', zoom), { full } = img.dataset; big.src = img.currentSrc || img.src; big.alt = img.alt; big.style.cssText = img.style.cssText; zoom.setAttribute('aria-label', img.alt || 'Image'); zoom.showModal(); from = img;
      if (full) { const o = new Image(); o.src = full; o.decode().then(() => { if (from === img) big.src = o.src; }, () => {}); } };
    img.tabIndex = 0; img.lang = 'en'; img.setAttribute('role', 'button'); img.setAttribute('aria-label', 'Enlarge image' + (img.alt ? ': ' + img.alt : ''));
    img.addEventListener('click', open);
    img.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  }
});
zoom.addEventListener('click', () => zoom.close());
zoom.addEventListener('close', () => from?.focus({ preventScroll: true }));
if ($$('.scroll').length) requestAnimationFrame(() => $$('.scroll').forEach(s => { if (s.scrollWidth > s.clientWidth + 1) { s.tabIndex = 0; s.setAttribute('role', 'region'); s.setAttribute('aria-label', s.closest('.highlight') ? 'Code' : 'Table'); } }));

/* posts from X: the quote can be read as it is; close to the reader, X's own script turns it into the real post with its video */
const quotes = $$('.twitter-tweet').map(q => { const spot = document.createElement('div'); spot.className = 'tweet'; q.replaceWith(spot); spot.append(q); return [spot, q.cloneNode(true)]; });
if (quotes.length) {
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const fill = () => quotes.forEach(([spot, q]) => { const c = q.cloneNode(true); c.dataset.theme = dark.matches ? 'dark' : 'light'; c.dataset.dnt = 'true'; spot.replaceChildren(c); });
  const near = new IntersectionObserver(seen => { if (!seen.some(s => s.isIntersecting)) return; near.disconnect(); fill(); document.head.append(Object.assign(document.createElement('script'), { src: 'https://platform.twitter.com/widgets.js' })); }, { rootMargin: '1200px 0px' });
  // A post that grows above the reader must not push the text away. Browsers do this unevenly (Safari hardly), so it is done here instead.
  document.documentElement.style.overflowAnchor = 'none';
  const size = new Map(), grow = new ResizeObserver(all => all.forEach(({ target, contentRect: { height } }) => {
    const more = height - (size.get(target) ?? height); size.set(target, height);
    if (more && target.getBoundingClientRect().bottom - more < EYE) scrollBy({ top: more, behavior: 'instant' });
  }));
  quotes.forEach(([spot]) => { near.observe(spot); grow.observe(spot); });
  dark.addEventListener('change', () => { if (window.twttr?.widgets) { fill(); window.twttr.widgets.load(); } }); // it picks its colours once
}

/* the picture on the screen comes alive */
{ const box = $('.facts .pic'); screenPicture(box, { calm: 14 }).show(box.dataset.k, box.dataset.g); }
intro();

/* the rail: the whole essay as a line, its headings at their true distance, and the bird where you are */
const levels = $$('h1, h2, h3, h4', prose).map(h => +h.tagName[1]), topLevel = Math.min(...levels);
let marks = $$('h1, h2, h3, h4', prose).map(h => ({ el: h, label: h.textContent.trim(), sub: +h.tagName[1] > topLevel, id: h.id }));
if (!marks.length) { // no headings: name each part after its own first words
  marks = $$('hr', prose).map((hr, i) => {
    let n = hr.nextElementSibling; while (n && !n.textContent.trim()) n = n.nextElementSibling;
    if (!n) return null;
    n.id ||= `part-${i + 1}`;
    const words = n.textContent.trim();
    return { el: n, label: words.length > 13 ? words.slice(0, 12).replace(/[，。、：,\s]+$/, '') + '…' : words, id: n.id };
  }).filter(Boolean);
}
const long = $$('p, li, img, figure.highlight', prose).length >= 12, wide = matchMedia('(min-width: 1181px)');
const span = (cls, tag = 'i') => Object.assign(document.createElement(tag), { className: cls });
let held = false, top0 = 0, tall = 1, H = 0, W = 0, here = null, links = [], bars = [], bird = null, built = null;

// Built once per layout; after that only measured, so photos that finish loading never disturb the bird.
function build() {
  built = wide.matches; bird?.zzz?.remove(); bird?.halt(); bird?.remove(); at = null; here = null; links.placed = false;
  if (built) {
    rail.hidden = false;
    const pole = span('pole'); pole.append(document.createElement('i')); pole.addEventListener('click', e => jump((e.clientY - inner.getBoundingClientRect().top) / H));
    bars = marks.map(() => span('mark'));
    links = marks.map(m => { const a = document.createElement('a'); a.href = '#' + encodeURIComponent(m.id); a.textContent = a.title = m.label; a.lang = /[\u3400-\u9fff]/.test(m.label) ? 'zh-Hans' : 'en'; if (m.sub) a.className = 'sub'; return a; });
    inner.replaceChildren(pole, span('at'), ...bars, ...links);
  } else {
    const track = span('track', 'div'); track.append(document.createElement('i'));
    marks.filter(m => !m.sub).forEach(m => { const b = document.createElement('b'); track.append(b); m.tick = b; });
    scrub.replaceChildren(track);
  }
  bird = new Bird(built ? inner : scrub, 2); bird.rest();
}
function draw() {
  const r = prose.getBoundingClientRect(); top0 = r.top + scrollY; tall = r.height;
  marks.forEach(m => { m.y = (m.el.getBoundingClientRect().top - r.top) / tall; });
  if (!long) { scrub.remove(); return; }
  if (built !== wide.matches) build();
  if (built) { H = inner.clientHeight; bars.forEach((b, i) => { b.style.top = Math.round(marks[i].y * H) + 'px'; }); links.placed = false; }
  else { W = scrub.clientWidth - 48; marks.forEach(m => { if (m.tick) m.tick.style.left = Math.round(m.y * W) + 'px'; }); }
  follow();
}
const jump = p => scrollTo({ top: top0 + p * tall - EYE, behavior: 'instant' });

/* the bird follows the reading line: it rides along while the page moves, and settles when it stops */
let at = null, goal = 0, chase = 0, quiet = 0, tick = 0;
const put = v => { at = v; built ? bird.place(40, v) : bird.place(24 + v, 48); if (built) $('.at', inner).style.top = $('.pole i', inner).style.height = Math.round(v) + 'px'; };
function pursue() {
  const d = goal - at;
  if (Math.abs(d) < .6) { put(goal); chase = 0; clearTimeout(quiet); quiet = setTimeout(() => { bird.play('land', 1, () => bird.rest()); }, 140); return; }
  if (!built) bird.turn(d < 0 ? -1 : 1);
  const gait = built || Math.abs(d) > 60 ? 'fly' : 'walk'; if (bird.clip !== gait) bird.play(gait);
  const now = performance.now(); put(at + d * (1 - .82 ** (Math.min(50, now - tick) / 16.7))); tick = now; // the same pace at 60 and 120 Hz
  chase = requestAnimationFrame(pursue);
}
function lead(v) {
  goal = v; bird.calmSince = performance.now(); clearTimeout(quiet);
  if (at === null) { put(v); return; }
  if (Math.abs(goal - at) < .6) return;
  if (bird.zzz) bird.rest();
  if (still()) put(v); else if (!chase) { tick = performance.now(); chase = requestAnimationFrame(pursue); }
}

// Labels never overlap. The one you are in stays level with the bird; the others make room around it.
const GAP = 24;
function place(cur) {
  const section = cur?.parent ?? null, all = marks.map((m, i) => ({ m, a: links[i] })), room = Math.floor(H / GAP);
  let shown = all.filter(({ m }) => !m.sub || m.parent === section);
  if (shown.length > room) { // a short window keeps the main labels and the nearest of the rest
    const k = marks.indexOf(cur), spare = Math.max(0, room - shown.filter(s => !s.m.sub).length);
    const near = new Set(shown.filter(s => s.m.sub).sort((a, b) => Math.abs(marks.indexOf(a.m) - k) - Math.abs(marks.indexOf(b.m) - k)).slice(0, spare));
    shown = shown.filter(s => !s.m.sub || near.has(s) || s.m === cur);
  }
  const on = new Set(shown.map(s => s.a)); links.forEach((a, i) => { a.hidden = bars[i].hidden = !on.has(a); });
  const y = shown.map(({ m }) => Math.round(m.y * H)), n = y.length, c = Math.max(0, shown.findIndex(s => s.m === cur));
  if (!n) return;
  y[c] = Math.max(10 + c * GAP, Math.min(H - 4 - (n - 1 - c) * GAP, y[c]));
  for (let i = c + 1; i < n; i++) y[i] = Math.max(y[i], y[i - 1] + GAP);
  let max = H - 4; for (let i = n - 1; i > c; i--) { y[i] = Math.min(y[i], max); max = y[i] - GAP; }
  for (let i = c - 1; i >= 0; i--) y[i] = Math.min(y[i], y[i + 1] - GAP);
  let min = 10; for (let i = 0; i < c; i++) { y[i] = Math.max(y[i], min); min = y[i] + GAP; }
  shown.forEach(({ a }, i) => { a.style.top = y[i] + 'px'; });
}
{ let p = null; for (const m of marks) { if (!m.sub) p = m; m.parent = p; } }

function follow() {
  if (!long) return;
  const line = scrollY + EYE, end = document.documentElement.scrollHeight - innerHeight;
  const p = scrollY >= end - 2 ? 1 : Math.max(0, Math.min(1, (line - top0) / tall));
  if (built) {
    lead(p * H);
    bars.forEach((b, i) => b.classList.toggle('past', marks[i].y <= p));
    let cur = null; for (const m of marks) if (m.y * tall <= p * tall + 4) cur = m; // 4px: headings can follow each other closely
    if (here !== cur || !links.placed) { here = cur; links.placed = true; place(cur); }
    links.forEach((a, i) => { const on = marks[i] === cur; a.classList.toggle('here', on); on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
  } else {
    $('.track i', scrub).style.width = p * 100 + '%'; lead(p * W);
    const past = line > top0 && scrollY + innerHeight < top0 + tall + 68;
    scrub.classList.toggle('off', !held && (!past || scrollY > last + 2 || (scrub.classList.contains('off') && scrollY > last - 2))); last = scrollY;
  }
}
let last = 0, waiting = 0;
const queue = () => { cancelAnimationFrame(waiting); waiting = requestAnimationFrame(draw); };
if (long) document.body.classList.add('railed');
draw();
addEventListener('scroll', follow, { passive: true });
addEventListener('resize', queue);
document.fonts?.ready.then(queue);
new ResizeObserver(queue).observe(prose);
if (scrub.isConnected) {
  const move = e => jump(Math.max(0, Math.min(1, (e.clientX - 24) / W)));
  let from = 0; // a flick up the page starts here too: only a clear sideways move takes hold of the bar
  const drop = () => { held = false; follow(); };
  scrub.addEventListener('pointerup', drop); scrub.addEventListener('pointercancel', drop);
  scrub.addEventListener('pointerdown', e => { from = e.clientX; });
  scrub.addEventListener('pointermove', e => {
    if (!held && e.buttons && Math.abs(e.clientX - from) > 8) { held = true; scrub.setPointerCapture(e.pointerId); }
    if (held) move(e);
  });
}
