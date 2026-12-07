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
const DEF = { gx: 0, gy: 0, amp: 1, lift: 0, hero: 1, rot: 1, dark: 1, wrap: 0, tear: 0, tex: 0, beat: 0 };
window.G = { ...DEF, seq: SEQ, scroll: 0, speed: 0 };
const dusk = document.querySelector(".dusk");
const W = [.1, .3, .5, .7, .9];                       // centre de chaque œuvre dans la galerie
const KEYS = [
  // accroche : le tissu traverse le mot HAJJAJ, sur fond nuit ; puis il glisse lentement à droite pendant que la lumière monte
  ["#accroche", 0,   { gx: 0, lift: -.4, hero: 1, rot: 1, dark: 1, tex: 0 }],
  ["#accroche", .06, { hero: 1, rot: 1, dark: 1, gx: 0 }],
  ["#accroche", .3,  { hero: 0, dark: 0 }],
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
  ["#galerie", 1,    { tex: 7, tear: 1 }],
  ["#acid-arab", .03,{ tear: 1, tex: 7, gx: 0, beat: 0 }],
  ["#acid-arab", .2, { tear: 0, tex: 8 }],
  ["#acid-arab", .28,{ gx: -5.2, beat: .4 }],
  ["#acid-arab", .4, { beat: 1 }],
  ["#acid-arab", .9, { beat: 1, gx: -5.2, tex: 8 }],
  // infos pratiques : retour au safran du début
  ["#billets", 0,    { gx: -5.6, tex: 9, beat: 0 }]
];
// vitesses d'amorti : la couleur et le déplacement latéral glissent plus lentement
const FAST = /[?&]fast/.test(location.search) ? 10 : 1;   // pour les captures de test uniquement
const RATE = { tex: 1.8, gx: 1.1, lift: 1.3, rot: 1.1, tear: 1.3, hero: 2.2, dark: 2, amp: 2, beat: 4 };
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
  if (G.beat > .01) G.beatPulse = Math.pow(Math.sin(Math.PI * ((time * 2) % 1)), 4);   // pulsation douce, sans saut à chaque temps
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
// chaque repère est un couvercle de boîte en métal vu du dessus, avec sa languette (dessin original)
const LID = `<svg viewBox="0 0 30 30" aria-hidden="true"><defs>
  <radialGradient id="lidM" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#d9d6d0"/><stop offset=".7" stop-color="#8d8a85"/><stop offset="1" stop-color="#5b5855"/></radialGradient>
  <radialGradient id="lidC" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#f4f1ec"/><stop offset=".6" stop-color="#b9b5ae"/><stop offset="1" stop-color="#8c8882"/></radialGradient>
  <radialGradient id="lidOn" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#ffe3a6"/><stop offset=".55" stop-color="#f08a1c"/><stop offset="1" stop-color="#a3460c"/></radialGradient></defs>
  <circle cx="15" cy="15" r="14" fill="url(#lidM)"/>
  <circle cx="15" cy="15" r="11.6" fill="none" stroke="rgba(0,0,0,.28)" stroke-width=".8"/>
  <circle class="lid-c" cx="15" cy="15" r="10.8" fill="url(#lidC)"/>
  <circle cx="15" cy="15" r="7.5" fill="none" stroke="rgba(255,255,255,.55)" stroke-width=".6"/>
  <g class="lid-tab"><path d="M11.2 8.2 h7.6 a2.2 2.2 0 0 1 2.2 2.2 v2.2 a4 4 0 0 1 -4 4 h-4 a4 4 0 0 1 -4 -4 v-2.2 a2.2 2.2 0 0 1 2.2 -2.2z" fill="#e9e6e0" stroke="rgba(0,0,0,.35)" stroke-width=".6"/>
  <ellipse cx="15" cy="12.3" rx="2.4" ry="1.6" fill="rgba(0,0,0,.45)"/></g>
  <circle cx="15" cy="17.6" r="1" fill="rgba(0,0,0,.4)"/>
</svg>`;
hots.forEach((h, i) => { h.style.setProperty("--i", i); h.innerHTML = LID; });
let step = -2;
function setStep(s) {
  if (s === step) return; step = s;
  items.forEach((li, i) => li.classList.toggle("is-on", i === s));
  hots.forEach((h) => h.classList.toggle("is-on", +h.dataset.step === s));
  photo.classList.toggle("is-spot", s >= 0 && s < 4);
  if (s >= 0) { const [x, y, r] = SPOTS[s]; gsap.to(spot, { "--sx": x + "%", "--sy": y + "%", "--sr": r + "%", duration: .7, ease: "power2.inOut" }); }
}
const ANA_TILES = frameTiles(document.querySelector(".ana__steps"), 0);
const t3 = tl("#anatomie", { onUpdate(self) {
  const p = self.progress; let s = -1; STEPS.forEach((v, i) => { if (p >= v) s = i; });
  setStep(s); photo.classList.toggle("is-open", p > .3);
} });
show(t3, ".ana__head", .12);
t3.fromTo(".ana__photo", { opacity: 0, clipPath: "inset(0% 0% 100% 0%)", scale: 1.06 }, { opacity: 1, clipPath: "inset(0% 0% 0% 0%)", scale: 1, duration: .1, ease: "power2.out" }, .2)
  .fromTo(".ana__steps", { opacity: 0, y: 40, rotationX: 25, transformPerspective: 1000, transformOrigin: "50% 100%" },
    { opacity: 1, y: 0, rotationX: 0, duration: .06, ease: "power3.out" }, .28)
  .fromTo(ANA_TILES, { scale: 0, rotation: 90, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: .012, stagger: .0012, ease: "back.out(2)" }, .29)
  .fromTo(".ana__steps li", { opacity: 0, x: 30 }, { opacity: 1, x: 0, duration: .03, stagger: .008, ease: "power2.out" }, .31)
  .fromTo(".ana__hint", { opacity: 0 }, { opacity: .8, duration: .04 }, .28)
  .to(".ana__photo, .ana__steps, .ana__head, .ana__hint", { opacity: 0, y: -40, duration: .05 }, .95);
gsap.set(spot, { "--sx": "50%", "--sy": "50%", "--sr": "30%" });
document.querySelectorAll("[data-step]").forEach((b) => b.addEventListener("click", () => {
  const st = t3.scrollTrigger, s = +b.dataset.step;
  goto(st.start + (st.end - st.start) * (STEPS[s] + .04), 1.6);
}));

/* ---------- Le cadre à la Hajjaj : carreaux colorés autour des cartes ---------- */
function frameTiles(card, seed = 0) {
  const TILE_COLS = ["#f08a1c", "#1b3fc4", "#e8467c", "#14915a", "#ffd23a", "#d8262c", "#1aa6b7"];
  const t = document.createElement("div"); t.className = "tiles"; t.setAttribute("aria-hidden", "true");
  const nx = 16, ny = 9, pos = [];
  for (let i = 0; i < nx; i++) pos.push([i / (nx - 1), 0]);
  for (let j = 1; j < ny; j++) pos.push([1, j / (ny - 1)]);
  for (let i = nx - 2; i >= 0; i--) pos.push([i / (nx - 1), 1]);
  for (let j = ny - 2; j > 0; j--) pos.push([0, j / (ny - 1)]);
  pos.forEach(([x, y], i) => {
    const e = document.createElement("i");
    e.style.left = `calc(${x * 100}% - ${x * 10}px)`; e.style.top = `calc(${y * 100}% - ${y * 10}px)`;
    e.style.background = TILE_COLS[(i + seed) % TILE_COLS.length];
    t.appendChild(e);
  });
  card.prepend(t);
  return t.children;
}

/* ---------- 03 · Les rock stars, devant trois bandes de tissu déchirées ---------- */
const t3b = tl("#galerie");
show(t3b, ".gal__label", .02, .03, 10);
gsap.utils.toArray(".work").forEach((w, i) => {
  const c = W[i], img = w.querySelector("img"), cap = w.querySelector("figcaption");
  const tiles = frameTiles(cap, i * 2), bits = [...cap.children].filter((e) => !e.classList.contains("tiles"));
  // l'œuvre est posée comme un tirage qu'on dépose, la carte arrive comme une carte qu'on distribue
  t3b.fromTo(w, { opacity: 0 }, { opacity: 1, duration: .02 }, c - .085)
    .fromTo(img, { y: 140, x: -40, rotation: -7, scale: 1.06, clipPath: "inset(100% 0% 0% 0%)" },
      { y: 0, x: 0, rotation: 0, scale: 1, clipPath: "inset(0% 0% 0% 0%)", duration: .05, ease: "power3.out" }, c - .085)
    .fromTo(cap, { y: 30, opacity: 0, scale: .96 }, { y: 0, opacity: 1, scale: 1, duration: .025, ease: "power3.out" }, c - .07)
    .fromTo(tiles, { scale: 0, rotation: 90, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: .008, stagger: .0007, ease: "back.out(2)" }, c - .068)
    .fromTo(bits, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: .02, stagger: .006, ease: "power2.out" }, c - .055)
    .to(img, { y: -90, x: -30, rotation: -3, duration: .035, ease: "power2.in" }, c + .045)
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
