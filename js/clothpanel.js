/* 05 · Le salon : l'encart des infos pratiques devient lui aussi un tissu crème.
   Son contenu HTML est recopié dans la texture de la toile (texte, boutons, filets), si bien qu'il ondule avec elle ;
   le HTML reste en place, transparent, pour les liens, le clavier et les lecteurs d'écran. */
import * as THREE from "three";
import { Cloth, VERT, FRAG, shTex } from "./cloth.js?v=v75";

const sec = document.getElementById("billets"), el = sec.querySelector(".info");
const mobile = matchMedia("(max-width: 860px), (max-aspect-ratio: 4/5)").matches;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const TS = /[?&]fast/.test(location.search) ? 8 : 1;

const canvas = document.createElement("canvas"); canvas.className = "info__gl"; canvas.setAttribute("aria-hidden", "true");
sec.prepend(canvas);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(mobile ? 2 : 1.5, devicePixelRatio || 1));
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setClearColor(0x000000, 0);
const scene = new THREE.Scene();
const CAMZ = 20, FOV = 35, TANH = Math.tan(THREE.MathUtils.degToRad(FOV / 2)), ZC = 2.5;
const camera = new THREE.PerspectiveCamera(FOV, 1, .1, 100); camera.position.set(0, 0, CAMZ);
const world = () => { const h = 2 * (CAMZ - ZC) * TANH; return { h, w: h * camera.aspect }; };

/* ---------- le HTML recopié dans une image ---------- */
const R = 2, cv = document.createElement("canvas");
function paint() {
  const box = el.getBoundingClientRect(), g = cv.getContext("2d");
  cv.width = Math.round(box.width * R); cv.height = Math.round(box.height * R);
  g.setTransform(R, 0, 0, R, 0, 0);
  // fond légèrement translucide : on devine le grand tissu quand il passe derrière
  g.clearRect(0, 0, box.width, box.height); g.fillStyle = "rgba(248,241,230,.8)"; g.fillRect(0, 0, box.width, box.height);
  // fonds et filets (boutons, séparateurs)
  for (const e of el.querySelectorAll("*")) {
    const cs = getComputedStyle(e), r = e.getBoundingClientRect(); if (!r.width) continue;
    const x = r.left - box.left, y = r.top - box.top;
    const bg = e.dataset.bg || cs.backgroundColor;
    if (bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") {
      g.fillStyle = bg; const rad = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, r.height / 2);
      g.beginPath(); g.roundRect ? g.roundRect(x, y, r.width, r.height, rad) : g.rect(x, y, r.width, r.height); g.fill();
    }
    const bt = parseFloat(cs.borderTopWidth); if (bt > 0 && e.dataset.bc) { g.fillStyle = e.dataset.bc; g.fillRect(x, y, r.width, bt); }
  }
  // le texte, mot par mot, à sa place exacte
  const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), range = document.createRange();
  g.textBaseline = "alphabetic";
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    const par = n.parentElement, cs = getComputedStyle(par); if (!n.textContent.trim()) continue;
    const color = par.dataset.color || cs.color;
    g.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    if ("letterSpacing" in g) g.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
    g.fillStyle = color;
    const m = g.measureText("Hg"), asc = m.fontBoundingBoxAscent || parseFloat(cs.fontSize) * .8, desc = m.fontBoundingBoxDescent || parseFloat(cs.fontSize) * .2;
    const txt = n.textContent, re = /\S+/g; let w;
    while ((w = re.exec(txt))) {
      range.setStart(n, w.index); range.setEnd(n, w.index + w[0].length);
      const rs = range.getClientRects(); if (!rs.length) continue;
      const r = rs[0];
      const word = cs.textTransform === "uppercase" ? w[0].toUpperCase() : w[0];
      // ligne de base : centrée dans la boîte du mot, comme le fait le navigateur
      const base = r.top - box.top + (r.height - (asc + desc)) / 2 + asc;
      g.fillText(word, r.left - box.left, base);
    }
  }
  tex.image = cv; tex.needsUpdate = true;
  return box;
}
const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

/* ---------- la toile ---------- */
const cl = new Cloth(17, 13, 8, 6); cl.k = 110;   // de la tenue : le texte reste lisible pendant l'arrivée
for (let k = 0; k < cl.n; k++) cl.lag[k] = 1 - (k % cl.nx) / (cl.nx - 1);
const u = { uPos: { value: cl.tex }, uGrid: { value: new THREE.Vector2(cl.nx, cl.ny) }, uMap: { value: tex }, uSolid: { value: 0 },
  uTint: { value: new THREE.Color(1, 1, 1) }, uDim: { value: 0 }, uAlpha: { value: 1 }, uThreads: { value: new THREE.Vector2(200, 150) } };
const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, mobile ? 40 : 64, mobile ? 52 : 48),
  new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, transparent: true }));
mesh.frustumCulled = false; mesh.renderOrder = 1;
const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, opacity: .22, depthTest: false, depthWrite: false }));
const proxy = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial()); proxy.visible = false;
scene.add(sh, mesh, proxy);

// le HTML devient transparent (il reste cliquable) ; on note ses couleurs pour les recopier
function prepare() {
  for (const e of el.querySelectorAll("*")) {
    const cs = getComputedStyle(e);
    e.dataset.color = cs.color;
    if (cs.backgroundColor !== "rgba(0, 0, 0, 0)") e.dataset.bg = cs.backgroundColor;
    if (parseFloat(cs.borderTopWidth) > 0 && !(parseFloat(cs.borderTopLeftRadius) > 0)) e.dataset.bc = cs.borderTopColor;
  }
  el.classList.add("is-cloth");
}

let box = null, dirty = 3, ready = false;
function resize() {
  const r = canvas.getBoundingClientRect();
  renderer.setSize(r.width, r.height, false);
  camera.aspect = r.width / r.height; camera.updateProjectionMatrix();
  if (ready) { box = paint(); dirty = 3; }
}
(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { prepare(); ready = true; resize(); });
let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(resize, 150); });

/* ---------- la souris ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const cur = { x: 0, y: 0, vx: 0, vy: 0, on: 0, t: 0 };
addEventListener("pointermove", (e) => {
  if (e.pointerType === "touch" || !ready) return;
  const r = canvas.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
  ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const h = ray.intersectObject(proxy, false)[0];
  if (!h) { cur.on = 0; return; }
  const now = performance.now(), dt = Math.max(8, now - cur.t) / 1000;
  if (cur.on) { cur.vx += ((h.point.x - cur.x) / dt - cur.vx) * .5; cur.vy += ((h.point.y - cur.y) / dt - cur.vy) * .5; } else cur.vx = cur.vy = 0;
  Object.assign(cur, { x: h.point.x, y: h.point.y, t: now, on: 1 }); dirty = 2;
});
const R2 = 1.5 * 1.5, F = [0, 0, 0];
function wind(dt) {
  if (!cur.on || reduce) return null;
  const sp = Math.min(Math.hypot(cur.vx, cur.vy), 24); if (sp < .2) return null;
  return (x, y) => {
    const dx = x - cur.x, dy = y - cur.y, d2 = dx * dx + dy * dy; if (d2 > R2) return null;
    const f = (1 - d2 / R2) ** 2;
    F[0] = cur.vx * dt * dt * 4 * f; F[1] = cur.vy * dt * dt * 4 * f; F[2] = -sp * dt * dt * 5 * f; return F;
  };
}
if (TS > 1) window.__ipPoke = (u0, v0, u1, v1, n = 12) => {
  const a = new THREE.Vector3(); let k = 0;
  const id = setInterval(() => {
    const t = k / n; a.set(u0 + (u1 - u0) * t - .5, v0 + (v1 - v0) * t - .5, 0).applyMatrix4(proxy.matrixWorld);
    Object.assign(cur, { x: a.x, y: a.y, vx: (u1 - u0) * cl.W * 1.6, vy: (v1 - v0) * cl.H * 1.6, on: 1, t: performance.now() }); dirty = 2;
    if (++k > n) { clearInterval(id); cur.on = 0; }
  }, 120);
};

/* ---------- poses ---------- */
const ease = (x) => x * x * (3 - 2 * x), cl01 = (x) => Math.max(0, Math.min(1, x));
const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t, rz: a.rz + (b.rz - a.rz) * t, ry: a.ry + (b.ry - a.ry) * t });
function apply(o, L0, L1, out, k) {
  const cz = Math.cos(o.rz), sz = Math.sin(o.rz), cy = Math.cos(o.ry), sy = Math.sin(o.ry);
  const x1 = L0 * cy, z1 = -L0 * sy;
  out[k] = o.x + x1 * cz - L1 * sz; out[k + 1] = o.y + x1 * sz + L1 * cz; out[k + 2] = o.z + z1;
}

let T = 0;
const breeze = (x, y, t) => reduce ? 0 : .08 * Math.sin(x * .7 + t * 1.0) * Math.sin(y * .8 - t * .75) + .035 * Math.sin(x * 1.9 - y * 1.2 + t * 1.6);
const clock = new THREE.Clock(); let lastS = -1, drawn = false;
renderer.setAnimationLoop(() => {
  const r = sec.getBoundingClientRect();
  if (!ready || r.bottom < 0 || r.top > innerHeight) { clock.getDelta(); if (drawn) { renderer.clear(); drawn = false; } return; }
  const dt = Math.min(clock.getDelta(), 1 / 30); T += dt;
  // l'encart arrive en se dépliant pendant que la section monte dans l'écran
  const s = reduce ? 1 : cl01((innerHeight * .92 - el.getBoundingClientRect().top) / (innerHeight * .55));
  const changed = Math.abs(s - lastS) > 1e-4; lastS = s;
  const W = wind(dt);
  if (!(dirty > 0 || changed || cl.awake > 0 || W || s > 0)) return;
  dirty = Math.max(0, dirty - 1);
  const cr = canvas.getBoundingClientRect(), wc = world(), b = el.getBoundingClientRect();
  const Wt = b.width / cr.width * wc.w, Ht = b.height / cr.height * wc.h;
  if (Math.abs(Wt - cl.W) > .01 || Math.abs(Ht - cl.H) > .01) { cl.resize(Wt, Ht); u.uThreads.value.set(Wt * 17, Ht * 17); }
  const x = ((b.left + b.width / 2 - cr.left) / cr.width - .5) * wc.w, y = -((b.top + b.height / 2 - cr.top) / cr.height - .5) * wc.h;
  const to = { x, y, z: ZC, rz: 0, ry: 0 };
  const from = mobile ? { x, y: y - wc.h * .35, z: ZC - 1.5, rz: .08, ry: .2 } : { x: x + wc.w * .18, y: y - wc.h * .22, z: ZC - 2, rz: -.1, ry: .35 };
  for (let rep = 0; rep < (TS > 1 ? 4 : 1); rep++) cl.step(dt, (j, out) => {
    const q = ease(cl01((s - cl.lag[j] * .15) / .85));
    apply(mix(from, to, q), cl.L[j * 2], cl.L[j * 2 + 1], out, j * 3);
    out[j * 3 + 2] += breeze(cl.L[j * 2], cl.L[j * 2 + 1], T);
  }, W);
  proxy.position.set(x, y, ZC); proxy.scale.set(Wt, Ht, 1); proxy.updateMatrixWorld();
  // ombre portée plus marquée, décalée vers le bas : l'encart se détache du fond
  sh.position.set(x + .12, y - .35, ZC - .3); sh.scale.set(Wt * 1.72 + .6, Ht * 1.72 + .6, 1); sh.material.opacity = .5 * s;
  mesh.visible = sh.visible = s > 0;
  renderer.render(scene, camera); drawn = true;
});
