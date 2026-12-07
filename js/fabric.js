/* Le tissu : trois longues étoffes de soie en WebGL (Three.js).
   Elles s'enroulent comme dans un atelier de teinturier, puis l'une d'elles se déploie
   en grand décor tendu derrière les œuvres, comme les fonds textiles des portraits de Hajjaj.
   Tout l'état vient de window.G (calculé au scroll dans main.js). */
import * as THREE from "three";
import { FABRICS } from "./patterns.js";

const G = window.G;
const mobile = matchMedia("(max-width: 860px), (max-aspect-ratio: 4/5)").matches;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const canvas = document.getElementById("cloth");

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100); camera.position.set(0, 0, 24);

/* Lumière chaude de fin d'après-midi : une fenêtre dorée, un liseré, un studio doux */
function studio() {
  const env = new THREE.Scene(); env.background = new THREE.Color(0x2a1a10);
  const box = (w, h, color, pos, i = 1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(...pos); m.lookAt(0, 0, 0); env.add(m); };
  box(14, 10, 0xffd9a8, [-8, 6, 9], 3);     // grande fenêtre dorée
  box(3, 16, 0xffb877, [9, 2, -6], 2.4);    // liseré arrière
  box(16, 3, 0xfff1de, [0, 12, 0], 1.4);    // plafond
  box(20, 4, 0x6b3b1d, [0, -9, 4], 1);      // sol chaud
  return env;
}
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(studio(), 0.02).texture;
scene.environmentIntensity = .55;
const key = new THREE.DirectionalLight(0xffd3a0, 2.7); key.position.set(-6, 8, 10); scene.add(key);
const fill = new THREE.DirectionalLight(0xbac8ff, .35); fill.position.set(8, -3, 6); scene.add(fill);
const rim = new THREE.DirectionalLight(0xffa860, 1.7); rim.position.set(3, 5, -10); scene.add(rim);
scene.add(new THREE.HemisphereLight(0xfff0dc, 0x6b4127, .45));

/* Les tissus */
const maxAniso = renderer.capabilities.getMaxAnisotropy();
const TEX = {};
for (const [k, f] of Object.entries(FABRICS)) {
  const t = new THREE.CanvasTexture(f());
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, maxAniso);
  TEX[k] = t;
}
window.FABRIC_KEYS = Object.keys(TEX);

const VERT_HEAD = /* glsl */`
uniform float uTime, uPhase, uOff, uLen, uWid, uAmp, uTwist, uRad, uDeploy, uPinch, uWave, uSweep, uBump, uBeat, uCell;
uniform vec2 uFlat; uniform vec3 uPos, uAway;
varying vec2 vPat; varying float vMix, vAO, vEdge;
float dvOf(float v) { return smoothstep(0.0, 1.0, clamp(uDeploy * 1.7 - (1.0 - v) * 0.7, 0.0, 1.0)); }
vec3 ribbon(vec2 q) {
  float u = q.x, v = q.y, s = v * uLen, ph = uPhase + uOff;
  vec3 c = vec3(uRad * sin(s * .42 + ph) + .9 * sin(s * .17 + ph * .6), (v - .5) * uLen, uRad * cos(s * .42 + ph) * 1.2);
  float th = s * uTwist + ph * .8 + .7 * sin(s * .3 + ph);
  float kn = fract(v * 1.6 + uPhase * .04 + uOff * .1) - .5;
  float pinch = 1.0 - uPinch * exp(-kn * kn * 60.0);
  vec3 wd = normalize(vec3(cos(th), .15 * sin(th * .7), sin(th)));
  vec3 nd = vec3(-sin(th), 0.0, cos(th));
  float beat = 1.0 + uBeat * .9;
  float folds = uAmp * beat * (sin(u * 9.0 + s * 1.3 - uTime * 1.1 + uOff) * .2 + sin(u * 21.0 - s * 2.1 + uTime * .7) * .06 + sin(s * .9 + uTime * .8) * u * u);
  return c + wd * (u * uWid * pinch) + nd * folds + uPos + uAway;
}
vec3 flatP(vec2 q) {
  float x = q.x * uFlat.x, y = (q.y - .5) * uFlat.y;
  float z = uWave * (sin(x * .35 + uTime * .7) * .45 + sin(y * .5 - uTime * .5 + x * .1) * .3 + sin(x * 1.3 - y * .7 + uTime) * .08);
  z += uBump * exp(-pow(x - uSweep * uFlat.x * .5, 2.0) * .12) * 1.6;
  return vec3(x, y, z);
}
vec3 clothP(vec2 q) {
  float d = dvOf(q.y);
  vec3 p = mix(ribbon(q), flatP(q), d);
  // pendant qu'il se déploie, le tissu gonfle vers nous comme une voile, puis retombe à plat
  p.z += sin(d * 3.14159) * (1.6 + .9 * sin(q.x * 4.0 + uTime * 1.3)) ;
  return p;
}
`;

function makeRibbon(o) {
  const geo = new THREE.PlaneGeometry(1, 1, mobile ? 36 : 72, mobile ? 260 : 520);
  geo.translate(0, .5, 0);                       // uv : x ∈ [-.5,.5] en travers, y ∈ [0,1] en long
  const U = {
    uTime: { value: 0 }, uPhase: { value: 0 }, uOff: { value: o.off }, uLen: { value: 17 }, uWid: { value: o.wid }, uAmp: { value: 1 },
    uTwist: { value: o.twist }, uRad: { value: 1.2 }, uDeploy: { value: 0 }, uPinch: { value: .3 }, uWave: { value: 0 }, uSweep: { value: -2 },
    uBump: { value: 0 }, uBeat: { value: 0 }, uCell: { value: 2.6 }, uFlat: { value: new THREE.Vector2(27, 16) },
    uPos: { value: new THREE.Vector3() }, uAway: { value: new THREE.Vector3() },
    uTexA: { value: TEX[o.tex] }, uTexB: { value: TEX[o.tex] }
  };
  const mat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .46, metalness: 0, sheen: 1, sheenRoughness: .32, sheenColor: new THREE.Color(0xfff0dc), side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = VERT_HEAD + sh.vertexShader
      .replace("#include <beginnormal_vertex>", `
        vec2 q = vec2(position.x, position.y);
        float e = .002;
        vec3 P = clothP(q), Pu = clothP(q + vec2(e, 0.)), Pv = clothP(q + vec2(0., e));
        vec3 objectNormal = normalize(cross(Pu - P, Pv - P));
        float d = dvOf(q.y);
        vPat = vec2(q.x * mix(uWid, uFlat.x, d), q.y * mix(uLen, uFlat.y, d)) / uCell;
        float coord = mix(q.y * 2. - 1., q.x * 2., d);
        vMix = smoothstep(uSweep + .12, uSweep - .12, coord);
        vec3 R = ribbon(q) - uPos - uAway;
        vAO = mix(.72 + .28 * smoothstep(-1.5, 1.5, dot(R, vec3(0., 0., 1.)) * .8), 1., d);
        vEdge = abs(q.x);`)
      .replace("#include <begin_vertex>", "vec3 transformed = P;");
    sh.fragmentShader = "uniform sampler2D uTexA, uTexB;\nvarying vec2 vPat; varying float vMix, vAO, vEdge;\n" + sh.fragmentShader
      .replace("#include <map_fragment>", `
        vec3 fab = mix(texture2D(uTexA, vPat).rgb, texture2D(uTexB, vPat).rgb, vMix);
        fab = pow(fab, vec3(2.2));
        diffuseColor.rgb *= fab * vAO * (1. - smoothstep(.47, .5, vEdge) * .25);`);
  };
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; scene.add(mesh);
  return { mesh, U, o };
}
// trois étoffes : safran (la principale), rose kilim, bleu Majorelle
const R = [
  makeRibbon({ tex: "safran", off: 0, wid: 3.6, twist: .2, dx: 0, dz: 0, away: [0, 0, 0] }),
  makeRibbon({ tex: "rose", off: 2.2, wid: 2.4, twist: .26, dx: -1.6, dz: -1.5, away: [-14, 6, -4] }),
  makeRibbon({ tex: "majorelle", off: 4.3, wid: 2.1, twist: .3, dx: 1.7, dz: -2.6, away: [14, -6, -4] })
];
// les textures en mémoire ne sont décodées par le GPU qu'au premier rendu : on évite ainsi un à-coup plus tard
renderer.compile(scene, camera);

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  const vh = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(17.5)), vw = vh * camera.aspect;
  R.forEach((r) => r.U.uFlat.value.set(vw * 1.16, vh * 1.16));
  scene.scale.setScalar(mobile ? .78 : 1);
}
addEventListener("resize", resize); resize();

const clock = new THREE.Clock();
let t = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), .05);
  if (!reduce) t += dt * (1 + G.speed);
  const tex = window.FABRIC_KEYS;
  R.forEach((r, i) => {
    const U = r.U, o = r.o;
    U.uTime.value = t;
    U.uPhase.value = t * .18 + G.scroll * .0009;
    U.uAmp.value = G.amp; U.uPinch.value = G.pinch; U.uBeat.value = G.beat * (G.beatPulse || 0);
    U.uRad.value = 1.2 * G.spread;
    U.uPos.value.set(G.gx + o.dx * G.spread, G.gy, o.dz * G.spread);
    const away = i === 0 ? 0 : G.away;
    U.uAway.value.set(o.away[0] * away, o.away[1] * away, o.away[2] * away);
    if (i === 0) {
      U.uDeploy.value = G.deploy; U.uWave.value = G.wave;
      // l'index de tissu est continu : la vague passe et remplace un motif par le suivant
      const k = Math.max(0, G.tex), a = Math.floor(k), f = k - a;
      U.uTexA.value = TEX[G.seq[Math.min(a, G.seq.length - 1)]];
      U.uTexB.value = TEX[G.seq[Math.min(a + 1, G.seq.length - 1)]];
      U.uSweep.value = -1.25 + f * 2.5;
      U.uBump.value = Math.sin(Math.PI * f) * G.deploy;
    } else {
      U.uTexB.value = TEX.gnawa; U.uSweep.value = -1.25 + G.gnawa * 2.5;
    }
  });
  renderer.render(scene, camera);
});
document.body.classList.add("gl-ready");
