// Pixel art as text: one character per pixel, one string per row. Used at build time and in the browser.
export const PALETTE = {
  k: '#231f20', d: '#55595c', g: '#979fa5', l: '#d1d3d5', w: '#ffffff', c: '#fff1d6',
  R: '#8f2600', r: '#c43a00', o: '#ff5000', a: '#ff8a4c', p: '#ffb088', P: '#d9814f',
  Y: '#d98a00', y: '#ffc21a', z: '#ffe48a', U: '#1c46b8', u: '#2f6bff', s: '#8cc8ff',
  N: '#12703e', n: '#1fa35b', m: '#9be0b0', T: '#5a2e1a', t: '#8a4b2a', b: '#c08457', I: '#d9587a', i: '#ff9eb0',
};
// Rows -> SVG markup, one path per colour, runs merged. `ink` pixels can follow the text colour.
export function paths(rows, auto = false) {
  const by = {};
  rows.forEach((row, y) => { for (let x = 0; x < row.length;) { const c = row[x]; let n = 1; while (row[x + n] === c) n++; if (c !== '.') (by[c] ??= []).push(`M${x} ${y}h${n}v1h-${n}z`); x += n; } });
  return Object.entries(by).map(([c, d]) => `<path fill="${auto && c === 'k' ? 'currentColor' : PALETTE[c]}" d="${d.join('')}"/>`).join('');
}
export const svg = (rows, { cls = 'px', auto = false } = {}) =>
  `<svg class="${cls}" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true">${paths(rows, auto)}</svg>`;
export function paint(ctx, rows, x = 0, y = 0) {
  rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] !== '.') { ctx.fillStyle = PALETTE[row[i]]; ctx.fillRect(x + i, y + j, 1, 1); } });
}
