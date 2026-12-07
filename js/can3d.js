/* Prologue 3D : la canette écrasée se reforme au scroll, devient une belle canette
   couverte de stickers (univers Hajjaj), puis d'autres canettes viennent former
   le cadre d'un portrait. Three.js r170, piloté par GSAP ScrollTrigger. */
import * as THREE from "three";
import { RoomEnvironment } from "./vendor/RoomEnvironment.js";

const canvas = document.getElementById("can3d");
const section = document.querySelector(".s0");
const portrait = document.querySelector(".s0__portrait");
const mobile = window.innerWidth < 860;
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Rendu ---------- */
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.5 : 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
camera.position.set(0, 0, 9);
const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 4, 5); scene.add(key);
const rim = new THREE.DirectionalLight(0xffc6e0, 1.4); rim.position.set(-4, 1, -3); scene.add(rim);

/* ---------- Profil de la canette (33 cl, proportions réelles) ---------- */
const R = 0.66, H = 2.3;
const pts = [];
const push = (r, y) => pts.push(new THREE.Vector2(r, y));
push(0.0001, 0.06); push(0.25, 0.03); push(0.48, 0.0); push(0.56, 0.02); push(0.62, 0.08); push(R, 0.18);
const WALL0 = pts.length;
const WALL_STEPS = 44;
for (let i = 0; i <= WALL_STEPS; i++) push(R, 0.18 + (i / WALL_STEPS) * (H - 0.58));
const WALL1 = pts.length - 1;
push(0.64, H - 0.3); push(0.58, H - 0.17); push(0.55, H - 0.08); push(0.57, H - 0.02); push(0.55, H); push(0.5, H - 0.04);
push(0.3, H - 0.05); push(0.0001, H - 0.05);
const geo = new THREE.LatheGeometry(pts, mobile ? 64 : 96);
geo.translate(0, -H / 2, 0);

/* ---------- Version écrasée (morph target) ---------- */
const base = geo.attributes.position;
const crushed = new Float32Array(base.array.length);
for (let i = 0; i < base.count; i++) {
  const x = base.getX(i), y = base.getY(i), z = base.getZ(i);
  const h = (y + H / 2) / H;                          // 0 en bas, 1 en haut
  let a = Math.atan2(z, x);
  const r = Math.hypot(x, z);
  a += 0.7 * h;                                        // torsion
  const fold = Math.sin(h * Math.PI);                  // le milieu se plie le plus
  const ridges = 1 + 0.2 * fold * Math.sin(a * 5 + h * 11) + 0.08 * Math.sin(a * 13 + h * 23) * fold;
  const rr = r * ridges;
  const ny = (y * 0.42) + 0.07 * Math.sin(h * Math.PI * 8) * fold;   // accordéon
  crushed[i * 3] = rr * Math.cos(a) * 1.18;            // un peu aplatie
  crushed[i * 3 + 1] = ny;
  crushed[i * 3 + 2] = rr * Math.sin(a) * 0.82;
}
const crushedGeo = geo.clone();
crushedGeo.setAttribute("position", new THREE.BufferAttribute(crushed, 3));
crushedGeo.computeVertexNormals();
geo.computeVertexNormals();
geo.morphAttributes.position = [crushedGeo.attributes.position];
geo.morphAttributes.normal = [crushedGeo.attributes.normal];

/* ---------- Habillage : canette noire couverte de stickers Hajjaj ---------- */
async function makeLabel() {
  try { await document.fonts.load("120px Anton"); await document.fonts.load("700 60px 'Space Grotesk'"); } catch (e) {}
  const W = 2048, Hc = 1024;
  const c = document.createElement("canvas"); c.width = W; c.height = Hc;
  const g = c.getContext("2d");
  // v = index du profil ; la zone de l'étiquette va de WALL0 à WALL1
  const n = pts.length - 1;
  const yTop = Hc * (1 - WALL1 / n), yBot = Hc * (1 - WALL0 / n);
  g.fillStyle = "#5f6066"; g.fillRect(0, 0, W, Hc);                          // métal nu
  g.fillStyle = "#0c0c0e"; g.fillRect(0, yTop, W, yBot - yTop);              // corps noir
  const bandH = yBot - yTop;
  const rnd = mulberry(7);
  const cols = ["#1d4fd8", "#1fa64a", "#e5322d", "#ffd22e", "#f06ba8", "#8e5bd8", "#f6efe3"];

  // fond : zellige discret (étoiles à 8 branches)
  g.save(); g.globalAlpha = .12; g.strokeStyle = "#f6efe3"; g.lineWidth = 3;
  for (let x = 40; x < W; x += 120) for (let y = yTop + 40; y < yBot; y += 120) star(g, x, y, 34, 8);
  g.restore();

  const stickers = [
    ["ANDY WAHLOO", "#ffd22e", "#0c0c0e"], ["MY ROCK STARS", "#e5322d", "#f6efe3"], ["ANDI WALOU", "#f6efe3", "#0c0c0e"],
    ["LARACHE", "#1d4fd8", "#f6efe3"], ["LONDON", "#1fa64a", "#0c0c0e"], ["SOUND SYSTEM", "#f06ba8", "#0c0c0e"],
    ["GNAWA", "#8e5bd8", "#f6efe3"], ["1432", "#ffd22e", "#1d4fd8"], ["ACID ARAB", "#f6efe3", "#e5322d"],
    ["CAMDEN", "#e5322d", "#ffd22e"], ["KENTISH TOWN", "#1d4fd8", "#ffd22e"], ["HAJJAJ", "#1fa64a", "#f6efe3"]
  ];
  let i = 0;
  for (let x = 30; x < W - 60; x += 175 + rnd() * 40) {
    for (let k = 0; k < 2; k++) {
      const [txt, bg, fg] = stickers[i++ % stickers.length];
      const y = yTop + bandH * (k ? .62 : .18) + (rnd() - .5) * bandH * .25;
      const rot = (rnd() - .5) * .5;
      const shape = i % 4;
      g.save(); g.translate(x + 80, y + 40); g.rotate(rot);
      g.fillStyle = "#f6efe3";                                                  // liseré blanc du sticker
      if (shape === 0) { rr(g, -95, -50, 190, 100, 22); g.fill(); g.fillStyle = bg; rr(g, -87, -42, 174, 84, 16); g.fill(); }
      else if (shape === 1) { g.beginPath(); g.arc(0, 0, 78, 0, 7); g.fill(); g.fillStyle = bg; g.beginPath(); g.arc(0, 0, 70, 0, 7); g.fill(); }
      else if (shape === 2) { star(g, 0, 0, 92, 8, true); g.fillStyle = bg; star(g, 0, 0, 82, 8, true); }
      else { rr(g, -110, -36, 220, 72, 36); g.fill(); g.fillStyle = bg; rr(g, -103, -29, 206, 58, 29); g.fill(); }
      g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
      const size = txt.length > 9 ? 26 : txt.length > 6 ? 34 : 44;
      g.font = `${size}px Anton, Impact, sans-serif`;
      const words = txt.split(" ");
      words.forEach((w, j) => g.fillText(w, 0, (j - (words.length - 1) / 2) * size * 1.05));
      g.restore();
    }
  }
  // petites pastilles de couleur
  for (let k = 0; k < 70; k++) {
    g.fillStyle = cols[k % cols.length];
    g.beginPath(); g.arc(rnd() * W, yTop + rnd() * bandH, 6 + rnd() * 10, 0, 7); g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function star(g, x, y, r, n, fill) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n; const rad = i % 2 ? r * .55 : r; g.lineTo(x + rad * Math.cos(a), y + rad * Math.sin(a)); }
  g.closePath(); fill ? g.fill() : g.stroke();
}
function mulberry(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const mat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: .55, roughness: .28, clearcoat: 1, clearcoatRoughness: .08 });
makeLabel().then((t) => { mat.map = t; mat.needsUpdate = true; });

/* La canette héroïne */
const hero = new THREE.Mesh(geo, mat);
hero.morphTargetInfluences = [1];
scene.add(hero);

/* ---------- Gouttes de condensation ---------- */
const DROPS = mobile ? 160 : 380;
const dropGeo = new THREE.SphereGeometry(1, 10, 8);
const dropMat = new THREE.MeshPhysicalMaterial({ color: 0xdfe8ff, metalness: .1, roughness: 0, clearcoat: 1, transparent: true, opacity: 0, depthWrite: false });
const drops = new THREE.InstancedMesh(dropGeo, dropMat, DROPS);
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3();
const rnd = mulberry(42);
for (let i = 0; i < DROPS; i++) {
  const a = rnd() * Math.PI * 2, y = -H / 2 + 0.25 + rnd() * (H - 0.7);
  const size = 0.007 + Math.pow(rnd(), 3) * 0.026;
  v.set(Math.cos(a) * (R + size * .3), y, Math.sin(a) * (R + size * .3));
  q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(Math.cos(a), 0, Math.sin(a)));
  s.set(size, size * 1.25, size * .45);
  drops.setMatrixAt(i, m4.compose(v, q, s));
}
hero.add(drops);

/* ---------- Les autres canettes du cadre ---------- */
const frameGroup = new THREE.Group(); scene.add(frameGroup);
const plainGeo = geo.clone(); plainGeo.morphAttributes = {};
const SLOTS = [];
function layoutSlots() {
  // le cadre entoure le portrait HTML : on convertit son rectangle écran en coordonnées 3D (plan z = 0)
  const rect = portrait.getBoundingClientRect();
  const visH = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
  const unit = visH / window.innerHeight;
  const cx = (rect.left + rect.width / 2 - window.innerWidth / 2) * unit;
  const cy = -(rect.top + rect.height / 2 - window.innerHeight / 2) * unit;
  const w = rect.width * unit, h = rect.height * unit;
  const scale = Math.min(w, h) / 9 / (H * .55);       // taille d'une canette du cadre
  const stepX = 2 * R * scale * 1.2, stepY = H * scale * 1.06;
  SLOTS.length = 0;
  const left = cx - w / 2 - stepX * .7, right = cx + w / 2 + stepX * .7;
  const top = cy + h / 2 + stepY * .55, bottom = cy - h / 2 - stepY * .55;
  const nx = Math.max(3, Math.round((right - left) / stepX)), ny = Math.max(3, Math.round((top - bottom) / stepY));
  for (let i = 0; i <= nx; i++) { const x = left + (i / nx) * (right - left); SLOTS.push([x, top], [x, bottom]); }
  for (let j = 1; j < ny; j++) { const y = bottom + (j / ny) * (top - bottom); SLOTS.push([left, y], [right, y]); }
  return scale;
}
let frameScale = layoutSlots();
const frameCans = [];
const heroSlot = 0;
function buildFrame() {
  frameCans.forEach((c) => frameGroup.remove(c)); frameCans.length = 0;
  SLOTS.forEach((slot, i) => {
    if (i === heroSlot) return;
    const c = new THREE.Mesh(plainGeo, mat);
    const from = new THREE.Vector3((rnd() - .5) * 30, (rnd() - .5) * 18, -6 - rnd() * 10);
    c.userData = { from, to: new THREE.Vector3(slot[0], slot[1], 0), spin: (rnd() - .5) * 8, delay: rnd() * .35 };
    c.visible = false;
    frameGroup.add(c); frameCans.push(c);
  });
}
buildFrame();

/* ---------- Scroll : un seul paramètre p de 0 à 1 ---------- */
let p = 0;
ScrollTrigger.create({
  trigger: section, start: "top top", end: "bottom bottom", scrub: reduce ? true : .6,
  onUpdate(self) { p = self.progress; }
});
const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => x * x * (3 - 2 * x);
const seg = (a, b) => ease(clamp((p - a) / (b - a)));

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  frameScale = layoutSlots(); buildFrame();
}
window.addEventListener("resize", resize); resize();

let visible = true;
new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(section);

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  if (!visible) return;
  const t = clock.getElapsedTime();
  const reform = seg(.06, .38);               // 1. la canette se reforme
  const gather = seg(.52, .8);                // 2. les canettes forment le cadre
  const reveal = seg(.78, .9);                // 3. le portrait apparaît

  hero.morphTargetInfluences[0] = 1 - reform;
  dropMat.opacity = .45 * seg(.3, .42) * (1 - gather * .6);

  // héroïne : au centre, grossit en se reformant, puis rejoint sa place dans le cadre
  const bigScale = mobile ? .95 : 1.15;
  const slot = SLOTS[heroSlot];
  const sc = THREE.MathUtils.lerp(.8 + reform * (bigScale - .8), frameScale, gather);
  hero.scale.setScalar(sc);
  hero.position.set(THREE.MathUtils.lerp(0, slot[0], gather), THREE.MathUtils.lerp(-0.1, slot[1], gather), 0);
  const idle = reduce ? 0 : t * .35;
  hero.rotation.set(
    THREE.MathUtils.lerp(.35 - reform * .2, 0, gather),
    idle + p * 9,
    THREE.MathUtils.lerp(-.5 + reform * .25, 0, gather)
  );

  frameCans.forEach((c) => {
    const { from, to, spin, delay } = c.userData;
    const k = ease(clamp((gather - delay) / (1 - delay)));
    c.visible = k > 0;
    c.position.lerpVectors(from, to, k);
    c.scale.setScalar(frameScale);
    c.rotation.set((1 - k) * spin, (1 - k) * spin * 2 + t * .2 * (1 - k) + k * .4, 0);
  });

  portrait.style.opacity = reveal;
  canvas.style.opacity = 1 - seg(.93, 1);
  renderer.render(scene, camera);
});
