// Der Funke: one warm light travels between Steven's three sites (steven-schiffmann.com, www.aevith.eu, Eldara-Wiki).
// Leaving: the page closes the way this site closes (its door), only the light stays, it moves to the middle and takes
// the colour of the next site. Arriving: the next site starts from exactly that picture, the light flies to its place
// there ([data-funke-ziel]) and the site opens the way it opens. The same file lives in all three repos.
// Hand-over is the address mark #funke, read and removed by funke-start.js before the first paint. Nothing is stored.
const SITES = {
  portfolio: { grund: [26, 27, 30], licht: [255, 106, 31], tuer: 'faden' },
  aevith: { grund: [19, 23, 28], licht: [226, 183, 126], tuer: 'bogen' },
  eldara: { grund: [12, 9, 6], licht: [255, 176, 84], tuer: 'kerze' },
};
const RUHE = 9; // radius of the light at the hand-over, the same as in funke.css
const klemm = (x) => Math.min(1, Math.max(0, x));
const teil = (t, a, b) => klemm((t - a) / (b - a));
const sanft = (x) => x * x * (3 - 2 * x);
const raus = (x) => 1 - (1 - x) ** 3;
const rein = (x) => x ** 3;
const misch = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

// Doors: draw what the visitor sees through at opening e (0 closed, 1 open) around the point p.
export const TUEREN = {
  // AEVITH: the arch of the mark. Same circles (R 125.8, centres 85.8 either side of the axis, base 23 under the V).
  bogen(g, w, h, p, e, licht) {
    const zu = (s) => { // does the arch at scale s cover every corner?
      const f = (x, y) => { const X = Math.abs(x - p.x) / s, Y = (y - p.y) / s; return Y < 23 && Math.hypot(X + 85.8, Y - 23) < 125.8; };
      return f(0, 0) && f(w, 0) && f(0, h) && f(w, h);
    };
    let max = 4; while (!zu(max) && max < 4000) max *= 1.25;
    const s = 0.3 * (max / 0.3) ** e * teil(e, 0, 0.08); // from a spark-sized arch, last bit to nothing
    if (s < 0.02) return;
    const bogen = (r) => {
      g.beginPath();
      g.moveTo(p.x - (r - 85.8) * s, p.y + 23 * s);
      g.arc(p.x + 85.8 * s, p.y + 23 * s, r * s, Math.PI, Math.PI + Math.acos(85.8 / r));
      g.arc(p.x - 85.8 * s, p.y + 23 * s, r * s, -Math.acos(85.8 / r), 0);
      g.closePath();
    };
    bogen(125.8); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fill();
    g.globalCompositeOperation = 'source-over'; g.lineWidth = 1.5; g.strokeStyle = `rgba(169,194,211,${0.9 * (1 - rein(e))})`; g.stroke();
    bogen(125.8 + 5 / s); g.strokeStyle = rgba(licht, 0.35 * (1 - e)); g.stroke();
  },
  // Portfolio: a thread runs out to both sides, the dark parts along it, the two edges swing like the site's own lines.
  faden(g, w, h, p, e, licht) {
    const lang = raus(teil(e, 0, 0.34)), auf = sanft(teil(e, 0.24, 1));
    const x0 = p.x - (p.x + 40) * lang, x1 = p.x + (w - p.x + 40) * lang;
    const oben = p.y - (p.y + 60) * auf, unten = p.y + (h - p.y + 60) * auf;
    const zug = Math.sin(Math.PI * auf) * Math.min(120, h * 0.12, w * 0.12);
    const kante = (y, r) => { g.moveTo(x0, y); g.bezierCurveTo(x0 + (p.x - x0) * 0.6, y, p.x - w * 0.12, y + r, p.x, y + r); g.bezierCurveTo(p.x + w * 0.12, y + r, x1 - (x1 - p.x) * 0.6, y, x1, y); };
    if (auf > 0) {
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); kante(oben, -zug);
      g.lineTo(x1, unten); g.bezierCurveTo(x1 - (x1 - p.x) * 0.6, unten, p.x + w * 0.12, unten + zug, p.x, unten + zug);
      g.bezierCurveTo(p.x - w * 0.12, unten + zug, x0 + (p.x - x0) * 0.6, unten, x0, unten); g.closePath(); g.fill();
    }
    g.globalCompositeOperation = 'source-over'; g.lineCap = 'round';
    for (const [breite, a] of [[10, 0.10], [5, 0.2], [2, 1]]) {
      g.lineWidth = breite; g.strokeStyle = rgba(licht, a * (lang > 0.02 ? 1 : 0)); g.beginPath(); kante(oben, -zug); if (auf > 0) kante(unten, zug); g.stroke();
    }
  },
  // Eldara: candle light. It reaches out softly, breathes, and has a warm rim where it fades into the dark.
  kerze(g, w, h, p, e, licht, zeit) {
    const weit = Math.max(Math.hypot(p.x, p.y), Math.hypot(w - p.x, p.y), Math.hypot(p.x, h - p.y), Math.hypot(w - p.x, h - p.y));
    const atem = 1 + 0.035 * Math.sin(zeit / 90) * (1 - e) + 0.02 * Math.sin(zeit / 37) * (1 - e);
    const r = weit * 1.9 * e ** 1.5 * atem;
    if (r < 1) return;
    g.globalCompositeOperation = 'destination-out';
    const v = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(0.5, 'rgba(0,0,0,.96)'); v.addColorStop(0.72, 'rgba(0,0,0,.6)'); v.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = v; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
    const s = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    const a = 0.34 * (1 - e);
    s.addColorStop(0, rgba(licht, a)); s.addColorStop(0.45, rgba(licht, a * 0.45)); s.addColorStop(1, rgba(licht, 0));
    g.fillStyle = s; g.fillRect(0, 0, w, h);
  },
};

function buehne() {
  const c = document.createElement('canvas');
  c.className = 'funke'; c.setAttribute('aria-hidden', 'true');
  const d = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight;
  c.width = Math.round(w * d); c.height = Math.round(h * d);
  const g = c.getContext('2d'); g.scale(d, d);
  document.documentElement.append(c); // outside <body>: a transformed or filtered body never carries it along
  return { c, g, w, h, spur: [], glut: [] };
}

function licht(b, p, r, farbe, zeit) {
  const { g, spur, glut } = b;
  g.globalCompositeOperation = 'lighter';
  const alt = spur[spur.length - 1];
  const tempo = alt ? Math.hypot(p.x - alt.x, p.y - alt.y) : 0;
  spur.push({ ...p }); if (spur.length > 20) spur.shift();
  for (let i = 1; i < spur.length; i++) { // the tail: only visible while the light moves
    const k = i / spur.length;
    g.lineWidth = r * 1.5 * k; g.lineCap = 'butt'; g.strokeStyle = rgba(farbe, 0.5 * k * k);
    g.beginPath(); g.moveTo(spur[i - 1].x, spur[i - 1].y); g.lineTo(spur[i].x, spur[i].y); g.stroke();
  }
  if (tempo > 6 && glut.length < 26) glut.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 1.4, vy: Math.random() * 0.9 - 0.2, t: 1 });
  for (const f of glut) {
    if (f.t <= 0) continue;
    f.x += f.vx; f.y += f.vy; f.vy += 0.045; f.t -= 0.03;
    g.fillStyle = rgba(farbe, klemm(f.t) * 0.9); g.beginPath(); g.arc(f.x, f.y, 1.3 * klemm(f.t) + 0.3, 0, 7); g.fill();
  }
  const puls = 1 + 0.05 * Math.sin(zeit / 130);
  const schein = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 9 * puls);
  schein.addColorStop(0, rgba(farbe, 0.55)); schein.addColorStop(0.16, rgba(farbe, 0.26)); schein.addColorStop(0.45, rgba(farbe, 0.07)); schein.addColorStop(1, rgba(farbe, 0));
  g.fillStyle = schein; g.fillRect(p.x - r * 10, p.y - r * 10, r * 20, r * 20);
  g.globalCompositeOperation = 'source-over';
  const kern = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
  kern.addColorStop(0, '#fff8ec'); kern.addColorStop(0.45, rgba(misch(farbe, [255, 240, 214], 0.45), 1)); kern.addColorStop(1, rgba(farbe, 0));
  g.fillStyle = kern; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fill();
}

// from a to b on a curve that lifts a little: a light being carried, not a dot being tweened
const bahn = (a, b, t) => {
  const dx = b.x - a.x, dy = b.y - a.y, hub = Math.min(150, Math.hypot(dx, dy) * 0.28);
  return { x: a.x + dx * t, y: a.y + dy * t - Math.sin(Math.PI * t) * hub };
};
const mitteVon = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, da: r.width + r.height > 0 && r.top < innerHeight && r.bottom > 0 }; };
const boden = (b, farbe) => { b.g.globalCompositeOperation = 'source-over'; b.g.clearRect(0, 0, b.w, b.h); b.g.fillStyle = rgba(farbe, 1); b.g.fillRect(0, 0, b.w, b.h); };

export function funke(ich, { nachher } = {}) {
  const hier = SITES[ich], root = document.documentElement;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let laeuft = null;

  const flaechen = () => [root, document.body]; // the browser fills the gap between two sites with the leaving page's background
  function weg() {
    if (laeuft) { cancelAnimationFrame(laeuft.raf); clearTimeout(laeuft.not); laeuft.b.c.remove(); laeuft = null; }
    delete root.dataset.funke;
    for (const f of flaechen()) f.style.removeProperty('background');
  }

  function ankommen() {
    weg();
    const b = buehne(), start = { x: b.w / 2, y: b.h / 2 };
    const el = document.querySelector('[data-funke-ziel]');
    const L = (laeuft = { b, raf: 0, not: setTimeout(ende, 5000) });
    let t0 = 0, schneller = 0;
    function ende() { for (const ev of EIN) removeEventListener(ev, eilig, true); weg(); nachher?.(); }
    const EIN = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    const eilig = () => { schneller = 1; }; // any input: the rest plays three times as fast, the page is usable all along
    for (const ev of EIN) addEventListener(ev, eilig, { capture: true, passive: true });
    let vor = 0, t = 0;
    const bild = (zeit) => {
      if (laeuft !== L) return;
      if (!t0) { t0 = vor = zeit; delete root.dataset.funke; } // the canvas shows the same picture now, the CSS one may go
      t += Math.min(50, zeit - vor) * (schneller ? 3 : 1); vor = zeit;
      const z = el && mitteVon(el), ziel = z?.da ? z : start; // read every frame: the page may still be laying out
      const p = bahn(start, ziel, sanft(teil(t, 120, 820))), e = sanft(teil(t, 760, 2050));
      boden(b, hier.grund);
      TUEREN[hier.tuer](b.g, b.w, b.h, ziel, e, hier.licht, zeit);
      const r = RUHE * (1 + 1.3 * Math.sin(Math.PI * teil(t, 700, 1060))) * (1 - rein(teil(t, 900, 1700)));
      if (r > 0.2) licht(b, p, r, hier.licht, zeit);
      if (t >= 2050) { ende(); return; }
      L.raf = requestAnimationFrame(bild);
    };
    L.raf = requestAnimationFrame(bild);
  }

  function gehen(a, e) {
    const dort = SITES[a.dataset.funke], b = buehne();
    const L = (laeuft = { b, raf: 0, not: 0 });
    const k = mitteVon(a), von = e.detail ? { x: e.clientX, y: e.clientY } : { x: k.x, y: k.y }, mitte = { x: b.w / 2, y: b.h / 2 };
    const url = new URL(a.href); url.hash = 'funke';
    let t0 = 0, los = false;
    const bild = (zeit) => {
      if (laeuft !== L) return;
      t0 ||= zeit; const t = zeit - t0;
      const zu = 1 - (1 - teil(t, 0, 680)) ** 2.2, flug = sanft(teil(t, 460, 1060));
      boden(b, dort.grund);
      if (zu === 1) for (const f of flaechen()) f.style.setProperty('background', rgba(dort.grund, 1), 'important');
      else TUEREN[hier.tuer](b.g, b.w, b.h, von, 1 - zu, hier.licht, zeit);
      const r = RUHE * raus(teil(t, 120, 520)) * (1 + 0.9 * Math.sin(Math.PI * teil(t, 420, 760)));
      if (r > 0.2) licht(b, bahn(von, mitte, flug), r, misch(hier.licht, dort.licht, flug), zeit);
      if (t > 1060 && !los) { los = true; location.href = url.href; L.not = setTimeout(weg, 6000); } // still here (offline, blocked): open again
      L.raf = requestAnimationFrame(bild); // keeps burning until the next site paints
    };
    L.raf = requestAnimationFrame(bild);
  }

  const warm = new Set();
  const vorwaermen = (e) => {
    const a = e.target.closest?.('a[data-funke]'); if (!a || warm.has(a.origin)) return;
    warm.add(a.origin); document.head.append(Object.assign(document.createElement('link'), { rel: 'preconnect', href: a.origin }));
  };
  addEventListener('pointerover', vorwaermen, { passive: true });
  addEventListener('focusin', vorwaermen);
  addEventListener('click', (e) => {
    const a = e.target.closest?.('a[data-funke]');
    if (!a || !SITES[a.dataset.funke] || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || still()) return;
    e.preventDefault();
    if (!laeuft) gehen(a, e);
  });
  // back button out of the bfcache: the page was frozen dark, so it opens again from the light
  addEventListener('pageshow', (e) => { if (e.persisted && laeuft) (still() ? weg : ankommen)(); });
  if (root.dataset.funke !== undefined) (still() ? weg : ankommen)();
}
