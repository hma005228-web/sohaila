/* Scene 7: seal breaks, flap opens, paper slides out, unfolds and is written. */
const Letter = (() => {
  const env = $('#envelope'), openBtn = $('#openLetter'), paper = $('#paper'), out = $('#letterText'), all = $('#showAll'), next = $('#toRose');
  const { greeting, body, signature } = CONTENT.letter;
  const full = `${greeting}\n\n${body}\n\n${signature}`, chars = Array.from(full);
  const typed = document.createElement('span'), rest = document.createElement('span');
  rest.className = 'rest'; out.append(typed, rest);
  let timers = [], started = false, i = 0;
  const later = (fn, ms) => timers.push(setTimeout(fn, reduceMotion ? 0 : ms));
  const show = n => { typed.textContent = chars.slice(0, n).join(''); rest.textContent = chars.slice(n).join(''); };

  function done() {
    timers.forEach(clearTimeout); i = chars.length; show(i);
    all.hidden = true; next.hidden = false; $('#roseLink').hidden = false;
  }
  function type() {
    show(++i);
    if (i >= chars.length) return done();
    const c = chars[i - 1];
    timers.push(setTimeout(type, c === '\n' ? 260 : /[.،:]/.test(c) ? 220 : 38));
  }
  function open() {
    if (started) return; started = true;
    env.classList.add('breaking'); openBtn.disabled = true;
    later(() => { env.classList.add('open'); const r = env.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, 14); }, 500);
    later(() => env.classList.add('slide'), 1400);
    later(() => {
      env.hidden = openBtn.hidden = true; paper.hidden = false; show(0);
      $('#letterFull').textContent = full;
      paper.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
      if (reduceMotion) done(); else later(type, 1500);
    }, 2800);
  }
  env.addEventListener('click', open);
  openBtn.addEventListener('click', open);
  all.addEventListener('click', done);

  return {
    reset() {
      timers.forEach(clearTimeout); timers = []; started = false; i = 0;
      env.className = 'envelope'; env.hidden = openBtn.hidden = false; openBtn.disabled = false;
      paper.hidden = true; all.hidden = false; next.hidden = true;
    }
  };
})();
