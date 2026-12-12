// Thai date boxes: every <input type="date"> is shown and typed as วัน/เดือน/ปี (dd/mm/yyyy),
// whatever the Windows regional setting is. The original date input stays in the page (hidden) and
// still holds the value as yyyy-mm-dd, so all existing code that reads .value or listens for change keeps working.
(function () {
  const pad = n => String(n).padStart(2, '0');
  const toTxt = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; };
  function parse(txt) {
    const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(txt.trim()); if (!m) return null;
    let d = +m[1], mo = +m[2], y = +m[3]; if (y > 2400) y -= 543; // พ.ศ. → ค.ศ.
    const dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
    return y + '-' + pad(mo) + '-' + pad(d);
  }
  const desc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  function wrap(inp) {
    if (inp.dataset.dbx) return inp.__dbx; inp.dataset.dbx = '1';
    const box = document.createElement('span'); box.className = 'dbx';
    const tx = document.createElement('input'); tx.type = 'text'; tx.className = 'dbxt ' + (inp.className || ''); tx.placeholder = 'วว/ดด/ปปปป'; tx.inputMode = 'numeric'; tx.autocomplete = 'off';
    if (inp.style.width) { box.style.width = inp.style.width; } if (inp.disabled) tx.disabled = true; if (inp.readOnly) tx.readOnly = true;
    if (inp.id) tx.setAttribute('aria-labelledby', inp.id);
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'dbxb'; btn.tabIndex = -1; btn.title = 'เลือกจากปฏิทิน';
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
    inp.parentNode.insertBefore(box, inp); box.appendChild(tx); box.appendChild(btn); box.appendChild(inp);
    inp.classList.add('dbxh'); inp.tabIndex = -1;
    const sync = () => { if (document.activeElement !== tx) tx.value = toTxt(desc.get.call(inp)); };
    Object.defineProperty(inp, 'value', { configurable: true, get() { return desc.get.call(this); }, set(v) { desc.set.call(this, v); sync(); } });
    sync();
    let pending = false;
    const fire = type => inp.dispatchEvent(new Event(type, { bubbles: true }));
    tx.addEventListener('input', e => {
      e.stopPropagation();
      // keep only digits and put the slashes in for the user: 12122026 → 12/12/2026
      const raw = tx.value, dg = raw.replace(/\D/g, '').slice(0, 8);
      if (/^\d{1,2}\/\d{0,2}(\/\d{0,4})?$/.test(raw) && raw.length <= 10) { /* already formatted while typing */ }
      else { let o = dg.slice(0, 2); if (dg.length > 2) o += '/' + dg.slice(2, 4); if (dg.length > 4) o += '/' + dg.slice(4); tx.value = o; }
      if (/^\d{2}$/.test(tx.value) || /^\d{1,2}\/\d{2}$/.test(tx.value)) { if (e.inputType && e.inputType.startsWith('insert')) tx.value += '/'; }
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
  window.KPDate = { toTxt, parse, wrap };
})();
