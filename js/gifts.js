/* Scene 3: four CSS-3D gift boxes and the message popup. */
const Gifts = (() => {
  const looks = [
    { c: '#b5213f', r: '#f5c35c', r2: '#a8741f', e: '♥', deco: 'radial-gradient(#ffffff22 2px,transparent 3px)', size: '22px 22px', name: 'red' },
    { c: '#6b35ad', r: '#ff86b6', r2: '#b93f75', e: '❄', deco: 'repeating-linear-gradient(45deg,#ffffff18 0 4px,transparent 4px 16px)', size: 'auto', name: 'purple' },
    { c: '#1f6a4b', r: '#e8b552', r2: '#9a6d1e', e: '▲', deco: 'repeating-linear-gradient(0deg,#ffffff14 0 8px,transparent 8px 20px)', size: 'auto', name: 'green' },
    { c: '#d9d0e8', r: '#d99a3d', r2: '#96611c', e: '★', deco: 'radial-gradient(#b5213f55 3px,transparent 4px)', size: '26px 26px', name: 'silver' }
  ];
  const holder = $('#gifts'), modal = $('#modal');
  let current = null, busy = false, timer;
  const bow = '<svg class="bow" viewBox="0 0 120 60" aria-hidden="true"><path d="M60 52C40 8 6 2 8 26s30 30 52 26zM60 52C80 8 114 2 112 26S82 56 60 52z"/><path d="M50 44h20v16H50z"/></svg>';

  CONTENT.gifts.forEach((gift, i) => {
    const l = looks[i % 4], b = document.createElement('button');
    b.type = 'button'; b.className = `gift g${i % 4}`;
    b.setAttribute('aria-label', `Open the ${l.name} gift`);
    b.style.cssText = `--c:${l.c};--r:${l.r};--r2:${l.r2};--deco:${l.deco}`;
    const faces = ['front', 'back', 'left', 'right'].map(f => `<span class="face f-${f}" style="background-size:${l.size}">${f === 'front' ? `<span class="emblem">${l.e}</span>` : ''}</span>`).join('');
    b.innerHTML = `<span class="ground"></span><span class="box">${faces}<span class="inside"></span><span class="lid"><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i><span class="top"></span>${bow}</span></span><span class="glow"></span>`;
    b.addEventListener('click', () => open(b, gift));
    holder.append(b);
  });

  function open(btn, gift) {
    if (busy) return;
    busy = true; current = btn; btn.classList.add('opening');
    timer = setTimeout(() => {
      const r = btn.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height * .4);
      timer = setTimeout(() => {
        $('#modalTitle').textContent = gift.title;
        $('#modalText').textContent = gift.message;
        modal.hidden = false; document.body.style.overflow = 'hidden';
        $('#main').inert = true; $('#nav').inert = true;
        $('#modalText').scrollTop = 0; $('#modalClose').focus();
      }, reduceMotion ? 0 : 700);
    }, reduceMotion ? 0 : 1000);
  }

  function close() {
    clearTimeout(timer);
    const was = current, shown = !modal.hidden;
    modal.hidden = true; document.body.style.overflow = '';
    $('#main').inert = false; $('#nav').inert = false;
    was?.classList.remove('opening'); busy = false; current = null;
    if (shown) was?.focus({ preventScroll: true });
  }

  $('#modalClose').addEventListener('click', close);
  modal.addEventListener('click', e => { if (e.target === modal) close(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  return { close };
})();
