/* Hash router: one page, eight scenes, browser Back and Forward work. */
(() => {
  const order = ['tree', 'time', 'home', 'wish', 'meet', 'reasons', 'letter', 'rose'];
  const nav = $('#nav'), menuBtn = $('#menuBtn');
  let current = null, pending;

  const menu = open => { nav.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', open); };
  menuBtn.addEventListener('click', () => menu(!nav.classList.contains('open')));
  document.addEventListener('click', e => { if (!nav.contains(e.target) || e.target.closest('a')) menu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });

  function swap(id, first) {
    const prev = current && document.getElementById(current);
    if (current === 'tree') Tree.stop();
    if (current === 'rose') Rose.stop();
    if (current === 'letter') Letter.reset();
    Gifts.close();
    if (prev) { prev.hidden = true; prev.classList.remove('leave', 'enter'); }
    current = id;
    const next = document.getElementById(id);
    next.hidden = false; next.classList.add('enter');
    nav.hidden = id === 'tree' || id === 'time';
    document.querySelectorAll('#menu a').forEach(a => a.hash === '#' + id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    scrollTo(0, 0);
    if (id === 'tree') Tree.play(() => { if (current === 'tree') location.replace('#time'); });
    if (id === 'rose') Rose.play();
    if (!first) next.querySelector('h1')?.focus({ preventScroll: true });
  }

  function route() {
    const hash = location.hash.slice(1);
    if (hash === 'main') return;
    const id = order.includes(hash) ? hash : 'tree';
    clearTimeout(pending); menu(false);
    if (id === current) return document.getElementById(id).classList.remove('leave');
    if (!current) return swap(id, true);
    document.getElementById(current).classList.add('leave');
    pending = setTimeout(() => swap(id), reduceMotion ? 0 : 420);
  }

  /* A fresh visit always begins with the tree. */
  history.replaceState(null, '', location.pathname + location.search);
  addEventListener('hashchange', route);
  addEventListener('popstate', route);
  route();
})();
