/* ESSAIS (commit séparé, réversible) :
   3 · les titres se tissent lettre par lettre : un fil de trame safran traverse le titre,
       les lettres se lèvent et s'abaissent en alternance comme les fils de chaîne d'un métier ;
   4 · le tissu safran vient se draper et se froncer autour du bouton « Réserver mon billet ».
   Pour revenir en arrière : supprimer ce fichier, sa balise <script>, le bloc « essai 4 » de
   fabric.js et le bloc « Essais » de style.css (ou annuler le commit). */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mobile = matchMedia("(max-width: 860px), (max-aspect-ratio: 4/5)").matches;
  document.body.classList.add("exp");

  /* ---------- Essai 3 : titres tissés ---------- */
  const TITLES = [".m1", ".ana__head h2", ".a1", ".info h2"];
  function split(el) {
    const letters = [];
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((word) => {
            if (!word) return;
            if (/^\s+$/.test(word)) { frag.append(" "); return; }
            const w = document.createElement("span"); w.className = "wv-w";
            [...word].forEach((ch) => {
              const s = document.createElement("span"); s.className = "wv"; s.textContent = ch;
              w.append(s); letters.push(s);
            });
            frag.append(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
    walk(el);
    el.querySelectorAll(".wv-w").forEach((w) => w.setAttribute("aria-hidden", "true"));
    const weft = document.createElement("i"); weft.className = "weft"; weft.setAttribute("aria-hidden", "true");
    el.append(weft);
    return { letters, weft };
  }
  const visible = (el) => {
    let o = 1;
    for (let n = el; n && n !== document.body; n = n.parentElement) o *= +getComputedStyle(n).opacity;
    return o;
  };
  const woven = [];
  if (!reduce) document.querySelectorAll(TITLES.join(",")).forEach((el) => {
    const { letters, weft } = split(el);
    const tl = gsap.timeline({ paused: true });
    // le fil de trame passe d'abord, de gauche à droite
    tl.fromTo(weft, { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: .9, ease: "power2.inOut" }, 0)
      .to(weft, { opacity: 0, duration: .6, ease: "power1.out" }, 1.1);
    // chaque lettre arrive par-dessus ou par-dessous le fil, en alternance
    letters.forEach((s, i) => {
      const up = i % 2 ? 1 : -1;
      tl.fromTo(s, { yPercent: 70 * up, rotationX: -70 * up, opacity: 0, transformPerspective: 400 },
        { yPercent: 0, rotationX: 0, opacity: 1, duration: .8, ease: "power3.out" }, .12 + i * .035);
    });
    woven.push({ el, tl, on: false });
  });
  gsap.ticker.add(() => {
    woven.forEach((w) => {
      const r = w.el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) { if (w.on) { w.on = false; w.tl.pause(0); } return; }
      const o = visible(w.el);
      if (!w.on && o > .35) { w.on = true; w.tl.restart(); }
      else if (w.on && o < .04) { w.on = false; w.tl.pause(0); }
    });
  });

  /* ---------- Essai 4 : le tissu se drape autour du bouton Réserver ---------- */
  const cta = document.querySelector(".info__cta .btn");
  const info = document.querySelector(".info");
  if (!cta || !info) return;
  // le panneau s'arrête au-dessus du bouton : le bouton est posé sur l'étoffe
  const cut = () => info.style.setProperty("--cut", (info.offsetHeight - cta.parentElement.offsetTop + 28) + "px");
  addEventListener("resize", cut); cut(); ScrollTrigger.addEventListener("refresh", cut);
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let amt = 0;
  gsap.ticker.add((time, dtms) => {
    const r = cta.getBoundingClientRect(), vh = innerHeight;
    const cy = (r.top + r.height / 2) / vh;
    const goal = mobile ? 0 : sm(1.05, .7, cy) * sm(-.1, .2, cy);
    amt += (goal - amt) * (1 - Math.exp(-dtms / 1000 * 1.4));
    // repère du monde 3D (plan z = 0, caméra à 24, champ 35°)
    const VH = 2 * 24 * Math.tan(17.5 * Math.PI / 180), VW = VH * innerWidth / vh;
    G.drape = amt;
    G.drapeX = ((r.left + r.width / 2) / innerWidth - .5) * VW;
    G.drapeY = -(cy - .5) * VH;
    G.drapeW = r.width / innerWidth * VW * .5;
    G.drapeH = r.height / vh * VH * .5;
  });
})();
