/* Hassan Hajjaj · My Rock Stars : piste B « Le sound system »
   Le scroll est la tête de lecture : il fait tourner le disque, fait avancer la tracklist
   et sa vitesse pilote le tempo (BPM) des animations et du son. */

gsap.registerPlugin(ScrollTrigger);
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Défilement fluide (Lenis), synchronisé avec GSAP ---------- */
const lenis = reduce || !window.Lenis ? null : new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, anchors: true });
if (lenis) {
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

/* ---------- Tempo : la vitesse de scroll fait monter le BPM ---------- */
const BASE_BPM = 96, MAX_BPM = 140;
let bpm = BASE_BPM, targetBpm = BASE_BPM;
const bpmEl = document.getElementById("bpm");
const root = document.documentElement;

ScrollTrigger.create({
  start: 0, end: "max",
  onUpdate(self) {
    const v = Math.min(Math.abs(self.getVelocity()) / 3000, 1); // 0 → 1
    targetBpm = BASE_BPM + v * (MAX_BPM - BASE_BPM);
    gsap.set("#tape", { scaleX: self.progress });
  }
});
gsap.ticker.add(() => {
  bpm += (targetBpm - bpm) * 0.08;      // lissage
  targetBpm += (BASE_BPM - targetBpm) * 0.03; // retour au tempo de base
  bpmEl.textContent = Math.round(bpm);
  root.style.setProperty("--bpm-ms", Math.round(60000 / bpm) + "ms");
});

/* ---------- Tracklist : piste active ---------- */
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

/* ---------- Mode sonore : le son suit le récit ----------
   larache = guembri lointain, pulse = battement sourd, none = silence, full = sound system */
let mode = "larache";
const setMode = (m) => { mode = m; };

/* Petit utilitaire : un « beat » de texte apparaît puis disparaît dans une timeline */
function beat(tl, sel, at, hold = 1, fade = .3) {
  tl.fromTo(sel, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: fade }, at)
    .to(sel, { opacity: 0, y: -30, duration: fade }, at + fade + hold);
}

/* Trait de feutre vert : il barre un mot au scroll (ou au chargement) */
function strike(tl, sel, at, dur = .4) {
  tl.fromTo(sel + " .scribble path", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: dur, ease: "power1.inOut" }, at)
    .fromTo(sel + " .over", { opacity: 0, y: 10, rotation: -8 }, { opacity: 1, y: 0, rotation: -6, duration: dur * .6 }, at + dur * .7);
}

/* ---------- Prologue : l'affiche ---------- */
const intro = gsap.timeline({ delay: .6 });
strike(intro, ".s0 .poster__title", 0, .7);
intro.from(".notes--intro .note", { opacity: 0, x: (i) => (i ? 40 : -40), stagger: .25, duration: .6 }, .9);
const s0 = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: ".s0", start: "top top", end: "bottom bottom", scrub: reduce ? true : 1,
  onUpdate() { setMode("pulse"); } } });
s0.to(".s0 .poster", { opacity: 0, y: -60, duration: .3 }, .45)
  .to(".notes--intro", { opacity: 0, duration: .25 }, .4)
  .to(".poster__foot", { opacity: 0, y: 30, duration: .2 }, .3)
  .to({}, { duration: .2 }, .8);

/* ---------- Scène 1 : Andi walou, l'exil ---------- */
const s1 = gsap.timeline({
  defaults: { ease: "none" },
  scrollTrigger: {
    trigger: ".s1", start: "top top", end: "bottom bottom", scrub: reduce ? true : 1,
    onUpdate(self) {
      const t = self.progress * s1.duration();
      setMode(t < 2.5 ? "larache" : t < 4.3 ? "pulse" : t < 8 ? "none" : "pulse");
      document.body.classList.toggle("is-dark", t > 4.3 && t < 8.4);
    }
  }
});
s1.fromTo(".postcard", { opacity: 0, rotation: 6, y: 60 }, { opacity: 1, rotation: -4, y: 0, duration: .5 }, .6);
beat(s1, ".b2", 1, 1);
s1.fromTo(".postcard img", { filter: "grayscale(0) contrast(1) brightness(1)" }, { filter: "grayscale(1) contrast(1.1) brightness(.7)", duration: 1 }, 1.6)
  .to(".postcard", { opacity: 0, y: 40, duration: .3 }, 2.6);
beat(s1, ".b3", 2.8, 1);
s1.set(".b4", { opacity: 1 }, 4.4);
gsap.utils.toArray(".b4 .hard span").forEach((w, i) => {
  s1.fromTo(w, { opacity: 0, y: -80 }, { opacity: 1, y: 0, duration: .25, ease: "power4.in" }, 4.5 + i * .7);
});
s1.to(".b4", { opacity: 0, duration: .3 }, 7.4);
beat(s1, ".b5", 7.8, .8);
beat(s1, ".b6", 9, .9);
s1.to({}, { duration: .4 });

/* ---------- Scène 2 : la tribu, puis Andy Wahloo ----------
   Chaque étape colle un sticker sur le bidon (seuils dans js/glass3d.js) */
const s2tl = gsap.timeline({
  defaults: { ease: "none" },
  scrollTrigger: {
    trigger: ".s2", start: "top top", end: "bottom bottom", scrub: reduce ? true : 1,
    onUpdate(self) { const t = self.progress * s2tl.duration(); setMode(t < 1.4 ? "pulse" : "full"); }
  }
});
beat(s2tl, ".c1", .2, .9);
beat(s2tl, ".c2", 1.6, 1);
beat(s2tl, ".c3", 3.1, 1);
beat(s2tl, ".c4", 4.6, 1);
s2tl.fromTo(".c5", { opacity: 0 }, { opacity: 1, duration: .3 }, 6.1);
strike(s2tl, ".c5", 6.4, .5);
s2tl.to(".c5", { opacity: 0, duration: .3 }, 7.6);
beat(s2tl, ".c6", 7.9, 1);
s2tl.to({}, { duration: .3 }, 9.7);

/* ---------- La recette : le thé est versé, la vie déborde ---------- */
const s2b = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: ".s2b", start: "top top", end: "bottom bottom", scrub: reduce ? true : 1,
  onUpdate() { setMode("full"); } } });
s2b.fromTo(".s2b .poster", { opacity: 0, y: -40 }, { opacity: 1, y: 0, duration: .06 }, .02);
gsap.utils.toArray(".notes--recipe .note").forEach((n, i) => {
  s2b.fromTo(n, { opacity: 0, x: n.classList.contains("note--r") ? 50 : -50 }, { opacity: 1, x: 0, duration: .05, ease: "back.out(2)" }, .46 + i * .065);
});
s2b.fromTo(".footnote", { opacity: 0, rotation: 0 }, { opacity: 1, rotation: -4, duration: .05 }, .8)
  .fromTo(".poster__end", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .06 }, .84)
  .to({}, { duration: .06 }, .94);


/* ---------- Scène 3a : la galerie, ses rock stars ----------
   Une carte monte, la pile s'ouvre en éventail, passe en cascade (on feuillette
   les portraits un par un), puis Keziah Jones remplit l'écran : on entre dans le cadre. */
const gcards = gsap.utils.toArray(".gal__card");
const GN = gcards.length, KEY = GN - 1;
const gal = { vw: innerWidth, vh: innerHeight, cw: 220, mob: false };
function galMeasure() {
  gal.vw = innerWidth; gal.vh = innerHeight;
  gal.mob = gal.vw < 860 || gal.vw / gal.vh < .8;
  gal.cw = gal.mob ? gal.vw * .36 : Math.min(gal.vw * .17, gal.vh * .3);
  document.querySelector(".s2c").style.setProperty("--cw", gal.cw + "px");
}
galMeasure();
const tilt = [-4, 3, -2, 5, -6, 2];
const pose = {
  stack: (i) => ({ x: 0, y: gal.vh * .1, rotation: tilt[i % 6], rotationY: 0, scale: .95 }),
  arc: (i) => { const t = (i - (GN - 1) / 2) / ((GN - 1) / 2), sp = gal.mob ? gal.vw * .3 : Math.min(gal.vw * .36, gal.cw * 2.6);
    return { x: t * sp, y: gal.vh * (gal.mob ? .12 : .16) + t * t * gal.vh * .05, rotation: t * 10, rotationY: -t * 18, scale: 1 }; },
  cascade: (i) => gal.mob
    ? { x: -gal.vw * .2 + i * gal.vw * .08, y: -gal.vh * .14 + i * gal.vh * .035, rotation: -5 + i * 1.5, rotationY: -10, scale: .9 }
    : { x: gal.vw * .1 + i * gal.vw * .052, y: -gal.vh * .17 + i * gal.vh * .062, rotation: -6 + i * 1.6, rotationY: -14, scale: .92 },
  lift: (i) => { const c = pose.cascade(i); return { ...c, x: c.x - gal.vw * .035, y: c.y - gal.vh * .07, rotation: 0, rotationY: 0, scale: c.scale * 1.12 }; },
  // plein cadre sans recadrer l'œuvre : on la montre entière, légèrement inclinée comme à la scène suivante
  full: () => ({ x: 0, y: gal.vh * .03, rotation: -2, rotationY: 0, scale: Math.min(gal.vh * .82 / (gal.cw * 1.3766), gal.vw * .8 / gal.cw) })
};
const P = (name, i, key) => () => pose[name](i)[key];
const to = (tl, el, i, name, at, dur, ease = "power2.inOut", extra = {}) => tl.to(el, {
  x: P(name, i, "x"), y: P(name, i, "y"), rotation: P(name, i, "rotation"), rotationY: P(name, i, "rotationY"), scale: P(name, i, "scale"),
  duration: dur, ease, ...extra }, at);

const capN = document.querySelector(".gal__n"), capName = document.querySelector(".gal__name"), capYear = document.querySelector(".gal__year");
let capK = -1;
const s2c = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: {
  trigger: ".s2c", start: "top top", end: "bottom bottom", scrub: reduce ? true : 1, invalidateOnRefresh: true,
  onRefreshInit: galMeasure,
  onUpdate(self) {
    const t = self.progress * s2c.duration(), k = Math.max(0, Math.min(GN - 1, Math.floor((t - 4.7) / .62)));
    if (k !== capK) { capK = k; const c = gcards[k]; capN.textContent = String(k + 1).padStart(2, "0"); capName.innerHTML = c.dataset.name; capYear.textContent = c.dataset.year; }
    gcards.forEach((c, i) => c.classList.toggle("is-lift", t > 4.7 && t < 8.5 && i === k));
  } } });

gcards.forEach((c, i) => gsap.set(c, { ...pose.stack(i), zIndex: i }));
// 1. une carte monte (Keziah, posée sur la pile), les autres apparaissent dessous
s2c.fromTo(gcards[KEY], { opacity: 0, y: () => gal.vh * .75, rotation: -22, scale: .7 },
  { opacity: 1, y: () => pose.stack(KEY).y, rotation: tilt[KEY], scale: .95, duration: 1, ease: "power3.out" }, 0)
  .fromTo(".gal__head", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .6 }, .1)
  .fromTo(".gal__title .scribble path", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .5, ease: "power1.inOut" }, 1);
gcards.slice(0, KEY).forEach((c) => s2c.fromTo(c, { opacity: 0 }, { opacity: 1, duration: .2 }, 1.1));
// 2. éventail
gcards.forEach((c, i) => to(s2c, c, i, "arc", 1.5 + Math.abs(i - KEY / 2) * .08, 1.3, "power3.inOut"));
s2c.to(".gal__tag", { scale: 1, duration: .35, ease: "back.out(3)", stagger: .08 }, 2.7);
// 3. cascade, le titre s'efface, la légende arrive
s2c.to(".gal__tag", { scale: 0, duration: .25, stagger: .03 }, 3.6)
  .to(".gal__head", { opacity: 0, y: -50, duration: .5 }, 3.6)
  .to(".gal__cap", { opacity: 1, duration: .4 }, 4.3);
gcards.forEach((c, i) => to(s2c, c, i, "cascade", 3.7 + i * .06, 1, "power3.inOut"));
// 4. on feuillette : chaque portrait se soulève à son tour
gcards.forEach((c, i) => {
  const at = 4.7 + i * .62;
  to(s2c, c, i, "lift", at, .25, "power2.out");
  if (i !== KEY) to(s2c, c, i, "cascade", at + .38, .24, "power2.in");
});
// 5. Keziah remplit l'écran, les autres s'envolent
s2c.to(".gal__cap", { opacity: 0, x: -40, duration: .3 }, 8.5);
gcards.slice(0, KEY).forEach((c, i) => s2c.to(c, { x: () => -gal.vw * .7, y: () => gal.vh * (-.4 + i * .1), rotation: -30, opacity: 0, duration: .7, ease: "power2.in" }, 8.4 + i * .04));
to(s2c, gcards[KEY], KEY, "full", 8.7, 1.1, "power3.inOut", { borderRadius: 4 });
s2c.to(".gal__enter", { opacity: 1, duration: .3 }, 9.6)
  .to({}, { duration: .5 }, 9.9);

/* Bouton d'entrée : lance le son et avance d'un écran */
document.getElementById("enter").addEventListener("click", () => {
  if (btn.getAttribute("aria-pressed") !== "true") btn.click();
  const y = document.getElementById("exil").offsetTop;
  if (lenis) lenis.scrollTo(y, { duration: 3.2 });
  else window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
});

/* ---------- Scène 3 : la séance, 4 faders = 4 couches, puis le flash ---------- */
const faders = document.querySelectorAll(".s3__faders li");
const s3 = gsap.timeline({
  scrollTrigger: {
    trigger: ".s3", start: "top top", end: "bottom bottom", scrub: 1,
    onUpdate(self) {
      const step = Math.min(3, Math.floor(self.progress * 5.5));
      faders.forEach((li, i) => li.classList.toggle("is-on", i <= step));
    }
  }
});
s3.to(".s3__base", { filter: "grayscale(0.6) brightness(0.7)", duration: 1 })              // 1. le fond
  .to(".s3__color", { clipPath: "inset(9% 13% 9% 13%)", duration: 1 })                    // 2. le modèle
  .to(".s3__color", { filter: "saturate(1.15)", duration: 1 })                              // 3. le stylisme
  .to(".s3__frame", { opacity: 1, duration: 1 })                                           // 4. le cadre de canettes
  .to(".s3__flash", { opacity: .95, duration: .08 })                                       // clic !
  .to(".s3__flash", { opacity: 0, duration: .6 })
  .to(".s3__quote", { opacity: 1, duration: .5 }, "<")
  .to({}, { duration: 1 });                                                                // respiration

// interaction : un clic sur une couche amène le scroll jusqu'à elle
document.querySelectorAll(".s3__btn").forEach((b, i) => b.addEventListener("click", () => {
  const st = s3.scrollTrigger, y = st.start + (st.end - st.start) * ((i + .6) / 5.5);
  if (lenis) lenis.scrollTo(y, { duration: 1.4 }); else window.scrollTo({ top: y, behavior: "smooth" });
}));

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

/* ---------- Scène 5 : ta place ---------- */
gsap.from(".s5__frame", { scrollTrigger: { trigger: ".s5", start: "top 85%", end: "top 30%", scrub: 1 }, scale: .7, rotation: -8, opacity: 0 });
gsap.from(".s5__info > *", { scrollTrigger: { trigger: ".s5", start: "top 70%", end: "top 20%", scrub: 1 }, y: 40, opacity: 0, stagger: .1 });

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
function schedule() {
  const sixteenth = 60 / bpm / 4;
  const m = musicOn ? "none" : mode;              // le vrai morceau prend le relais : la boucle se tait
  while (nextBeat < ctx.currentTime + 0.1) {
    const step = beatCount % 16;
    if (m === "larache") {                                                         // guembri lointain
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
   Il entre quand le cadre se forme et que la couleur arrive, se tait pendant l'exil,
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
ScrollTrigger.create({ trigger: ".s2b", start: "top top", end: "bottom bottom",
  onUpdate(self) { const z = self.progress >= .08; if (z !== zoneFrame) { zoneFrame = z; syncMusic(); } },
  onLeave() { zoneFrame = false; syncMusic(); } });
ScrollTrigger.create({ trigger: ".s4", start: "top 60%", end: "bottom 40%",
  onToggle(self) { zoneS4 = self.isActive; syncMusic(); } });
