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
const DEF = { join: 0, gx: 0, gy: 0, amp: 1, lift: 0, hero: 1, rot: 1, dark: 1, wrap: 0, tear: 0, tex: 0, beat: 0 };
window.G = { ...DEF, seq: SEQ, scroll: 0, speed: 0 };
const dusk = document.querySelector(".dusk");
const W = [.1, .3, .5, .7, .9];                       // centre de chaque œuvre dans la galerie
const KEYS = [
  // accroche : le tissu traverse le mot HAJJAJ, sur fond nuit ; puis il glisse lentement à droite pendant que la lumière monte
  ["#accroche", 0,   { gx: 0, lift: -.4, hero: 1, rot: 1, dark: 1, tex: 0, amp: 1 }],
  ["#accroche", .06, { hero: 1, rot: 1, dark: 1, gx: 0 }],
  ["#accroche", .3,  { hero: 0, dark: 0, amp: 1 }],
  ["#accroche", .55, { gx: 6, rot: 0, lift: .6 }],
  // manifeste : nouveau motif et nouvelle couleur (wax bleu et vert)
  ["#manifeste", .2, { gx: 6, tex: 0, lift: .6 }],
  ["#manifeste", .45,{ tex: 1, amp: 1.15, lift: 0 }],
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
const RATE = { tex: 1.8, gx: 1.1, lift: 1.3, rot: 1.1, tear: .8, hero: 2.2, dark: 2, amp: 2, beat: 4 };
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
// Le portrait en 4 cartes : décor, modèle, stylisme, cadre arrivent un par un, en gros plan, comme des cartes qu'on retourne ;
// puis les 4 cartes reviennent se poser exactement à leur place dans l'œuvre, qui se recompose (la séance).
const KC = [   // détail : [gauche, haut, largeur, hauteur] en fraction de la photo (même proportion que la carte)
  { i: 0, r: [.62, .5, .25, .227] },
  { i: 1, r: [.22, .1, .40, .363] },
  { i: 2, r: [.22, .5, .44, .4] },
  { i: 3, r: [0, 0, .33, .3] }
];
const pin3 = document.querySelector("#anatomie .pin");
const kcards = KC.map(({ i, r }, n) => {
  const li = items[i], el = document.createElement("div"); el.className = "kc";
  el.innerHTML = `<div class="kc__pic" style="background-size:${100 / r[2]}% ${100 / r[3]}%;background-position:${r[0] / (1 - r[2]) * 100}% ${r[1] / (1 - r[3]) * 100}%"></div>
    <div class="kc__cap"><b>${li.querySelector("button").lastChild.textContent}<span>0${n + 1}</span></b><p>${li.querySelector("p").innerHTML}</p></div>`;
  pin3.append(el); return { el, pic: el.querySelector(".kc__pic"), cap: el.querySelector(".kc__cap"), r };
});
const seance = document.createElement("div"); seance.className = "kc__cap kc__final";
seance.innerHTML = `<b>${items[4].querySelector("button").lastChild.textContent}</b><p>${items[4].querySelector("p").innerHTML}</p>`;
pin3.append(seance);
// où chaque carte doit se poser pour retrouver sa place dans l'œuvre entière
const landing = (k, prop) => () => {
  const P = photo.getBoundingClientRect(), C = kcards[k].pic, cw = C.offsetWidth, ch = C.offsetHeight;
  const B = pin3.getBoundingClientRect(), r = kcards[k].r;
  const cx = C.offsetLeft + kcards[k].el.offsetLeft + cw / 2, cy = C.offsetTop + kcards[k].el.offsetTop + ch / 2;
  const tx = P.left - B.left + (r[0] + r[2] / 2) * P.width, ty = P.top - B.top + (r[1] + r[3] / 2) * P.height;
  return prop === "x" ? tx - cx : prop === "y" ? ty - cy : (r[3] * P.height) / ch;
};
const CW = [.16, .32, .48, .64];   // début de chaque carte dans la scène
const t3 = tl("#anatomie");
show(t3, ".ana__head", .1);
kcards.forEach(({ el, pic, cap }, k) => {
  const a = CW[k], other = (k % 2 ? 1 : -1);
  t3.set(el, { opacity: 1 }, a - .001)
    .fromTo(pic, { yPercent: 120, xPercent: -20 * other, rotation: -24 * other, rotationX: 50, transformPerspective: 1400, transformOrigin: "50% 100%" },
      { yPercent: 0, xPercent: 0, rotation: 0, rotationX: 0, duration: .05, ease: "power3.out" }, a)
    .fromTo(cap, { x: 160, y: 30, rotation: 9, rotationY: -40, transformPerspective: 1000, opacity: 0 },
      { x: 0, y: 0, rotation: 0, rotationY: 0, opacity: 1, duration: .04, ease: "power3.out" }, a + .02)
    .fromTo(cap.children, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: .02, stagger: .006 }, a + .035)
    // la carte se range : elle s'envole en petit vers le haut, en attendant la recomposition
    .to(cap, { x: 120, rotation: 6, opacity: 0, duration: .025, ease: "power2.in" }, a + .13)
    .to(pic, { yPercent: -130, xPercent: 14 * other, rotation: 18 * other, rotationX: -40, transformOrigin: "50% 0%", duration: .03, ease: "power2.in" }, a + .13);
});
// recomposition : les 4 détails redescendent ensemble et se posent pile à leur place
kcards.forEach(({ el, pic }, k) => {
  t3.set(pic, { transformOrigin: "50% 50%", immediateRender: false }, .8)
    .fromTo(el, { x: 0, y: 0 }, { x: landing(k, "x"), y: landing(k, "y"), duration: .001, immediateRender: false }, .8)
    .fromTo(pic, { scale: landing(k, "s"), yPercent: -160, xPercent: 0, rotation: (k % 2 ? 12 : -12), rotationX: -30 },
      { scale: landing(k, "s"), yPercent: 0, xPercent: 0, rotation: 0, rotationX: 0, duration: .05, ease: "power3.out", immediateRender: false }, .8 + k * .012);
});
t3.fromTo(".ana__photo", { opacity: 0 }, { opacity: 1, duration: .02 }, .875)
  .to(kcards.map((c) => c.el), { opacity: 0, duration: .015 }, .89)
  .fromTo(seance, { opacity: 0, x: 60 }, { opacity: 1, x: 0, duration: .03, ease: "power3.out" }, .88)
  .to(".ana__photo, .ana__head, .kc__final", { opacity: 0, y: -40, duration: .04 }, .96);

/* ---------- 03 · Les rock stars, devant trois bandes de tissu déchirées ---------- */
const t3b = tl("#galerie");
show(t3b, ".gal__label", .02, .03, 10);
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
  t3b.to(pic, { yPercent: -125, xPercent: 16, rotation: 24, rotationX: -42, transformOrigin: "50% 0%", duration: .05, ease: "power2.inOut" }, c + .036)
    .to(cap, { x: 120, rotation: 6, opacity: 0, duration: .03, ease: "power2.in" }, c + .045)
    .to(w, { opacity: 0, duration: .02 }, c + .065);
});
t3b.fromTo(".gal__cta", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .04 }, .12).to(".gal__cta", { opacity: 0, duration: .03 }, .96)
  .to(".gal__label", { opacity: 0, duration: .03 }, .96);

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
    const v0 = ease((u - .36) / .2) * (1 - ease((u - .6) / .16)), prog = k % 2 ? [0, v0] : [v0, 0];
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
