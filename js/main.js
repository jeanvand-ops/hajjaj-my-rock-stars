/* Hassan Hajjaj · My Rock Stars : piste B « Le sound system »
   Le scroll est la tête de lecture : il fait tourner le disque, fait avancer la tracklist
   et sa vitesse pilote le tempo (BPM) des animations et du son. */

gsap.registerPlugin(ScrollTrigger);
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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

/* ---------- Scène 1 : le disque tourne, puis s'ouvre sur le portrait ---------- */
if (!reduce) {
  gsap.timeline({ scrollTrigger: { trigger: ".s1", start: "top top", end: "bottom bottom", scrub: 1 } })
    .to(".s1__vinyl", { rotation: 720, ease: "none", duration: 2 })
    .to(".s1__title", { opacity: 0, y: -40, duration: .5 }, 0.6)
    .to(".s1__vinyl", { scale: 3, opacity: 0, duration: 1 }, 2)
    .to(".s1__full", { opacity: 1, duration: 1 }, 2.3);
} else {
  gsap.set(".s1__full", { opacity: 1 }); gsap.set(".s1__vinyl", { display: "none" });
}

/* ---------- Scène 2 : Andy Warhol → Andy Wahloo ---------- */
gsap.timeline({ scrollTrigger: { trigger: ".s2", start: "top 60%", end: "top top", scrub: 1 } })
  .to(".s2__old", { yPercent: -100 })
  .to(".s2__new", { yPercent: -100 }, "<")
  .to(".s2__def", { opacity: 1 });
gsap.utils.toArray(".flyer").forEach((f) => {
  gsap.from(f, { scrollTrigger: { trigger: f, start: "top 85%", end: "top 50%", scrub: 1 }, y: 120, opacity: 0, rotation: reduce ? 0 : -12 });
});

/* ---------- Scène 3 : anatomie, 4 faders = 4 couches ---------- */
const faders = document.querySelectorAll(".s3__faders li");
const s3 = gsap.timeline({
  scrollTrigger: {
    trigger: ".s3", start: "top top", end: "bottom bottom", scrub: 1,
    onUpdate(self) {
      const step = Math.min(3, Math.floor(self.progress * 4.4));
      faders.forEach((li, i) => li.classList.toggle("is-on", i <= step));
    }
  }
});
s3.to(".s3__base", { filter: "grayscale(0.6) brightness(0.7)", duration: 1 })              // 1. le fond
  .to(".s3__color", { clipPath: "inset(9% 13% 9% 13%)", duration: 1 })                    // 2. le modèle
  .to(".s3__color", { filter: "saturate(1.15)", duration: 1 })                              // 3. le stylisme
  .to(".s3__frame", { opacity: 1, duration: 1 })                                           // 4. le cadre
  .to(".s3__quote", { opacity: 1, duration: .5 });

/* ---------- Scène 4 : forme d'onde + instruments qui entrent un par un ---------- */
const wave = document.getElementById("wave");
const BARS = 64;
for (let i = 0; i < BARS; i++) wave.appendChild(document.createElement("span"));
const bars = wave.children;
const instruments = document.querySelectorAll(".s4__instruments li");
const crate = gsap.utils.toArray(".s4__crate img");
let layers = 0; // nombre d'instruments entrés

ScrollTrigger.create({
  trigger: ".s4", start: "top top", end: "bottom bottom",
  onUpdate(self) {
    layers = Math.min(4, Math.floor(self.progress * 5));
    instruments.forEach((li, i) => li.classList.toggle("is-on", i < layers));
    const pic = Math.min(crate.length - 1, Math.floor(self.progress * crate.length));
    crate.forEach((img, i) => gsap.to(img, { opacity: i === pic ? 1 : 0, rotation: i === pic ? (i % 2 ? 3 : -3) : 0, duration: .4, overwrite: true }));
  }
});
gsap.ticker.add((t) => {
  if (reduce) return;
  const beat = (t * bpm) / 60; // temps en battements
  const kick = Math.pow(1 - (beat % 1), 4);
  for (let i = 0; i < BARS; i++) {
    const x = i / BARS;
    let h = 0.06;
    if (layers >= 1) h += 0.25 * Math.abs(Math.sin(beat * Math.PI * 4 + i)) * ((i % 3) === 0);  // qraqeb
    if (layers >= 2) h += 0.35 * kick * Math.exp(-Math.pow((x - .5) * 3, 2));                  // tbel
    if (layers >= 3) h += 0.2 * (0.5 + 0.5 * Math.sin(beat * 1.5 + x * 12));                   // guembri
    if (layers >= 4) h += 0.3 * kick * (0.6 + 0.4 * Math.sin(x * 30));                          // basses
    bars[i].style.height = Math.min(100, h * 100) + "%";
  }
});

/* ---------- Scène 5 : la pochette arrive ---------- */
gsap.from(".s5__sleeve", { scrollTrigger: { trigger: ".s5", start: "top 80%", end: "top 30%", scrub: 1 }, x: -200, rotation: -20, opacity: 0 });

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
  while (nextBeat < ctx.currentTime + 0.1) {
    const step = beatCount % 16;
    if (step % 4 === 0) hit(nextBeat, 120, 0.35, "sine", 0.7);                      // tbel / kick
    if ([0, 3, 4, 7, 8, 11, 12, 15].includes(step)) noise(nextBeat, 0.05, step % 4 === 3 ? 0.2 : 0.1); // qraqeb (ternaire approx.)
    if (layers >= 3 && step % 8 === 6) hit(nextBeat, 98, 0.4, "triangle", 0.25);     // guembri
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
});
