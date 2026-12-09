/* 03 · Anatomie d'un portrait : cinq affiches en tissu, posées en diagonale et qui se chevauchent.
   Chaque affiche est une vraie petite toile simulée (grille de particules, contraintes de distance, résistance de l'air,
   rappel doux vers le plat) : elle ondule quand le carrousel bouge, se froisse sous la souris puis se détend.
   Un clic soulève l'affiche depuis le point cliqué et la pose à plat ; sa fiche (elle aussi en toile) arrive à côté. */
import * as THREE from "three";

const sec = document.getElementById("anatomie"), canvas = sec.querySelector(".kc__gl"), pin = sec.querySelector(".pin");
const panel = sec.querySelector(".kc__panel");
const mobile = matchMedia("(max-width: 860px), (max-aspect-ratio: 4/5)").matches;
const TS = /[?&]fast/.test(location.search) ? 8 : 1;   // captures de test : transitions accélérées
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

const DATA = [
  { img: "keziah-jones.jpg", ch: "Le modèle", name: "Keziah Jones", year: "2011/1432",
    txt: "Ses modèles sont des musiciens devenus, pour la plupart, des amis. « Quand je fais le portrait du chanteur Keziah Jones, c'est tout à la fois Paris et le Nigeria en une seule photo. »" },
  { img: "maia-barouh.jpg", ch: "Le décor", name: "Maïa Barouh", year: "2023/1445",
    txt: "Inspiré par les photographes maliens Malick Sidibé et Seydou Keïta, il fait poser ses modèles devant des décors colorés : nattes tissées, tissus imprimés, motifs qui se répondent jusqu'au sol." },
  { img: "lee-scratch-perry.jpg", ch: "Le cadre", name: "Lee Scratch Perry", year: "2019/1441",
    txt: "Sa signature : des objets accumulés en guise de cadre. La répétition des boîtes et des emballages colorés rappelle le zellige marocain et les Campbell's Soup d'Andy Warhol." },
  { img: "rachid-taha.jpg", ch: "Le stylisme", name: "Rachid Taha", year: "2011/1432",
    txt: "Il habille lui-même ses modèles : vêtements faits sur mesure, mais aussi lunettes, chaussettes, chapeaux et autres accessoires. C'est Rachid Taha qui l'a surnommé « Andy Wahloo »." },
  { img: "tierra-whack.jpg", ch: "La séance", name: "Tierra Whack", year: "2019/1441",
    txt: "Des séances souvent en lumière naturelle, toujours en musique. « Je mets un morceau et je photographie en rythme. C'est presque comme si je dansais avec l'appareil photo et avec le modèle. »" }
];

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(mobile ? 2 : 1.5, devicePixelRatio || 1));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.autoClear = false;
const scene = new THREE.Scene();
const CAMZ = 20, FOV = 35;
const camera = new THREE.PerspectiveCamera(FOV, 1, .1, 100); camera.position.set(0, 0, CAMZ);
const TANH = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const loader = new THREE.TextureLoader();
const maxAniso = renderer.capabilities.getMaxAnisotropy();

/* ---------- la toile : simulation ---------- */
class Cloth {
  constructor(nx, ny, W, H) {
    this.nx = nx; this.ny = ny; this.n = nx * ny; this.s = 1;
    this.L = new Float32Array(this.n * 2); this.x = new Float32Array(this.n * 3); this.xp = new Float32Array(this.n * 3);
    this.t = new Float32Array(this.n * 3); this.nrm = new Float32Array(this.n * 3);
    this.lag = new Float32Array(this.n);           // 0..1 : retard de chaque particule (ouverture depuis le point cliqué)
    this.pins = []; this.awake = 2;
    const c = []; const id = (i, j) => j * nx + i;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      if (i < nx - 1) c.push(id(i, j), id(i + 1, j), 1);
      if (j < ny - 1) c.push(id(i, j), id(i, j + 1), 1);
      if (i < nx - 1 && j < ny - 1) { c.push(id(i, j), id(i + 1, j + 1), .5); c.push(id(i + 1, j), id(i, j + 1), .5); }
      if (i < nx - 2) c.push(id(i, j), id(i + 2, j), .45);   // de la tenue : de grands plis souples, pas du papier froissé
      if (j < ny - 2) c.push(id(i, j), id(i, j + 2), .45);
      if (i < nx - 3) c.push(id(i, j), id(i + 3, j), .2);
      if (j < ny - 3) c.push(id(i, j), id(i, j + 3), .2);
    }
    this.cA = new Int32Array(c.length / 3); this.cB = new Int32Array(c.length / 3); this.cK = new Float32Array(c.length / 3); this.cR = new Float32Array(c.length / 3);
    for (let k = 0; k < c.length / 3; k++) { this.cA[k] = c[k * 3]; this.cB[k] = c[k * 3 + 1]; this.cK[k] = c[k * 3 + 2]; }
    const ci = (nx - 1) / 2, cj = (ny - 1) / 2;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) this.pins.push(id(Math.round(ci) + di, Math.round(cj) + dj));
    // texture des positions, avec une bordure extrapolée pour la spline
    this.tw = nx + 2; this.th = ny + 2;
    this.data = new Float32Array(this.tw * this.th * 4);
    this.tex = new THREE.DataTexture(this.data, this.tw, this.th, THREE.RGBAFormat, THREE.FloatType);
    this.tex.magFilter = this.tex.minFilter = THREE.NearestFilter;
    this.resize(W, H);
  }
  resize(W, H) {
    this.W = W; this.H = H; const { nx, ny } = this;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i; this.L[k * 2] = (i / (nx - 1) - .5) * W; this.L[k * 2 + 1] = (j / (ny - 1) - .5) * H;
    }
    for (let k = 0; k < this.cA.length; k++) {
      const a = this.cA[k], b = this.cB[k];
      this.cR[k] = Math.hypot(this.L[a * 2] - this.L[b * 2], this.L[a * 2 + 1] - this.L[b * 2 + 1]);
    }
    this.placed = false; this.awake = 2;
  }
  // pose(k, out) remplit la cible monde de la particule k
  step(dt, pose, wind) {
    const { n, x, xp, t, nrm } = this;
    for (let k = 0; k < n; k++) pose(k, t);
    if (!this.placed) { x.set(t); xp.set(t); this.placed = true; }
    // si l'épingle file trop vite (grand saut de scroll), la toile suit d'un bloc au lieu de se déchirer
    const p0 = this.pins[4], px = t[p0 * 3] - x[p0 * 3], py = t[p0 * 3 + 1] - x[p0 * 3 + 1], pz = t[p0 * 3 + 2] - x[p0 * 3 + 2];
    const jump = Math.hypot(px, py, pz) / Math.max(dt, 1e-3);
    const carry = Math.min(1, Math.max(0, (jump - 18) / 30));
    if (carry > 0) for (let k = 0; k < n; k++) {
      x[k * 3] += px * carry; x[k * 3 + 1] += py * carry; x[k * 3 + 2] += pz * carry;
      xp[k * 3] += px * carry; xp[k * 3 + 1] += py * carry; xp[k * 3 + 2] += pz * carry;
    }
    const ks = 55 * dt * dt, air = 1 - Math.exp(-6 * dt), damp = Math.exp(-3.2 * dt);
    let e = 0;
    for (let k = 0; k < n; k++) {
      const a = k * 3;
      let vx = (x[a] - xp[a]) * damp, vy = (x[a + 1] - xp[a + 1]) * damp, vz = (x[a + 2] - xp[a + 2]) * damp;
      // l'air freine la toile quand elle avance face à lui : c'est ce qui fait onduler les bords
      const vn = vx * nrm[a] + vy * nrm[a + 1] + vz * nrm[a + 2];
      vx -= nrm[a] * vn * air; vy -= nrm[a + 1] * vn * air; vz -= nrm[a + 2] * vn * air;
      vx += (t[a] - x[a]) * ks; vy += (t[a + 1] - x[a + 1]) * ks; vz += (t[a + 2] - x[a + 2]) * ks;
      if (wind) { const f = wind(x[a], x[a + 1], x[a + 2]); if (f) { vx += f[0]; vy += f[1]; vz += f[2]; } }
      xp[a] = x[a]; xp[a + 1] = x[a + 1]; xp[a + 2] = x[a + 2];
      x[a] += vx; x[a + 1] += vy; x[a + 2] += vz;
      e = Math.max(e, Math.abs(vx) + Math.abs(vy) + Math.abs(vz), Math.abs(t[a] - x[a]) + Math.abs(t[a + 1] - x[a + 1]) + Math.abs(t[a + 2] - x[a + 2]));
    }
    for (const p of this.pins) { const a = p * 3; x[a] = t[a]; x[a + 1] = t[a + 1]; x[a + 2] = t[a + 2]; }
    const { cA, cB, cK, cR } = this, s = this.s;
    for (let it = 0; it < 3; it++) for (let c = 0; c < cA.length; c++) {
      const a = cA[c] * 3, b = cB[c] * 3;
      const dx = x[b] - x[a], dy = x[b + 1] - x[a + 1], dz = x[b + 2] - x[a + 2];
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, f = (d - cR[c] * s) / d * .5 * cK[c];
      x[a] += dx * f; x[a + 1] += dy * f; x[a + 2] += dz * f;
      x[b] -= dx * f; x[b + 1] -= dy * f; x[b + 2] -= dz * f;
    }
    for (const p of this.pins) { const a = p * 3; x[a] = t[a]; x[a + 1] = t[a + 1]; x[a + 2] = t[a + 2]; }
    this.normals(); this.upload();
    this.awake = e > 1.5e-3 ? 20 : this.awake - 1;
  }
  normals() {
    const { nx, ny, x, nrm } = this;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const l = (j * nx + Math.max(0, i - 1)) * 3, r = (j * nx + Math.min(nx - 1, i + 1)) * 3;
      const d = (Math.max(0, j - 1) * nx + i) * 3, u = (Math.min(ny - 1, j + 1) * nx + i) * 3;
      const ax = x[r] - x[l], ay = x[r + 1] - x[l + 1], az = x[r + 2] - x[l + 2];
      const bx = x[u] - x[d], by = x[u + 1] - x[d + 1], bz = x[u + 2] - x[d + 2];
      let cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx; const m = Math.hypot(cx, cy, cz) || 1;
      const k = (j * nx + i) * 3; nrm[k] = cx / m; nrm[k + 1] = cy / m; nrm[k + 2] = cz / m;
    }
  }
  upload() {
    const { nx, ny, x, data, tw } = this;
    const P = (i, j, o) => x[(j * nx + i) * 3 + o];
    for (let j = -1; j <= ny; j++) for (let i = -1; i <= nx; i++) {
      const ci = Math.min(nx - 1, Math.max(0, i)), cj = Math.min(ny - 1, Math.max(0, j));
      const ii = i < 0 ? 1 : i >= nx ? nx - 2 : ci, jj = j < 0 ? 1 : j >= ny ? ny - 2 : cj;   // voisin intérieur
      const k = ((j + 1) * tw + (i + 1)) * 4;
      for (let o = 0; o < 3; o++) {
        let v = P(ci, cj, o);
        if (i !== ci) v = 2 * v - P(ii, cj, o);
        if (j !== cj) { const w = 2 * P(ci, cj, o) - P(ci, jj, o); v = i !== ci ? v + w - P(ci, cj, o) : w; }
        data[k + o] = v;
      }
    }
    this.tex.needsUpdate = true;
  }
}

/* ---------- rendu : surface spline (Catmull-Rom) sur la grille, matière de tissu mate ---------- */
const VERT = `
uniform sampler2D uPos; uniform vec2 uGrid;
out vec2 vUv; out vec3 vN; out vec3 vW;
vec3 P(int i, int j) { return texelFetch(uPos, ivec2(i + 1, j + 1), 0).xyz; }
void cr(float t, out vec4 w, out vec4 d) {
  float t2 = t * t, t3 = t2 * t;
  w = vec4(-.5 * t3 + t2 - .5 * t, 1.5 * t3 - 2.5 * t2 + 1., -1.5 * t3 + 2. * t2 + .5 * t, .5 * t3 - .5 * t2);
  d = vec4(-1.5 * t2 + 2. * t - .5, 4.5 * t2 - 5. * t, -4.5 * t2 + 4. * t + .5, 1.5 * t2 - t);
}
void main() {
  vUv = uv;
  vec2 g = uv * (uGrid - 1.); vec2 f = min(floor(g), uGrid - 2.); vec2 t = g - f;
  ivec2 b = ivec2(f);
  vec4 wu, du, wv, dv; cr(t.x, wu, du); cr(t.y, wv, dv);
  vec3 p = vec3(0.), pu = vec3(0.), pv = vec3(0.);
  for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) {
    vec3 q = P(b.x + i - 1, b.y + j - 1);
    p += q * wu[i] * wv[j]; pu += q * du[i] * wv[j]; pv += q * wu[i] * dv[j];
  }
  vN = normalize(cross(pu, pv));
  vW = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
const FRAG = `
uniform sampler2D uMap; uniform float uSolid, uDim, uAlpha; uniform vec2 uThreads; uniform vec3 uTint;
in vec2 vUv; in vec3 vN; in vec3 vW;
void main() {
  vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vW);
  vec3 alb = uSolid > .5 ? uTint : texture(uMap, vUv).rgb;
  if (!gl_FrontFacing) { N = -N; alb = vec3(.86, .81, .73); }             // l'envers : une toile écrue
  // trame : fils fins, effacés quand ils deviennent plus petits qu'un pixel
  vec2 w = vUv * uThreads; vec2 fw = fwidth(w);
  float fade = clamp(1. - max(fw.x, fw.y) * 1.6, 0., 1.);
  float warp = .5 + .5 * sin(w.x * 6.2832), weft = .5 + .5 * sin(w.y * 6.2832 + step(.5, fract(w.x * .5)) * 3.1416);
  float weave = 1. - fade * (.07 * warp * weft + .035 * (1. - warp));
  vec3 L = normalize(vec3(-.4, .55, 1.));
  float ndl = dot(N, L), dif = clamp((ndl + .45) / 1.45, 0., 1.);       // diffus enveloppé : pas de reflet plastique
  float nv = max(dot(N, V), 0.);
  vec3 c = alb * weave * (.42 + .68 * dif);
  // velours de la fibre : un léger halo aux angles rasants, jamais de point brillant
  c += pow(1. - nv, 3.) * .22 * mix(alb, vec3(1., .96, .9), .45);
  // creux des plis un peu plus sombres
  c *= .9 + .1 * smoothstep(-.2, .6, ndl);
  c = mix(c, vec3(.93, .89, .83), uDim);
  gl_FragColor = vec4(c, uAlpha);
  #include <colorspace_fragment>
}`;

// ombre douce : un rectangle flou dessiné une fois
const shTex = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
  g.filter = "blur(13px)"; g.fillStyle = "rgba(40,14,4,1)"; g.fillRect(24, 24, 80, 80);
  return new THREE.CanvasTexture(c);
})();
const GX = mobile ? 15 : 19, GY = mobile ? 19 : 25, SEG = mobile ? [36, 46] : [56, 74];

function makeCloth(tex, solid, W, H) {
  const cl = new Cloth(solid ? 13 : GX, solid ? 15 : GY, W, H);
  const u = { uPos: { value: cl.tex }, uGrid: { value: new THREE.Vector2(cl.nx, cl.ny) }, uMap: { value: tex }, uSolid: { value: solid ? 1 : 0 },
    uTint: { value: new THREE.Color(.965, .94, .9).convertSRGBToLinear() }, uDim: { value: 0 }, uAlpha: { value: 1 },
    uThreads: { value: new THREE.Vector2(W * 26, H * 26) } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, transparent: !!solid });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, ...SEG), mat);
  m.frustumCulled = false;
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, opacity: .3, depthTest: false, depthWrite: false }));
  const proxy = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial());   // pour viser à la souris (invisible)
  proxy.visible = false; scene.add(proxy);
  return { cl, m, u, sh, proxy };
}

const BASEH = mobile ? 5.6 : 8.2;
const posters = DATA.map((d, i) => {
  const tex = loader.load("assets/img/" + d.img, (t) => {
    const a = t.image.width / t.image.height; P.aspect = a; fitPoster(P);
  });
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = Math.min(8, maxAniso);
  const P = Object.assign(makeCloth(tex, false, BASEH * .75, BASEH), { i, aspect: .75, sel: 0, dim: 0, hit: [0, 0], vis: true });
  return P;
});
function fitPoster(P) {
  const a = P.aspect, W = a > 1 ? BASEH * 1.1 : BASEH * a, H = a > 1 ? BASEH * 1.1 / a : BASEH;
  P.cl.resize(W, H); P.u.uThreads.value.set(W * 26, H * 26);
}
sec.classList.add("kc-gl");
const card = Object.assign(makeCloth(null, true, 4, 5), { i: -2, show: 0, hit: [0, 0] });

function resize() {
  const r = pin.getBoundingClientRect();
  renderer.setSize(r.width, r.height, false);
  camera.aspect = r.width / r.height; camera.updateProjectionMatrix();
  dirty = 3;
}
let dirty = 3;
resize(); addEventListener("resize", resize);

/* ---------- état ---------- */
const S = { scroll: 0, drag: 0, off: -3, vel: 0, sel: -1, openAt: 0 };
const N = DATA.length;
window.__kc = {
  progress(p) {
    window.__kcP = p;
    // les affiches arrivent du haut à droite, défilent, puis repartent en bas à gauche
    S.scroll = -2.6 + Math.max(0, Math.min(1, (p - .04) / .9)) * (N - 1 + 2.6 + 2.2);
    if (S.sel >= 0 && Math.abs(p - S.openAt) > .035) close();
  }
};

/* ---------- entrée souris ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function cast(e, list) {
  const r = canvas.getBoundingClientRect();
  ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return ray.intersectObjects(list.map((o) => o.proxy), false)[0];
}
const byProxy = (h) => [card, ...posters].find((o) => o.proxy === h.object);
let down = null, moved = 0, hov = -1;
const cur = { x: 0, y: 0, z: 0, vx: 0, vy: 0, on: 0, t: 0, obj: null };
canvas.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY, d: S.drag }; moved = 0; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener("pointerup", (e) => {
  if (down && moved < 6) {
    const h = cast(e, posters.filter((p) => p.vis)); const o = h && byProxy(h);
    if (o) { o.hit = [h.uv.x, h.uv.y]; S.sel === o.i ? close() : openAt(o.i); } else if (S.sel >= 0) close();
  }
  down = null;
});
addEventListener("pointermove", (e) => {
  const r = canvas.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
  if (down && S.sel < 0) {
    const dx = e.clientX - down.x, dy = e.clientY - down.y; moved = Math.max(moved, Math.hypot(dx, dy));
    S.drag = down.d - (dx * DIR.x - dy * DIR.y) / (innerWidth * .2);
  }
  if (e.pointerType === "touch") return;
  const list = [...(card.show > .5 ? [card] : []), ...posters.filter((p) => p.vis)];
  const h = cast(e, list);
  hov = h && byProxy(h) !== card ? byProxy(h).i : -1;
  canvas.style.cursor = hov >= 0 ? "pointer" : (S.sel >= 0 ? "default" : "grab");
  if (!h) { cur.on = 0; return; }
  const now = performance.now(), dt = Math.max(8, now - cur.t) / 1000;
  if (cur.on && cur.obj === byProxy(h)) {
    cur.vx += ((h.point.x - cur.x) / dt - cur.vx) * .5; cur.vy += ((h.point.y - cur.y) / dt - cur.vy) * .5;
  } else { cur.vx = cur.vy = 0; }
  cur.x = h.point.x; cur.y = h.point.y; cur.z = h.point.z; cur.t = now; cur.on = 1; cur.obj = byProxy(h);
  dirty = 2;
});
canvas.addEventListener("pointerleave", () => { hov = -1; cur.on = 0; });
// le geste de la souris : il entraîne doucement la toile sous le doigt, et l'enfonce un peu
const R2 = 1.6 * 1.6, F = [0, 0, 0];
function wind(dt) {
  if (!cur.on || reduce) return null;
  const sp = Math.min(Math.hypot(cur.vx, cur.vy), 26);
  if (sp < .2) return null;
  return (x, y) => {
    const dx = x - cur.x, dy = y - cur.y, d2 = dx * dx + dy * dy;
    if (d2 > R2) return null;
    const f = (1 - d2 / R2) ** 2;
    F[0] = cur.vx * dt * dt * 4 * f; F[1] = cur.vy * dt * dt * 4 * f; F[2] = -sp * dt * dt * 5 * f;
    return F;
  };
}

/* ---------- ouverture / fermeture ---------- */
const $ = (s) => panel.querySelector(s);
function openAt(i) {
  const d = DATA[i];
  $(".kc__no").textContent = "N° " + String(i + 1).padStart(2, "0");
  $(".kc__ch").textContent = d.ch; $(".kc__name").textContent = d.name; $(".kc__txt").textContent = d.txt;
  $(".kc__work").textContent = d.name; $(".kc__year").textContent = d.year;
  if (S.sel >= 0 && S.sel !== i) posters[S.sel].hit = [.5, .5];
  S.sel = i; S.openAt = window.__kcP || 0;
  S.drag += i - S.off;                              // l'affiche choisie revient au centre du carrousel
  const P = posters[i];
  for (let k = 0; k < P.cl.n; k++) {                // l'affiche se soulève d'abord là où on a cliqué
    const u = (k % P.cl.nx) / (P.cl.nx - 1), v = Math.floor(k / P.cl.nx) / (P.cl.ny - 1);
    P.cl.lag[k] = Math.min(1, Math.hypot(u - P.hit[0], (v - P.hit[1]) / P.aspect) / 1.1);
  }
  panel.classList.add("is-open"); sec.classList.add("kc-open"); dirty = 3;
}
function close() { S.sel = -1; panel.classList.remove("is-open"); sec.classList.remove("kc-open"); dirty = 3; }
$(".kc__close").addEventListener("click", close);
addEventListener("keydown", (e) => { if (e.key === "Escape" && S.sel >= 0) close(); });
sec.querySelectorAll(".kc__list button").forEach((b) => b.addEventListener("click", () => openAt(+b.dataset.i)));

/* ---------- poses ---------- */
const DIR = new THREE.Vector2(1, .56).normalize();
const ROT = mobile ? .62 : .72, TILT = .26;
const ease = (x) => x * x * (3 - 2 * x);
// pose = {x,y,z, rz, ry, s} ; cible d'une particule = centre + rotation(rz, ry) * (L * s)
function apply(o, L0, L1, out, k) {
  const cz = Math.cos(o.rz), sz = Math.sin(o.rz), cy = Math.cos(o.ry), sy = Math.sin(o.ry);
  const lx = L0 * o.s, ly = L1 * o.s;
  const x1 = lx * cy, z1 = -lx * sy;                // rotation autour de l'axe vertical de l'affiche
  out[k] = o.x + x1 * cz - ly * sz; out[k + 1] = o.y + x1 * sz + ly * cz; out[k + 2] = o.z + z1;
}
const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t, rz: a.rz + (b.rz - a.rz) * t, ry: a.ry + (b.ry - a.ry) * t, s: a.s + (b.s - a.s) * t });
const world = (z) => { const h = 2 * (CAMZ - z) * TANH; return { h, w: h * camera.aspect }; };

function layout() {
  // à l'ouverture : l'affiche et sa fiche forment un bloc centré, la fiche tout près de l'affiche
  const cr = canvas.getBoundingClientRect(), Zo = 2.5, wo = world(Zo);
  const P = S.sel >= 0 ? posters[S.sel] : null;
  const pxPerW = cr.width / wo.w;
  const res = { Zo };
  if (mobile) {
    const H = wo.h * .38; res.s = P ? H / P.cl.H : 1;
    res.x = 0; res.y = wo.h * .17;
    return res;
  }
  const H = wo.h * .62; res.s = P ? H / P.cl.H : 1;
  const pw = P ? P.cl.W * res.s * pxPerW : 400;
  const panW = Math.min(cr.width * .32, 470), gap = Math.max(28, cr.width * .025);
  const left = (cr.width - (pw + gap + panW)) / 2;
  res.x = ((left + pw / 2) / cr.width - .5) * wo.w; res.y = -wo.h * .06;
  res.panL = left + pw + gap; res.panW = panW; res.panY = cr.height / 2 + wo.h * .06 * pxPerW;
  return res;
}

/* ---------- boucle ---------- */
const clock = new THREE.Clock(); let lastLay = "";
const rend = [];
renderer.setAnimationLoop(() => {
  const t0 = performance.now();
  const r = sec.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) { clock.getDelta(); return; }
  const dt = Math.min(clock.getDelta(), 1 / 30);
  const wv = world(0);
  // le carrousel glisse vers sa cible ; la vitesse fait onduler le tissu
  const lo = -2.6, hi = N - 1 + 2.2;
  if (S.sel < 0) S.drag = Math.max(lo - S.scroll, Math.min(hi - S.scroll, S.drag));
  const target = Math.max(lo, Math.min(hi, S.scroll + S.drag));
  const prev = S.off; S.off += (target - S.off) * (1 - Math.exp(-dt * TS * 2.6));
  const moving = Math.abs(S.off - prev) > 1e-5;
  const L = layout();
  if (!mobile && L.panL != null) {
    const key = L.panL.toFixed(0) + "," + L.panW.toFixed(0) + "," + L.panY.toFixed(0);
    if (key !== lastLay) { panel.style.left = L.panL + "px"; panel.style.width = L.panW + "px"; panel.style.top = L.panY + "px"; lastLay = key; }
  }
  const cx = mobile ? 0 : wv.w * .04, cy = mobile ? 0 : -wv.h * .03;
  const SP = (mobile ? 3.6 : 4.8);
  let any = dirty > 0 || moving;
  dirty = Math.max(0, dirty - 1);
  const W = wind(dt);
  const open = S.sel >= 0;
  posters.forEach((P) => {
    const k = P.i - S.off, isSel = S.sel === P.i;
    const was = P.sel;
    P.sel = Math.max(0, Math.min(1, P.sel + (isSel ? dt : -dt) * TS / (isSel ? 1.25 : 1)));
    P.dim += ((open && !isSel ? 1 : 0) - P.dim) * (1 - Math.exp(-dt * TS * 4));
    const back = P.dim;
    const car = { x: cx + DIR.x * k * SP, y: cy + DIR.y * k * SP - back * wv.h * 1.25, z: -Math.abs(k) * .9 - back * 3, rz: ROT, ry: TILT, s: 1 };
    const opn = { x: L.x, y: L.y, z: L.Zo, rz: 0, ry: 0, s: L.s };
    P.vis = Math.abs(car.x) < wv.w * .5 + 8 && Math.abs(car.y) < wv.h * .5 + 8 || P.sel > 0;
    const pc = mix(car, opn, ease(P.sel));
    P.proxy.position.set(pc.x, pc.y, pc.z); P.proxy.rotation.set(0, pc.ry, pc.rz, "ZYX");
    P.proxy.scale.set(P.cl.W * pc.s, P.cl.H * pc.s, 1); P.proxy.updateMatrixWorld();
    P.u.uDim.value = back * .45;
    if (!P.vis) { P.cl.placed = false; return; }
    const changing = P.sel !== was || P.sel > 0 && P.sel < 1;
    const active = any || changing || P.cl.awake > 0 || (W && cur.obj === P);
    if (!active) return;
    P.cl.s = pc.s;
    const sel = P.sel;
    for (let rep = 0; rep < (TS > 1 ? 4 : 1); rep++) P.cl.step(dt, (j, out) => {
      // ouverture : chaque particule part avec un léger retard selon sa distance au point cliqué
      const q = sel <= 0 ? 0 : sel >= 1 ? 1 : ease(Math.max(0, Math.min(1, (sel - P.cl.lag[j] * .4) / .6)));
      apply(q <= 0 ? car : q >= 1 ? opn : mix(car, opn, q), P.cl.L[j * 2], P.cl.L[j * 2 + 1], out, j * 3);
    }, cur.obj === P ? W : null);
    any = true;
  });
  // la fiche : une toile crème qui arrive à côté de l'affiche
  const pr = panel.getBoundingClientRect(), crr = canvas.getBoundingClientRect();
  const want = open && P_ready() ? 1 : 0, was = card.show;
  card.show = Math.max(0, Math.min(1, card.show + (want ? dt * TS / 1.1 : -dt * TS / .5)));
  if (card.show > 0 || was > 0) {
    const Zc = 2.5, wc = world(Zc);
    const W2 = pr.width / crr.width * wc.w, H2 = pr.height / crr.height * wc.h;
    if (Math.abs(W2 - card.cl.W) > .02 || Math.abs(H2 - card.cl.H) > .02) { card.cl.resize(W2, H2); card.u.uThreads.value.set(W2 * 26, H2 * 26); }
    const x = ((pr.left + pr.width / 2 - crr.left) / crr.width - .5) * wc.w, y = -((pr.top + pr.height / 2 - crr.top) / crr.height - .5) * wc.h;
    const to = { x, y, z: Zc, rz: 0, ry: 0, s: 1 };
    const from = mobile ? { x, y: y - wc.h * .7, z: Zc, rz: .12, ry: 0, s: 1 } : { x: x + wc.w * .35, y: y - wc.h * .15, z: Zc - 1, rz: -.18, ry: .35, s: 1 };
    const sh = card.show;
    for (let j = 0; j < card.cl.n; j++) card.cl.lag[j] = mobile ? Math.floor(j / card.cl.nx) / (card.cl.ny - 1) : 1 - (j % card.cl.nx) / (card.cl.nx - 1);
    for (let rep = 0; rep < (TS > 1 ? 4 : 1); rep++) card.cl.step(dt, (j, out) => {
      const q = ease(Math.max(0, Math.min(1, (sh - card.cl.lag[j] * .35) / .65)));
      apply(mix(from, to, q), card.cl.L[j * 2], card.cl.L[j * 2 + 1], out, j * 3);
    }, cur.obj === card ? W : null);
    card.proxy.position.set(x, y, Zc); card.proxy.scale.set(W2, H2, 1); card.proxy.rotation.set(0, 0, 0); card.proxy.updateMatrixWorld();
    card.u.uAlpha.value = Math.min(1, sh * 2.5);
    any = true;
  }
  panel.classList.toggle("is-shown", card.show > .7);
  if (!any) return;
  draw();
  window.__kcT = (window.__kcT || 0) * .9 + (performance.now() - t0) * .1; window.__kcF = (window.__kcF || 0) + 1;
});
window.__kcD = () => ({ sel: S.sel, ps: posters.map((p) => [p.sel.toFixed(2), p.vis, p.cl.awake, p.proxy.position.x.toFixed(1)]), card: card.show, L: layout() });
// test seulement (?fast) : simule un passage de souris sur l'affiche i, de (u0,v0) à (u1,v1)
if (TS > 1) window.__kcPoke = (i, u0, v0, u1, v1, n = 12) => {
  const P = posters[i], a = new THREE.Vector3(), b = new THREE.Vector3(); let k = 0;
  const id = setInterval(() => {
    const t = k / n; a.set(u0 + (u1 - u0) * t - .5, v0 + (v1 - v0) * t - .5, 0).applyMatrix4(P.proxy.matrixWorld);
    b.set((u1 - u0), (v1 - v0), 0).applyMatrix4(new THREE.Matrix4().extractRotation(P.proxy.matrixWorld)).multiplyScalar(P.cl.H * 1.6);
    Object.assign(cur, { x: a.x, y: a.y, z: a.z, vx: b.x, vy: b.y, on: 1, obj: P, t: performance.now() }); dirty = 2;
    if (++k > n) { clearInterval(id); cur.on = 0; }
  }, 120);
};
function P_ready() { const P = posters[S.sel]; return P && P.sel > .35; }

// chaque affiche est dessinée à son tour, de la plus lointaine à la plus proche, avec son ombre :
// les toiles ne se traversent jamais, même quand leurs bords ondulent
function draw() {
  renderer.clear();
  const list = posters.filter((p) => p.vis && p.cl.placed).sort((a, b) => a.proxy.position.z - b.proxy.position.z);
  if (card.show > 0) list.push(card);
  for (const o of list) {
    scene.children.forEach((c) => { c.visible = false; });
    const p = o.proxy;
    o.sh.position.set(p.position.x + .35, p.position.y - .5, p.position.z - .2);
    o.sh.rotation.z = p.rotation.z; o.sh.scale.set(p.scale.x * 1.22, p.scale.y * 1.18, 1);
    o.sh.material.opacity = o === card ? .22 * card.show : .3 * (1 - o.u.uDim.value * 1.6);
    if (!o.sh.parent) scene.add(o.sh); if (!o.m.parent) scene.add(o.m);
    o.sh.visible = true; o.m.visible = true;
    renderer.render(scene, camera);
    renderer.clearDepth();
  }
}
