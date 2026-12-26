/* Scene 5 art (moon and the two of them) and scene 6 cards. */
(() => {
  const r = rng(41);
  let stars = '', pines = '';
  for (let i = 0; i < 220; i++) stars += `<circle class="${i % 4 ? '' : 'twinkle'}" style="animation-delay:${r() * 3}s" cx="${r() * 1800 - 600}" cy="${r() * 600}" r="${.5 + r() * 1.3}" fill="#fff"/>`;
  [[20, 700, 230], [75, 690, 160], [545, 690, 180], [590, 710, 250], [500, 672, 100], [120, 672, 90], [-480, 720, 230], [-340, 700, 160], [-180, 690, 190], [780, 690, 190], [940, 700, 150], [1090, 720, 240]].forEach(([x, y, s]) => {
    for (let i = 0; i < 5; i++) { const t = y - s + i * s * .16, w = s * (.12 + i * .05); pines += `<path d="M${x} ${t}l${w} ${s * .3}h${-2 * w}z" fill="#120d38"/>`; }
  });
  $('#moonScene').innerHTML = `<svg viewBox="0 0 600 900" preserveAspectRatio="xMidYMid slice">
    <defs><radialGradient id="mg"><stop offset=".45" stop-color="#e9d9ff" stop-opacity=".65"/><stop offset="1" stop-color="#b08cff" stop-opacity="0"/></radialGradient>
    <radialGradient id="mf" cx=".38" cy=".35"><stop offset="0" stop-color="#fffdf2"/><stop offset="1" stop-color="#e4cfc4"/></radialGradient></defs>
    ${stars}
    <circle cx="300" cy="420" r="230" fill="url(#mg)"/><circle cx="300" cy="420" r="118" fill="url(#mf)"/>
    <g fill="#c9ab b0" opacity=".35"><circle cx="258" cy="385" r="24"/><circle cx="330" cy="368" r="14"/><circle cx="345" cy="450" r="30"/><circle cx="276" cy="470" r="11"/><circle cx="300" cy="420" r="8"/></g>
    ${pines}
    <path d="M-600 700Q-200 600 0 640Q150 590 300 575T600 635Q850 600 1200 690V900H-600Z" fill="#7c69ac"/>
    <path d="M-600 760Q-300 690 0 720Q260 660 600 735Q900 690 1200 750V900H-600Z" fill="#4d3b7c"/>
  </svg>`.replace('#c9ab b0', '#c9abb0');

  /* wide screens see more of the landscape instead of a huge moon */
  const art = $('#moonScene svg'), wide = matchMedia('(min-aspect-ratio: 1/1)');
  const frame = () => art.setAttribute('viewBox', wide.matches ? '-600 0 1800 900' : '0 0 600 900');
  wide.addEventListener?.('change', frame); frame();

  const tones = ['linear-gradient(160deg,#f8e6c8,#e0bd91)', 'linear-gradient(160deg,#fbe3e8,#e7b6c1)', 'linear-gradient(160deg,#f3ecd9,#cfd8bc)', 'linear-gradient(160deg,#fdf0d6,#eac98e)'];
  CONTENT.reasons.forEach((reason, i) => {
    const li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button'; b.className = 'card'; b.setAttribute('aria-pressed', 'false');
    b.style.cssText = `--tilt:${[-2.5, 1.5, -1, 2, -1.8, 1][i % 6]}deg;--tone:${tones[i % 4]}`;
    b.innerHTML = '<span class="flip"><span class="side front"></span><span class="side back" lang="ar" dir="rtl" aria-hidden="true"></span></span>';
    const front = b.querySelector('.front'), inside = b.querySelector('.back');
    front.textContent = reason.front; inside.textContent = reason.inside;
    b.addEventListener('click', () => {
      const open = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', open);
      inside.setAttribute('aria-hidden', !open); front.setAttribute('aria-hidden', open);
      if (open) { const q = b.getBoundingClientRect(); burst(q.left + q.width / 2, q.top + q.height / 2, 9); }
    });
    li.append(b); $('#cards').append(li);
  });
})();
