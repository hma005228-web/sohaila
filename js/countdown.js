/* Scene 2: time elapsed since ourStartDate, updated every second. */
function elapsed(fromMs, nowMs) {
  const s = Math.max(0, Math.floor((nowMs - fromMs) / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor(s / 3600) % 24, minutes: Math.floor(s / 60) % 60, seconds: s % 60 };
}
(() => {
  const from = Date.parse(ourStartDate);
  const out = { days: $('#cDays'), hours: $('#cHours'), minutes: $('#cMinutes'), seconds: $('#cSeconds') };
  if (Number.isNaN(from)) { Object.values(out).forEach(e => e.textContent = '–'); return; }
  function tick() {
    const t = elapsed(from, Date.now());
    for (const k in out) out[k].textContent = k === 'days' ? t[k] : String(t[k]).padStart(2, '0');
    setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
  }
  tick();
})();
