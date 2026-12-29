/* KenPlan UI */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (v, d = 0) => (v == null || v === '' || isNaN(v)) ? '' : Number(v).toLocaleString('th-TH', { minimumFractionDigits: d, maximumFractionDigits: d });
  const api = window.api || {
    startup: async () => null, recent: async () => [], open: async () => null, openPath: async () => null,
    save: async o => { toast('โหมดทดสอบ: ไม่ได้บันทึกไฟล์'); return null; }, pdf: async () => null,
    confirmClose: async () => 'closed', forceClose: async () => { }, title: async t => { document.title = t; }, version: async () => '1.0.0',
    toggleFull: async () => { }, devtools: async () => { }, onCloseRequest: () => { }, onOpenFile: () => { }
  };

  // ---------- icons ----------
  const I = {
    plus: '<path d="M12 5v14M5 12h14"/>', ms: '<path d="M12 3l7 9-7 9-7-9z"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
    unlink: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7"/><path d="M4 4l16 16"/>',
    filter: '<path d="M4 5h16l-6 8v6l-4-2v-4z"/>', tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>',
    wbs: '<path d="M4 6h10M4 12h16M8 18h12"/><circle cx="17" cy="6" r="1"/>', collapse: '<path d="M8 4l4 4 4-4M8 20l4-4 4 4"/>', expand: '<path d="M8 8l4-4 4 4M8 16l4 4 4-4"/>',
    cols: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    zin: '<circle cx="11" cy="11" r="7"/><path d="M8 11h6M11 8v6M20 20l-4-4"/>', zout: '<circle cx="11" cy="11" r="7"/><path d="M8 11h6M20 20l-4-4"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>', dl: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    ind: '<path d="M4 6h16M10 12h10M10 18h10M4 10l3 3-3 3"/>', out: '<path d="M4 6h16M10 12h10M10 18h10M7 10l-3 3 3 3"/>', up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    dash: '<rect x="3" y="3" width="7" height="8" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="15" width="7" height="6" rx="1.5"/>',
    act: '<path d="M4 6h9M7 12h11M5 18h8"/>', tree: '<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M6 16v-4h12v4"/>',
    cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>', base: '<path d="M4 7l8-4 8 4-8 4z"/><path d="M4 12l8 4 8-4M4 17l8 4 8-4"/>',
    res: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0113 0"/><path d="M16 4.5a3.5 3.5 0 010 7M18 14a6 6 0 013.5 6"/>', evm: '<path d="M3 20l6-7 4 4 8-10"/><path d="M15 7h6v6"/>',
    chk: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>', risk: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
    whatif: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="12" cy="19" r="2.5"/><path d="M6 8.5v2a3 3 0 003 3h6a3 3 0 003-3v-2M12 13.5v3"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    folder: '<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>', chevD: '<path d="M6 9l6 6 6-6"/>', chevR: '<path d="M9 6l6 6-6 6"/>',
    file: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5"/>', pin: '<path d="M9 3h6l-1 6 3 3H7l3-3z"/><path d="M12 12v9"/>', split: '<path d="M3 12h6M15 12h6M12 4v16"/><rect x="3" y="9" width="6" height="6" rx="1"/><rect x="15" y="9" width="6" height="6" rx="1"/>',
    net: '<rect x="2" y="9" width="6" height="6" rx="1"/><rect x="16" y="3" width="6" height="6" rx="1"/><rect x="16" y="15" width="6" height="6" rx="1"/><path d="M8 12h4M12 6v12M12 6h4M12 18h4"/>', calv: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 13h3M13 13h3M8 17h3"/>',
    usage: '<path d="M3 4h18v16H3z"/><path d="M3 9h18M9 4v16M15 4v16"/>', team: '<circle cx="7" cy="7" r="3"/><circle cx="17" cy="7" r="3"/><path d="M2 19h10M12 15h10M2 15h6"/>', report: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 17v-4M12 17v-7M15 17v-2"/>',
    dice: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.3"/><circle cx="16" cy="16" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="16" cy="8" r="1.3"/><circle cx="8" cy="16" r="1.3"/>', compare: '<path d="M8 3v18M16 3v18M3 8h5M16 16h5M3 16h5M16 8h5"/>', codes: '<path d="M4 7h16M4 12h10M4 17h6"/><circle cx="18" cy="16" r="3"/>',
    master: '<path d="M3 5h7M6 10h9M9 15h6"/><path d="M3 21c5-1 9-6 18-17" stroke-dasharray="0"/>', board: '<rect x="3" y="4" width="5" height="16" rx="1.2"/><rect x="10" y="4" width="5" height="11" rx="1.2"/><rect x="17" y="4" width="4" height="7" rx="1.2"/>', money: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9v6M18 9v6"/>', home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    look: '<circle cx="7" cy="14" r="4"/><circle cx="17" cy="14" r="4"/><path d="M11 14h2M5 10l2-6h2M19 10l-2-6h-2"/>', site: '<path d="M4 17h16M6 17a6 6 0 0112 0M12 6v5M9 11V8.5M15 11V8.5"/><path d="M3 20h18"/>', cart: '<path d="M3 4h2l2.4 11h10.8L21 8H6.3"/><circle cx="9" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>', cash: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 9v.01M18 15v.01"/>', clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
    present: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M12 16v4M8 20h8M10 8l4 2-4 2z"/>',
    print: '<path d="M6 9V3h12v6M6 18H4v-7h16v7h-2"/><rect x="6" y="14" width="12" height="7"/>', save: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>'
  };
  const ic = (n, cls) => '<svg viewBox="0 0 24 24"' + (cls ? ' class="' + cls + '"' : '') + '>' + (I[n] || '') + '</svg>';

  // ---------- state ----------
  let P = null, filePath = null, dirty = false, lastCalc = 0;
  const undoS = [], redoS = [];
  let sel = null; const multi = new Set();
  let view = 'act', wbsOnly = false, filter = 'all', search = '', detailTab = 0;
  const ZOOMS = [{ px: 34, u: 'day', t: 'วัน' }, { px: 15, u: 'week', t: 'สัปดาห์' }, { px: 6, u: 'month', t: 'เดือน' }, { px: 2.4, u: 'quarter', t: 'ไตรมาส' }, { px: 1, u: 'year', t: 'ปี' }];
  const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('kenplan.' + k)); localStorage.setItem('kenplan.' + k, JSON.stringify(v)); } catch { return null; } };
  const UI = Object.assign({ zoom: 1, showBL: true, showLinks: true, showLabels: true, showCritical: true, tblW: 760, detH: 210, theme: 'dark', dfmt: 'th', cols: null, colW: {} }, LS('ui') || {});
  const saveUI = () => LS('ui', UI);
  const COLS = [
    { k: 'id', t: '#', w: 38, r: 1 }, { k: 'ind', t: 'ⓘ', w: 40 }, { k: 'mode', t: 'โหมด', w: 70 }, { k: 'code', t: 'รหัส', w: 78 }, { k: 'name', t: 'ชื่องาน', w: 250 }, { k: 'dur', t: 'ระยะเวลา', w: 64, r: 1 }, { k: 'rem', t: 'คงเหลือ', w: 60, r: 1 },
    { k: 'pct', t: '%', w: 84 }, { k: 'start', t: 'เริ่ม', w: 88 }, { k: 'finish', t: 'เสร็จ', w: 88 }, { k: 'tf', t: 'Total Float', w: 62, r: 1 }, { k: 'ff', t: 'Free Float', w: 62, r: 1 },
    { k: 'pred', t: 'งานก่อนหน้า', w: 150 }, { k: 'succ', t: 'งานถัดไป', w: 130 }, { k: 'cons', t: 'ข้อจำกัด', w: 110 }, { k: 'bls', t: 'BL เริ่ม', w: 88 }, { k: 'blf', t: 'BL เสร็จ', w: 88 },
    { k: 'var', t: 'ส่วนต่าง BL', w: 70, r: 1 }, { k: 'as', t: 'เริ่มจริง', w: 88 }, { k: 'af', t: 'เสร็จจริง', w: 88 }, { k: 'dl', t: 'Deadline', w: 88 }, { k: 'cal', t: 'ปฏิทิน', w: 100 }, { k: 'owner', t: 'ผู้รับผิดชอบ', w: 110 }, { k: 'res', t: 'ทรัพยากร', w: 150 }, { k: 'cost', t: 'งบประมาณ', w: 96, r: 1 }
  ];
  if (!UI.cols) UI.cols = ['ind', 'code', 'name', 'dur', 'rem', 'pct', 'start', 'finish', 'tf', 'pred'];
  if (UI.blNo == null) UI.blNo = 0;
  const colW = c => UI.colW[c.k] || c.w;
  const allCols = () => COLS.concat((P && P.codes || []).map(c => ({ k: 'code:' + c.id, t: c.name, w: 100 })), (P && P.fields || []).map(f => ({ k: 'cf:' + f.key, t: f.name, w: f.type === 'flag' ? 60 : 110, r: f.type === 'number' })));
  const visCols = () => { const a = allCols(); return UI.cols.map(k => a.find(c => c.k === k)).filter(Boolean); };
  const blOf = (t, n) => { n = n == null ? (UI.blNo || 0) : n; if (!n) return { s: t.blStart, f: t.blFinish, d: t.blDur }; const b = (t.bl || {})[n]; return b ? { s: b.s, f: b.f, d: b.d } : { s: '', f: '', d: null }; };
  const calName = id => !id ? (P.calendar.name || 'มาตรฐาน') : ((P.calendars || []).find(c => c.id === id) || {}).name || id;
  function fieldVal(t, f) { const v = f.type === 'formula' ? KP.evalField(P, t, f) : (t.cf || {})[f.key]; if (v == null || v === '') return ''; if (f.type === 'flag') return v ? 'ใช่' : 'ไม่'; if (f.type === 'date') return FD(v); if (f.type === 'number' || typeof v === 'number') return num(v, Number.isInteger(+v) ? 0 : 2); return String(v); }
  const CONS = { ASAP: 'เร็วที่สุด (ASAP)', ALAP: 'ช้าที่สุด (ALAP)', SNET: 'เริ่มไม่ก่อน (SNET)', SNLT: 'เริ่มไม่หลัง (SNLT)', FNET: 'เสร็จไม่ก่อน (FNET)', FNLT: 'เสร็จไม่หลัง (FNLT)', MSO: 'ต้องเริ่มวันที่ (MSO)', MFO: 'ต้องเสร็จวันที่ (MFO)' };
  const LT = { FS: 'เสร็จ→เริ่ม (FS)', SS: 'เริ่ม→เริ่ม (SS)', FF: 'เสร็จ→เสร็จ (FF)', SF: 'เริ่ม→เสร็จ (SF)' };
  const F = n => KP.fmt(n, UI.dfmt);
  if (window.KPDate) KPDate.setCfg({ order: UI.dinOrder || 'dmy', era: UI.dinEra || 'ce' });
  const FD = s => s ? F(KP.dn(s)) : '';

  // ---------- helpers ----------
  function toast(m, ms = 2400) { const t = $('#toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(toast.h); toast.h = setTimeout(() => t.style.display = 'none', ms); }
  function modal(title, html, btns) {
    return new Promise(res => {
      $('#mTitle').textContent = title; $('#mBody').innerHTML = html; const b = $('#mBtns'); b.innerHTML = '';
      (btns || [{ t: 'ตกลง', v: true, pri: 1 }]).forEach(o => { const e = document.createElement('button'); e.className = 'btn' + (o.pri ? ' pri' : '') + (o.dang ? ' dang' : ''); e.textContent = o.t; e.onclick = () => { const vals = {}; $('#mBody').querySelectorAll('[name]').forEach(i => vals[i.name] = i.type === 'checkbox' ? i.checked : i.value); $('#modal').classList.remove('on'); res(o.v === undefined ? null : (o.v === 'form' ? vals : o.v)); }; b.appendChild(e); });
      $('#modal').classList.add('on');
      const f = $('#mBody').querySelector('input,select'); if (f) setTimeout(() => f.focus(), 30);
    });
  }
  // ---- universal preview before saving/exporting/uploading ----
  function preview(title, content, opt) {
    opt = opt || {};
    return new Promise(res => {
      let el = $('#pv'); if (!el) { el = document.createElement('div'); el.id = 'pv'; document.body.appendChild(el); }
      el.innerHTML = '<div class="pvbox"><div class="pvhead"><div><h3>' + esc(title) + '</h3>' + (opt.info ? '<div class="mut" style="font-size:12.5px">' + opt.info + '</div>' : '') + '</div><span style="flex:1"></span>' +
        (opt.zoom ? '<button class="btn" data-z="-1">−</button><span id="pvz" class="mut" style="min-width:52px;text-align:center"></span><button class="btn" data-z="1">+</button><button class="btn" data-z="0">พอดีจอ</button>' : '') +
        '</div><div class="pvbody' + (opt.paper ? ' paper' : '') + '"><div class="pvin"></div></div><div class="pvfoot"><span class="mut">ตรวจตัวอย่างให้เรียบร้อยก่อนกดยืนยัน</span><span style="flex:1"></span><button class="btn" data-a="0">ยกเลิก</button><button class="btn pri" data-a="1">' + esc(opt.ok || 'ยืนยัน') + '</button></div></div>';
      const inn = el.querySelector('.pvin');
      if (typeof content === 'string') inn.innerHTML = content; else inn.appendChild(content);
      el.style.display = 'flex';
      let z = 1; const body = el.querySelector('.pvbody');
      const fit = () => { if (!opt.zoom) return; const w = opt.zoom; z = Math.max(.15, Math.min(2, (body.clientWidth - 48) / w)); apply(); };
      const apply = () => { inn.style.zoom = z; const t = el.querySelector('#pvz'); if (t) t.textContent = Math.round(z * 100) + '%'; };
      setTimeout(fit, 0);
      const done = v => { el.style.display = 'none'; el.innerHTML = ''; document.removeEventListener('keydown', key, true); res(v); };
      const key = e => { if (e.key === 'Escape') { e.stopPropagation(); done(false); } };
      document.addEventListener('keydown', key, true);
      el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.a != null) done(b.dataset.a === '1'); if (b.dataset.z != null) { if (b.dataset.z === '0') fit(); else { z = Math.max(.15, Math.min(3, z * (b.dataset.z === '1' ? 1.25 : .8))); apply(); } } };
    });
  }
  const tableHTML = (rows, max) => '<table class="pvt">' + rows.slice(0, max || 200).map((r, i) => '<tr>' + r.map(c => (i ? '<td>' : '<th>') + esc(c) + (i ? '</td>' : '</th>')).join('') + '</tr>').join('') + '</table>' + (rows.length > (max || 200) ? '<p class="mut">… แสดง ' + (max || 200) + ' จาก ' + rows.length + ' แถว</p>' : '');
  const confirmBox = (t, m) => modal(t, '<p>' + m + '</p>', [{ t: 'ยกเลิก', v: false }, { t: 'ตกลง', v: true, pri: 1 }]);
  const byUid = uid => P.tasks.find(t => t.uid === uid);
  const idxOf = uid => P.tasks.findIndex(t => t.uid === uid);
  const selTask = () => sel != null ? byUid(sel) : null;
  function snapshot() { return KPIO.toNative(P); }
  function pushUndo() { undoS.push(snapshot()); if (undoS.length > 150) undoS.shift(); redoS.length = 0; }
  function change(fn, opt) {
    pushUndo();
    const r = fn();
    if (r === false) { undoS.pop(); return; }
    recalc();
    if (P._r.cycle) { P = keepMedia(undoS.pop()); recalc(); toast('ไม่สามารถเชื่อมได้: เกิดความสัมพันธ์วนซ้ำ (loop)'); }
    setDirty(true); renderAll();
  }
  function keepMedia(txt) { const m = P && P._media; const q = KPIO.fromNative(txt); if (m) q._media = m; return q; }
  function undo() { if (!undoS.length) return; redoS.push(snapshot()); P = keepMedia(undoS.pop()); recalc(); setDirty(true); renderAll(); }
  function redo() { if (!redoS.length) return; undoS.push(snapshot()); P = keepMedia(redoS.pop()); recalc(); setDirty(true); renderAll(); }
  function recalc() { const t0 = performance.now(); KP.schedule(P); lastCalc = performance.now() - t0; }
  function setDirty(v) {
    dirty = v; if (P && P._r) renderStatus(); api.title((dirty ? '● ' : '') + (P.name || 'KenPlan') + (filePath ? ' — ' + filePath.split(/[\\/]/).pop() : '') + ' — KenPlan');
    clearTimeout(setDirty.h); setDirty.h = setTimeout(() => LS('draft', { path: filePath, data: snapshot(), dirty }), 600);
  }

  // ---------- visible rows ----------
  let rows = []; // array of task indices
  function matchFilter(t) {
    if (filter === 'crit' && !t._crit) return false;
    if (filter === 'open' && +t.pct >= 100) return false;
    if (filter === 'prog' && !(+t.pct > 0 && +t.pct < 100)) return false;
    if (filter === 'ms' && !t._ms) return false;
    if (filter === 'late' && !(t.blFinish && t._ef > KP.dn(t.blFinish))) return false;
    if (filter === 'neg' && !(t._tf < 0)) return false;
    if (filter === 'late2' && !t._late) return false;
    if (filter === 'manual' && !t.manual) return false;
    if (filter.startsWith('x:')) { const cf = (P.settings.filters || [])[+filter.slice(2)]; if (cf && !customMatch(t, cf)) return false; }
    if (search) { const s = search.toLowerCase(); if (!((t.code || '').toLowerCase().includes(s) || (t.name || '').toLowerCase().includes(s) || (t.owner || '').toLowerCase().includes(s))) return false; }
    return true;
  }
  let groupHeads = [];
  const GROUPS = () => [['', 'ไม่จัดกลุ่ม'], ['lvl1', 'WBS ระดับ 1'], ['status', 'สถานะงาน'], ['crit', 'วิกฤต / ไม่วิกฤต'], ['owner', 'ผู้รับผิดชอบ'], ['cal', 'ปฏิทิน'], ['res', 'ทรัพยากร'], ...(P.codes || []).map(c => ['code:' + c.id, 'รหัส: ' + c.name]), ...(P.fields || []).filter(f => f.type !== 'number').map(f => ['cf:' + f.key, 'ฟิลด์: ' + f.name])];
  function groupKey(t, i) {
    const g = UI.groupBy;
    if (g === 'status') return +t.pct >= 100 ? '3 เสร็จแล้ว' : +t.pct > 0 ? '2 กำลังดำเนินการ' : '1 ยังไม่เริ่ม';
    if (g === 'crit') return t._crit ? '1 งานวิกฤต' : '2 ไม่วิกฤต';
    if (g === 'owner') return t.owner || '(ไม่ระบุ)';
    if (g === 'cal') return calName(t.cal);
    if (g === 'res') { const r = (t.res || [])[0]; const rr = r && P.resources.find(x => x.uid === r.r); return rr ? rr.name : '(ไม่มีทรัพยากร)'; }
    if (g === 'lvl1') { let j = i; while (j > 0 && P.tasks[j].level > 1) j--; return P.tasks[j].level === 1 && P.tasks[j]._sum ? String(j).padStart(5, '0') + '|' + P.tasks[j].name : '(ไม่มี WBS)'; }
    if (g.startsWith('code:')) return (t.codes || {})[g.slice(5)] || '(ไม่ระบุ)';
    if (g.startsWith('cf:')) { const f = (P.fields || []).find(x => x.key === g.slice(3)); return (f ? fieldVal(t, f) : '') || '(ว่าง)'; }
    return '';
  }
  function codeColor(g, key) { if (!g.startsWith('code:')) return ''; const c = (P.codes || []).find(x => x.id === g.slice(5)); const v = c && c.values.find(z => z.v === key); return (v && v.color) || ''; }
  function customMatch(t, cf) {
    const get = KP.fieldGetter(P, t);
    const res = (cf.rules || []).map(r => {
      let v = get(r.f); let x = r.v;
      if (typeof v === 'number' && v > 3000 && /^\d{4}-\d{2}-\d{2}$/.test(x)) x = KP.dn(x);
      else if (typeof v === 'number' && x !== '' && !isNaN(x)) x = +x;
      const sv = String(v ?? '').toLowerCase(), sx = String(x ?? '').toLowerCase();
      switch (r.op) { case '=': return v == x || sv === sx; case '<>': return !(v == x || sv === sx); case '>': return v > x; case '<': return v < x; case '>=': return v >= x; case '<=': return v <= x; case 'contains': return sv.includes(sx); case 'not': return !sv.includes(sx); }
      return true;
    });
    return cf.mode === 'or' ? res.some(Boolean) : res.every(Boolean);
  }
  function computeRows() {
    const T = P.tasks; rows = []; groupHeads = [];
    const filtering = filter !== 'all' || !!search;
    if (UI.groupBy) {
      const map = new Map();
      T.forEach((t, i) => { if (t._sum || !matchFilter(t)) return; const k = groupKey(t, i); if (!map.has(k)) map.set(k, []); map.get(k).push(i); });
      UI.gcoll = UI.gcoll || {};
      [...map.keys()].sort((a, b) => a.localeCompare(b, 'th', { numeric: true })).forEach(k => {
        const list = map.get(k); let es = Infinity, ef = -Infinity, w = 0, wp = 0;
        for (const i of list) { const t = T[i]; es = Math.min(es, t._es); ef = Math.max(ef, t._ef); const dw = Math.max(1, t._d); w += dw; wp += dw * (+t.pct || 0); }
        const label = k.replace(/^\d+[ |]/, '').replace(/^\d{5}\|/, '');
        groupHeads.push({ key: k, label, n: list.length, es, ef, pct: w ? wp / w : 0, color: codeColor(UI.groupBy, k), crit: list.some(i => T[i]._crit) });
        rows.push(-groupHeads.length);
        if (!UI.gcoll[UI.groupBy + '|' + k]) rows.push(...list);
      });
      return;
    }
    const keep = new Array(T.length).fill(!filtering);
    if (filtering) {
      for (let i = 0; i < T.length; i++) if (!T[i]._sum && matchFilter(T[i])) {
        keep[i] = true; let lv = T[i].level;
        for (let j = i - 1; j >= 0 && lv > 1; j--) if (T[j].level < lv) { keep[j] = true; lv = T[j].level; }
      }
    }
    let hideBelow = 99;
    for (let i = 0; i < T.length; i++) {
      const t = T[i];
      if (t.level > hideBelow) continue; hideBelow = 99;
      if (wbsOnly && !t._sum) continue;
      if (!keep[i]) continue;
      rows.push(i);
      if (t._sum && t.collapsed && !filtering) hideBelow = t.level;
    }
  }

  // ---------- layout / chrome ----------
  const SIDE = [
    ['', [['dash', 'ภาพรวม', 'dash'], ['act', 'กิจกรรม', 'act'], ['master', 'Master Schedule', 'master'], ['wbs', 'WBS', 'tree'], ['board', 'Task Board', 'board'], ['net', 'Network', 'net'], ['calv', 'ปฏิทินงาน', 'calv']]],
    ['วางแผน', [['cal', 'ปฏิทิน', 'cal'], ['look', 'Look Ahead', 'look'], ['tw', 'แผน 3 สัปดาห์', 'cal'], ['base', 'Baseline', 'base'], ['codes', 'รหัส/ฟิลด์', 'codes']]],
    ['ทรัพยากร', [['res', 'ทรัพยากร', 'res'], ['tusage', 'Task Usage', 'usage'], ['rusage', 'Res. Usage', 'usage'], ['team', 'Team Planner', 'team'], ['evm', 'ต้นทุน/EVM', 'evm'], ['fin', 'การเงิน/เบิกงวด', 'money']]],
    ['หน้างาน & ต้นทุน', [['site', 'บันทึกหน้างาน', 'site'], ['cost', 'รายจ่าย / วัสดุ', 'cart'], ['cash', 'Cash Flow / EVM', 'cash'], ['delay', 'ล่าช้า / EOT / ค่าปรับ', 'clock']]],
    ['วิเคราะห์', [['chk', 'ตรวจแผน', 'chk'], ['risk', 'ความเสี่ยง', 'risk'], ['whatif', 'What-if', 'whatif'], ['mc', 'Monte Carlo', 'dice'], ['cmp', 'เปรียบเทียบ', 'compare']]],
    ['', [['rep', 'รายงาน', 'report'], ['set', 'ตั้งค่า', 'gear'], ['proj', 'โครงการ', 'folder']]]
  ];
  function renderSide() {
    $('#side').innerHTML = SIDE.map(([g, items]) => (g ? '<div class="grp">' + g + '</div>' : '') + items.map(([k, t, i]) => '<button data-v="' + k + '" class="' + ((k === view || (k === 'wbs' && view === 'act' && wbsOnly) ) && !(k === 'act' && wbsOnly) ? 'on' : '') + '">' + ic(i) + t + '</button>').join('')).join('');
  }
  $('#side').addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(b.dataset.v); });
  function go(v) {
    if (v === 'wbs') { view = 'act'; wbsOnly = true; } else { view = v; if (v === 'act') wbsOnly = false; }
    $('#v-act').classList.toggle('on', view === 'act'); $('#v-other').classList.toggle('on', view !== 'act');
    renderSide(); renderAll();
  }

  function renderToolbar() {
    const z = ZOOMS[UI.zoom];
    const fl = filter.startsWith('x:') ? ((P.settings.filters || [])[+filter.slice(2)] || { name: 'ตัวกรอง' }).name : { all: 'ทุกงาน', crit: 'งานวิกฤต', open: 'ยังไม่เสร็จ', prog: 'กำลังดำเนินการ', ms: 'Milestone', late: 'ช้ากว่า Baseline', neg: 'Float ติดลบ', late2: 'เลย Deadline', manual: 'งาน Manual' }[filter];
    $('#tb').innerHTML =
      '<button class="tbb pri" data-c="add">' + ic('plus') + 'เพิ่มงาน</button>' +
      '<button class="tbb" data-c="addms" title="เพิ่ม Milestone">' + ic('ms') + '</button>' +
      '<button class="tbb" data-c="del" title="ลบ (Delete)">' + ic('trash') + '</button><span class="sep"></span>' +
      '<button class="tbb" data-c="out" title="เยื้องออก (Alt+Shift+←)">' + ic('out') + '</button>' +
      '<button class="tbb" data-c="ind" title="เยื้องเข้า (Alt+Shift+→)">' + ic('ind') + '</button>' +
      '<button class="tbb" data-c="mup" title="เลื่อนขึ้น (Ctrl+↑)">' + ic('up') + '</button>' +
      '<button class="tbb" data-c="mdown" title="เลื่อนลง (Ctrl+↓)">' + ic('down') + '</button><span class="sep"></span>' +
      '<button class="tbb" data-c="manual" title="สลับ Manual / อัตโนมัติ">' + ic('pin') + '</button>' +
      '<button class="tbb' + (splitMode ? ' on' : '') + '" data-c="split" title="แบ่งงาน (คลิกบนแท่ง)">' + ic('split') + '</button><span class="sep"></span>' +
      '<button class="tbb" data-c="link" title="เชื่อมงานที่เลือก (Ctrl+F2)">' + ic('link') + 'เชื่อม</button>' +
      '<button class="tbb" data-c="unlink" title="ยกเลิกการเชื่อม (Ctrl+Shift+F2)">' + ic('unlink') + '</button>' +
      '<label class="tbsearch">' + ic('zin') + '<input id="tsearch" placeholder="ค้นหารหัส/ชื่องาน (Ctrl+F)" value="' + esc(search) + '"></label>' +
      '<button class="tbb' + (filter !== 'all' ? ' on' : '') + '" data-c="filter">' + ic('filter') + esc(fl) + '</button>' +
      '<button class="tbb' + (UI.groupBy ? ' on' : '') + '" data-c="group">' + ic('tag') + (UI.groupBy ? esc((GROUPS().find(g => g[0] === UI.groupBy) || ['', 'กลุ่ม'])[1]) : 'จัดกลุ่ม') + '</button>' +
      '<button class="tbb' + (wbsOnly ? ' on' : '') + '" data-c="wbs">' + ic('wbs') + 'WBS</button>' +
      '<button class="tbb" data-c="collapse" title="ยุบทั้งหมด">' + ic('collapse') + '</button>' +
      '<button class="tbb" data-c="expand" title="ขยายทั้งหมด">' + ic('expand') + '</button>' +
      '<button class="tbb" data-c="cols" title="เลือกคอลัมน์">' + ic('cols') + '</button><span class="sep"></span>' +
      '<button class="tbb" data-c="show">' + ic('eye') + 'แสดง</button>' +
      '<button class="tbb" data-c="zout" title="ย่อมาตราส่วน">' + ic('zout') + '</button><span class="mut" style="font-size:12px;min-width:76px;text-align:center">' + z.t + '</span>' +
      '<button class="tbb" data-c="zin" title="ขยายมาตราส่วน">' + ic('zin') + '</button>' +
      '<button class="tbb" data-c="gotodd" title="ไปที่ Data Date">' + ic('target') + '</button>' +
      '<button class="tbb" data-c="present" title="โหมดนำเสนอ (Shift+F5)">' + ic('present') + 'นำเสนอ</button>' +
      '<span class="tbr">' + P.tasks.filter(t => !t._sum).length + ' งาน<button class="tbb" data-c="export" title="ส่งออก">' + ic('dl') + '</button></span>';
    const ts = $('#tsearch');
    ts.oninput = () => { search = ts.value; renderTable(); drawGantt(); };
  }
  $('#tb').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) cmd(b.dataset.c, b); });

  function renderStatus() {
    const r = P._r; if (!r) return;
    const blF = P.tasks.reduce((m, t) => t.blFinish ? Math.max(m, KP.dn(t.blFinish)) : m, -Infinity);
    const varD = isFinite(blF) ? (r.finish - blF) : null;
    $('#status').innerHTML =
      '<span>Data Date <b>' + FD(P.dataDate) + '</b></span><span>เริ่ม <b>' + F(r.start) + '</b></span><span>เสร็จ <b' + (varD > 0 ? ' class="c"' : '') + '>' + F(r.finish) + '</b></span>' +
      (isFinite(blF) ? '<span>BL <b>' + F(blF) + '</b>' + (varD ? ' <span class="' + (varD > 0 ? 'c' : 'okd') + '">(' + (varD > 0 ? '+' : '') + varD + ' วัน)</span>' : '') + '</span>' : '') +
      (P.deadline ? '<span>กำหนดเสร็จ <b>' + FD(P.deadline) + '</b></span>' : '') +
      '<span>งาน <b>' + P.tasks.filter(t => !t._sum).length + '</b></span><span>ความก้าวหน้า <b>' + actPct().toFixed(1) + '%</b></span><span>วิกฤต <b class="c">' + r.critCount + '</b></span>' +
      '<span>Float ติดลบ <b class="' + (r.negFloat ? 'c' : '') + '">' + r.negFloat + '</b></span>' +
      '<span class="r"><span class="' + (dirty ? '' : 'okd') + '">' + (dirty ? '● ยังไม่บันทึก' : '✓ บันทึกแล้ว') + '</span><span>คำนวณ ' + lastCalc.toFixed(1) + ' ms</span></span>';
    $('#ddv').textContent = FD(P.dataDate);
    $('#pname').textContent = P.name;
    $('#bUndo').disabled = !undoS.length; $('#bRedo').disabled = !redoS.length;
  }

  // ---------- table ----------
  const RH = UI.rowH || 24;
  function cellVal(c, t, i) {
    const s = t._sum;
    switch (c.k) {
      case 'id': return i + 1;
      case 'code': return t.code;
      case 'dur': return t._d + (t._ms ? '' : '');
      case 'rem': return s ? '' : t._rem;
      case 'start': return F(t._es) + (t.aStart ? ' A' : '');
      case 'finish': return F(t._ef) + (t.aFinish && +t.pct >= 100 ? ' A' : '');
      case 'tf': return s ? '' : t._tf;
      case 'ff': return s ? '' : t._ff;
      case 'pred': return KP.predText(P, t);
      case 'succ': return P.tasks.filter(x => (x.preds || []).some(l => l.uid === t.uid)).map(x => x.code || x.name).join(', ');
      case 'cons': return t.cons && t.cons !== 'ASAP' ? t.cons + (t.consDate ? ' ' + FD(t.consDate) : '') : '';
      case 'bls': return FD(blOf(t).s);
      case 'blf': return FD(blOf(t).f);
      case 'var': { const b = blOf(t).f; return b ? (t._ef - KP.dn(b)) : ''; }
      case 'mode': return s ? '' : (t.manual ? 'Manual' : 'อัตโนมัติ');
      case 'dl': return FD(t.deadline);
      case 'cal': return s ? '' : calName(t.cal);
      case 'as': return FD(t.aStart);
      case 'af': return FD(t.aFinish);
      case 'owner': return t.owner;
      case 'res': return (t.res || []).map(a => { const r = P.resources.find(x => x.uid === a.r); return r ? r.name + (a.units != 1 ? '[' + a.units + ']' : '') : ''; }).join(', ');
      case 'cost': return num(budget(t));
    }
    if (c.k.startsWith('code:')) return (t.codes || {})[c.k.slice(5)] || '';
    if (c.k.startsWith('cf:')) { const f = (P.fields || []).find(x => x.key === c.k.slice(3)); return f ? fieldVal(t, f) : ''; }
    return '';
  }
  function renderHead() {
    $('#thead').innerHTML = visCols().map(c => '<div class="th" style="width:' + colW(c) + 'px;flex:none' + (c.r ? ';justify-content:flex-end' : '') + '" data-k="' + c.k + '">' + c.t + '<span class="rz"></span></div>').join('') + '<div class="th" style="flex:1;border:0"></div>';
  }
  function renderTable() {
    if (!P) return;
    computeRows();
    const body = $('#tbody'), box = $('#rows');
    const cols = visCols(); const totalW = cols.reduce((a, c) => a + colW(c), 0);
    box.style.height = (rows.length * RH + 60) + 'px'; box.style.width = totalW + 'px';
    const st = body.scrollTop, h = body.clientHeight || 600;
    const a = Math.max(0, Math.floor(st / RH) - 8), b = Math.min(rows.length, Math.ceil((st + h) / RH) + 8);
    const out = [];
    for (let r = a; r < b; r++) {
      const i = rows[r];
      if (i < 0) {
        const g = groupHeads[-i - 1], key = UI.groupBy + '|' + g.key, col = g.color || 'var(--acc)';
        out.push('<div class="tr sum grp" style="top:' + (r * RH) + 'px;width:' + totalW + 'px;box-shadow:inset 4px 0 0 ' + col + '" data-g="' + esc(key) + '"><div class="td" style="width:' + totalW + 'px;flex:none"><span class="tw" data-gt="1">' + ic(UI.gcoll && UI.gcoll[key] ? 'chevR' : 'chevD') + '</span>' + esc(g.label) + '<span class="cnt">' + g.n + ' งาน · ' + F(g.es) + ' – ' + F(g.ef) + ' · ' + g.pct.toFixed(0) + '%</span></div></div>');
        continue;
      }
      const t = P.tasks[i];
      const cls = 'tr' + (t._sum ? ' sum' : '') + (t._crit && UI.showCritical && !t._sum ? ' crit' : '') + (+t.pct >= 100 && !t._sum ? ' done' : '') + (t.uid === sel || multi.has(t.uid) ? ' sel' : '');
      let h2 = '<div class="' + cls + '" style="top:' + (r * RH) + 'px;width:' + totalW + 'px" data-u="' + t.uid + '">';
      for (const c of cols) {
        let v;
        if (c.k === 'name') {
          const pad = (t.level - 1) * 16;
          v = '<span style="width:' + pad + 'px;flex:none"></span>' + (t._sum ? '<span class="tw" data-tw="1">' + ic(t.collapsed ? 'chevR' : 'chevD') + '</span>' : '<span style="width:19px;flex:none"></span>') +
            (t._ms ? '<span style="color:var(--ms);margin-right:4px">◆</span>' : '') + '<span style="overflow:hidden;text-overflow:ellipsis">' + esc(t.name) + '</span>' + (t._sum ? '<span class="cnt">' + countLeaves(i) + '</span>' : '');
        } else if (c.k === 'code' && t._sum) v = '<span style="color:var(--acc2)">' + esc(wbsNo[t.uid] || '') + '</span>';
        else if (c.k === 'ind') v = indicators(t);
        else if (c.k.startsWith('code:') && (t.codes || {})[c.k.slice(5)]) { const col = codeColor(c.k, t.codes[c.k.slice(5)]); v = (col ? '<i style="width:9px;height:9px;border-radius:3px;background:' + esc(col) + ';margin-right:6px;flex:none"></i>' : '') + esc(t.codes[c.k.slice(5)]); }
        else if (c.k === 'pct') { const pv = +t.pct || 0; v = '<span class="pct"><i><b style="width:' + pv + '%"></b></i>' + (Math.round(pv * 10) / 10) + '%</span>'; }
        else if (c.k === 'tf' && !t._sum) v = '<span class="' + (t._tf < 0 ? 'neg' : '') + '">' + t._tf + '</span>';
        else if (c.k === 'var' && t.blFinish) { const d = t._ef - KP.dn(t.blFinish); v = '<span class="' + (d > 0 ? 'neg' : '') + '">' + (d > 0 ? '+' : '') + d + '</span>'; }
        else v = esc(cellVal(c, t, i));
        h2 += '<div class="td c-' + c.k + (c.r ? ' r' : '') + '" data-k="' + c.k + '" style="width:' + colW(c) + 'px;flex:none">' + v + '</div>';
      }
      out.push(h2 + '</div>');
    }
    box.innerHTML = out.join('');
  }
  let wbsNo = {};
  function indicators(t) {
    const o = [];
    if (t.manual) o.push('<span title="Manual: ' + esc(FD(t.mStart)) + '" style="color:#2dd4bf">📌</span>');
    if (t._late) o.push('<span title="เลย Deadline ' + esc(FD(t.deadline)) + '" style="color:var(--crit)">◆</span>');
    else if (t.deadline) o.push('<span title="Deadline ' + esc(FD(t.deadline)) + '" style="color:var(--ok)">⇩</span>');
    if (t.cons && t.cons !== 'ASAP') o.push('<span title="' + esc(CONS[t.cons] + ' ' + FD(t.consDate)) + '" style="color:var(--bl)">⊞</span>');
    if (+t.pct >= 100 && !t._sum) o.push('<span title="เสร็จแล้ว" style="color:var(--ok)">✓</span>');
    if (t.notes) o.push('<span title="' + esc(t.notes.slice(0, 200)) + '" style="color:var(--ink2)">✎</span>');
    if ((t.splits || []).length) o.push('<span title="แบ่งช่วงงาน" style="color:var(--acc2)">⋯</span>');
    return '<span style="display:flex;gap:3px;font-size:11px">' + o.join('') + '</span>';
  }
  function countLeaves(i) { const e = KP.descEnd(P, i); let n = 0; for (let j = i + 1; j < e; j++) if (!P.tasks[j]._sum) n++; return n; }

  // one wheel handler for both panes so table and Gantt always move together
  const wheelBoth = e => {
    if (e.ctrlKey || e.shiftKey) return;
    const dy = e.deltaMode === 1 ? e.deltaY * RH : e.deltaY;
    if (!dy) return;
    e.preventDefault();
    const b = $('#tbody'), g = $('#gscroll');
    const top = Math.max(0, Math.min(b.scrollHeight - b.clientHeight, b.scrollTop + dy));
    syncing = 'w'; b.scrollTop = top; g.scrollTop = top; syncing = null;
    renderTable(); drawGantt(); followRows();
  };
  $('#tbody').addEventListener('wheel', wheelBoth, { passive: false });
  // after vertical scrolling stops: if none of the visible rows has a bar on screen, bring their bars into view
  let followT = 0;
  function followRows() {
    clearTimeout(followT);
    followT = setTimeout(() => {
      if (UI.followRows === false || view !== 'act' || !P || !rows.length) return;
      const g = $('#gscroll'), r0 = Math.floor(g.scrollTop / RH), r1 = Math.min(rows.length, r0 + Math.floor(g.clientHeight / RH));
      let a = Infinity, z = -Infinity;
      for (let r = r0; r < r1; r++) { const i = rows[r]; if (i == null || i < 0) continue; const t = P.tasks[i]; a = Math.min(a, t._es); z = Math.max(z, t._ef + 1); }
      if (!isFinite(a)) return;
      timeRange();
      const vx0 = g.scrollLeft, vx1 = vx0 + g.clientWidth, x0 = xOf(a), x1 = xOf(z);
      if (x1 < vx0 + 30 || x0 > vx1 - 30) { g.scrollLeft = Math.max(0, x0 - 60); drawGantt(); }
    }, 180);
  }
  $('#tbody').addEventListener('scroll', () => {
    const b = $('#tbody'); $('#thead').scrollLeft = b.scrollLeft;
    if (syncing !== 'g') { syncing = 't'; $('#gscroll').scrollTop = b.scrollTop; syncing = null; }
    renderTable();
  });
  let syncing = null;
  $('#rows').addEventListener('mousedown', e => {
    const tr = e.target.closest('.tr'); if (!tr) return;
    if (tr.dataset.g != null) { UI.gcoll = UI.gcoll || {}; UI.gcoll[tr.dataset.g] = !UI.gcoll[tr.dataset.g]; renderTable(); drawGantt(); return; }
    const uid = +tr.dataset.u;
    if (e.target.closest('[data-tw]')) { const t = byUid(uid); t.collapsed = !t.collapsed; setDirty(true); renderTable(); drawGantt(); return; }
    if (e.target.closest('input,select')) return;
    selectTask(uid, e);
  });
  $('#rows').addEventListener('dblclick', e => {
    const td = e.target.closest('.td'), tr = e.target.closest('.tr'); if (!td || !tr || tr.dataset.g != null || e.target.closest('[data-tw]')) return;
    editCell(+tr.dataset.u, td.dataset.k, td);
  });
  $('#rows').addEventListener('contextmenu', e => { const tr = e.target.closest('.tr'); if (!tr) return; e.preventDefault(); if (!multi.has(+tr.dataset.u)) selectTask(+tr.dataset.u, {}); ctxMenu(e.clientX, e.clientY); });

  function selectTask(uid, e) {
    if (e && (e.ctrlKey || e.metaKey)) { if (multi.has(uid)) multi.delete(uid); else { multi.add(uid); if (sel != null) multi.add(sel); } sel = uid; }
    else if (e && e.shiftKey && sel != null) {
      const a = rows.indexOf(idxOf(sel)), b = rows.indexOf(idxOf(uid)); multi.clear();
      for (let r = Math.min(a, b); r <= Math.max(a, b); r++) if (rows[r] >= 0) multi.add(P.tasks[rows[r]].uid);
      sel = uid;
    } else { multi.clear(); sel = uid; }
    if (!(e && e.fromGantt)) revealBar(uid);
    renderTable(); drawGantt(); renderDetail();
  }
  function selected() { const s = new Set(multi); if (sel != null) s.add(sel); return P.tasks.filter(t => s.has(t.uid)); }
  function ensureVisible(uid) {
    const r = rows.indexOf(idxOf(uid)); if (r < 0) return;
    const b = $('#tbody'); const y = r * RH;
    if (y < b.scrollTop) b.scrollTop = y; else if (y + RH > b.scrollTop + b.clientHeight - 10) b.scrollTop = y - b.clientHeight + RH * 3;
  }

  function editCell(uid, k, td) {
    const t = byUid(uid); if (!t) return;
    const s = t._sum;
    let editable = { code: !s, name: 1, dur: !s, pct: !s, start: !s, finish: !s, pred: 1, owner: 1, cost: !s, as: !s, af: !s, cons: !s, dl: !s, mode: !s, cal: !s }[k];
    if (k.startsWith('code:')) editable = !s;
    if (k.startsWith('cf:')) { const f = (P.fields || []).find(x => x.key === k.slice(3)); editable = f && f.type !== 'formula' && !s; if (f && f.type === 'formula') toast('ฟิลด์สูตรคำนวณอัตโนมัติ'); }
    if (k === 'mode' && !s) { change(() => { t.manual = !t.manual; if (t.manual) t.mStart = KP.ds(t._es); }); return; }
    if (k === 'cal' && !s) { detailTab = 0; renderDetail(); return; }
    if (!editable) { if (s && ['dur', 'pct', 'start', 'finish'].includes(k)) toast('งานสรุป (Summary) คำนวณจากงานย่อยอัตโนมัติ'); return; }
    let val = '', type = 'text';
    if (k === 'code') val = t.code; else if (k === 'name') val = t.name; else if (k === 'dur') { val = t.dur; type = 'number'; }
    else if (k === 'pct') { val = t.pct; type = 'number'; } else if (k === 'start') { val = KP.ds(t._es); type = 'date'; } else if (k === 'finish') { val = KP.ds(t._ef); type = 'date'; }
    else if (k === 'pred') val = KP.predText(P, t); else if (k === 'owner') val = t.owner; else if (k === 'cost') { val = t.cost; type = 'number'; }
    else if (k === 'as') { val = t.aStart; type = 'date'; } else if (k === 'af') { val = t.aFinish; type = 'date'; }
    else if (k === 'cons') { detailTab = 4; renderDetail(); return; }
    else if (k === 'dl') { val = t.deadline; type = 'date'; }
    else if (k.startsWith('code:')) { const c = P.codes.find(x => x.id === k.slice(5)); val = (t.codes || {})[c.id] || ''; td.innerHTML = '<select><option value=""></option>' + c.values.map(z => '<option' + (z.v === val ? ' selected' : '') + ' value="' + esc(z.v) + '">' + esc(z.v + (z.desc ? ' – ' + z.desc : '')) + '</option>').join('') + '</select>'; const se = td.querySelector('select'); se.focus(); se.onchange = () => setField(t, k, se.value); se.onblur = () => renderTable(); se.onkeydown = e => { if (e.key === 'Escape') renderTable(); e.stopPropagation(); }; return; }
    else if (k.startsWith('cf:')) { const f = P.fields.find(x => x.key === k.slice(3)); val = (t.cf || {})[f.key] ?? ''; type = f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'; if (f.type === 'flag') { setField(t, k, !val); return; } }
    td.innerHTML = '<input type="' + type + '" value="' + esc(val) + '">';
    const inp = td.querySelector('input');
    const fe = type === 'date' && window.KPDate ? KPDate.wrap(inp) : inp; // date: typed as วัน/เดือน/ปี
    fe.focus(); if (fe.select) try { fe.select(); } catch { }
    let done = false;
    const commit = ok => {
      if (done) return; done = true;
      if (!ok) { renderTable(); return; }
      const v = inp.value;
      if (String(v) === String(val)) { renderTable(); return; }
      setField(t, k, v);
    };
    fe.onkeydown = e => { if (e.key === 'Enter') { commit(true); e.preventDefault(); moveSel(1); } else if (e.key === 'Escape') commit(false); else if (e.key === 'Tab') { commit(true); e.preventDefault(); } e.stopPropagation(); };
    fe.onblur = () => setTimeout(() => { if (!inp.dataset.picking && document.activeElement !== fe) commit(true); }, 0);
    if (fe !== inp) inp.addEventListener('change', () => { if (!done) commit(true); });
  }
  function setField(t, k, v) {
    if (k === 'pred') {
      const r = KP.parsePredText(P, t, v);
      if (r.errs.length) toast('ไม่พบงาน: ' + r.errs.join(', '));
      change(() => { t.preds = r.preds; });
      return;
    }
    change(() => {
      if (k === 'code') { if (P.tasks.some(x => x !== t && x.code && x.code === v.trim())) { toast('รหัสงานซ้ำ: ' + v); return false; } t.code = v.trim(); }
      else if (k === 'name') t.name = v;
      else if (k === 'dur') { const d = Math.max(0, Math.round(+v || 0)); t.dur = d; }
      else if (k === 'pct') { setPct(t, +v); }
      else if (k === 'start') { if (!v) return false; if (t.aStart && t.aFinish && KP.dn(v) > KP.dn(t.aFinish)) { toast('วันเริ่มจริงต้องไม่อยู่หลังวันเสร็จจริง (' + FD(t.aFinish) + ') — แก้วันเสร็จจริงก่อน'); renderDetail(); return false; } if (t.aStart) t.aStart = v; else if (t.manual) t.mStart = v; else { t.cons = 'SNET'; t.consDate = v; } }
      else if (k === 'finish') { if (!v) return false; if (t.aFinish && +t.pct >= 100) { if (t.aStart && KP.dn(v) < KP.dn(t.aStart)) { toast('วันเสร็จจริงต้องไม่ก่อนวันเริ่มจริง (' + FD(t.aStart) + ')'); renderDetail(); return false; } t.aFinish = v; return; } if (KP.dn(v) < t._es) { toast('วันเสร็จต้องไม่ก่อนวันเริ่ม'); return false; } const c = P._r.calOf ? P._r.calOf(t) : P._r.cal; const d = c.count(t._es, KP.dn(v)); t.dur = Math.max(t._ms ? 0 : 1, d); }
      else if (k === 'owner') t.owner = v;
      else if (k === 'dl') t.deadline = v;
      else if (k.startsWith('code:')) { t.codes = t.codes || {}; t.codes[k.slice(5)] = v; }
      else if (k.startsWith('cf:')) { const f = P.fields.find(x => x.key === k.slice(3)); t.cf = t.cf || {}; t.cf[f.key] = f.type === 'number' ? (+v || 0) : v; }
      else if (k === 'cost') t.cost = +v || 0;
      else if (k === 'as') { t.aStart = v; if (v && !(+t.pct > 0)) t.pct = 1; if (!v) { t.pct = 0; t.aFinish = ''; } }
      else if (k === 'af') { t.aFinish = v; if (v) { t.pct = 100; if (!t.aStart) t.aStart = KP.ds(t._es); } }
    });
  }
  function setPct(t, v) {
    v = Math.max(0, Math.min(100, Math.round((+v || 0) * 10) / 10));
    t.pct = v;
    if (v > 0 && !t.aStart) t.aStart = KP.ds(Math.min(t._es, KP.dn(P.dataDate)));
    if (v === 0) { t.aStart = ''; t.aFinish = ''; }
    if (v >= 100 && !t.aFinish) t.aFinish = KP.ds(Math.min(t._ef, KP.dn(P.dataDate)));
    if (v < 100) t.aFinish = '';
  }
  function moveSel(d) {
    let r = rows.indexOf(idxOf(sel)) + d; while (rows[r] != null && rows[r] < 0) r += d; const n = rows[Math.max(0, Math.min(rows.length - 1, r))]; if (n == null || n < 0) return;
    if (n != null) { multi.clear(); sel = P.tasks[n].uid; ensureVisible(sel); renderTable(); drawGantt(); renderDetail(); }
  }

  // column resize
  $('#thead').addEventListener('mousedown', e => {
    const rz = e.target.closest('.rz'); if (!rz) return; e.preventDefault();
    const th = rz.parentElement, k = th.dataset.k, c = COLS.find(x => x.k === k), x0 = e.clientX, w0 = colW(c);
    const mv = ev => { UI.colW[k] = Math.max(30, w0 + ev.clientX - x0); renderHead(); renderTable(); };
    const up = () => { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); saveUI(); };
    document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
  });
  // splitters
  function dragSplit(el, onMove) {
    el.addEventListener('mousedown', e => {
      e.preventDefault(); const x0 = e.clientX, y0 = e.clientY;
      const mv = ev => { onMove(ev.clientX - x0, ev.clientY - y0); };
      const up = () => { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); saveUI(); };
      onMove.start && onMove.start();
      document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
    });
  }
  { let w0, h0; const mv = (dx) => { UI.tblW = Math.max(220, Math.min(window.innerWidth - 300, w0 + dx)); applyLayout(); }; mv.start = () => w0 = UI.tblW; dragSplit($('#vsplit'), mv);
    const mh = (dx, dy) => { UI.detH = Math.max(36, Math.min(window.innerHeight - 250, h0 - dy)); applyLayout(); }; mh.start = () => h0 = UI.detH; dragSplit($('#hsplit'), mh); }
  function drawTimeline() {
    const can = $('#tline'); can.classList.toggle('on', !!UI.showTimeline);
    if (!UI.showTimeline || !P || !P._r || view !== 'act') return;
    const dpr = devicePixelRatio || 1, W = can.clientWidth; if (!W) return;
    const a = P._r.start, b = P._r.finish + 1, L = 14, R = 14, x = d => L + (d - a) / Math.max(1, b - a) * (W - L - R);
    const ff = getComputedStyle(document.body).fontFamily, mg = can.getContext('2d'); mg.font = '11px ' + ff;
    let items = P.tasks.filter(t => t.timeline);
    if (!items.length) items = P.tasks.filter(t => (t.level === 1 && t._sum) || (t._ms && !t._sum));
    // milestone labels: put each in the first row where it does not overlap (up to 3 rows); near the right edge the label goes left of the diamond; if no row is free only the diamond is drawn (name on hover)
    const MAXL = 3, lanes = [], ms = items.filter(t => t._ms).map(t => ({ t, cx: x(t._es + (t._msEnd ? 1 : 0)) })).sort((p1, p2) => p1.cx - p2.cx);
    for (const m of ms) {
      const w = mg.measureText(m.t.name).width, right = m.cx + 8 + w <= W - 4;
      const x0 = right ? m.cx - 6 : m.cx - 8 - w, x1 = right ? m.cx + 8 + w : m.cx + 6;
      m.right = right; m.lane = -1;
      for (let i = 0; i < MAXL; i++) if (lanes[i] == null || lanes[i] + 8 <= x0) { m.lane = i; lanes[i] = x1; break; }
      if (m.lane < 0) m.noLabel = true; // no free row: diamond goes on the bar itself, name on hover
    }
    const nL = Math.max(1, lanes.length), LH = 14, by = 6 + nL * LH + 4, H = by + 18 + 22;
    can.style.height = H + 'px'; can.width = W * dpr; can.height = H * dpr; const g = can.getContext('2d'); g.scale(dpr, dpr);
    g.font = '11px ' + ff; g.textBaseline = 'middle';
    g.fillStyle = C.panel2; rr(g, L, by, W - L - R, 18, 5);
    for (let d = a; d <= b; d++) { const pp = KP.parts(d); if (pp.d === 1) { g.fillStyle = C.ink3; g.fillText(KP.TH_M[pp.m] + ' ' + String(pp.y).slice(2), x(d) + 3, by + 32); g.fillRect(x(d), by, 1, 18); } }
    tlHits = [];
    const pal = ['#4f8df9', '#8b5cf6', '#14b8a6', '#f59e0b', '#ec4899', '#22c55e', '#06b6d4', '#f97316'];
    let k = 0;
    for (const t of items) {
      if (t._ms) continue;
      const x1 = x(t._es), x2 = x(t._ef + 1); g.fillStyle = t.color || pal[k++ % pal.length]; g.globalAlpha = .85; rr(g, x1, by + 1, Math.max(3, x2 - x1), 16, 4); g.globalAlpha = 1;
      g.save(); g.beginPath(); g.rect(x1, by + 1, x2 - x1, 16); g.clip(); g.fillStyle = '#fff'; g.fillText(t.name, x1 + 5, by + 9); g.restore();
      tlHits.push([x1, x2, t.uid, t.name, by, by + 18]);
    }
    for (const m of ms) {
      const t = m.t, cx = m.cx;
      if (m.noLabel) { const cy = by + 9; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(cx, cy - 6); g.lineTo(cx + 6, cy); g.lineTo(cx, cy + 6); g.lineTo(cx - 6, cy); g.fill(); g.fillStyle = t._crit ? C.crit : C.ms; g.beginPath(); g.moveTo(cx, cy - 4.5); g.lineTo(cx + 4.5, cy); g.lineTo(cx, cy + 4.5); g.lineTo(cx - 4.5, cy); g.fill(); tlHits.unshift([cx - 6, cx + 6, t.uid, t.name, cy - 7, cy + 7]); continue; }
      const cy = 6 + m.lane * LH + LH / 2;
      g.fillStyle = t._crit ? C.crit : C.ms; g.beginPath(); g.moveTo(cx, cy - 5); g.lineTo(cx + 5, cy); g.lineTo(cx, cy + 5); g.lineTo(cx - 5, cy); g.fill();
      if (!m.noLabel) { g.fillStyle = C.ink2; if (m.right) g.fillText(t.name, cx + 8, cy); else { g.textAlign = 'right'; g.fillText(t.name, cx - 8, cy); g.textAlign = 'left'; } }
      tlHits.push([cx - 6, cx + 6, t.uid, t.name, cy - 7, cy + 7]);
    }
    const xd = x(KP.dn(P.dataDate)); g.fillStyle = C.acc2; g.fillRect(xd - 1, by - 4, 2, 26);
    // visible window of the gantt
    const sc = $('#gscroll'); const v1 = G0 + sc.scrollLeft / PX(), v2 = v1 + sc.clientWidth / PX();
    g.strokeStyle = C.acc2; g.lineWidth = 1.5; g.strokeRect(Math.max(L, x(v1)), by - 3, Math.max(4, Math.min(W - R, x(v2)) - Math.max(L, x(v1))), 24);
  }
  let tlHits = [];
  $('#tline').addEventListener('mousemove', e => {
    const c = $('#tline'), r = c.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
    const h = tlHits.find(([a, b, , , y0, y1]) => mx >= a && mx <= b && my >= y0 - 3 && my <= y1 + 3);
    c.title = h ? h[3] : 'Timeline — คลิกเพื่อไปที่งาน';
  });
  $('#tline').addEventListener('click', e => {
    const r = $('#tline').getBoundingClientRect(), mx = e.clientX - r.left;
    const my = e.clientY - r.top, h = tlHits.find(([a, b, , , y0, y1]) => mx >= a && mx <= b && (y0 == null || (my >= y0 - 3 && my <= y1 + 3))) || tlHits.find(([a, b]) => mx >= a && mx <= b);
    if (h) { selectTask(h[2], {}); ensureVisible(h[2]); const t = selTask(); if (t) gotoDate(t._es); }
    else { const a = P._r.start, b = P._r.finish + 1; gotoDate(Math.round(a + (mx - 14) / (r.width - 28) * (b - a))); }
  });
  function applyLayout() { $('#tblPane').style.width = UI.tblW + 'px'; $('#detail').style.height = UI.detH + 'px'; drawGantt(); renderTable(); }

  // ---------- gantt ----------
  let C = {}; // colors
  function applyBarColors() { const st = document.documentElement.style; for (const k of ['bar', 'crit', 'done', 'sum', 'ms', 'bl']) { if (UI.colors && UI.colors[k]) st.setProperty('--' + k, UI.colors[k]); else st.removeProperty('--' + k); } }
  function readColors() { applyBarColors(); const cs = getComputedStyle(document.documentElement); for (const k of ['bg', 'bg2', 'panel', 'panel2', 'line', 'line2', 'ink', 'ink2', 'ink3', 'acc', 'acc2', 'crit', 'bar', 'done', 'bl', 'sum', 'ms', 'ok', 'weekend', 'sel']) C[k] = cs.getPropertyValue('--' + k).trim(); }
  let G0 = 0, G1 = 0; // timeline range (day numbers)
  const PX = () => ZOOMS[UI.zoom].px;
  const xOf = d => (d - G0) * PX();
  const edgeS = t => xOf(t._es + (t._msEnd ? 1 : 0));
  const edgeF = t => t._ms ? edgeS(t) : xOf(t._ef + 1);
  function timeRange() {
    let a = P._r.start, b = P._r.finish;
    for (const t of P.tasks) { if (t._es < a) a = t._es; if (t._ef > b) b = t._ef; const bs = KP.dn(t.blStart), bf = KP.dn(t.blFinish); if (bs != null && bs < a) a = bs; if (bf != null && bf > b) b = bf; }
    const dd = KP.dn(P.dataDate); if (dd < a) a = dd; if (dd > b) b = dd;
    const pad = Math.max(14, Math.round(60 / PX()));
    G0 = a - pad; G1 = b + Math.max(45, Math.round(300 / PX()));
    G0 -= ((KP.wd(G0) + 6) % 7); // start on Monday
  }
  function drawGantt() {
    if (!P || view !== 'act' || !P._r) return;
    timeRange();
    const sc = $('#gscroll'), can = $('#gcan'), dpr = window.devicePixelRatio || 1;
    const W = sc.clientWidth, H = sc.clientHeight;
    $('#gspace').style.width = Math.ceil((G1 - G0) * PX()) + 'px';
    $('#gspace').style.height = (rows.length * RH + 60) + 'px';
    if (can.width !== W * dpr || can.height !== H * dpr) { can.width = W * dpr; can.height = H * dpr; can.style.width = W + 'px'; can.style.height = H + 'px'; }
    const g = can.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sl = sc.scrollLeft, st = sc.scrollTop;
    g.clearRect(0, 0, W, H);
    g.save(); g.translate(-sl, -st);
    const px = PX(), cal = P._r.cal;
    const d0 = G0 + Math.floor(sl / px) - 1, d1 = G0 + Math.ceil((sl + W) / px) + 1;
    // weekends / holidays
    if (px >= 4) { g.fillStyle = C.weekend; for (let d = d0; d <= d1; d++) if (!cal.isWork(d)) g.fillRect(xOf(d), st, px, H); }
    // grid lines
    g.strokeStyle = C.line; g.lineWidth = 1; g.beginPath();
    for (let d = d0; d <= d1; d++) { const p = KP.parts(d); let on = false; if (px >= 12) on = KP.wd(d) === 1; else if (px >= 2) on = p.d === 1; else on = p.d === 1 && p.m % 3 === 0; if (on) { const x = Math.round(xOf(d)) + .5; g.moveTo(x, st); g.lineTo(x, st + H); } }
    g.stroke();
    // rows
    const r0 = Math.max(0, Math.floor(st / RH) - 1), r1 = Math.min(rows.length, Math.ceil((st + H) / RH) + 1);
    const selSet = new Set(multi); if (sel != null) selSet.add(sel);
    for (let r = r0; r < r1; r++) { if (rows[r] < 0) { g.fillStyle = 'rgba(128,140,170,.10)'; g.fillRect(sl, r * RH, W, RH); continue; } const t = P.tasks[rows[r]]; if (selSet.has(t.uid)) { g.fillStyle = C.sel; g.fillRect(sl, r * RH, W, RH); } else if (t._sum) { g.fillStyle = 'rgba(128,140,170,.06)'; g.fillRect(sl, r * RH, W, RH); } }
    const rowOf = new Map(); rows.forEach((i, r) => { if (i >= 0) rowOf.set(P.tasks[i].uid, r); });
    // links
    if (UI.showLinks) {
      g.lineWidth = 1;
      for (let r = 0; r < rows.length; r++) {
        if (rows[r] < 0) continue;
        const t = P.tasks[rows[r]];
        for (const l of (t.preds || [])) {
          const pr = rowOf.get(l.uid); if (pr == null) continue;
          if ((pr < r0 && r < r0) || (pr > r1 && r > r1)) continue;
          const p = byUid(l.uid); if (!p) continue;
          const crit = UI.showCritical && p._crit && t._crit;
          g.strokeStyle = crit ? C.crit : C.ink3; g.fillStyle = g.strokeStyle; g.globalAlpha = crit ? .85 : .55;
          const pEnd = edgeF(p), pSt = edgeS(p), tSt = edgeS(t), tEnd = edgeF(t);
          const y1 = pr * RH + RH / 2, y2 = r * RH + RH / 2;
          const fromX = (l.type === 'SS' || l.type === 'SF') ? pSt : pEnd;
          const toEnd = (l.type === 'FF' || l.type === 'SF');
          const toX = toEnd ? tEnd : tSt;
          g.beginPath();
          const dir = (l.type === 'SS' || l.type === 'SF') ? -1 : 1;
          const ex = fromX + dir * 6;
          if (!toEnd && toX - 6 >= ex) { g.moveTo(fromX, y1); g.lineTo(toX - 3 - 6 < ex ? ex : ex, y1); g.lineTo(ex, y2 + (y2 > y1 ? -7 : 7)); g.moveTo(ex, y1); g.lineTo(ex, y2); g.lineTo(toX - 1, y2); }
          else { const ym = y2 + (y2 > y1 ? -RH / 2 : RH / 2); const ax = toEnd ? toX + 8 : toX - 8; g.moveTo(fromX, y1); g.lineTo(ex, y1); g.lineTo(ex, ym); g.lineTo(ax, ym); g.lineTo(ax, y2); g.lineTo(toEnd ? toX + 1 : toX - 1, y2); }
          g.stroke();
          g.beginPath(); const hx = toEnd ? toX + 1 : toX - 1, s = toEnd ? 1 : -1; g.moveTo(hx, y2); g.lineTo(hx + s * 5, y2 - 3.5); g.lineTo(hx + s * 5, y2 + 3.5); g.fill();
          g.globalAlpha = 1;
        }
      }
    }
    // bars
    g.font = '11.5px ' + getComputedStyle(document.body).fontFamily; g.textBaseline = 'middle';
    for (let r = r0; r < r1; r++) {
      const y = r * RH;
      if (rows[r] < 0) { const gh = groupHeads[-rows[r] - 1]; const gx1 = xOf(gh.es), gx2 = xOf(gh.ef + 1); g.fillStyle = gh.color || C.sum; g.globalAlpha = .9; g.fillRect(gx1, y + 8, gx2 - gx1, 6); g.globalAlpha = 1; g.fillStyle = C.ink; if (UI.showLabels) g.fillText(gh.label, gx2 + 8, y + RH / 2); continue; }
      const t = P.tasks[rows[r]];
      const x1 = edgeS(t), x2 = xOf(t._ef + 1);
      const B = blOf(t);
      const track = UI.tracking && !t._sum;
      const showBl = (UI.showBL || track) && B.s && B.f;
      const bh = track ? 8 : showBl ? 9 : 12, by = y + (track ? 3 : showBl ? 4 : 6);
      if (showBl) {
        const bx1 = xOf(KP.dn(B.s) + (t._msEnd ? 1 : 0)), bx2 = xOf(KP.dn(B.f) + (t._ms ? 0 : 1));
        g.fillStyle = track ? C.done : C.bl;
        if (t._ms || bx2 - bx1 < 1) { g.beginPath(); if (track) { const cy2 = y + 17; g.moveTo(bx1, cy2 - 4); g.lineTo(bx1 + 4, cy2); g.lineTo(bx1, cy2 + 4); g.lineTo(bx1 - 4, cy2); } else g.arc(bx1, y + 18, 3, 0, 7); g.fill(); }
        else if (track) { g.globalAlpha = .55; rr(g, bx1, y + 13, Math.max(2, bx2 - bx1), 7, 2); g.globalAlpha = 1; }
        else rr(g, bx1, y + 16, Math.max(2, bx2 - bx1), 3.5, 1.5);
      }
      let lx;
      if (t._sum) {
        g.fillStyle = t.color || C.sum; g.fillRect(x1, by + 1, x2 - x1, 5);
        g.beginPath(); g.moveTo(x1, by + 1); g.lineTo(x1 + 5, by + 1); g.lineTo(x1, by + 11); g.fill();
        g.beginPath(); g.moveTo(x2, by + 1); g.lineTo(x2 - 5, by + 1); g.lineTo(x2, by + 11); g.fill();
        if (+t.pct > 0) { g.fillStyle = C.ok; g.fillRect(x1, by + 4, (x2 - x1) * t.pct / 100, 2); }
        lx = x2 + 8;
      } else if (t._ms) {
        const cx = x1, cy = y + RH / 2 - (showBl ? 2 : 0), sz = 6;
        g.fillStyle = +t.pct >= 100 ? C.done : (t._crit && UI.showCritical ? C.crit : (t.color || C.ms));
        g.beginPath(); g.moveTo(cx, cy - sz); g.lineTo(cx + sz, cy); g.lineTo(cx, cy + sz); g.lineTo(cx - sz, cy); g.fill();
        lx = cx + 10;
      } else {
        const crit = t._crit && UI.showCritical;
        const fillC = crit ? C.crit : (t.color || (t.manual ? '#2dd4bf' : C.bar));
        const segs = t._segs ? t._segs.map(sg => [xOf(sg[0]), xOf(sg[1])]) : [[x1, x2]];
        const w = Math.max(2, x2 - x1), pw = w * Math.min(100, +t.pct || 0) / 100;
        if (segs.length > 1) { g.strokeStyle = fillC; g.setLineDash([2, 3]); g.lineWidth = 1.2; g.beginPath(); g.moveTo(segs[0][1], by + bh / 2); g.lineTo(segs[segs.length - 1][0], by + bh / 2); g.stroke(); g.setLineDash([]); }
        for (const [a1, a2] of segs) {
          g.fillStyle = fillC; rr(g, a1, by, Math.max(2, a2 - a1), bh, 3);
          if (pw > 0 && a1 < x1 + pw) { g.save(); g.beginPath(); g.rect(a1, by, Math.min(a2, x1 + pw) - a1, bh); g.clip(); g.fillStyle = C.done; rr(g, a1, by, Math.max(2, a2 - a1), bh, 3); g.restore(); }
        }
        if (t.manual) { g.fillStyle = C.ink; g.fillRect(x1, by - 1, 2, bh + 2); g.fillRect(x2 - 2, by - 1, 2, bh + 2); }
        if (selSet.has(t.uid)) { g.strokeStyle = C.ink; g.lineWidth = 1.5; g.strokeRect(x1 - .5, by - .5, w + 1, bh + 1); }
        lx = x2 + 6;
        if (track && +t.pct > 0) { g.fillStyle = C.ink2; g.fillText(Math.round(t.pct) + '%', lx, y + 8); lx += g.measureText(Math.round(t.pct) + '% ').width; }
      }
      if (t.deadline) { const dx = xOf(KP.dn(t.deadline) + 1); g.fillStyle = t._late ? C.crit : C.ok; g.beginPath(); g.moveTo(dx - 5, y + 2); g.lineTo(dx + 5, y + 2); g.lineTo(dx, y + 9); g.fill(); g.fillRect(dx - 1, y + 2, 2, RH - 6); }
      if (UI.showLabels) { g.fillStyle = t._crit && UI.showCritical && !t._sum ? C.crit : (t._sum ? C.ink : C.ink2); g.fillText(t.name, lx, y + RH / 2 - (showBl && !t._sum && !track ? 2 : 0)); }
    }
    // data date + deadline + finish lines
    const dd = KP.dn(P.dataDate); const xd = Math.round(xOf(dd)) + .5;
    g.setLineDash([4, 4]); g.strokeStyle = C.acc2; g.lineWidth = 1.2; g.beginPath(); g.moveTo(xd, st); g.lineTo(xd, st + H); g.stroke();
    const xf = Math.round(xOf(P._r.finish + 1)) + .5; g.strokeStyle = C.crit; g.beginPath(); g.moveTo(xf, st); g.lineTo(xf, st + H); g.stroke();
    if (P.deadline) { const xl = Math.round(xOf(KP.dn(P.deadline) + 1)) + .5; g.strokeStyle = C.bl; g.beginPath(); g.moveTo(xl, st); g.lineTo(xl, st + H); g.stroke(); }
    g.setLineDash([]);
    // drag ghost
    if (drag && drag.moved) {
      const t = drag.t, y = drag.row * RH;
      g.globalAlpha = .55; g.fillStyle = C.acc2;
      if (drag.mode === 'move') rr(g, xOf(t._es + drag.dd), y + 4, Math.max(4, xOf(t._ef + 1) - xOf(t._es)), 14, 3);
      if (drag.mode === 'resize') rr(g, xOf(t._es), y + 4, Math.max(4, xOf(t._ef + 1 + drag.dd) - xOf(t._es)), 14, 3);
      g.globalAlpha = 1;
      if (drag.mode === 'link') { g.strokeStyle = C.acc2; g.lineWidth = 1.5; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(xOf(t._ef + 1), y + RH / 2); g.lineTo(drag.wx, drag.wy); g.stroke(); g.setLineDash([]); }
    }
    g.restore();
    drawHeader();
    drawTimeline();
  }
  function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.fill(); }
  function drawHeader() {
    const can = $('#ghead'), dpr = window.devicePixelRatio || 1, W = can.clientWidth, H = 44;
    if (can.width !== W * dpr) { can.width = W * dpr; can.height = H * dpr; }
    const g = can.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const sl = $('#gscroll').scrollLeft, px = PX(), u = ZOOMS[UI.zoom].u;
    g.save(); g.translate(-sl, 0);
    g.font = '11.5px ' + getComputedStyle(document.body).fontFamily; g.textBaseline = 'middle';
    const d0 = G0 + Math.floor(sl / px) - 40, d1 = G0 + Math.ceil((sl + W) / px) + 2;
    g.strokeStyle = C.line; g.beginPath(); g.moveTo(sl, 22.5); g.lineTo(sl + W, 22.5); g.stroke();
    const isBE = () => /-be$/.test(UI.dfmt || ''); const yr = y => String(isBE() ? y + 543 : y).slice(2);
    const tops = [], top = (d, label) => tops.push([d, label]); // drawn after the loop: the left-most label sticks to the edge but slides away before the next one (no overlap)
    const bot = (d, label, w) => { const x = Math.round(xOf(d)) + .5; g.strokeStyle = C.line; g.beginPath(); g.moveTo(x, 23); g.lineTo(x, 44); g.stroke(); if (w > g.measureText(label).width + 4) { g.fillStyle = C.ink2; g.fillText(label, x + 4, 33); } };
    for (let d = d0; d <= d1; d++) {
      const p = KP.parts(d);
      if (u === 'day' || u === 'week') { if (p.d === 1 || d === d0) top(d, KP.TH_M[p.m] + ' ' + yr(p.y)); }
      else if (u === 'month') { if (p.d === 1 && p.m % 3 === 0 || d === d0) top(d, 'Q' + (Math.floor(p.m / 3) + 1) + ' ' + (isBE() ? p.y + 543 : p.y)); }
      else if (p.d === 1 && p.m === 0 || d === d0) top(d, String(isBE() ? p.y + 543 : p.y));
      if (u === 'day') bot(d, String(p.d), px);
      else if (u === 'week') { if (KP.wd(d) === 1) bot(d, String(p.d), px * 7); }
      else if (u === 'month') { if (p.d === 1) bot(d, KP.TH_M[p.m] + ' ' + yr(p.y), px * 30); }
      else if (u === 'quarter') { if (p.d === 1 && p.m % 3 === 0) bot(d, 'Q' + (Math.floor(p.m / 3) + 1), px * 91); }
      else if (p.d === 1 && p.m % 6 === 0) bot(d, p.m ? 'H2' : 'H1', px * 182);
    }
    tops.forEach(([d, label], i) => {
      const x = Math.round(xOf(d)) + .5, nx = i + 1 < tops.length ? xOf(tops[i + 1][0]) : Infinity, w = g.measureText(label).width;
      if (d !== d0) { g.strokeStyle = C.line; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 22); g.stroke(); }
      const tx = Math.min(Math.max(x + 6, sl + 6), nx - w - 8);
      if (tx + w > sl) { g.fillStyle = C.ink; g.fillText(label, tx, 11); }
    });
    const dd = KP.dn(P.dataDate), xd = xOf(dd);
    g.fillStyle = C.acc2; g.beginPath(); g.moveTo(xd - 5, 37); g.lineTo(xd + 5, 37); g.lineTo(xd, 44); g.fill();
    g.restore();
  }
  let lastGTop = 0;
  $('#gscroll').addEventListener('scroll', () => {
    const s = $('#gscroll');
    if (s.scrollTop !== lastGTop) { lastGTop = s.scrollTop; followRows(); }
    if (syncing !== 't') { syncing = 'g'; $('#tbody').scrollTop = s.scrollTop; syncing = null; }
    drawGantt();
  });
  new ResizeObserver(() => { drawGantt(); renderTable(); }).observe($('#gscroll'));

  // gantt mouse
  let drag = null, splitMode = false;
  function hit(e) {
    const sc = $('#gscroll'), rect = $('#gcan').getBoundingClientRect();
    const wx = e.clientX - rect.left + sc.scrollLeft, wy = e.clientY - rect.top + sc.scrollTop;
    const row = Math.floor(wy / RH); const i = rows[row]; const t = i != null && i >= 0 ? P.tasks[i] : null;
    if (!t) return { wx, wy, row };
    const x1 = edgeS(t), x2 = edgeF(t);
    let part = null;
    if (t._ms) { if (Math.abs(wx - x1) < 8) part = 'move'; if (wx > x1 + 6 && wx < x1 + 16) part = 'link'; }
    else if (wx >= x1 - 2 && wx <= x2 + 14) { part = wx > x2 + 2 ? 'link' : (wx > x2 - 6 ? 'resize' : 'move'); }
    return { wx, wy, row, t, part };
  }
  $('#gcan').addEventListener('mousedown', e => {
    if (e.button !== 0) return;
    const h = hit(e); if (!h.t) return;
    if (splitMode && !h.t._sum && !h.t._ms) {
      const t = h.t, c = P._r.calOf(t); const day = G0 + Math.floor(h.wx / PX()); const at = Math.max(1, Math.min(t._d - 1, c.count(t._es, day) - 1));
      if (t._d < 2) { toast('งานต้องยาวอย่างน้อย 2 วันจึงแบ่งได้'); return; }
      splitMode = false; renderToolbar();
      change(() => { t.splits = (t.splits || []).concat([{ at, gap: 2 }]); });
      toast('แบ่งงานหลังวันที่ ' + at + ' (เว้น 2 วัน) · แก้ช่วงได้ที่แท็บ ข้อจำกัด'); return;
    }
    selectTask(h.t.uid, { ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey, fromGantt: true });
    if (!h.part) return;
    if (h.t._sum && h.part !== 'link') return;
    drag = { mode: h.part, t: h.t, row: h.row, x0: h.wx, dd: 0, moved: false, wx: h.wx, wy: h.wy };
  });
  window.addEventListener('mousemove', e => {
    if (drag) {
      const h = hit(e); drag.wx = h.wx; drag.wy = h.wy;
      const dd = Math.round((h.wx - drag.x0) / PX());
      if (Math.abs(h.wx - drag.x0) > 3) drag.moved = true;
      drag.dd = dd; drawGantt(); return;
    }
    if (e.target === $('#gcan')) {
      const h = hit(e); const c = $('#gcan');
      c.style.cursor = splitMode && h.t ? 'col-resize' : h.part === 'resize' ? 'ew-resize' : h.part === 'link' ? 'crosshair' : h.part === 'move' ? (h.t._sum ? 'default' : 'grab') : 'default';
      if (h.t && h.part) showTip(h.t, e.clientX, e.clientY); else hideTip();
    } else hideTip();
  });
  window.addEventListener('mouseup', e => {
    if (!drag) return; const d = drag; drag = null;
    if (!d.moved) { drawGantt(); return; }
    const t = d.t, cal = P._r.cal;
    if (d.mode === 'move' && d.dd) {
      const ns = cal.day(cal.idx(t._es + d.dd));
      change(() => {
        if (t.aStart) { const sh = ns - KP.dn(t.aStart); t.aStart = KP.ds(ns); if (t.aFinish) t.aFinish = KP.ds(KP.dn(t.aFinish) + sh); }
        else if (t.manual) t.mStart = KP.ds(ns);
        else { t.cons = 'SNET'; t.consDate = KP.ds(ns); }
      });
      toast(t.manual ? 'ย้ายงาน Manual ไป ' + F(ns) : 'ตั้งข้อจำกัด "เริ่มไม่ก่อน" ' + F(ns));
    } else if (d.mode === 'resize' && d.dd) {
      change(() => { t.dur = Math.max(1, cal.count(t._es, t._ef + d.dd)); });
    } else if (d.mode === 'link') {
      const h = hit(e);
      if (h.t && h.t !== t) {
        if (h.t.preds.some(l => l.uid === t.uid)) { toast('มีความสัมพันธ์นี้อยู่แล้ว'); drawGantt(); return; }
        change(() => { h.t.preds.push({ uid: t.uid, type: 'FS', lag: 0 }); });
        toast('เชื่อม ' + (t.code || t.name) + ' → ' + (h.t.code || h.t.name) + ' (FS)');
      } else drawGantt();
    } else drawGantt();
  });
  $('#gcan').addEventListener('dblclick', e => { const h = hit(e); if (h.t) { detailTab = 0; renderDetail(); const n = $('#dbody [name=name]'); if (n) n.focus(); } });
  $('#gcan').addEventListener('contextmenu', e => { const h = hit(e); e.preventDefault(); if (h.t) { if (!multi.has(h.t.uid)) selectTask(h.t.uid, {}); ctxMenu(e.clientX, e.clientY); } });
  $('#gcan').addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); zoom(e.deltaY < 0 ? -1 : 1); } else if (e.shiftKey) { e.preventDefault(); $('#gscroll').scrollLeft += e.deltaY; } else wheelBoth(e); }, { passive: false });
  function showTip(t, x, y) {
    const tip = $('#tip');
    tip.innerHTML = '<b>' + esc((t.code ? t.code + ' · ' : '') + t.name) + '</b><div class="g"><span>เริ่ม</span><span>' + F(t._es) + '</span><span>เสร็จ</span><span>' + F(t._ef) + '</span><span>ระยะเวลา</span><span>' + t._d + ' วัน</span><span>ความก้าวหน้า</span><span>' + (+t.pct || 0) + '%</span>' + (t._sum ? '' : '<span>Total Float</span><span>' + t._tf + ' วัน</span>') + (t.blFinish ? '<span>BL เสร็จ</span><span>' + FD(t.blFinish) + '</span>' : '') + '</div>';
    tip.style.display = 'block'; const w = tip.offsetWidth; tip.style.left = Math.min(window.innerWidth - w - 10, x + 14) + 'px'; tip.style.top = (y + 16) + 'px';
  }
  function hideTip() { $('#tip').style.display = 'none'; }
  function zoom(d) {
    const sc = $('#gscroll'); const mid = G0 + (sc.scrollLeft + sc.clientWidth / 2) / PX();
    UI.zoom = Math.max(0, Math.min(ZOOMS.length - 1, UI.zoom + d)); saveUI();
    renderToolbar(); drawGantt(); sc.scrollLeft = (mid - G0) * PX() - sc.clientWidth / 2; drawGantt();
  }
  function revealBar(uid) {
    const t = byUid(uid); if (!t || view !== 'act' || !P._r) return;
    const sc = $('#gscroll'); timeRange(); const x1 = xOf(t._es), x2 = xOf(t._ef + 1);
    if (x1 < sc.scrollLeft + 10 || x1 > sc.scrollLeft + sc.clientWidth - 60) sc.scrollLeft = Math.max(0, x1 - Math.min(160, sc.clientWidth * 0.2));
    else if (x2 > sc.scrollLeft + sc.clientWidth && x2 - x1 < sc.clientWidth) sc.scrollLeft = Math.max(0, x2 - sc.clientWidth + 120);
  }
  function gotoDate(d) { const sc = $('#gscroll'); timeRange(); sc.scrollLeft = Math.max(0, xOf(d) - sc.clientWidth * 0.35); drawGantt(); }

  // ---------- detail panel ----------
  const DTABS = ['ทั่วไป', 'สถานะ/ความคืบหน้า', 'ความสัมพันธ์', 'ทรัพยากร/ต้นทุน', 'ข้อจำกัด', 'บันทึก'];
  // where would a started task be if its actual dates did not pin it?
  function logicStart(task) {
    const Q = KPIO.fromNative(KPIO.toNative(P)); const q = Q.tasks.find(x => x.uid === task.uid);
    q.aStart = ''; q.aFinish = ''; q.pct = 0; Q.settings = Object.assign({}, Q.settings, { noDataDate: true }); KP.schedule(Q);
    return { es: q._es, ef: q._ef };
  }
  // apply a relationship edit immediately: recalc, move a started successor's actual dates along, keep the cursor in the field
  function applyLink(el, mutate, target) {
    const key = { u: el.dataset.u, lk: el.dataset.lk, f: el.dataset.f };
    pushUndo(); mutate();
    if (target && !target._sum && target.aStart) {
      recalc(); const L = logicStart(target);
      if (L.es !== target._es) { target.aStart = KP.ds(L.es); if (target.aFinish) target.aFinish = KP.ds(L.ef); toastOnce(target.uid, 'เลื่อนวันที่จริงของ ' + (target.code || target.name) + ' ตามความสัมพันธ์ (Ctrl+Z เลิกทำ)'); }
    }
    recalc(); setDirty(true); renderAll();
    if (target) revealBar(target.uid); drawGantt();
    const again = $('#dbody').querySelector('[data-u="' + key.u + '"][data-lk="' + key.lk + '"][data-f="' + key.f + '"]');
    if (again) { again.focus(); if (again.type === 'text') try { again.setSelectionRange(99, 99); } catch { } }
  }
  const toasted = new Map();
  function toastOnce(k, m) { const n = Date.now(); if (n - (toasted.get(k) || 0) > 4000) toast(m, 3500); toasted.set(k, n); }
  function dateCell(o, which) {
    if (o._sum) return '<span>' + F(which === 'start' ? o._es : o._ef) + '</span>';
    const v = which === 'start' ? KP.ds(o._es) : KP.ds(o._ef);
    return '<input type="date" data-dt="' + which + '" data-u="' + o.uid + '" value="' + v + '" style="width:140px">';
  }
  function renderDetail() {
    if (view !== 'act') return;
    const t = selTask();
    $('#dtabs').innerHTML = DTABS.map((n, i) => '<button data-t="' + i + '" class="' + (i === detailTab ? 'on' : '') + '">' + n + '</button>').join('') + '<span class="dsel">' + (t ? esc((t.code || wbsNo[t.uid] || '') + '  ' + t.name) : 'เลือกงานเพื่อดูรายละเอียด') + '</span>' + (t ? '<button class="btn pri" id="dSave" style="margin-left:12px;height:28px" title="ยืนยันการแก้ไข (Enter)">' + ic('save') + 'บันทึก</button>' : '');
    const b = $('#dbody');
    if (!t) { b.innerHTML = '<div class="dempty">คลิกงานในตารางหรือใน Gantt · ดับเบิลคลิกเซลล์เพื่อแก้ไข · ลากปลายแท่งเพื่อเปลี่ยนระยะเวลา · ลากจุดหลังแท่งไปยังงานอื่นเพื่อเชื่อม</div>'; return; }
    const s = t._sum, ro = v => '<div class="ro">' + esc(v) + '</div>';
    const inp = (n, v, type, dis) => '<input name="' + n + '" type="' + (type || 'text') + '" value="' + esc(v == null ? '' : v) + '"' + (dis ? ' disabled' : '') + '>';
    let h = '';
    if (detailTab === 0) {
      h = '<div class="form"><label class="w2">ชื่องาน' + inp('name', t.name) + '</label><label>รหัสงาน' + (s ? ro(wbsNo[t.uid]) : inp('code', t.code)) + '</label>' +
        '<label>ระยะเวลา (วันทำงาน)' + (s ? ro(t._d) : inp('dur', t.dur, 'number')) + '</label><label>ประเภท' + ro(s ? 'งานสรุป (WBS)' : t._ms ? 'Milestone' : 'งาน') + '</label>' +
        '<label>เริ่ม' + ro(F(t._es)) + '</label><label>เสร็จ' + ro(F(t._ef)) + '</label><label>เริ่มช้าสุด (LS)' + ro(F(t._ls)) + '</label><label>เสร็จช้าสุด (LF)' + ro(F(t._lf)) + '</label>' +
        '<label>Total Float' + ro(s ? '-' : t._tf + ' วัน') + '</label><label>Free Float' + ro(s ? '-' : t._ff + ' วัน') + '</label><label>ผู้รับผิดชอบ' + inp('owner', t.owner) + '</label><label>สถานะ' + ro(t._crit ? 'อยู่บนเส้นทางวิกฤต' : 'ปกติ') + '</label>' +
        (s ? '' : '<label>โหมดการคำนวณ<select name="manual"><option value="0">อัตโนมัติ (ตามความสัมพันธ์)</option><option value="1"' + (t.manual ? ' selected' : '') + '>Manual (กำหนดวันเอง)</option></select></label>' + (t.manual ? '<label>วันเริ่ม (Manual)' + inp('mStart', t.mStart, 'date') + '</label>' : '') +
          '<label>ปฏิทินของงาน<select name="cal"><option value="">' + esc(P.calendar.name || 'มาตรฐาน') + ' (โครงการ)</option>' + (P.calendars || []).map(c => '<option value="' + esc(c.id) + '"' + (t.cal === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('') + '</select></label>') +
        (P.codes || []).map(c => '<label>' + esc(c.name) + '<select data-code="' + esc(c.id) + '"><option value=""></option>' + c.values.map(z => '<option value="' + esc(z.v) + '"' + ((t.codes || {})[c.id] === z.v ? ' selected' : '') + '>' + esc(z.v + (z.desc ? ' – ' + z.desc : '')) + '</option>').join('') + '</select></label>').join('') +
        (P.fields || []).map(f => '<label>' + esc(f.name) + (f.type === 'formula' ? ro(fieldVal(t, f)) : f.type === 'flag' ? '<select data-cf="' + f.key + '"><option value="">ไม่</option><option value="1"' + ((t.cf || {})[f.key] ? ' selected' : '') + '>ใช่</option></select>' : '<input data-cf="' + f.key + '" type="' + (f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text') + '" value="' + esc((t.cf || {})[f.key] ?? '') + '">') + '</label>').join('') +
        '<label>สีแท่ง<input type="color" name="color" value="' + esc(t.color || '#4f8df9') + '" style="height:30px;padding:2px"></label><label>แสดงบน Timeline<select name="timeline"><option value="">ไม่</option><option value="1"' + (t.timeline ? ' selected' : '') + '>แสดง</option></select></label></div>';
    } else if (detailTab === 1) {
      h = '<div class="form"><label>% ความก้าวหน้า' + (s ? ro(t.pct + '% (คำนวณจากงานย่อย)') : inp('pct', t.pct, 'number')) + '</label>' +
        '<label>เริ่มจริง' + (s ? ro('') : inp('aStart', t.aStart, 'date')) + '</label><label>เสร็จจริง' + (s ? ro('') : inp('aFinish', t.aFinish, 'date')) + '</label>' +
        '<label>ระยะเวลาคงเหลือ' + ro(s ? '' : t._rem + ' วัน') + '</label><label>BL เริ่ม' + inp('blStart', t.blStart, 'date', s) + '</label><label>BL เสร็จ' + inp('blFinish', t.blFinish, 'date', s) + '</label>' +
        '<label>ส่วนต่าง Baseline' + ro(t.blFinish ? (t._ef - KP.dn(t.blFinish)) + ' วัน (เสร็จ)' : 'ยังไม่มี Baseline') + '</label><label>ต้นทุนจริง (AC)' + (s ? ro(num(sumAC(t))) : inp('aCost', t.aCost, 'number')) + '</label></div>';
    } else if (detailTab === 2) {
      const succ = P.tasks.filter(x => (x.preds || []).some(l => l.uid === t.uid));
      const opts = P.tasks.filter(x => x !== t).map(x => '<option value="' + esc((x.code || ('#' + x.uid)) + ' — ' + x.name) + '">').join('');
      const row = (o, l, kind) => '<tr><td>' + esc(o.code || wbsNo[o.uid]) + '</td><td>' + esc(o.name) + '</td><td><select data-lk="' + kind + '" data-u="' + o.uid + '" data-f="type">' + KP.LTYPES.map(x => '<option' + (x === l.type ? ' selected' : '') + ' value="' + x + '">' + LT[x] + '</option>').join('') + '</select></td><td><input style="width:70px" type="number" data-lk="' + kind + '" data-u="' + o.uid + '" data-f="lag" value="' + (l.lag || 0) + '"></td><td>' + dateCell(o, 'start') + '</td><td>' + dateCell(o, 'finish') + '</td><td><button class="x" data-rm="' + kind + '" data-u="' + o.uid + '">✕</button></td></tr>';
      const head = '<tr><th>รหัส</th><th>ชื่องาน</th><th>ประเภท</th><th>Lag (วัน)</th><th>เริ่ม</th><th>เสร็จ</th><th></th></tr>';
      const started = !s && t.aStart;
      h = '<div style="display:flex;gap:14px;align-items:flex-end;flex-wrap:wrap;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid var(--line)"><div class="h4" style="margin:0 0 6px">งานนี้</div>' +
        '<label class="mut" style="display:flex;flex-direction:column;gap:3px;font-size:12px">' + (started ? 'เริ่มจริง' : 'เริ่ม') + dateCell(t, 'start') + '</label><label class="mut" style="display:flex;flex-direction:column;gap:3px;font-size:12px">' + (t.aFinish ? 'เสร็จจริง' : 'เสร็จ') + dateCell(t, 'finish') + '</label>' +
        '<label class="mut" style="display:flex;flex-direction:column;gap:3px;font-size:12px">ระยะเวลา (วัน)' + (s ? '<div class="ro">' + t._d + '</div>' : '<input type="number" name="dur" value="' + t.dur + '" style="width:90px">') + '</label>' +
        (started ? '<div style="flex:1;min-width:260px;font-size:12px;color:var(--warn);padding:6px 10px;border:1px solid rgba(251,191,36,.35);border-radius:8px">⚠ งานนี้เริ่มแล้ว (มีวันที่จริง) การแก้ความสัมพันธ์/Lag จะไม่เลื่อนวันของงานนี้ เหมือน MS Project และ P6 — ถ้าต้องการเลื่อน ให้แก้วันเริ่มจริงที่ช่องด้านซ้าย หรือตั้ง % เป็น 0</div>' : '') + '</div>' +
        '<datalist id="tl">' + opts + '</datalist><div class="cols2"><div><div class="h4">งานก่อนหน้า (Predecessors)</div><table class="minitbl">' + head + t.preds.map(l => { const o = byUid(l.uid); return o ? row(o, l, 'p') : ''; }).join('') + '</table><div style="display:flex;gap:6px;margin-top:8px"><input list="tl" id="addP" placeholder="พิมพ์รหัสหรือชื่องาน" style="flex:1"><button class="btn" data-addl="p">+ เพิ่ม</button></div></div>' +
        '<div><div class="h4">งานถัดไป (Successors)</div><table class="minitbl">' + head + succ.map(o => row(o, o.preds.find(l => l.uid === t.uid), 's')).join('') + '</table><div style="display:flex;gap:6px;margin-top:8px"><input list="tl" id="addS" placeholder="พิมพ์รหัสหรือชื่องาน" style="flex:1"><button class="btn" data-addl="s">+ เพิ่ม</button></div></div></div>';
    } else if (detailTab === 3) {
      const opts = P.resources.map(r => '<option value="' + r.uid + '">' + esc(r.name) + '</option>').join('');
      h = '<div class="cols2"><div><div class="h4">การมอบหมายทรัพยากร</div>' + (s ? '<div class="mut">มอบหมายได้เฉพาะงานย่อย</div>' : '<table class="minitbl"><tr><th>ทรัพยากร</th><th>ประเภท</th><th>จำนวน/วัน</th><th>อัตรา</th><th>รวม</th><th></th></tr>' +
        (t.res || []).map((a, k) => { const r = P.resources.find(x => x.uid === a.r); if (!r) return ''; return '<tr><td>' + esc(r.name) + '</td><td>' + (r.type === 'material' ? 'วัสดุ' : 'แรงงาน') + '</td><td><input type="number" step="0.1" style="width:80px" data-ra="' + k + '" value="' + a.units + '"></td><td>' + num(r.rate) + '</td><td>' + num(resCost(t, a)) + '</td><td><button class="x" data-rr="' + k + '">✕</button></td></tr>'; }).join('') +
        '</table><div style="display:flex;gap:6px;margin-top:8px"><select id="addR" style="flex:1">' + opts + '</select><input id="addRU" type="number" value="1" step="0.1" style="width:80px"><button class="btn" data-addr="1">+ มอบหมาย</button></div>') + '</div>' +
        '<div><div class="h4">ต้นทุน</div><div class="form"><label>ต้นทุนคงที่ (บาท)' + (s ? ro('') : inp('cost', t.cost, 'number')) + '</label><label>ต้นทุนทรัพยากร' + ro(num(s ? 0 : (t.res || []).reduce((a, x) => a + resCost(t, x), 0))) + '</label><label>งบประมาณรวม (BAC)' + ro(num(budget(t))) + '</label><label>ต้นทุนจริง (AC)' + ro(num(s ? sumAC(t) : t.aCost)) + '</label></div></div></div>';
    } else if (detailTab === 4) {
      const spl = (t.splits || []);
      const splitHtml = s ? '' : '<div class="h4" style="margin-top:14px">แบ่งช่วงงาน (Split)</div><table class="minitbl" style="max-width:520px"><tr><th>หยุดหลังทำไปแล้ว (วัน)</th><th>หยุดนาน (วันทำงาน)</th><th></th></tr>' + spl.map((x, k) => '<tr><td><input type="number" data-sp="' + k + '" data-f="at" value="' + x.at + '"></td><td><input type="number" data-sp="' + k + '" data-f="gap" value="' + x.gap + '"></td><td><button class="x" data-sprm="' + k + '">✕</button></td></tr>').join('') + '</table><button class="btn" data-spadd="1" style="margin-top:6px">+ เพิ่มช่วงหยุด</button>';
      h = s ? '<div class="form"><label>Deadline' + inp('deadline', t.deadline, 'date') + '</label></div>' : '<div class="form"><label>Deadline (เส้นตาย)' + inp('deadline', t.deadline, 'date') + '</label><label>ประเภทข้อจำกัด<select name="cons">' + Object.keys(CONS).map(k => '<option value="' + k + '"' + (t.cons === k ? ' selected' : '') + '>' + CONS[k] + '</option>').join('') + '</select></label><label>วันที่ข้อจำกัด' + inp('consDate', t.consDate, 'date', t.cons === 'ASAP' || t.cons === 'ALAP') + '</label>' +
        '<label class="w2">คำอธิบาย<div class="ro" style="border-style:solid;color:var(--ink2)">' + ({ ASAP: 'เริ่มเร็วที่สุดตามความสัมพันธ์', ALAP: 'เลื่อนไปช้าที่สุดโดยไม่กระทบวันเสร็จ', SNET: 'เริ่มได้ไม่ก่อนวันที่กำหนด (ลากแท่งจะตั้งค่านี้ให้อัตโนมัติ)', SNLT: 'ต้องเริ่มไม่หลังวันที่กำหนด มีผลต่อ Float', FNET: 'เสร็จไม่ก่อนวันที่กำหนด', FNLT: 'ต้องเสร็จไม่หลังวันที่กำหนด หากช้ากว่าจะเกิด Float ติดลบ', MSO: 'บังคับวันเริ่ม (ข้อจำกัดแข็ง)', MFO: 'บังคับวันเสร็จ (ข้อจำกัดแข็ง)' }[t.cons || 'ASAP']) + (t._late ? ' · <b style="color:var(--crit)">เสร็จช้ากว่า Deadline</b>' : '') + '</div></label></div>' + splitHtml;
    } else {
      h = '<textarea name="notes" style="width:100%;height:calc(100% - 4px);min-height:120px;resize:none" placeholder="บันทึกรายละเอียด เงื่อนไข หรือข้อสังเกตของงานนี้">' + esc(t.notes) + '</textarea>';
    }
    b.innerHTML = h;
  }
  // every edited field in the panel is marked dirty; Save / Enter applies them all at once
  let lagT = 0;
  $('#dbody').addEventListener('input', e => {
    const el = e.target; if (!el.matches('input,select,textarea')) return;
    if (el.dataset.lk && el.dataset.f === 'lag') { // real-time: every spinner click / keystroke moves the bars
      el.dataset.dirty = '1';
      if (el.value === '' || el.value === '-') return;
      clearTimeout(lagT); lagT = setTimeout(() => el.isConnected && el.dispatchEvent(new Event('change', { bubbles: true })), 120);
      return;
    }
    el.dataset.dirty = '1';
  });
  function applyDirty() {
    clearTimeout(lagT);
    const list = [...$('#dbody').querySelectorAll('[data-dirty="1"]')];
    for (const el of list) { if (!el.isConnected) continue; el.dataset.dirty = ''; el.dispatchEvent(new Event('change', { bubbles: true })); }
    return list.length;
  }
  function commitDetail() {
    applyDirty();
    recalc(); renderAll(); if (sel != null) { revealBar(sel); drawGantt(); } toast('บันทึกการแก้ไขแล้ว · คำนวณแผนใหม่');
  }
  $('#dbody').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input:not([list]),select')) { e.preventDefault(); if (!applyDirty()) e.target.blur(); } });
  // date boxes: typing day/month/year must not re-plan after every digit (typing "12" would stop at "1").
  // Typed dates apply when leaving the box, on Enter or on บันทึก; a date picked from the calendar applies at once.
  { const typed = new WeakMap();
    $('#dbody').addEventListener('keydown', e => { if (e.target.matches('input[type=date]') && e.key !== 'Enter' && e.key !== 'Tab') typed.set(e.target, Date.now()); }, true);
    $('#dbody').addEventListener('change', e => { const el = e.target; if (!e.isTrusted || !el.matches('input[type=date]')) return; if (Date.now() - (typed.get(el) || 0) < 4000) { e.stopImmediatePropagation(); el.dataset.dirty = '1'; } }, true);
    $('#dbody').addEventListener('mousedown', e => { if (e.target.matches && e.target.matches('input[type=date]')) typed.delete(e.target); }, true);
    $('#dbody').addEventListener('focusout', e => { const el = e.target; if (el.matches && el.matches('input[type=date]') && el.dataset.dirty === '1') setTimeout(() => { if (el.isConnected && el.dataset.dirty === '1' && document.activeElement !== el) { el.dataset.dirty = ''; typed.delete(el); el.dispatchEvent(new Event('change', { bubbles: true })); } }, 0); });
  }
  $('#dtabs').addEventListener('mousedown', e => { if (e.target.closest('#dSave')) { e.preventDefault(); commitDetail(); } });
  $('#dtabs').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { detailTab = +b.dataset.t; renderDetail(); } });
  $('#dbody').addEventListener('change', e => {
    const t = selTask(); if (!t) return; const el = e.target; el.dataset.dirty = '';
    if (el.name) {
      const n = el.name, v = el.value;
      if (n === 'pct') return change(() => setPct(t, v));
      if (n === 'dur') return change(() => { t.dur = Math.max(0, Math.round(+v || 0)); });
      if (n === 'code') { if (P.tasks.some(x => x !== t && x.code === v.trim())) { toast('รหัสงานซ้ำ'); renderDetail(); return; } }
      if (n === 'aStart' || n === 'aFinish') return setField(t, n === 'aStart' ? 'as' : 'af', v);
      if (n === 'manual') return change(() => { t.manual = v === '1'; if (t.manual && !t.mStart) t.mStart = KP.ds(t._es); });
      if (n === 'timeline') return change(() => { t.timeline = v === '1'; });
      return change(() => { t[n] = ['cost', 'aCost'].includes(n) ? (+v || 0) : (n === 'code' ? v.trim() : v); if (n === 'cons' && (v === 'ASAP' || v === 'ALAP')) t.consDate = ''; if (n === 'cons' && v !== 'ASAP' && v !== 'ALAP' && !t.consDate) t.consDate = KP.ds(/^F|MFO/.test(v) ? t._ef : t._es); });
    }
    if (el.dataset.dt) { const o = byUid(+el.dataset.u); if (o && el.value) setField(o, el.dataset.dt, el.value); return; }
    if (el.dataset.lk) {
      const o = byUid(+el.dataset.u); const succ = el.dataset.lk === 's';
      const link = succ ? o.preds.find(l => l.uid === t.uid) : t.preds.find(l => l.uid === o.uid);
      applyLink(el, () => { if (el.dataset.f === 'type') link.type = el.value; else link.lag = Math.round(+el.value || 0); }, succ ? o : t);
      return;
    }
    if (el.dataset.ra != null) return change(() => { t.res[+el.dataset.ra].units = +el.value || 0; });
    if (el.dataset.code) return change(() => { t.codes = t.codes || {}; t.codes[el.dataset.code] = el.value; });
    if (el.dataset.cf) { const f = P.fields.find(x => x.key === el.dataset.cf); return change(() => { t.cf = t.cf || {}; t.cf[f.key] = f.type === 'number' ? (+el.value || 0) : f.type === 'flag' ? el.value === '1' : el.value; }); }
    if (el.dataset.sp != null) return change(() => { t.splits[+el.dataset.sp][el.dataset.f] = Math.max(0, Math.round(+el.value || 0)); });
  });
  $('#dbody').addEventListener('click', e => {
    const t = selTask(); if (!t) return; const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.rm) { const o = byUid(+b.dataset.u); return change(() => { if (b.dataset.rm === 'p') t.preds = t.preds.filter(l => l.uid !== o.uid); else o.preds = o.preds.filter(l => l.uid !== t.uid); }); }
    if (b.dataset.addl) {
      const inpV = $(b.dataset.addl === 'p' ? '#addP' : '#addS').value; const key = inpV.split(' — ')[0].trim();
      const o = P.tasks.find(x => (x.code || ('#' + x.uid)) === key) || P.tasks.find(x => x.name === inpV.trim());
      if (!o || o === t) return toast('ไม่พบงาน');
      return change(() => { if (b.dataset.addl === 'p') { if (!t.preds.some(l => l.uid === o.uid)) t.preds.push({ uid: o.uid, type: 'FS', lag: 0 }); } else { if (!o.preds.some(l => l.uid === t.uid)) o.preds.push({ uid: t.uid, type: 'FS', lag: 0 }); } });
    }
    if (b.dataset.rr != null) return change(() => { t.res.splice(+b.dataset.rr, 1); });
    if (b.dataset.sprm != null) return change(() => { t.splits.splice(+b.dataset.sprm, 1); });
    if (b.dataset.spadd) { if (t._d < 2) return toast('งานต้องยาวอย่างน้อย 2 วัน'); return change(() => { t.splits = (t.splits || []).concat([{ at: Math.max(1, Math.floor(t._d / 2)), gap: 2 }]); }); }
    if (b.dataset.addr) { const r = +$('#addR').value; if (!r) return toast('ยังไม่มีทรัพยากร — เพิ่มที่เมนูทรัพยากร'); return change(() => { t.res.push({ r, units: +$('#addRU').value || 1 }); }); }
  });

  // ---------- cost helpers ----------
  function resCost(t, a) { const r = P.resources.find(x => x.uid === a.r); if (!r) return 0; return (+a.units || 0) * (+r.rate || 0) * Math.max(1, t._d || t.dur || 0); }
  function budget(t) {
    if (t._sum) { const i = idxOf(t.uid), e = KP.descEnd(P, i); let s = 0; for (let j = i + 1; j < e; j++) if (!P.tasks[j]._sum) s += budget(P.tasks[j]); return s; }
    return (+t.cost || 0) + (t.res || []).reduce((a, x) => a + resCost(t, x), 0);
  }
  function sumAC(t) { const i = idxOf(t.uid), e = KP.descEnd(P, i); let s = 0; for (let j = i + 1; j < e; j++) if (!P.tasks[j]._sum) s += +P.tasks[j].aCost || 0; return s; }

  // ---------- commands ----------
  function addTask(ms) {
    let at = P.tasks.length, lvl = 1;
    const t0 = selTask();
    if (t0) { const i = idxOf(t0.uid); if (t0._sum && !t0.collapsed) { at = i + 1; lvl = t0.level + 1; } else { at = KP.descEnd(P, i); lvl = t0.level; } }
    else if (P.tasks.length) lvl = P.tasks[P.tasks.length - 1].level;
    const t = KP.newTask(P, { code: KP.nextCode(P), name: ms ? 'Milestone ใหม่' : 'งานใหม่', dur: ms ? 0 : 5, level: lvl });
    change(() => { P.tasks.splice(at, 0, t); });
    sel = t.uid; multi.clear(); computeRows(); ensureVisible(t.uid); renderAll();
    setTimeout(() => { const td = document.querySelector('.tr[data-u="' + t.uid + '"] .c-name'); if (td) editCell(t.uid, 'name', td); }, 20);
  }
  async function delTasks() {
    const s = selected(); if (!s.length) return toast('ยังไม่ได้เลือกงาน');
    const kill = new Set();
    for (const t of s) { const i = idxOf(t.uid), e = KP.descEnd(P, i); for (let j = i; j < e; j++) kill.add(P.tasks[j].uid); }
    if (kill.size > 1 && !(await confirmBox('ลบงาน', 'ลบ ' + kill.size + ' งาน (รวมงานย่อย) ใช่หรือไม่? สามารถกด Ctrl+Z เพื่อเลิกทำได้'))) return;
    const r = rows.indexOf(idxOf(s[0].uid));
    change(() => { P.tasks = P.tasks.filter(t => !kill.has(t.uid)); for (const t of P.tasks) t.preds = t.preds.filter(l => !kill.has(l.uid)); });
    multi.clear(); computeRows(); const n = rows[Math.min(r, rows.length - 1)]; sel = n != null ? P.tasks[n].uid : null; renderAll();
  }
  function indent(d) {
    const t = selTask(); if (!t) return; const i = idxOf(t.uid), e = KP.descEnd(P, i);
    if (d > 0) { if (i === 0 || P.tasks[i - 1].level < t.level) return toast('เยื้องเข้าไม่ได้: ไม่มีงานแม่ด้านบน'); }
    else if (t.level <= 1) return;
    change(() => { for (let j = i; j < e; j++) P.tasks[j].level += d; });
  }
  function moveBlock(d) {
    const t = selTask(); if (!t) return; const i = idxOf(t.uid), e = KP.descEnd(P, i);
    if (d < 0) {
      let j = i - 1; while (j >= 0 && P.tasks[j].level > t.level) j--;
      if (j < 0 || P.tasks[j].level < t.level) return;
      change(() => { const blk = P.tasks.splice(i, e - i); P.tasks.splice(j, 0, ...blk); });
    } else {
      if (e >= P.tasks.length || P.tasks[e].level < t.level) return;
      const e2 = KP.descEnd(P, e);
      change(() => { const nb = P.tasks.splice(e, e2 - e); P.tasks.splice(i, 0, ...nb); });
    }
  }
  function linkSel() {
    const s = selected().sort((a, b) => idxOf(a.uid) - idxOf(b.uid));
    if (s.length < 2) return toast('เลือกอย่างน้อย 2 งาน (กด Ctrl หรือ Shift ค้างแล้วคลิก)');
    change(() => { for (let k = 1; k < s.length; k++) if (!s[k].preds.some(l => l.uid === s[k - 1].uid)) s[k].preds.push({ uid: s[k - 1].uid, type: 'FS', lag: 0 }); });
  }
  function unlinkSel() {
    const s = selected(); if (!s.length) return;
    const set = new Set(s.map(t => t.uid));
    change(() => { if (s.length === 1) { const t = s[0]; t.preds = []; P.tasks.forEach(x => x.preds = x.preds.filter(l => l.uid !== t.uid)); } else for (const t of s) t.preds = t.preds.filter(l => !set.has(l.uid)); });
  }
  function popMenu(x, y, items) {
    const m = $('#menuPop');
    m.innerHTML = items.map((it, k) => it === '-' ? '<hr>' : it.h ? '<div class="ph">' + esc(it.h) + '</div>' : '<button data-k="' + k + '">' + (it.chk != null ? '<span style="margin:0;width:14px;color:var(--acc2)">' + (it.chk ? '✓' : '') + '</span>' : '') + esc(it.t) + (it.s ? '<span>' + esc(it.s) + '</span>' : '') + '</button>').join('');
    m.style.display = 'block';
    const w = m.offsetWidth, h = m.offsetHeight;
    m.style.left = Math.min(x, window.innerWidth - w - 8) + 'px'; m.style.top = Math.min(y, window.innerHeight - h - 8) + 'px';
    m.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const it = items[+b.dataset.k]; if (!it.keep) closeMenu(); it.f(); if (it.keep) popMenu(x, y, items.map(z => z.refresh ? z.refresh() : z)); };
  }
  function closeMenu() { $('#menuPop').style.display = 'none'; document.querySelectorAll('#menus button').forEach(b => b.classList.remove('on')); }
  document.addEventListener('mousedown', e => { if (!e.target.closest('#menuPop') && !e.target.closest('#menus') && !e.target.closest('[data-c]')) closeMenu(); });
  function ctxMenu(x, y) {
    popMenu(x, y, [
      { t: 'เพิ่มงาน', s: 'Insert', f: () => addTask() }, { t: 'เพิ่ม Milestone', f: () => addTask(true) }, '-',
      { t: 'เยื้องเข้า', s: 'Alt+Shift+→', f: () => indent(1) }, { t: 'เยื้องออก', s: 'Alt+Shift+←', f: () => indent(-1) },
      { t: 'เลื่อนขึ้น', s: 'Ctrl+↑', f: () => moveBlock(-1) }, { t: 'เลื่อนลง', s: 'Ctrl+↓', f: () => moveBlock(1) }, '-',
      { t: 'เชื่อมงานที่เลือก (FS)', s: 'Ctrl+F2', f: linkSel }, { t: 'ยกเลิกการเชื่อม', f: unlinkSel }, '-',
      { t: 'ไปที่แท่งงาน', f: () => { const t = selTask(); if (t) gotoDate(t._es); } }, { t: 'รายละเอียดความสัมพันธ์', f: () => { detailTab = 2; renderDetail(); } }, '-',
      { t: 'ลบ', s: 'Delete', f: delTasks }
    ]);
  }
  function cmd(c, el) {
    const r = el && el.getBoundingClientRect ? el.getBoundingClientRect() : { left: 200, bottom: 100 };
    const M = {
      add: () => addTask(), addms: () => addTask(true), del: delTasks, ind: () => indent(1), out: () => indent(-1), mup: () => moveBlock(-1), mdown: () => moveBlock(1),
      link: linkSel, unlink: unlinkSel,
      present: () => window.KPV && KPV.presOpen(),
      manual: () => { const sl = selected().filter(t => !t._sum); if (!sl.length) return toast('เลือกงานก่อน'); const on = !sl[0].manual; change(() => sl.forEach(t => { t.manual = on; if (on) t.mStart = KP.ds(t._es); })); toast(on ? 'ตั้งเป็นงาน Manual (ไม่เลื่อนตามความสัมพันธ์)' : 'ตั้งเป็นอัตโนมัติ'); },
      split: () => { splitMode = !splitMode; renderToolbar(); if (splitMode) toast('คลิกบนแท่งงานตรงตำแหน่งที่ต้องการแบ่ง'); },
      group: () => popMenu(r.left, r.bottom + 4, GROUPS().map(([k, t]) => ({ t, chk: (UI.groupBy || '') === k, f: () => { UI.groupBy = k; saveUI(); renderAll(); } }))), zin: () => zoom(-1), zout: () => zoom(1), gotodd: () => gotoDate(KP.dn(P.dataDate)),
      wbs: () => { wbsOnly = !wbsOnly; renderSide(); renderAll(); },
      collapse: () => { P.tasks.forEach(t => { if (t._sum) t.collapsed = true; }); renderAll(); }, expand: () => { P.tasks.forEach(t => t.collapsed = false); renderAll(); },
      filter: () => popMenu(r.left, r.bottom + 4, [...[['all', 'ทุกงาน'], ['crit', 'งานวิกฤต'], ['open', 'ยังไม่เสร็จ'], ['prog', 'กำลังดำเนินการ'], ['ms', 'Milestone'], ['manual', 'งาน Manual'], ['late', 'ช้ากว่า Baseline'], ['late2', 'เลย Deadline'], ['neg', 'Float ติดลบ']].map(([k, t]) => ({ t, chk: filter === k, f: () => { filter = k; renderAll(); } })),
        '-', { h: 'ตัวกรองกำหนดเอง' }, ...(P.settings.filters || []).map((cf, k) => ({ t: cf.name, chk: filter === 'x:' + k, f: () => { filter = 'x:' + k; renderAll(); } })), { t: '+ สร้าง/แก้ไขตัวกรอง...', f: filterEditor }]),
      cols: () => { const mk = () => COLS.map(c2 => ({ t: c2.t, chk: UI.cols.includes(c2.k), keep: 1, f: () => { if (c2.k === 'name') return; if (UI.cols.includes(c2.k)) UI.cols = UI.cols.filter(x => x !== c2.k); else UI.cols = COLS.map(x => x.k).filter(k => k === c2.k || UI.cols.includes(k)); saveUI(); renderHead(); renderTable(); } })); const items = mk(); items.forEach(it => it.refresh = () => mk()[items.indexOf(it)]); popMenu(r.left, r.bottom + 4, items); },
      show: () => { const mk = () => [...[['showTimeline', 'Timeline ด้านบน'], ['tracking', 'Tracking Gantt'], ['showBL', 'แท่ง Baseline'], ['showLinks', 'เส้นความสัมพันธ์'], ['showLabels', 'ชื่องานบนแท่ง'], ['showCritical', 'เน้นเส้นทางวิกฤต (สีแดง)']].map(([k, t]) => ({ t, chk: !!UI[k], keep: 1, f: () => { UI[k] = !UI[k]; saveUI(); applyLayout(); renderTable(); drawGantt(); } })), '-', { h: 'Baseline ที่แสดง' }, ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(n => n === 0 || P.tasks.some(t => (t.bl || {})[n])).map(n => ({ t: 'Baseline ' + n, chk: (UI.blNo || 0) === n, keep: 1, f: () => { UI.blNo = n; saveUI(); renderTable(); drawGantt(); } }))]; const items = mk(); items.forEach((it, i) => { if (typeof it === 'object') it.refresh = () => mk()[i]; }); popMenu(r.left, r.bottom + 4, items); },
      export: () => popMenu(r.left - 180, r.bottom + 4, [{ t: 'ส่งออก Microsoft Project XML', f: exportXML }, { t: 'ส่งออก Primavera P6 (XML / XER)', f: () => KPV.exportP6() }, { t: 'ส่งออก Excel (.xlsx)', f: exportXLSX }, { t: 'ส่งออก CSV', f: exportCSV }, { t: 'ส่งออก PDF...', f: exportPDF }, { t: 'พิมพ์...', f: printGantt }, { t: 'ส่งออกภาพ Gantt (PNG)', f: exportPNG }])
    };
    (M[c] || (() => { }))();
  }

  // ---------- top menus ----------
  const MENUS = {
    'ไฟล์': () => [
      { t: 'ใหม่', s: 'Ctrl+N', f: newFile }, { t: 'ใหม่จากเทมเพลต: บ้าน 2 ชั้น', f: () => KPV.houseTemplate() }, { t: 'เปิด...', s: 'Ctrl+O', f: () => openDlg('any') }, { t: 'บันทึก', s: 'Ctrl+S', f: () => saveFile() }, { t: 'บันทึกเป็น...', s: 'Ctrl+Shift+S', f: () => saveFile(true) }, '-',
      { t: 'เปิดไฟล์ Microsoft Project (.mpp)...', f: () => openDlg('mpp') }, { t: 'นำเข้า Microsoft Project XML...', f: () => openDlg('xml') }, { t: 'นำเข้างานจาก Excel / CSV / BOQ...', f: () => KPV.importDialog() }, { t: 'นำเข้า Primavera P6 XER...', f: () => openDlg('xer') }, '-',
      { t: 'ส่งออก Microsoft Project XML...', f: exportXML }, { t: 'ส่งออก Primavera P6 (XML / XER)...', f: () => KPV.exportP6() }, { t: 'ส่งออก Excel (.xlsx) พร้อม Gantt...', f: exportXLSX }, { t: 'ส่งออก CSV...', f: exportCSV }, { t: 'ส่งออก PDF (ตั้งหน้ากระดาษ)...', f: exportPDF }, { t: 'ส่งออกภาพ Gantt (PNG)...', f: exportPNG }, '-', { t: 'พิมพ์...', s: 'Ctrl+P', f: printGantt }, '-', { t: 'เผยแพร่ขึ้นเว็บ (GitHub)', f: () => KPV.publishWeb(false) }, { t: 'ตั้งค่าการเผยแพร่เว็บ...', f: () => KPV.webSettings() }, '-',
      { h: 'ไฟล์ล่าสุด' }, ...recentCache.slice(0, 6).map(p => ({ t: p.split(/[\\/]/).pop(), f: () => openPath(p) })), '-',
      { t: 'เปิดโครงการตัวอย่าง', f: openSample }, ...(window.KPL && KPL.owner ? [{ t: '👤 สร้าง ID ผู้ใช้...', f: () => KPL.admin() }] : []), ...(window.KPL ? [{ t: 'ออกจากระบบ', f: () => KPL.signOut() }] : []), { t: 'ออก', s: 'Alt+F4', f: () => window.close() }
    ],
    'แผนงาน': () => [
      { t: 'เพิ่มงาน', s: 'Insert', f: () => addTask() }, { t: 'เพิ่ม Milestone', f: () => addTask(true) }, { t: 'ลบงาน', s: 'Delete', f: delTasks }, '-',
      { t: 'เยื้องเข้า', s: 'Alt+Shift+→', f: () => indent(1) }, { t: 'เยื้องออก', s: 'Alt+Shift+←', f: () => indent(-1) }, { t: 'เชื่อมงานที่เลือก', s: 'Ctrl+F2', f: linkSel }, { t: 'ยกเลิกการเชื่อม', s: 'Ctrl+Shift+F2', f: unlinkSel }, '-',
      { t: 'เพิ่มงานทำซ้ำ (Recurring)...', f: recurringTask }, { t: 'สลับ Manual / อัตโนมัติ', f: () => cmd('manual') }, { t: 'แบ่งงาน (Split)', f: () => cmd('split') }, '-',
      { t: 'บันทึกความก้าวหน้า (Snapshot)...', f: () => KPV.takeSnapshot() }, { t: 'คำนวณแผนใหม่', s: 'F9', f: f9 }, { t: 'ตั้ง Data Date...', f: setDataDate }, { t: 'กำหนด Baseline...', f: () => setBaseline() }, { t: 'เกลี่ยทรัพยากร (Leveling)...', f: () => window.KPV && KPV.levelDialog() }, { t: 'ข้อมูลโครงการ...', f: projInfo }
    ],
    'มุมมอง': () => [
      { t: 'กิจกรรม (Gantt)', f: () => go('act') }, { t: 'WBS', f: () => go('wbs') }, { t: 'ภาพรวม', f: () => go('dash') }, { t: 'Network Diagram', f: () => go('net') }, { t: 'ปฏิทินงาน', f: () => go('calv') }, { t: 'Task Usage', f: () => go('tusage') }, { t: 'Resource Usage', f: () => go('rusage') }, { t: 'Team Planner', f: () => go('team') }, { t: 'รายงาน', f: () => go('rep') }, '-',
      { t: 'โหมดนำเสนอ', s: 'Shift+F5', f: () => KPV.presOpen() }, { t: 'Timeline', chk: !!UI.showTimeline, f: () => { UI.showTimeline = !UI.showTimeline; saveUI(); applyLayout(); } }, { t: 'Tracking Gantt', chk: !!UI.tracking, f: () => { UI.tracking = !UI.tracking; saveUI(); drawGantt(); } },
      { t: 'ขยายมาตราส่วน', s: 'Ctrl+ล้อเมาส์', f: () => zoom(-1) }, { t: 'ย่อมาตราส่วน', f: () => zoom(1) }, { t: 'ไปที่ Data Date', f: () => gotoDate(KP.dn(P.dataDate)) }, '-',
      { t: 'แสดง Baseline', chk: UI.showBL, f: () => { UI.showBL = !UI.showBL; saveUI(); drawGantt(); } }, { t: 'เลือกธีมสี...', f: themeDialog }, { t: 'โหมดสว่าง/มืด', f: toggleTheme }, { t: 'เต็มจอ', s: 'F11', f: () => api.toggleFull() }
    ],
    'ช่วยเหลือ': () => [{ t: 'ตรวจหาอัปเดต', s: 'F5', f: () => updateNow() }, { t: 'กลับไปใช้เวอร์ชันที่ติดตั้งไว้', f: async () => { if (await confirmBox('กลับไปใช้เวอร์ชันที่ติดตั้ง', 'ลบหน้าจอที่อัปเดตจากเว็บ แล้วใช้เวอร์ชันที่มากับตัวติดตั้ง?')) { LS('draft', { path: filePath, data: snapshot(), dirty }); api.resetUI(); } } }, '-', { t: 'คีย์ลัด', f: showKeys }, { t: 'วิธีตั้งค่า GitHub (เผยแพร่เว็บ)', f: () => KPV.helpGitHub() }, { t: 'เปิดไฟล์ .mpp ได้อย่างไร', f: mppHelp }, { t: 'เกี่ยวกับ KenPlan', f: about }]
  };
  let recentCache = [];
  $('#menus').innerHTML = Object.keys(MENUS).map(k => '<button data-m="' + k + '">' + k + ic('chevD') + '</button>').join('');
  $('#menus').addEventListener('click', async e => {
    const b = e.target.closest('[data-m]'); if (!b) return;
    if (b.classList.contains('on')) return closeMenu();
    if (b.dataset.m === 'ไฟล์') recentCache = await api.recent();
    closeMenu(); b.classList.add('on'); const r = b.getBoundingClientRect(); popMenu(r.left, r.bottom + 4, MENUS[b.dataset.m]());
  });
  $('#menus').addEventListener('mouseover', e => { const b = e.target.closest('[data-m]'); const open = document.querySelector('#menus button.on'); if (b && open && open !== b) b.click(); });

  // ---------- file ops ----------
  function loadProject(p, path) {
    P = p; filePath = path || null; undoS.length = 0; redoS.length = 0; sel = null; multi.clear(); filter = 'all'; search = '';
    recalc(); setDirty(false); renderAll(); setTimeout(() => gotoDate(KP.dn(P.dataDate)), 30);
    if (P._r.cycle) modal('คำเตือน', '<p>พบความสัมพันธ์วนซ้ำ (loop) ในแผนงาน บางงานอาจคำนวณวันที่ไม่ถูกต้อง กรุณาตรวจสอบที่เมนู "ตรวจแผน"</p>');
  }
  async function guardDirty() {
    if (!dirty) return true;
    const r = await modal('ยังไม่ได้บันทึก', '<p>แผนงานปัจจุบันมีการแก้ไขที่ยังไม่ได้บันทึก</p>', [{ t: 'ยกเลิก', v: 'c' }, { t: 'ไม่บันทึก', v: 'n' }, { t: 'บันทึก', v: 's', pri: 1 }]);
    if (r === 's') return !!(await saveFile());
    return r === 'n';
  }
  async function newFile() { if (!(await guardDirty())) return; const p = KP.newProject(); p.tasks.push(KP.newTask(p, { code: 'A1000', name: 'เริ่มโครงการ', dur: 0 })); loadProject(p); projInfo(); }
  async function openSample() { if (!(await guardDirty())) return; loadProject(KPSample()); }
  async function openDlg(kind) { if (!(await guardDirty())) return; const o = await api.open(kind); if (o) openObj(o); }
  async function openPath(p) { if (!(await guardDirty())) return; const o = await api.openPath(p); if (o && !o.error) openObj(o); else toast('เปิดไฟล์ไม่ได้'); }
  const CONV = /^\.(mpp|mpt|mpx|pp|ppx|gan|pod|sdef|planner|pmxml)$/;
  async function openObj(o) {
    try {
      if (o.ext === '.kenplan') return loadProject(KPIO.fromNative(o.text), o.path);
      const needConv = o.isBinary || CONV.test(o.ext) || (o.ext === '.xml' && !/<Project[\s>]/.test(o.text.slice(0, 4000)));
      if (needConv) {
        if (!api.convert) return mppHelp();
        $('#modal').classList.remove('on');
        modal('กำลังเปิดไฟล์', '<p>กำลังอ่าน <b>' + esc(o.name) + '</b> ...</p><p class="mut">ไฟล์ใหญ่อาจใช้เวลา 5–20 วินาที</p>', []);
        const r = await api.convert(o.path);
        $('#modal').classList.remove('on');
        if (!r || r.error) throw new Error('อ่านไฟล์ไม่สำเร็จ: ' + ((r && r.error) || '') + (o.ext === '.mpp' ? (/main class|mpxj\.jar|ClassNotFound|ไม่ครบ/i.test((r && r.error) || '') ? '\n\n(ตัวอ่านไฟล์ .mpp ในเครื่องนี้ไม่ครบหรือเรียกไม่ได้ — ติดตั้ง KenPlan_Setup เวอร์ชันล่าสุดทับของเดิม ถ้ายังไม่ได้ส่งไฟล์ mpp.log ในโฟลเดอร์ข้อมูลโปรแกรมมาให้ตรวจ)' : '\n(ไฟล์อาจมีรหัสผ่าน เสียหาย หรือเป็นเวอร์ชันที่ไม่รองรับ — ลองบันทึกเป็น XML จาก MS Project แทน)') : ''));
        loadProject(KPIO.fromMSPDI(r.text), null); setDirty(true);
        return toast('เปิด ' + o.name + ' แล้ว (' + P.tasks.length + ' รายการ) · บันทึกเป็น .kenplan หรือส่งออก XML ได้', 4000);
      }
      if (o.ext === '.xer' || /^ERMHDR/.test(o.text)) { loadProject(KPIO.fromXER(o.text), null); setDirty(true); return toast('นำเข้า P6 XER: ' + o.name + ' (' + P.tasks.length + ' รายการ)', 3500); }
      if (o.ext === '.xml' || /<Project/.test(o.text)) { loadProject(KPIO.fromMSPDI(o.text), null); setDirty(true); return toast('นำเข้า MS Project XML: ' + o.name + ' (' + P.tasks.length + ' รายการ)', 3500); }
      throw new Error('ไม่รู้จักรูปแบบไฟล์');
    } catch (err) { $('#modal').classList.remove('on'); modal('เปิดไฟล์ไม่สำเร็จ', '<p style="white-space:pre-wrap">' + esc(err.message || err) + '</p>'); }
  }
  const safeName = s => (s || 'project').replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);
  async function saveFile(as) {
    const r = await api.save({ path: as ? null : filePath, text: KPIO.toNative(P, true), defaultName: safeName(P.name) + '.kenplan', kind: 'kenplan' });
    if (r) {
      filePath = r.path; setDirty(false); renderStatus();
      let msg = 'บันทึกแล้ว: ' + r.name;
      if (UI.dualXml !== false) { try { const x = await api.save({ path: r.path.replace(/\.kenplan$/i, '') + '.xml', text: KPIO.toMSPDI(P), kind: 'xml' }); if (x) msg += ' + ' + x.name + ' (MS Project)'; } catch (e) { msg += ' (บันทึก .xml ไม่สำเร็จ)'; } }
      toast(msg, 3000);
      if (window.KPV && KPV.autoPublish) KPV.autoPublish();
    }
    return r;
  }
  async function exportXML() {
    const xml = KPIO.toMSPDI(P); let Q; try { Q = KPIO.fromMSPDI(xml); KP.schedule(Q); } catch (e) { Q = null; }
    const rowsX = [['#', 'รหัส/WBS', 'ชื่องาน', 'ระยะ (วัน)', 'เริ่ม', 'เสร็จ', 'งานก่อนหน้า', '%']].concat(Q ? Q.tasks.map((t, i) => [i + 1, t.code || '', '  '.repeat(t.level - 1) + t.name, t._d, F(t._es), F(t._ef), KP.predText(Q, t), Math.round(+t.pct || 0) + '%']) : []);
    const ok = await preview('ตัวอย่างไฟล์ Microsoft Project XML', '<div class="pvcards">' + [['งาน', Q ? Q.tasks.length : '-'], ['ทรัพยากร', Q ? Q.resources.length : '-'], ['ปฏิทิน', Q ? 1 + Q.calendars.length : '-'], ['เริ่ม', Q ? F(Q._r.start) : '-'], ['เสร็จ', Q ? F(Q._r.finish) : '-'], ['ขนาดไฟล์', Math.round(xml.length / 1024) + ' KB']].map(([k, v]) => '<div><span>' + k + '</span><b>' + esc(v) + '</b></div>').join('') + '</div><p class="mut">ตารางด้านล่างคือข้อมูลที่ MS Project จะเห็นเมื่อเปิดไฟล์นี้ (อ่านกลับจากไฟล์จริง)</p>' + tableHTML(rowsX, 300) + '<details style="margin-top:10px"><summary class="mut" style="cursor:pointer">ดูโค้ด XML</summary><pre class="pvpre">' + esc(xml.slice(0, 12000)) + (xml.length > 12000 ? '\n…' : '') + '</pre></details>', { ok: 'บันทึกไฟล์ XML', info: (Q ? Q.tasks.length : 0) + ' งาน · เปิดได้ใน MS Project และ Primavera P6' });
    if (!ok) return;
    const r = await api.save({ text: KPIO.toMSPDI(P), defaultName: safeName(P.name) + '.xml', kind: 'xml' }); if (r) modal('ส่งออกสำเร็จ', '<p>บันทึก <b>' + esc(r.name) + '</b> แล้ว</p><p>เปิดใน Microsoft Project: ไฟล์ → เปิด → เลือกชนิดไฟล์ "XML Format (*.xml)" แล้วเลือกไฟล์นี้ จากนั้นบันทึกเป็น .mpp ได้ทันที</p><p>Primavera P6: File → Import → Microsoft Project (XML)</p>'); }
  async function exportCSV() {
    const csv = KPIO.toCSV(P);
    const rowsC = window.KPV && KPV.parseTSV ? KPV.parseTSV(csv.replace(/^\uFEFF/, '')) : [];
    if (!(await preview('ตัวอย่างไฟล์ CSV', tableHTML(rowsC, 200), { ok: 'บันทึกไฟล์ CSV', info: (rowsC.length - 1) + ' แถว · ' + (rowsC[0] || []).length + ' คอลัมน์ · เปิดด้วย Excel ได้ (ภาษาไทยไม่เพี้ยน)' }))) return;
    const r = await api.save({ text: csv, defaultName: safeName(P.name) + '.csv', kind: 'csv' }); if (r) toast('ส่งออก CSV แล้ว: ' + r.name); }
  async function exportPDF() { if (window.KPV && KPV.printDialog) return KPV.printDialog(false); const r = await api.pdf(safeName(P.name) + '.pdf'); if (r) toast('ส่งออก PDF แล้ว'); }
  const printGantt = () => window.KPV && KPV.printDialog(true);
  const exportXLSX = () => window.KPV && KPV.exportExcel();
  async function exportPNG() {
    if (window.KPV && KPV.exportPNGFull) return KPV.exportPNGFull();
    // full gantt image incl. table names
    const save = { st: $('#gscroll').scrollTop, sl: $('#gscroll').scrollLeft };
    timeRange(); const px = PX(); const W = Math.min(16000, Math.ceil((G1 - G0) * px)); const nameW = 320; const H = rows.length * RH + 44;
    if (H * (W + nameW) > 2.6e8) return toast('แผนใหญ่เกินไปสำหรับภาพ PNG ลองย่อมาตราส่วนก่อน');
    const can = document.createElement('canvas'); can.width = W + nameW; can.height = H; const g = can.getContext('2d');
    // reuse drawing by temporarily resizing the live canvas is complex; render a simplified full chart here
    g.fillStyle = C.bg; g.fillRect(0, 0, can.width, H); g.font = '12px ' + getComputedStyle(document.body).fontFamily; g.textBaseline = 'middle';
    g.fillStyle = C.panel; g.fillRect(0, 0, can.width, 44); g.fillStyle = C.ink; g.fillText(P.name, 10, 22);
    for (let d = G0; d < G1; d++) { const p = KP.parts(d); if (p.d === 1) { const x = nameW + (d - G0) * px; g.fillStyle = C.line; g.fillRect(x, 0, 1, H); g.fillStyle = C.ink2; g.fillText(KP.TH_M[p.m] + ' ' + String(p.y).slice(2), x + 4, 33); } }
    rows.forEach((i, r) => {
      const t = P.tasks[i], y = 44 + r * RH;
      if (t._sum) { g.fillStyle = 'rgba(128,140,170,.08)'; g.fillRect(0, y, can.width, RH); }
      g.fillStyle = t._crit && !t._sum ? C.crit : C.ink; g.fillText(('  '.repeat(t.level - 1)) + (t.code ? t.code + '  ' : '') + t.name, 8, y + RH / 2);
      const x1 = nameW + (t._es - G0) * px, x2 = nameW + (t._ef + 1 - G0) * px;
      if (UI.showBL && t.blStart && t.blFinish) { g.fillStyle = C.bl; g.fillRect(nameW + (KP.dn(t.blStart) - G0) * px, y + 16, Math.max(2, (KP.dn(t.blFinish) - KP.dn(t.blStart) + 1) * px), 3); }
      if (t._ms) { g.fillStyle = C.ms; g.beginPath(); g.moveTo(x1, y + 6); g.lineTo(x1 + 6, y + 12); g.lineTo(x1, y + 18); g.lineTo(x1 - 6, y + 12); g.fill(); }
      else { g.fillStyle = t._sum ? C.sum : (t._crit ? C.crit : C.bar); rr(g, x1, y + (t._sum ? 7 : 5), Math.max(2, x2 - x1), t._sum ? 5 : 10, 2); if (!t._sum && t.pct > 0) { g.fillStyle = C.done; g.fillRect(x1, y + 5, (x2 - x1) * t.pct / 100, 10); } }
    });
    const xd = nameW + (KP.dn(P.dataDate) - G0) * px; g.strokeStyle = C.acc2; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(xd, 0); g.lineTo(xd, H); g.stroke();
    const r = await api.save({ text: can.toDataURL('image/png'), defaultName: safeName(P.name) + '.png', kind: 'png' });
    if (r) toast('ส่งออกภาพแล้ว: ' + r.name);
  }
  function mppHelp() {
    modal('ไฟล์ Microsoft Project (.mpp)', '<p><b>เปิด .mpp ได้โดยตรง</b> ที่เมนู ไฟล์ → เปิด หรือดับเบิลคลิกไฟล์ .mpp (รองรับ MS Project 98 ถึงเวอร์ชันปัจจุบัน รวม .mpt และ .mpx) ข้อมูลที่ได้: งาน, WBS, ความสัมพันธ์และ Lag, ข้อจำกัด, % ความก้าวหน้า, วันที่จริง, Baseline, ทรัพยากร, ปฏิทินและวันหยุด</p><p><b>การบันทึกกลับเป็น .mpp:</b> ไม่มีโปรแกรมใดนอกจาก Microsoft Project ที่เขียน .mpp ได้ (เป็นรูปแบบปิดของ Microsoft) ให้ใช้ ไฟล์ → ส่งออก Microsoft Project XML แล้วเปิดไฟล์นั้นใน MS Project และกดบันทึกเป็น .mpp — ข้อมูลครบถ้วน</p><p>นอกจากนี้ยังเปิดไฟล์ Primavera P6 (XER และ P6 XML), Asta Powerproject (.pp), Phoenix (.ppx), GanttProject (.gan) ได้ด้วย</p><p class="mut">การอ่าน .mpp ใช้ไลบรารี MPXJ (LGPL) และ Java runtime (Eclipse Temurin) ที่ติดตั้งมาพร้อมโปรแกรม</p>');
  }
  function showKeys() {
    const k = [['Insert', 'เพิ่มงาน'], ['Delete', 'ลบงาน'], ['F2 / Enter', 'แก้ไขชื่องาน'], ['Alt+Shift+→ / ←', 'เยื้องเข้า / ออก'], ['Ctrl+↑ / ↓', 'เลื่อนงานขึ้น / ลง'], ['Ctrl+F2', 'เชื่อมงานที่เลือก'], ['Ctrl+Shift+F2', 'ยกเลิกการเชื่อม'], ['F9', 'คำนวณแผนใหม่'], ['Ctrl+Z / Ctrl+Y', 'เลิกทำ / ทำซ้ำ'], ['Ctrl+S', 'บันทึก'], ['Ctrl+O', 'เปิดไฟล์'], ['Ctrl+N', 'แผนใหม่'], ['Ctrl+P', 'พิมพ์'], ['F5', 'ตรวจหาอัปเดตและโหลดเวอร์ชันใหม่'], ['Shift+F5', 'โหมดนำเสนอ (← → เปลี่ยนสไลด์, Esc ออก)'], ['Ctrl+K', 'ค้นหาคำสั่ง'], ['Ctrl+F', 'ค้นหางาน'], ['Ctrl+ล้อเมาส์', 'ย่อ/ขยาย Gantt'], ['Shift+ล้อเมาส์', 'เลื่อน Gantt แนวนอน'], ['Ctrl/Shift+คลิก', 'เลือกหลายงาน']];
    modal('คีย์ลัด', '<table class="minitbl">' + k.map(([a, b]) => '<tr><td><kbd>' + a + '</kbd></td><td>' + b + '</td></tr>').join('') + '</table>');
  }
  // ---- live update: F5 pulls the newest screen files from GitHub and reloads ----
  async function updateNow(silent) {
    if (!api.checkUpdate) return silent || toast('ฟีเจอร์นี้ใช้ได้ในโปรแกรมที่ติดตั้ง');
    if (!silent) toast('กำลังตรวจหาเวอร์ชันใหม่...', 6000);
    const r = await api.checkUpdate();
    const running = window.KP_UI_VERSION || '0';
    const latest = r.version || running;
    if (r.error) { if (!silent) modal('อัปเดต', '<p>' + esc(r.error) + '</p>'); return; }
    if (r.needInstall) { modal('ต้องติดตั้งเวอร์ชันใหม่', '<p>เวอร์ชัน ' + esc(r.version) + ' มีการเปลี่ยนส่วนที่ติดต่อกับ Windows จึงต้องติดตั้งใหม่หนึ่งครั้ง</p>' + (r.installer ? '<p><a href="' + esc(r.installer) + '" target="_blank">ดาวน์โหลดตัวติดตั้ง</a></p>' : '')); return; }
    if (latest === running) { LS('updTried', null); if (!silent) toast('ใช้เวอร์ชันล่าสุดอยู่แล้ว (' + running + ')'); return; }
    // loop guard: we already reloaded for this version and are still on the old screen → the copy on disk is broken; say so once instead of asking again
    const tried = LS('updTried');
    if (tried && tried.v === latest && Date.now() - tried.t < 10 * 60 * 1000) {
      LS('updTried', null);
      if (silent && LS('updFailShown') === latest) return;
      LS('updFailShown', latest);
      const log = api.updLog ? await api.updLog() : '';
      modal('อัปเดตเป็น ' + latest + ' ไม่สำเร็จ', '<p>โปรแกรมโหลดเวอร์ชันใหม่แล้วแต่เปิดใช้ไม่ได้ จึงยังใช้เวอร์ชัน ' + esc(running) + ' อยู่ (งานไม่หาย)</p><p>แก้ได้โดยติดตั้ง <b>KenPlan_Setup</b> ตัวล่าสุดทับครั้งเดียว</p>' + (log ? '<details><summary class="mut">รายละเอียดสำหรับผู้พัฒนา</summary><pre style="white-space:pre-wrap;font-size:11px;max-height:200px;overflow:auto">' + esc(log) + '</pre></details>' : ''));
      return;
    }
    if (silent) { // ask with a button: on many laptops F5 is a brightness/volume key unless Fn is held
      const go = await modal('มีเวอร์ชันใหม่ ' + latest, '<p>ดาวน์โหลดเวอร์ชัน ' + esc(latest) + ' เรียบร้อยแล้ว' + (r.notes ? '<br><span class="mut">' + esc(r.notes) + '</span>' : '') + '</p><p class="mut">งานที่ยังไม่บันทึกจะไม่หาย · ถ้ากดภายหลัง ครั้งหน้าที่เปิดโปรแกรมจะใช้เวอร์ชันใหม่ให้เอง</p>', [{ t: 'ภายหลัง' }, { t: 'อัปเดตตอนนี้', v: 1, pri: 1 }]);
      if (!go) return;
    }
    LS('updTried', { v: latest, t: Date.now() });
    LS('draft', { path: filePath, data: snapshot(), dirty }); // keep unsaved work across the reload
    toast('กำลังโหลดเวอร์ชัน ' + latest + '...');
    setTimeout(() => api.reloadUI(), 300);
  }
  async function about() { const v = await api.version(); modal('KenPlan Project Controls', '<p>เวอร์ชันหน้าจอ ' + esc(window.KP_UI_VERSION || v) + ' · ตัวติดตั้ง ' + esc(v) + '</p><p>โปรแกรมวางแผนและควบคุมงานก่อสร้าง: CPM · Gantt / Tracking Gantt · WBS · Network Diagram · ปฏิทินงาน · Timeline · Baseline 0–10 · ปฏิทินหลายชุด · งาน Manual / Split / Recurring / Deadline · รหัสงานและฟิลด์สูตร · Task/Resource Usage · Team Planner · Resource Leveling · EVM · รายงาน · Monte Carlo · เปรียบเทียบแผน</p><p>รองรับไฟล์: .kenplan (ของโปรแกรม), Microsoft Project .mpp/.mpt/.mpx (อ่าน), Microsoft Project XML (อ่าน/เขียน), Primavera P6 XER และ P6 XML (อ่าน), Excel .xlsx / CSV / PDF / PNG (ส่งออก)</p><p class="mut">ใช้ไลบรารี MPXJ (LGPL) และ Eclipse Temurin Java runtime</p>'); }

  async function setDataDate() {
    const v = await modal('ตั้ง Data Date', '<p>วันที่ข้อมูล (สถานะ ณ วันที่) งานที่ยังไม่เริ่มจะถูกจัดให้เริ่มไม่ก่อนวันนี้</p><input type="date" name="d" value="' + esc(P.dataDate) + '" style="width:100%">', [{ t: 'ยกเลิก' }, { t: 'ตั้งค่า', v: 'form', pri: 1 }]);
    if (v && v.d) change(() => { P.dataDate = v.d; });
  }
  async function setBaseline(nPre) {
    const used = n => P.tasks.some(t => n === 0 ? t.blStart : (t.bl || {})[n]);
    const v = await modal('กำหนด Baseline', '<div class="form" style="grid-template-columns:1fr 1fr"><label>เก็บเป็น<select name="n">' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => '<option value="' + n + '"' + ((nPre || 0) === n ? ' selected' : '') + '>Baseline ' + n + (used(n) ? ' (มีข้อมูลแล้ว)' : '') + '</option>').join('') + '</select></label><label>ขอบเขต<select name="scope"><option value="all">ทั้งโครงการ</option><option value="sel">เฉพาะงานที่เลือก (' + selected().length + ')</option></select></label></div><p>บันทึกวันเริ่ม/เสร็จ/ระยะเวลาปัจจุบันเป็นแผนอ้างอิง ถ้ามีข้อมูลเดิมจะถูกแทนที่</p>', [{ t: 'ยกเลิก' }, { t: 'บันทึก Baseline', v: 'form', pri: 1 }]);
    if (!v) return;
    const n = +v.n; const list = v.scope === 'sel' ? selected() : P.tasks;
    if (!list.length) return toast('ยังไม่ได้เลือกงาน');
    change(() => { for (const t of list) { if (n === 0) { t.blStart = KP.ds(t._es); t.blFinish = KP.ds(t._ef); t.blDur = t._d; } else { t.bl = t.bl || {}; t.bl[n] = { s: KP.ds(t._es), f: KP.ds(t._ef), d: t._d }; } } });
    toast('บันทึก Baseline ' + n + ' แล้ว (' + list.length + ' รายการ)');
  }
  async function recurringTask() {
    const v = await modal('เพิ่มงานทำซ้ำ (Recurring)', '<div class="form" style="grid-template-columns:1fr 1fr"><label class="w2">ชื่องาน<input name="name" value="ประชุมความก้าวหน้า"></label><label>ระยะเวลาแต่ละครั้ง (วัน)<input name="dur" type="number" value="1"></label><label>ทำซ้ำทุก<select name="every"><option value="7">สัปดาห์</option><option value="14">2 สัปดาห์</option><option value="1">วัน</option><option value="30">เดือน</option></select></label><label>เริ่มวันที่<input name="start" type="date" value="' + esc(P.dataDate) + '"></label><label>จำนวนครั้ง<input name="n" type="number" value="10"></label></div>', [{ t: 'ยกเลิก' }, { t: 'สร้าง', v: 'form', pri: 1 }]);
    if (!v) return;
    const n = Math.max(1, Math.min(200, +v.n || 1)), every = +v.every, dur = Math.max(0, Math.round(+v.dur || 0)); let d0 = KP.dn(v.start);
    const t0 = selTask(); let at = P.tasks.length, lvl = 1; if (t0) { const i = idxOf(t0.uid); at = KP.descEnd(P, i); lvl = t0.level; }
    change(() => {
      const sum = KP.newTask(P, { code: '', name: v.name + ' (ทำซ้ำ ' + n + ' ครั้ง)', level: lvl, dur: 0 }); const add = [sum];
      let uid = KP.nextUid(P) + 1, code = KP.nextCode(P), cn = +(code.match(/\d+/) || [1000])[0], pre = code.replace(/\d+$/, '');
      for (let k = 0; k < n; k++) {
        let d = every === 30 ? KP.dn(KP.ds(d0).replace(/^(\d+)-(\d+)/, (m, y, mo) => { const mm = +mo - 1 + k; return (+y + Math.floor(mm / 12)) + '-' + String(mm % 12 + 1).padStart(2, '0'); })) : d0 + k * every;
        add.push(KP.newTask(P, { uid: uid++, code: pre + (cn + k * 10), name: v.name + ' ' + (k + 1), level: lvl + 1, dur, cons: 'SNET', consDate: KP.ds(d) }));
      }
      P.tasks.splice(at, 0, ...add);
    });
    toast('สร้างงานทำซ้ำ ' + n + ' ครั้ง');
  }
  async function filterEditor() {
    const FL = ['ชื่องาน', 'รหัส', 'ผู้รับผิดชอบ', 'Duration', '% Complete', 'Total Float', 'Start', 'Finish', 'Baseline Finish', 'Finish Variance', 'Critical', 'Milestone', 'Cost', ...(P.codes || []).map(c => c.name), ...(P.fields || []).map(f => f.name)];
    const OPS = [['=', 'เท่ากับ'], ['<>', 'ไม่เท่ากับ'], ['>', 'มากกว่า'], ['<', 'น้อยกว่า'], ['>=', 'มากกว่าหรือเท่ากับ'], ['<=', 'น้อยกว่าหรือเท่ากับ'], ['contains', 'มีคำว่า'], ['not', 'ไม่มีคำว่า']];
    const row = k => '<div style="display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:6px;margin-bottom:6px"><select name="f' + k + '"><option value=""></option>' + FL.map(x => '<option>' + esc(x) + '</option>').join('') + '</select><select name="o' + k + '">' + OPS.map(([a, b]) => '<option value="' + a + '">' + b + '</option>').join('') + '</select><input name="v' + k + '" placeholder="ค่า (วันที่ใช้ 2027-01-31)"></div>';
    const v = await modal('ตัวกรองกำหนดเอง', '<div class="form" style="grid-template-columns:1fr 1fr;margin-bottom:12px"><label>ชื่อตัวกรอง<input name="name" value="ตัวกรอง ' + ((P.settings.filters || []).length + 1) + '"></label><label>เงื่อนไข<select name="mode"><option value="and">ตรงทุกข้อ (AND)</option><option value="or">ตรงข้อใดข้อหนึ่ง (OR)</option></select></label></div>' + [0, 1, 2, 3, 4].map(row).join('') + '<p class="mut">ตัวอย่าง: Total Float น้อยกว่า 5 · ผู้รับผิดชอบ มีคำว่า สมชาย · Critical เท่ากับ 1</p>' + ((P.settings.filters || []).length ? '<p>ตัวกรองที่มี: ' + P.settings.filters.map(x => esc(x.name)).join(', ') + ' (ใช้ชื่อเดิมเพื่อแทนที่ · ไม่ใส่เงื่อนไขเพื่อลบ)</p>' : ''), [{ t: 'ยกเลิก' }, { t: 'บันทึกและใช้', v: 'form', pri: 1 }]);
    if (!v) return;
    const rules = [0, 1, 2, 3, 4].filter(k => v['f' + k]).map(k => ({ f: v['f' + k], op: v['o' + k], v: v['v' + k] }));
    change(() => { P.settings.filters = P.settings.filters || []; const i = P.settings.filters.findIndex(x => x.name === v.name); if (!rules.length) { if (i >= 0) P.settings.filters.splice(i, 1); filter = 'all'; return; } const cf = { name: v.name, mode: v.mode, rules }; if (i >= 0) P.settings.filters[i] = cf; else P.settings.filters.push(cf); filter = 'x:' + (i >= 0 ? i : P.settings.filters.length - 1); });
  }
  async function projInfo() {
    const v = await modal('ข้อมูลโครงการ', '<div class="form" style="grid-template-columns:1fr 1fr"><label class="w2">ชื่อโครงการ<input name="name" value="' + esc(P.name) + '"></label><label>วันเริ่มโครงการ<input type="date" name="start" value="' + esc(P.start) + '"></label><label>Data Date<input type="date" name="dataDate" value="' + esc(P.dataDate) + '"></label><label>กำหนดเสร็จตามสัญญา (ถ้ามี)<input type="date" name="deadline" value="' + esc(P.deadline || '') + '"></label></div>', [{ t: 'ยกเลิก' }, { t: 'บันทึก', v: 'form', pri: 1 }]);
    if (v) change(() => { P.name = v.name || P.name; if (v.start) P.start = v.start; if (v.dataDate) P.dataDate = v.dataDate; P.deadline = v.deadline || ''; });
  }
  function f9() { recalc(); renderAll(); toast('คำนวณแผนแล้ว · ' + lastCalc.toFixed(1) + ' ms' + (P._r.cycle ? ' · พบ loop!' : '')); }
  const THEMES = [["dark", "กรมท่า (เดิม)", "dark", "#0d1424", "#131d33", "#3b82f6", "#4f8df9", "#f0566c", "#22304f"], ["graphite", "กราไฟต์ · เขียวน้ำทะเล", "dark", "#16181d", "#1f232b", "#14b8a6", "#2dd4bf", "#f0566c", "#2e333d"], ["forest", "ป่าสน · เขียว", "dark", "#0f1a15", "#16261f", "#22c55e", "#4ade80", "#f0566c", "#24392f"], ["ocean", "ทะเลลึก · ฟ้าคราม", "dark", "#0b1a22", "#122733", "#06b6d4", "#38bdf8", "#f0566c", "#1f3d4d"], ["plum", "ลูกพลัม · ม่วง", "dark", "#17121f", "#211a2d", "#a855f7", "#c084fc", "#f0566c", "#342846"], ["mocha", "มอคค่า · ส้มอำพัน", "dark", "#1a1512", "#251e19", "#f59e0b", "#fb923c", "#f0566c", "#3a3028"], ["nord", "นอร์ด · ฟ้าหม่น", "dark", "#2e3440", "#353c4a", "#88c0d0", "#81a1c1", "#bf616a", "#434c5e"], ["night", "ราตรี · ดำสนิท", "dark", "#0a0a0c", "#131318", "#6366f1", "#818cf8", "#f0566c", "#24242d"], ["light", "สว่าง (เดิม)", "light", "#f3f5fa", "#ffffff", "#3b82f6", "#3b7cf0", "#f0566c", "#e1e6f0"], ["paper", "กระดาษถนอมสายตา", "light", "#f4efe6", "#fbf8f2", "#c2703d", "#d08a4e", "#d9485f", "#e4dccd"], ["mint", "มิ้นต์", "light", "#eef7f2", "#ffffff", "#16a34a", "#22a35a", "#f0566c", "#d6e9df"], ["sky", "ฟ้าใส", "light", "#eef5fc", "#ffffff", "#0284c7", "#2b8be0", "#f0566c", "#d5e4f3"], ["lavender", "ลาเวนเดอร์", "light", "#f4f1fb", "#ffffff", "#7c3aed", "#8b5cf6", "#f0566c", "#e3dcf2"], ["sakura", "ซากุระ", "light", "#fcf1f4", "#ffffff", "#db2777", "#e75a92", "#dc2626", "#f2dbe2"], ["sand", "ทรายอุ่น", "light", "#fdf6e3", "#fffcf2", "#268bd2", "#2aa198", "#dc322f", "#ebe2c8"], ["contrast", "คมชัดสูง · อ่านง่ายสุด", "light", "#ffffff", "#ffffff", "#1d4ed8", "#1d4ed8", "#c8102e", "#c9ced6"]]; // [key, name, mode, bg, panel, accent, bar, critical, line]
  const themeMode = k => (THEMES.find(t => t[0] === k) || THEMES[0])[2];
  // dark ↔ light: go back to the last theme used in the other mode
  function toggleTheme() { const m = themeMode(UI.theme); UI['last_' + m] = UI.theme; UI.theme = UI['last_' + (m === 'dark' ? 'light' : 'dark')] || (m === 'dark' ? 'light' : 'dark'); saveUI(); applyTheme(); }
  function setTheme(k) { UI.theme = k; UI['last_' + themeMode(k)] = k; saveUI(); applyTheme(); }
  function themeGallery(onPick) {
    const card = t => '<button class="thc' + (UI.theme === t[0] ? ' on' : '') + '" data-th="' + t[0] + '"><div class="sw" style="background:' + t[3] + '"><i style="background:' + t[4] + ';border-right:1px solid ' + t[8] + '"></i><div><b style="background:' + t[6] + ';width:78%"></b><b style="background:' + t[7] + ';width:52%;margin-left:22%"></b><b style="background:' + t[5] + ';width:64%;margin-left:30%"></b></div></div><span>' + esc(t[1]) + '</span></button>';
    const html = '<div class="thgh">โทนมืด (กลางคืน / ห้องแสงน้อย)</div><div class="thg">' + THEMES.filter(t => t[2] === 'dark').map(card).join('') + '</div>' +
      '<div class="thgh">โทนสว่าง (กลางวัน / ห้องสว่าง)</div><div class="thg">' + THEMES.filter(t => t[2] === 'light').map(card).join('') + '</div>';
    return { html, bind: root => root.addEventListener('click', e => { const b = e.target.closest('[data-th]'); if (!b) return; setTheme(b.dataset.th); root.querySelectorAll('.thc').forEach(x => x.classList.toggle('on', x.dataset.th === UI.theme)); onPick && onPick(); }) };
  }
  function themeDialog() {
    const g = themeGallery();
    modal('เลือกธีมสี', '<p class="mut" style="margin-top:0">กดเลือกได้เลย เปลี่ยนทันที ลองหลายแบบได้ตามสบาย</p>' + g.html, [{ t: 'ปิด', pri: 1 }]);
    setTimeout(() => { const m = document.querySelector('.thg') && document.querySelector('.thg').parentElement; if (m) g.bind(m); }, 0);
  }
  function applyTheme() { document.documentElement.dataset.theme = UI.theme; readColors(); renderAll(); }

  // ---------- other views ----------
  const OV = $('#v-other');
  function dashView() {
    const r = P._r, leaves = P.tasks.filter(t => !t._sum);
    const blF = P.tasks.reduce((m, t) => t.blFinish ? Math.max(m, KP.dn(t.blFinish)) : m, -Infinity);
    const dd = KP.dn(P.dataDate);
    const PW = progW(), actNow = actPct(null, PW), plannedNow = curveAt(dd, 'bl', null, PW), wTxt = PW.uc ? 'ถ่วงตามมูลค่างาน' : 'ถ่วงตามระยะเวลา';
    const late = leaves.filter(t => t.blFinish && t._ef > KP.dn(t.blFinish)).length;
    const varD = isFinite(blF) ? r.finish - blF : 0;
    const groups = P.tasks.filter(t => t.level === 1 && t._sum);
    const up = leaves.filter(t => +t.pct < 100 && t._es <= dd + 21).sort((a, b) => a._es - b._es).slice(0, 8);
    OV.innerHTML = '<div class="vh"><div><h2>' + esc(P.name) + '</h2><p>ความก้าวหน้า ' + actNow.toFixed(1) + '% เทียบแผน ' + plannedNow.toFixed(1) + '% · คาดว่าเสร็จ ' + F(r.finish) + (isFinite(blF) ? (varD > 0 ? ' ช้ากว่า Baseline ' + varD + ' วัน' : varD < 0 ? ' เร็วกว่า Baseline ' + (-varD) + ' วัน' : ' ตรงตาม Baseline') : '') + '</p></div><div class="act"><button class="btn" data-go="act">เปิด Gantt</button></div></div>' +
      '<div class="cards">' +
      card('ความก้าวหน้าจริง', actNow.toFixed(1) + '%', 'แผน ณ Data Date ' + plannedNow.toFixed(1) + '% · ' + wTxt, actNow >= plannedNow ? 'g' : 'c') +
      card('วันเสร็จคาดการณ์', F(r.finish), isFinite(blF) ? 'Baseline ' + F(blF) : 'ยังไม่มี Baseline', varD > 0 ? 'c' : 'b') +
      card('ระยะเวลาโครงการ', r.cal.count(r.start, r.finish) + ' วันทำงาน', F(r.start) + ' – ' + F(r.finish), 'b') +
      card('งานวิกฤต', r.critCount, 'จากทั้งหมด ' + leaves.length + ' งาน', 'c') +
      card('Float ติดลบ', r.negFloat, P.deadline ? 'เทียบกำหนดเสร็จ ' + FD(P.deadline) : 'งาน', r.negFloat ? 'c' : 'g') +
      card('ช้ากว่า Baseline', late, 'งาน', late ? 'y' : 'g') + '</div>' +
      '<div class="grid2"><div class="box"><h3>S-Curve ความก้าวหน้าสะสม</h3><canvas class="chart" id="sc"></canvas><div class="legend"><span><i style="background:' + C.bl + '"></i>Baseline</span><span><i style="background:' + C.acc2 + '"></i>แผนปัจจุบัน</span><span><i style="background:' + C.ok + '"></i>ผลงานจริง (Snapshot)</span></div></div>' +
      '<div class="box"><h3>ความก้าวหน้าตามหมวดงาน</h3><div class="bars">' + groups.map(t => { const pl = groupPlan(t, dd, PW), ga = groupAct(t, PW); return '<div class="row"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(t.name) + '</span><div class="trk" title="แผน ' + pl.toFixed(0) + '%"><b style="width:' + ga + '%"></b><i style="left:' + pl + '%"></i></div><span style="text-align:right">' + Math.round(ga) + '%</span></div>'; }).join('') + '</div><div class="legend"><span><i style="background:linear-gradient(90deg,var(--acc),#8b5cf6)"></i>ผลงานจริง</span><span><i style="background:' + C.bl + ';width:3px;height:12px"></i>แผน ณ Data Date</span></div></div></div>' +
      '<div class="box"><h3>งานที่ต้องเริ่ม/ดำเนินการใน 3 สัปดาห์ข้างหน้า</h3><table class="dt"><tr><th>รหัส</th><th>ชื่องาน</th><th>เริ่ม</th><th>เสร็จ</th><th>%</th><th>Float</th><th></th></tr>' + up.map(t => '<tr class="click" data-sel="' + t.uid + '"><td>' + esc(t.code) + '</td><td>' + esc(t.name) + '</td><td>' + F(t._es) + '</td><td>' + F(t._ef) + '</td><td>' + t.pct + '%</td><td class="' + (t._tf < 0 ? 'neg' : '') + '">' + t._tf + '</td><td>' + (t._crit ? '<span class="tag bad">วิกฤต</span>' : '') + '</td></tr>').join('') + '</table></div>';
    if (window.KPV && KPV.dashExtra) { try { const c = OV.querySelector('.cards'); if (c) c.insertAdjacentHTML('afterend', KPV.dashExtra({ act: actNow, plan: plannedNow })); } catch (e) { console.error(e); } }
    if (window.KPV && KPV.historyHTML) { OV.insertAdjacentHTML('beforeend', KPV.historyHTML()); KPV.bindHistory(OV); }
    drawCurve($('#sc'));
  }
  const card = (k, v, s, c) => '<div class="card ' + (c || '') + '"><div class="k">' + k + '</div><div class="v">' + esc(v) + '</div><div class="s">' + esc(s) + '</div></div>';
  function leafSpan(t, mode) { if (mode === 'bl') { const a = KP.dn(t.blStart), b = KP.dn(t.blFinish); return a == null ? [t._es, t._ef] : [a, b]; } return [t._es, t._ef]; }
  // progress weighting = same as Master Schedule / finance / Cash Flow: by work value (budget) when the plan has values, otherwise by duration
  function progW() { let bac = 0; for (const t of P.tasks) if (!t._sum) bac += budget(t); const uc = bac > 0; return { uc, w: t => uc ? budget(t) : Math.max(1, t._d || 0) }; }
  function actPct(list, W) { W = W || progW(); let w = 0, s = 0; for (const t of (list || P.tasks)) { if (t._sum) continue; const x = W.w(t); w += x; s += x * Math.min(100, +t.pct || 0); } return w ? s / w : 0; }
  function curveAt(d, mode, list, W) {
    W = W || progW(); let w = 0, s = 0;
    for (const t of (list || P.tasks)) { if (t._sum) continue; const dw = W.w(t); w += dw; const [a, b] = leafSpan(t, mode); s += dw * (d < a ? 0 : d >= b ? 1 : (d - a + 1) / (b - a + 1)); }
    return w ? s / w * 100 : 0;
  }
  function groupPlan(t, d, W) { const i = idxOf(t.uid), e = KP.descEnd(P, i); return curveAt(d, P.tasks.some(x => x.blStart) ? 'bl' : 'cur', P.tasks.slice(i + 1, e), W); }
  function groupAct(t, W) { const i = idxOf(t.uid), e = KP.descEnd(P, i); return actPct(P.tasks.slice(i + 1, e), W); }
  function drawCurve(can, series) {
    const dpr = devicePixelRatio || 1, W = can.clientWidth, H = can.clientHeight; can.width = W * dpr; can.height = H * dpr;
    const g = can.getContext('2d'); g.scale(dpr, dpr);
    let a = P._r.start, b = P._r.finish; for (const t of P.tasks) if (t.blFinish) b = Math.max(b, KP.dn(t.blFinish));
    const L = 40, R = 10, T = 10, B = 26, x = d => L + (d - a) / Math.max(1, b - a) * (W - L - R), y = v => T + (1 - v / 100) * (H - T - B);
    g.font = '11px ' + getComputedStyle(document.body).fontFamily; g.fillStyle = C.ink3; g.strokeStyle = C.line;
    for (let v = 0; v <= 100; v += 25) { g.beginPath(); g.moveTo(L, y(v) + .5); g.lineTo(W - R, y(v) + .5); g.stroke(); g.fillText(v + '%', 6, y(v) + 4); }
    for (let d = a; d <= b; d++) { const p = KP.parts(d); if (p.d === 1) { g.fillText(KP.TH_M[p.m], x(d) + 2, H - 8); g.beginPath(); g.moveTo(x(d) + .5, T); g.lineTo(x(d) + .5, H - B); g.stroke(); } }
    const PW = progW(); const line = (mode, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); const step = Math.max(1, Math.round((b - a) / 200)); for (let d = a; d <= b; d += step) { const v = curveAt(d, mode, null, PW); d === a ? g.moveTo(x(d), y(v)) : g.lineTo(x(d), y(v)); } g.stroke(); };
    (series || [['bl', C.bl, 2], ['cur', C.acc2, 2]]).forEach(s => { if (s[0] === 'bl' && !P.tasks.some(t => t.blStart)) return; line(...s); });
    const dd = KP.dn(P.dataDate); g.setLineDash([4, 4]); g.strokeStyle = C.ink3; g.lineWidth = 1; g.beginPath(); g.moveTo(x(dd), T); g.lineTo(x(dd), H - B); g.stroke(); g.setLineDash([]);
    if (window.KPV && (KPV.curves || KPV.actualSeries)) { const A = KPV.curves ? KPV.curves(P, PW.uc ? 'cost' : 'dur').act : KPV.actualSeries(); g.strokeStyle = C.ok; g.lineWidth = 2.5; g.beginPath(); A.forEach(([d, v], k) => k ? g.lineTo(x(d), y(v)) : g.moveTo(x(d), y(v))); g.stroke(); g.fillStyle = C.ok; for (const [d, v] of A.slice(1)) { g.beginPath(); g.arc(x(d), y(v), 3, 0, 7); g.fill(); } }
    g.fillStyle = C.ok; g.beginPath(); g.arc(x(dd), y(actPct(null, PW)), 5, 0, 7); g.fill();
  }

  let calSel = '';
  function calView() {
    const list = [{ id: '', c: P.calendar }].concat((P.calendars || []).map(c => ({ id: c.id, c })));
    if (!list.some(x => x.id === calSel)) calSel = '';
    const c = (list.find(x => x.id === calSel) || list[0]).c, dn = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
    const hol = (c.holidays || []).slice().sort((a, b) => (a.date || a).localeCompare(b.date || b));
    const usedBy = calSel ? P.tasks.filter(t => t.cal === calSel).length : P.tasks.filter(t => !t.cal && !t._sum).length;
    OV.innerHTML = '<div class="vh"><div><h2>ปฏิทินการทำงาน</h2><p>ปฏิทินโครงการใช้กับทุกงาน ยกเว้นงานที่กำหนดปฏิทินเฉพาะ (เช่น งานเทคอนกรีตทำ 7 วัน) · ปฏิทินนี้ใช้กับ ' + usedBy + ' งาน</p></div><div class="act"><select id="calPick" style="height:32px">' + list.map(x => '<option value="' + esc(x.id) + '"' + (x.id === calSel ? ' selected' : '') + '>' + esc(x.c.name || 'มาตรฐาน') + (x.id ? '' : ' (โครงการ)') + '</option>').join('') + '</select><button class="btn" id="calNew">+ ปฏิทินใหม่</button>' + (calSel ? '<button class="btn dang" id="calDel">ลบปฏิทินนี้</button>' : '') + '</div></div>' +
      '<div class="grid2"><div class="box"><h3>วันทำงานในสัปดาห์</h3><div class="wds">' + dn.map((n, i) => '<label><input type="checkbox" data-wd="' + i + '"' + (c.workDays[i] ? ' checked' : '') + '>' + n + '</label>').join('') + '</div>' +
      '<div class="form" style="margin-top:16px;max-width:420px"><label>ชื่อปฏิทิน<input id="calName" value="' + esc(c.name || '') + '"></label><label>ชั่วโมงทำงานต่อวัน<input id="calH" type="number" value="' + (c.hoursPerDay || P.calendar.hoursPerDay || 8) + '"' + (calSel ? ' disabled' : '') + '></label></div>' +
      '<p class="mut" style="margin-top:14px">ชั่วโมงต่อวันของโครงการใช้แปลงหน่วยเมื่อส่งออก/นำเข้าไฟล์ MS Project และ P6</p></div>' +
      '<div class="box"><h3>วันหยุด (' + hol.length + ' วัน)</h3><div style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap"><input type="date" id="hd"><input id="hn" placeholder="ชื่อวันหยุด" style="flex:1"><button class="btn pri" id="hadd">+ เพิ่ม</button></div>' +
      '<div style="display:flex;gap:6px;margin-bottom:10px;align-items:center;flex-wrap:wrap"><span class="mut">เพิ่มวันหยุดราชการที่วันที่คงที่ของปี</span><input type="number" id="hy" value="' + KP.parts(KP.dn(P.dataDate)).y + '" style="width:90px"><button class="btn" id="hth">เพิ่ม</button></div>' +
      '<div style="max-height:420px;overflow:auto"><table class="dt"><tr><th>วันที่</th><th>วัน</th><th>ชื่อ</th><th></th></tr>' + hol.map(h => { const d = h.date || h; return '<tr><td>' + FD(d) + '</td><td>' + dn[KP.wd(KP.dn(d))] + '</td><td>' + esc(h.name || '') + '</td><td><button class="x" data-hrm="' + esc(d) + '">✕</button></td></tr>'; }).join('') + '</table></div>' +
      '<p class="mut">วันหยุดตามจันทรคติ (มาฆบูชา วิสาขบูชา อาสาฬหบูชา เข้าพรรษา) และวันหยุดชดเชยเปลี่ยนทุกปี กรุณาเพิ่มเองตามประกาศ</p></div></div>';
    $('#calPick').onchange = e => { calSel = e.target.value; calView(); };
    $('#calNew').onclick = () => { const id = 'c' + Date.now().toString(36); change(() => { P.calendars = P.calendars || []; P.calendars.push({ id, name: 'ปฏิทิน 7 วัน', workDays: [true, true, true, true, true, true, true], holidays: [] }); }); calSel = id; calView(); };
    if (calSel) $('#calDel').onclick = async () => { if (await confirmBox('ลบปฏิทิน', 'ลบปฏิทินนี้? งานที่ใช้จะกลับไปใช้ปฏิทินโครงการ')) { const id = calSel; calSel = ''; change(() => { P.calendars = P.calendars.filter(x => x.id !== id); P.tasks.forEach(t => { if (t.cal === id) t.cal = ''; }); }); } };
    OV.querySelectorAll('[data-wd]').forEach(el => el.onchange = () => change(() => { c.workDays[+el.dataset.wd] = el.checked; if (!c.workDays.some(Boolean)) { toast('ต้องมีวันทำงานอย่างน้อย 1 วัน'); return false; } }));
    $('#calName').onchange = e => change(() => { c.name = e.target.value; });
    $('#calH').onchange = e => change(() => { c.hoursPerDay = Math.max(1, Math.min(24, +e.target.value || 8)); });
    $('#hadd').onclick = () => { const d = $('#hd').value; if (!d) return toast('เลือกวันที่'); change(() => { c.holidays = (c.holidays || []).filter(h => (h.date || h) !== d); c.holidays.push({ date: d, name: $('#hn').value }); }); };
    $('#hth').onclick = () => {
      const y = +$('#hy').value; if (!y) return;
      const fx = [['01-01', 'วันขึ้นปีใหม่'], ['04-06', 'วันจักรี'], ['04-13', 'วันสงกรานต์'], ['04-14', 'วันสงกรานต์'], ['04-15', 'วันสงกรานต์'], ['05-01', 'วันแรงงาน'], ['05-04', 'วันฉัตรมงคล'], ['06-03', 'วันเฉลิมพระชนมพรรษา สมเด็จพระราชินี'], ['07-28', 'วันเฉลิมพระชนมพรรษา ร.10'], ['08-12', 'วันแม่แห่งชาติ'], ['10-13', 'วันนวมินทรมหาราช'], ['10-23', 'วันปิยมหาราช'], ['12-05', 'วันพ่อแห่งชาติ'], ['12-10', 'วันรัฐธรรมนูญ'], ['12-31', 'วันสิ้นปี']];
      change(() => { c.holidays = c.holidays || []; const have = new Set(c.holidays.map(h => h.date || h)); for (const [md, n] of fx) { const d = y + '-' + md; if (!have.has(d)) c.holidays.push({ date: d, name: n }); } });
      toast('เพิ่มวันหยุดปี ' + y + ' แล้ว (ไม่รวมวันหยุดชดเชย)');
    };
    OV.querySelectorAll('[data-hrm]').forEach(b => b.onclick = () => change(() => { c.holidays = c.holidays.filter(h => (h.date || h) !== b.dataset.hrm); }));
  }

  let blView = 0;
  function baseView() {
    const has = n => P.tasks.some(t => n === 0 ? t.blStart : (t.bl || {})[n]);
    const avail = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const any = has(blView);
    const leaves = P.tasks.filter(t => !t._sum && blOf(t, blView).f);
    OV.innerHTML = '<div class="vh"><div><h2>Baseline</h2><p>เก็บได้ 11 ชุด (Baseline 0–10) · ' + (any ? 'Baseline ' + blView + ': ' + leaves.filter(t => t._ef > KP.dn(blOf(t, blView).f)).length + ' งานเสร็จช้ากว่าแผน' : 'Baseline ' + blView + ' ยังว่าง') + '</p></div><div class="act"><select id="blPick" style="height:32px">' + avail.map(n => '<option value="' + n + '"' + (n === blView ? ' selected' : '') + '>Baseline ' + n + (has(n) ? ' ●' : '') + '</option>').join('') + '</select><button class="btn pri" id="blset">บันทึก Baseline...</button>' + (any ? '<button class="btn" id="blshow">แสดงชุดนี้บน Gantt</button><button class="btn dang" id="blclr">ล้างชุดนี้</button>' : '') + '</div></div>' +
      (any ? '<div class="box"><table class="dt"><tr><th>รหัส</th><th>ชื่องาน</th><th>BL เริ่ม</th><th>BL เสร็จ</th><th>เริ่ม</th><th>เสร็จ</th><th>ส่วนต่างเริ่ม</th><th>ส่วนต่างเสร็จ</th><th>BL ระยะเวลา</th><th>ระยะเวลา</th></tr>' +
        P.tasks.map(t => { const B = blOf(t, blView); if (!B.s) return ''; const vs = t._es - KP.dn(B.s), vf = t._ef - KP.dn(B.f); return '<tr class="click" data-sel="' + t.uid + '" style="' + (t._sum ? 'font-weight:600' : '') + '"><td>' + esc(t.code || wbsNo[t.uid]) + '</td><td style="padding-left:' + (t.level * 12) + 'px">' + esc(t.name) + '</td><td>' + FD(B.s) + '</td><td>' + FD(B.f) + '</td><td>' + F(t._es) + '</td><td>' + F(t._ef) + '</td><td class="' + (vs > 0 ? 'neg' : '') + '">' + (vs > 0 ? '+' : '') + vs + '</td><td class="' + (vf > 0 ? 'neg' : '') + '">' + (vf > 0 ? '+' : '') + vf + '</td><td>' + (B.d != null ? B.d : '') + '</td><td>' + t._d + '</td></tr>'; }).join('') + '</table></div>' : '');
    $('#blPick').onchange = e => { blView = +e.target.value; baseView(); };
    $('#blset').onclick = () => setBaseline(blView);
    if (any) {
      $('#blshow').onclick = () => { UI.blNo = blView; UI.showBL = true; saveUI(); toast('Gantt แสดง Baseline ' + blView); };
      $('#blclr').onclick = async () => { if (await confirmBox('ล้าง Baseline ' + blView, 'ลบข้อมูล Baseline ' + blView + ' ทั้งหมดใช่หรือไม่?')) change(() => P.tasks.forEach(t => { if (blView === 0) { t.blStart = ''; t.blFinish = ''; t.blDur = null; } else if (t.bl) delete t.bl[blView]; })); };
    }
  }

  let resSel = null;
  function resView() {
    const R = P.resources; if (resSel == null && R.length) resSel = R[0].uid;
    OV.innerHTML = '<div class="vh"><div><h2>ทรัพยากร</h2><p>รายการแรงงาน/เครื่องจักร/วัสดุ และกราฟการใช้ทรัพยากรรายสัปดาห์ (สีแดง = เกินจำนวนสูงสุด)</p></div><div class="act"><button class="btn pri" id="radd">+ เพิ่มทรัพยากร</button></div></div>' +
      '<div class="box"><table class="dt"><tr><th style="width:30%">ชื่อ</th><th>ประเภท</th><th>หน่วย</th><th>จำนวนสูงสุด/วัน</th><th>อัตรา (บาท/วัน หรือ /หน่วย)</th><th>ใช้ในงาน</th><th>ต้นทุนรวม</th><th></th></tr>' +
      R.map(r => { const used = P.tasks.filter(t => (t.res || []).some(a => a.r === r.uid)); const cost = used.reduce((s, t) => s + t.res.filter(a => a.r === r.uid).reduce((q, a) => q + resCost(t, a), 0), 0); return '<tr class="click' + (r.uid === resSel ? ' on' : '') + '" data-rs="' + r.uid + '" style="' + (r.uid === resSel ? 'background:var(--sel)' : '') + '"><td><input data-rf="name" value="' + esc(r.name) + '"></td><td><select data-rf="type"><option value="labor"' + (r.type !== 'material' ? ' selected' : '') + '>แรงงาน/เครื่องจักร</option><option value="material"' + (r.type === 'material' ? ' selected' : '') + '>วัสดุ</option></select></td><td><input data-rf="unit" value="' + esc(r.unit || '') + '" style="width:80px"></td><td><input type="number" data-rf="max" value="' + r.max + '" style="width:90px"></td><td><input type="number" data-rf="rate" value="' + r.rate + '" style="width:120px"></td><td>' + used.length + '</td><td>' + num(cost) + '</td><td><button class="x" data-rdel="' + r.uid + '">✕</button></td></tr>'; }).join('') + '</table></div>' +
      (resSel != null && R.length ? '<div class="box"><h3>การใช้ทรัพยากร: ' + esc((R.find(r => r.uid === resSel) || {}).name || '') + ' (เฉลี่ยต่อวันในแต่ละสัปดาห์)</h3><canvas class="chart" id="hist"></canvas></div>' : '');
    $('#radd').onclick = () => change(() => { const uid = R.reduce((m, r) => Math.max(m, r.uid), 0) + 1; R.push({ uid, name: 'ทรัพยากรใหม่', type: 'labor', unit: '', max: 1, rate: 0 }); resSel = uid; });
    OV.querySelectorAll('[data-rs]').forEach(tr => {
      tr.addEventListener('click', e => { if (e.target.closest('input,select,button')) return; resSel = +tr.dataset.rs; resView(); });
      tr.querySelectorAll('[data-rf]').forEach(el => el.onchange = () => change(() => { const r = R.find(x => x.uid === +tr.dataset.rs); const f = el.dataset.rf; r[f] = (f === 'max' || f === 'rate') ? (+el.value || 0) : el.value; }));
    });
    OV.querySelectorAll('[data-rdel]').forEach(b => b.onclick = async () => { const u = +b.dataset.rdel; if (await confirmBox('ลบทรัพยากร', 'ลบทรัพยากรนี้และการมอบหมายทั้งหมดใช่หรือไม่?')) change(() => { P.resources = P.resources.filter(r => r.uid !== u); P.tasks.forEach(t => t.res = (t.res || []).filter(a => a.r !== u)); if (resSel === u) resSel = null; }); });
    const can = $('#hist'); if (can) drawHist(can, R.find(r => r.uid === resSel));
  }
  function drawHist(can, r) {
    const dpr = devicePixelRatio || 1, W = can.clientWidth, H = can.clientHeight; can.width = W * dpr; can.height = H * dpr;
    const g = can.getContext('2d'); g.scale(dpr, dpr);
    const a = P._r.start - ((KP.wd(P._r.start) + 6) % 7), b = P._r.finish, cal = P._r.cal;
    const weeks = []; for (let w = a; w <= b; w += 7) { let s = 0, n = 0; for (let d = w; d < w + 7; d++) if (cal.isWork(d)) { n++; for (const t of P.tasks) if (!t._sum && d >= t._es && d <= t._ef) for (const x of (t.res || [])) if (x.r === r.uid) s += +x.units || 0; } weeks.push({ w, v: n ? s / n : 0 }); }
    const mx = Math.max(r.max || 1, ...weeks.map(x => x.v)) * 1.15;
    const L = 40, B = 24, T = 10, bw = (W - L - 10) / weeks.length;
    g.font = '11px ' + getComputedStyle(document.body).fontFamily; g.fillStyle = C.ink3; g.strokeStyle = C.line;
    for (let k = 0; k <= 4; k++) { const v = mx * k / 4, y = T + (1 - k / 4) * (H - T - B); g.beginPath(); g.moveTo(L, y + .5); g.lineTo(W, y + .5); g.stroke(); g.fillText(v.toFixed(1), 4, y + 4); }
    weeks.forEach((x, k) => { const h = x.v / mx * (H - T - B); g.fillStyle = x.v > r.max ? C.crit : C.bar; g.fillRect(L + k * bw + 1, H - B - h, Math.max(1, bw - 2), h); const p = KP.parts(x.w); if (p.d <= 7) { g.fillStyle = C.ink3; g.fillText(KP.TH_M[p.m], L + k * bw, H - 7); } });
    const ym = T + (1 - r.max / mx) * (H - T - B); g.strokeStyle = C.bl; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(L, ym); g.lineTo(W, ym); g.stroke(); g.setLineDash([]); g.fillStyle = C.bl; g.fillText('สูงสุด ' + r.max, W - 70, ym - 5);
  }

  function evmView() {
    const dd = KP.dn(P.dataDate); const useBL = P.tasks.some(t => t.blStart);
    const calc = list => { let bac = 0, pv = 0, ev = 0, ac = 0; for (const t of list) { if (t._sum) continue; const b = budget(t); bac += b; const [a, f] = leafSpan(t, useBL ? 'bl' : 'cur'); pv += b * (dd < a ? 0 : dd > f ? 1 : (dd - a + 1) / (f - a + 1)); ev += b * (+t.pct || 0) / 100; ac += +t.aCost || 0; } return { bac, pv, ev, ac, spi: pv ? ev / pv : 0, cpi: ac ? ev / ac : 0 }; };
    const tot = calc(P.tasks);
    const groups = P.tasks.map((t, i) => [t, i]).filter(([t]) => t.level === 1 && t._sum).map(([t, i]) => ({ t, ...calc(P.tasks.slice(i + 1, KP.descEnd(P, i))) }));
    const eac = tot.cpi ? tot.bac / tot.cpi : tot.bac;
    const m = v => num(v);
    OV.innerHTML = '<div class="vh"><div><h2>ต้นทุน / Earned Value</h2><p>ณ Data Date ' + FD(P.dataDate) + ' · PV คำนวณจาก' + (useBL ? ' Baseline' : 'แผนปัจจุบัน (ยังไม่มี Baseline)') + ' · งบประมาณ = ต้นทุนคงที่ + ต้นทุนทรัพยากร</p></div></div>' +
      '<div class="cards">' + card('งบประมาณ (BAC)', m(tot.bac), 'บาท', 'b') + card('มูลค่าตามแผน (PV)', m(tot.pv), 'บาท') + card('มูลค่างานที่ได้ (EV)', m(tot.ev), 'บาท', 'g') + card('ต้นทุนจริง (AC)', m(tot.ac), 'บาท', 'y') +
      card('SPI', tot.spi.toFixed(2), tot.spi < 1 ? 'ช้ากว่าแผน' : 'ตามหรือเร็วกว่าแผน', tot.spi < 1 ? 'c' : 'g') + card('CPI', tot.ac ? tot.cpi.toFixed(2) : '-', tot.ac ? (tot.cpi < 1 ? 'ใช้เงินเกินมูลค่างาน' : 'อยู่ในงบ') : 'ยังไม่มีต้นทุนจริง', tot.cpi && tot.cpi < 1 ? 'c' : 'g') + card('ประมาณการเมื่อเสร็จ (EAC)', m(eac), 'VAC ' + m(tot.bac - eac), eac > tot.bac ? 'c' : 'g') + '</div>' +
      '<div class="box"><h3>สรุปตามหมวดงาน</h3><table class="dt"><tr><th>หมวดงาน</th><th>BAC</th><th>PV</th><th>EV</th><th>AC</th><th>SV</th><th>CV</th><th>SPI</th><th>CPI</th></tr>' +
      groups.map(x => '<tr><td>' + esc(x.t.name) + '</td><td>' + m(x.bac) + '</td><td>' + m(x.pv) + '</td><td>' + m(x.ev) + '</td><td>' + m(x.ac) + '</td><td class="' + (x.ev - x.pv < 0 ? 'neg' : '') + '">' + m(x.ev - x.pv) + '</td><td class="' + (x.ev - x.ac < 0 ? 'neg' : '') + '">' + m(x.ev - x.ac) + '</td><td>' + (x.pv ? x.spi.toFixed(2) : '-') + '</td><td>' + (x.ac ? x.cpi.toFixed(2) : '-') + '</td></tr>').join('') +
      '<tr style="font-weight:700"><td>รวม</td><td>' + m(tot.bac) + '</td><td>' + m(tot.pv) + '</td><td>' + m(tot.ev) + '</td><td>' + m(tot.ac) + '</td><td>' + m(tot.ev - tot.pv) + '</td><td>' + m(tot.ev - tot.ac) + '</td><td>' + tot.spi.toFixed(2) + '</td><td>' + (tot.ac ? tot.cpi.toFixed(2) : '-') + '</td></tr></table>' +
      '<p class="mut">กรอกต้นทุนจริง (AC) ของแต่ละงานได้ที่แผงรายละเอียด แท็บ "สถานะ/ความคืบหน้า"</p></div>';
  }

  function checks() {
    const L = P.tasks.filter(t => !t._sum), n = L.length || 1;
    const succOf = new Set(); P.tasks.forEach(t => (t.preds || []).forEach(l => succOf.add(l.uid)));
    const first = L[0], last = L[L.length - 1];
    const dd = KP.dn(P.dataDate);
    const allLinks = []; P.tasks.forEach(t => (t.preds || []).forEach(l => allLinks.push(l)));
    const C2 = [
      ['ไม่มีงานก่อนหน้า', 'งานที่ไม่มี Predecessor (ยกเว้นงานแรก)', L.filter(t => t !== first && !(t.preds || []).length), 5],
      ['ไม่มีงานถัดไป', 'งานปลายเปิด (ยกเว้นงานสุดท้าย)', L.filter(t => t !== last && !succOf.has(t.uid)), 5],
      ['Lead (Lag ติดลบ)', 'ความสัมพันธ์ที่ใช้ Lag ติดลบ ควรเป็น 0', L.filter(t => (t.preds || []).some(l => l.lag < 0)), 0],
      ['ใช้ Lag', 'ความสัมพันธ์ที่มี Lag บวก ไม่ควรเกิน 5%', L.filter(t => (t.preds || []).some(l => l.lag > 0)), 5],
      ['ความสัมพันธ์ไม่ใช่ FS', 'ควรเป็น FS อย่างน้อย 90%', L.filter(t => (t.preds || []).some(l => l.type !== 'FS')), 10, allLinks.length ? allLinks.filter(l => l.type !== 'FS').length / allLinks.length * 100 : 0],
      ['ข้อจำกัดแข็ง', 'MSO / MFO / SNLT / FNLT ไม่ควรเกิน 5%', L.filter(t => ['MSO', 'MFO', 'SNLT', 'FNLT'].includes(t.cons)), 5],
      ['Float สูง', 'Total Float มากกว่า 44 วันทำงาน', L.filter(t => t._tf > 44), 5],
      ['Float ติดลบ', 'งานที่ Total Float < 0', L.filter(t => t._tf < 0), 0],
      ['ระยะเวลายาว', 'งานที่ยาวกว่า 44 วันทำงาน', L.filter(t => t._d > 44), 5],
      ['วันที่จริงไม่ถูกต้อง', 'เริ่ม/เสร็จจริงหลัง Data Date', L.filter(t => (t.aStart && KP.dn(t.aStart) > dd) || (t.aFinish && KP.dn(t.aFinish) > dd)), 0],
      ['งานค้างก่อน Data Date', 'งานที่ควรเริ่มแล้วแต่ยังไม่มีความคืบหน้า', L.filter(t => +t.pct === 0 && t.blStart && KP.dn(t.blStart) < dd), 0],
      ['ไม่มี Baseline', 'งานที่ยังไม่มีวันที่ Baseline', L.filter(t => !t.blStart), 0]
    ];
    return C2.map(([t, d, list, lim, pctOverride]) => { const pc = pctOverride != null ? pctOverride : list.length / n * 100; return { t, d, list, pc, ok: lim === 0 ? list.length === 0 : pc <= lim, lim }; });
  }
  let chkOpen = null;
  function chkView() {
    const cs = checks(); const pass = cs.filter(c => c.ok).length;
    OV.innerHTML = '<div class="vh"><div><h2>ตรวจคุณภาพแผนงาน</h2><p>ผ่าน ' + pass + ' จาก ' + cs.length + ' เกณฑ์ (อ้างอิงแนวทาง DCMA 14 จุด) · คลิกการ์ดเพื่อดูรายการงาน' + (P._r.cycle ? ' · <b class="neg">พบความสัมพันธ์วนซ้ำ!</b>' : '') + '</p></div></div>' +
      '<div class="chk">' + cs.map((c, k) => '<div class="card ' + (c.ok ? 'g' : 'c') + '" data-ck="' + k + '"><div class="k" style="display:flex;justify-content:space-between">' + c.t + '<span class="tag ' + (c.ok ? 'ok' : 'bad') + '">' + (c.ok ? 'ผ่าน' : 'ควรแก้') + '</span></div><div class="v">' + c.list.length + ' <span style="font-size:13px;font-weight:400;color:var(--ink3)">งาน · ' + c.pc.toFixed(1) + '%</span></div><div class="s">' + c.d + '</div></div>').join('') + '</div>' +
      (chkOpen != null ? '<div class="box" style="margin-top:16px"><h3>' + cs[chkOpen].t + '</h3><table class="dt"><tr><th>รหัส</th><th>ชื่องาน</th><th>เริ่ม</th><th>เสร็จ</th><th>Float</th><th>งานก่อนหน้า</th></tr>' + cs[chkOpen].list.map(t => '<tr class="click" data-sel="' + t.uid + '"><td>' + esc(t.code) + '</td><td>' + esc(t.name) + '</td><td>' + F(t._es) + '</td><td>' + F(t._ef) + '</td><td>' + t._tf + '</td><td>' + esc(KP.predText(P, t)) + '</td></tr>').join('') + '</table></div>' : '');
    OV.querySelectorAll('[data-ck]').forEach(c => c.onclick = () => { chkOpen = +c.dataset.ck; chkView(); });
  }

  function riskView() {
    const R = P.risks = P.risks || [];
    const col = s => s >= 15 ? '#e5484d' : s >= 8 ? '#f59e0b' : s >= 4 ? '#eab308' : '#22a06b';
    const cell = (pr, im) => R.filter(r => +r.prob === pr && +r.impact === im).length;
    OV.innerHTML = '<div class="vh"><div><h2>ทะเบียนความเสี่ยง</h2><p>คะแนน = โอกาส × ผลกระทบ (1–5) · ' + R.length + ' รายการ</p></div><div class="act"><button class="btn pri" id="rkadd">+ เพิ่มความเสี่ยง</button></div></div>' +
      '<div class="grid2"><div class="box"><table class="dt"><tr><th>ความเสี่ยง</th><th>โอกาส</th><th>ผลกระทบ</th><th>คะแนน</th><th>งานที่เกี่ยวข้อง</th><th>ผู้รับผิดชอบ</th><th>มาตรการ</th><th>สถานะ</th><th></th></tr>' +
      R.map((r, k) => { const s = (+r.prob || 0) * (+r.impact || 0); return '<tr data-rk="' + k + '"><td><input data-f="title" value="' + esc(r.title) + '"></td><td><select data-f="prob">' + [1, 2, 3, 4, 5].map(v => '<option' + (+r.prob === v ? ' selected' : '') + '>' + v + '</option>').join('') + '</select></td><td><select data-f="impact">' + [1, 2, 3, 4, 5].map(v => '<option' + (+r.impact === v ? ' selected' : '') + '>' + v + '</option>').join('') + '</select></td><td><span class="tag" style="background:' + col(s) + ';color:#fff">' + s + '</span></td><td><input data-f="task" value="' + esc(r.task || '') + '" style="width:80px"></td><td><input data-f="owner" value="' + esc(r.owner || '') + '" style="width:90px"></td><td><input data-f="action" value="' + esc(r.action || '') + '"></td><td><select data-f="status">' + ['เปิด', 'เฝ้าระวัง', 'ปิด'].map(v => '<option' + (r.status === v ? ' selected' : '') + '>' + v + '</option>').join('') + '</select></td><td><button class="x" data-rkdel="' + k + '">✕</button></td></tr>'; }).join('') + '</table></div>' +
      '<div class="box"><h3>Risk Matrix</h3><div style="display:flex;gap:10px"><div style="writing-mode:vertical-rl;transform:rotate(180deg);color:var(--ink2);text-align:center">โอกาส →</div><div><div class="heat">' + [5, 4, 3, 2, 1].map(pr => [1, 2, 3, 4, 5].map(im => '<div style="background:' + col(pr * im) + ';opacity:' + (cell(pr, im) ? 1 : .35) + '">' + (cell(pr, im) || '') + '</div>').join('')).join('') + '</div><div style="color:var(--ink2);text-align:center;margin-top:6px">ผลกระทบ →</div></div></div></div></div>';
    $('#rkadd').onclick = () => change(() => { R.push({ id: Date.now(), title: 'ความเสี่ยงใหม่', prob: 3, impact: 3, owner: '', task: '', action: '', status: 'เปิด' }); });
    OV.querySelectorAll('[data-rk]').forEach(tr => tr.querySelectorAll('[data-f]').forEach(el => el.onchange = () => change(() => { R[+tr.dataset.rk][el.dataset.f] = el.value; })));
    OV.querySelectorAll('[data-rkdel]').forEach(b => b.onclick = () => change(() => { R.splice(+b.dataset.rkdel, 1); }));
  }

  let wiRes = null;
  function whatifView() {
    const groups = P.tasks.filter(t => t._sum);
    OV.innerHTML = '<div class="vh"><div><h2>What-if: ทดลองสถานการณ์</h2><p>ทดลองเปลี่ยนระยะเวลาหรือเพิ่มความล่าช้า แล้วดูผลต่อวันเสร็จโดยยังไม่แก้แผนจริง</p></div></div>' +
      '<div class="grid2"><div class="box"><div class="form" style="grid-template-columns:1fr 1fr"><label class="w2">ขอบเขต<select id="wiScope"><option value="">ทุกงาน</option>' + groups.map(t => '<option value="' + t.uid + '">' + esc(wbsNo[t.uid] + ' ' + t.name) + '</option>').join('') + '</select></label>' +
      '<label>เปลี่ยนระยะเวลา (%)<input id="wiPct" type="number" value="10"></label><label>เฉพาะงานที่ยังไม่เสร็จ<select id="wiOpen"><option value="1">ใช่</option><option value="0">ไม่</option></select></label>' +
      '<label>เลื่อนงาน (รหัส)<input id="wiTask" placeholder="เช่น A1270"></label><label>ล่าช้าเพิ่ม (วัน)<input id="wiDelay" type="number" value="0"></label></div>' +
      '<div style="display:flex;gap:8px;margin-top:14px"><button class="btn pri" id="wiRun">คำนวณสถานการณ์</button>' + (wiRes ? '<button class="btn" id="wiApply">นำไปใช้กับแผนจริง</button>' : '') + '</div></div>' +
      '<div class="box"><h3>ผลลัพธ์</h3>' + (wiRes ? '<div class="cards" style="grid-template-columns:1fr 1fr">' + card('วันเสร็จปัจจุบัน', F(P._r.finish), P._r.critCount + ' งานวิกฤต', 'b') + card('วันเสร็จตามสถานการณ์', F(wiRes.r.finish), wiRes.r.critCount + ' งานวิกฤต', wiRes.r.finish > P._r.finish ? 'c' : 'g') + '</div><p style="font-size:16px">ผลต่าง: <b class="' + (wiRes.r.finish > P._r.finish ? 'neg' : '') + '">' + (wiRes.r.cal.count(Math.min(P._r.finish, wiRes.r.finish), Math.max(P._r.finish, wiRes.r.finish)) - 1) * Math.sign(wiRes.r.finish - P._r.finish) + ' วันทำงาน</b> · ปรับ ' + wiRes.n + ' งาน</p>' : '<p class="mut">กำหนดเงื่อนไขแล้วกด "คำนวณสถานการณ์"</p>') + '</div></div>';
    $('#wiRun').onclick = () => {
      const Q = KPIO.fromNative(KPIO.toNative(P)); KP.schedule(Q);
      const sc = +$('#wiScope').value, pct = +$('#wiPct').value || 0, op = $('#wiOpen').value === '1';
      let a = 0, b = Q.tasks.length; if (sc) { a = Q.tasks.findIndex(t => t.uid === sc) + 1; b = KP.descEnd(Q, a - 1); }
      let n = 0;
      for (let i = a; i < b; i++) { const t = Q.tasks[i]; if (t._sum || t._ms || (op && +t.pct >= 100)) continue; t.dur = Math.max(1, Math.round(t.dur * (1 + pct / 100))); n++; }
      const code = $('#wiTask').value.trim(), dl = +$('#wiDelay').value || 0;
      if (code && dl) { const t = Q.tasks.find(x => x.code === code); if (t) { t.dur += dl; n++; } else toast('ไม่พบรหัส ' + code); }
      const r = KP.schedule(Q); wiRes = { Q, r, n }; whatifView();
    };
    if (wiRes) $('#wiApply').onclick = async () => { if (await confirmBox('นำไปใช้', 'แทนที่แผนจริงด้วยสถานการณ์นี้ใช่หรือไม่? (Ctrl+Z เลิกทำได้)')) { const Q = wiRes.Q; wiRes = null; change(() => { P.tasks = Q.tasks; }); } };
  }

  function setView() {
    OV.innerHTML = '<div class="vh"><div><h2>ตั้งค่า</h2><p>การแสดงผลและการคำนวณ</p></div></div><div class="grid2"><div class="box"><h3>การแสดงผล</h3><div class="form" style="grid-template-columns:1fr 1fr">' +
      '<label>ธีมสี<button class="btn" id="sTheme" style="justify-content:flex-start">🎨 ' + esc((THEMES.find(t => t[0] === UI.theme) || THEMES[0])[1]) + ' — เปลี่ยน...</button></label>' +
      '<label>รูปแบบวันที่ (ตาราง/Gantt/รายงาน)<select id="sFmt">' + [['th', '07-ธ.ค.-26 (ค.ศ.)'], ['th-be', '07-ธ.ค.-69 (พ.ศ.)'], ['thf', '07 ธ.ค. 2026 (ค.ศ.)'], ['thf-be', '07 ธ.ค. 2569 (พ.ศ.)'], ['d2', '07/12/26 วัน/เดือน/ปี (ค.ศ.)'], ['d2-be', '07/12/69 วัน/เดือน/ปี (พ.ศ.)'], ['d4', '07/12/2026 วัน/เดือน/ปี (ค.ศ.)'], ['d4-be', '07/12/2569 วัน/เดือน/ปี (พ.ศ.)'], ['m2', '12/07/26 เดือน/วัน/ปี (ค.ศ.)'], ['m2-be', '12/07/69 เดือน/วัน/ปี (พ.ศ.)'], ['m4', '12/07/2026 เดือน/วัน/ปี (ค.ศ.)'], ['m4-be', '12/07/2569 เดือน/วัน/ปี (พ.ศ.)'], ['ymd', '2026/12/07 ปี/เดือน/วัน (ค.ศ.)'], ['ymd-be', '2569/12/07 ปี/เดือน/วัน (พ.ศ.)'], ['en', '07-Dec-26'], ['enf', '07 Dec 2026'], ['iso', '2026-12-07 (ISO)']].map(([k, t]) => '<option value="' + k + '"' + (UI.dfmt === k ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>' +
      '<label>ช่องกรอกวันที่ (ลำดับ)<select id="sDin">' + [['dmy', 'วัน/เดือน/ปี (15/09/2026)'], ['mdy', 'เดือน/วัน/ปี (09/15/2026)'], ['ymd', 'ปี/เดือน/วัน (2026/09/15)']].map(([k, t]) => '<option value="' + k + '"' + ((UI.dinOrder || 'dmy') === k ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>' +
      '<label>ปีในช่องกรอกวันที่<select id="sDinEra"><option value="ce">ค.ศ. (2026)</option><option value="be"' + (UI.dinEra === 'be' ? ' selected' : '') + '>พ.ศ. (2569)</option><option value="ce2"' + (UI.dinEra === 'ce2' ? ' selected' : '') + '>ค.ศ. 2 หลัก (26)</option><option value="be2"' + (UI.dinEra === 'be2' ? ' selected' : '') + '>พ.ศ. 2 หลัก (69)</option></select></label>' +
      '<label>บันทึก .xml (MS Project) คู่กับ .kenplan<select id="sDual"><option value="1">ทุกครั้งที่บันทึก</option><option value="0"' + (UI.dualXml === false ? ' selected' : '') + '>ไม่บันทึก</option></select></label>' +
      '<label>เลื่อนขึ้นลงแล้ว Gantt ตามไปที่แท่งงาน<select id="sFollow"><option value="1">ใช่</option><option value="0"' + (UI.followRows === false ? ' selected' : '') + '>ไม่</option></select></label>' +
      '<label>ความสูงแถว<select id="sRow"><option value="24">ปกติ</option><option value="30"' + (RH === 30 ? ' selected' : '') + '>กว้าง</option></select></label>' +
      '<label>มาตราส่วน Gantt<select id="sZoom">' + ZOOMS.map((z, i) => '<option value="' + i + '"' + (UI.zoom === i ? ' selected' : '') + '>' + z.t + '</option>').join('') + '</select></label></div></div>' +
      '<div class="box"><h3>การคำนวณ</h3><div class="form" style="grid-template-columns:1fr 1fr"><label>งานวิกฤตเมื่อ Total Float ≤ (วัน)<input id="sCrit" type="number" value="' + (P.settings.critThreshold || 0) + '"></label>' +
      '<label>กำหนดเสร็จตามสัญญา<input id="sDl" type="date" value="' + esc(P.deadline || '') + '"></label></div><p class="mut">หากกำหนดวันเสร็จตามสัญญา Float จะคำนวณเทียบวันนั้น งานที่ทำให้เสร็จช้ากว่าจะมี Float ติดลบ</p></div></div>' +
      '<div class="box"><h3>เผยแพร่ขึ้นเว็บ (GitHub Pages)</h3><p class="mut">อัปโหลดหน้าสรุปแผน (Gantt, S-Curve, ความก้าวหน้า) ขึ้นเว็บ ให้ทีมเปิดดูจากมือถือได้ และอัปเดตเองทุกครั้งที่บันทึก</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" id="webCfg">ตั้งค่า...</button><button class="btn" id="webPub">เผยแพร่ตอนนี้</button><button class="btn" id="webHelp">วิธีตั้งค่า GitHub</button></div></div>' +
      '<div class="box"><h3>สีแท่ง Gantt</h3><div class="colorrow">' + [['bar', 'งานปกติ'], ['crit', 'งานวิกฤต'], ['done', 'ส่วนที่เสร็จ'], ['sum', 'งานสรุป'], ['ms', 'Milestone'], ['bl', 'Baseline']].map(([k, t]) => '<label><input type="color" data-bc="' + k + '" value="' + esc((UI.colors && UI.colors[k]) || C[k] || '#888888') + '">' + t + '</label>').join('') + '</div><button class="btn" id="bcReset" style="margin-top:12px">คืนค่าสีเริ่มต้น</button><p class="mut">กำหนดสีรายงานได้ที่แผงรายละเอียด แท็บ ทั่วไป → สีแท่ง</p></div>';
    OV.querySelectorAll('[data-bc]').forEach(el => el.oninput = () => { UI.colors = UI.colors || {}; UI.colors[el.dataset.bc] = el.value; saveUI(); readColors(); });
    $('#bcReset').onclick = () => { UI.colors = {}; saveUI(); readColors(); setView(); };
    $('#webCfg').onclick = () => KPV.webSettings(); $('#webPub').onclick = () => KPV.publishWeb(false); $('#webHelp').onclick = () => KPV.helpGitHub();
    $('#sFollow').onchange = e => { UI.followRows = e.target.value === '1'; saveUI(); };
    $('#sDual').onchange = e => { UI.dualXml = e.target.value === '1'; saveUI(); };
    $('#sRow').onchange = e => { UI.rowH = +e.target.value; saveUI(); toast('เปลี่ยนความสูงแถวแล้ว (มีผลเมื่อเปิดโปรแกรมใหม่)'); };
    $('#sTheme').onclick = () => { themeDialog(); };
    $('#sFmt').onchange = e => { UI.dfmt = e.target.value; saveUI(); renderAll(); };
    $('#sDin').onchange = e => { UI.dinOrder = e.target.value; saveUI(); KPDate.setCfg({ order: UI.dinOrder }); toast('ช่องกรอกวันที่: ' + e.target.selectedOptions[0].textContent.split(' (')[0]); };
    $('#sDinEra').onchange = e => { UI.dinEra = e.target.value; saveUI(); KPDate.setCfg({ era: UI.dinEra }); toast('ปีในช่องกรอกวันที่: ' + e.target.selectedOptions[0].textContent); };
    $('#sZoom').onchange = e => { UI.zoom = +e.target.value; saveUI(); };
    $('#sCrit').onchange = e => change(() => { P.settings.critThreshold = +e.target.value || 0; });
    $('#sDl').onchange = e => change(() => { P.deadline = e.target.value; });
  }
  async function projView() {
    const rec = await api.recent();
    if (view !== 'proj') return;
    OV.innerHTML = '<div class="vh"><div><h2>โครงการ</h2><p>' + (filePath ? esc(filePath) : 'ยังไม่ได้บันทึกเป็นไฟล์') + '</p></div><div class="act"><button class="btn" id="pjNew">แผนใหม่</button><button class="btn" id="pjOpen">เปิดไฟล์...</button><button class="btn pri" id="pjSave">บันทึก</button></div></div>' +
      '<div class="grid2"><div class="box"><h3>ข้อมูลโครงการ</h3><div class="form" style="grid-template-columns:1fr 1fr"><label class="w2">ชื่อโครงการ<input id="pjName" value="' + esc(P.name) + '"></label><label>วันเริ่มโครงการ<input id="pjStart" type="date" value="' + esc(P.start) + '"></label><label>Data Date<input id="pjDD" type="date" value="' + esc(P.dataDate) + '"></label><label>กำหนดเสร็จตามสัญญา<input id="pjDl" type="date" value="' + esc(P.deadline || '') + '"></label><label>ปฏิทิน<div class="ro">' + esc(P.calendar.name) + '</div></label></div></div>' +
      '<div class="box"><h3>ไฟล์ล่าสุด</h3>' + (rec.length ? '<table class="dt">' + rec.map(p => '<tr class="click" data-open="' + esc(p) + '"><td>' + ic('file') + '</td><td>' + esc(p.split(/[\\/]/).pop()) + '<div class="mut" style="font-size:11px">' + esc(p) + '</div></td></tr>').join('') + '</table>' : '<p class="mut">ยังไม่มี</p>') + '<div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="pjMpp">เปิด .mpp</button><button class="btn" id="pjXml">นำเข้า MS Project XML</button><button class="btn" id="pjXer">นำเข้า P6 XER</button><button class="btn" id="pjSample">เปิดตัวอย่าง</button></div></div></div>';
    $('#pjNew').onclick = newFile; $('#pjOpen').onclick = () => openDlg('any'); $('#pjSave').onclick = () => saveFile();
    $('#pjXml').onclick = () => openDlg('xml'); $('#pjMpp').onclick = () => openDlg('mpp'); $('#pjXer').onclick = () => openDlg('xer'); $('#pjSample').onclick = openSample;
    const bind = (id, k) => $(id).onchange = e => change(() => { P[k] = e.target.value; });
    bind('#pjName', 'name'); bind('#pjStart', 'start'); bind('#pjDD', 'dataDate'); bind('#pjDl', 'deadline');
    OV.querySelectorAll('[data-open]').forEach(tr => tr.onclick = () => openPath(tr.dataset.open));
  }
  OV.addEventListener('click', e => {
    const s = e.target.closest('[data-sel]'); if (s && !e.target.closest('input,select,button')) { sel = +s.dataset.sel; multi.clear(); filter = 'all'; go('act'); computeRows(); ensureVisible(sel); const t = selTask(); if (t) gotoDate(t._es); renderAll(); }
    const g = e.target.closest('[data-go]'); if (g) go(g.dataset.go);
  });

  // ---------- render all ----------
  function renderAll() {
    if (!P) return;
    if (!P._r) recalc();
    wbsNo = KP.wbsNumbers(P);
    renderStatus();
    if (view === 'act') { renderToolbar(); renderHead(); renderTable(); drawGantt(); renderDetail(); }
    else if (EXT[view]) EXT[view]();
    else ({ dash: dashView, cal: calView, base: baseView, res: resView, evm: evmView, chk: chkView, risk: riskView, whatif: whatifView, set: setView, proj: projView }[view] || dashView)();
  }

  // ---------- command palette ----------
  const PCMDS = () => [
    ['เพิ่มงาน', () => addTask()], ['เพิ่ม Milestone', () => addTask(true)], ['บันทึก', () => saveFile()], ['เปิดไฟล์', () => openDlg('any')], ['เปิดไฟล์ Microsoft Project (.mpp)', () => openDlg('mpp')], ['นำเข้า Microsoft Project XML', () => openDlg('xml')], ['นำเข้า Primavera P6 XER', () => openDlg('xer')],
    ['ส่งออก Microsoft Project XML', exportXML], ['ส่งออก Primavera P6 (XML / XER)', () => KPV.exportP6()], ['Look Ahead', () => go('look')], ['แผนงาน 3 สัปดาห์ (Three Week Schedule)', () => go('tw')], ['บันทึกหน้างาน / สภาพอากาศ / รูปถ่าย', () => go('site')], ['รายจ่าย / วัสดุ / จัดซื้อ', () => go('cost')], ['Cash Flow / EVM', () => go('cash')], ['ความล่าช้า / EOT / ค่าปรับ', () => go('delay')], ['ส่งออก Excel', exportXLSX], ['ส่งออก CSV', exportCSV], ['ส่งออก PDF', exportPDF], ['พิมพ์', printGantt], ['Network Diagram', () => go('net')], ['Team Planner', () => go('team')], ['Resource Usage', () => go('rusage')], ['Task Usage', () => go('tusage')], ['ปฏิทินงาน', () => go('calv')], ['รายงาน', () => go('rep')], ['เผยแพร่ขึ้นเว็บ', () => KPV.publishWeb(false)], ['ตั้งค่าเผยแพร่เว็บ (GitHub)', () => KPV.webSettings()], ['โหมดนำเสนอ', () => KPV.presOpen()], ['สรุปผู้บริหาร', () => go('rep')], ['Monte Carlo', () => go('mc')], ['เปรียบเทียบแผน', () => go('cmp')], ['รหัสงานและฟิลด์', () => go('codes')], ['เกลี่ยทรัพยากร', () => KPV.levelDialog()], ['กำหนด Baseline', () => setBaseline()], ['บันทึก Snapshot ความก้าวหน้า', () => KPV.takeSnapshot()], ['นำเข้างานจาก Excel', () => KPV.importDialog()], ['เพิ่มงานทำซ้ำ', recurringTask], ['ตัวกรองกำหนดเอง', filterEditor], ['ตั้ง Data Date', setDataDate], ['คำนวณแผนใหม่ (F9)', f9],
    ['ไปที่ภาพรวม', () => go('dash')], ['Master Schedule (S-Curve + Gantt)', () => go('master')], ['Task Board', () => go('board')], ['การเงิน / เบิกงวด (IPC)', () => go('fin')], ['เทมเพลตบ้าน 2 ชั้น', () => KPV.houseTemplate()], ['ไปที่กิจกรรม', () => go('act')], ['ไปที่ปฏิทิน', () => go('cal')], ['ไปที่ทรัพยากร', () => go('res')], ['ไปที่ EVM', () => go('evm')], ['ตรวจแผน', () => go('chk')], ['เลือกธีมสี', themeDialog], ['สลับโหมดสว่าง/มืด', toggleTheme], ['คีย์ลัด', showKeys]
  ];
  let pItems = [], pIdx = 0;
  function openPalette(q) { $('#palette').classList.add('on'); const i = $('#pin'); i.value = q || ''; i.focus(); fillPalette(); }
  function fillPalette() {
    const q = $('#pin').value.trim().toLowerCase();
    const cmds = PCMDS().filter(([t]) => !q || t.toLowerCase().includes(q)).map(([t, f]) => ({ t, s: 'คำสั่ง', f }));
    const tasks = q ? P.tasks.filter(t => (t.code || '').toLowerCase().includes(q) || t.name.toLowerCase().includes(q)).slice(0, 30).map(t => ({ t: (t.code ? t.code + ' · ' : '') + t.name, s: F(t._es) + ' – ' + F(t._ef), f: () => { go('act'); sel = t.uid; multi.clear(); filter = 'all'; search = ''; renderAll(); computeRows(); ensureVisible(t.uid); gotoDate(t._es); renderAll(); } })) : [];
    pItems = [...tasks, ...cmds]; pIdx = 0;
    $('#plist').innerHTML = pItems.map((it, k) => '<button data-k="' + k + '" class="' + (k === 0 ? 'on' : '') + '">' + esc(it.t) + '<small>' + esc(it.s) + '</small></button>').join('') || '<div class="mut" style="padding:12px">ไม่พบ</div>';
  }
  function closePalette() { $('#palette').classList.remove('on'); }
  $('#pin').addEventListener('input', fillPalette);
  $('#pin').addEventListener('keydown', e => {
    if (e.key === 'Escape') closePalette();
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { pIdx = Math.max(0, Math.min(pItems.length - 1, pIdx + (e.key === 'ArrowDown' ? 1 : -1))); $('#plist').querySelectorAll('button').forEach((b, k) => b.classList.toggle('on', k === pIdx)); e.preventDefault(); }
    else if (e.key === 'Enter') { const it = pItems[pIdx]; closePalette(); if (it) it.f(); }
    e.stopPropagation();
  });
  $('#plist').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) { closePalette(); pItems[+b.dataset.k].f(); } });
  $('#palette').addEventListener('mousedown', e => { if (e.target.id === 'palette') closePalette(); });
  $('#gsearch').addEventListener('focus', e => { e.target.blur(); openPalette(); });

  // ---------- top buttons ----------
  $('#bUndo').onclick = undo; $('#bRedo').onclick = redo; $('#bF9').onclick = f9; $('#bDD').onclick = setDataDate; $('#bTheme').onclick = themeDialog; $('#bTheme').title = 'เลือกธีมสี';
  $('#pname').ondblclick = projInfo;

  // ---------- keyboard ----------
  document.addEventListener('keydown', e => {
    const k = e.key, ctrl = e.ctrlKey || e.metaKey;
    const typing = e.target.closest && e.target.closest('input,textarea,select');
    if ($('#modal').classList.contains('on')) { if (k === 'Escape') $('#mBtns button').click(); if (k === 'Enter' && !e.target.closest('textarea')) { const b = $('#mBtns .pri'); if (b) b.click(); } return; }
    if (ctrl && k.toLowerCase() === 'k') { e.preventDefault(); return openPalette(); }
    if (ctrl && k.toLowerCase() === 's') { e.preventDefault(); return saveFile(e.shiftKey); }
    if (ctrl && k.toLowerCase() === 'o') { e.preventDefault(); return openDlg('any'); }
    if (ctrl && k.toLowerCase() === 'n') { e.preventDefault(); return newFile(); }
    if (ctrl && k.toLowerCase() === 'p') { e.preventDefault(); return printGantt(); }
    if (k === 'F9') { e.preventDefault(); return f9(); }
    if (k === 'F5' && !e.shiftKey) { e.preventDefault(); return updateNow(); }
    if (k === 'F11') { e.preventDefault(); return api.toggleFull(); }
    if (k === 'F12' && ctrl && e.shiftKey) return api.devtools();
    if (typing) return;
    if (ctrl && k.toLowerCase() === 'z') { e.preventDefault(); return undo(); }
    if (ctrl && (k.toLowerCase() === 'y' || (e.shiftKey && k.toLowerCase() === 'z'))) { e.preventDefault(); return redo(); }
    if (view !== 'act') return;
    if (ctrl && k.toLowerCase() === 'f') { e.preventDefault(); const s = $('#tsearch'); if (s) s.focus(); return; }
    if (k === 'Insert') { e.preventDefault(); return addTask(); }
    if (k === 'Delete') { e.preventDefault(); return delTasks(); }
    if (k === 'F2' && ctrl) { e.preventDefault(); return e.shiftKey ? unlinkSel() : linkSel(); }
    if (e.altKey && e.shiftKey && k === 'ArrowRight') { e.preventDefault(); return indent(1); }
    if (e.altKey && e.shiftKey && k === 'ArrowLeft') { e.preventDefault(); return indent(-1); }
    if (ctrl && k === 'ArrowUp') { e.preventDefault(); return moveBlock(-1); }
    if (ctrl && k === 'ArrowDown') { e.preventDefault(); return moveBlock(1); }
    if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); return moveSel(k === 'ArrowDown' ? 1 : -1); }
    if ((k === 'F2' || k === 'Enter') && sel != null) { e.preventDefault(); const td = document.querySelector('.tr[data-u="' + sel + '"] .c-name'); if (td) editCell(sel, 'name', td); return; }
    if (k === 'Escape') { closeMenu(); multi.clear(); renderTable(); drawGantt(); }
  });
  window.addEventListener('resize', () => { drawGantt(); renderTable(); });

  // ---------- close / open from OS ----------
  api.onCloseRequest(async () => { const r = await api.confirmClose(dirty); if (r === 'save') { const ok = await saveFile(); if (ok) api.forceClose(); } });
  api.onOpenFile(async o => { if (await guardDirty()) openObj(o); });

  const EXT = {};
  window.KPI = { get P() { return P; }, set P(v) { P = v; }, EXT, OV, UI, saveUI, change, renderAll, go, modal, confirmBox, toast, esc, num, F, FD, ic, budget, resCost, selectTask, gotoDate, blOf, fieldVal, calName, recalc, selected, setDirty, api, get C() { return C; }, get wbsNo() { return wbsNo; }, card, drawCurve, rr, guardDirty, loadProject, exportPNG, get view() { return view; }, preview, tableHTML, openObj, openPath, get dirty() { return dirty; }, get filePath() { return filePath; }, __rows: () => rows };
  window.__kp = { get P() { return P; }, cmd, addTask, indent, linkSel, unlinkSel, undo, redo, selectTask, go, setField, exportXML, openObj, get rows() { return rows; } };
  // ---------- start ----------
  (async function start() {
    document.documentElement.dataset.theme = UI.theme; readColors(); applyLayout();
    renderSide(); go('act');
    const st = await api.startup();
    if (st) { openObj(st); return; }
    const d = LS('draft');
    if (d && d.data) { try { loadProject(KPIO.fromNative(d.data), d.path); if (d.dirty) setDirty(true); renderStatus(); return; } catch { } }
    loadProject(KPSample());
  })().then(() => {
    const now = window.KP_UI_VERSION, prev = LS('uiVer');
    if (now && prev && prev !== now) setTimeout(() => modal('อัปเดตเรียบร้อย', '<p>KenPlan อัปเดตเป็นเวอร์ชัน <b>' + esc(now) + '</b> แล้ว (จาก ' + esc(prev) + ')</p>'), 600);
    if (now) LS('uiVer', now);
    setTimeout(() => updateNow(true), 4000);
  });
})();
