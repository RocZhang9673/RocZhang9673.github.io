import { Bird, still } from './sprite.js';
import { roll, turnTo } from './board.js';
import './comments.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];

/* one person, two names: the board shows the first, then turns to the second. Pointing at it turns it again. */
const who = $('.who'), names = who.dataset.names.split('|'); let on = names.length - 1, turning = false;
async function other() { if (turning) return; turning = true; on = (on + 1) % names.length; await turnTo(who, names[on], { turns: 6, spread: 30, longest: 400 }); turning = false; }
(async () => {
  await Promise.race([document.fonts?.ready, new Promise(r => setTimeout(r, 700))]);
  if (still()) return;
  who.textContent = names[on = 0]; turning = true; await roll(who); await new Promise(r => setTimeout(r, 1100)); turning = false;
  if (on === 0) other();
})();
who.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') other(); }); who.addEventListener('click', other);

/* the working years arrive line by line when the board comes into view */
const board = $('.board'), cells = $$('.board tr').slice(1).map(tr => [...tr.querySelectorAll('[data-turn]')]);
const all = cells.flat(), hide = !still(); if (hide) all.forEach(c => c.classList.add('wait'));
new IntersectionObserver((seen, watch) => {
  if (!seen.some(s => s.isIntersecting)) return; watch.disconnect();
  cells.forEach((row, n) => row.forEach((c, i) => { c.classList.remove('wait'); roll(c, { turns: 5, step: 46, spread: 16, longest: 260, delay: n * 170 + i * 60 }); }));
}, { threshold: .35 }).observe(board);

/* a bird on the signboard, as in every old station */
const bird = new Bird($('.route'), 2); bird.face = -1;
const perch = () => { bird.halt(); bird.place($('.route').clientWidth - 72, 0); bird.rest(); };
perch(); addEventListener('resize', perch); document.addEventListener('pointermove', () => bird.stir(), { passive: true });

/* videos load only when somebody wants to see one */
$$('[data-video]').forEach(a => a.addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault();
  const v = Object.assign(document.createElement('iframe'), { src: `https://www.youtube-nocookie.com/embed/${a.dataset.video}?autoplay=1`, title: a.getAttribute('aria-label').replace('Play the ', ''), allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen' });
  a.replaceWith(v); v.focus({ preventScroll: true }); v.scrollIntoView({ block: 'nearest' });
}));
$$('.shot img').forEach(img => { const lost = () => img.closest('.shot').classList.add('bare'); if (img.complete && !img.naturalWidth) lost(); else img.addEventListener('error', lost); });
