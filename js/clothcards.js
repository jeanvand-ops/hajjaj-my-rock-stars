/* 03 · Les rock stars : chaque cartel est un petit tissu crème, son texte est tissé dedans (dessiné dans la texture),
   si bien qu'il ondule et se froisse avec la toile quand le cartel arrive, repart, ou quand la souris passe dessus. */
import * as THREE from "three";
import { Cloth, VERT, FRAG, shTex } from "./cloth.js?v=v74";

const sec = document.getElementById("galerie"), pin = sec.querySelector(".pin");
const mobile = matchMedia("(max-width: 860px), (max-aspect-ratio: 4/5)").matches;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const TS = /[?&]fast/.test(location.search) ? 8 : 1;

// les chapitres de la séance, un par œuvre
const CH = [
  { ch: "Le modèle", txt: "Ses modèles sont des musiciens devenus, pour la plupart, des amis. Des icônes mondiales comme Billie Eilish aux musiciens des rues : un panthéon sans hiérarchie." },
  { ch: "Le décor", txt: "« Un de mes shootings préférés, c'est celui que j'ai fait avec Amadou et Mariam. » Inspiré des studios photo maliens, il fait poser ses modèles devant des décors colorés : nattes tissées, tissus imprimés." },
  { ch: "Le cadre", txt: "Sa signature : des objets accumulés en guise de cadre. Autour de Souad Massi, la répétition des boîtes et des emballages colorés rappelle le zellige marocain et le pop art." },
  { ch: "Le stylisme", txt: "Il habille lui-même ses modèles. Pour Alicia Keys et Swizz Beatz comme pour les autres : vêtements faits sur mesure, mais aussi lunettes, chaussettes, chapeaux et accessoires." },
  { ch: "La séance", txt: "Des séances souvent en lumière naturelle, toujours en musique. « Je mets un morceau et je photographie en rythme. C'est presque comme si je dansais avec l'appareil photo et avec le modèle. »" }
];
const W = [.16, .33, .5, .67, .84];

const canvas = document.createElement("canvas"); canvas.className = "gal__gl"; canvas.setAttribute("aria-hidden", "true");
pin.querySelector(".works").after(canvas);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(mobile ? 2 : 1.5, devicePixelRatio || 1));
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.autoClear = false; renderer.setClearColor(0x000000, 0);
const scene = new THREE.Scene();
const CAMZ = 20, FOV = 35, TANH = Math.tan(THREE.MathUtils.degToRad(FOV / 2)), ZC = 2.5;
const camera = new THREE.PerspectiveCamera(FOV, 1, .1, 100); camera.position.set(0, 0, CAMZ);
const world = (z) => { const h = 2 * (CAMZ - z) * TANH; return { h, w: h * camera.aspect }; };

/* ---------- le texte, dessiné dans la toile ---------- */
const INK = "#3a2212", MUTED = "#8a7563", BODY = "#3f3127", CREAM = "#f6f0e6";
function wrap(g, text, maxW) {
  const out = []; let line = "";
  for (const w of text.split(" ")) {
    const t = line ? line + " " + w : w;
    if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
  }
  if (line) out.push(line);
  return out;
}
function paint(card) {
  const { fig, i } = card, wCss = mobile ? Math.min(340, innerWidth - 40) : Math.min(400, Math.max(320, innerWidth * .27));
  const R = 2, pad = mobile ? 22 : 30, sz = mobile ? .88 : 1;
  const name = fig.querySelector("b").textContent, year = fig.querySelector("em").textContent;
  const c = card.cv || (card.cv = document.createElement("canvas")), g = c.getContext("2d");
  const f = (wt, px) => `${wt} ${px * sz}px "Inter Tight", system-ui, sans-serif`;
  // mesure d'abord, puis dessine
  g.font = f(400, 15.5); const lines = wrap(g, CH[i].txt, wCss - pad * 2);
  const hCss = Math.round(pad + 14 * sz + 26 * sz + 46 * sz + 18 * sz + lines.length * 23 * sz + (mobile ? 0 : 22 * sz + 2 * 36 * sz) + pad * .8);
  c.width = wCss * R; c.height = hCss * R;
  g.setTransform(R, 0, 0, R, 0, 0);
  g.fillStyle = CREAM; g.fillRect(0, 0, wCss, hCss);
  let y = pad;
  g.textBaseline = "top";
  g.font = f(500, 11); g.fillStyle = MUTED; if ("letterSpacing" in g) g.letterSpacing = "2.2px";
  g.textAlign = "left"; g.fillText("N° " + String(i + 1).padStart(2, "0"), pad, y);
  g.textAlign = "right"; g.fillText((mobile ? CH[i].ch + " · " + year : CH[i].ch).toUpperCase(), wCss - pad, y);
  y += 14 * sz + 26 * sz;
  g.textAlign = "left"; g.fillStyle = INK; g.font = f(500, 42); if ("letterSpacing" in g) g.letterSpacing = "-1.6px";
  g.fillText(name, pad - 1, y);
  y += 46 * sz + 18 * sz;
  g.font = f(400, 15.5); g.fillStyle = BODY; if ("letterSpacing" in g) g.letterSpacing = "0px";
  for (const l of lines) { g.fillText(l, pad, y); y += 23 * sz; }
  if (!mobile) {
  y += 22 * sz;
  g.font = f(500, 11); if ("letterSpacing" in g) g.letterSpacing = "1.8px";
  for (const [k, v] of [["ANNÉE", year], ["SÉRIE", "MY ROCK STARS"]]) {
    g.fillStyle = "rgba(58,34,18,.18)"; g.fillRect(pad, y, wCss - pad * 2, 1);
    g.fillStyle = MUTED; g.textAlign = "left"; g.fillText(k, pad, y + 13 * sz);
    g.fillStyle = INK; g.textAlign = "right"; g.fillText(v.toUpperCase(), wCss - pad, y + 13 * sz);
    y += 36 * sz;
  }
  }
  // la figcaption HTML garde le texte (lecteurs d'écran) et donne la place du cartel dans la mise en page
  fig.style.width = wCss + "px"; fig.style.height = hCss + "px";
  card.tex.image = c; card.tex.needsUpdate = true;
  card.wCss = wCss; card.hCss = hCss;
}

/* ---------- les cartels ---------- */
const cards = [...sec.querySelectorAll(".work")].map((w, i) => {
  const fig = w.querySelector("figcaption");
  const p = fig.querySelector("p"); if (p) p.textContent = CH[i].txt;
  fig.querySelector(".work__n").textContent = "N° " + String(i + 1).padStart(2, "0") + " · " + CH[i].ch;
  const tex = new THREE.CanvasTexture(document.createElement("canvas"));
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const cl = new Cloth(13, 16, 4, 5); cl.k = 120;   // plus de tenue : le texte reste lisible pendant le trajet
  const u = { uPos: { value: cl.tex }, uGrid: { value: new THREE.Vector2(cl.nx, cl.ny) }, uMap: { value: tex }, uSolid: { value: 0 },
    uTint: { value: new THREE.Color(1, 1, 1) }, uDim: { value: 0 }, uAlpha: { value: 1 }, uThreads: { value: new THREE.Vector2(100, 120) } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, mobile ? 30 : 44, mobile ? 38 : 56),
    new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, transparent: true }));
  m.frustumCulled = false; m.renderOrder = 1;   // l'ombre d'abord, la toile par-dessus
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, opacity: .25, depthTest: false, depthWrite: false }));
  const proxy = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial()); proxy.visible = false;
  scene.add(sh, m, proxy);
  for (let k = 0; k < cl.n; k++) cl.lag[k] = 1 - (k % cl.nx) / (cl.nx - 1);
  return { i, fig, tex, cl, u, m, sh, proxy, s: 0, o: 0, vis: false };
});
function paintAll() { cards.forEach(paint); dirty = 3; }
let dirty = 3;
(document.fonts && document.fonts.load ? Promise.all([document.fonts.load('500 42px "Inter Tight"'), document.fonts.load('400 15px "Inter Tight"')]) : Promise.resolve())
  .catch(() => {}).then(paintAll);
paintAll();
sec.classList.add("gal-gl");

function resize() {
  const r = pin.getBoundingClientRect();
  renderer.setSize(r.width, r.height, false);
  camera.aspect = r.width / r.height; camera.updateProjectionMatrix();
  dirty = 3;
}
resize();
let rt; addEventListener("resize", () => { resize(); clearTimeout(rt); rt = setTimeout(paintAll, 150); });

/* ---------- la souris froisse doucement la toile ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const cur = { x: 0, y: 0, vx: 0, vy: 0, on: 0, t: 0, obj: null };
addEventListener("pointermove", (e) => {
  if (e.pointerType === "touch") return;
  const r = canvas.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
  ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const vis = cards.filter((c) => c.vis && c.s > .9 && c.o < .1);
  const h = ray.intersectObjects(vis.map((c) => c.proxy), false)[0];
  if (!h) { cur.on = 0; return; }
  const obj = vis.find((c) => c.proxy === h.object), now = performance.now(), dt = Math.max(8, now - cur.t) / 1000;
  if (cur.on && cur.obj === obj) { cur.vx += ((h.point.x - cur.x) / dt - cur.vx) * .5; cur.vy += ((h.point.y - cur.y) / dt - cur.vy) * .5; }
  else cur.vx = cur.vy = 0;
  Object.assign(cur, { x: h.point.x, y: h.point.y, t: now, on: 1, obj });
  dirty = 2;
});
const R2 = 1.3 * 1.3, F = [0, 0, 0];
function wind(dt) {
  if (!cur.on || reduce) return null;
  const sp = Math.min(Math.hypot(cur.vx, cur.vy), 24);
  if (sp < .2) return null;
  return (x, y) => {
    const dx = x - cur.x, dy = y - cur.y, d2 = dx * dx + dy * dy;
    if (d2 > R2) return null;
    const f = (1 - d2 / R2) ** 2;
    F[0] = cur.vx * dt * dt * 4 * f; F[1] = cur.vy * dt * dt * 4 * f; F[2] = -sp * dt * dt * 5 * f;
    return F;
  };
}
if (TS > 1) window.__gcPoke = (i, u0, v0, u1, v1, n = 12) => {
  const C = cards[i], a = new THREE.Vector3(); let k = 0;
  const id = setInterval(() => {
    const t = k / n; a.set(u0 + (u1 - u0) * t - .5, v0 + (v1 - v0) * t - .5, 0).applyMatrix4(C.proxy.matrixWorld);
    Object.assign(cur, { x: a.x, y: a.y, vx: (u1 - u0) * C.cl.W * 1.6, vy: (v1 - v0) * C.cl.H * 1.6, on: 1, obj: C, t: performance.now() }); dirty = 2;
    if (++k > n) { clearInterval(id); cur.on = 0; }
  }, 120);
};

/* ---------- poses ---------- */
const ease = (x) => x * x * (3 - 2 * x);
const cl01 = (x) => Math.max(0, Math.min(1, x));
const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t, rz: a.rz + (b.rz - a.rz) * t, ry: a.ry + (b.ry - a.ry) * t });
function apply(o, L0, L1, out, k) {
  const cz = Math.cos(o.rz), sz = Math.sin(o.rz), cy = Math.cos(o.ry), sy = Math.sin(o.ry);
  const x1 = L0 * cy, z1 = -L0 * sy;
  out[k] = o.x + x1 * cz - L1 * sz; out[k + 1] = o.y + x1 * sz + L1 * cz; out[k + 2] = o.z + z1;
}

// une brise légère : le tissu n'est jamais tout à fait plat, il respire
let T = 0;
const breeze = (x, y, t) => reduce ? 0 : .07 * Math.sin(x * .9 + t * 1.1) * Math.sin(y * .7 - t * .8) + .035 * Math.sin(x * 2.1 - y * 1.3 + t * 1.7);
const clock = new THREE.Clock(); let any0 = false;
renderer.setAnimationLoop(() => {
  const r = sec.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) { clock.getDelta(); return; }
  const dt = Math.min(clock.getDelta(), 1 / 30); T += dt;
  const t3b = window.__t3b; const p = t3b ? t3b.progress() : 0;
  const cr = canvas.getBoundingClientRect(), wc = world(ZC);
  const Wd = wind(dt);
  let any = dirty > 0; dirty = Math.max(0, dirty - 1);
  for (const C of cards) {
    const c = W[C.i];
    // arrivée par la droite, la toile se pose ; départ vers le haut à droite, emportée par l'air
    const s = cl01((p - (c - .08)) / .075), o = cl01((p - (c + .038)) / .05);
    const changed = Math.abs(s - C.s) > 1e-4 || Math.abs(o - C.o) > 1e-4;
    C.s = s; C.o = o;
    const vis = s > 0 && o < 1;
    if (!vis) { if (C.vis) { C.vis = false; C.cl.placed = false; any = true; } continue; }
    C.vis = true;
    const fr = C.fig.getBoundingClientRect();
    const Wt = C.wCss / cr.width * wc.w, Ht = C.hCss / cr.height * wc.h;
    if (Math.abs(Wt - C.cl.W) > .01 || Math.abs(Ht - C.cl.H) > .01) { C.cl.resize(Wt, Ht); C.u.uThreads.value.set(Wt * 17, Ht * 17); }
    const x = ((fr.left + fr.width / 2 - cr.left) / cr.width - .5) * wc.w, y = -((fr.top + fr.height / 2 - cr.top) / cr.height - .5) * wc.h;
    const to = { x, y, z: ZC, rz: 0, ry: 0 };
    // le cartel entre par le bord droit de l'écran et ressort par le haut : on ne le voit jamais apparaître sur place
    const offX = wc.w / 2 + Wt * .75 + .6;
    // entrée et sortie par la droite, à la même hauteur : le cartel ne croise jamais la citation
    const from = { x: offX, y: y - wc.h * .03, z: ZC - .3, rz: -.05, ry: .12 };
    const exit = { x: offX, y: y + wc.h * .03, z: ZC - .3, rz: .05, ry: .12 };
    // visible : la brise anime toujours la toile
    for (let rep = 0; rep < (TS > 1 ? 4 : 1); rep++) C.cl.step(dt, (j, out) => {
      const lg = C.cl.lag[j] * .1;   // presque d'un bloc : une ondulation légère, jamais un pli
      const qi = ease(cl01((s - lg) / .9)), qo = ease(cl01((o - lg) / .9));
      apply(qo > 0 ? mix(to, exit, qo) : mix(from, to, qi), C.cl.L[j * 2], C.cl.L[j * 2 + 1], out, j * 3);
      out[j * 3 + 2] += breeze(C.cl.L[j * 2], C.cl.L[j * 2 + 1], T + C.i * 1.7);
    }, cur.obj === C ? Wd : null);
    C.proxy.position.set(x, y, ZC); C.proxy.scale.set(Wt, Ht, 1); C.proxy.updateMatrixWorld();
    C.u.uAlpha.value = 1;
    C.sh.material.opacity = .24 * Math.min(1, s * 2) * (1 - o);
    any = true;
  }
  if (!any && !any0) return;
  any0 = any;
  renderer.clear();
  for (const C of cards) {
    if (!C.vis || !C.cl.placed) continue;
    scene.children.forEach((ch) => { ch.visible = false; });
    const pi = C.cl.pins[4] * 3; C.sh.position.set(C.cl.x[pi] + .3, C.cl.x[pi + 1] - .45, C.cl.x[pi + 2] - .3); C.sh.scale.set(C.cl.W * 1.25, C.cl.H * 1.2, 1);
    C.sh.visible = C.m.visible = true;
    renderer.render(scene, camera); renderer.clearDepth();
  }
});
