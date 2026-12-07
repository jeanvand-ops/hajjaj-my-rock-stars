/* Le verre à thé : fil rouge 3D du récit, du prologue à « La recette ».
   Vide et froid pendant l'exil, il tombe ; on le relève, il se couvre de stickers
   (la tribu, le sound system, Andy Wahloo), puis on y verse le thé à la menthe, de haut,
   comme au Maroc : ça éclabousse, la vie déborde.
   Three.js r170 : verre en transmission physique, environnement studio, bloom. */
import * as THREE from "three";
import { EffectComposer } from "./vendor/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "./vendor/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "./vendor/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "./vendor/jsm/postprocessing/OutputPass.js";

const canvas = document.getElementById("glass3d");
const mobile = window.innerWidth < 860;
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ================= Rendu ================= */
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.5 : 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.setClearColor(0x050505, 1);
renderer.transmissionResolutionScale = 1;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050505);
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
camera.position.set(0, 0.35, 9);

/* Studio noir : quelques bandes lumineuses dessinent les reflets longs sur le verre */
function studio() {
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.BoxGeometry(40, 40, 40), new THREE.MeshBasicMaterial({ color: 0x010101, side: THREE.BackSide })));
  const strip = (w, h, k, color, pos) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); env.add(m);
  };
  strip(1.2, 18, 7, 0xffffff, [-8, 1, 4]);     // grande bande verticale gauche (reflet principal)
  strip(0.6, 18, 5, 0xfff2e0, [7, 1, 5]);      // fine bande droite
  strip(0.5, 18, 9, 0xffffff, [-6, 0, -8]);    // liseré arrière gauche
  strip(0.5, 18, 8, 0xffe6c4, [6, 0, -8]);     // liseré arrière droit, chaud
  strip(12, 2, 1.4, 0xffffff, [0, 12, 0]);     // softbox du dessus
  strip(18, 1.2, 2.5, 0xffffff, [0, -6, -10]); // bande basse
  return env;
}
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(studio(), 0.01).texture;
scene.environmentIntensity = 1;

const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(4, 7, 6); scene.add(key);
const rim = new THREE.DirectionalLight(0xffd7a8, 2.5); rim.position.set(-5, 3, -6); scene.add(rim);
const warm = new THREE.PointLight(0xff9a3c, 0, 8); warm.position.set(0, -0.2, 0.6); scene.add(warm);   // la braise du thé

/* ================= Le bidon d'huile bleu ================= */
/* Un bidon métallique comme ceux qu'il récupère au souk pour ses cadres et ses tabourets,
   ouvert et transformé en gobelet. La marque est détournée, comme il le fait :
   « والو / WAHLOO » (walou : rien), avec un emblème inventé. Aucun vrai logo. */
const V = (x, y) => new THREE.Vector2(x, y);
const H = 1.95, R = 0.66;
const Y0 = 0.27, Y1 = H - 0.27;                    // zone imprimée (étiquette + stickers)
const SEG = mobile ? 96 : 160;
const lathe = (pts, phiStart = 0) => { const g = new THREE.LatheGeometry(pts, SEG, phiStart); g.translate(0, -H / 2, 0); return g; };
const smooth = (pts, n) => new THREE.SplineCurve(pts).getSpacedPoints(n);
const bead = (y) => [V(R, y - 0.04), V(R + 0.016, y - 0.012), V(R + 0.016, y + 0.012), V(R, y + 0.04)];

const paint = new THREE.MeshPhysicalMaterial({ color: 0x2149c9, metalness: 0.55, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.06 });
const tinInside = new THREE.MeshPhysicalMaterial({ color: 0xc8ccd3, metalness: 1, roughness: 0.32, side: THREE.DoubleSide });
const glass = new THREE.Group();                   // (nom historique : l'objet du récit)
// fond serti + premier jonc
glass.add(new THREE.Mesh(lathe(smooth([V(0.0001, 0.03), V(R - 0.08, 0.03), V(R - 0.03, 0.002), V(R + 0.014, 0.014), V(R + 0.018, 0.05), V(R, 0.085), ...bead(0.17), V(R, Y0)], 60)), paint));
// haut : jonc, bord roulé, puis l'intérieur en fer-blanc
glass.add(new THREE.Mesh(lathe(smooth([V(R, Y1), ...bead(H - 0.17), V(R, H - 0.075), V(R + 0.02, H - 0.035), V(R + 0.014, H + 0.002), V(R - 0.012, H + 0.004), V(R - 0.024, H - 0.03)], 60)), paint));
glass.add(new THREE.Mesh(lathe([V(R - 0.024, H - 0.03), V(R - 0.024, 0.1), V(R - 0.05, 0.07), V(0.0001, 0.07)]), tinInside));
// la paroi imprimée
const wallPts = []; for (let i = 0; i <= 30; i++) wallPts.push(V(R, Y0 + (Y1 - Y0) * i / 30));
const body = new THREE.Mesh(lathe(wallPts, Math.PI), paint);   // u = 0,5 face à la caméra
glass.add(body);
scene.add(glass);

/* ================= L'impression : marque détournée + stickers ================= */
const SW = mobile ? 2048 : 4096, SH = Math.round(SW * (Y1 - Y0) / (2 * Math.PI * R));
const sc = document.createElement("canvas"); sc.width = SW; sc.height = SH;
const stickTex = new THREE.CanvasTexture(sc); stickTex.colorSpace = THREE.SRGBColorSpace; stickTex.anisotropy = 8;
const bodyPaint = paint.clone(); bodyPaint.map = stickTex; bodyPaint.color.set(0xffffff);
body.material = bodyPaint;
const C = { red: "#e5322d", yellow: "#ffd22e", green: "#1fa64a", blue: "#1d4fd8", pink: "#f06ba8", mauve: "#8e5bd8", cream: "#fff8ea", ink: "#141414", lime: "#d8f53a" };
const STICKERS = [
  { t: "KENTISH TOWN", s: "SOUND SYSTEM", bg: C.yellow, fg: C.ink, u: .32, v: .28, r: -.12, shape: "pill" },
  { t: "REGGAE", s: "DUB · HIP-HOP", bg: C.green, fg: C.cream, u: .69, v: .72, r: .18, shape: "round" },
  { t: "CAMDEN", s: "LA BOUTIQUE", bg: C.cream, fg: C.blue, u: .7, v: .27, r: .08, shape: "rect" },
  { t: "ANDY", s: "WAHLOO", bg: C.red, fg: C.cream, u: .3, v: .72, r: -.15, shape: "star" },
  { t: "ANDI WALOU", s: "J'AI RIEN", bg: C.cream, fg: C.red, u: .14, v: .3, r: .1, shape: "pill" },
  { t: "GNAWA", s: "LILA", bg: C.mauve, fg: C.cream, u: .86, v: .7, r: .12, shape: "round" },
  { t: "MARRAKECH", s: "LONDON", bg: C.pink, fg: C.ink, u: .88, v: .28, r: -.1, shape: "rect" },
  { t: "1432", s: "HÉGIRE", bg: C.lime, fg: C.ink, u: .13, v: .72, r: .2, shape: "star" },
  { t: "MY ROCK", s: "STARS", bg: C.ink, fg: C.yellow, u: .99, v: .5, r: -.06, shape: "pill" }
];
let stickersShown = -1;
// seuils (progression de la scène 2) : synchronisés avec les textes de js/main.js
const STICK_AT = [.17, .32, .47, .64, .67, .81, .85, .88, .91];
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function starPath(g, r, n = 10) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n - Math.PI / 2, q = i % 2 ? r * .74 : r; g.lineTo(q * Math.cos(a), q * Math.sin(a)); } g.closePath(); }
function shapePath(g, st, k) {
  if (st.shape === "pill") rr(g, -170 - k, -62 - k, 340 + 2 * k, 124 + 2 * k, 62 + k);
  else if (st.shape === "round") { g.beginPath(); g.arc(0, 0, 105 + k, 0, Math.PI * 2); }
  else if (st.shape === "rect") rr(g, -150 - k, -78 - k, 300 + 2 * k, 156 + 2 * k, 18 + k);
  else starPath(g, 128 + k * 1.3, 12);
}
function paintLabel(g) {
  // peinture bleue, avec un léger voile vertical comme une tôle laquée
  g.fillStyle = "#2149c9"; g.fillRect(0, 0, SW, SH);
  for (let x = 0; x < SW; x += 6) { g.fillStyle = `rgba(255,255,255,${0.015 + 0.015 * Math.sin(x * 0.05)})`; g.fillRect(x, 0, 3, SH); }
  // emblème inventé : trois arcs (rouge, jaune, vert) qui tournent comme une flamme
  const k = SW / 4096 * 1.5, cx = SW * 0.5, cy = SH * 0.36;
  g.save(); g.translate(cx, cy); g.scale(k, k); g.lineCap = "round";
  [[C.red, 120, -2.6, 0.2], [C.yellow, 92, -2.2, 0.6], [C.green, 64, -1.8, 1.0]].forEach(([col, r, a0, a1]) => {
    g.strokeStyle = col; g.lineWidth = 30; g.beginPath(); g.arc(0, 0, r, a0, a1 + Math.PI); g.stroke();
  });
  g.restore();
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `800 ${Math.round(150 * k)}px Cairo, "Noto Kufi Arabic", "Geeza Pro", "Arial", sans-serif`; g.fillText("والو", cx, SH * 0.66);
  g.font = `${Math.round(96 * k)}px Anton, Impact, sans-serif`; g.fillText("WAHLOO", cx, SH * 0.86);
}
function paintStickers(n) {
  if (n === stickersShown) return; stickersShown = n;
  const g = sc.getContext("2d");
  paintLabel(g);
  const S = SW / 4096 * 1.75;
  STICKERS.slice(0, n).forEach((st) => {
    for (const dx of [0, -SW, SW]) {
      g.save(); g.translate(st.u * SW + dx, (1 - st.v) * SH); g.rotate(st.r); g.scale(S, S);
      g.shadowColor = "rgba(0,0,0,.4)"; g.shadowBlur = 10; g.shadowOffsetY = 4;
      g.fillStyle = "#fff"; shapePath(g, st, 14); g.fill();
      g.shadowColor = "transparent";
      g.fillStyle = st.bg; shapePath(g, st, 0); g.fill();
      g.lineWidth = 5; g.strokeStyle = st.fg; shapePath(g, st, -12); g.stroke();
      g.fillStyle = st.fg; g.textAlign = "center"; g.textBaseline = "middle";
      const big = st.t.length > 8 ? 46 : st.t.length > 5 ? 58 : 74;
      g.font = `${big}px Anton, Impact, sans-serif`; g.fillText(st.t, 0, st.s ? -14 : 0);
      if (st.s) { g.font = `700 24px "Space Grotesk", sans-serif`; g.fillText(st.s, 0, big * .52 + 6); }
      g.restore();
    }
  });
  stickTex.needsUpdate = true;
}
document.fonts.ready.then(() => { const n = stickersShown; stickersShown = -2; paintStickers(Math.max(0, n)); });
paintStickers(0);

/* ================= Le thé à la menthe ================= */
const teaMat = new THREE.MeshPhysicalMaterial({ color: 0xd27a1e, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03, emissive: 0x5a2600, emissiveIntensity: 0.6, sheen: 0.4, sheenColor: 0xffc070 });
const tea = new THREE.Mesh(new THREE.BufferGeometry(), teaMat); glass.add(tea);
const TEA0 = 0.075, TEA1 = H - 0.16;              // fond et niveau max du thé dans le bidon
const innerR = () => R - 0.03;
let teaLevel = -1;
function setTea(level) {          // level de 0 à 1 (1 = presque plein)
  level = Math.round(level * 400) / 400;
  if (level === teaLevel) return; teaLevel = level;
  tea.visible = level > 0.002; if (!tea.visible) return;
  const y0 = TEA0, y1 = y0 + (TEA1 - y0) * level, pts = [V(0, y0)];
  for (let i = 0; i <= 24; i++) { const y = y0 + (y1 - y0) * (i / 24); pts.push(V(innerR(y), y)); }
  pts.push(V(0, y1));
  tea.geometry.dispose(); tea.geometry = new THREE.LatheGeometry(pts, 64); tea.geometry.translate(0, -H / 2, 0);
}
// le filet de thé versé de haut
const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1, 16, 1, true), teaMat); stream.visible = false; scene.add(stream);

// feuilles de menthe
function leafGeo() {
  const s = new THREE.Shape(); s.moveTo(0, -0.22); s.bezierCurveTo(0.16, -0.12, 0.14, 0.12, 0, 0.24); s.bezierCurveTo(-0.14, 0.12, -0.16, -0.12, 0, -0.22);
  const g = new THREE.ShapeGeometry(s, 12); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, -1.4 * p.getX(i) * p.getX(i) + 0.06 * Math.sin(p.getY(i) * 9)); // feuille cintrée, nervurée
  g.computeVertexNormals(); return g;
}
const mintMat = new THREE.MeshPhysicalMaterial({ color: 0x2f9a3a, roughness: 0.42, sheen: 1, sheenColor: 0xbff58a, side: THREE.DoubleSide, clearcoat: 0.4 });
const LEAVES = 12, leaves = new THREE.InstancedMesh(leafGeo(), mintMat, LEAVES); leaves.frustumCulled = false; scene.add(leaves);
// gouttes d'éclaboussure
const DROPS = mobile ? 28 : 46;
const dropMat = new THREE.MeshPhysicalMaterial({ color: 0xffd9a0, transmission: 1, roughness: 0.0, thickness: 0.5, ior: 1.33, attenuationColor: new THREE.Color(0xd9822b), attenuationDistance: 0.4, clearcoat: 1, specularIntensity: 1 });
const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), dropMat, DROPS); drops.frustumCulled = false; scene.add(drops);
const rnd = ((a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; })(7);
const dropSeeds = Array.from({ length: DROPS }, () => ({ a: rnd() * Math.PI * 2, v: 0.3 + rnd() * 1.1, up: 1.4 + rnd() * 2.2, s: 0.012 + Math.pow(rnd(), 3) * 0.06, d: rnd() * .35 }));
const leafSeeds = Array.from({ length: LEAVES }, (_, i) => ({ a: (i / LEAVES) * Math.PI * 2 + rnd(), r: rnd(), spin: rnd() * 6, up: 1.5 + rnd() * 2.5, out: 0.6 + rnd() * 1.8, s: 0.65 + rnd() * 0.6, d: rnd() * .25 }));

/* ================= Le scroll : quatre chapitres ================= */
const P = { s0: 0, s1: 0, s2: 0, s2b: 0 };
const zone = { s0: false, s1: false, s2: false, s2b: false };
for (const k of Object.keys(P)) {
  ScrollTrigger.create({ trigger: "." + k, start: "top top", end: "bottom bottom",
    onUpdate(self) { P[k] = self.progress; }, onToggle(self) { zone[k] = self.isActive; } });
}
// position globale du récit, de 0 (prologue) à 4 (fin de la recette)
const story = () => (zone.s2b || P.s2b > 0 ? 3 + P.s2b : zone.s2 || P.s2 > 0 ? 2 + P.s2 : zone.s1 || P.s1 > 0 ? 1 + P.s1 : P.s0);
let T = 0;
// sortie : quand la galerie monte, le bidon s'envole et s'efface
let leave = 0;
ScrollTrigger.create({ trigger: ".s2c", start: "top bottom", end: "top 25%", onUpdate(self) { leave = self.progress; } });

const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => x * x * (3 - 2 * x);
const seg = (x, a, b) => ease(clamp((x - a) / (b - a)));
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), e = new THREE.Euler();
const cold = new THREE.Color(0xbfd6ff), hot = new THREE.Color(0xffd7a8), tmpC = new THREE.Color();

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h;
  camera.position.z = w / h < 0.8 ? 15.5 : 9;
  camera.updateProjectionMatrix();
  if (composer) composer.setSize(w, h);
}
let composer = null, bloom = null;
if (!mobile) {
  const rt = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.35, 0.6, 0.86); composer.addPass(bloom);
  composer.addPass(new OutputPass());
}
window.addEventListener("resize", resize); resize();

let visible = true;
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1), t = clock.elapsedTime;
  const target = story();
  T = reduce ? target : T + (target - T) * (1 - Math.exp(-dt * 6));
  // le verre ne vit que pendant le prologue, l'exil, le manifeste et la recette
  const on = (T < 3.995 || zone.s2b || leave > 0) && leave < 0.999;
  canvas.style.opacity = on ? 1 - leave : 0;
  if (!on) return;

  /* --- chapitres --- */
  const s1 = clamp(T - 1), s2 = clamp(T - 2), s3 = clamp(T - 3);
  const fall = seg(s1, .5, .62) * (1 - seg(s2, .02, .12));      // le racisme : il tombe ; on le relève
  const dim = seg(s1, .45, .55) * (1 - seg(s2, .05, .2));        // la lumière baisse
  const pour = seg(s3, .08, .42);                                 // le thé monte
  const splash = clamp((s3 - .36) / .3);                         // l'éclaboussure

  /* --- stickers : un par moment clé de la scène 2 --- */
  paintStickers(T >= 3 ? STICKERS.length : T < 2 ? 0 : STICK_AT.filter((x) => s2 >= x).length);

  /* --- le verre --- */
  const idle = reduce ? 0 : t * 0.22;
  const sway = Math.sin(t * 0.6) * 0.04;
  glass.rotation.set(0.3 + fall * 0.1 + seg(s3, .04, .2) * 0.22 - seg(s3, .8, .9) * 0.2, idle + T * 1.4, -0.22 + sway + fall * 1.35);
  const intro = 1 - clamp(T * 2.2);                                // sous le titre de l'affiche
  glass.position.set(fall * 0.9, 0.05 + Math.sin(t * 0.9) * 0.04 - fall * 0.6 - intro * 0.55 - seg(s3, .02, .1) * 0.42 + seg(s3, .8, .9) * 0.38 + ease(leave) * 4, 0);
  const scl = (camera.aspect < 0.8 ? 0.95 : 1) * (1 + 0.08 * Math.sin(Math.min(T, 1) * Math.PI)) * (1 - seg(s3, .8, .9) * 0.14);
  glass.scale.setScalar(scl);

  /* --- la lumière : froide pendant l'exil, chaude quand la vie revient --- */
  const warmth = clamp(s2 * 1.2) * 0.6 + s3 * 0.4;
  tmpC.copy(cold).lerp(hot, warmth); rim.color.copy(tmpC);
  scene.environmentIntensity = 1 - dim * 0.82;
  if (bloom) bloom.strength = 0.35 * (1 - dim * 0.85);
  key.intensity = 1.6 * (1 - dim * 0.8) + s3 * 0.5;
  rim.intensity = 2.5 * (1 - dim * 0.5) + s3 * 1.5;
  warm.intensity = 0;
  renderer.toneMappingExposure = 1.05 + s3 * 0.15;

  /* --- le thé --- */
  setTea(pour * 0.86);
  const lvl = TEA0 + (TEA1 - TEA0) * pour * 0.86;
  const pouring = s3 > .06 && s3 < .44;
  stream.visible = pouring;
  if (pouring) {
    const top = 6, bottom = lvl - H / 2;
    const wp = new THREE.Vector3(0, bottom, 0).applyMatrix4(glass.matrixWorld);
    stream.position.set(wp.x + Math.sin(t * 9) * 0.01, (top + wp.y) / 2, wp.z);
    stream.scale.set(1, top - wp.y, 1); stream.rotation.set(0, 0, 0);
  }

  /* --- éclaboussures et menthe --- */
  const rimW = new THREE.Vector3(0, H / 2, 0).applyMatrix4(glass.matrixWorld);
  for (let i = 0; i < DROPS; i++) {
    const d = dropSeeds[i], k = clamp((splash - d.d) / (1 - d.d));
    const live = k > 0 && k < 1 && s3 < .98;
    const u = k * 1.4;
    v.set(rimW.x + Math.cos(d.a) * (0.35 + d.v * u), rimW.y + d.up * u - 3.6 * u * u, rimW.z + Math.sin(d.a) * (0.35 + d.v * u) * 0.6);
    s.setScalar(live ? d.s * (1 - k * 0.3) : 0.0001); s.y *= 1.25;
    drops.setMatrixAt(i, m4.compose(v, q.identity(), s));
  }
  drops.instanceMatrix.needsUpdate = true;
  for (let i = 0; i < LEAVES; i++) {
    const L = leafSeeds[i];
    // d'abord elles tombent dans le verre, puis certaines jaillissent avec l'éclaboussure et retombent
    const inGlass = seg(s3, .2 + L.d * .3, .4 + L.d * .3);
    const jump = clamp((splash - L.d) / (1 - L.d)), u = jump * 1.2;
    const sprig = i < 5, hFloat = lvl - H / 2 + 0.03;
    if (sprig) v.set(0.18 + (i % 2 ? .1 : -.06), THREE.MathUtils.lerp(4.5, H / 2 - 0.1 + i * 0.17, inGlass), 0.05 * (i - 2));   // brin de menthe qui dépasse
    else v.set(Math.cos(L.a) * 0.36 * L.r, THREE.MathUtils.lerp(4.5, hFloat, inGlass), Math.sin(L.a) * 0.36 * L.r);
    v.applyMatrix4(glass.matrixWorld);
    if (!sprig && i % 2 === 0 && jump > 0) { v.x += Math.cos(L.a) * L.out * u; v.y += L.up * u - 3.2 * u * u * 0.8; v.z += Math.sin(L.a) * L.out * u * 0.6; }
    if (sprig) e.set(0.3 * Math.sin(i * 2.1), i * 1.3, (i % 2 ? -1 : 1) * (0.9 + i * 0.1) + glass.rotation.z);
    else e.set(Math.PI / 2 + Math.sin(L.spin) * 0.3 + jump * (L.spin - 3), L.a, L.spin * 0.5 + jump * 3);
    q.setFromEuler(e); s.setScalar(inGlass > 0.001 ? (sprig ? 0.95 : 0.7) * L.s : 0.0001);
    leaves.setMatrixAt(i, m4.compose(v, q, s));
  }
  leaves.instanceMatrix.needsUpdate = true;

  if (composer) composer.render(); else renderer.render(scene, camera);
});
