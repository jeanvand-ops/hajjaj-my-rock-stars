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
// cinq affiches en tissu (js/carousel.js) : le scroll les fait défiler, un clic ouvre leur chapitre
const t3 = tl("#anatomie", { onUpdate(self) { if (window.__kc) window.__kc.progress(self.progress); } });
show(t3, ".ana__head", .06);
t3.fromTo(".kc__gl", { opacity: 0 }, { opacity: 1, duration: .08 }, .06)
  .fromTo(".kc__hint", { opacity: 0 }, { opacity: 1, duration: .04 }, .12)
  .to(".kc__gl, .ana__head, .kc__hint", { opacity: 0, y: -30, duration: .04 }, .95);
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
