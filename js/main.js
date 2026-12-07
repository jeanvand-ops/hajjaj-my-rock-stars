/* Hassan Hajjaj · My Rock Stars : « La chambre noire »
   Le site est un bain de révélateur. Le scroll fait monter l'image : d'abord rien,
   puis l'enfance en gris, puis Londres qui voile le tirage. On reprend la planche contact,
   on passe le portrait dans les bains… et on rallume : la couleur arrive. */

gsap.registerPlugin(ScrollTrigger);
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const mobile = window.matchMedia("(max-width: 860px), (max-aspect-ratio: 4/5)").matches;
document.body.classList.add("is-booting");
if (!mobile && !reduce) document.body.classList.add("has-ripple");

/* ---------- Défilement fluide (Lenis), synchronisé avec GSAP ---------- */
const lenis = reduce || !window.Lenis ? null : new Lenis({ lerp: 0.08, wheelMultiplier: 0.85, anchors: true });
if (lenis) {
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

/* ---------- Minuterie : le temps de développement suit le scroll ---------- */
const BASE_BPM = 96, MAX_BPM = 140;
let bpm = BASE_BPM, targetBpm = BASE_BPM;
const timerEl = document.getElementById("timer");
const root = document.documentElement;
ScrollTrigger.create({
  start: 0, end: "max",
  onUpdate(self) {
    const v = Math.min(Math.abs(self.getVelocity()) / 3000, 1);
    targetBpm = BASE_BPM + v * (MAX_BPM - BASE_BPM);
    gsap.set("#tape", { scaleX: self.progress });
    const s = Math.round(self.progress * 12 * 60);                 // 12 minutes de labo pour toute une vie
    timerEl.textContent = String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
  }
});
gsap.ticker.add(() => {
  bpm += (targetBpm - bpm) * 0.08;
  targetBpm += (BASE_BPM - targetBpm) * 0.03;
  root.style.setProperty("--bpm-ms", Math.round(60000 / bpm) + "ms");
});

/* ---------- Le reflet de l'eau sur le tirage ---------- */
const turb = document.getElementById("turb");
if (document.body.classList.contains("has-ripple")) {
  const w = { a: 0.006, b: 0.018 };
  gsap.to(w, { a: 0.009, b: 0.024, duration: 4, ease: "sine.inOut", yoyo: true, repeat: -1,
    onUpdate() { turb.setAttribute("baseFrequency", w.a.toFixed(4) + " " + w.b.toFixed(4)); } });
}

/* ---------- Navigation : chapitre actif, et fond papier une fois la lumière rallumée ---------- */
const links = document.querySelectorAll(".deck__tracks a");
document.querySelectorAll("[data-scene]").forEach((scene) => {
  ScrollTrigger.create({
    trigger: scene, start: "top 50%", end: "bottom 50%",
    onToggle(self) {
      if (!self.isActive) return;
      links.forEach((l) => l.classList.toggle("is-active", l.dataset.track === scene.dataset.scene));
    }
  });
});
document.querySelectorAll(".line, .s5").forEach((el) => ScrollTrigger.create({
  trigger: el, start: "top " + 60 + "px", end: "bottom " + 60 + "px",
  onToggle(self) { document.body.classList.toggle("on-paper", self.isActive); }
}));

/* ---------- Mode sonore : le son suit le récit ----------
   drip = la chambre noire (gouttes), none = silence (le voile), full = la fête */
let mode = "drip";
const setMode = (m) => { mode = m; };

function beat(tl, sel, at, hold = 1, fade = .3) {
  tl.fromTo(sel, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: fade }, at)
    .to(sel, { opacity: 0, y: -30, duration: fade }, at + fade + hold);
}
function strike(tl, sel, at, dur = .4) {
  tl.fromTo(sel + " .scribble path", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: dur, ease: "power1.inOut" }, at);
  if (document.querySelector(sel + " .over"))
    tl.fromTo(sel + " .over", { opacity: 0, y: 10, rotation: -8 }, { opacity: 1, y: 0, rotation: -6, duration: dur * .6 }, at + dur * .7);
}
const scrub = reduce ? true : 1;

/* ---------- Ouverture : la lampe rouge s'allume ---------- */
gsap.timeline({ delay: .2, onComplete: () => document.body.classList.remove("is-booting") })
  .from(".dev__title > *", { opacity: 0, y: 30, duration: 1.1, stagger: .15, ease: "power3.out" }, .9)
  .from(".tray", { opacity: 0, y: 60, duration: 1.4, ease: "power3.out" }, 1)
  .from(".paper--1", { y: "-38vh", rotation: -7, duration: 1.6, ease: "power3.out" }, 1.2)
  .from(".dev__foot > *", { opacity: 0, y: 20, duration: .8, stagger: .12 }, 1.8);

/* ---------- 01 · Révélation ----------
   0 → 1.5 : le papier blanc est dans le bac · 1.5 → 4 : Larache apparaît en gris
   4 → 5 : on sort le tirage · 5 → 8 : Londres, les mots montent · 8 → 10 : le voile */
const dev = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: {
  trigger: ".dev", start: "top top", end: "bottom bottom", scrub,
  onUpdate(self) { const t = self.progress * dev.duration(); setMode(t > 7.4 ? "none" : "drip"); } } });
dev.to(".dev__title", { opacity: 0, y: -60, duration: .6 }, .5)
  .to(".dev__foot", { opacity: 0, duration: .4 }, .4)
  .fromTo(".gp--a", { opacity: 0 }, { opacity: 1, duration: .3 }, .9)
  .to(".tray", { top: "54%", duration: .8, ease: "power2.inOut" }, .6)
  .to(".paper--1 img", { opacity: 1, filter: "grayscale(1) contrast(1.12) blur(0px)", duration: 2.4, ease: "power1.in" }, 1.4)
  .to(".gp--a", { opacity: 0, duration: .3 }, 2.2)
  .fromTo(".gp--b", { opacity: 0 }, { opacity: 1, duration: .3 }, 3.1);
beat(dev, ".b1", 1.6, 1.9);
dev.to(".gp--b", { opacity: 0, duration: .3 }, 4.1)
  .to(".paper--1", { y: "-75vh", rotation: 9, opacity: 0, duration: .9, ease: "power2.in" }, 4.2)
  .fromTo(".paper--2", { opacity: 0, y: "60vh", rotation: -6 }, { opacity: 1, y: 0, rotation: 0, duration: .9, ease: "power2.out" }, 4.6);
beat(dev, ".b2", 5.3, 1.4);
gsap.utils.toArray(".latent span").forEach((w, i) => dev.to(w, { opacity: 1, filter: "blur(0px)", duration: .7 }, 5.6 + i * .45));
beat(dev, ".b3", 7.3, .9);
gsap.utils.toArray(".b3 .hard span").forEach((w, i) => dev.fromTo(w, { opacity: 0, y: -60 }, { opacity: 1, y: 0, duration: .25, ease: "power4.in" }, 7.35 + i * .3));
dev.to(".paper--2 .fog", { opacity: .55, duration: 1.4 }, 7.6);
beat(dev, ".b4", 8.7, 1);
dev.to(".paper--2 .fog", { opacity: .94, duration: 1.2 }, 9)
  .fromTo(".gp--c", { opacity: 0, scale: .8 }, { opacity: 1, scale: 1, duration: .3, ease: "back.out(3)" }, 9.6)
  .to(".tray", { filter: "brightness(.45)", duration: .8 }, 10);
beat(dev, ".b5", 10.3, 1.1);
dev.to(".tray", { opacity: 0, y: 80, duration: .6 }, 11.4).to({}, { duration: .3 }, 12);

/* ---------- 02 · Planche contact : on reprend tout, image par image ---------- */
const frames = gsap.utils.toArray(".fr");
const ring = (tl, i, at) => tl.to(frames[i].querySelector(".ring path"), { strokeDashoffset: 0, duration: .45, ease: "power1.inOut" }, at);
const sheet = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: {
  trigger: ".sheet", start: "top top", end: "bottom bottom", scrub,
  onUpdate(self) { setMode(self.progress * sheet.duration() < .4 ? "none" : "drip"); } } });
sheet.fromTo(".sheet__paper", { opacity: 0, y: 120, rotation: 4 }, { opacity: 1, y: 0, rotation: -1.4, duration: .6, ease: "power3.out" }, 0)
  .fromTo(".fr img", { opacity: 0 }, { opacity: 1, duration: .5, stagger: { each: .04, from: "random" } }, .2);
beat(sheet, ".c1", .3, 1);
beat(sheet, ".c2", 1.8, 1); ring(sheet, 3, 1.9);
beat(sheet, ".c3", 3.3, 1); ring(sheet, 6, 3.4);
beat(sheet, ".c4", 4.8, 1); ring(sheet, 2, 4.9);
sheet.fromTo(".c5", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .3 }, 6.3);
strike(sheet, ".c5", 6.6, .5); ring(sheet, 7, 6.5);
sheet.to(".c5", { opacity: 0, y: -30, duration: .3 }, 7.8);
beat(sheet, ".c6", 8.1, 1); ring(sheet, 1, 8.2);
// « celle-là » : Keziah Jones, on l'agrandit pour la passer dans les bains
ring(sheet, 10, 9.6);
sheet.fromTo(".sheet__note", { opacity: 0 }, { opacity: 1, duration: .25 }, 9.9)
  .to(frames.filter((f, i) => i !== 10), { opacity: .25, duration: .5 }, 10.2)
  .to(".sheet__paper", { scale: 4.2, rotation: 0, duration: 1.2, ease: "power2.in" }, 10.6)
  .to(".sheet__paper", { opacity: 0, duration: .35 }, 11.45)
  .to({}, { duration: .2 }, 11.8);

/* ---------- 03 · Les bains : le portrait apparaît couche par couche, puis on rallume ---------- */
const flash = document.createElement("div"); flash.className = "flash"; document.body.appendChild(flash);
const faders = document.querySelectorAll(".s3__faders li");
const s3 = gsap.timeline({ scrollTrigger: {
  trigger: ".s3", start: "top top", end: "bottom bottom", scrub: 1,
  onUpdate(self) {
    const step = Math.min(3, Math.floor(self.progress * 5.5));
    faders.forEach((li, i) => li.classList.toggle("is-on", i <= step));
    const lit = self.progress > .665;
    document.body.classList.toggle("lights-on", lit);
    if (lit) setMode("full"); else setMode("drip");
  },
  onLeave() { document.body.classList.add("lights-on"); setMode("full"); },
  onLeaveBack() { document.body.classList.remove("lights-on"); }
} });
s3.to(".s3__base", { filter: "grayscale(1) brightness(.75) contrast(1.1)", duration: 1 })          // 1. révélateur : le fond
  .to(".s3__color", { clipPath: "inset(9% 13% 9% 13%)", duration: 1 })                            // 2. arrêt : le modèle
  .to(".s3__color", { filter: "grayscale(1) contrast(1.3)", duration: 1 })                         // 3. fixateur : le stylisme
  .to(".s3__frame", { opacity: 1, duration: 1 })                                                  // 4. rinçage : le cadre
  .to(".s3__base, .s3__color, .s3__frame", { filter: "grayscale(0) contrast(1) brightness(1)", duration: .01 }, 4.05) // la vraie couleur, cachée par la lampe rouge
  .to(flash, { opacity: 1, duration: .1 }, 4.05)
  .fromTo(".s3__light", { opacity: 0, scale: .9 }, { opacity: 1, scale: 1, duration: .15 }, 4.1)
  .to(flash, { opacity: 0, duration: .8 }, 4.35)
  .to(".s3__light", { opacity: 0, duration: .3 }, 4.45)
  .to(".s3__quote", { opacity: 1, duration: .5 }, 4.6)
  .to({}, { duration: 1 });

document.querySelectorAll(".s3__btn").forEach((b, i) => b.addEventListener("click", () => {
  const st = s3.scrollTrigger, y = st.start + (st.end - st.start) * ((i + .6) / 5.5);
  if (lenis) lenis.scrollTo(y, { duration: 1.4 }); else window.scrollTo({ top: y, behavior: "smooth" });
}));

/* ---------- 04 · Lumière : les tirages sèchent sur le fil ---------- */
const track = document.querySelector(".line__track");
const hangs = gsap.utils.toArray(".hang");
const travel = () => Math.max(0, track.scrollWidth - innerWidth);
const line = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: {
  trigger: ".line", start: "top top", end: "bottom bottom", scrub, invalidateOnRefresh: true } });
line.fromTo(".line__intro > *", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .08, stagger: .03 }, 0);
strike(line, ".line__intro", .12, .08);
line.to(track, { x: () => -travel(), duration: 1 }, .15);
// le fil oscille avec la vitesse du scroll, chaque tirage avec son propre retard
let swing = 0;
ScrollTrigger.create({ trigger: ".line", start: "top bottom", end: "bottom top",
  onUpdate(self) { swing = gsap.utils.clamp(-14, 14, self.getVelocity() / -260); } });
const rot = hangs.map((h) => gsap.quickTo(h, "rotation", { duration: 1.4, ease: "elastic.out(1, .35)" }));
gsap.ticker.add(() => { if (!reduce) { rot.forEach((q, i) => q(swing * (1 + (i % 3) * .25))); swing *= .9; } });

/* ---------- Scène 4 : la nuit gnawa, puis Acid Arab ---------- */
const s4el = document.querySelector(".s4");
const wave = document.getElementById("wave");
const BARS = 64;
for (let i = 0; i < BARS; i++) wave.appendChild(document.createElement("span"));
const bars = wave.children;
const instruments = document.querySelectorAll(".s4__instruments li");
const crate = gsap.utils.toArray(".s4__crate figure");
const halos = gsap.utils.toArray(".s4__halos span");
let layers = 0; // nombre d'instruments entrés

ScrollTrigger.create({
  trigger: ".s4", start: "top top", end: "bottom bottom",
  onUpdate(self) {
    const p = self.progress;
    layers = Math.min(4, Math.floor(p * 6));
    instruments.forEach((li, i) => li.classList.toggle("is-on", i < layers));
    halos.forEach((h, i) => gsap.to(h, { opacity: Math.min(.55, Math.max(0, p * 2.2 - i * .12)), duration: .4, overwrite: true }));
    s4el.classList.toggle("is-acid", layers >= 4);
    gsap.to(".s4__band", { opacity: layers >= 4 ? .45 : 0, duration: .6, overwrite: true });
    const pic = layers >= 4 ? Math.min(crate.length - 1, Math.floor((p - 4 / 6) * 3 * crate.length)) : -1;
    crate.forEach((f, i) => gsap.to(f, { opacity: i === pic ? 1 : 0, rotation: i === pic ? (i % 2 ? 3 : -3) : 0, duration: .4, overwrite: true }));
  }
});
gsap.ticker.add((t) => {
  if (reduce) return;
  const beat = (t * bpm) / 60; // temps en battements
  const kick = Math.pow(1 - (beat % 1), 4);
  for (let i = 0; i < BARS; i++) {
    const x = i / BARS;
    let h = 0.04;
    if (layers >= 1) h += 0.25 * Math.abs(Math.sin(beat * Math.PI * 4 + i)) * ((i % 3) === 0);  // qraqeb
    if (layers >= 2) h += 0.35 * kick * Math.exp(-Math.pow((x - .5) * 3, 2));                  // tbel
    if (layers >= 3) h += 0.2 * (0.5 + 0.5 * Math.sin(beat * 1.5 + x * 12));                   // guembri
    if (layers >= 4) h += 0.35 * kick * (0.6 + 0.4 * Math.sin(x * 30));                         // Acid Arab
    bars[i].style.height = Math.min(100, h * 100) + "%";
  }
});


/* ---------- 05 · Le dernier tirage ---------- */
gsap.from(".s5__frame", { scrollTrigger: { trigger: ".s5", start: "top 85%", end: "top 30%", scrub: 1 }, y: -120, rotation: -14, opacity: 0, transformOrigin: "50% 0%" });
gsap.from(".s5__info > *", { scrollTrigger: { trigger: ".s5", start: "top 70%", end: "top 20%", scrub: 1 }, y: 40, opacity: 0, stagger: .1 });

/* Bouton d'entrée : lance le son et commence la révélation */
document.getElementById("enter").addEventListener("click", () => {
  if (btn.getAttribute("aria-pressed") !== "true") btn.click();
  const st = dev.scrollTrigger, y = st.start + (st.end - st.start) * .22;
  if (lenis) lenis.scrollTo(y, { duration: 4 }); else window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
});

/* ---------- Son : boucle de substitution générée en Web Audio ----------
   À remplacer par un extrait d'Acid Arab (assets/audio/) si vous en avez un.
   Le son ne démarre qu'au clic : les navigateurs bloquent l'autoplay. */
const btn = document.getElementById("sound");
let ctx = null, nextBeat = 0, beatCount = 0, timer = null;

function hit(time, freq, decay, type = "sine", gain = 0.5) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, time);
  if (type === "sine") o.frequency.exponentialRampToValueAtTime(40, time + decay);
  g.gain.setValueAtTime(gain, time); g.gain.exponentialRampToValueAtTime(0.001, time + decay);
  o.connect(g).connect(ctx.destination); o.start(time); o.stop(time + decay);
}
function noise(time, decay, gain = 0.15) {
  const len = ctx.sampleRate * decay, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  f.type = "highpass"; f.frequency.value = 6000; g.gain.value = gain;
  s.buffer = buf; s.connect(f).connect(g).connect(ctx.destination); s.start(time);
}
function drip(time) {                                // une goutte tombe dans le bac
  const o = ctx.createOscillator(), g = ctx.createGain(), f0 = 900 + Math.random() * 700;
  o.type = "sine"; o.frequency.setValueAtTime(f0, time); o.frequency.exponentialRampToValueAtTime(f0 * 2.2, time + 0.06);
  g.gain.setValueAtTime(0.0001, time); g.gain.exponentialRampToValueAtTime(0.16, time + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);
  o.connect(g).connect(ctx.destination); o.start(time); o.stop(time + 0.13);
}
function schedule() {
  const sixteenth = 60 / bpm / 4;
  const m = musicOn ? "none" : mode;              // le vrai morceau prend le relais : la boucle se tait
  while (nextBeat < ctx.currentTime + 0.1) {
    const step = beatCount % 16;
    if (m === "drip") {                                                            // la chambre noire : gouttes, ronronnement
      if (step === 0) hit(nextBeat, 55, 1.2, "sine", 0.12);
      if (Math.random() < 0.07) drip(nextBeat + Math.random() * sixteenth);
    } else if (m === "larache") {                                                  // guembri lointain
      if (step === 0 || step === 6) hit(nextBeat, [98, 110, 131, 87][(beatCount >> 4) % 4], 0.9, "triangle", 0.18);
    } else if (m === "pulse") {                                                    // battement sourd
      if (step === 0) hit(nextBeat, 70, 0.6, "sine", 0.45);
    } else if (m === "full") {
      if (step % 4 === 0) hit(nextBeat, 120, 0.35, "sine", 0.7);                      // tbel / kick
      if ([0, 3, 4, 7, 8, 11, 12, 15].includes(step)) noise(nextBeat, 0.05, step % 4 === 3 ? 0.2 : 0.1); // qraqeb
      if (layers >= 3 && step % 8 === 6) hit(nextBeat, 98, 0.4, "triangle", 0.25);   // guembri
    }                                                                                 // none : silence
    nextBeat += sixteenth; beatCount++;
  }
}
btn.addEventListener("click", () => {
  const on = btn.getAttribute("aria-pressed") !== "true";
  btn.setAttribute("aria-pressed", on); btn.textContent = on ? "Son on" : "Son off";
  if (on) {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    ctx.resume(); nextBeat = ctx.currentTime + 0.05; timer = setInterval(schedule, 25);
  } else { clearInterval(timer); ctx && ctx.suspend(); }
  if (on) loadYT();
  syncMusic();
});

/* ---------- La musique d'Acid Arab : quand ça va mieux ----------
   Le morceau est lu par le lecteur YouTube officiel (clip publié par le groupe),
   visible dans un petit encart « En écoute » : pas de fichier audio copié sur le site.
   Il entre quand on rallume la lumière et que les tirages sèchent en couleur,
   et revient pour la rencontre sonore (scène 4). */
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
  const want = btn.getAttribute("aria-pressed") === "true" && (zoneFrame || zoneS4) && !ytFailed;
  np.classList.toggle("is-on", want && ytReady);
  if (!ytReady || want === musicOn) return;
  musicOn = want;
  if (want) { yt.setVolume(0); yt.playVideo(); fadeTo(85); }
  else fadeTo(0, () => yt.pauseVideo());
}
ScrollTrigger.create({ trigger: ".line", start: "top 60%", end: "bottom 40%",
  onToggle(self) { zoneFrame = self.isActive; syncMusic(); } });
ScrollTrigger.create({ trigger: ".s4", start: "top 60%", end: "bottom 40%",
  onToggle(self) { zoneS4 = self.isActive; syncMusic(); } });
