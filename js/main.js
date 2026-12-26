/* Shared helpers, snow + bokeh, and the drawn background scenery. */
const $ = s => document.querySelector(s);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

function burst(x, y, n = 18) {
  if (reduceMotion) return;
  for (let i = 0; i < n; i++) {
    const s = document.createElement('span');
    s.className = 'spark'; s.textContent = i % 3 ? '✦' : '♥'; s.setAttribute('aria-hidden', 'true');
    s.style.cssText = `left:${x}px;top:${y}px;--dx:${(Math.random() - .5) * 220}px;--dy:${-Math.random() * 190 + 40}px;color:${i % 2 ? '#ffce73' : '#ff6c9d'}`;
    document.body.append(s);
    setTimeout(() => s.remove(), 1400);
  }
}

/* Snow and soft bokeh on one canvas */
(() => {
  const c = $('#snow'), g = c.getContext('2d');
  let w, h, flakes = [], lights = [], last = 0;
  function sprite(rgb) {
    const s = document.createElement('canvas'); s.width = s.height = 64;
    const x = s.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, `rgba(${rgb},1)`); r.addColorStop(.45, `rgba(${rgb},.55)`); r.addColorStop(1, `rgba(${rgb},0)`);
    x.fillStyle = r; x.fillRect(0, 0, 64, 64); return s;
  }
  const flake = sprite('244,239,255'), tones = [sprite('255,206,115'), sprite('255,108,157'), sprite('190,130,255')];
  function size() {
    const d = Math.min(devicePixelRatio || 1, 1.5);
    const nw = innerWidth, nh = innerHeight, keep = w === nw;
    w = nw; h = nh; c.width = w * d; c.height = h * d; g.setTransform(d, 0, 0, d, 0, 0);
    if (keep) return;
    const n = Math.min(150, Math.round(w * h / 8000));
    flakes = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, r: 1.5 + Math.random() ** 2 * 6, v: 12 + Math.random() * 30, p: Math.random() * 7 }));
    lights = Array.from({ length: 14 }, (_, i) => ({ x: Math.random() * w, y: h * (.4 + Math.random() * .6), r: 8 + Math.random() * 22, p: Math.random() * 7, s: tones[i % 3] }));
  }
  function draw(t) {
    const dt = Math.min((t - last) / 1000, .05); last = t;
    g.clearRect(0, 0, w, h);
    for (const l of lights) { g.globalAlpha = .1 + .09 * Math.sin(t / 900 + l.p); g.drawImage(l.s, l.x - l.r, l.y - l.r, l.r * 2, l.r * 2); }
    g.globalAlpha = .85;
    for (const f of flakes) {
      f.y += f.v * dt; f.x += Math.sin(t / 1400 + f.p) * 10 * dt;
      if (f.y > h + 8) { f.y = -8; f.x = Math.random() * w; }
      g.drawImage(flake, f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
    }
    if (!reduceMotion) requestAnimationFrame(draw);
  }
  size(); addEventListener('resize', () => { size(); if (reduceMotion) draw(0); });
  requestAnimationFrame(draw);
})();

/* Snowy pines and cabins, anchored to the bottom of each scene */
(() => {
  const pine = (x, y, s, fill) => {
    let d = '';
    for (let i = 0; i < 5; i++) {
      const top = y - s + i * s * .16, wd = s * (.13 + i * .055);
      d += `M${x} ${top}L${x + wd} ${top + s * .3}Q${x} ${top + s * .24} ${x - wd} ${top + s * .3}Z`;
    }
    return `<path d="${d}" fill="${fill}"/><rect x="${x - s * .025}" y="${y - s * .08}" width="${s * .05}" height="${s * .1}" fill="${fill}"/>`;
  };
  const cabin = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-50 0V-55H50V0Z" fill="#2a1430"/><path d="M-64-50L0-100L64-50Z" fill="#1d0f2c"/>
    <path d="M-66-50L0-103L66-50L58-50L0-92L-58-50Z" fill="#e9e2ff"/>
    <path fill="#ffc368" d="M-34-38h18v18h-18zM16-38h18v18H16zM-7-28h14V0H-7zM-7-72h14v14H-7z"/></g>`;
  document.querySelectorAll('[data-scenery]').forEach((el, idx) => {
    const r = rng(77 + idx * 131), village = el.dataset.scenery === 'village';
    let far = '', near = '', stars = '';
    for (let i = 0; i < 26; i++) far += pine(i * 48 + r() * 30 - 20, 760 + r() * 30, 80 + r() * 70, '#1c1446');
    for (const side of [0, 1]) for (let i = 0; i < 4; i++) {
      const x = side ? 1200 - i * 62 - r() * 20 : i * 62 + r() * 20;
      near += pine(x, 850 + r() * 20, 280 - i * 50 + r() * 40, '#0c1030');
    }
    for (let i = 0; i < 40; i++) stars += `<circle class="${i % 5 ? '' : 'twinkle'}" cx="${r() * 1200}" cy="${r() * 420}" r="${.6 + r() * 1.4}" fill="#fff" style="animation-delay:${r() * 3}s"/>`;
    el.innerHTML = `<svg viewBox="0 0 1200 900" preserveAspectRatio="xMidYMax slice">${stars}${far}
      <path d="M0 765Q300 720 600 775T1200 750V900H0Z" fill="#5a4590"/>
      ${village ? cabin(420, 782, .7) + cabin(840, 772, .9) : cabin(690, 770, .5)}
      <path d="M0 820Q350 770 700 830T1200 805V900H0Z" fill="#8d7cc0"/>${near}
      <path d="M0 870Q400 835 800 875T1200 862V900H0Z" fill="#cfc4ee"/></svg>`;
  });
})();
