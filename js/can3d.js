/* Prologue 3D « Andi walou → Andy Wahloo »
   1. une canette écrasée se reforme (morph)
   2. gros plan studio, puis elle se multiplie en colonne avec un dézoom caméra
   3. la caméra redescend le long de la colonne sous plusieurs angles
   4. les canettes forment, une à une, le cadre du portrait
   Three.js r170 : éclairage studio (environnement à bandes lumineuses), ombres,
   métal brossé, bloom et profondeur de champ. Piloté par le scroll (ScrollTrigger). */
import * as THREE from "three";
import { EffectComposer } from "./vendor/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "./vendor/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "./vendor/jsm/postprocessing/UnrealBloomPass.js";
import { BokehPass } from "./vendor/jsm/postprocessing/BokehPass.js";
import { OutputPass } from "./vendor/jsm/postprocessing/OutputPass.js";

const canvas = document.getElementById("can3d");
const section = document.querySelector(".s0");
const mobile = window.innerWidth < 860;
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ================= Rendu ================= */
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.5 : 1.75));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = !mobile;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050507);
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);

/* Studio : une boîte noire avec des bandes lumineuses (softbox) qui dessinent
   les reflets longs et le liseré lumineux sur le métal, comme en photo produit. */
function studio() {
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.BoxGeometry(40, 40, 40), new THREE.MeshBasicMaterial({ color: 0x020203, side: THREE.BackSide })));
  const strip = (w, h, intensity, color, pos) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); env.add(m);
  };
  strip(0.8, 16, 9, 0xffe1bd, [-9, 2, -6]);   // liseré chaud arrière gauche
  strip(1.0, 16, 7, 0xffffff, [9, 1, -5]);    // liseré froid arrière droit
  strip(10, 2.2, 1.6, 0xffffff, [0, 11, 2]);    // softbox du dessus
  strip(3, 10, 1.2, 0xffd9b0, [-7, 0, 9]);    // fill doux avant gauche
  strip(16, .6, 5, 0xffe7c9, [0, -3, -12]);   // bande basse arrière
  return env;
}
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(studio(), 0.015).texture;
scene.environmentIntensity = 0.6;

const key = new THREE.DirectionalLight(0xfff1e0, 1.1);
key.position.set(5, 9, 7);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, far: 60 });
key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
scene.add(key, key.target);
const rimLight = new THREE.DirectionalLight(0xffc89a, 2.2); rimLight.position.set(-6, 3, -8); scene.add(rimLight);

/* ================= Géométrie d'une canette 33 cl ================= */
const R = 0.66, H = 2.3, SEG = mobile ? 64 : 128;
const V = (r, y) => new THREE.Vector2(r, y);
const WALL_Y0 = 0.2, WALL_Y1 = H - 0.42;
function lathe(points, seg = SEG) { const g = new THREE.LatheGeometry(points, seg); g.translate(0, -H / 2, 0); return g; }
// profil lissé : une courbe continue rééchantillonnée finement, sans arêtes ni facettes
const smooth = (pts, n) => new THREE.SplineCurve(pts).getSpacedPoints(n);

// paroi (porte l'étiquette) : v va de 0 à 1 sur la hauteur de l'étiquette
const wallPts = []; for (let i = 0; i <= 50; i++) wallPts.push(V(R, WALL_Y0 + (i / 50) * (WALL_Y1 - WALL_Y0)));
const wallGeo = lathe(wallPts);
// fond embouti
const bottomGeo = lathe(smooth([V(0.0001, 0.08), V(0.25, 0.065), V(0.4, 0.02), V(0.45, 0.0), V(0.51, 0.0), V(0.57, 0.035), V(0.63, 0.11), V(R, WALL_Y0)], 90));
// épaule, col, bord roulé et couvercle avec ses rainures
const topGeo = lathe(smooth([
  V(R, WALL_Y1), V(0.655, WALL_Y1 + 0.08), V(0.63, WALL_Y1 + 0.18), V(0.595, WALL_Y1 + 0.27), V(0.575, H - 0.1),
  V(0.58, H - 0.05), V(0.592, H - 0.015), V(0.578, H), V(0.556, H - 0.008), V(0.545, H - 0.035),
  V(0.535, H - 0.085), V(0.515, H - 0.1), V(0.49, H - 0.088), V(0.43, H - 0.084), V(0.41, H - 0.094),
  V(0.39, H - 0.084), V(0.2, H - 0.08), V(0.0001, H - 0.078)
], 260));
// languette (anneau + rivet), posée à plat sur le couvercle
function tabGeometry() {
  const s = new THREE.Shape();
  const w = 0.2, h = 0.36, r = 0.09;
  s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const hole = new THREE.Path(); hole.absellipse(0, -0.06, 0.062, 0.075, 0, Math.PI * 2, true); s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.008, bevelSegments: 2, curveSegments: 16 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, H / 2 - 0.07, 0.07);
  const rivet = new THREE.CylinderGeometry(0.03, 0.035, 0.02, 16); rivet.translate(0, H / 2 - 0.07, 0.15);
  return mergeGeos([g.toNonIndexed(), rivet.toNonIndexed()]);
}
function mergeGeos(list) {
  const pos = [], nor = [], uv = [];
  list.forEach((g) => { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...(g.attributes.uv ? g.attributes.uv.array : new Float32Array(g.attributes.position.count * 2))); });
  const m = new THREE.BufferGeometry();
  m.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  m.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  m.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return m;
}
const tabGeo = tabGeometry();

/* Version écrasée : torsion, accordéon, plis — appliquée à toutes les pièces */
function crushPoint(x, y, z) {
  const h = (y + H / 2) / H;
  let a = Math.atan2(z, x); const r = Math.hypot(x, z);
  a += 0.75 * h;
  const fold = Math.sin(h * Math.PI);
  const ridges = 1 + 0.22 * fold * Math.sin(a * 5 + h * 11) + 0.09 * fold * Math.sin(a * 13 + h * 23);
  const rr = r * ridges;
  return [rr * Math.cos(a) * 1.2, y * 0.4 + 0.075 * Math.sin(h * Math.PI * 8) * fold - 0.05, rr * Math.sin(a) * 0.8];
}
function addCrush(g) {
  const pAttr = g.attributes.position, out = new Float32Array(pAttr.array.length);
  for (let i = 0; i < pAttr.count; i++) out.set(crushPoint(pAttr.getX(i), pAttr.getY(i), pAttr.getZ(i)), i * 3);
  const cg = g.clone(); cg.setAttribute("position", new THREE.BufferAttribute(out, 3)); cg.computeVertexNormals();
  if (g.userData.rows) {                       // recoud la couture du tour : normales moyennées de part et d'autre
    const nA = cg.attributes.normal, rows = g.userData.rows, last = SEG * rows, v = new THREE.Vector3(), w = new THREE.Vector3();
    for (let j = 0; j < rows; j++) {
      v.fromBufferAttribute(nA, j); w.fromBufferAttribute(nA, last + j); v.add(w).normalize();
      nA.setXYZ(j, v.x, v.y, v.z); nA.setXYZ(last + j, v.x, v.y, v.z);
    }
  }
  g.morphAttributes.position = [cg.attributes.position];
  g.morphAttributes.normal = [cg.attributes.normal];
}
[wallGeo, bottomGeo, topGeo].forEach((g) => { g.userData.rows = g.attributes.position.count / (SEG + 1); });
const heroGeos = [wallGeo, bottomGeo, topGeo, tabGeo].map((g) => { const c = g.clone(); addCrush(c); return c; });

/* ================= Matières ================= */
const COLS = { blue: "#1d4fd8", green: "#1fa64a", red: "#e5322d", yellow: "#ffd22e", pink: "#f06ba8", mauve: "#8e5bd8", cream: "#f6efe3", ink: "#0b0b0d" };
const metal = new THREE.MeshPhysicalMaterial({ color: 0xa9adb4, metalness: 1, roughness: 0.2, anisotropy: 0.3, anisotropyRotation: Math.PI / 2 });
const tabMetal = new THREE.MeshPhysicalMaterial({ color: 0x9da1a8, metalness: 1, roughness: 0.3 });
const label = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.7, roughness: 0.35, clearcoat: 0.7, clearcoatRoughness: 0.12 });

async function paintLabel() {
  try { await document.fonts.load("120px Anton"); } catch (e) {}
  const W = mobile ? 2048 : 4096, Hc = Math.round(W / 2.36);
  const mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = Hc; return [c, c.getContext("2d")]; };
  const [cc, g] = mk();          // couleur
  const [oc, o] = mk();          // ORM : vert = rugosité, bleu = métal
  const [bc, b] = mk();          // relief : les stickers sont légèrement en surépaisseur
  b.fillStyle = "#000"; b.fillRect(0, 0, W, Hc);
  const ORM_INK = "rgb(255,105,200)", ORM_STICKER = "rgb(255,60,0)", ORM_LINE = "rgb(255,70,255)";
  g.fillStyle = COLS.ink; g.fillRect(0, 0, W, Hc);
  o.fillStyle = ORM_INK; o.fillRect(0, 0, W, Hc);
  // motif fin de zellige imprimé en métal (lignes fines brillantes)
  [g, o].forEach((ctx, k) => {
    ctx.save(); ctx.strokeStyle = k ? ORM_LINE : "rgba(200,205,215,.1)"; ctx.lineWidth = 2.5 * W / 2048;
    { const st = 110 * W / 2048; for (let x = 0; x < W + st; x += st) for (let y = 0; y < Hc + st; y += st) star(ctx, x + (Math.round(y / st) % 2) * st / 2, y, 40 * W / 2048, 8, false); }
    ctx.restore();
  });
  const stickers = [
    ["ANDY WAHLOO", COLS.yellow, COLS.ink], ["MY ROCK STARS", COLS.red, COLS.cream], ["ANDI WALOU", COLS.cream, COLS.ink],
    ["LARACHE", COLS.blue, COLS.cream], ["LONDON", COLS.green, COLS.ink], ["SOUND SYSTEM", COLS.pink, COLS.ink],
    ["GNAWA", COLS.mauve, COLS.cream], ["1432", COLS.yellow, COLS.blue], ["ACID ARAB", COLS.cream, COLS.red],
    ["CAMDEN", COLS.red, COLS.yellow], ["KENTISH TOWN", COLS.blue, COLS.yellow], ["HAJJAJ", COLS.green, COLS.cream]
  ];
  const rnd = mulberry(11);
  let i = 0;
  const S = W / 2048;
  for (let x = 40 * S; x < W - 140 * S; x += (230 + rnd() * 50) * S) {
    for (let k = 0; k < 2; k++) {
      const [txt, bg, fg] = stickers[i++ % stickers.length];
      const y = Hc * (k ? .7 : .3) + (rnd() - .5) * Hc * .2;
      const rot = (rnd() - .5) * .5, shape = i % 4;
      [[g, false], [o, true], [b, true]].forEach(([ctx, orm], layer) => {
        ctx.save(); ctx.translate(x + 100 * S, y); ctx.rotate(rot); ctx.scale(S * 1.25, S * 1.25);
        if (layer === 0) { ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3; }
        const edge = layer === 2 ? "#fff" : orm ? ORM_STICKER : COLS.cream, fill = layer === 2 ? "#fff" : orm ? ORM_STICKER : bg;
        ctx.fillStyle = edge;
        if (shape === 0) { rr(ctx, -95, -50, 190, 100, 22); ctx.fill(); ctx.fillStyle = fill; rr(ctx, -87, -42, 174, 84, 16); ctx.fill(); }
        else if (shape === 1) { ctx.beginPath(); ctx.arc(0, 0, 78, 0, 7); ctx.fill(); ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(0, 0, 70, 0, 7); ctx.fill(); }
        else if (shape === 2) { star(ctx, 0, 0, 92, 8, true); ctx.fillStyle = fill; star(ctx, 0, 0, 82, 8, true); }
        else { rr(ctx, -112, -38, 224, 76, 38); ctx.fill(); ctx.fillStyle = fill; rr(ctx, -104, -30, 208, 60, 30); ctx.fill(); }
        ctx.shadowColor = "transparent";
        if (!orm) {
          ctx.fillStyle = fg; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          const size = txt.length > 9 ? 26 : txt.length > 6 ? 34 : 46;
          ctx.font = `${size}px Anton, Impact, sans-serif`;
          const words = txt.split(" ");
          words.forEach((w, j) => ctx.fillText(w, 0, (j - (words.length - 1) / 2) * size * 1.05));
        }
        ctx.restore();
      });
    }
  }
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; };
  label.map = tex(cc, true);
  label.roughnessMap = tex(oc, false);
  label.metalnessMap = label.roughnessMap;
  label.roughness = 1; label.metalness = 1;
  label.bumpMap = tex(bc, false); label.bumpScale = 0.6;
  label.needsUpdate = true;
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function star(g, x, y, r, n, fill) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n; const rad = i % 2 ? r * .55 : r; g.lineTo(x + rad * Math.cos(a), y + rad * Math.sin(a)); }
  g.closePath(); fill ? g.fill() : g.stroke();
}
function mulberry(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
paintLabel();

/* ================= La canette héroïne ================= */
const hero = new THREE.Group();
const heroParts = heroGeos.map((g, i) => {
  const m = new THREE.Mesh(g, [label, metal, metal, tabMetal][i]);
  m.morphTargetInfluences = [1]; m.castShadow = m.receiveShadow = true; hero.add(m); return m;
});
scene.add(hero);

// gouttes de condensation
const DROPS = mobile ? 90 : 200;
const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8),
  new THREE.MeshPhysicalMaterial({ color: 0xe8efff, metalness: 0.1, roughness: 0, clearcoat: 1, transparent: true, opacity: 0, depthWrite: false }), DROPS);
{
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), z = new THREE.Vector3(0, 0, 1), n = new THREE.Vector3();
  const rnd = mulberry(42);
  for (let i = 0; i < DROPS; i++) {
    const a = rnd() * Math.PI * 2, y = -H / 2 + WALL_Y0 + rnd() * (WALL_Y1 - WALL_Y0);
    const size = 0.004 + Math.pow(rnd(), 4) * 0.012;
    n.set(Math.cos(a), 0, Math.sin(a));
    v.copy(n).multiplyScalar(R + size * .2).setY(y);
    q.setFromUnitVectors(z, n); s.set(size, size * 1.3, size * .4);
    drops.setMatrixAt(i, m4.compose(v, q, s));
  }
}
hero.add(drops);

/* ================= Le cadre : positions finales ================= */
const FS = 0.2;                                    // échelle d'une canette du cadre
const stepX = 2 * R * FS * 1.06, stepY = H * FS * 1.03;
const NX = 9, NY = 7;                              // cases du cadre, coins compris
const slots = [];
const fx0 = -((NX - 1) / 2) * stepX, fy0 = ((NY - 1) / 2) * stepY;
for (let i = 0; i < NX; i++) slots.push([fx0 + i * stepX, fy0]);                         // haut, gauche → droite
for (let j = 1; j < NY; j++) slots.push([fx0 + (NX - 1) * stepX, fy0 - j * stepY]);      // droite, haut → bas
for (let i = NX - 2; i >= 0; i--) slots.push([fx0 + i * stepX, fy0 - (NY - 1) * stepY]); // bas, droite → gauche
for (let j = NY - 2; j >= 1; j--) slots.push([fx0, fy0 - j * stepY]);                    // gauche, bas → haut
const N = slots.length;                            // 28 canettes, l'héroïne comprise
const innerW = (NX - 2) * stepX, innerH = (NY - 2) * stepY;
const frameW = NX * stepX, frameH = NY * stepY;

// le portrait, dans la scène 3D, au centre du cadre
const portraitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
new THREE.TextureLoader().load("assets/img/billie-eilish.jpg", (tx) => { tx.colorSpace = THREE.SRGBColorSpace; portraitMat.map = tx; portraitMat.needsUpdate = true; });
const pH = Math.min(innerH * 0.97, innerW * 0.97 * 1766 / 1283);
const portrait = new THREE.Mesh(new THREE.PlaneGeometry(pH * 1283 / 1766, pH), portraitMat);
portrait.position.z = -0.25; scene.add(portrait);

/* La toile de fond : quand la crise est passée, le studio s'allume.
   Un tissu imprimé saturé, comme ceux que Hajjaj tend derrière ses modèles (motif original). */
const backdropMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
{
  const c = document.createElement("canvas"); c.width = 2048; c.height = 1280; const g = c.getContext("2d");
  g.fillStyle = COLS.red; g.fillRect(0, 0, c.width, c.height);
  const T = 160, pal = [COLS.yellow, COLS.green, COLS.blue, COLS.pink, COLS.cream];
  for (let y = 0, r = 0; y < c.height + T; y += T, r++) for (let x = 0, q = 0; x < c.width + T; x += T, q++) {
    const cx = x + (r % 2) * T / 2;
    g.fillStyle = pal[(q + r * 2) % pal.length]; star(g, cx, y, T * 0.36, 8, true);
    g.fillStyle = COLS.red; g.beginPath(); g.arc(cx, y, T * 0.12, 0, 7); g.fill();
    g.fillStyle = COLS.yellow; g.beginPath(); g.arc(cx + T / 2, y + T / 2, T * 0.07, 0, 7); g.fill();
  }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  backdropMat.map = tx;
}
const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), backdropMat);
backdrop.position.z = -9; backdrop.visible = false; backdrop.renderOrder = -1; scene.add(backdrop);

/* ================= Les clones (instanciés) ================= */
const NC = N - 1;
const cloneParts = [wallGeo, bottomGeo, topGeo, tabGeo].map((g, i) => {
  const im = new THREE.InstancedMesh(g, [label, metal, metal, tabMetal][i], NC);
  im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im); return im;
});

/* Disposition « colonne » (la multiplication) : les canettes couchées côte à côte
   le long d'une diagonale, comme sur la référence, chacune un peu tournée. */
const colDir = new THREE.Vector3(0.5, 1, -0.45).normalize();
const colAxis = new THREE.Vector3().crossVectors(colDir, new THREE.Vector3(0, 0, 1)).normalize();
const colSpacing = 2 * R * 1.07;
const colBase = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), colAxis);
const order = [];                                  // place k de chaque clone dans la colonne : +1, -1, +2, -2…
for (let c = 0; c < NC; c++) order.push((c % 2 ? -1 : 1) * (Math.floor(c / 2) + 1));
const K = Math.max(...order.map(Math.abs));
function colPose(k, out) {
  out.pos.copy(colDir).multiplyScalar(k * colSpacing);
  out.quat.setFromAxisAngle(colAxis, k * 0.55).multiply(colBase);
}
const frameQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.55, 0));
// chaque canette a une place k dans la colonne (héroïne : k = 0) et une case du cadre :
// la colonne s'enroule dans le cadre, dans l'ordre.
const kMin = Math.min(0, ...order);
const slotOfK = (k) => k - kMin;
// direction d'arrivée des clones : perpendiculaire à la colonne, depuis le fond.
// Toutes glissent dans la même direction : leur écart le long de la colonne ne change jamais.
const flyDir = new THREE.Vector3().crossVectors(colDir, colAxis).normalize();
if (flyDir.z > 0) flyDir.negate();
const GAP = Math.hypot(H, 2 * R) * FS * 1.18;     // écart qui permet de pivoter sans se toucher
const LANE = 2 * R * FS * 1.15;                    // couloirs de profondeur, plus larges qu'une canette
const laneZ = (k) => 1 - LANE * (k - kMin);

/* ================= Caméra : trajectoire en images clés ================= */
let finalZ = 9;
function fitFinal() {
  const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  finalZ = Math.max((frameH / 0.68) / (2 * tanH), (frameW / 0.88) / (2 * tanH * camera.aspect));
}
let keys = [];
const posCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(), new THREE.Vector3(1, 1, 1)], false, "centripetal");
const tgtCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(), new THREE.Vector3(1, 1, 1)], false, "centripetal");
function buildCurves() {
  const face = [[0, -frameH * .06, finalZ], [0, -frameH * .06, 0]];
  keys = [
    // p,    position caméra,      cible
    [0.00, [0.4, 0.6, 6.4],        [0, -0.1, 0]],   // la canette écrasée
    [0.20, [-3.1, 1.5, 6.7],       [0, 0, 0]],    // elle se reforme, on tourne autour
    [0.31, [1.7, 3.6, 4.9],        [0, 0.35, 0]],   // gros plan sur le couvercle
    [0.38, [3.8, 1.4, 9.5],        [0, 0.2, 0]],    // elle se couche, on recule
    [0.52, [7, 3, 20],             [0, 1.5, 0]],    // elle se multiplie : grand dézoom
    [0.62, [-12, 15, 14],          [0, 6, 0]],      // plongée le long de la colonne
    [0.71, [9, -6, 13],            [0, -1.5, 0]],   // contre-plongée, la colonne se resserre
    [0.80, [-6.5, 2.5, 12.5],      [0, 0, -2]],     // les canettes glissent dans leurs couloirs
    [0.88, face[0], face[1]],                        // face au cadre
    [1.00, face[0], face[1]]
  ];
  // sur écran étroit, les gros plans reculent pour garder la canette entière
  const far = camera.aspect < 0.9 ? 1.75 : 1;
  keys.slice(0, 4).forEach((k) => { k[1] = k[1].map((v, i) => k[2][i] + (v - k[2][i]) * far); });
  posCurve.points = keys.map((k) => new THREE.Vector3(...k[1]));
  tgtCurve.points = keys.map((k) => new THREE.Vector3(...k[2]));
}
function curveParam(p) {
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i][0], b = keys[i + 1][0];
    if (p <= b) { const t = (p - a) / (b - a); const e = t * t * (3 - 2 * t); return (i + (0.35 * t + 0.65 * e)) / (keys.length - 1); }
  }
  return 1;
}

/* ================= Post-traitement (ordinateur) ================= */
let composer = null, bokeh = null;
if (!mobile) {
  const rt = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  bokeh = new BokehPass(scene, camera, { focus: 5, aperture: 0.002, maxblur: 0.009 });
  composer.addPass(bokeh);
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(512, 512), 0.28, 0.5, 0.92));
  composer.addPass(new OutputPass());
}

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  if (composer) composer.setSize(w, h);
  fitFinal(); buildCurves();
  { const hh = 2 * (finalZ + 9) * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * 1.15;
    const ww = hh * camera.aspect; const k = Math.max(ww / 1.6, hh); backdrop.scale.set(k * 1.6, k, 1); backdrop.position.y = -frameH * .06; }
}
window.addEventListener("resize", resize); resize();

/* ================= Scroll ================= */
let p = 0;
ScrollTrigger.create({ trigger: section, start: "top top", end: "bottom bottom", onUpdate(self) { p = self.progress; } });
const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => x * x * (3 - 2 * x);
const easeIO = (x) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const easeOut = (x) => 1 - Math.pow(1 - x, 3);
let pS = 0;                                         // progression lissée : tout glisse, rien ne saute
const seg = (a, b) => ease(clamp((pS - a) / (b - a)));
const lin = (a, b) => clamp((pS - a) / (b - a));

let visible = true;
new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(section);

const m4 = new THREE.Matrix4(), vS = new THREE.Vector3(), qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), vP = new THREE.Vector3();
const spinQ = new THREE.Quaternion(), eul = new THREE.Euler();
const camPos = new THREE.Vector3(), camTgt = new THREE.Vector3();
const clock = new THREE.Clock();
const G = {};                                       // étapes globales, calculées une fois par image

/* Pose d'une canette de place k. Chaque étape est globale et sans collision :
   1. arrivée : glissement perpendiculaire à la colonne
   2. contraction : taille et écart diminuent ensemble (écart toujours > diamètre)
   3. redressement + couloir de profondeur (projections à l'écran disjointes)
   4. glissement vers la case, chacune dans son couloir
   5. avancée jusqu'au plan du cadre (cases disjointes) */
function canPose(k, em, t, outPos, outQuat, startQuat) {
  const size = THREE.MathUtils.lerp(1, FS, G.sh);
  const spacing = THREE.MathUtils.lerp(colSpacing, GAP, G.sh);
  outPos.copy(colDir).multiplyScalar(k * spacing);
  if (em < 1) outPos.addScaledVector(flyDir, 26 * Math.pow(1 - em, 1.4));
  outPos.addScaledVector(colAxis, Math.sin(t * 0.8 + k * 1.7) * 0.05 * size * (1 - G.up));
  if (startQuat) outQuat.copy(startQuat);
  else outQuat.setFromAxisAngle(colAxis, k * 0.55 + (1 - em) * 4).multiply(colBase);
  outQuat.slerp(frameQuat, G.up);
  outPos.z = THREE.MathUtils.lerp(outPos.z, laneZ(k), G.up);
  const s = slotOfK(k), slot = slots[s], d = s / N;
  const gxy = easeIO(clamp((G.xy - d * 0.45) / 0.55));
  outPos.x = THREE.MathUtils.lerp(outPos.x, slot[0], gxy);
  outPos.y = THREE.MathUtils.lerp(outPos.y, slot[1], gxy);
  const gz = easeIO(clamp((G.z - d * 0.35) / 0.65));
  outPos.z = THREE.MathUtils.lerp(outPos.z, 0, gz);
  return size;
}

renderer.setAnimationLoop(() => {
  if (!visible) return;
  const dt = Math.min(clock.getDelta(), 0.1), t = clock.elapsedTime;
  pS = reduce ? p : pS + (p - pS) * (1 - Math.exp(-dt * 5.5));
  const reform = seg(.04, .2);                       // la canette se reforme
  const align = easeIO(lin(.3, .37));                // elle se couche dans la colonne
  const multiply = lin(.38, .58);                    // elle se multiplie
  G.sh = easeIO(lin(.62, .7));
  G.up = easeIO(lin(.7, .755));
  G.xy = lin(.755, .82);
  G.z = lin(.82, .87);
  const reveal = seg(.885, .935);                    // le portrait apparaît

  /* --- héroïne --- */
  heroParts.forEach((m) => { m.morphTargetInfluences[0] = 1 - reform; });
  drops.material.opacity = .35 * seg(.2, .27) * (1 - seg(.36, .44));
  const idle = reduce ? 0 : t * 0.25;
  spinQ.setFromEuler(eul.set(0.25 * (1 - reform) + 0.12, idle + pS * 6, -0.35 * (1 - reform) - 0.1));
  qB.setFromAxisAngle(colAxis, 0).multiply(colBase);
  spinQ.slerp(qB, align);
  const hs = canPose(0, 1, t, hero.position, hero.quaternion, spinQ);
  hero.position.addScaledVector(colAxis, -Math.sin(t * 0.8) * 0.05 * hs * (1 - G.up) * (1 - align));
  hero.scale.setScalar(G.sh > 0 ? hs : 0.85 + reform * 0.15);

  /* --- clones --- */
  for (let c = 0; c < NC; c++) {
    const k = order[c];
    const em = easeOut(clamp((multiply - (Math.abs(k) - 1) / K * 0.6) / 0.4));
    const size = canPose(k, em, t, vP, qA, null);
    vS.setScalar(em > 0.0005 ? size : 0.0001);
    m4.compose(vP, qA, vS);
    for (const im of cloneParts) im.setMatrixAt(c, m4);
  }
  for (const im of cloneParts) im.instanceMatrix.needsUpdate = true;

  /* --- portrait --- */
  portraitMat.opacity = reveal;
  portrait.visible = reveal > 0.001;
  const joy = seg(.845, .9);                         // la crise est passée : la couleur arrive
  backdropMat.opacity = joy; backdrop.visible = joy > 0.001;
  renderer.toneMappingExposure = 1 + joy * 0.25;
  scene.environmentIntensity = 0.6 + joy * 0.35;

  /* --- caméra --- */
  const u = curveParam(p);
  posCurve.getPoint(u, camPos); tgtCurve.getPoint(u, camTgt);
  camera.position.copy(camPos); camera.lookAt(camTgt);

  if (composer) {
    bokeh.uniforms.focus.value = camPos.distanceTo(camTgt);
    bokeh.uniforms.aperture.value = 0.0022 * (1 - seg(.82, .88));
    composer.render();
  } else renderer.render(scene, camera);
});

/* outil de vérification (…/index.html?debug) : poses de toutes les canettes à une progression donnée */
if (location.search.includes("debug")) {
  window.__cans = (pp) => {
    const save = pS; pS = pp;
    const multiply = lin(.38, .58), align = easeIO(lin(.3, .37));
    G.sh = easeIO(lin(.62, .7)); G.up = easeIO(lin(.7, .755)); G.xy = lin(.755, .82); G.z = lin(.82, .87);
    const out = [], up = new THREE.Vector3();
    const push = (pos, q, s) => { up.set(0, 1, 0).applyQuaternion(q); out.push([pos.x, pos.y, pos.z, up.x, up.y, up.z, s]); };
    const q0 = new THREE.Quaternion().copy(colBase), pos = new THREE.Vector3(), q = new THREE.Quaternion();
    if (align >= 1) { const s = canPose(0, 1, 0, pos, q, q0); push(pos, q, s); }
    for (let c = 0; c < NC; c++) {
      const k = order[c];
      const em = easeOut(clamp((multiply - (Math.abs(k) - 1) / K * 0.6) / 0.4));
      if (em <= 0.0005) continue;
      const s = canPose(k, em, 0, pos, q, null); push(pos, q, s);
    }
    pS = save; return { R, H, cans: out };
  };
}
