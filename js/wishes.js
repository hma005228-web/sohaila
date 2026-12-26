/* Scene 4: send the wish to the form service. Success is shown only after the server confirms. */
(() => {
  const ENDPOINT = 'https://formspree.io/f/xaejlvln';
  const form = $('#wishForm'), text = $('#wishText'), btn = $('#sendBtn'), status = $('#wishStatus'), done = $('#wishDone');
  let sending = false;
  const store = v => { try { v ? localStorage.setItem('wishDraft', v) : localStorage.removeItem('wishDraft'); } catch (e) {} };
  try { text.value = localStorage.getItem('wishDraft') || ''; } catch (e) {}

  text.addEventListener('input', () => { text.removeAttribute('aria-invalid'); status.textContent = ''; store(text.value); });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (sending) return;
    const wish = text.value.trim();
    if (!wish) {
      status.textContent = 'Write your wish first, then press Send.';
      text.setAttribute('aria-invalid', 'true'); text.focus(); return;
    }
    if (navigator.onLine === false) { status.textContent = 'You’re offline. Connect to the internet and press Send again.'; return; }

    sending = true; btn.disabled = true; text.readOnly = true; btn.textContent = 'Sending…'; status.textContent = '';
    const data = new FormData();
    data.append('wish', wish);
    data.append('_subject', 'A New Christmas Wish ❤️');
    data.append('source', 'Christmas gift website (Sohaila)');
    data.append('_gotcha', form.elements._gotcha.value);
    const abort = new AbortController(), timeout = setTimeout(() => abort.abort(), 20000);
    try {
      const res = await fetch(ENDPOINT, { method: 'POST', body: data, headers: { Accept: 'application/json' }, signal: abort.signal });
      const body = await res.json().catch(() => null);
      if (!res.ok || body?.ok === false) throw new Error(res.status === 429 ? 'busy' : 'server');
      form.reset(); store('');
      form.hidden = true; done.hidden = false; done.focus({ preventScroll: true });
      const r = done.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 3, 30);
    } catch (err) {
      status.textContent = err.message === 'busy' ? 'Too many tries at once. Wait a minute, then press Send again.'
        : err.message === 'server' ? 'Your wish wasn’t sent. It’s still written here, so try again in a moment.'
        : 'No connection to the wishing star. Check your internet and press Send again.';
    } finally {
      clearTimeout(timeout); sending = false; btn.disabled = false; text.readOnly = false; btn.textContent = 'Send ✨';
    }
  });

  $('#again').addEventListener('click', () => { done.hidden = true; form.hidden = false; status.textContent = ''; text.focus(); });

  /* snow inside the globe */
  const c = $('#globeSnow'), g = c.getContext('2d');
  const flakes = Array.from({ length: 70 }, () => ({ x: Math.random() * 300, y: Math.random() * 300, r: 1 + Math.random() * 2.5, v: .3 + Math.random() * .7 }));
  (function snow() {
    if (!$('#wish').hidden) {
      g.clearRect(0, 0, 300, 300); g.fillStyle = '#fff';
      for (const f of flakes) { f.y = (f.y + f.v) % 300; g.beginPath(); g.arc(f.x + Math.sin(f.y / 30) * 6, f.y, f.r, 0, 7); g.fill(); }
    }
    if (!reduceMotion) requestAnimationFrame(snow);
  })();
})();
