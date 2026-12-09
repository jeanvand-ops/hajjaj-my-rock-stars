/* Une toile simulée (grille de particules, contraintes de distance, résistance de l'air, rappel doux vers sa pose)
   et son rendu : surface spline mate, trame fine, envers écru. Utilisée par les cartels de la galerie. */
import * as THREE from "three";
/* ---------- la toile : simulation ---------- */
export class Cloth {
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
    const ks = (this.k || 55) * dt * dt, air = 1 - Math.exp(-6 * dt), damp = Math.exp(-3.2 * dt);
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
export const VERT = `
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
export const FRAG = `
uniform sampler2D uMap; uniform float uSolid, uDim, uAlpha; uniform vec2 uThreads; uniform vec3 uTint;
in vec2 vUv; in vec3 vN; in vec3 vW;
void main() {
  vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vW);
  vec4 tx = texture(uMap, vUv);
  vec3 alb = uSolid > .5 ? uTint : tx.rgb;
  float ta = uSolid > .5 ? 1. : tx.a;
  if (!gl_FrontFacing) { N = -N; alb = vec3(.86, .81, .73); }             // l'envers : une toile écrue
  // trame : fils fins, effacés quand ils deviennent plus petits qu'un pixel
  vec2 w = vUv * uThreads; vec2 fw = fwidth(w);
  float fade = clamp(1. - max(fw.x, fw.y) * 1.3, 0., 1.);
  float warp = .5 + .5 * sin(w.x * 6.2832), weft = .5 + .5 * sin(w.y * 6.2832 + step(.5, fract(w.x * .5)) * 3.1416);
  float weave = 1. - fade * (.15 * warp * weft + .07 * (1. - warp));
  vec3 L = normalize(vec3(-.4, .55, 1.));
  float ndl = dot(N, L), dif = clamp((ndl + .45) / 1.45, 0., 1.);       // diffus enveloppé : pas de reflet plastique
  float nv = max(dot(N, V), 0.);
  vec3 c = alb * weave * (.42 + .68 * dif);
  // velours de la fibre : un léger halo aux angles rasants, jamais de point brillant
  c += pow(1. - nv, 3.) * .22 * mix(alb, vec3(1., .96, .9), .45);
  // creux des plis un peu plus sombres
  c *= .9 + .1 * smoothstep(-.2, .6, ndl);
  c = mix(c, vec3(.93, .89, .83), uDim);
  gl_FragColor = vec4(c, uAlpha * ta);
  #include <colorspace_fragment>
}`;

// ombre douce : un rectangle flou dessiné une fois
export const shTex = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
  g.filter = "blur(13px)"; g.fillStyle = "rgba(40,14,4,1)"; g.fillRect(24, 24, 80, 80);
  return new THREE.CanvasTexture(c);
})();
