/* Le tissu : une seule grande étoffe de soie en WebGL (Three.js).
   Une seule pièce de tissu, large, aux plis longs et souples : elle ne peut pas traverser
   une autre étoffe, et ses plis restent assez doux pour ne jamais se recouper.
   Ombres portées sur elle-même, creux assombris, trame visible de près : elle doit faire vraie.
   Dans l'accroche, elle passe devant et derrière le mot géant HAJJAJ.
   Tout l'état vient de window.G (calculé au scroll dans main.js). */
import * as THREE from "three";
import { FABRICS, threads, grain } from "./patterns.js?v=v60";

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
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(16, maxAniso);
  TEX[k] = t;
}
const nrm = new THREE.CanvasTexture(threads()); nrm.wrapS = nrm.wrapT = THREE.RepeatWrapping; nrm.repeat.set(48, 44); nrm.anisotropy = Math.min(8, maxAniso);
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
uniform float uJoin, uTime, uPhase, uLen, uWid, uAmp, uSweep, uBeat, uCell, uLift, uFlow, uWrap, uTear, uHero, uRot;
uniform sampler2D uWordTex, uSideTex, uWideTex, uNearTex; uniform vec4 uWordR;   // masque flou du mot HAJJAJ : centre (xy) et taille (zw)
uniform vec2 uView, uCam; uniform vec3 uPos, uHX, uHW, uHZ; uniform vec3 uMouse;   // souris : position (xy) et force du souffle (z)
attribute float aStrip;
${NOISE}
float sel(vec3 a, float k) { return k < .5 ? a.x : (k < 1.5 ? a.y : a.z); }
// la déchirure en deux temps, lente et sans à-coup :
// 1) l'étoffe entière se couche en diagonale ; 2) elle se fend en trois bandes, du haut à gauche vers le bas à droite
// l'étoffe se couche d'un seul geste (aucun décalage le long de sa longueur) : pas de spirale, dans les deux sens
float layAt(float v) { float x = clamp(uTear * 1.9 - (1. - v) * (.04 + .3 * uJoin), 0., 1.); return x * x * (3. - 2. * x); }
float sepAt(float v) { float x = clamp((uTear - .42) / .58 * 1.5 - (1. - v) * .5 * (1. - uJoin * .6), 0., 1.); return x * x * (3. - 2. * x); }
float smin(float a, float b, float k) { return .5 * (a + b - sqrt((a - b) * (a - b) + k * k)); }
// relief du tissu le long de sa normale : grands gonflements + longs plis parallèles (ils défilent avec le scroll)
float relief(vec2 q) {
  float u = q.x, s = q.y * uLen - uFlow, t = uTime;
  float big = snoise(vec3(u * 1.1, s * .11 - uPhase * .5, t * .12));
  float warp = snoise(vec3(u * .7 + 4.0, s * .09 - uPhase * .3, t * .08));
  float f = sin((u * 5.2 + warp * 1.3 + big * .5) * 3.14159 + s * .05);

  float edge = smoothstep(.28, .5, abs(u));
  float flutter = snoise(vec3(u * 3.0, s * .5 - t * .7 - uPhase, t * .5)) * edge;
  return uAmp * (big * 1.15 + f * (.32 + .18 * big) * (1.0 + uBeat * 1.05) + flutter * .55);
}
// la grande étoffe : une longue S qui défile vers le haut quand on descend ; uWrap l'enroule en vortex vers la caméra
vec3 ribbon(vec2 q) {
  float u = q.x, v = q.y, s = v * uLen - uFlow, ph = uPhase, W = uWrap;
  float am = 1.0 - W * .75;
  vec3 c = vec3(am * (2.6 * sin(s * .16 + ph * .7) + 1.2 * sin(s * .07 - ph * .4)), (v - .5) * uLen,
                am * 2.4 * sin(s * .21 - ph * .9 + 1.3) + uLift + W * 7.0);
  float th = .62 * sin(s * .13 + ph * .6) + .22 * sin(s * .31 - ph) + W * (s * .3 + uTime * .9);
  vec3 wd = vec3(cos(th), .18 * sin(th * 1.3) * (1. - W), sin(th));
  vec3 tg = normalize(vec3(am * 2.6 * .16 * cos(s * .16 + ph * .7), 1.0, am * 2.4 * .21 * cos(s * .21 - ph * .9 + 1.3)));
  vec3 nd = normalize(cross(wd, tg));
  float taper = 1.0 - .25 * smoothstep(.75, 1.0, abs(v - .5) * 2.0);
  return c + wd * (u * uWid * (1. + W * .9) * taper) + nd * relief(q) * (1. - W * .4) + uPos * (1. - W);
}
// les bandes : couchées en diagonale (haut gauche → bas droite). sep = 0 : une seule étoffe continue ; sep = 1 : trois bandes libres
// écart entre les bandes : jamais moins que leurs demi-largeurs + une marge, quel que soit l'écran → elles ne se touchent jamais
float zoff(float k) {
  float w0 = uHW.x * uView.x, w1 = uHW.y * uView.x, w2 = uHW.z * uView.x, g = .7;
  float o0 = uHZ.x * uView.y, o1 = min(uHZ.y * uView.y, o0 - (w0 + w1) * .5 - g), o2 = min(uHZ.z * uView.y, o1 - (w1 + w2) * .5 - g);
  return k < .5 ? o0 : (k < 1.5 ? o1 : o2);
}
vec3 band(vec2 q, float k, float sep) {
  q.x = -q.x; k = 2. - k;   // miroir : la largeur des bandes va dans le même sens que celle de l'étoffe, elle ne se retourne jamais
  float ul = (q.x - (k - 1.) / 3.) * 3., v = q.y;
  float s = v * uLen - uFlow;
  float ang = mix((uHX.x + uHX.y + uHX.z) / 3., sel(uHX, k), sep * .35);   // presque parallèles : l'écart reste constant
  vec2 d = vec2(cos(ang), sin(ang)), n = vec2(-d.y, d.x);
  float w = sel(uHW, k) * uView.x;
  // position de chaque lé dans l'étoffe entière (bord à bord, le premier en haut)
  float cd = k < .5 ? .5 * (uHW.x + uHW.y) * uView.x : (k < 1.5 ? 0. : -.5 * (uHW.y + uHW.z) * uView.x);
  float kp = k * sep;                                          // ce qui est propre à chaque bande n'apparaît qu'en se séparant
  // l'ondulation dans le plan est commune aux trois bandes : elles ondulent ensemble, sans se rapprocher
  vec2 c = d * ((.5 - v) * uLen) + n * (zoff(k) * sep
         + .7 * sin(s * .14 + uPhase * .8) + .25 * sin(s * .37 - uTime * .25));
  float z = mix(-2.4, -1.4 - k * 1.1, sep) + .9 * sin(s * .19 + kp + uPhase);
  float th = .7 * sin(s * .12 + uPhase + kp * 1.7) + .28 * sin(s * .29 - uTime * .2);
  vec3 wd = vec3(n * cos(th), sin(th)), nd = vec3(-n * sin(th), cos(th));
  float uu = mix(q.x * 3., ul + k * 1.7, sep);
  float r = uAmp * (.75 * snoise(vec3(uu * .45, s * .13, uTime * .1))
          + .3 * sin(uu * 3. + s * .06 + snoise(vec3(uu * .3, s * .08, uTime * .07)) * 1.8)
          + .22 * snoise(vec3(uu, s * .4 - uTime * .3, k * sep)) * smoothstep(.2, .5, abs(ul)) * sep);
  // avec le son : les bandes battent aussi, comme au chapitre 4 (gonflement + onde le long de chaque bande)
  r = r * (1. + uBeat * .9) + uBeat * .45 * sin(uu * 2.2 + s * .18 + kp);
  // une fois séparées, le relief ne pousse que vers la caméra : il ne déborde jamais sur la bande voisine
  vec3 nr = normalize(mix(nd, vec3(0., 0., 1.), sep));
  return vec3(c, z) + wd * (mix(cd, 0., sep) - ul * w) + nr * r;
}
// accueil : les lettres sont posées DANS l'étoffe, comme un objet enfoncé dans un drap.
// sous les lettres le tissu s'enfonce, tout autour il remonte en bourrelet et se froisse en plis qui épousent leur contour.
// (déplacement face à la caméra uniquement : le motif ne s'étire pas à l'écran, et le mot reste toujours dessiné par-dessus)
float wordMask(sampler2D t, vec3 p) {
  float c = cos(uRot), s = sin(uRot);
  vec2 w = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
  vec2 uv = (w - uWordR.xy) / uWordR.zw + .5;
  if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) return 0.;
  return texture2D(t, uv).r;
}
float nestH(vec3 p) {
  float near = wordMask(uNearTex, p), mid = wordMask(uWordTex, p), wide = wordMask(uWideTex, p);
  float ou = 1. - smoothstep(.15, .6, near);
  float dent = smoothstep(.2, .9, near);                                          // creux franc sous chaque lettre
  float rim = smoothstep(.05, .75, mid) * ou;                                     // bourrelet serré contre la lettre
  float swell = smoothstep(.02, .6, wide) * ou;                                   // le drap remonte largement autour
  float folds = sin(mid * 9. + wide * 6. + snoise(vec3(p.xy * .4, uTime * .05)) * 2.) * swell;   // gros plis qui épousent le contour
  return -2.4 * dent + 1.05 * swell + .8 * rim + .34 * folds;
}
vec3 clothP(vec2 q) {
  vec3 p = ribbon(q);
  if (false) {
    // le creux est poussé le long du rayon de la caméra : chaque point du tissu reste exactement au même endroit à l'écran.
    // le motif ne bouge donc jamais (aucune strie, aucun étirement) ; seuls la lumière et les ombres dessinent le relief
    float dz = uHero * nestH(p), k = (uCam.y - p.z - dz) / (uCam.y - p.z);
    vec2 pl = vec2(sin(uRot), cos(uRot)) * uCam.x;
    p.xy = k * p.xy + (k - 1.) * pl; p.z += dz;
  }
  float T = layAt(q.y);
  if (T > 0.) {
    // on interpole séparément la ligne centrale et la largeur : l'étoffe garde toute sa largeur en se couchant
    float sp = sepAt(q.y);
    vec3 b = band(q, aStrip, sp);
    vec3 c1 = ribbon(vec2(0., q.y)), c2 = band(vec2(0., q.y), 1., sp);
    vec3 o1 = p - c1, o2 = b - c2, o = mix(o1, o2, T);
    float L = mix(length(o1), length(o2), T);
    o *= L / max(length(o), 1e-3);
    p = mix(c1, c2, T) + o;
    float bell = sin(T * 3.14159);
    p.z += bell * .3;   // elle se soulève à peine pendant qu'elle se couche
    // au retour : l'étoffe reformée se relève par un bout, et une longue onde la parcourt, comme un drap qu'on secoue doucement
    p.z += uJoin * bell * .9 * sin(q.y * uLen * .2 - uTime * 1.6);
    p.x += uJoin * bell * .5 * sin(q.y * uLen * .12 - uTime * 1.1 + 1.);
  }
  // un léger souffle de vent là où passe la souris
  if (uMouse.z > .001) {
    float dm = length(p.xy - uMouse.xy);
    p.z += uMouse.z * exp(-dm * dm / 9.) * (.8 * sin(dm * 1.4 - uTime * 3.2) + .6);
  }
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
  uSweep: { value: -2 }, uBeat: { value: 0 }, uCell: { value: 4 }, uFlow: { value: 0 }, uWrap: { value: 0 }, uTear: { value: 0 }, uJoin: { value: 0 }, uHero: { value: 0 }, uRot: { value: 0 },
  uWordTex: { value: new THREE.DataTexture(new Uint8Array(4), 1, 1) }, uSideTex: { value: new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1) }, uWideTex: { value: new THREE.DataTexture(new Uint8Array(4), 1, 1) }, uNearTex: { value: new THREE.DataTexture(new Uint8Array(4), 1, 1) }, uWordR: { value: new THREE.Vector4(0, 0, 1, 1) },
  uView: { value: new THREE.Vector2(24, 15) }, uCam: { value: new THREE.Vector2(0, 24) }, uMouse: { value: new THREE.Vector3(0, 0, 0) }, uPos: { value: new THREE.Vector3() },
  uHX: { value: mobile ? new THREE.Vector3(-1.05, -1.0, -1.08) : new THREE.Vector3(-.52, -.46, -.56) },   // pente des bandes (radians)
  uHW: { value: mobile ? new THREE.Vector3(.3, .38, .26) : new THREE.Vector3(.13, .16, .11) },
  uHZ: { value: mobile ? new THREE.Vector3(.3, -.02, -.33) : new THREE.Vector3(-.02, -.3, -.6) },   // décalage perpendiculaire
  uTexA: { value: TEX.safran }, uTexB: { value: TEX.safran }, uGrain: { value: grn }, uEmb: { value: .7 }
};
// trois lés cousus bord à bord : tant qu'ils sont réunis on ne voit qu'une étoffe ; ensuite ils se déchirent
const SX = mobile ? 30 : 72, SY = mobile ? 360 : 720, parts = [];
for (let k = 0; k < 3; k++) {
  const g = new THREE.PlaneGeometry(1 / 3, 1, SX, SY); g.translate((k - 1) / 3, .5, 0);
  g.setAttribute("aStrip", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(k), 1));
  parts.push(g);
}
function mergeGeometries(list) {
  const out = new THREE.BufferGeometry(), idx = [], at = {};
  let off = 0;
  for (const g of list) {
    for (const n of ["position", "normal", "uv", "aStrip"]) { const arr = (at[n] ||= []), src = g.attributes[n].array; for (let i = 0; i < src.length; i++) arr.push(src[i]); }
    for (const i of g.index.array) idx.push(i + off);
    off += g.attributes.position.count;
  }
  out.setAttribute("position", new THREE.Float32BufferAttribute(at.position, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(at.normal, 3));
  // coordonnées continues d'un lé à l'autre (et non 0→1 par lé) : la trame et le grain ne cassent pas aux coutures
  const uvs = new Float32Array(at.position.length / 3 * 2);
  for (let i = 0; i < uvs.length / 2; i++) { uvs[i * 2] = at.position[i * 3] + .5; uvs[i * 2 + 1] = at.position[i * 3 + 1]; }
  out.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  out.setAttribute("aStrip", new THREE.Float32BufferAttribute(at.aStrip, 1));
  out.setIndex(idx); return out;
}
const geo = mergeGeometries(parts);
const mat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .62, metalness: 0, sheen: .7, sheenRoughness: .42, sheenColor: new THREE.Color(0xffe2bd),
  specularIntensity: .45, normalMap: nrm, normalScale: new THREE.Vector2(.65, .65), side: THREE.DoubleSide });
mat.onBeforeCompile = (sh) => {
  Object.assign(sh.uniforms, U);
  sh.vertexShader = CLOTH + "varying vec2 vPat; varying float vMix, vCav, vU, vUL, vT, vS, vWL, vV, vNest, vHalo;\n" + sh.vertexShader
    .replace("#include <beginnormal_vertex>", NORMAL_CODE + `
      float T = layAt(q.y) * sepAt(q.y);
      // en travers, le motif suit la vraie largeur de chaque lé : même échelle des deux côtés d'une couture, aucune cassure
      float qm = -q.x, km = 2. - aStrip, ulm = (qm - (km - 1.) / 3.) * 3.;
      float cdm = km < .5 ? .5 * (uHW.x + uHW.y) * uView.x : (km < 1.5 ? 0. : -.5 * (uHW.y + uHW.z) * uView.x);
      float latB = cdm - ulm * sel(uHW, km) * uView.x;
      vPat = vec2(mix(q.x * uWid, latB, layAt(q.y)), q.y * uLen - uFlow) / uCell;
      vMix = smoothstep(uSweep + .55, uSweep - .55, q.y * 2. - 1.);   // fondu large : la couleur change lentement
      float h0 = relief(q), hl = relief(q - vec2(.012, 0.)), hr = relief(q + vec2(.012, 0.));
      vCav = (hl + hr - 2.0 * h0) * 42.0 * (1.0 - T);
      vNest = 0.; vHalo = 0.; vU = q.x; vUL = (q.x - (aStrip - 1.) / 3.) * 3.; vT = T; vS = q.y * uLen - uFlow; vWL = sel(uHW, 2. - aStrip) * uView.x; vV = q.y;`)
    .replace("#include <begin_vertex>", "vec3 transformed = P;");
  sh.fragmentShader = "uniform sampler2D uTexA, uTexB, uGrain; uniform float uEmb, uWid, uTime;\nvarying vec2 vPat; varying float vMix, vCav, vU, vUL, vT, vS, vWL, vV, vNest, vHalo;\nfloat embH; vec2 embG;\nfloat embL(vec2 p) { return dot(mix(texture2D(uTexA, p, 1.5).rgb, texture2D(uTexB, p, 1.5).rgb, vMix), vec3(.3, .59, .11)); }\n" + sh.fragmentShader
    .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
      // bords effilochés : des fils de trame qui dépassent, de longueurs inégales
      float dg = (.5 - abs(vU)) * uWid, dl = (.5 - abs(vUL)) * vWL;
      // les bords intérieurs ne s'effilochent qu'à mesure que les bandes s'écartent : aucune ligne de couture avant la séparation
      float dEdge = vT > .02 ? min(dg, dl / max(smoothstep(.04, .55, vT), .001)) : dg;
      float FW = .3, e01 = dEdge / FW, fray = 0.;
      if (e01 < 1.) {
        float side = vT > .02 && dl < dg ? sign(vUL) : sign(vU);
        // lisière irrégulière, ondulée par grappes
        float base = .58 + .14 * sin(vS * 1.7 + side * 2.) * sin(vS * 4.3) + .06 * sin(vS * 19. + side);
        // fils de trame libres : fins, serrés, de longueurs inégales par grappes, qui ondulent et se courbent
        float bend = .5 * (1. - e01) * (1. - e01) * sin(vS * 3. + uTime * 1.1 + side) + .12 * sin(e01 * 9. + vS * 7.);
        float tt = (vS + bend * .25) * 26. + side * 31.7, id = floor(tt);
        float h = fract(sin(id * 12.9898 + side * 78.233) * 43758.5453);
        float cl = .5 + .5 * sin(vS * 1.3 + side * 5.);          // certaines zones s'effilochent plus que d'autres
        float len = .08 + h * h * (.35 + .55 * cl);
        bool thread = fract(tt) < .26 && (1. - e01) < len;
        // quelques longs fils isolés
        float id2 = floor(vS * 2.2 + side * 9.), h2 = fract(sin(id2 * 91.7 + side) * 4375.5);
        bool loose = h2 > .82 && abs(fract(vS * 2.2 + side * 9. + bend * .4) - .5) < .02 && e01 > .02;
        if (e01 < base && !thread && !loose) discard;
        fray = 1. - e01;
      }
`)
    .replace("#include <map_fragment>", `
      vec3 fab = mix(texture2D(uTexA, vPat).rgb, texture2D(uTexB, vPat).rgb, vMix);
      embH = embL(vPat);
      // pente du motif mesurée dans la texture elle-même (et non par paquets de 2×2 pixels) : relief net, sans effet « pixel »
      embG = vec2(embL(vPat + vec2(.002, 0.)) - embH, embL(vPat + vec2(0., .002)) - embH) / .002;
      fab = pow(fab, vec3(2.2));
      float gr = texture2D(uGrain, vNormalMapUv).r;                  // grain des fils : creux plus sombres
      float cav = gl_FrontFacing ? vCav : -vCav;                     // creux des plis : nettement plus sombres
      float ao = (1.0 - clamp(cav, 0.0, .62)) * (1. - .82 * smoothstep(.03, .5, vNest)) * (1. - .4 * smoothstep(.05, .85, vHalo));   // le creux au bord des lettres, dans l'ombre   // le creux autour des lettres, dans l'ombre
      diffuseColor.rgb *= fab * ao * mix(.8, 1.06, gr) * (1. + .22 * vT);   // les bandes, plus à plat, restent claires
      // les fils libres sont plus pâles, comme la trame qui se défait
      if (fray > 0.) diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(dot(diffuseColor.rgb, vec3(.33))), diffuseColor.rgb, .6) * 1.35 + .03, smoothstep(.3, 1., fray) * .55);`)
    .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      {
        // relief de broderie : la pente du motif incline la normale (comme un jacquard)
        vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
        float bx = clamp(dot(embG, dFdx(vPat)), -.08, .08) * uEmb, by = clamp(dot(embG, dFdy(vPat)), -.08, .08) * uEmb;
        vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
        float det = dot(sx, r1) * (gl_FrontFacing ? 1. : -1.);
        normal = normalize(abs(det) * normal - sign(det) * (bx * r1 + by * r2));
      }`)
    .replace("#include <opaque_fragment>", `
      // duvet : les fibres accrochent la lumière sur les bords, comme un velours
      float fz = pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.5);
      outgoingLight += diffuseColor.rgb * fz * .28 + vec3(1., .86, .66) * fz * .03;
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
// accueil : le mot est dessiné par-dessus l'étoffe ; puis l'étoffe est redessinée par-dessus le mot, mais seulement
// dans des zones choisies (la boucle des J, la barre du A) : elle passe dessous, dessus, sans jamais déformer ni traverser
const UF = { uFrontTex: { value: new THREE.DataTexture(new Uint8Array(4), 1, 1) }, uFR: { value: new THREE.Vector4(0, 0, 1, 1) } };
const frontMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .62, metalness: 0, sheen: .7, sheenRoughness: .42, sheenColor: new THREE.Color(0xffe2bd),
  specularIntensity: .45, normalMap: nrm, normalScale: new THREE.Vector2(.65, .65), side: THREE.DoubleSide, depthFunc: THREE.LessEqualDepth, depthWrite: false });
frontMat.onBeforeCompile = (sh) => {
  mat.onBeforeCompile(sh); Object.assign(sh.uniforms, UF);
  sh.fragmentShader = "uniform sampler2D uFrontTex; uniform vec4 uFR;\n" + sh.fragmentShader.replace("void main() {", `void main() {
    vec2 fu = (gl_FragCoord.xy - uFR.xy) / uFR.zw;
    if (fu.x < 0. || fu.x > 1. || fu.y < 0. || fu.y > 1. || texture2D(uFrontTex, fu).r < .5) discard;`);
};
frontMat.customProgramCacheKey = () => "front";
const clothFront = new THREE.Mesh(geo, frontMat);
clothFront.renderOrder = 11; clothFront.frustumCulled = false; clothFront.receiveShadow = true; clothFront.visible = false;
scene.add(clothFront);

/* Ombres des œuvres et des cartes (HTML) sur les bandes : des plans invisibles qui ne font que porter l'ombre */
const proxyMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
const proxies = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), proxyMat); m.castShadow = true; m.visible = false; scene.add(m); return m; });
window.__proxies = proxies;
const shown = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) if (+getComputedStyle(e).opacity < .5) return false; return true; };
function syncProxies() {
  const els = [];
  if (G.tear > .5) {
    const a = document.querySelector(".ana__photo"), st = document.querySelector(".ana__steps");
    if (a && shown(a) && !(window.__xp > .02)) els.push(a, st);
    else document.querySelectorAll(".work").forEach((w) => { if (els.length < 2 && shown(w)) els.push(w.querySelector("img"), w.querySelector("figcaption")); });
  }
  const vh0 = 2 * (camera.position.z + .7) * Math.tan(THREE.MathUtils.degToRad(17.5)), vw0 = vh0 * camera.aspect;
  proxies.forEach((m, i) => {
    const el = els[i], r = el && el.getBoundingClientRect();
    m.visible = !!(r && r.width > 10 && r.bottom > 0 && r.top < innerHeight);
    if (!m.visible) return;
    m.position.set(((r.left + r.width / 2) / innerWidth - .5) * vw0, -((r.top + r.height / 2) / innerHeight - .5) * vh0, -.7);   // juste devant les bandes : une ombre courte, collée à l'œuvre
    m.scale.set(r.width / innerWidth * vw0 * .95, r.height / innerHeight * vh0 * .95, 1);
  });
}

/* Souris : un souffle d'autant plus fort qu'elle bouge vite, qui retombe doucement */
const mouse = { x: 0, y: 0, tx: 0, ty: 0, f: 0 };
addEventListener("pointermove", (e) => {
  const vh0 = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(17.5)), vw0 = vh0 * camera.aspect;
  const nx = (e.clientX / innerWidth - .5) * vw0, ny = -(e.clientY / innerHeight - .5) * vh0;
  mouse.f = Math.min(1, mouse.f + Math.hypot(nx - mouse.tx, ny - mouse.ty) * .18);
  mouse.tx = nx; mouse.ty = ny;
}, { passive: true });

/* Le mot géant de l'accroche, posé dans la scène : le tissu passe devant et derrière, et y projette son ombre */
let word = null; const WORD_COL = new THREE.Color(0xf1e2cc);
async function makeWord() {
  try { await document.fonts.load('400 200px "Anton"'); } catch (e) {}
  const c = document.createElement("canvas"); c.width = 4096; c.height = 1200;
  const g = c.getContext("2d");
  g.fillStyle = "#fff"; g.textAlign = "left"; g.textBaseline = "middle";
  // lettres un peu espacées : l'étoffe a la place de passer entre elles
  const L = [..."HAJJAJ"], SIDE = [0, 1, 0, 1, 0, 1];          // 1 : l'étoffe passe devant cette lettre, 0 : derrière
  g.font = '400 1000px "Anton", Impact, sans-serif';
  const gap0 = 150, tot = L.reduce((a, ch) => a + g.measureText(ch).width, 0) + gap0 * (L.length - 1);
  const fs = 1000 * Math.min(1.08, 3900 / tot), gap = gap0 * fs / 1000;
  g.font = `400 ${fs}px "Anton", Impact, sans-serif`;
  const xs = []; let x = 2048 - (L.reduce((a, ch) => a + g.measureText(ch).width, 0) + gap * (L.length - 1)) / 2;
  L.forEach((ch) => { xs.push(x); g.fillText(ch, x, 640); x += g.measureText(ch).width + gap; });
  // carte des côtés : noir = l'étoffe passe derrière la lettre ; blanc = elle passe devant, mais seulement sur une partie
  // de la lettre (la boucle du J, la barre du A et du H), pour que le titre reste toujours lisible
  const FRONT = { H: [.42, .6], A: [.56, .74], J: [.66, 1.02] };
  const lc = document.createElement("canvas"); lc.width = 512; lc.height = 150;
  const lg = lc.getContext("2d"); lg.textAlign = "left"; lg.textBaseline = "middle"; lg.font = `400 ${fs / 8}px "Anton", Impact, sans-serif`;
  lg.fillStyle = "#000"; lg.strokeStyle = "#000"; lg.lineWidth = 8;
  L.forEach((ch, i) => { lg.fillText(ch, xs[i] / 8, 80); lg.strokeText(ch, xs[i] / 8, 80); });
  lg.globalCompositeOperation = "source-atop"; lg.fillStyle = "#fff";
  L.forEach((ch, i) => {
    const mtr = lg.measureText(ch), top = 80 - mtr.actualBoundingBoxAscent, h = mtr.actualBoundingBoxAscent + mtr.actualBoundingBoxDescent, [a, b] = FRONT[ch];
    lg.fillRect(xs[i] / 8 - 6, top + a * h, mtr.width + 12, (b - a) * h);
  });
  const fc = document.createElement("canvas"); fc.width = 1024; fc.height = 300;
  const fg = fc.getContext("2d"); fg.fillStyle = "#000"; fg.fillRect(0, 0, 1024, 300); fg.filter = "blur(1px)";
  const fl = document.createElement("canvas"); fl.width = 1024; fl.height = 300;
  const flg = fl.getContext("2d"); flg.textAlign = "left"; flg.textBaseline = "middle"; flg.font = `400 ${fs / 4}px "Anton", Impact, sans-serif`; flg.fillStyle = "#fff";
  L.forEach((ch, i) => flg.fillText(ch, xs[i] / 4, 160));
  flg.globalCompositeOperation = "destination-in"; flg.beginPath();
  L.forEach((ch, i) => { const mtr = flg.measureText(ch), top = 160 - mtr.actualBoundingBoxAscent, h = mtr.actualBoundingBoxAscent + mtr.actualBoundingBoxDescent, [a, b] = FRONT[ch]; flg.rect(xs[i] / 4 - 4, top + a * h, mtr.width + 8, (b - a) * h); });
  flg.fill(); fg.drawImage(fl, 0, 0);
  const ft = new THREE.CanvasTexture(fc); ft.minFilter = ft.magFilter = THREE.LinearFilter; ft.generateMipmaps = false; UF.uFrontTex.value = ft;
  const sc = document.createElement("canvas"); sc.width = 512; sc.height = 150;
  const sg = sc.getContext("2d"); sg.fillStyle = "rgb(128,128,128)"; sg.fillRect(0, 0, 512, 150);
  sg.filter = "blur(5px)"; sg.drawImage(lc, 0, 0);
  const st = new THREE.CanvasTexture(sc); st.minFilter = st.magFilter = THREE.LinearFilter; st.generateMipmaps = false;
  U.uSideTex.value = st;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, maxAniso);
  // masque flou du mot, lu par le tissu pour la collision
  const mc = document.createElement("canvas"); mc.width = 512; mc.height = 150;
  const mg = mc.getContext("2d"); mg.fillStyle = "#000"; mg.fillRect(0, 0, 512, 150);
  mg.filter = "blur(11px)"; mg.drawImage(c, 0, 0, 512, 150);
  const wc = document.createElement("canvas"); wc.width = 512; wc.height = 150;
  const wg = wc.getContext("2d"); wg.fillStyle = "#000"; wg.fillRect(0, 0, 512, 150); wg.filter = "blur(24px)"; wg.drawImage(c, 0, 0, 512, 150); wg.drawImage(c, 0, 0, 512, 150);
  const wt = new THREE.CanvasTexture(wc); wt.minFilter = wt.magFilter = THREE.LinearFilter; wt.generateMipmaps = false; U.uWideTex.value = wt;
  const mt = new THREE.CanvasTexture(mc); mt.minFilter = mt.magFilter = THREE.LinearFilter; mt.generateMipmaps = false;
  U.uWordTex.value = mt;
  // masque net des lettres (le creux exact sous chaque lettre)
  const nc = document.createElement("canvas"); nc.width = 1024; nc.height = 300;
  const ng = nc.getContext("2d"); ng.fillStyle = "#000"; ng.fillRect(0, 0, 1024, 300); ng.filter = "blur(4px)"; ng.drawImage(c, 0, 0, 1024, 300);
  const nt = new THREE.CanvasTexture(nc); nt.minFilter = nt.magFilter = THREE.LinearFilter; nt.generateMipmaps = false; U.uNearTex.value = nt;
  const m = new THREE.MeshLambertMaterial({ map: t, color: 0xf1e2cc, transparent: true, alphaTest: .5, emissive: 0x2a1a10, depthWrite: true });
  word = new THREE.Mesh(new THREE.PlaneGeometry(1, 1200 / 4096), m);
  word.receiveShadow = false; word.castShadow = false;   // aucune ombre du titre sur l'étoffe
  word.renderOrder = 10; m.depthTest = false; m.depthWrite = false;
  word.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: .5 });
  scene.add(word); resize();
}
makeWord();

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  const vh = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(17.5)), vw = vh * camera.aspect;
  U.uView.value.set(vw, vh); U.uLen.value = Math.max(26, Math.hypot(vw, vh) * 1.25);   // même longueur pour l'étoffe et les bandes : le motif ne s'étire pas
  U.uWid.value = Math.min(9, vw * (mobile ? .62 : .36));
  if (word) { word.scale.setScalar(vw * (mobile ? 1.02 : .94)); word.userData.y = mobile ? vh * .06 : vh * .02; word.userData.vh = vh; word.userData.w = word.scale.x; }
}
addEventListener("resize", resize); resize();
renderer.compile(scene, camera);

// l'étoffe passe-t-elle sous le texte de l'en-tête ? (une ligne de pixels lue toutes les 8 images)
let hdrF = 0, hdrBuf = null;
const hdrEl = document.querySelector(".hdr");
function hdrProbe() {
  const gl = renderer.getContext(), bw = renderer.domElement.width, bh = renderer.domElement.height, dpr = bw / innerWidth;
  if (!hdrBuf || hdrBuf.length !== bw * 4) hdrBuf = new Uint8Array(bw * 4);
  const H = hdrEl ? hdrEl.offsetHeight : 64, spans = hdrEl ? [...hdrEl.children].map((e) => e.getBoundingClientRect()) : [];
  let hit = false;
  for (const fy of [.35, .65]) {
    gl.readPixels(0, Math.round(bh - H * fy * dpr), bw, 1, gl.RGBA, gl.UNSIGNED_BYTE, hdrBuf);
    for (const r of spans) {
      for (let x = Math.max(0, Math.floor(r.left * dpr)); x < Math.min(bw, r.right * dpr); x += 3) if (hdrBuf[x * 4 + 3] > 150) { hit = true; break; }
      if (hit) break;
    }
    if (hit) break;
  }
  window.__hdrGL = hit;
}
/* Partie 1 : deux ou trois grands pans d'étoffe usée montent du bas de l'écran avec le scroll, à côté de la grande étoffe
   (l'un un peu devant, les autres derrière). Ce sont de vrais tissus souples : la forme est recalculée à chaque image
   (vague qui grimpe le long du pan, torsion, battement des bords), ils portent et reçoivent les ombres de la lumière principale,
   et les creux des plis s'assombrissent. Ils restent toujours à droite du texte, et n'apparaissent pas sur l'écran d'accueil. */
const BITS = [];
{
  const KINDS = ["nuit", "orange"];
  //       x (fraction d'écran), z, largeur, longueur, retard d'entrée, vitesse
  const LAY = mobile
    ? [[.3, 3.2, 2.2, 10, 0, 1], [.86, 2.2, 2.0, 10, .15, 1.05]]
    : [[.47, 3.2, 3.3, 13, 0, 1], [.92, 2.4, 3.0, 14, .12, 1.05]];
  const SX = 26, SY = 170;
  LAY.forEach(([fx, z, W, L, delay, speed], i) => {
    const g = new THREE.PlaneGeometry(1, 1, SX, SY);
    const pos = g.attributes.position, n = pos.count;
    const base = new Float32Array(n * 2);
    for (let k = 0; k < n; k++) { base[k * 2] = pos.getX(k); base[k * 2 + 1] = pos.getY(k) + .5; }
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    const nm = nrm.clone(); nm.needsUpdate = true; nm.repeat.set(W * 5, L * 5);
    const u = { uFade: { value: 0 }, uSz: { value: new THREE.Vector2(W, L) }, uOff: { value: new THREE.Vector2(i * .71, i * .37) },
      uTex: { value: TEX[KINDS[i % KINDS.length]] }, uSeed: { value: .17 + i * .31 } };
    const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: .34, sheen: .55, sheenRoughness: .3, sheenColor: new THREE.Color(0xfff4ea),
      specularIntensity: 1, clearcoat: .25, clearcoatRoughness: .4, normalMap: nm, normalScale: new THREE.Vector2(.35, .35), side: THREE.DoubleSide, transparent: true });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = "varying vec2 vQ;\n" + sh.vertexShader.replace("#include <uv_vertex>", "#include <uv_vertex>\n vQ = uv;");
      sh.fragmentShader = `uniform sampler2D uTex; uniform vec2 uSz, uOff; uniform float uFade, uSeed; varying vec2 vQ;
        float h1(float n) { return fract(sin(n * 12.9898 + uSeed * 78.2) * 43758.5); }
        float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7)) + uSeed * 31.) * 43758.5); }
        float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
          return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
        float fbm(vec2 p) { return .55 * vn(p) + .3 * vn(p * 2.3 + 4.1) + .15 * vn(p * 5.1 + 1.7); }
        ` + sh.fragmentShader
        .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
          vec2 P = vQ * uSz;
          float dl = min(P.x, uSz.x - P.x), de = min(P.y, uSz.y - P.y);
          // lisières effilochées, irrégulières
          float edgeW = .025 + .04 * fbm(vec2(P.y * 1.3, uSeed * 9.));
          if (dl < edgeW) {
            float tt = P.y * 26., id = floor(tt), hh = h1(id);
            bool th = fract(tt) < .42 && (1. - dl / edgeW) < .22 + hh * hh * .8;
            if (!th) discard;
          }
          // franges aux deux bouts
          float bottom = P.y < uSz.y * .5 ? 1. : 0.;
          float fr = mix(.06, .12, bottom) * (.7 + .6 * fbm(vec2(P.x * 2.6, uSeed * 5. + bottom)));
          if (de < fr) {
            float tt = P.x * 28., id = floor(tt), hh = h1(id + bottom * 50.);
            float len = fr * (.35 + .65 * hh * hh) + .05 * sin(P.x * 7.);
            if (!(fract(tt) < .44 && de > fr - len)) discard;
          }
          // usure : trame à nu et petits trous, surtout près des bords
          float edgeK = 1. - smoothstep(0., .6, min(dl, de));
          float wear = fbm(P * 1.6 + uOff * 7.) * .85 + edgeK * .3;
          if (wear > .84) {
            vec2 gr = fract(P * 14.);
            if (gr.x < .5 && gr.y < .5) discard;
            if (wear > .86 && (gr.x < .75 || gr.y < .75)) discard;
          }`)
        .replace("#include <map_fragment>", `
          vec3 fab = pow(texture2D(uTex, P / 2.8 + uOff).rgb, vec3(2.2));
          float fade = smoothstep(.7, .9, wear) * .2;
          fab = mix(fab, vec3(dot(fab, vec3(.3, .55, .15))) * vec3(1.15, 1.04, .9) + .05, fade);
          // grain du tissage : fils légèrement inégaux
          fab *= .9 + .2 * vn(vec2(P.x * 60., P.y * 6.));
          diffuseColor.rgb *= fab;
          diffuseColor.a *= uFade;`);
    };
    const mesh = new THREE.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.visible = false;
    mesh.userData = { u, base, fx, z, W, L, delay, speed, ph: i * 2.3 };
    scene.add(mesh); BITS.push(mesh);
  });
}
const accroche = document.getElementById("accroche"), saysEl = [...document.querySelectorAll("#accroche .say")];
const sm = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
let bitScroll = 0;
function updateBits(t) {
  const r = accroche.getBoundingClientRect();
  const p = -r.top / Math.max(1, r.height - innerHeight);
  const on = sm(.2, .27, p) * (1 - sm(.95, 1.02, p));
  bitScroll += ((-r.top) - bitScroll) * .08;                        // le scroll, lissé : les vagues grimpent quand on descend
  let txt = 0; saysEl.forEach((e) => { const b = e.querySelector(".big"); if (b) { const rr = b.getBoundingClientRect(); txt = Math.max(txt, rr.left + Math.min(rr.width, b.scrollWidth)); } });
  const minX = mobile ? innerWidth * .5 : Math.max(txt + innerWidth * .07, innerWidth * .46);
  BITS.forEach((b) => {
    const d = b.userData;
    b.visible = on > .01 && p > .05 && p < 1.05; if (!b.visible) return;
    const dist = camera.position.z - d.z, vh = 2 * dist * Math.tan(THREE.MathUtils.degToRad(17.5)), vw = vh * camera.aspect;
    // il sort du bas et remonte tout le long de la partie 1
    const q = Math.max(0, Math.min(1.2, (p - .2 - d.delay * .6) / (.8 - d.delay * .3))) * d.speed;
    const y0 = vh / 2 + .5 - Math.min(1, q) * (d.L * .75 + .5 + vh * .2) - Math.max(0, q - 1) * vh;
    const lim = (minX / innerWidth - .5) * vw + d.W * .75 + .6;
    const x0 = Math.max((d.fx - .5) * vw, lim);
    b.position.set(x0, y0, d.z);
    const T = t * .55 + bitScroll * .0042 + d.ph, pos = b.geometry.attributes.position, col = b.geometry.attributes.color, base = d.base;
    // forme : la ligne centrale ondule (x et z), le pan se tord autour d'elle, les bords battent
    for (let k = 0, n = pos.count; k < n; k++) {
      const uu = base[k * 2], v = base[k * 2 + 1], s = v * d.L;
      const free = .55 + .45 * v;
      const cx = 1.15 * Math.sin(s * .42 + T * 1.0 + d.ph) * free + .3 * Math.sin(s * .95 + T * 1.6 + 1.3);
      const cz = .7 * Math.sin(s * .5 + T * 1.2 + .7 + d.ph);
      const th = 1.5 * Math.sin(s * .36 + T * .85 + d.ph) + .45 * Math.sin(s * .8 + T * 1.7);
      const flut = .22 * Math.sin(uu * 6 + s * 1.3 + T * 2.4) * (Math.abs(uu) * 2);
      // forme libre : les bouts s'effilent en pointe irrégulière, la largeur se pince et s'élargit le long du ruban
      const endB = Math.min(1, v / .16), endT = Math.min(1, (1 - v) / .2);
      const tip = Math.sqrt(Math.min(endB, endT)) * (.7 + .3 * Math.sin(uu * 5 + d.ph));
      const pinch = .55 + .45 * Math.abs(Math.sin(s * .31 + T * .6 + d.ph)) + .12 * Math.sin(s * 1.1 + d.ph * 3);
      const w = (uu + .18 * (1 - tip) * Math.sin(s * .8 + d.ph)) * d.W * pinch * Math.max(.06, tip), ct = Math.cos(th), st = Math.sin(th);
      pos.setXYZ(k, cx + w * ct, s + .3 * Math.sin(uu * 3. + s * .5 - T), cz + w * st + flut);
      // ombrage cinéma : le pan s'assombrit fort quand il se présente de profil et dans les creux
      const face = Math.abs(ct), trough = .5 + .5 * Math.sin(s * .5 - T * 1.2 + .7 + d.ph + 1.4);
      const ao = .32 + .68 * Math.pow(face, .6) * (.6 + .4 * trough);
      col.setXYZ(k, ao, ao * .97, ao * .93);
    }
    pos.needsUpdate = true; col.needsUpdate = true; b.geometry.computeVertexNormals();
    d.u.uFade.value = on;
  });
}
const clock = new THREE.Clock();
let t = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), .05);
  if (!reduce) t += dt * (1 + G.speed * .8);
  U.uTime.value = t;
  // au scroll, toute l'étoffe bouge : ses plis se transforment, elle tourne et glisse ; le motif ne défile que lentement
  U.uPhase.value = t * .12 + G.scroll * .0011;
  U.uFlow.value = G.scroll * (mobile ? .002 : .003);
  cloth.rotation.y = .32 * Math.sin(G.scroll * .00045) * (1 - Math.min(1, G.tear));
  cloth.position.y = .9 * Math.sin(G.scroll * .0003 + 1.) * (1 - Math.min(1, G.tear));
  U.uAmp.value = G.amp; U.uBeat.value = (G.pulse ?? G.beat) * (G.beatPulse || 0);
  cloth.rotation.z = -.62 * Math.max(0, Math.min(1, G.rot)) * (mobile ? .5 : 1);   // en diagonale à travers le mot
  U.uPos.value.set(G.gx * (mobile ? .3 : 1), G.gy, 0); U.uLift.value = G.lift;
  U.uWrap.value = G.wrap; U.uTear.value = G.tear; U.uJoin.value = Math.max(0, Math.min(1, G.join || 0));
  key.shadow.intensity = 1 - .5 * Math.min(1, G.tear);   // sur les bandes : des ombres légères, le tissu reste clair
  U.uHero.value = Math.max(0, Math.min(1, G.hero)); U.uCam.value.set(cloth.position.y, camera.position.z); U.uRot.value = cloth.rotation.z;
  const k = Math.max(0, G.tex), a = Math.floor(k), f = k - a;
  U.uTexA.value = TEX[G.seq[Math.min(a, G.seq.length - 1)]];
  U.uTexB.value = TEX[G.seq[Math.min(a + 1, G.seq.length - 1)]];
  U.uSweep.value = -1.6 + f * 3.2;
  if (word) {
    const h = Math.max(0, Math.min(1, G.hero));
    word.visible = h > .01;
    word.position.y = word.userData.y + (1 - h) * word.userData.vh * .55;   // le mot monte et sort du cadre
    U.uWordR.value.set(0, word.position.y - cloth.position.y, word.userData.w, word.userData.w * 1200 / 4096);
    word.material.opacity = Math.min(1, h * 1.6);
    clothFront.visible = false;   // essai « posé dans le tissu » : l'étoffe reste derrière le mot
    if (clothFront.visible) {
      const ww = word.userData.w, wh = ww * 1200 / 4096, a = new THREE.Vector3(-ww / 2, word.position.y - wh / 2, 0).project(camera), b = new THREE.Vector3(ww / 2, word.position.y + wh / 2, 0).project(camera);
      const bw = renderer.domElement.width, bh = renderer.domElement.height;
      const x0 = (a.x * .5 + .5) * bw, y0 = (a.y * .5 + .5) * bh, x1 = (b.x * .5 + .5) * bw, y1 = (b.y * .5 + .5) * bh;
      UF.uFR.value.set(x0, y0, x1 - x0, y1 - y0);
    }
  }
  if (!reduce && !mobile) {
    mouse.x += (mouse.tx - mouse.x) * .35; mouse.y += (mouse.ty - mouse.y) * .35; mouse.f *= .965;
    U.uMouse.value.set(mouse.x, mouse.y - cloth.position.y, mouse.f * .9);
  }
  syncProxies(); updateBits(t);
  renderer.render(scene, camera);
  if ((++hdrF & 7) === 0) hdrProbe();
});
document.body.classList.add("gl-ready");
