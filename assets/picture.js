// The picture on a screen: a few frames in a loop, and a change arrives in dither order.
import { paint } from './pixels.js';
import pictures from './art/posts.js';
import glyphs from './art/glyphs.js';
import { still } from './sprite.js';
const N = pictures.w, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

// A post without a picture of its own shows the glyph of its category, in light grey.
function framesOf(k, group) {
  if (k !== null && Object.hasOwn(pictures.icons, k)) return pictures.icons[k];
  const g = glyphs.icons[group]?.[0]; if (!g) return null;
  const z = Math.floor(N / g.length), pad = '.'.repeat((N - z * g.length) / 2), none = '.'.repeat(N);
  const rows = g.flatMap(r => Array(z).fill(pad + [...r].map(c => (c === '.' ? '.' : 'l').repeat(z)).join('') + pad));
  return [[...Array(pad.length).fill(none), ...rows, ...Array(pad.length).fill(none)]];
}

/* `calm` lets the loop stop after that many beats, for pages where people read next to it */
export function screenPicture(box, { calm = Infinity } = {}) {
  const make = () => { const c = Object.assign(document.createElement('canvas'), { width: N, height: N }); return [c, c.getContext('2d')]; };
  const [c, ctx] = make(), [layer, next] = make();
  let frames = null, now, timer = 0, beat = 0;
  const draw = rows => { ctx.clearRect(0, 0, N, N); if (rows) paint(ctx, rows); };
  const loop = () => {
    clearInterval(timer); let i = 0;
    if (frames?.length > 1) timer = setInterval(() => {
      if (still() || document.hidden) return;
      draw(frames[++i % frames.length]); if (i >= calm && i % frames.length === 0) clearInterval(timer);
    }, 360);
  };
  if (calm < Infinity) box.addEventListener('pointerenter', loop);
  return {
    show(k, group) {
      const first = now === undefined; if (k === now) return;
      now = k; frames = framesOf(k, group); cancelAnimationFrame(beat); clearInterval(timer);
      if (first || still()) { draw(frames?.[0]); if (first) box.replaceChildren(c); loop(); return; } // the page already shows it: no flicker
      next.clearRect(0, 0, N, N); if (frames) paint(next, frames[0]);
      const t0 = performance.now(); let done = 0;
      const step = t => {
        const upto = Math.min(16, Math.floor((t - t0) / 14)); // 16 levels in about a quarter of a second
        for (; done < upto; done++) for (let i = 0; i < 16; i++) if (BAYER[i] === done) for (let y = i >> 2; y < N; y += 4) for (let x = i & 3; x < N; x += 4) { ctx.clearRect(x, y, 1, 1); ctx.drawImage(layer, x, y, 1, 1, x, y, 1, 1); }
        if (done < 16) beat = requestAnimationFrame(step); else loop();
      };
      beat = requestAnimationFrame(step);
    },
  };
}
