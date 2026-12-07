/* Le tissu : une seule grande étoffe de soie en WebGL (Three.js).
   Une seule pièce de tissu, large, aux plis longs et souples : elle ne peut pas traverser
   une autre étoffe, et ses plis restent assez doux pour ne jamais se recouper.
   Ombres portées sur elle-même, creux assombris, trame visible de près : elle doit faire vraie.
   Dans l'accroche, elle passe devant et derrière le mot géant HAJJAJ.
   Tout l'état vient de window.G (calculé au scroll dans main.js). */
import * as THREE from "three";
import { FABRICS, threads, grain } from "./patterns.js?v=v15";

const G = window.G;
const mobile = matchMedia("(max-width: 860px), (max-aspect-ratio: 4/5)").matches;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const canvas = document.getElementById("cloth");

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100); camera.position.set(0, 0, 24);

/* Lumière de studio chaude : une grande fenêtre, un liseré, des ombres franches */
function studio() {
  const env = new THREE.Scene(); env.background = new THREE.Color(0x1a110b);
  const box = (w, h, color, pos, i = 1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(...pos); m.lookAt(0, 0, 0); env.add(m); };
  box(14, 10, 0xffd9a8, [-8, 6, 9], 2.6);
  box(3, 16, 0xffb877, [9, 2, -6], 2.2);
  box(16, 3, 0xfff1de, [0, 12, 0], 1.2);
  box(20, 4, 0x5a301a, [0, -9, 4], 1);
  return env;
}
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(studio(), 0.02).texture;
scene.environmentIntensity = .34;
const key = new THREE.DirectionalLight(0xffd6a6, 3.8); key.position.set(-7, 9, 12);
key.castShadow = true; key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
Object.assign(key.shadow.camera, { left: -18, right: 18, top: 16, bottom: -16, near: 1, far: 50 });
key.shadow.bias = -.0004; key.shadow.normalBias = .06; key.shadow.radius = 6;
scene.add(key);
const fill = new THREE.DirectionalLight(0xbcc9ff, .3); fill.position.set(8, -3, 6); scene.add(fill);
const rim = new THREE.DirectionalLight(0xffa860, 1.6); rim.position.set(4, 6, -10); scene.add(rim);
scene.add(new THREE.HemisphereLight(0xfff0dc, 0x4a2c18, .2));

/* Les motifs */
const maxAniso = renderer.capabilities.getMaxAnisotropy();
const TEX = {};
for (const [k, f] of Object.entries(FABRICS)) {
  const t = new THREE.CanvasTexture(f());
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, maxAniso);
  TEX[k] = t;
}
const nrm = new THREE.CanvasTexture(threads()); nrm.wrapS = nrm.wrapT = THREE.RepeatWrapping; nrm.repeat.set(16, 44); nrm.anisotropy = Math.min(8, maxAniso);
const grn = new THREE.CanvasTexture(grain()); grn.wrapS = grn.wrapT = THREE.RepeatWrapping; grn.anisotropy = Math.min(8, maxAniso);

const NOISE = /* glsl */`
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;} vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);} vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);
vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;i=mod289(i);
vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);
vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;
return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));}
`;
const CLOTH = /* glsl */`
uniform float uTime, uPhase, uLen, uWid, uAmp, uDeploy, uWave, uSweep, uBump, uBeat, uCell, uLift;
uniform vec2 uFlat; uniform vec3 uPos;
${NOISE}
float dvOf(float v) { return smoothstep(0.0, 1.0, clamp(uDeploy * 1.7 - (1.0 - v) * 0.7, 0.0, 1.0)); }
// relief du tissu le long de sa normale : grands gonflements + longs plis parallèles
float relief(vec2 q) {
  float u = q.x, s = q.y * uLen, t = uTime;
  float big = snoise(vec3(u * 1.1, s * .11 - uPhase * .5, t * .12));
  float warp = snoise(vec3(u * .7 + 4.0, s * .09 - uPhase * .3, t * .08));
  float f = sin((u * 5.2 + warp * 1.3 + big * .5) * 3.14159 + s * .05);
  f = sign(f) * pow(abs(f), .75);
  float edge = smoothstep(.28, .5, abs(u));
  float flutter = snoise(vec3(u * 3.0, s * .5 - t * .7 - uPhase, t * .5)) * edge;
  return uAmp * (big * 1.15 + f * (.32 + .18 * big) * (1.0 + uBeat * .8) + flutter * .55);
}
vec3 ribbon(vec2 q) {
  float u = q.x, v = q.y, s = v * uLen, ph = uPhase;
  // ligne centrale : une grande S qui traverse l'écran, et qui passe devant puis derrière le plan du texte
  vec3 c = vec3(2.6 * sin(s * .16 + ph * .7) + 1.2 * sin(s * .07 - ph * .4), (v - .5) * uLen, 2.4 * sin(s * .21 - ph * .9 + 1.3) + uLift);
  // la largeur tourne doucement : on voit l'endroit puis l'envers, sans jamais replier le tissu sur lui-même
  float th = .9 * sin(s * .13 + ph * .6) + .35 * sin(s * .31 - ph);
  vec3 wd = vec3(cos(th), .18 * sin(th * 1.3), sin(th));
  vec3 tg = normalize(vec3(2.6 * .16 * cos(s * .16 + ph * .7), 1.0, 2.4 * .21 * cos(s * .21 - ph * .9 + 1.3)));
  vec3 nd = normalize(cross(wd, tg));
  float taper = 1.0 - .25 * smoothstep(.75, 1.0, abs(v - .5) * 2.0);
  return c + wd * (u * uWid * taper) + nd * relief(q) + uPos;
}
vec3 flatP(vec2 q) {
  float x = q.x * uFlat.x, y = (q.y - .5) * uFlat.y;
  float z = uWave * (snoise(vec3(x * .08, y * .1, uTime * .15)) * 1.2 + sin(x * .9 + y * .25 + uTime * .8) * .12);
  z += uBump * exp(-pow(x - uSweep * uFlat.x * .4, 2.0) * .12) * .7;
  return vec3(x, y, z);
}
vec3 clothP(vec2 q) {
  float d = dvOf(q.y);
  vec3 p = mix(ribbon(q), flatP(q), d);
  p.z += sin(d * 3.14159) * (1.6 + .9 * snoise(vec3(q.x * 2.0, q.y * 2.0, uTime * .3)));
  return p;
}
`;
const NORMAL_CODE = `
  vec2 q = vec2(position.x, position.y);
  float e = .0018;
  vec3 P = clothP(q), Pu = clothP(q + vec2(e, 0.)), Pv = clothP(q + vec2(0., e * .5));
  vec3 objectNormal = normalize(cross(Pu - P, Pv - P));
`;
const U = {
  uTime: { value: 0 }, uPhase: { value: 0 }, uLen: { value: 26 }, uWid: { value: 8 }, uAmp: { value: 1 }, uLift: { value: 0 },
  uDeploy: { value: 0 }, uWave: { value: 0 }, uSweep: { value: -2 }, uBump: { value: 0 }, uBeat: { value: 0 }, uCell: { value: 3.4 },
  uFlat: { value: new THREE.Vector2(27, 16) }, uPos: { value: new THREE.Vector3() },
  uTexA: { value: TEX.safran }, uTexB: { value: TEX.safran }, uGrain: { value: grn }, uEmb: { value: .7 }
};
const geo = new THREE.PlaneGeometry(1, 1, mobile ? 64 : 128, mobile ? 360 : 720);
geo.translate(0, .5, 0);
const mat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .62, metalness: 0, sheen: 1, sheenRoughness: .32, sheenColor: new THREE.Color(0xffe2bd),
  specularIntensity: .45, normalMap: nrm, normalScale: new THREE.Vector2(.65, .65), side: THREE.DoubleSide });
mat.onBeforeCompile = (sh) => {
  Object.assign(sh.uniforms, U);
  sh.vertexShader = CLOTH + "varying vec2 vPat; varying float vMix, vCav, vEdge;\n" + sh.vertexShader
    .replace("#include <beginnormal_vertex>", NORMAL_CODE + `
      float d = dvOf(q.y);
      vPat = vec2(q.x * mix(uWid, uFlat.x, d), q.y * mix(uLen, uFlat.y, d)) / uCell;
      float coord = mix(q.y * 2. - 1., q.x * 2., d);
      vMix = smoothstep(uSweep + .55, uSweep - .55, coord);   // fondu large : la couleur change lentement
      float h0 = relief(q), hl = relief(q - vec2(.012, 0.)), hr = relief(q + vec2(.012, 0.));
      vCav = (hl + hr - 2.0 * h0) * 42.0 * (1.0 - d);
      vEdge = abs(q.x);`)
    .replace("#include <begin_vertex>", "vec3 transformed = P;");
  sh.fragmentShader = "uniform sampler2D uTexA, uTexB, uGrain; uniform float uEmb;\nvarying vec2 vPat; varying float vMix, vCav, vEdge;\nfloat embH;\n" + sh.fragmentShader
    .replace("#include <map_fragment>", `
      vec3 fab = mix(texture2D(uTexA, vPat).rgb, texture2D(uTexB, vPat).rgb, vMix);
      embH = dot(mix(texture2D(uTexA, vPat, 1.5).rgb, texture2D(uTexB, vPat, 1.5).rgb, vMix), vec3(.3, .59, .11));                          // le motif est brodé : il sort de la toile
      fab = pow(fab, vec3(2.2));
      float gr = texture2D(uGrain, vNormalMapUv).r;                  // grain des fils : creux plus sombres
      float cav = gl_FrontFacing ? vCav : -vCav;                     // creux des plis : nettement plus sombres
      float ao = 1.0 - clamp(cav, 0.0, .62);
      diffuseColor.rgb *= fab * ao * mix(.8, 1.06, gr) * (1. - smoothstep(.48, .5, vEdge) * .3);`)
    .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      {
        // relief de broderie : la pente du motif incline la normale (comme un jacquard)
        vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
        float bx = dFdx(embH) * uEmb, by = dFdy(embH) * uEmb;
        vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
        float det = dot(sx, r1) * (gl_FrontFacing ? 1. : -1.);
        normal = normalize(abs(det) * normal - sign(det) * (bx * r1 + by * r2));
      }`)
    .replace("#include <opaque_fragment>", `
      // duvet : les fibres accrochent la lumière sur les bords, comme un velours
      float fz = pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.5);
      outgoingLight += diffuseColor.rgb * fz * .55 + vec3(1., .86, .66) * fz * .05;
      #include <opaque_fragment>`);
};
// la même déformation pour la carte d'ombre : le tissu projette ses plis sur lui-même
const depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
depthMat.onBeforeCompile = (sh) => {
  Object.assign(sh.uniforms, U);
  sh.vertexShader = CLOTH + sh.vertexShader.replace("#include <begin_vertex>", "vec2 q = vec2(position.x, position.y); vec3 transformed = clothP(q);");
};
const cloth = new THREE.Mesh(geo, mat);
cloth.customDepthMaterial = depthMat; cloth.castShadow = cloth.receiveShadow = true; cloth.frustumCulled = false;
scene.add(cloth);

/* Le mot géant de l'accroche, posé dans la scène : le tissu passe devant et derrière, et y projette son ombre */
let word = null; const WORD_COL = new THREE.Color(0xf1e2cc);
async function makeWord() {
  try { await document.fonts.load('400 200px "Anton"'); } catch (e) {}
  const c = document.createElement("canvas"); c.width = 4096; c.height = 1200;
  const g = c.getContext("2d");
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = '400 1080px "Anton", Impact, sans-serif';
  const w = g.measureText("HAJJAJ").width; g.font = `400 ${1080 * Math.min(1, 3900 / w)}px "Anton", Impact, sans-serif`;
  g.fillText("HAJJAJ", 2048, 640);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, maxAniso);
  const m = new THREE.MeshLambertMaterial({ map: t, color: 0xf1e2cc, transparent: true, alphaTest: .5, emissive: 0x2a1a10, depthWrite: true });
  word = new THREE.Mesh(new THREE.PlaneGeometry(1, 1200 / 4096), m);
  word.receiveShadow = true;
  scene.add(word); resize();
}
makeWord();

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  const vh = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(17.5)), vw = vh * camera.aspect;
  U.uFlat.value.set(vw * 1.16, vh * 1.16);
  U.uWid.value = Math.min(9, vw * (mobile ? .62 : .36));
  if (word) { word.scale.setScalar(vw * (mobile ? 1.02 : .94)); word.userData.y = mobile ? vh * .06 : vh * .02; word.userData.vh = vh; }
}
addEventListener("resize", resize); resize();
renderer.compile(scene, camera);

const clock = new THREE.Clock();
let t = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), .05);
  if (!reduce) t += dt * (1 + G.speed * .8);
  U.uTime.value = t;
  U.uPhase.value = t * .12 + G.scroll * .0007;
  U.uAmp.value = G.amp; U.uBeat.value = G.beat * (G.beatPulse || 0);
  cloth.rotation.z = -.62 * Math.max(0, Math.min(1, G.hero)) * (mobile ? .5 : 1);   // en diagonale à travers le mot
  U.uPos.value.set(G.gx * (mobile ? .3 : 1), G.gy, 0); U.uLift.value = G.lift;
  U.uDeploy.value = G.deploy; U.uWave.value = G.wave;
  const k = Math.max(0, G.tex), a = Math.floor(k), f = k - a;
  U.uTexA.value = TEX[G.seq[Math.min(a, G.seq.length - 1)]];
  U.uTexB.value = TEX[G.seq[Math.min(a + 1, G.seq.length - 1)]];
  U.uSweep.value = -1.6 + f * 3.2;
  U.uBump.value = Math.sin(Math.PI * f) * G.deploy;
  if (word) {
    const h = Math.max(0, Math.min(1, G.hero));
    word.visible = h > .01;
    word.position.y = word.userData.y + (1 - h) * word.userData.vh * .55;   // le mot monte et sort du cadre
    word.material.opacity = Math.min(1, h * 1.6);
  }
  renderer.render(scene, camera);
});
document.body.classList.add("gl-ready");
