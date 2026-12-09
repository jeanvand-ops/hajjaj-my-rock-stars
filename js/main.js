/* Hassan Hajjaj · My Rock Stars : « L'étoffe »
   Le scroll pilote tout : un état unique (window.G) est calculé à partir de la position
   dans la page, puis lissé à chaque image. Le tissu WebGL (fabric.js) le lit, le texte suit
   des timelines GSAP calées sur les mêmes repères : pas de faux raccord possible. */

gsap.registerPlugin(ScrollTrigger);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mobile = matchMedia("(max-width: 860px), (max-aspect-ratio: 4/5)").matches;

/* ---------- Défilement amorti ---------- */
const lenis = reduce || !window.Lenis ? null : new Lenis({ lerp: .075, wheelMultiplier: .8, anchors: { offset: 0, duration: 2.4 } });
if (lenis) {
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}
const goto = (y, d) => lenis ? lenis.scrollTo(y, { duration: d || 2 }) : window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });

/* ---------- L'état du tissu, calculé au scroll ---------- */
// seq : la suite des étoffes portées par le tissu principal
const SEQ = ["safran", "bleu", "keziah", "billie", "amadou", "souad", "alicia", "caravane", "gnawa", "safran"];
const DEF = { raw: 0, join: 0, gx: 0, gy: 0, amp: 1, lift: 0, hero: 1, rot: 1, dark: 1, wrap: 0, tear: 0, tex: 0, beat: 0 };
window.G = { ...DEF, seq: SEQ, scroll: 0, speed: 0 };
const dusk = document.querySelector(".dusk");
const W = [.1, .3, .5, .7, .9];                       // centre de chaque œuvre dans la galerie
const KEYS = [
  // accroche : le tissu traverse le mot HAJJAJ, sur fond nuit ; puis il glisse lentement à droite pendant que la lumière monte
  ["#accroche", 0,   { gx: 0, lift: -.4, hero: 1, rot: 1, dark: 1, tex: 0, amp: 1 }],
  ["#accroche", .06, { hero: 1, rot: 1, dark: 1, gx: 0 }],
  // le récit : l'étoffe redevient fil brut écru (« Tout commence par un tissu »), puis se tisse, se teint…
  ["#accroche", .16, { raw: 0 }],
  ["#accroche", .3,  { hero: 0, dark: 0, amp: 1, raw: 1 }],
  ["#accroche", .44, { raw: 1 }],
  ["#accroche", .55, { gx: 6, rot: 0, lift: .6 }],
  ["#accroche", .64, { raw: .5 }],
  ["#accroche", .82, { raw: .24 }],
  // manifeste : nouveau motif et nouvelle couleur (wax bleu et vert)
  // … et au détournement, le motif s'imprime
  ["#manifeste", .2, { gx: 6, tex: 0, lift: .6, raw: .24 }],
  ["#manifeste", .45,{ tex: 1, amp: 1.15, lift: 0, raw: 0 }],
  ["#manifeste", .75,{ gx: 6, tear: 0, tex: 1 }],
  // manifeste → anatomie : l'étoffe revient doucement au centre, puis se déchire lentement en trois bandes
  ["#manifeste", 1,  { gx: 0, amp: 1, tex: 1.6 }],
  ["#anatomie", .02, { tear: 0, tex: 2 }],
  ["#anatomie", .28, { tear: 1 }],
  ["#anatomie", 1,   { tear: 1 }],
  ["#galerie", 0,    { tex: 2 }],
  ...W.flatMap((c, i) => [["#galerie", c - .03, { tex: 3 + i }], ["#galerie", c + .03, { tex: 3 + i }]]),
  ["#galerie", 1,    { tex: 7, tear: 1, join: 0 }],
  ["#acid-arab", .03,{ tear: 1, tex: 7, gx: 0, beat: 0, join: 1 }],
  ["#acid-arab", .26,{ tear: 0, tex: 8 }],
  ["#acid-arab", .34,{ gx: -5.2, beat: .4 }],
  ["#acid-arab", .4, { beat: 1 }],
  ["#acid-arab", .9, { beat: 1, gx: -5.2, tex: 8 }],
  // infos pratiques : retour au safran du début
  ["#billets", 0,    { gx: -5.6, tex: 9, beat: 0 }]
];
// vitesses d'amorti : la couleur et le déplacement latéral glissent plus lentement
const FAST = /[?&]fast/.test(location.search) ? 10 : 1;   // pour les captures de test uniquement
const RATE = { raw: 1.1, tex: 1.8, gx: 1.1, lift: 1.3, rot: 1.1, tear: .8, hero: 2.2, dark: 2, amp: 2, beat: 4 };
let K = [];
function buildKeys() {
  const vh = innerHeight;
  let cur = { ...DEF };
  K = KEYS.map(([sel, f, v]) => {
    const el = document.querySelector(sel), top = el.getBoundingClientRect().top + scrollY;
    const span = Math.max(1, el.offsetHeight - vh);
    return { y: top + f * span, v };
  }).sort((a, b) => a.y - b.y).map((k) => (cur = { ...cur, ...k.v }, { y: k.y, v: cur }));
}
const smooth = (t) => t * t * (3 - 2 * t);
function target(y) {
  if (y <= K[0].y) return K[0].v;
  for (let i = 0; i < K.length - 1; i++) {
    if (y < K[i + 1].y) {
      const a = K[i], b = K[i + 1], t = smooth((y - a.y) / (b.y - a.y)), o = {};
      for (const p in DEF) o[p] = a.v[p] + (b.v[p] - a.v[p]) * t;
      return o;
    }
  }
  return K[K.length - 1].v;
}
ScrollTrigger.addEventListener("refresh", buildKeys);
buildKeys();
Object.assign(G, target(scrollY));
gsap.ticker.add((time, dtms) => {
  const dt = Math.min(dtms / 1000, .05), y = lenis ? lenis.animatedScroll : scrollY;
  const T = target(y), k = reduce ? 1 : 1 - Math.exp(-dt * 5);
  for (const p in DEF) G[p] += (T[p] - G[p]) * (reduce ? 1 : 1 - Math.exp(-dt * (RATE[p] || 3) * FAST));
  G.scroll = y;
  const v = lenis ? Math.abs(lenis.velocity) : 0;
  G.speed += (Math.min(v / 40, 2.5) - G.speed) * .08;
  // la création d'Acid Arab bat à environ 120 BPM : le tissu respire avec elle
  dusk.style.opacity = G.dark.toFixed(3);
  document.body.classList.toggle("is-dark", G.dark > .5);
  // son activé : tout le site bat avec la musique, comme au chapitre 4
  G.snd = (G.snd || 0) + ((musicOn ? 1 : 0) - (G.snd || 0)) * (1 - Math.exp(-dt * 2));
  G.pulse = Math.max(G.beat, G.snd);
  if (G.pulse > .01) G.beatPulse = Math.pow(Math.sin(Math.PI * ((time * 2) % 1)), 4);   // pulsation douce, sans saut à chaque temps
});

/* ---------- Repères : chapitre actif, pourcentage, nuit ---------- */
const nav = document.querySelectorAll(".hdr__nav a"), pct = document.getElementById("pct");
document.querySelectorAll("[data-n]").forEach((sec) => {
  if (sec.tagName === "A") return;
  ScrollTrigger.create({ trigger: sec, start: "top 50%", end: "bottom 50%",
    onToggle(self) { if (self.isActive) nav.forEach((a) => a.classList.toggle("is-on", a.dataset.n === sec.dataset.n)); } });
});
ScrollTrigger.create({ start: 0, end: "max", onUpdate(self) { pct.textContent = Math.round(self.progress * 100) + "%"; } });
ScrollTrigger.create({ trigger: "#acid-arab", start: "top 40%", end: "bottom 60%", onToggle(self) { document.body.classList.toggle("is-night", self.isActive); } });

const tl = (sel, extra = {}) => gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: sel, start: "top top", end: "bottom bottom", scrub: reduce ? true : 1.8, ...extra } });
const show = (t, el, at, dur = .06, y = 40) => t.fromTo(el, { opacity: 0, y }, { opacity: 1, y: 0, duration: dur, ease: "power2.out" }, at);
const hide = (t, el, at, dur = .06) => t.to(el, { opacity: 0, y: -40, duration: dur, ease: "power2.in" }, at);

/* ---------- 01 · Accroche sensorielle ---------- */
gsap.from(".hero > *", { opacity: 0, y: 50, duration: 1.4, stagger: .12, ease: "power3.out", delay: .5 });
gsap.from(".hdr, .meter", { opacity: 0, duration: 1.2, delay: 1.2 });
const t1 = tl("#accroche");
t1.to(".hero", { opacity: 0, y: -60, duration: .12 }, .04);
show(t1, ".s1a", .24); hide(t1, ".s1a", .42);
show(t1, ".s1b", .48); hide(t1, ".s1b", .66);
show(t1, ".s1c", .72); hide(t1, ".s1c", .92);

/* ---------- 02 · Manifeste ---------- */
const t2 = tl("#manifeste");
show(t2, ".m0", .04); show(t2, ".m1", .06, .08);
show(t2, ".m2", .2); show(t2, ".m3", .36);
t2.fromTo(".m5", { opacity: 0 }, { opacity: 1, duration: .05 }, .5);
show(t2, ".m4", .58);
t2.to(".s2 .col > *", { opacity: 0, y: -30, duration: .08, stagger: .01 }, .84).to(".m5", { opacity: 0, duration: .05 }, .84);

/* ---------- 03 · Anatomie d'un portrait ---------- */
const STEPS = [.3, .44, .58, .72, .86];
const SPOTS = [[76, 40, 26], [41, 20, 12], [47, 64, 17], [6, 52, 10], [50, 50, 80]];
const photo = document.querySelector(".ana__photo"), spot = document.querySelector(".ana__spot");
const items = document.querySelectorAll(".ana__steps li"), hots = document.querySelectorAll(".hot");
// chaque repère : un point discret ; actif, l'œuvre zoome lentement sur ce détail
hots.forEach((h, i) => { h.style.setProperty("--i", i); h.innerHTML = "<i></i>"; });
// l'œuvre se tisse point par point : les fils de chaîne se tendent, puis la trame avance rang après rang,
// maille après maille (un point dessus, un point dessous), et l'image apparaît dans la toile
function slices(img) {
  const cv = document.createElement("canvas"); cv.className = "weave"; cv.setAttribute("aria-hidden", "true");
  img.after(cv); img.classList.add("is-sliced");
  const g = cv.getContext("2d"), st = { p: 0, w: 0, h: 0, cell: 10, warp: null, grain: null };
  const src = new Image(); src.src = img.currentSrc || img.src;
  function cover(c, w, h) {                                          // dessine l'image en object-fit: cover
    const r = Math.max(w / src.naturalWidth, h / src.naturalHeight), dw = src.naturalWidth * r, dh = src.naturalHeight * r;
    c.drawImage(src, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }
  function prep() {
    const dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(img.offsetWidth * dpr), h = Math.round(img.offsetHeight * dpr);
    if (!w || !h || !src.naturalWidth) return;
    cv.width = st.w = w; cv.height = st.h = h; st.cell = Math.max(8, Math.round(w / 44));
    // la chaîne : l'image vue seulement à travers des fils verticaux fins
    const wc = document.createElement("canvas"); wc.width = w; wc.height = h; const wg = wc.getContext("2d"); cover(wg, w, h);
    wg.globalCompositeOperation = "destination-in"; wg.fillStyle = "#000";
    for (let x = 0; x < w; x += st.cell) wg.fillRect(x + st.cell * .3, 0, st.cell * .4, h);
    st.warp = wc;
    // le grain de toile : un point dessus, un point dessous
    const gc = document.createElement("canvas"); gc.width = w; gc.height = h; const gg = gc.getContext("2d");
    for (let y = 0, r = 0; y < h; y += st.cell, r++) for (let x = 0, k = 0; x < w; x += st.cell, k++) {
      const up = (r + k) % 2 === 0;
      const gr = gg.createLinearGradient(x, y, up ? x : x + st.cell, up ? y + st.cell : y);
      gr.addColorStop(0, up ? "rgba(255,240,220,.22)" : "rgba(0,0,0,.18)"); gr.addColorStop(1, up ? "rgba(0,0,0,.18)" : "rgba(255,240,220,.16)");
      gg.fillStyle = gr; gg.fillRect(x, y, st.cell, st.cell);
    }
    st.grain = gc; draw();
  }
  function draw() {
    if (!st.w) return;
    const { w, h, cell } = st, p = st.p;
    g.clearRect(0, 0, w, h);
    if (p <= 0) return;
    const pw = Math.min(1, p / .22);                                // 1) la chaîne se tend, de haut en bas
    g.globalAlpha = .55 * Math.min(1, pw * 1.4);
    g.drawImage(st.warp, 0, 0, w, h * pw, 0, 0, w, h * pw);
    g.globalAlpha = 1;
    const rows = Math.ceil(h / cell), cols = Math.ceil(w / cell);
    const q = Math.max(0, Math.min(1, (p - .18) / .74)) * rows;     // 2) la trame avance, rang par rang
    const full = Math.floor(q), part = q - full;
    g.save(); g.beginPath();
    g.rect(0, 0, w, full * cell);
    if (full < rows) {                                              // le rang en cours se remplit maille par maille, une maille sur deux d'abord
      const n = Math.floor(part * cols * 2), ltr = full % 2 === 0;
      for (let i = 0; i < Math.min(n, cols * 2); i++) {
        const k = i < cols ? i * 2 : (i - cols) * 2 + 1; if (k >= cols) continue;
        const x = (ltr ? k : cols - 1 - k) * cell;
        g.rect(x, full * cell, cell, cell);
      }
    }
    g.clip(); cover(g, w, h); g.restore();
    const fade = 1 - Math.max(0, Math.min(1, (p - .9) / .1));      // 3) le grain de toile s'efface, l'image reste nette
    if (fade > 0) { g.save(); g.beginPath(); g.rect(0, 0, w, Math.min(h, (full + 1) * cell)); g.clip(); g.globalAlpha = fade; g.drawImage(st.grain, 0, 0); g.restore(); }
  }
  if (src.complete) prep(); else src.onload = prep;
  addEventListener("resize", prep); ScrollTrigger.addEventListener("refresh", prep);
  return { st, draw };
}
const weaveIn = (t, wv, at, d) => t.fromTo(wv.st, { p: 0 }, { p: 1, duration: d, ease: "none", onUpdate: wv.draw }, at);
// la séance photo : un viseur glisse d'un détail à l'autre ; la mise au point se fait sur lui, le reste de l'œuvre est flou
const pImg = photo.querySelector("img");
// La vue éclatée : l'œuvre se démonte en 3D en trois couches (le décor, le modèle détouré, le cadre de bidons),
// les 30 bidons sortent un par un de leurs cases puis y retournent, et tout se remonte exactement en l'œuvre d'origine.
const xpRig = document.querySelector(".xp__rig"), xpL = [...document.querySelectorAll(".xp__l")];
const xpCans = [...document.querySelectorAll(".xp__can")].map((c) => ({ c, k: +getComputedStyle(c).getPropertyValue("--k") || +c.style.getPropertyValue("--k") }));
const xpA = [...document.querySelectorAll(".xp__a")], xpTags = [...document.querySelectorAll(".xp__tag")];
const X = { b: 0, g: 0, ry: 0, u0: 1, u1: 1, u2: 1, cans: 0, back: 0 };
const ez = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
let xmx = 0, xmy = 0, xtx = 0, xty = 0;
addEventListener("pointermove", (e) => { xtx = e.clientX / innerWidth - .5; xty = e.clientY / innerHeight - .5; }, { passive: true });
const anaSec = document.getElementById("anatomie"), xpPage = document.querySelector(".xp__page"), xpSh = [...document.querySelectorAll(".xp__sh")];
const GAP = [-.2, 0, .2];                       // place de chaque couche sur la page, d'arrière en avant (en hauteur d'œuvre)
const PF = .42, PD = 1.55;                      // bord avant de la page et profondeur de la page
function renderXP() {
  const r = anaSec.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
  xmx += (xtx - xmx) * .08; xmy += (xty - xmy) * .08;
  const B = X.b, H = photo.offsetHeight, Wd = photo.offsetWidth, ups = [X.u0, X.u1, X.u2];
  const open = B > .002 || X.g > .002 || ups.some((u) => u < .998) || X.cans > .002;
  photo.classList.toggle("is-xp", open); window.__xp = Math.max(B, X.g);
  if (!open) return;
  const beat = 1 + .012 * ((window.G && (G.pulse ?? G.beat)) || 0), tilt = .3 + B;
  // vue de dessus sur le livre ouvert ; la souris fait tourner légèrement la page
  xpRig.style.transform = `translateY(${(.16 * H * B).toFixed(1)}px) rotateX(${(-54 * B - xmy * 7 * tilt).toFixed(2)}deg) rotateY(${(X.ry + xmx * 14 * tilt).toFixed(2)}deg) scale(${((1 - .2 * B) * beat).toFixed(4)})`;
  xpPage.style.setProperty("--pd", PD * 100 / 1 + "%");
  xpPage.style.height = (PD * H) + "px";
  xpPage.style.transform = `translateZ(${(PF * H).toFixed(1)}px) rotateX(-90deg)`;
  xpPage.style.setProperty("--pg", Math.min(1, B * 1.6).toFixed(3));
  photo.style.setProperty("--ex", B.toFixed(3));
  xpL.forEach((l, i) => {
    const u = ups[i], z = GAP[i] * H * X.g;
    // couchée : la couche est à plat sur la page (pliée vers l'arrière) ; dressée : debout, comme une découpe de livre animé
    l.style.transform = `translateZ(${z.toFixed(1)}px) translateY(${(-(2 - i) * .6 * (1 - u)).toFixed(2)}px) rotateX(${((1 - u) * 90).toFixed(2)}deg)`;
    l.style.setProperty("--tab", Math.min(1, X.g * 2).toFixed(2));
    // ombre portée sur la page, derrière la couche (lumière de face), qui s'allonge quand elle se dresse
    const sh = xpSh[i], len = u * .3 * H * B, w = (i === 2 ? 1 : .72) * Wd * (i === 1 ? .45 : 1);
    sh.style.left = ((1.44 * Wd - w) / 2) + "px"; sh.style.width = w + "px";
    sh.style.top = ((PF * H - z) + 4) + "px"; sh.style.height = Math.max(1, len) + "px";
    sh.style.opacity = (u * B * (i === 1 ? .55 : .42)).toFixed(3);
  });
  xpCans.forEach(({ c, k }) => {
    const pop = ez((X.cans - k * .78) / .22) * (1 - ez((X.back - k * .78) / .22));
    c.style.setProperty("--pz", (pop * .11 * H).toFixed(1)); c.style.setProperty("--pr", (-pop * 26).toFixed(1));
  });
  const pin = anaSec.querySelector(".pin").getBoundingClientRect();
  xpTags.forEach((t, i) => {
    if (+getComputedStyle(t).opacity < .01) return;
    const a = xpA[i].getBoundingClientRect(), w = t.offsetWidth;
    const x = Math.min(a.left + 58, innerWidth - w - 24), y = a.top - 20;
    t.style.left = (x - pin.left) + "px"; t.style.top = (y - pin.top) + "px";
    t.style.setProperty("--ln", Math.max(0, Math.min(1, (x - a.left - 6) / 46)));
  });
}
gsap.ticker.add(renderXP);
const pop = { duration: .07, ease: "back.out(1.7)" };
const t3 = tl("#anatomie");
show(t3, ".ana__head", .08);
t3.fromTo(".ana__photo", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .08, ease: "power2.out" }, .1)
  .fromTo(".ana__photo", { "--sh": 0 }, { "--sh": 1, duration: .06 }, .14)
  // 1) l'œuvre se couche : elle devient la page d'un livre ouvert, toutes les couches à plat
  .fromTo(X, { b: 0, g: 0, u0: 1, u1: 1, u2: 1 }, { b: 1, g: 1, u0: 0, u1: 0, u2: 0, duration: .12, ease: "power2.inOut" }, .16)
  // 2) on tourne la page : les découpes se dressent une à une, avec un petit rebond de papier
  .to(X, { u0: 1, ...pop }, .3)
  .to(X, { u1: 1, ...pop }, .37)
  .to(X, { u2: 1, ...pop }, .44)
  .fromTo(xpTags, { opacity: 0, x: 30 }, { opacity: 1, x: 0, duration: .04, stagger: .07, ease: "power2.out" }, .33)
  // 3) les bidons sortent de leurs cases en vague, pendant que le livre tourne doucement
  .fromTo(X, { cans: 0 }, { cans: 1, duration: .14 }, .52)
  .fromTo(X, { back: 0 }, { back: 1, duration: .14 }, .6)
  .fromTo(X, { ry: 0 }, { ry: -22, duration: .14, ease: "sine.inOut" }, .3)
  .to(X, { ry: 18, duration: .2, ease: "sine.inOut" }, .48)
  .to(xpTags, { opacity: 0, x: 20, duration: .03, stagger: .01 }, .72)
  // 4) on se place face à la page : les découpes s'alignent et on retrouve l'œuvre exacte
  .to(X, { b: 0, g: 0, ry: 0, duration: .14, ease: "power2.inOut" }, .74)
  .fromTo(".xp__q", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .05, ease: "power2.out" }, .86)
  .to(".ana__photo, .ana__head, .xp__q", { opacity: 0, y: -30, duration: .04 }, .95);
/* ---------- 03 · Les rock stars, devant trois bandes de tissu déchirées ---------- */
const t3b = tl("#galerie");
show(t3b, ".gal__label", .02, .03, 10); show(t3b, ".gal__q", .03, .03, 10);
gsap.utils.toArray(".work").forEach((w, i) => {
  const c = W[i], img = w.querySelector("img"), cap = w.querySelector("figcaption");
  const bits = [...cap.children];
  // l'œuvre est posée comme un tirage qu'on dépose, la carte arrive comme une carte qu'on distribue
  const pic = document.createElement("span"); pic.className = "pic"; img.before(pic); pic.append(img);
  // l'œuvre arrive comme une carte qu'on retourne (d'après l'animation de Jean) : elle monte du bas en pivotant, puis se pose bien à plat
  t3b.fromTo(w, { opacity: 0 }, { opacity: 1, duration: .012 }, c - .085)
    .fromTo(pic, { yPercent: 115, xPercent: -18, rotation: -26, rotationX: 48, transformPerspective: 1400, transformOrigin: "50% 100%" },
      { yPercent: 0, xPercent: 0, rotation: 0, rotationX: 0, duration: .075, ease: "power2.out" }, c - .085)
    .fromTo(pic, { "--sh": 0 }, { "--sh": 1, duration: .03 }, c - .06)
    .fromTo(cap, { x: 160, y: 30, rotation: 9, rotationY: -40, transformPerspective: 1000, opacity: 0 },
      { x: 0, y: 0, rotation: 0, rotationY: 0, opacity: 1, duration: .045, ease: "power3.out" }, c - .07)
    .fromTo(bits, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: .02, stagger: .006, ease: "power2.out" }, c - .055);
  t3b.to(pic, { yPercent: -125, xPercent: 16, rotation: 24, rotationX: -42, transformOrigin: "50% 0%", duration: .05, ease: "power2.inOut" }, c + .045)
    .to(cap, { x: 120, rotation: 6, opacity: 0, duration: .03, ease: "power2.in" }, c + .045)
    .to(w, { opacity: 0, duration: .02 }, c + .065);
});
t3b.fromTo(".gal__cta", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .04 }, .12).to(".gal__cta", { opacity: 0, duration: .03 }, .96)
  .to(".gal__label, .gal__q", { opacity: 0, duration: .03 }, .96);

/* ---------- 04 · Rencontre sonore avec Acid Arab ---------- */
const t4 = tl("#acid-arab");
show(t4, ".a0", .22); show(t4, ".a1", .24, .08); show(t4, ".a2", .3); show(t4, ".a3", .34);
show(t4, ".a4", .44); show(t4, ".s4 .a5", .56);
t4.fromTo(".a6", { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: .08 }, .4)
  .to(".s4 .col > *, .a6", { opacity: 0, y: -30, duration: .06 }, .92);

/* ---------- 05 · Infos pratiques ---------- */
gsap.from(".info > *", { scrollTrigger: { trigger: ".s5", start: "top 75%", end: "top 25%", scrub: 1 }, y: 50, opacity: 0, stagger: .08 });

/* ---------- Le son : la création d'Acid Arab, jamais en lecture automatique ---------- */
const btn = document.getElementById("sound");
function setSound(on) {
  btn.setAttribute("aria-pressed", on);
  btn.querySelector("span").textContent = on ? "Son on" : "Son";
  if (on) loadYT();
  syncMusic();
}
btn.addEventListener("click", () => setSound(btn.getAttribute("aria-pressed") !== "true"));
document.getElementById("enter").addEventListener("click", () => {
  setSound(true);
  const st = t1.scrollTrigger; goto(st.start + (st.end - st.start) * .3, 3.2);
});
document.getElementById("listen").addEventListener("click", () => setSound(true));

/* Le morceau est lu par le lecteur YouTube officiel (clip publié par le groupe), visible dans l'encart
   « En écoute » : aucun fichier audio copié sur le site. */
const MUSIC_ID = "Q8ANK6gotkk";      // Acid Arab, Ghita Lahmamssi & Sofiane Saidi, Goulou Marhaba (Official Video)
const np = document.getElementById("np");
let yt = null, ytReady = false, ytFailed = false, musicOn = false, zoneFrame = false, zoneS4 = false, fadeT = null;
function loadYT() {
  if (window.YT || document.getElementById("ytapi")) return;
  const sc = document.createElement("script"); sc.id = "ytapi"; sc.src = "https://www.youtube.com/iframe_api"; document.head.appendChild(sc);
}
window.onYouTubeIframeAPIReady = () => {
  yt = new YT.Player("yt", {
    videoId: MUSIC_ID, host: "https://www.youtube-nocookie.com",
    playerVars: { playsinline: 1, rel: 0, controls: 1, start: 0 },
    events: { onReady() { ytReady = true; syncMusic(); }, onError() { ytFailed = true; syncMusic(); } }
  });
};
function fadeTo(vol, then) {
  clearInterval(fadeT);
  let v = yt.getVolume ? yt.getVolume() : 0;
  fadeT = setInterval(() => {
    v += Math.sign(vol - v) * 4;
    if (Math.abs(vol - v) <= 4) { v = vol; clearInterval(fadeT); then && then(); }
    yt.setVolume(v);
  }, 40);
}
function syncMusic() {
  const want = btn.getAttribute("aria-pressed") === "true" && !ytFailed;
  np.classList.toggle("is-on", want && ytReady);
  if (!ytReady || want === musicOn) return;
  musicOn = want;
  if (want) { yt.setVolume(0); yt.playVideo(); fadeTo(85); }
  else fadeTo(0, () => yt.pauseVideo());
}

/* En-tête : un fond crème translucide (comme le panneau des infos) apparaît seulement quand le texte chevauche un objet */
{
  const hdr = document.querySelector(".hdr"), parts = [...hdr.children];
  const OBJ = "img, video, iframe, .info, .plate__lab, figcaption, .ana__head h2, .ana__head .label, .gal__label, .ana__photo, .say, .col, .btn, .work";
  let on = false, offAt = 0;
  const check = () => {
    if (G.dark > .5) { if (on) { on = false; document.body.classList.remove("hdr-panel"); } return; }   // pas de fond sur l'accueil
    let hit = !!window.__hdrGL;
    if (!hit) {
      const H = hdr.offsetHeight;
      outer: for (const el of parts) {
        const r = el.getBoundingClientRect();
        for (let k = 0; k <= 6; k++) {
          const x = r.left + r.width * k / 6;
          for (const y of [H * .35, H * .65]) {
            for (const e of document.elementsFromPoint(x, y)) {
              if (hdr.contains(e) || e.closest(".hdr-bg")) continue;
              if (e.matches(OBJ) || e.closest(".info, .plate__lab, .work, .ana__photo")) { hit = true; break outer; }
            }
          }
        }
      }
    }
    const now = performance.now();
    if (hit) { offAt = now + 450; if (!on) { on = true; document.body.classList.add("hdr-panel"); } }
    else if (on && now > offAt) { on = false; document.body.classList.remove("hdr-panel"); }
  };
  let last = 0;
  const loop = (t) => { if (t - last > 120) { last = t; check(); } requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}

/* Galerie : les carrés de couleur du dossier de presse sortent de derrière l'œuvre, par deux coins opposés,
   puis rentrent et laissent la place à une autre paire (autres coins, autre couleur) : comme dans l'animation de Jean.
   Ils restent derrière le tissu (calque fixe sous l'étoffe). */
{
  const box = document.querySelector(".blocks"), sq = [...box.children];
  const COLS = ["#38a334", "#003baf", "#ff6902", "#009dc1", "#ffd60d"];
  const pics = () => [...document.querySelectorAll(".work .pic")];
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  // pour chaque carré : coin (sx, sy = -1 haut/gauche, +1 bas/droite), paire 0 ou 1
  const DEF = [{ sx: 1, sy: -1, pr: 0 }, { sx: -1, sy: 1, pr: 0 }, { sx: -1, sy: -1, pr: 1 }, { sx: 1, sy: 1, pr: 1 }];
  gsap.ticker.add(() => {
    const p = t3b.progress(), list = pics();
    let k = -1; W.forEach((c, i) => { if (p > c - .085 && p < c + .085) k = i; });
    if (k < 0 || !list[k]) { sq.forEach((e) => { e.style.opacity = 0; }); return; }
    const u = (p - (W[k] - .085)) / .17, r = list[k].getBoundingClientRect();
    const S = r.width * (innerWidth < 861 ? .42 : .6), t = performance.now() / 1000;
    // une seule paire par œuvre, qui alterne d'une œuvre à l'autre (haut droite + bas gauche, puis haut gauche + bas droite) ;
    // elle sort lentement une fois l'œuvre posée et rentre lentement avant qu'elle reparte
    const v0 = ease((u - .34) / .2) * (1 - ease((u - .64) / .14)), prog = k % 2 ? [0, v0] : [v0, 0];
    DEF.forEach((d, i) => {
      const e = sq[i], v = prog[d.pr];
      if (v <= .001) { e.style.opacity = 0; return; }
      const s = S * (1 + .035 * Math.sin(t * 2.2 + i));            // une légère respiration pendant la pose
      const cx = d.sx > 0 ? r.right : r.left, cy = d.sy > 0 ? r.bottom : r.top;
      const hx = cx - (d.sx > 0 ? s : 0), hy = cy - (d.sy > 0 ? s : 0);          // caché sous le coin de l'œuvre
      const ox = d.sx * s * .62, oy = d.sy * s * .55;                             // sorti : il déborde du coin
      Object.assign(e.style, { opacity: 1, width: s + "px", height: s + "px", backgroundColor: COLS[k],
        transform: `translate(${hx + ox * v}px, ${hy + oy * v}px)` });
    });
  });
}
