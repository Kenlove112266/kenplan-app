// Thai date boxes: every <input type="date"> is shown and typed as วัน/เดือน/ปี (dd/mm/yyyy),
// whatever the Windows regional setting is. The original date input stays in the page (hidden) and
// still holds the value as yyyy-mm-dd, so all existing code that reads .value or listens for change keeps working.
(function () {
  const pad = n => String(n).padStart(2, '0');
  // settings (ตั้งค่า): order dmy / mdy / ymd, year ce (ค.ศ.) / be (พ.ศ.)
  const cfg = { order: 'dmy', era: 'ce' };
  const ORD = { dmy: 'dmy', mdy: 'mdy', ymd: 'ymd' };
  const ord = () => ORD[cfg.order] || 'dmy';
  const y2 = () => /2$/.test(cfg.era), isBE = () => /^be/.test(cfg.era);
  const LEN = () => ord().split('').map(c => c === 'y' ? (y2() ? 2 : 4) : 2);
  const PH = () => ord().split('').map(c => c === 'd' ? 'วว' : c === 'm' ? 'ดด' : (y2() ? 'ปป' : 'ปปปป')).join('/');
  const toTxt = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); if (!m) return ''; let Y = String(+m[1] + (isBE() ? 543 : 0)); if (y2()) Y = Y.slice(-2); const v = { y: Y, m: m[2], d: m[3] }; return ord().split('').map(c => v[c]).join('/'); };
  function parse(txt) {
    const ps = txt.trim().split('/'); if (ps.length !== 3 || !ps.every(x => /^\d+$/.test(x))) return null;
    const v = {}; ord().split('').forEach((c, i) => v[c] = +ps[i]);
    const yl = String(ps[ord().indexOf('y')]).length; if (yl !== (y2() ? 2 : 4)) return null;
    let d = v.d, mo = v.m, y = v.y; if (yl === 2) y += isBE() ? 2500 : 2000; if (y > 2400) y -= 543; // พ.ศ. → ค.ศ. (typed either way)
    const dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
    return y + '-' + pad(mo) + '-' + pad(d);
  }
  const desc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  function wrap(inp) {
    if (inp.dataset.dbx) return inp.__dbx; inp.dataset.dbx = '1';
    const box = document.createElement('span'); box.className = 'dbx';
    const tx = document.createElement('input'); tx.type = 'text'; tx.className = 'dbxt ' + (inp.className || ''); tx.placeholder = PH(); tx.inputMode = 'numeric'; tx.autocomplete = 'off';
    if (inp.style.width) { box.style.width = inp.style.width; } if (inp.disabled) tx.disabled = true; if (inp.readOnly) tx.readOnly = true;
    if (inp.id) tx.setAttribute('aria-labelledby', inp.id);
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'dbxb'; btn.tabIndex = -1; btn.title = 'เลือกจากปฏิทิน';
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
    inp.parentNode.insertBefore(box, inp); box.appendChild(tx); box.appendChild(btn); box.appendChild(inp);
    inp.classList.add('dbxh'); inp.tabIndex = -1;
    const sync = inp.__dbxSync = () => { tx.placeholder = PH(); if (document.activeElement !== tx) tx.value = toTxt(desc.get.call(inp)); };
    Object.defineProperty(inp, 'value', { configurable: true, get() { return desc.get.call(this); }, set(v) { desc.set.call(this, v); sync(); } });
    sync();
    let pending = false;
    const fire = type => inp.dispatchEvent(new Event(type, { bubbles: true }));
    tx.addEventListener('input', e => {
      e.stopPropagation();
      // keep only digits and put the slashes in for the user: 12122026 → 12/12/2026
      const L = LEN(), raw = tx.value, parts = raw.split('/');
      const ok = parts.length <= 3 && parts.every((x, i) => /^\d*$/.test(x) && x.length <= L[i]);
      if (!ok) { const dg = raw.replace(/\D/g, '').slice(0, 8); let o = '', at = 0; for (let i = 0; i < 3 && at < dg.length; i++) { if (i) o += '/'; o += dg.slice(at, at + L[i]); at += L[i]; } tx.value = o; }
      const ps = tx.value.split('/'), li = ps.length - 1;
      if (li < 2 && ps[li].length === L[li] && e.inputType && e.inputType.startsWith('insert')) tx.value += '/';
      const iso = parse(tx.value);
      if (iso && iso !== desc.get.call(inp)) { desc.set.call(inp, iso); pending = true; inp.dataset.dirty = '1'; fire('input'); }
      if (!tx.value && desc.get.call(inp)) { desc.set.call(inp, ''); pending = true; inp.dataset.dirty = '1'; fire('input'); }
      tx.classList.toggle('bad', !!tx.value && !iso && tx.value.length >= 10);
    });
    const commit = () => { if (!pending) return; pending = false; if (inp.dataset.dirty === '1') { inp.dataset.dirty = ''; fire('change'); } };
    tx.addEventListener('change', e => e.stopPropagation());
    tx.addEventListener('keydown', e => { if (e.key === 'Enter') { commit(); } });
    tx.addEventListener('blur', () => { commit(); tx.classList.remove('bad'); setTimeout(sync, 0); });
    // the calendar picker writes straight into the hidden date input
    btn.addEventListener('mousedown', e => e.preventDefault());
    btn.addEventListener('click', () => { if (tx.disabled || tx.readOnly) return; try { inp.showPicker(); } catch (_) { inp.focus(); } });
    btn.addEventListener('click', () => { inp.dataset.picking = '1'; }, true);
    inp.addEventListener('change', () => { pending = false; tx.value = toTxt(desc.get.call(inp)); if (inp.dataset.picking) { delete inp.dataset.picking; tx.focus(); } });
    inp.__dbx = tx; return tx;
  }
  const scan = root => { if (root.querySelectorAll) root.querySelectorAll('input[type=date]:not([data-dbx])').forEach(wrap); };
  const start = () => { scan(document); new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches && n.matches('input[type=date]')) wrap(n); else scan(n); } }).observe(document.body, { childList: true, subtree: true }); };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  const setCfg = c => { Object.assign(cfg, c || {}); document.querySelectorAll('input[data-dbx]').forEach(i => i.__dbxSync && i.__dbxSync()); };
  window.KPDate = { toTxt, parse, wrap, setCfg, cfg };
})();
