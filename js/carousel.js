/* 03 · Anatomie d'un portrait : cinq affiches en tissu, posées en diagonale, qui ondulent quand on les fait défiler
   (au scroll ou en les faisant glisser). Un clic pose l'affiche à plat à gauche et ouvre son chapitre à droite :
   le modèle, le décor, le cadre, le stylisme, la séance. */
import * as THREE from "three";

const sec = document.getElementById("anatomie"), canvas = sec.querySelector(".kc__gl"), pin = sec.querySelector(".pin");
const panel = sec.querySelector(".kc__panel");
const mobile = matchMedia("(max-width: 860px), (max-aspect-ratio: 4/5)").matches;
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

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, .1, 100); camera.position.set(0, 0, 20);
const loader = new THREE.TextureLoader();
const maxAniso = renderer.capabilities.getMaxAnisotropy();

// ombre douce : un rectangle flou dessiné une fois
const shTex = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
  g.filter = "blur(14px)"; g.fillStyle = "rgba(40,14,4,1)"; g.fillRect(26, 26, 76, 76);
  const t = new THREE.CanvasTexture(c); return t;
})();

const VERT = `
uniform float uTime, uPh, uFlat, uHover; uniform vec2 uVel, uSize;
uniform vec4 uTr[8]; uniform float uTa[8];
varying vec2 vUv; varying vec3 vN; varying float vShade;
// le passage de la souris froisse le tissu : des plis dans le sens du geste, qui se détendent ensuite
float wrinkle(vec2 p) {
  float h = 0.;
  for (int i = 0; i < 8; i++) {
    float a = uTa[i];
    if (a < .002) continue;
    vec2 d = p - uTr[i].xy, dir = uTr[i].zw, nr = vec2(-dir.y, dir.x);
    float al = dot(d, dir), cr = dot(d, nr);
    float env = exp(-al * al / 1.3 - cr * cr / .4);
    // plis serrés au centre, plus larges sur les côtés, et un léger creux sous le doigt
    h += a * env * (.34 * cos(cr * (8. - 2.5 * abs(cr)) + al * .7) - .09 + .06 * sin(al * 4.));
  }
  return h;
}
float disp(vec2 p) {
  vec2 q = p / uSize;                                   // -0.5..0.5
  float speed = length(uVel);
  vec2 dir = speed > .0001 ? uVel / speed : vec2(1., 0.);
  float along = dot(q, dir);
  // le tissu traîne derrière son mouvement : le bord arrière se soulève, le bord avant plonge un peu
  float drag = -speed * (along * along * 1.6 - along * .9) * 3.2;
  // ondulations de toile, plus fortes quand l'affiche bouge
  float wav = (.07 + .5 * min(speed, 1.)) * sin(p.x * 1.15 - uTime * 2.1 + uPh) * sin(p.y * .8 + uTime * 1.4 + uPh * 1.7);
  wav += .05 * sin(p.y * 2.3 - uTime * 2.7 + uPh) * (q.x + .5);
  // au survol, la toile se soulève à peine
  float lift = uHover * .05 * sin(p.x * .9 + uTime * 1.3 + uPh) * sin(p.y * .7 - uTime * 1.1);
  return (drag + wav + lift) * (1. - uFlat) + wrinkle(p);
}
void main() {
  vUv = uv;
  vec3 p = position;
  float e = .05, h = disp(p.xy);
  vec2 g = vec2(disp(p.xy + vec2(e, 0.)) - h, disp(p.xy + vec2(0., e)) - h) / e;
  vN = normalize(vec3(-g, 1.));
  vShade = h;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p.x, p.y, p.z + h, 1.);
}`;
const FRAG = `
uniform sampler2D uMap; uniform float uDim, uTime, uSolid, uAlpha;
varying vec2 vUv; varying vec3 vN; varying float vShade;
void main() {
  vec3 c = mix(texture2D(uMap, vUv).rgb, vec3(.965, .94, .90), uSolid);
  vec3 L = normalize(vec3(-.45, .55, 1.));
  float dif = dot(normalize(vN), L);
  float spec = pow(max(0., reflect(-L, normalize(vN)).z), 24.) * .22;
  // grain de toile très fin
  vec2 w = vUv * vec2(520., 700.);
  float weave = .97 + .03 * sin(w.x) * sin(w.y);
  c *= (mix(.6, .62, uSolid) + mix(.5, .45, uSolid) * dif) * weave;
  c += spec;
  c = mix(c, vec3(.93, .89, .83), uDim);
  gl_FragColor = vec4(c, uAlpha);
  #include <colorspace_fragment>
}`;

const SEG = [56, 72];
const uniforms = (tex, i) => ({ uMap: { value: tex }, uTime: { value: 0 }, uPh: { value: i * 1.7 }, uFlat: { value: 0 }, uHover: { value: 0 }, uDim: { value: 0 },
  uSolid: { value: 0 }, uAlpha: { value: 1 }, uVel: { value: new THREE.Vector2() }, uSize: { value: new THREE.Vector2(1, 1) },
  uTr: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uTa: { value: new Array(8).fill(0) } });
const posters = DATA.map((d, i) => {
  const tex = loader.load("assets/img/" + d.img, (t) => {
    const a = t.image.width / t.image.height;
    m.userData.aspect = a; fit(m);
  });
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = Math.min(8, maxAniso);
  const u = uniforms(tex, i);
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, ...SEG), mat);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, opacity: .32, depthWrite: false }));
  sh.renderOrder = -1; scene.add(sh); scene.add(m);
  m.userData = { i, u, sh, aspect: .75, hover: 0, sel: 0, W: 1, H: 1, tr: [], last: null };
  return m;
});
// la fiche, elle aussi en toile : un panneau crème dans la scène, le texte HTML reste net par-dessus
const card = (() => {
  const u = uniforms(null, 9); u.uSolid.value = 1; u.uFlat.value = 1;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, ...SEG),
    new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false }));
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, opacity: 0, depthWrite: false }));
  sh.renderOrder = 1; m.renderOrder = 2; scene.add(sh); scene.add(m);
  m.userData = { i: -2, u, sh, W: 1, H: 1, tr: [], last: null };
  return m;
})();
sec.classList.add("kc-gl");
function fit(m) {
  const H = mobile ? 4.6 : 6, a = m.userData.aspect, W = a > 1 ? H * 1.05 : H * a, HH = a > 1 ? H * 1.05 / a : H;
  m.geometry.dispose(); m.geometry = new THREE.PlaneGeometry(W, HH, ...SEG);
  m.userData.W = W; m.userData.H = HH; m.userData.u.uSize.value.set(W, HH);
}

function resize() {
  const r = pin.getBoundingClientRect();
  renderer.setSize(r.width, r.height, false);
  camera.aspect = r.width / r.height; camera.updateProjectionMatrix();
}
resize(); addEventListener("resize", resize);

// état : position dans le carrousel (scroll + glisser), affiche ouverte
const S = { scroll: 0, drag: 0, off: 0, vel: 0, sel: -1, open: 0, openAt: 0 };
const DIR = new THREE.Vector2(1, .58).normalize(), SP = mobile ? 3.3 : 4.6, TILT = -.5;
window.__kc = {
  progress(p) {
    window.__kcP = p;
    S.scroll = Math.max(0, Math.min(1, (p - .14) / .72)) * (DATA.length - 1);
    if (S.sel >= 0 && Math.abs(p - S.openAt) > .035) close();
  }
};

// glisser
let down = null, moved = 0;
canvas.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY, d: S.drag }; moved = 0; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener("pointermove", (e) => {
  hoverAt(e);
  if (!down || S.sel >= 0) return;
  const dx = e.clientX - down.x, dy = e.clientY - down.y; moved = Math.max(moved, Math.hypot(dx, dy));
  S.drag = down.d - (dx * DIR.x - dy * DIR.y) / (innerWidth * .22);
});
canvas.addEventListener("pointerup", (e) => {
  if (down && moved < 6) { const i = pick(e); if (i >= 0) (S.sel === i ? close() : openAt(i)); else if (S.sel >= 0) close(); }
  down = null;
});
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(e) {
  const r = canvas.getBoundingClientRect();
  ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(posters, false)[0];
  return hit ? hit.object.userData.i : -1;
}
let hov = -1;
function hoverAt(e) { hov = pick(e); canvas.style.cursor = hov >= 0 ? "pointer" : (S.sel >= 0 ? "default" : "grab"); }
canvas.addEventListener("pointerleave", () => { hov = -1; });
// froissage : chaque passage de souris laisse une trace locale (point, direction) qui s'estompe
const tmp = new THREE.Vector2();
addEventListener("pointermove", (e) => {
  if (e.pointerType === "touch") return;
  const r = canvas.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
  ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const objs = card.userData.u.uAlpha.value > .3 ? [card, ...posters] : posters;
  const hit = ray.intersectObjects(objs, false)[0];
  [card, ...posters].forEach((m) => { if (!hit || hit.object !== m) m.userData.last = null; });
  if (!hit || !hit.uv) return;
  const d = hit.object.userData;
  tmp.set((hit.uv.x - .5) * d.W, (hit.uv.y - .5) * d.H);
  if (!d.last) { d.last = tmp.clone(); return; }
  const dx = tmp.x - d.last.x, dy = tmp.y - d.last.y, L = Math.hypot(dx, dy);
  if (L < .22) return;
  d.tr.push({ x: tmp.x, y: tmp.y, dx: dx / L, dy: dy / L, age: 0, s: Math.min(1.2, .55 + L * .6) });
  if (d.tr.length > 8) d.tr.shift();
  d.last.copy(tmp);
});
function wrinkles(d, dt) {
  d.tr.forEach((p) => { p.age += dt; });
  d.tr = d.tr.filter((p) => p.age < 3.2);
  const A = d.u.uTa.value, T = d.u.uTr.value;
  for (let j = 0; j < 8; j++) {
    const p = d.tr[j];
    if (!p) { A[j] = 0; continue; }
    // monte vite, puis se détend en oscillant un peu, comme un tissu qu'on relâche
    A[j] = p.s * (1 - Math.exp(-p.age * 12)) * Math.exp(-p.age * 1.25) * (1 + .18 * Math.cos(p.age * 7));
    T[j].set(p.x, p.y, p.dx, p.dy);
  }
}

const $ = (s) => panel.querySelector(s);
function openAt(i) {
  const d = DATA[i];
  $(".kc__no").textContent = "N° " + String(i + 1).padStart(2, "0");
  $(".kc__ch").textContent = d.ch; $(".kc__name").textContent = d.name; $(".kc__txt").textContent = d.txt;
  $(".kc__work").textContent = d.name; $(".kc__year").textContent = d.year;
  S.sel = i; S.openAt = window.__kcP || 0;
  // l'affiche choisie vient se placer au centre du carrousel
  S.drag += i - S.off;
  panel.classList.add("is-open"); sec.classList.add("kc-open");
}
function close() { S.sel = -1; panel.classList.remove("is-open"); sec.classList.remove("kc-open"); }
$(".kc__close").addEventListener("click", close);
addEventListener("keydown", (e) => { if (e.key === "Escape" && S.sel >= 0) close(); });
sec.querySelectorAll(".kc__list button").forEach((b) => b.addEventListener("click", () => openAt(+b.dataset.i)));

// la toile de la fiche suit exactement le rectangle du panneau HTML (z = 3, comme l'affiche ouverte)
function placeCard(dt) {
  const d = card.userData, pr = panel.getBoundingClientRect(), cr = canvas.getBoundingClientRect();
  const op = +getComputedStyle(panel).opacity || 0;
  const Z = 3, hz = 2 * (camera.position.z - Z) * Math.tan(THREE.MathUtils.degToRad(17.5)), wz = hz * camera.aspect;
  const W = pr.width / cr.width * wz, H = pr.height / cr.height * hz;
  const x = ((pr.left + pr.width / 2 - cr.left) / cr.width - .5) * wz, y = -((pr.top + pr.height / 2 - cr.top) / cr.height - .5) * hz;
  if (Math.abs(W - d.W) > .01 || Math.abs(H - d.H) > .01) {
    card.geometry.dispose(); card.geometry = new THREE.PlaneGeometry(W, H, ...SEG);
    d.W = W; d.H = H; d.u.uSize.value.set(W, H);
  }
  card.position.set(x, y, Z); card.visible = op > .01;
  d.u.uAlpha.value = op; d.u.uTime.value = t;
  d.sh.position.set(x + .3, y - .5, Z - .3); d.sh.scale.set(W * 1.3, H * 1.25, 1); d.sh.material.opacity = .26 * op; d.sh.visible = card.visible;
  wrinkles(d, dt);
}

const clock = new THREE.Clock(); let t = 0;
renderer.setAnimationLoop(() => {
  const r = sec.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
  const dt = Math.min(clock.getDelta(), .05); t += reduce ? 0 : dt;
  const vh = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(17.5)), vw = vh * camera.aspect;
  // le carrousel glisse doucement vers sa cible ; la vitesse fait onduler le tissu
  const target = Math.max(-.4, Math.min(DATA.length - .6, S.scroll + S.drag));
  if (S.sel < 0) S.drag = Math.max(-.4 - S.scroll, Math.min(DATA.length - .6 - S.scroll, S.drag));
  const prev = S.off; S.off += (target - S.off) * (1 - Math.exp(-dt * 3.2));
  const v = (S.off - prev) / Math.max(dt, .001); S.vel += (v - S.vel) * (1 - Math.exp(-dt * 6));
  S.open += ((S.sel >= 0 ? 1 : 0) - S.open) * (1 - Math.exp(-dt * 4.5));
  const cx = mobile ? 0 : vw * .06, cy = mobile ? vh * .02 : -vh * .03;
  posters.forEach((m) => {
    const d = m.userData, k = d.i - S.off, isSel = S.sel === d.i;
    d.sel += ((isSel ? 1 : 0) - d.sel) * (1 - Math.exp(-dt * 4.5));
    d.hover += ((hov === d.i && S.sel < 0 ? 1 : 0) - d.hover) * (1 - Math.exp(-dt * 6));
    // dans le carrousel : le long d'une diagonale, l'affiche du centre devant
    const px = cx + DIR.x * k * SP, py = cy + DIR.y * k * SP, pz = -Math.abs(k) * 1.1 + d.hover * .4;
    // ouverte : à plat, à gauche (en haut sur mobile), plus grande
    const sc = mobile ? Math.min(1.2, vh * .36 / d.H) : Math.min(1.4, vh * .58 / d.H);
    const ox = mobile ? 0 : -vw * .19, oy = mobile ? vh * .135 : -vh * .085;
    const s = d.sel, back = S.open * (1 - s);
    m.position.set(px + (ox - px) * s, py + (oy - py) * s - back * vh * .9, pz + (3 - pz) * s - back * 3);
    m.rotation.z = TILT * (1 - s);
    m.scale.setScalar(1 + (sc - 1) * s);
    d.u.uTime.value = t; d.u.uFlat.value = s * .85; d.u.uHover.value = d.hover; d.u.uDim.value = back * .4;
    d.u.uVel.value.set(DIR.x, DIR.y).multiplyScalar(-Math.max(-1.6, Math.min(1.6, S.vel)) * .45);
    // ombre portée, décalée vers le bas à droite
    d.sh.position.set(m.position.x + .35, m.position.y - .45, m.position.z - .6);
    d.sh.rotation.z = m.rotation.z; d.sh.scale.set(d.W * m.scale.x * 1.25, d.H * m.scale.y * 1.25, 1);
    d.sh.material.opacity = .3 * (1 - back);
    wrinkles(d, dt);
  });
  placeCard(dt);
  renderer.render(scene, camera);
});
