// The departures board. Every character sits in its own window and turns through others until it is right.
// The real text stays in the page (selectable, readable, correctly spaced); the reels lie exactly over it
// for about a second and are then thrown away. Their characters are drawn by the stylesheet (data-c), so that
// nothing that reads the page meanwhile, like a search engine, takes them for the title.
const UP = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', SETS = [UP, UP.toLowerCase(), '0123456789'];
export const HAN = '跨越大二下一我的设计学习之旅适配指南故事三笔记四中模式'; // from the titles themselves; build.mjs adds them to the title font
const isHan = c => /[\u3400-\u9fff]/.test(c);
// A real board turns through its characters in order, so R is reached by way of O, P, Q.
function before(ch, back, seed) {
  for (const set of SETS) { const at = set.indexOf(ch); if (at >= 0) return set[(at - back + set.length * 4) % set.length]; }
  return isHan(ch) ? [...HAN][(seed * 7 + back * 5) % HAN.length] : '';
}
const running = new WeakMap();
const still = () => document.documentElement.classList.contains('still');

/* where every character stands: its box across, and the line it is on */
function lettersOf(el) {
  const box = el.getBoundingClientRect(), cs = getComputedStyle(el), L = parseFloat(cs.lineHeight);
  const top = box.top + parseFloat(cs.paddingTop) + parseFloat(cs.borderTopWidth), out = [];
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), r = document.createRange();
  while (walk.nextNode()) {
    const n = walk.currentNode; let i = 0;
    for (const ch of n.data) {
      r.setStart(n, i); r.setEnd(n, i += ch.length);
      const b = r.getClientRects()[0];
      if (b?.width && ch.trim()) out.push({ ch, x: b.left - box.left, w: b.width, y: top - box.top + Math.floor((b.top + b.height / 2 - top) / L) * L });
    }
  }
  return { out, L, cs };
}

/* roll(el): from an empty board to the text. With `from`, only the characters that differ turn over. */
export function roll(el, { from = '', turns = 7, step = 52, spread = 34, longest = 700, delay = 0 } = {}) {
  running.get(el)?.();
  el.classList.add('set');
  if (still() || document.hidden) return Promise.resolve();
  const { out, L, cs } = lettersOf(el), old = [...from].filter(c => c.trim()), P = L * 1.35;
  if (!out.length) return Promise.resolve();
  const reels = document.createElement('span'); reels.className = 'reels'; reels.setAttribute('aria-hidden', 'true');
  reels.style.color = cs.color;
  const gap = Math.min(spread, longest / out.length), waits = [], ease = 'cubic-bezier(.45,0,.2,1)';
  out.forEach(({ ch, x, y, w }, i) => {
    const was = old[i] ?? '', cell = document.createElement('i');
    if ('（《「『【〈'.includes(ch)) cell.className = 'right'; // the browser trims the empty half in front of an opening bracket
    cell.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${L}px;line-height:${L}px`; reels.append(cell);
    if (was === ch) { const b = document.createElement('b'); b.dataset.c = ch; cell.append(b); return; }
    const n = Math.max(2, turns - 1 + (i * 5 + 3) % 4), reel = document.createElement('span');
    for (let j = 0; j <= n; j++) { const b = document.createElement('b'); b.dataset.c = j === n ? ch : j ? before(ch, n - j, i) : was; b.style.top = -j * P + 'px'; reel.append(b); }
    cell.append(reel);
    // each turn is a small push and a stop; the last ones take longer, as if the motor lets go
    const times = Array.from({ length: n }, (_, j) => step * (j > n - 3 ? 1.35 + (j - n + 3) * .5 : 1)), total = times.reduce((a, b) => a + b, 0);
    let at = 0;
    const frames = [{ transform: 'translateY(0)', offset: 0, easing: ease }, ...times.map((t, j) => ({ transform: `translateY(${(j + 1) * P}px)`, offset: Math.min(1, (at += t) / total), easing: ease }))];
    waits.push(reel.animate(frames, { duration: total, delay: delay + i * gap, fill: 'both' }).finished.catch(() => {}));
  });
  const place = cs.position === 'static'; if (place) el.style.position = 'relative';
  el.append(reels); el.classList.add('rolling');
  return new Promise(over => {
    const end = () => {
      if (running.get(el) !== end) return;
      running.delete(el); reels.remove(); el.classList.remove('rolling'); if (place) el.style.position = '';
      removeEventListener('resize', end); over();
    };
    running.set(el, end); addEventListener('resize', end);
    Promise.all(waits).then(() => setTimeout(end, 60));
    setTimeout(end, delay + 3500); // a covered window stops animations, and the title must not stay blank
  });
}

/* change a text the way a board does */
export function turnTo(el, html, options) {
  running.get(el)?.();
  const from = el.textContent; el.innerHTML = html;
  if (from === el.textContent) { el.classList.add('set'); return Promise.resolve(); }
  return roll(el, { from, turns: 4, step: 44, spread: 14, longest: 220, ...options });
}

/* titles that roll in when the page opens. Type first, so nothing shifts under the reels. */
const KINDS = { sign: { turns: 9, step: 58, spread: 46, longest: 760 } };
export async function intro() {
  await Promise.race([document.fonts?.ready, new Promise(r => setTimeout(r, 700))]);
  return Promise.all([...document.querySelectorAll('[data-roll]:not(.set)')].map(e => roll(e, KINDS[e.dataset.roll])));
}
