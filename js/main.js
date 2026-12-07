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

const cans = gsap.utils.toArray(".can");
const hero = cans[0];
const cansBox = document.getElementById("cans");

/* texte en orbite : la colonne gauche arrive de la gauche, la droite de la droite */
function orb(tl, sel, at, hold, fade = .06, out = true) {
  tl.fromTo(sel + " .l", { opacity: 0, x: -70 }, { opacity: 1, x: 0, duration: fade }, at)
    .fromTo(sel + " .r", { opacity: 0, x: 70 }, { opacity: 1, x: 0, duration: fade }, at + fade * .4);
  if (out) tl.to(sel + " .l", { opacity: 0, x: -40, duration: fade }, at + fade + hold)
    .to(sel + " .r", { opacity: 0, x: 40, duration: fade }, at + fade * 1.4 + hold);
}

/* ---------- Prologue : la canette écrasée sur le trottoir ---------- */
const s0 = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: ".s0", start: "top top", end: "bottom bottom", scrub: reduce ? true : 1,
  onUpdate() { setMode("pulse"); } } });
s0.to(".b1 .l", { opacity: 0, x: -40, duration: .08 }, .14)
  .to(".b1 .r", { opacity: 0, x: 40, duration: .08 }, .16)
  .to(".crushed", { rotation: -8, scale: 1.08, duration: .3 }, 0);
orb(s0, ".o2", .3, .2, .08);
// on la pousse du pied : elle roule hors champ, vers Londres
s0.to(".crushed", { x: "65vw", rotation: 300, duration: .28, ease: "power2.in" }, .7);

/* ---------- Scène 1 : Andi walou, l'exil ---------- */
const s1 = gsap.timeline({
  defaults: { ease: "none" },
  scrollTrigger: {
    trigger: ".s1", start: "top top", end: "bottom bottom", scrub: reduce ? true : 1,
    onUpdate(self) {
      const t = self.progress * s1.duration();
      setMode(t < 2.5 ? "larache" : t < 4.3 ? "pulse" : t < 8 ? "none" : "pulse");
    }
  }
});
s1
  // Larache
  .to(".s1__larache", { opacity: 1, duration: .4 }, 1);
beat(s1, ".b2", 1.2, .8);
s1.to(".s1__larache img", { filter: "saturate(0) contrast(1.35)", scale: .92, duration: 1 }, 1.4)
  .to(".s1__larache", { opacity: 0, duration: .2 }, 2.5)
  // Londres, la canette roule
  .to(".s1__london", { opacity: 1, duration: .15 }, 2.5)
  .fromTo(hero, { opacity: 1, x: "-60vw", rotation: -720 }, { x: 0, rotation: 0, duration: 1.2, ease: "power2.out" }, 2.6);
beat(s1, ".b3", 2.8, 1);
// Le racisme : noir total, les mots tombent un par un, scroll long
s1.to(".s1__london", { opacity: 0, duration: .2 }, 4.3)
  .set(".b4", { opacity: 1 }, 4.4);
gsap.utils.toArray(".b4 .hard span").forEach((w, i) => {
  s1.fromTo(w, { opacity: 0, y: -80 }, { opacity: 1, y: 0, duration: .25, ease: "power4.in" }, 4.5 + i * .7);
});
s1.to(hero, { x: "4vw", rotation: 25, duration: .15 }, 5.9)          // un coup
  .to(".b4", { opacity: 0, duration: .3 }, 7.4);
beat(s1, ".b5", 7.8, .8);
// La canette écrasée
s1.to(hero, { scaleY: .62, scaleX: 1.1, skewX: -10, rotation: 90, x: 0, "--can-body": "#555", "--can-band": "#444", duration: .4, ease: "power4.in", transformOrigin: "50% 100%" }, 8.8);
beat(s1, ".b6", 9, .9);
s1.to({}, { duration: .4 }); // respiration

/* ---------- Scène 2 : la tribu, puis Andy Wahloo ---------- */
const rowX = (i) => (i - 3) * (window.innerWidth < 860 ? 40 : 58);
const others = cans.slice(1);
const s2tl = gsap.timeline({
  defaults: { ease: "none" },
  scrollTrigger: {
    trigger: ".s2", start: "top top", end: "bottom bottom", scrub: reduce ? true : 1,
    onUpdate(self) {
      const t = self.progress * s2tl.duration();
      setMode(t < 1.4 ? "pulse" : "full");
      cansBox.classList.toggle("is-beat", t > 1.4 && t < 9);
    }
  }
});
s2tl.to(".s2__bg", { opacity: 1, duration: 1.5 }, 0);
beat(s2tl, ".c1", .2, .8);
// la canette est ramassée, elle se redresse
s2tl.to(hero, { scaleY: 1, scaleX: 1, skewX: 0, rotation: 0, y: -40, duration: .8, ease: "power2.out" }, .6)
  .to(hero, { y: 0, duration: .3 }, 1.4)
  // le sous-sol s'allume : vinyle, premières canettes, premier rouge
  .to(".s2__vinyl", { opacity: 1, duration: .5 }, 1.5)
  .to(".s2__vinyl", { rotation: 1080, duration: 7.5 }, 1.5)
  .to(hero, { "--can-body": "#e5322d", "--can-band": "#b51f1b", "--can-top": "#d9d9d9", duration: .4 }, 1.7);
beat(s2tl, ".c2", 1.6, 1);
others.slice(0, 3).forEach((c, i) => {
  s2tl.fromTo(c, { opacity: 0, x: (i % 2 ? 1 : -1) * 400, y: 0 }, { opacity: 1, x: (i % 2 ? 1 : -1) * (60 + i * 30), duration: .5, ease: "power2.out" }, 2 + i * .2);
});
beat(s2tl, ".c3", 3.1, 1);
const tribe = ["#1d4fd8", "#1fa64a", "#f06ba8"];
others.slice(3).forEach((c, i) => {
  s2tl.fromTo(c, { opacity: 0, y: 200 }, { opacity: 1, y: 0, x: (i - 1) * 140, "--can-body": tribe[i], duration: .5, ease: "back.out(1.6)" }, 3.3 + i * .2);
});
others.slice(0, 3).forEach((c, i) => {
  s2tl.to(c, { "--can-body": ["#ffd22e", "#1d4fd8", "#1fa64a"][i], duration: .3 }, 3.5 + i * .1);
});
beat(s2tl, ".c4", 4.6, 1);
// étiquettes détournées : les bandes changent de couleur
cans.forEach((c, i) => s2tl.to(c, { "--can-band": i % 2 ? "#fff" : "#0d0d0f", duration: .3 }, 4.8 + i * .08));
// Andy Warhol → Andy Wahloo, les canettes s'alignent
s2tl.fromTo(".c5", { opacity: 0 }, { opacity: 1, duration: .3 }, 6.1)
  .to(".s2__old", { yPercent: -100, duration: .5 }, 6.6)
  .to(".s2__new", { yPercent: -100, duration: .5 }, 6.6);
cans.forEach((c, i) => s2tl.to(c, { x: rowX(i), y: 0, rotation: 0, duration: .5, ease: "power2.inOut" }, 6.6));
s2tl.to(".c5", { opacity: 0, duration: .3 }, 7.6);
// le gnawa revient : couleurs des esprits
beat(s2tl, ".c6", 7.9, 1);
const gnawa = ["#1d4fd8", "#1fa64a", "#111", "#e5322d", "#ffd22e", "#8e5bd8", "#1d4fd8"];
cans.forEach((c, i) => s2tl.to(c, { "--can-body": gnawa[i], "--can-band": "#f6efe3", duration: .4 }, 8.1 + i * .06));
s2tl.to(".s2__vinyl", { opacity: 0, duration: .5 }, 8.6)
  .to(cans, { y: -30, opacity: 0, stagger: .05, duration: .4 }, 9.2);

/* ---------- Le cadre : la couleur envahit tout, les canettes encadrent une rock star ---------- */
const bigframe = document.getElementById("bigframe");
const FX = 8, FY = 6;                                   // cases du cadre (coins compris)
const fslots = [];
for (let i = 0; i < FX; i++) fslots.push([i / (FX - 1), 0]);
for (let j = 1; j < FY; j++) fslots.push([1, j / (FY - 1)]);
for (let i = FX - 2; i >= 0; i--) fslots.push([i / (FX - 1), 1]);
for (let j = FY - 2; j >= 1; j--) fslots.push([0, j / (FY - 1)]);
const popCols = ["#1fa64a", "#ffd22e", "#1d4fd8", "#e5322d", "#f06ba8", "#8e5bd8", "#f6efe3"];
const bigCans = fslots.map(([u, v], i) => {
  const c = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  c.setAttribute("viewBox", "0 0 60 110"); c.setAttribute("class", "can");
  c.innerHTML = '<use href="#can"/>';
  c.style.setProperty("--can-body", popCols[i % popCols.length]);
  c.style.setProperty("--can-band", i % 2 ? "#f6efe3" : "#111");
  c.style.left = `calc(${u * 100}% - ${u * 10.4}%)`;
  c.style.top = `calc(${v * 100}% - ${v * 15.6}%)`;
  bigframe.appendChild(c); return c;
});
const s2b = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: ".s2b", start: "top top", end: "bottom bottom", scrub: reduce ? true : 1,
  onUpdate() { setMode("full"); } } });
s2b.to(".s2b__fabric", { clipPath: "circle(150% at 50% 55%)", duration: .14, ease: "power2.in" }, .02)
  .fromTo(".s2b__portrait", { opacity: 0, scale: .6, rotation: -6 }, { opacity: 1, scale: 1, rotation: 0, duration: .08, ease: "back.out(1.7)" }, .12);
bigCans.forEach((c, i) => {
  const a = (i / bigCans.length) * Math.PI * 2;
  s2b.fromTo(c, { opacity: 0, x: Math.cos(a) * 900, y: Math.sin(a) * 700, rotation: (i % 2 ? 1 : -1) * 220 },
    { opacity: 1, x: 0, y: 0, rotation: 0, duration: .1, ease: "back.out(1.4)" }, .2 + (i / bigCans.length) * .42);
});
orb(s2b, ".o4", .2, .13);
orb(s2b, ".o5", .45, .14);
s2b.fromTo(".b0c", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .07 }, .78)
  .to(".s2b__frame", { scale: .92, y: "-4vh", duration: .07 }, .78)
  .to({}, { duration: .1 }, .9);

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

/* ---------- Scène 5 : le cadre de canettes vide, ta place ---------- */
const frame = document.getElementById("frame");
const frameCans = [];
const per = { top: 7, side: 9 };
const pos = [];
for (let i = 0; i < per.top; i++) pos.push([4 + i * (83 / (per.top - 1)), 1]);           // haut
for (let i = 0; i < per.top; i++) pos.push([4 + i * (83 / (per.top - 1)), 85]);          // bas
for (let i = 1; i < per.side - 1; i++) pos.push([2, 1 + i * (84 / (per.side - 1))]);       // gauche
for (let i = 1; i < per.side - 1; i++) pos.push([89, 1 + i * (84 / (per.side - 1))]);      // droite
const gnawaCols = ["#1d4fd8", "#1fa64a", "#e5322d", "#ffd22e", "#8e5bd8", "#111"];
pos.forEach(([x, y], i) => {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 60 110"); svg.classList.add("can");
  svg.innerHTML = '<use href="#can"/>';
  svg.style.left = x + "%"; svg.style.top = y + "%";
  svg.style.setProperty("--can-body", gnawaCols[i % gnawaCols.length]);
  svg.style.setProperty("--can-band", "#f6efe3");
  frame.appendChild(svg); frameCans.push(svg);
});
gsap.from(frameCans, {
  scrollTrigger: { trigger: ".s5", start: "top 85%", end: "top 25%", scrub: 1 },
  y: -120, opacity: 0, rotation: () => gsap.utils.random(-90, 90), stagger: { each: .03, from: "random" }
});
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
  onUpdate(self) { const z = self.progress >= .1; if (z !== zoneFrame) { zoneFrame = z; syncMusic(); } },
  onLeave() { zoneFrame = false; syncMusic(); } });
ScrollTrigger.create({ trigger: ".s4", start: "top 60%", end: "bottom 40%",
  onToggle(self) { zoneS4 = self.isActive; syncMusic(); } });
