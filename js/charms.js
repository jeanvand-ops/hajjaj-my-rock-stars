/* Le porte-clés du curseur : trois fils pendent de la souris, avec au bout de minuscules objets
   des cadres de Hassan Hajjaj (une boîte de conserve, une petite bouteille, une boîte de thé).
   Dessins originaux, sans aucune marque. Physique simple (Verlet), désactivée au toucher et en mouvement réduit. */
(() => {
  if (matchMedia("(pointer: coarse), (prefers-reduced-motion: reduce)").matches) return;
  const cv = document.createElement("canvas"); cv.className = "charms"; cv.setAttribute("aria-hidden", "true");
  document.body.append(cv);
  const g = cv.getContext("2d");
  let W = 0, H = 0, dpr = 1;
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; };
  addEventListener("resize", size); size();

  const N = 7;
  const ropes = [
    { len: 46, dx: -3, kind: "can" },
    { len: 62, dx: 0, kind: "bottle" },
    { len: 38, dx: 3, kind: "tea" }
  ].map((r) => ({ ...r, seg: r.len / (N - 1), p: Array.from({ length: N }, (_, i) => ({ x: -100, y: -100 + i * r.len / (N - 1), px: -100, py: -100 + i * r.len / (N - 1) })) }));
  const m = { x: -200, y: -200, on: false };
  addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    if (!m.on) ropes.forEach((r) => r.p.forEach((q, i) => { q.x = q.px = e.clientX; q.y = q.py = e.clientY + i * r.seg; }));
    m.x = e.clientX; m.y = e.clientY; m.on = true;
  }, { passive: true });
  document.addEventListener("pointerleave", () => { m.on = false; });

  // les petits objets, dessinés à l'échelle d'un breloque (environ 12 px)
  function can(c) {
    const gr = c.createLinearGradient(-5, 0, 5, 0);
    gr.addColorStop(0, "#0d2a8a"); gr.addColorStop(.4, "#3d6bff"); gr.addColorStop(.6, "#a8c0ff"); gr.addColorStop(1, "#0b1f66");
    c.fillStyle = gr; c.beginPath(); c.roundRect(-5, 1, 10, 13, 1.5); c.fill();
    c.fillStyle = "#e8742a"; c.fillRect(-5, 6, 10, 3.5);
    c.fillStyle = "#d9d9d9"; c.beginPath(); c.ellipse(0, 1.5, 5, 1.6, 0, 0, 7); c.fill();
  }
  function bottle(c) {
    c.fillStyle = "rgba(170,225,200,.75)"; c.strokeStyle = "rgba(255,255,255,.6)"; c.lineWidth = .6;
    c.beginPath(); c.moveTo(-1.6, 1); c.lineTo(1.6, 1); c.lineTo(1.8, 5); c.quadraticCurveTo(4.2, 7, 4, 10); c.lineTo(4, 17); c.quadraticCurveTo(4, 18.5, 2.5, 18.5);
    c.lineTo(-2.5, 18.5); c.quadraticCurveTo(-4, 18.5, -4, 17); c.lineTo(-4, 10); c.quadraticCurveTo(-4.2, 7, -1.8, 5); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "#e0336f"; c.fillRect(-4, 11, 8, 3.5);
    c.fillStyle = "#c22626"; c.fillRect(-1.9, -.5, 3.8, 2);
  }
  function tea(c) {
    c.fillStyle = "#ffd23a"; c.beginPath(); c.roundRect(-4.5, 1, 9, 11, 1); c.fill();
    c.fillStyle = "#14915a"; c.fillRect(-4.5, 4, 9, 2.2); c.fillRect(-4.5, 8, 9, 1.2);
    c.fillStyle = "#b88a2e"; c.fillRect(-4.8, 0, 9.6, 1.6);
  }
  const DRAW = { can, bottle, tea };
  const dark = () => document.body.classList.contains("is-dark") || document.body.classList.contains("is-night");

  // le petit « tink » métallique quand deux breloques se cognent (synthétisé, seulement si le son du site est activé)
  let ac = null;
  const soundOn = () => document.getElementById("sound")?.getAttribute("aria-pressed") === "true";
  function tink(force) {
    if (!soundOn()) return;
    try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    if (ac.state === "suspended") ac.resume();
    const t = ac.currentTime, vol = Math.min(.09, .025 + force * .012), base = 2300 + Math.random() * 900;
    const out = ac.createGain(); out.gain.setValueAtTime(vol, t); out.gain.exponentialRampToValueAtTime(.0001, t + .22); out.connect(ac.destination);
    [1, 2.76, 5.4].forEach((k, i) => {                            // partiels inharmoniques : le son d'une petite boîte en métal
      const o = ac.createOscillator(), gn = ac.createGain();
      o.type = "sine"; o.frequency.value = base * k * (i ? 1 : 1);
      gn.gain.setValueAtTime(i ? .35 / i : 1, t); gn.gain.exponentialRampToValueAtTime(.0001, t + .05 + .14 / (i + 1));
      o.connect(gn); gn.connect(out); o.start(t); o.stop(t + .25);
    });
  }
  const hitAt = {};
  function collide(now) {
    // chaque breloque est un petit disque au bout de son fil ; elles se repoussent et tintent si le choc est assez vif
    const B = ropes.map((r) => { const e = r.p[N - 1], f = r.p[N - 2], d = Math.hypot(e.x - f.x, e.y - f.y) || 1;
      return { e, x: e.x + (e.x - f.x) / d * 7, y: e.y + (e.y - f.y) / d * 7, vx: e.x - e.px, vy: e.y - e.py }; });
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const a = B[i], b = B[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01, R0 = 11;
      if (d < R0) {
        const push = (R0 - d) / 2, nx = dx / d, ny = dy / d;
        a.e.x -= nx * push; a.e.y -= ny * push; b.e.x += nx * push; b.e.y += ny * push;
        const rel = Math.abs((b.vx - a.vx) * nx + (b.vy - a.vy) * ny), key = i + "-" + j;
        if (rel > 1.6 && now - (hitAt[key] || 0) > 90) { hitAt[key] = now; tink(rel); }
      }
    }
  }
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(.033, (now - last) / 1000); last = now;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    if (m.on) {
      const thread = dark() ? "rgba(243,233,219,.75)" : "rgba(58,34,18,.7)";
      ropes.forEach((r) => {
        const p = r.p;
        p[0].x = m.x + r.dx; p[0].y = m.y + 4;
        for (let i = 1; i < N; i++) {
          const q = p[i], vx = (q.x - q.px) * .975, vy = (q.y - q.py) * .975;
          q.px = q.x; q.py = q.y; q.x += vx; q.y += vy + 900 * dt * dt;
        }
      });
      collide(now);
      ropes.forEach((r) => {
        const p = r.p;
        for (let k = 0; k < 6; k++) for (let i = 1; i < N; i++) {
          const a = p[i - 1], b = p[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - r.seg) / d;
          if (i === 1) { b.x -= dx * f; b.y -= dy * f; } else { a.x += dx * f * .5; a.y += dy * f * .5; b.x -= dx * f * .5; b.y -= dy * f * .5; }
        }
        g.strokeStyle = thread; g.lineWidth = .9; g.beginPath(); g.moveTo(p[0].x, p[0].y);
        for (let i = 1; i < N; i++) g.lineTo(p[i].x, p[i].y);
        g.stroke();
        const e = p[N - 1], f = p[N - 2];
        g.save(); g.translate(e.x, e.y); g.rotate(Math.atan2(e.y - f.y, e.x - f.x) - Math.PI / 2);
        g.shadowColor = "rgba(0,0,0,.35)"; g.shadowBlur = 4; g.shadowOffsetY = 2;
        DRAW[r.kind](g); g.restore();
      });
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
