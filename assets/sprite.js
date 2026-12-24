// Small actors drawn from text pixels. Nothing here runs a loop while it is not needed.
import { paint } from './pixels.js';
import scenery from './art/scenery.js';
import birdArt from './art/bird.js';

/* Safari's engine can run scripts before the stylesheet has arrived. Everything here measures the page, so wait for it. */
while (!getComputedStyle(document.documentElement).getPropertyValue('--gut')) await new Promise(r => setTimeout(r, 16));

/* motion: off when the system asks for less of it, or when the reader switches it off in the footer */
const less = matchMedia('(prefers-reduced-motion: reduce)');
let off = false; try { off = localStorage.getItem('motion') === 'off'; } catch {}
const live = new Set();
export const still = () => off || less.matches;
const mark = () => document.documentElement.classList.toggle('still', still()); mark();
less.addEventListener('change', mark);
addEventListener('pagereveal', e => still() && e.viewTransition?.skipTransition());
const button = document.querySelector('#motion');
if (button && !less.matches) {
  const show = () => { button.setAttribute('aria-pressed', !off); button.lastElementChild.textContent = off ? 'off' : 'on'; };
  button.hidden = false; show();
  button.addEventListener('click', () => { off = !off; try { localStorage.setItem('motion', off ? 'off' : 'on'); } catch {} mark(); show(); live.forEach(s => s.wake()); });
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) live.forEach(s => s.wake()); });

/* Texts and photos end at fractions of a pixel, and pixel edges below them would blur. Blocks get whole heights. */
const blocks = document.querySelectorAll('.lead, .sheet, .ends, .part, .latest article, .more, .apps > li, .year > ol > li, .quiet');
let due = 0;
const level = () => { due = 0; blocks.forEach(b => { b.style.minHeight = ''; }); const h = [...blocks].map(b => b.getBoundingClientRect().height); blocks.forEach((b, i) => { b.style.minHeight = Math.ceil(h[i] - .01) + 'px'; }); };
const again = () => { due ||= requestAnimationFrame(level); };
level(); addEventListener('resize', again); document.fonts?.ready.then(again);
for (const type of ['load', 'error', 'toggle']) document.addEventListener(type, again, true);

const framesOf = (art, name) => { const c = art.clips?.[name]; return c ? { fps: c.fps, frames: c.frames } : { fps: 2, frames: art.icons[name] }; };

export class Sprite {
  constructor(host, art, scale, cls = 'bit') {
    this.art = art; this.s = scale; this.face = 1; this.x = this.y = 0;
    this.el = Object.assign(document.createElement('canvas'), { width: art.w, height: art.h, className: cls });
    this.el.style.width = art.w * scale + 'px'; this.el.style.height = art.h * scale + 'px';
    this.el.setAttribute('aria-hidden', 'true');
    this.ctx = this.el.getContext('2d'); host.append(this.el); live.add(this);
  }
  draw(rows) {
    const { ctx, art } = this; ctx.clearRect(0, 0, art.w, art.h); ctx.save();
    if (this.face < 0) { ctx.translate(art.w, 0); ctx.scale(-1, 1); }
    paint(ctx, rows); ctx.restore();
  }
  // Play a clip `times` over (forever by default), then call `then`.
  play(name, times = Infinity, then) {
    clearTimeout(this.timer); this.clip = name; this.again = () => this.play(name, times, then);
    const { fps, frames } = framesOf(this.art, name); let i = 0;
    const tick = () => {
      if (i >= frames.length * times) return then?.();
      this.draw(frames[i++ % frames.length]);
      if (still() || document.hidden) return; // wake() starts it again
      if (frames.length > 1 || times < Infinity) this.timer = setTimeout(tick, 1000 / fps);
    };
    tick();
  }
  wake() { this.again?.(); }
  place(x, y) { this.x = x; this.y = y; this.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`; }
  remove() { clearTimeout(this.timer); live.delete(this); this.el.remove(); }
}

/* the bird. x, y is the point it stands on. */
const stand = birdArt.clips.idle.frames[0];
const groundRow = stand.findLastIndex(r => /[^.]/.test(r));
const feet = [...stand[groundRow]].flatMap((c, i) => c === '.' ? [] : [i]);
const footX = (feet[0] + feet.at(-1) + 1) / 2, footY = groundRow + 1;
const ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
const SLEEPY = 25000;

export class Bird extends Sprite {
  constructor(host, scale = 2) {
    super(host, birdArt, scale, 'bird'); this.host = host; this.calmSince = performance.now();
    this.el.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); this.cheer(); });
  }
  place(x, y) {
    this.x = x; this.y = y; const s = this.s, fx = this.face > 0 ? footX : this.art.w - footX;
    this.el.style.transform = `translate(${Math.round(x - fx * s)}px, ${Math.round(y - footY * s)}px)`;
  }
  turn(face) { if (face !== this.face) { this.face = face; this.place(this.x, this.y); } }
  // Standing about: mostly still, now and then a small thing, and asleep when nobody does anything.
  rest() {
    this.zzz?.remove(); this.zzz = null; this.busy = false;
    const next = () => {
      if (performance.now() - this.calmSince > SLEEPY) return this.sleep();
      const r = Math.random(), act = r < .55 ? 'blink' : r < .8 ? 'look' : 'peck';
      this.play('idle', 1 + Math.floor(Math.random() * 3), () => this.play(act, act === 'peck' ? 2 : 1, next));
    };
    next();
  }
  sleep() {
    if (this.face > 0 && this.x + scenery.w * this.s > this.host.offsetWidth) this.turn(-1); // the Zs need room to rise
    this.busy = false; this.play('sleep'); this.zzz?.remove();
    this.zzz = new Sprite(this.host, scenery, this.s); this.zzz.place(this.x + (this.face > 0 ? 0 : -scenery.w * this.s), this.y - footY * this.s * .7 - scenery.h * this.s * .7);
    this.zzz.play('zzz');
  }
  stir() { const was = this.clip === 'sleep'; this.calmSince = performance.now(); if (was) this.rest(); }
  cheer() {
    if (this.busy) return; this.stir(); this.busy = true;
    const heart = new Sprite(this.host, scenery, this.s); heart.place(this.x - scenery.w * this.s / 2, this.y - footY * this.s - scenery.h * this.s * .8); heart.play('heart');
    setTimeout(() => { heart.remove(); if (still()) this.rest(); }, 1100);
    if (!still()) this.play('cheer', 2, () => this.rest());
  }
  halt() { cancelAnimationFrame(this.raf); this.air = false; this.drop?.(); this.drop = null; }
  /* Hop to a neighbour, fly to anything further. `over` is the highest thing in between.
     Resolves on arrival, also when something else sends the bird away first. */
  go(x, y, { over = y, ms, on } = {}) {
    const flying = this.air; this.halt(); this.calmSince = performance.now(); this.zzz?.remove(); this.zzz = null; this.busy = true;
    const x0 = this.x, y0 = this.y, dx = x - x0, dist = Math.abs(dx);
    if (still()) { this.place(x, y); this.rest(); return Promise.resolve(); }
    if (dist > 1) this.turn(dx < 0 ? -1 : 1);
    const fly = flying || dist > 110 || !!ms, T = ms ?? (fly ? Math.min(1300, 420 + dist * .9) : 340);
    const top = Math.max(footY * this.s + 2, Math.min(y0, y, over) - (fly ? 26 : 20)), hop = birdArt.clips.hop.frames, air = Math.max(1, hop.length - 3); // crouch, frames in the air, then two to land with
    if (fly) this.play('fly'); else clearTimeout(this.timer);
    return new Promise(done => {
      this.drop = done;
      const t0 = performance.now(); this.air = fly;
      const step = now => {
        const t = Math.min(1, (now - t0) / T); on?.(t);
        if (fly) {
          const e = ease(t), h = t < .3 ? y0 + (top - y0) * ease(t / .3) : t > .7 ? top + (y - top) * ease((t - .7) / .3) : top;
          this.place(x0 + dx * e, h);
        } else {
          const c = 2 * top - (y0 + y) / 2, u = Math.max(0, (t - .18) / .82); // crouch first
          this.draw(hop[t < .18 ? 0 : hop.length < 6 ? (u < .5 ? 1 : 2) : 1 + Math.min(air - 1, Math.floor(u * air))]);
          this.place(x0 + dx * u, (1 - u) ** 2 * y0 + 2 * u * (1 - u) * c + u * u * y);
        }
        if (t < 1) { this.raf = requestAnimationFrame(step); return; }
        this.place(x, y); this.air = false; this.drop = null; done();
        if (fly || hop.length < 6) this.play('land', 1, () => this.rest());
        else { this.draw(hop.at(-2)); this.timer = setTimeout(() => { this.draw(hop.at(-1)); this.timer = setTimeout(() => this.rest(), 90); }, 90); }
      };
      this.raf = requestAnimationFrame(step);
    });
  }
}
