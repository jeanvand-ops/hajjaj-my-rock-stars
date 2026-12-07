/* Tissus marocains dessinés dans le navigateur (aucune image copiée).
   Chaque motif est un carreau raccordable de 1024 px : zellige, kilim, wax, monogramme détourné… */
const S = 1024;

function canvas() { const c = document.createElement("canvas"); c.width = c.height = S; return [c, c.getContext("2d")]; }

// grain de soie : fines lignes de trame + bruit léger, pour que le tissu ne fasse pas « vectoriel »
function weave(g, a = .05) {
  g.save();
  for (let y = 0; y < S; y += 3) { g.fillStyle = `rgba(255,255,255,${a * (y % 6 ? .6 : 1)})`; g.fillRect(0, y, S, 1); }
  for (let x = 0; x < S; x += 4) { g.fillStyle = `rgba(0,0,0,${a * .5})`; g.fillRect(x, 0, 1, S); }
  const img = g.getImageData(0, 0, S, S), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - .5) * 14; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(img, 0, 0);
  g.restore();
}
// dessine une forme à toutes ses positions raccordées (bords inclus)
function tiled(n, draw, offset = false) {
  const c = S / n;
  for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) {
    const ox = offset && (j & 1) ? c / 2 : 0;
    draw(i * c + ox, j * c, c, i, j);
  }
}
function star8(g, x, y, r, fill, stroke, lw) {
  g.beginPath();
  for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8 - Math.PI / 2, rr = k % 2 ? r * .62 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}
function rubElHizb(g, x, y, r, fill, stroke, lw) {        // deux carrés croisés : l'étoile du zellige
  for (const rot of [0, Math.PI / 4]) {
    g.beginPath();
    for (let k = 0; k < 4; k++) { const a = rot + k * Math.PI / 2 + Math.PI / 4; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    g.closePath(); g.fillStyle = fill; g.fill(); if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
  }
}

export function zellige(bg, c1, c2, line, n = 4) {
  const [cv, g] = canvas();
  g.fillStyle = bg; g.fillRect(0, 0, S, S);
  tiled(n, (x, y, c) => {
    g.strokeStyle = line; g.lineWidth = c * .018;
    g.beginPath(); g.moveTo(x, y + c / 2); g.lineTo(x + c / 2, y); g.lineTo(x + c, y + c / 2); g.lineTo(x + c / 2, y + c); g.closePath(); g.stroke();
    rubElHizb(g, x + c / 2, y + c / 2, c * .34, c1, line, c * .016);
    star8(g, x + c / 2, y + c / 2, c * .17, c2, line, c * .01);
    rubElHizb(g, x, y, c * .16, c2, line, c * .012);
    g.fillStyle = line; g.beginPath(); g.arc(x, y, c * .04, 0, 7); g.fill();
  });
  weave(g); return cv;
}
export function kilim(cols, line) {
  const [cv, g] = canvas();
  const bands = cols.length, h = S / bands;
  cols.forEach((col, b) => {
    g.fillStyle = col; g.fillRect(0, b * h, S, h);
    const m = 8, w = S / m, alt = cols[(b + 2) % bands], alt2 = cols[(b + 1) % bands];
    for (let i = -1; i <= m; i++) {
      const cx = i * w + w / 2, cy = b * h + h / 2;
      for (let k = 0; k < 3; k++) {
        const s = (1 - k * .3);
        g.beginPath(); g.moveTo(cx, cy - h * .42 * s); g.lineTo(cx + w * .42 * s, cy); g.lineTo(cx, cy + h * .42 * s); g.lineTo(cx - w * .42 * s, cy); g.closePath();
        g.fillStyle = k % 2 ? alt2 : alt; g.fill();
      }
      g.fillStyle = line; g.fillRect(cx - 3, cy - 3, 6, 6);
    }
    // dents de scie entre les bandes
    g.fillStyle = line;
    for (let x = 0; x < S; x += 32) { g.beginPath(); g.moveTo(x, b * h); g.lineTo(x + 16, b * h + 14); g.lineTo(x + 32, b * h); g.fill(); }
  });
  weave(g, .045); return cv;
}
export function wax(bg, ring, dot, n = 6) {
  const [cv, g] = canvas();
  g.fillStyle = bg; g.fillRect(0, 0, S, S);
  tiled(n, (x, y, c) => {
    const cx = x + c / 2, cy = y + c / 2;
    g.fillStyle = ring; g.beginPath(); g.arc(cx, cy, c * .36, 0, 7); g.fill();
    g.fillStyle = bg; g.beginPath(); g.arc(cx, cy, c * .26, 0, 7); g.fill();
    g.fillStyle = dot; g.beginPath(); g.arc(cx, cy, c * .17, 0, 7); g.fill();
    g.fillStyle = ring; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.beginPath(); g.arc(cx + Math.cos(a) * c * .44, cy + Math.sin(a) * c * .44, c * .035, 0, 7); g.fill(); }
  }, true);
  weave(g, .04); return cv;
}
export function monogram(bg, ink, accent) {
  // détournement d'un monogramme de luxe : « HH » et une fleur à quatre pétales, tout inventé
  const [cv, g] = canvas();
  g.fillStyle = bg; g.fillRect(0, 0, S, S);
  const n = 4;
  tiled(n, (x, y, c, i, j) => {
    const cx = x + c / 2, cy = y + c / 2;
    if ((i + j) & 1) {
      g.fillStyle = ink; g.font = `600 ${c * .36}px Georgia, serif`; g.textAlign = "center"; g.textBaseline = "middle";
      g.save(); g.translate(cx, cy); g.fillText("H", -c * .07, 0); g.rotate(Math.PI); g.globalAlpha = .9; g.fillText("H", -c * .07, 0); g.restore();
    } else {
      g.fillStyle = accent;
      for (let k = 0; k < 4; k++) { g.save(); g.translate(cx, cy); g.rotate(k * Math.PI / 2); g.beginPath(); g.ellipse(0, -c * .12, c * .06, c * .12, 0, 0, 7); g.fill(); g.restore(); }
      g.fillStyle = bg; g.beginPath(); g.arc(cx, cy, c * .04, 0, 7); g.fill();
    }
    star8(g, x, y, c * .06, ink);
  });
  weave(g, .05); return cv;
}
export function zigzag(bg, light, dark) {
  // la natte tissée rose du décor de Keziah Jones : chevrons serrés
  const [cv, g] = canvas();
  g.fillStyle = bg; g.fillRect(0, 0, S, S);
  const p = 96;
  for (let y = 0; y < S; y += p / 2) {
    g.strokeStyle = (y / (p / 2)) % 2 ? light : dark; g.lineWidth = 9;
    g.beginPath();
    for (let x = 0; x <= S; x += p / 2) g.lineTo(x, y + ((x / (p / 2)) % 2 ? p / 2.4 : 0));
    g.stroke();
  }
  g.globalAlpha = .18; g.fillStyle = dark;
  for (let x = 0; x < S; x += 128) g.fillRect(x, 0, 6, S);
  g.globalAlpha = 1; weave(g, .05); return cv;
}
export function gnawa() {
  // les couleurs des esprits de la lila : bleu, vert, noir, rouge, jaune, mauve
  const [cv, g] = canvas();
  const cols = ["#1f45d6", "#14915a", "#16110e", "#d8262c", "#ffc928", "#8e4fd0"];
  const w = S / 12;
  for (let i = 0; i < 12; i++) { g.fillStyle = cols[i % 6]; g.fillRect(i * w, 0, w, S); g.fillStyle = "rgba(255,240,215,.85)"; g.fillRect(i * w + w - 4, 0, 4, S); }
  g.globalAlpha = .9;
  for (let y = 0; y < S; y += 128) for (let i = 0; i < 12; i++) star8(g, i * w + w / 2, y + 64, w * .22, "rgba(255,240,215,.9)");
  g.globalAlpha = 1; weave(g, .05); return cv;
}

/* Carte de normales de la trame : fils fins en chaîne et en trame, pour que la lumière accroche le tissu */
/* La matière : une toile tissée (fils qui passent dessus/dessous) et un grain bouclé,
   en carte de hauteur. On en tire la carte de normales (relief) et un grain de couleur. */
let _H = null;
function weaveHeight() {
  if (_H) return _H;
  const N = 512, H = new Float32Array(N * N), C = 8;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const ix = Math.floor(x / C), iy = Math.floor(y / C), u = (x % C + .5) / C, v = (y % C + .5) / C;
    const warp = Math.sin(Math.PI * u), weft = Math.sin(Math.PI * v), top = (ix + iy) & 1;
    // le fil du dessus bombe au milieu de la case, celui du dessous plonge
    const hw = Math.sqrt(warp) * (top ? 1 : .55) * (.75 + .25 * Math.sin(Math.PI * v));
    const hf = Math.sqrt(weft) * (top ? .55 : 1) * (.75 + .25 * Math.sin(Math.PI * u));
    H[y * N + x] = Math.max(hw, hf) * .7;
  }
  // grain bouclé : petites boucles de fil en relief, semées au hasard (tuile raccord)
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) {
    const cx = rnd() * N, cy = rnd() * N, r = 1.2 + rnd() * 2.6, amp = .25 + rnd() * .55;
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const d2 = (dx * dx + dy * dy) / (r * r); if (d2 > 1) continue;
      const X = (Math.floor(cx) + dx + N) % N, Y = (Math.floor(cy) + dy + N) % N;
      H[Y * N + X] += amp * (1 - d2) * (1 - d2);
    }
  }
  let mx = 0; for (const h of H) mx = Math.max(mx, h);
  for (let i = 0; i < H.length; i++) H[i] /= mx;
  return (_H = { H, N });
}
export function threads() {
  const { H, N } = weaveHeight(), c = document.createElement("canvas"); c.width = c.height = N;
  const g = c.getContext("2d"), img = g.createImageData(N, N), k = 3.2;
  const at = (x, y) => H[((y + N) % N) * N + ((x + N) % N)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const nx = -(at(x + 1, y) - at(x - 1, y)) * k, ny = (at(x, y + 1) - at(x, y - 1)) * k, l = Math.hypot(nx, ny, 1), i = (y * N + x) * 4;
    img.data[i] = (nx / l * .5 + .5) * 255; img.data[i + 1] = (ny / l * .5 + .5) * 255; img.data[i + 2] = (1 / l * .5 + .5) * 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0); return c;
}
export function grain() {
  const { H, N } = weaveHeight(), c = document.createElement("canvas"); c.width = c.height = N;
  const g = c.getContext("2d"), img = g.createImageData(N, N);
  for (let i = 0; i < N * N; i++) { const v = H[i] * 255; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
  g.putImageData(img, 0, 0); return c;
}

/* La garde-robe du site */
export const FABRICS = {
  safran:   () => zellige("#f08a1c", "#ffd27a", "#c2272d", "#5a1f0c"),
  majorelle:() => zellige("#2346d8", "#f7c52c", "#ffffff", "#0e1a5a", 3),
  rose:     () => kilim(["#e8467c", "#ff9f1c", "#2346d8", "#f4e3c6", "#1a9a6a"], "#2a0f14"),
  monogram: () => monogram("#c88a4a", "#3b1d0d", "#f4e3c6"),
  keziah:   () => zigzag("#d92a66", "#ff9cc0", "#8e1240"),
  billie:   () => zellige("#1b3fc4", "#d8262c", "#ffffff", "#0b145a", 5),
  amadou:   () => kilim(["#1aa6b7", "#d8262c", "#ffffff", "#1a3fc0"], "#0b145a"),
  souad:    () => wax("#e8467c", "#7b2fb3", "#ffd23a"),
  alicia:   () => wax("#ff8a1c", "#14915a", "#ffffff", 5),
  caravane: () => zellige("#ffd23a", "#16110e", "#d8262c", "#16110e", 4),
  gnawa:    () => gnawa()
};
