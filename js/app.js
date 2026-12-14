/* ===== COMENGage shared code ===== */
const $ = (s, r = document) => r.querySelector(s);
const params = new URLSearchParams(location.search);

const CHIP_SVG = `<img class="chip" src="img/logo.png" alt="COMENGage logo">`;

/* ---- interactive background: circuit board ---- */
function startBackground() {
  if (document.body.hasAttribute("data-no-bg")) return;   /* pages can opt out */

  const make = () => document.createElement("canvas");
  const cv = make(), base = make(), lit = make(), spot = make();
  cv.setAttribute("aria-hidden", "true");
  cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none";
  document.body.prepend(cv);
  const ctx = cv.getContext("2d"), sx = spot.getContext("2d");

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const GAP = 9;        /* space between parallel traces */
  const REACH = 150;    /* size of the glow around the cursor */
  let w = 0, h = 0, dpr = 1, traces = [], pulses = [];
  const mouse = { x: -9999, y: -9999 };
  const rand = (a, b) => a + Math.random() * (b - a);

  /* shift a path sideways by d, keeping the 45° corners clean */
  function offset(pts, d) {
    const normals = pts.slice(1).map((p, i) => {
      const dx = p.x - pts[i].x, dy = p.y - pts[i].y, l = Math.hypot(dx, dy);
      return { x: -dy / l, y: dx / l };
    });
    return pts.map((p, i) => {
      const a = normals[i - 1] || normals[i], b = normals[i] || a;
      const k = d / (1 + a.x * b.x + a.y * b.y);
      return { x: p.x + (a.x + b.x) * k, y: p.y + (a.y + b.y) * k };
    });
  }

  /* move an end of a trace inward, so the pads are staggered */
  function trim(a, b, by) {
    const l = Math.hypot(b.x - a.x, b.y - a.y), t = Math.min(by, l * .7) / l;
    a.x += (b.x - a.x) * t; a.y += (b.y - a.y) * t;
  }

  function build() {
    traces = [];
    const used = new Set(), CELL = 7;
    const tries = Math.round(w * h / 500);
    for (let t = 0; t < tries; t++) {
      const early = t < tries * .35;                 /* big bundles first, then fill gaps */
      const n = early ? Math.floor(rand(3, 7)) : Math.floor(rand(1, 4));
      const dir = Math.floor(rand(0, 4)) * 2;        /* 0, 90, 180, 270 degrees */
      const turn = Math.random() < .5 ? 1 : -1;
      let p = { x: rand(-40, w + 40), y: rand(-40, h + 40) };
      const path = [p];
      const segments = Math.floor(rand(1, 4));
      for (let s = 0; s < segments; s++) {
        const a = (dir + (s % 2 ? turn : 0)) * Math.PI / 4;
        const len = s % 2 ? rand(30, 80) : rand(45, early ? 170 : 80);
        p = { x: p.x + Math.cos(a) * len, y: p.y + Math.sin(a) * len };
        path.push(p);
      }

      const lines = [], cells = [];
      let clash = false;
      for (let i = 0; i < n && !clash; i++) {
        const pts = offset(path, (i - (n - 1) / 2) * GAP);
        trim(pts[0], pts[1], rand(0, 30));
        trim(pts[pts.length - 1], pts[pts.length - 2], rand(0, 30));
        for (let s = 1; s < pts.length && !clash; s++) {
          const a = pts[s - 1], b = pts[s], steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4);
          for (let k = 0; k <= steps; k++) {
            const cx = Math.floor((a.x + (b.x - a.x) * k / steps) / CELL);
            const cy = Math.floor((a.y + (b.y - a.y) * k / steps) / CELL);
            for (let ox = -1; ox <= 1; ox++)
              for (let oy = -1; oy <= 1; oy++)
                if (used.has((cx + ox) + "," + (cy + oy))) clash = true;
            cells.push(cx + "," + cy);
          }
        }
        lines.push(pts);
      }
      if (clash) continue;
      cells.forEach(c => used.add(c));
      for (const pts of lines) {
        const at = [0];
        for (let s = 1; s < pts.length; s++)
          at.push(at[s - 1] + Math.hypot(pts[s].x - pts[s - 1].x, pts[s].y - pts[s - 1].y));
        traces.push({ pts, at, len: at[at.length - 1] });
      }
    }
  }

  function paint(c, color, hole) {
    const g = c.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.strokeStyle = g.fillStyle = color;
    g.lineWidth = 1.4; g.lineJoin = "round";
    for (const t of traces) {
      g.beginPath();
      t.pts.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y));
      g.stroke();
      [t.pts[0], t.pts[t.pts.length - 1]].forEach((p, i) => {
        g.beginPath(); g.arc(p.x, p.y, 2.7, 0, Math.PI * 2);
        g.fill();
        if (i && hole) { g.save(); g.globalCompositeOperation = "destination-out"; g.fillStyle = "#000"; g.beginPath(); g.arc(p.x, p.y, 1.3, 0, Math.PI * 2); g.fill(); g.restore(); }
      });
    }
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    for (const c of [cv, base, lit]) { c.width = w * dpr; c.height = h * dpr; }
    spot.width = spot.height = REACH * 2 * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();

    const g = base.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint(base, "rgba(91,141,239,.42)", true);   /* see-through: the page colour stays */
    /* little glints */
    for (let i = 0; i < w * h / 60000; i++) {
      const x = rand(0, w), y = rand(0, h), s = g.createRadialGradient(x, y, 0, x, y, 9);
      s.addColorStop(0, "rgba(160,200,255,.55)"); s.addColorStop(1, "rgba(160,200,255,0)");
      g.fillStyle = s; g.fillRect(x - 9, y - 9, 18, 18);
    }
    /* fade the traces near the center so the logo and title stay clear */
    const r = Math.min(w, h);
    const fade = g.createRadialGradient(w / 2, h / 2, r * .15, w / 2, h / 2, r * .65);
    fade.addColorStop(0, "rgba(0,0,0,.75)"); fade.addColorStop(1, "rgba(0,0,0,0)");
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = fade; g.fillRect(0, 0, w, h);
    paint(lit, "#ffe66d");
    pulses = [];
    draw(0);
  }

  function point(t, s) {
    let i = 1;
    while (i < t.at.length - 1 && t.at[i] < s) i++;
    const a = t.pts[i - 1], b = t.pts[i], f = (s - t.at[i - 1]) / (t.at[i] - t.at[i - 1]);
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
  }

  function draw(dt) {
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(base, 0, 0, w, h);

    /* traces light up yellow around the cursor */
    if (mouse.x > -999) {
      const size = REACH * 2;
      sx.setTransform(1, 0, 0, 1, 0, 0);
      sx.globalCompositeOperation = "source-over";
      sx.clearRect(0, 0, spot.width, spot.height);
      sx.drawImage(lit, (REACH - mouse.x) * dpr, (REACH - mouse.y) * dpr);
      const m = REACH * dpr, fade = sx.createRadialGradient(m, m, 0, m, m, m);
      fade.addColorStop(0, "#000"); fade.addColorStop(1, "rgba(0,0,0,0)");
      sx.globalCompositeOperation = "destination-in";
      sx.fillStyle = fade; sx.fillRect(0, 0, spot.width, spot.height);
      ctx.drawImage(spot, mouse.x - REACH, mouse.y - REACH, size, size);
    }
    if (still) return;

    /* signals running along the traces */
    if (pulses.length < 18 && traces.length && Math.random() < dt * 7) {
      const t = traces[Math.floor(Math.random() * traces.length)];
      const v = Math.random() < .5 ? 1 : -1;
      pulses.push({ t, s: v > 0 ? 0 : t.len, v });
    }
    ctx.lineCap = "round";
    pulses = pulses.filter(p => {
      p.s += p.v * dt * 170;
      for (let i = 0; i < 12; i++) {                 /* glowing tail */
        const s = p.s - p.v * i * 3;
        if (s < 0 || s > p.t.len) continue;
        const q = point(p.t, s);
        ctx.fillStyle = `rgba(255,240,150,${1 - i / 12})`;
        ctx.beginPath(); ctx.arc(q.x, q.y, i ? 1.8 : 3.2, 0, Math.PI * 2); ctx.fill();
      }
      return p.s > -40 && p.s < p.t.len + 40;
    });
  }

  /* a click or tap fires signals down the nearby traces */
  window.addEventListener("pointerdown", e => {
    if (still) return;
    let sent = 0;
    for (const t of traces) {
      for (let s = 0; s <= t.len && sent < 24; s += 12) {
        const q = point(t, s);
        if (Math.hypot(q.x - e.clientX, q.y - e.clientY) < 45) {
          pulses.push({ t, s, v: 1 }, { t, s, v: -1 });
          sent += 2;
          break;
        }
      }
    }
  });
  window.addEventListener("pointermove", e => { mouse.x = e.clientX; mouse.y = e.clientY; if (still) draw(0); });
  document.addEventListener("pointerleave", () => { mouse.x = mouse.y = -9999; if (still) draw(0); });
  window.addEventListener("resize", () => {
    /* ignore the small height changes from a phone's address bar */
    if (innerWidth !== w || Math.abs(innerHeight - h) > 120) resize();
    else draw(0);
  });
  resize();

  if (!still) {
    let last = performance.now();
    (function loop(now) {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
      draw(dt);
      requestAnimationFrame(loop);
    })(last);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  /* replace every <span data-chip></span> with the logo */
  document.querySelectorAll("[data-chip]").forEach(n => { n.outerHTML = CHIP_SVG; });
  startBackground();
});

/* ---- user (demo only, stored in this browser) ---- */
function getUser() { try { return localStorage.getItem("cg_user"); } catch (e) { return null; } }
function setUser(name) { try { localStorage.setItem("cg_user", name); } catch (e) {} }
function logout() { try { localStorage.removeItem("cg_user"); } catch (e) {} location.href = "auth.html"; }