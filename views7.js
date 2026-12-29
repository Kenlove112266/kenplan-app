/* KenPlan: Look Ahead, site management (daily log, weather, manpower, machinery, issues, photos),
   cost & material control, Cash Flow / EVM, delay analysis, EOT register, liquidated-damages simulation,
   dashboard status charts and Primavera P6 export (PMXML / XER). */
(() => {
  'use strict';
  const K = window.KPI; if (!K) return;
  const $ = s => document.querySelector(s);
  const { esc, toast, modal } = K;
  const P = () => K.P;
  const F = n => K.F(n);
  const DS = n => KP.ds(n), DN = s => KP.dn(s);
  const m0 = v => Math.round(+v || 0).toLocaleString('th-TH');
  const m2 = v => (Math.round((+v || 0) * 100) / 100).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const pc1 = v => (Math.round((+v || 0) * 10) / 10).toFixed(1) + '%';
  const leaves = p => p.tasks.filter(t => !t._sum);
  const nid = arr => arr.reduce((m, x) => Math.max(m, x.id || 0), 0) + 1;
  const safe = s => String(s || '').replace(/[\\/:*?"<>|]/g, '').trim();
  const opt = (list, v) => list.map(o => { const [k, t] = Array.isArray(o) ? o : [o, o]; return '<option value="' + esc(k) + '"' + (String(k) === String(v) ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('');
  const taskByCode = (p, c) => c ? p.tasks.find(t => !t._sum && (t.code === c || String(t.uid) === String(c))) : null;
  const taskLabel = (p, c) => { const t = taskByCode(p, c); return t ? (t.code ? t.code + ' ' : '') + t.name : ''; };
  const taskList = p => '<datalist id="v7tasks">' + leaves(p).map(t => '<option value="' + esc(t.code || t.uid) + '">' + esc(t.name) + '</option>').join('') + '</datalist>';
  const today = () => DS(KP.todayDn());
  const BAC = p => leaves(p).reduce((a, t) => a + K.budget(t), 0);
  const groupOf = (p, t) => { const i = p.tasks.indexOf(t); for (let j = i - 1; j >= 0; j--) if (p.tasks[j].level === 1) return p.tasks[j]; return t.level === 1 ? t : null; };
  const brand = () => (window.KPV && KPV.brand && KPV.brand()) || {};

  // ---------- data stores (saved in the .kenplan file) ----------
  function site(p) { p.site = p.site || {}; const s = p.site; s.logs = s.logs || []; s.issues = s.issues || []; s.photos = s.photos || []; return s; }
  function costs(p) { p.costs = p.costs || {}; const c = p.costs; c.exp = c.exp || []; c.mat = c.mat || []; c.cfg = Object.assign({ costRatio: 85, payLag: 30, acSrc: 'task' }, c.cfg || {}); return c; }
  function delay(p) {
    p.delay = p.delay || {}; const d = p.delay; d.eot = d.eot || [];
    d.ld = Object.assign({ mode: 'pct', rate: 0.1, perDay: 0, min: 100, cap: 10, basis: 'cpm', value: null }, d.ld || {});
    if (!d.contractFinish) { const bl = p.tasks.reduce((m, t) => t.blFinish ? Math.max(m, DN(t.blFinish)) : m, -Infinity); d.contractFinish = p.deadline || (isFinite(bl) ? DS(bl) : DS(p._r.finish)); }
    return d;
  }
  const media = p => (p._media = p._media || {});
  const finOf = p => p.fin || { contract: Math.round(BAC(p)), ret: 5, vat: 7, wht: 3, adv: 0, vos: [], ipcs: [] };
  const voSum = f => (f.vos || []).filter(v => v.status === 'อนุมัติ' || v.status === 'approved' || !v.status).reduce((s, v) => s + (+v.amount || 0), 0);
  const contractValue = p => { const f = finOf(p); return (+f.contract || 0) + voSum(f); };

  // ---------- shared output helpers ----------
  async function printDoc(title, html, o) {
    o = o || {}; const land = !!o.landscape, size = o.size || 'A4';
    const W = { A4: land ? 1123 : 794, A3: land ? 1587 : 1123 }[size];
    const css = '<style>.v7p{font-family:"KP Inter","KP Thai",sans-serif;color:#1b2438;font-size:12px}.v7p h1{font-size:19px;margin:0}.v7p h2{font-size:15px;margin:14px 0 6px;color:#1e3a8a;break-after:avoid;page-break-after:avoid}.v7p table{width:100%;border-collapse:collapse}.v7p th{background:#1e3a8a;color:#fff;font-weight:600;padding:5px 6px;font-size:12px;text-align:left}.v7p td{border-bottom:1px solid #dbe2ee;padding:4px 6px;font-size:12px;vertical-align:top}.v7p tr{page-break-inside:avoid}.v7p thead{display:table-header-group}.v7p .r{text-align:right}.v7p .mut{color:#64748b}.v7p .neg{color:#dc2626}.v7p .pos{color:#16a34a}.v7p .v7kp{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:10px 0}.v7p .v7kp div{border:1px solid #dbe2ee;border-radius:8px;padding:7px 9px;background:#f8fafc}.v7p .v7kp b{display:block;font-size:16px;margin-top:2px}</style>';
    const br = brand();
    const head = '<div style="display:flex;align-items:center;gap:12px;border-bottom:3px solid #1e3a8a;padding-bottom:8px;margin-bottom:10px">' + (br.logo ? '<img src="' + br.logo + '" style="height:42px">' : '') + '<div style="flex:1"><h1>' + esc(title) + '</h1><div class="mut">' + esc(P().name) + '</div></div><div class="mut" style="text-align:right">พิมพ์ ' + esc(F(KP.todayDn())) + '<br>Data Date ' + esc(F(DN(P().dataDate))) + '</div></div>';
    const body = css + '<div class="v7p">' + head + html + '</div>';
    if (!(await K.preview('ตัวอย่าง ' + title, '<div class="pp" style="width:' + W + 'px;min-height:' + Math.round(W * (land ? 0.707 : 1.414)) + 'px;padding:40px;background:#fff;box-sizing:border-box">' + body + '</div>', { paper: true, zoom: W, ok: 'บันทึก PDF', info: size + (land ? ' แนวนอน' : ' แนวตั้ง') }))) return;
    $('#printArea').innerHTML = '<style>@page{size:' + size + ' ' + (land ? 'landscape' : 'portrait') + ';margin:0}html,body{background:#fff!important}</style><div style="background:#fff;padding:10mm 11mm;-webkit-box-decoration-break:clone;box-decoration-break:clone">' + body + '</div>';
    document.body.classList.add('printing'); await new Promise(x => setTimeout(x, 120));
    try { const ok = await K.api.pdf(safe(P().name + ' - ' + title) + '.pdf', { pageSize: size, landscape: land }); if (ok) toast('บันทึก PDF แล้ว'); }
    finally { document.body.classList.remove('printing'); $('#printArea').innerHTML = ''; }
  }
  async function xlsx(name, sheets) {
    const prevHtml = sheets.map(s => '<h3 style="margin:10px 0 6px">' + esc(s.name) + ' (' + s.rows.length + ' แถว)</h3><table class="dt"><tr>' + s.head.map(h => '<th>' + esc(h) + '</th>').join('') + '</tr>' + s.rows.slice(0, 30).map(r => '<tr>' + r.map(v => '<td>' + esc(typeof v === 'number' ? (Number.isInteger(v) ? v.toLocaleString('th-TH') : m2(v)) : (v == null ? '' : v)) + '</td>').join('') + '</tr>').join('') + '</table>' + (s.rows.length > 30 ? '<p class="mut">… แสดง 30 แถวแรก</p>' : '')).join('');
    if (!(await K.preview('ตัวอย่างไฟล์ Excel: ' + name, '<div style="padding:14px;background:var(--panel)">' + prevHtml + '</div>', { ok: 'บันทึก Excel' }))) return;
    const wb = new ExcelJS.Workbook();
    for (const s of sheets) {
      const ws = wb.addWorksheet(s.name.slice(0, 30));
      ws.addRow([P().name + ' — ' + s.name]).font = { bold: true, size: 14 };
      const h = ws.addRow(s.head); h.font = { bold: true, color: { argb: 'FFFFFFFF' } }; h.eachCell(c => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } }; });
      s.rows.forEach(r => ws.addRow(r));
      ws.columns.forEach((c, i) => { c.width = (s.widths || [])[i] || 16; if ((s.money || []).includes(i)) c.numFmt = '#,##0.00'; });
      ws.views = [{ state: 'frozen', ySplit: 2 }];
    }
    const buf = await wb.xlsx.writeBuffer(); let bin = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 8192) bin += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
    const r = await K.api.save({ text: 'data:;base64,' + btoa(bin), defaultName: safe(P().name + ' - ' + name) + '.xlsx', kind: 'xlsx' }); if (r) toast('บันทึก Excel แล้ว');
  }
  const tabs = (list, cur, attr) => '<div class="v7tabs">' + list.map(([k, t]) => '<button class="btn' + (k === cur ? ' pri' : '') + '" data-' + attr + '="' + k + '">' + t + '</button>').join('') + '</div>';
  const bindTabs = (attr, set) => K.OV.querySelectorAll('[data-' + attr + ']').forEach(b => b.onclick = () => set(b.dataset[attr]));
  const on = (sel, fn) => { const e = K.OV.querySelector(sel) || $(sel); if (e) e.onclick = ev => { ev.preventDefault(); fn(ev); }; };

  // ---------- small SVG charts (screen + print) ----------
  function lineChart(o) {
    const FS = o.fs || 12, W = o.w || 1400, H = o.h || 360, L = 66, R = 44, T = 16, B = 38, x0 = o.x0, x1 = Math.max(o.x1, o.x0 + 1);
    let ymax = o.ymax || 0, ymin = 0; for (const s of o.series) for (const [, v] of s.pts) { ymax = Math.max(ymax, v || 0); ymin = Math.min(ymin, v || 0); } for (const h of (o.hlines || [])) ymax = Math.max(ymax, h.v); ymax = ymax || 1; const raw = (ymax - ymin) / 5, mag = Math.pow(10, Math.floor(Math.log10(raw || 1))), stp = [1, 2, 2.5, 5, 10].map(k => k * mag).find(k => k >= raw) || raw; ymax = Math.ceil(ymax / stp) * stp; ymin = Math.floor(ymin / stp) * stp; if (ymax === ymax - 0 && ymax <= ymin) ymax = ymin + stp;
    const X = d => L + (d - x0) / (x1 - x0) * (W - L - R), Y = v => T + (1 - (v - ymin) / (ymax - ymin)) * (H - T - B);
    const fmtY = o.fmtY || (v => Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : Math.abs(v) >= 1e3 ? Math.round(v / 1e3) + 'k' : Math.round(v));
    const ink = o.ink || '#64748b', grid = o.grid || 'rgba(100,116,139,.18)';
    let s = '<svg class="pv" viewBox="0 0 ' + W + ' ' + H + '" width="100%" style="font-family:KP Inter,KP Thai,sans-serif;display:block">';
    for (let v = ymin; v <= ymax + stp / 1000; v += stp) { const y = Y(v); s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '" stroke="' + grid + '"/><text x="' + (L - 6) + '" y="' + (y + 4) + '" text-anchor="end" font-size="' + FS + '" fill="' + ink + '">' + fmtY(v) + '</text>'; }
    const span = x1 - x0, step = span > 900 ? 90 : span > 400 ? 60 : span > 150 ? 30 : span > 60 ? 14 : 7;
    for (let d = x0; d <= x1; d += step) s += '<line x1="' + X(d) + '" x2="' + X(d) + '" y1="' + T + '" y2="' + (H - B) + '" stroke="' + grid + '"/><text x="' + X(d) + '" y="' + (H - B + 15) + '" text-anchor="middle" font-size="' + FS + '" fill="' + ink + '">' + esc(F(d)) + '</text>';
    for (const b of (o.bars || [])) { const bw = Math.max(2, (X(b.x1) - X(b.x0)) * 0.36); s += '<rect x="' + (X(b.x0) + (b.off || 0) * bw + 2) + '" y="' + Y(Math.max(0, b.v)) + '" width="' + bw + '" height="' + Math.abs(Y(0) - Y(b.v)) + '" fill="' + b.c + '" opacity=".75"/>'; }
    for (const h of (o.hlines || [])) s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(h.v) + '" y2="' + Y(h.v) + '" stroke="' + h.c + '" stroke-dasharray="6 4" stroke-width="1.4"/><text x="' + (W - R - 4) + '" y="' + (Y(h.v) - 5) + '" text-anchor="end" font-size="' + FS + '" fill="' + h.c + '">' + esc(h.t) + '</text>';
    for (const sr of o.series) { if (!sr.pts.length) continue; s += '<path d="' + sr.pts.map(([d, v], k) => (k ? 'L' : 'M') + X(d).toFixed(1) + ' ' + Y(v).toFixed(1)).join('') + '" fill="none" stroke="' + sr.c + '" stroke-width="' + (sr.w || 2.4) + '"' + (sr.dash ? ' stroke-dasharray="' + sr.dash + '"' : '') + '/>'; }
    if (o.dd != null && o.dd >= x0 && o.dd <= x1) s += '<line x1="' + X(o.dd) + '" x2="' + X(o.dd) + '" y1="' + T + '" y2="' + (H - B) + '" stroke="#ef4444" stroke-dasharray="4 3"/><text x="' + (X(o.dd) + 4) + '" y="' + (T + 11) + '" font-size="' + FS + '" fill="#ef4444">Data Date</text>';
    for (const v of (o.vlines || [])) if (v.d >= x0 && v.d <= x1) s += '<line x1="' + X(v.d) + '" x2="' + X(v.d) + '" y1="' + T + '" y2="' + (H - B) + '" stroke="' + v.c + '" stroke-dasharray="2 3" stroke-width="1.5"/><text x="' + (X(v.d) - 4) + '" y="' + (H - B - 8) + '" text-anchor="end" font-size="' + FS + '" fill="' + v.c + '">' + esc(v.t) + '</text>';
    s += '</svg>';
    const lg = o.series.concat(o.bars && o.barLegend ? o.barLegend : []).filter(x => x.t);
    return s + '<div class="legend" style="margin-top:4px">' + lg.map(x => '<span><i style="background:' + x.c + '"></i>' + esc(x.t) + '</span>').join('') + '</div>';
  }
  function donut(parts, label) {
    const tot = parts.reduce((s, x) => s + x.v, 0) || 1; let a = -Math.PI / 2, s = '<svg class="pv" viewBox="0 0 340 150" width="100%" style="max-width:420px">';
    for (const x of parts) { if (!x.v) continue; const b = a + x.v / tot * Math.PI * 2, big = b - a > Math.PI ? 1 : 0, r = 52, cx = 75, cy = 75; const p1 = [cx + r * Math.cos(a), cy + r * Math.sin(a)], p2 = [cx + r * Math.cos(b - 1e-4), cy + r * Math.sin(b - 1e-4)]; s += '<path d="M' + p1[0] + ' ' + p1[1] + 'A' + r + ' ' + r + ' 0 ' + big + ' 1 ' + p2[0] + ' ' + p2[1] + '" fill="none" stroke="' + x.c + '" stroke-width="22"/>'; a = b; }
    s += '<text x="75" y="80" text-anchor="middle" font-size="15" font-weight="700" fill="currentColor">' + esc(label || '') + '</text>';
    const y0 = 75 - parts.length * 9.5; parts.forEach((x, i) => { s += '<rect x="148" y="' + (y0 + i * 19) + '" width="11" height="11" rx="2" fill="' + x.c + '"/><text x="165" y="' + (y0 + 10 + i * 19) + '" font-size="12" fill="currentColor">' + esc(x.t) + ' <tspan font-weight="700">' + x.v + (x.u || '') + '</tspan></text>'; });
    return s + '</svg>';
  }
  function gauge(actual, plan) {
    const ang = v => Math.PI * (1 - Math.max(0, Math.min(100, v)) / 100), cx = 110, cy = 105, r = 80;
    const arc = (a, b, c) => { const p1 = [cx + r * Math.cos(ang(a)), cy - r * Math.sin(ang(a))], p2 = [cx + r * Math.cos(ang(b)), cy - r * Math.sin(ang(b))]; return '<path d="M' + p1[0] + ' ' + p1[1] + 'A' + r + ' ' + r + ' 0 0 1 ' + p2[0] + ' ' + p2[1] + '" stroke="' + c + '" stroke-width="16" fill="none"/>'; };
    const nd = (v, c, w, l) => '<line x1="' + cx + '" y1="' + cy + '" x2="' + (cx + l * Math.cos(ang(v))) + '" y2="' + (cy - l * Math.sin(ang(v))) + '" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round"/>';
    return '<svg class="pv" viewBox="0 0 220 158" width="100%" style="max-width:300px">' + arc(0, 33.3, '#ef4444') + arc(33.3, 66.6, '#f59e0b') + arc(66.6, 100, '#22c55e') + nd(plan, '#94a3b8', 3, 70) + nd(actual, 'currentColor', 4, 74) + '<circle cx="' + cx + '" cy="' + cy + '" r="6" fill="currentColor"/><text x="' + cx + '" y="132" text-anchor="middle" font-size="16" font-weight="700" fill="currentColor">' + pc1(actual) + '</text><text x="' + cx + '" y="152" text-anchor="middle" font-size="11" fill="#94a3b8">เข็มสีเทา = แผน ' + pc1(plan) + '</text></svg>';
  }

  // =====================================================================
  //  LOOK AHEAD
  // =====================================================================
  const LA = { weeks: 3, grp: '', crit: false, done: false };
  // Three Week Schedule: pick any week (past or future) → that week + the next 2 weeks (Monday start)
  const TW = { w0: null, grp: '', crit: false, done: true };
  const monday = d => d - (((d - 4) % 7) + 7) % 7;
  const projWeek = (p, d) => Math.floor((monday(d) - monday(p._r.start)) / 7) + 1;
  function lookRange(p, mode) { if (mode === 'tw') { const S = TW; if (S.w0 == null) S.w0 = monday(DN(p.dataDate)) - 7; return { S, d0: S.w0, d1: S.w0 + 20 }; } const d0 = DN(p.dataDate); return { S: LA, d0, d1: d0 + LA.weeks * 7 - 1 }; }
  function lookData(p, mode) {
    const R0 = lookRange(p, mode), LA = R0.S, d0 = R0.d0, d1 = R0.d1;
    let idx = p.tasks.map((t, i) => i);
    if (LA.grp !== '') { const i = +LA.grp, e = KP.descEnd(p, i); idx = idx.filter(j => j > i && j < e); }
    const keep = new Set();
    for (const j of idx) { const t = p.tasks[j]; if (t._sum) continue; if (t._es > d1 || t._ef < d0) continue; if (!LA.done && +t.pct >= 100) continue; if (LA.crit && !t._crit) continue; keep.add(j); for (let k = j - 1, lv = t.level; k >= 0 && lv > 1; k--) if (p.tasks[k].level < lv) { keep.add(k); lv = p.tasks[k].level; } }
    const rows = [...keep].sort((a, b) => a - b).map(j => p.tasks[j]);
    const mats = costs(p).mat.filter(m => { const n = matNeed(p, m); const ob = n - (+m.lead || 0); return (+m.recv || 0) < (+m.qty || 0) && ((ob >= d0 && ob <= d1) || (n >= d0 && n <= d1) || ob < d0); });
    const iss = site(p).issues.filter(x => x.status !== 'ปิดแล้ว' && (!x.task || rows.some(t => t.code === x.task || String(t.uid) === String(x.task))));
    return { d0, d1, rows, mats, iss, mode };
  }
  function lookGrid(p, D, dw, forPrint) {
    const ddn = DN(p.dataDate);
    const cal = p._r.cal, days = []; for (let d = D.d0; d <= D.d1; d++) days.push(d);
    const wk = []; for (let i = 0; i < days.length; i += 7) wk.push(days.slice(i, i + 7));
    const th = 'style="background:#1e3a8a;color:#fff;padding:4px 6px;font-weight:600;font-size:12px;border:1px solid #2b4aa0"';
    let h = '<table class="la" style="border-collapse:collapse;table-layout:fixed;font-size:12px"><colgroup><col style="width:70px"><col style="width:' + (forPrint ? 300 : 330) + 'px"><col style="width:78px"><col style="width:78px"><col style="width:44px"><col style="width:42px"><col style="width:46px"><col style="width:' + (forPrint ? 90 : 110) + 'px">' + days.map(() => '<col style="width:' + dw + 'px">').join('') + '</colgroup><thead><tr><th ' + th + ' rowspan="2">รหัส</th><th ' + th + ' rowspan="2">ชื่องาน</th><th ' + th + ' rowspan="2">เริ่ม</th><th ' + th + ' rowspan="2">เสร็จ</th><th ' + th + ' rowspan="2">วัน</th><th ' + th + ' rowspan="2">%</th><th ' + th + ' rowspan="2">Float</th><th ' + th + ' rowspan="2">ผู้รับผิดชอบ</th>' +
      wk.map((w, i) => '<th ' + th.replace('padding:4px 6px', 'padding:3px 2px;text-align:center') + ' colspan="' + w.length + '">' + (D.mode === 'tw' ? 'สัปดาห์ที่ ' + projWeek(p, w[0]) + ' · ' + esc(F(w[0])) + ' – ' + esc(F(w[w.length - 1])) : 'สัปดาห์ ' + (i + 1) + ' · ' + esc(F(w[0]))) + '</th>').join('') + '</tr><tr>' +
      days.map(d => { const dt = new Date(d * 864e5); return '<th' + (d === ddn ? ' title="Data Date"' : '') + ' style="background:' + (d === ddn ? '#dc2626' : cal.isWork(d) ? '#2b4aa0' : '#64748b') + ';color:#fff;font-size:10px;font-weight:500;padding:2px 0;text-align:center;border:1px solid #2b4aa0">' + dt.getUTCDate() + '</th>'; }).join('') + '</tr></thead><tbody>';
    for (const t of D.rows) {
      if (t._sum) { h += '<tr><td colspan="' + (8 + days.length) + '" style="background:#e8eefb;color:#1e3a8a;font-weight:700;padding:4px 6px;padding-left:' + (6 + (t.level - 1) * 12) + 'px;border-bottom:1px solid #cdd8f0">' + esc(t.name) + '</td></tr>'; continue; }
      const col = t._crit ? '#ef4444' : '#3b82f6', donePart = Math.round((t._ef - t._es + 1) * (+t.pct || 0) / 100) + t._es - 1;
      h += '<tr style="border-bottom:1px solid #e2e8f0"><td style="padding:3px 6px">' + esc(t.code || '') + '</td><td style="padding:3px 6px;padding-left:' + (6 + (t.level - 1) * 12) + 'px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis' + (t._crit ? ';color:#dc2626;font-weight:600' : '') + '" title="' + esc(t.name) + '">' + esc(t.name) + '</td><td style="padding:3px 4px">' + esc(F(t._es)) + '</td><td style="padding:3px 4px">' + esc(F(t._ef)) + '</td><td style="text-align:right;padding:3px 4px">' + (t._ms ? 0 : t._d) + '</td><td style="text-align:right;padding:3px 4px">' + (+t.pct || 0) + '</td><td style="text-align:right;padding:3px 4px">' + (t._tf == null ? '' : t._tf) + '</td><td style="padding:3px 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(t.owner || '') + '</td>' +
        days.map(d => { const inb = d >= t._es && d <= t._ef, wkd = cal.isWork(d); let c = wkd ? '' : 'background:#eef1f6;'; if (t._ms && d === t._ef) return '<td style="' + c + 'text-align:center;color:#a855f7;font-size:13px;border-left:1px solid #eef1f6">◆</td>'; if (inb && !t._ms) c = 'background:' + (d <= donePart ? '#22c55e' : col) + ';' + (wkd ? '' : 'opacity:.45;'); return '<td style="' + c + 'border-left:1px solid ' + (inb ? 'rgba(255,255,255,.35)' : '#eef1f6') + ';height:20px"></td>'; }).join('') + '</tr>';
    }
    return h + '</tbody></table>';
  }
  K.EXT.look = () => lookView('la');
  K.EXT.tw = () => lookView('tw');
  function lookView(mode) {
    const p = P(), OV = K.OV, D = lookData(p, mode), LA = lookRange(p, mode).S, tw = mode === 'tw', V = tw ? K.EXT.tw : K.EXT.look;
    const ttl = tw ? 'แผนงาน 3 สัปดาห์ (Three Week Schedule)' : 'Look Ahead ' + LA.weeks + ' สัปดาห์';
    let wkOpts = ''; if (tw) { const a0 = monday(p._r.start) - 7, a1 = Math.max(monday(p._r.finish), monday(DN(p.dataDate))) + 7; for (let w = a0; w <= a1; w += 7) wkOpts += '<option value="' + w + '"' + (w === LA.w0 ? ' selected' : '') + '>เริ่มสัปดาห์ที่ ' + projWeek(p, w) + ' · ' + esc(F(w)) + (w <= DN(p.dataDate) && DN(p.dataDate) < w + 7 ? ' (สัปดาห์นี้)' : '') + '</option>'; }
    const groups = p.tasks.map((t, i) => [t, i]).filter(([t]) => t._sum && t.level === 1);
    const n = D.rows.filter(t => !t._sum).length;
    OV.innerHTML = '<div class="vh"><div><h2>' + ttl + '</h2><p>' + (tw ? 'สัปดาห์ที่ ' + projWeek(p, D.d0) + '–' + projWeek(p, D.d1) + ' · ' + esc(F(D.d0)) + ' – ' + esc(F(D.d1)) + ' · ช่องวันสีแดง = Data Date · ' : 'งานที่ต้องทำช่วง ' + esc(F(D.d0)) + ' – ' + esc(F(D.d1)) + ' (นับจาก Data Date) · ') + n + ' งาน · สีแดง = งานวิกฤต · สีเขียว = ส่วนที่ทำแล้ว</p></div><div class="act">' +
      (tw ? '<button class="btn" id="twPrev" title="ย้อน 1 สัปดาห์">◀</button><select id="twW" style="height:32px">' + wkOpts + '</select><button class="btn" id="twNext" title="ถัดไป 1 สัปดาห์">▶</button><button class="btn" id="twNow">สัปดาห์ที่แล้ว–หน้า</button>' : '<select id="laW" style="height:32px">' + opt([[1, '1 สัปดาห์'], [2, '2 สัปดาห์'], [3, '3 สัปดาห์'], [4, '4 สัปดาห์'], [6, '6 สัปดาห์'], [8, '8 สัปดาห์']], LA.weeks) + '</select>') +
      '<select id="laG" style="height:32px;max-width:220px"><option value="">ทุกหมวดงาน</option>' + groups.map(([t, i]) => '<option value="' + i + '"' + (String(i) === LA.grp ? ' selected' : '') + '>' + esc(t.name) + '</option>').join('') + '</select>' +
      '<label class="chip"><input type="checkbox" id="laC"' + (LA.crit ? ' checked' : '') + '> เฉพาะวิกฤต</label><label class="chip"><input type="checkbox" id="laD"' + (LA.done ? ' checked' : '') + '> รวมงานที่เสร็จแล้ว</label>' +
      '<button class="btn" id="laX">' + K.ic('dl') + 'Excel</button><button class="btn pri" id="laP">' + K.ic('print') + 'PDF</button></div></div>' +
      '<div class="box" style="overflow:auto;background:#fff;color:#1b2438">' + (n ? lookGrid(p, D, 22) : '<p style="color:#64748b">ไม่มีงานในช่วงนี้</p>') + '</div>' +
      '<div class="grid2"><div class="box"><h3>วัสดุที่ต้องสั่ง / ต้องได้รับในช่วงนี้</h3>' + (D.mats.length ? '<table class="dt"><tr><th>วัสดุ</th><th>งาน</th><th>ต้องสั่งภายใน</th><th>ต้องใช้</th><th>ยังขาด</th></tr>' + D.mats.map(m => { const nd = matNeed(p, m), ob = nd - (+m.lead || 0); return '<tr><td>' + esc(m.name) + '</td><td>' + esc(taskLabel(p, m.task)) + '</td><td class="' + (ob < D.d0 ? 'neg' : '') + '">' + esc(F(ob)) + '</td><td>' + esc(F(nd)) + '</td><td>' + m0((+m.qty || 0) - (+m.recv || 0)) + ' ' + esc(m.unit || '') + '</td></tr>'; }).join('') + '</table>' : '<p class="mut">ไม่มี (เพิ่มรายการวัสดุได้ที่ "รายจ่าย/วัสดุ")</p>') + '</div>' +
      '<div class="box"><h3>ปัญหาที่ยังเปิดอยู่ของงานช่วงนี้</h3>' + (D.iss.length ? '<table class="dt"><tr><th>เลขที่</th><th>เรื่อง</th><th>ผู้รับผิดชอบ</th><th>กำหนดแก้</th></tr>' + D.iss.map(x => '<tr><td>' + esc(x.no) + '</td><td>' + esc(x.title) + '</td><td>' + esc(x.owner || '') + '</td><td class="' + (x.due && DN(x.due) < DN(p.dataDate) ? 'neg' : '') + '">' + esc(x.due ? F(DN(x.due)) : '') + '</td></tr>').join('') + '</table>' : '<p class="mut">ไม่มีปัญหาค้าง</p>') + '</div></div>';
    if (tw) { $('#twW').onchange = e => { LA.w0 = +e.target.value; V(); }; on('#twPrev', () => { LA.w0 -= 7; V(); }); on('#twNext', () => { LA.w0 += 7; V(); }); on('#twNow', () => { LA.w0 = monday(DN(p.dataDate)) - 7; V(); }); }
    else $('#laW').onchange = e => { LA.weeks = +e.target.value; V(); };
    $('#laG').onchange = e => { LA.grp = e.target.value; V(); };
    $('#laC').onchange = e => { LA.crit = e.target.checked; V(); };
    $('#laD').onchange = e => { LA.done = e.target.checked; V(); };
    on('#laP', () => { const days = D.d1 - D.d0 + 1, size = (tw || days > 28) ? 'A3' : 'A4', avail = (size === 'A3' ? 1500 : 1040) - 748; printDoc(ttl + ' (' + F(D.d0) + ' – ' + F(D.d1) + ')', lookGrid(p, D, Math.max(10, Math.min(24, Math.floor(avail / days))), true) + (D.mats.length ? '<h2>วัสดุที่ต้องสั่ง / ต้องได้รับ</h2><table><thead><tr><th>วัสดุ</th><th>งาน</th><th>ต้องสั่งภายใน</th><th>ต้องใช้</th><th class="r">ยังขาด</th></tr></thead>' + D.mats.map(m => { const nd = matNeed(p, m); return '<tr><td>' + esc(m.name) + '</td><td>' + esc(taskLabel(p, m.task)) + '</td><td>' + esc(F(nd - (+m.lead || 0))) + '</td><td>' + esc(F(nd)) + '</td><td class="r">' + m0((+m.qty || 0) - (+m.recv || 0)) + ' ' + esc(m.unit || '') + '</td></tr>'; }).join('') + '</table>' : ''), { landscape: true, size }); });
    on('#laX', () => { const days = []; for (let d = D.d0; d <= D.d1; d++) days.push(d); xlsx(tw ? 'Three Week Schedule' : 'Look Ahead', [{ name: tw ? 'Three Week' : 'Look Ahead', head: ['รหัส', 'ชื่องาน', 'เริ่ม', 'เสร็จ', 'วัน', '%', 'Float', 'ผู้รับผิดชอบ'].concat(days.map(d => F(d))), rows: D.rows.map(t => t._sum ? ['', t.name] : [t.code || '', t.name, F(t._es), F(t._ef), t._ms ? 0 : t._d, +t.pct || 0, t._tf, t.owner || ''].concat(days.map(d => d >= t._es && d <= t._ef ? (t._crit ? '■ วิกฤต' : '■') : ''))), widths: [10, 40, 12, 12, 6, 6, 7, 16].concat(days.map(() => 7)) }]); });
  }

  // =====================================================================
  //  SITE: daily log, weather, manpower, machinery, issues, photos
  // =====================================================================
  const WEATHER = ['แจ่มใส', 'มีเมฆ', 'ฝนตกเล็กน้อย', 'ฝนตกหนัก', 'พายุ', 'ร้อนจัด'];
  const WICON = { 'แจ่มใส': '☀', 'มีเมฆ': '⛅', 'ฝนตกเล็กน้อย': '🌦', 'ฝนตกหนัก': '🌧', 'พายุ': '⛈', 'ร้อนจัด': '🔥' };
  const TRADES = ['วิศวกร', 'โฟร์แมน', 'ช่างไม้', 'ช่างเหล็ก', 'ช่างปูน', 'ช่างก่อ-ฉาบ', 'ช่างไฟฟ้า', 'ช่างประปา', 'ช่างสี', 'ช่างเชื่อม', 'ช่างกระเบื้อง', 'กรรมกร'];
  const MACH = ['รถเครน', 'ทาวเวอร์เครน', 'รถแบคโฮ', 'รถบรรทุก', 'รถปั๊มคอนกรีต', 'รถโม่คอนกรีต', 'เครื่องตอกเข็ม', 'เครื่องตบดิน', 'รถบดถนน', 'นั่งร้าน', 'เครื่องปั่นไฟ'];
  const ISS = ['เปิด', 'กำลังแก้ไข', 'ปิดแล้ว'];
  let siteTab = 'log', logSel = null, phoFilter = '';
  const logTotals = l => ({ w: (l.workers || []).reduce((s, x) => s + (+x.n || 0), 0), m: (l.machines || []).reduce((s, x) => s + (+x.n || 0), 0) });
  const rainy = l => /ฝน|พายุ/.test((l.wAM || '') + (l.wPM || ''));
  function activeOn(p, d) { return leaves(p).filter(t => t._es <= d && t._ef >= d && !t._ms); }
  K.EXT.site = function () {
    const p = P(), S = site(p), OV = K.OV;
    const T = [['log', 'บันทึกประจำวัน'], ['iss', 'ปัญหา / อุปสรรค'], ['pho', 'รูปถ่ายความก้าวหน้า'], ['man', 'สรุปแรงงาน / เครื่องจักร / สภาพอากาศ']];
    const open = S.issues.filter(x => x.status !== 'ปิดแล้ว').length, rainStop = S.logs.filter(l => l.stop).length;
    OV.innerHTML = '<div class="vh"><div><h2>บันทึกหน้างาน</h2><p>' + S.logs.length + ' วันที่บันทึก · ปัญหาค้าง ' + open + ' เรื่อง · รูป ' + S.photos.length + ' รูป · หยุดงานเพราะสภาพอากาศ ' + rainStop + ' วัน</p></div></div>' + tabs(T, siteTab, 'st') + '<div id="v7body"></div>' + taskList(p);
    bindTabs('st', k => { siteTab = k; K.EXT.site(); });
    ({ log: siteLog, iss: siteIss, pho: sitePho, man: siteMan })[siteTab](p, S, $('#v7body'));
  };
  function siteLog(p, S, el) {
    const logs = S.logs.slice().sort((a, b) => b.date < a.date ? -1 : 1);
    if (logSel == null || !S.logs.find(l => l.id === logSel)) logSel = logs[0] ? logs[0].id : null;
    const L = S.logs.find(l => l.id === logSel);
    el.innerHTML = '<div class="v7split"><div class="box v7list"><div style="display:flex;gap:6px;margin-bottom:8px"><input type="date" id="lgD" value="' + esc(today()) + '" style="flex:1"><button class="btn pri" id="lgAdd">+ บันทึก</button></div>' +
      (logs.length ? logs.map(l => { const t = logTotals(l); return '<div class="v7li' + (l.id === logSel ? ' on' : '') + '" data-lg="' + l.id + '"><b>' + esc(F(DN(l.date))) + '</b><span>' + (WICON[l.wAM] || '') + (WICON[l.wPM] || '') + (l.stop ? ' <em class="neg">หยุดงาน</em>' : '') + '</span><small class="mut">คน ' + t.w + ' · เครื่องจักร ' + t.m + ' · รูป ' + S.photos.filter(x => x.date === l.date).length + '</small></div>'; }).join('') : '<p class="mut">ยังไม่มีบันทึก เลือกวันที่แล้วกด "+ บันทึก"</p>') + '</div>' +
      '<div class="box">' + (L ? logForm(p, S, L) : '<p class="mut">เลือกวันที่ทางซ้าย หรือสร้างบันทึกใหม่</p>') + '</div></div>';
    el.querySelectorAll('[data-lg]').forEach(b => b.onclick = () => { logSel = +b.dataset.lg; K.EXT.site(); });
    on('#lgAdd', () => { const d = $('#lgD').value || today(); const ex = S.logs.find(l => l.date === d); if (ex) { logSel = ex.id; return K.EXT.site(); } const prev = logs[0]; K.change(() => { const id = nid(S.logs); S.logs.push({ id, date: d, wAM: 'แจ่มใส', wPM: 'แจ่มใส', rainH: 0, stop: false, workers: prev ? prev.workers.map(x => ({ trade: x.trade, n: x.n })) : TRADES.slice(1, 6).map(t => ({ trade: t, n: 0 })), machines: prev ? prev.machines.map(x => ({ name: x.name, n: x.n, hrs: x.hrs })) : [], work: '', note: '' }); logSel = id; }); });
    if (L) bindLogForm(p, S, L);
  }
  function logForm(p, S, L) {
    const d = DN(L.date), act = activeOn(p, d);
    const row = (a, i, kind) => kind === 'w' ? '<tr><td><input list="v7trades" data-wt="' + i + '" value="' + esc(a.trade || '') + '"></td><td><input type="number" min="0" data-wn="' + i + '" value="' + (+a.n || 0) + '" style="width:80px"></td><td><button class="btn" data-wx="' + i + '">✕</button></td></tr>'
      : '<tr><td><input list="v7mach" data-mt="' + i + '" value="' + esc(a.name || '') + '"></td><td><input type="number" min="0" data-mn="' + i + '" value="' + (+a.n || 0) + '" style="width:70px"></td><td><input type="number" min="0" step="0.5" data-mh="' + i + '" value="' + (+a.hrs || 0) + '" style="width:70px"></td><td><button class="btn" data-mx="' + i + '">✕</button></td></tr>';
    const t = logTotals(L);
    return '<div style="display:flex;gap:8px;align-items:center;margin-bottom:10px"><h3 style="margin:0;flex:1">บันทึกประจำวัน ' + esc(F(d)) + '</h3><button class="btn" id="lgPr">' + K.ic('print') + 'รายงานประจำวัน PDF</button><button class="btn dang" id="lgDel">ลบ</button></div>' +
      '<datalist id="v7trades">' + TRADES.map(x => '<option value="' + x + '">').join('') + '</datalist><datalist id="v7mach">' + MACH.map(x => '<option value="' + x + '">').join('') + '</datalist>' +
      '<div class="form" style="grid-template-columns:repeat(4,1fr)"><label>สภาพอากาศ เช้า<select id="lgAM">' + opt(WEATHER, L.wAM) + '</select></label><label>สภาพอากาศ บ่าย<select id="lgPM">' + opt(WEATHER, L.wPM) + '</select></label><label>ฝนตก (ชั่วโมง)<input type="number" min="0" step="0.5" id="lgRH" value="' + (+L.rainH || 0) + '"></label><label>หยุดงานเพราะสภาพอากาศ<select id="lgST">' + opt([['0', 'ไม่หยุด'], ['1', 'หยุดงาน (ใช้ขอ EOT)']], L.stop ? '1' : '0') + '</select></label></div>' +
      '<div class="grid2" style="margin-top:12px"><div><div class="h4">แรงงาน (รวม ' + t.w + ' คน)</div><table class="dt v7in"><tr><th>ประเภทช่าง</th><th>จำนวน</th><th></th></tr>' + (L.workers || []).map((a, i) => row(a, i, 'w')).join('') + '</table><button class="btn" id="lgWA">+ เพิ่มแรงงาน</button></div>' +
      '<div><div class="h4">เครื่องจักร / อุปกรณ์</div><table class="dt v7in"><tr><th>เครื่องจักร</th><th>จำนวน</th><th>ชม.ใช้งาน</th><th></th></tr>' + (L.machines || []).map((a, i) => row(a, i, 'm')).join('') + '</table><button class="btn" id="lgMA">+ เพิ่มเครื่องจักร</button></div></div>' +
      '<div class="form" style="grid-template-columns:1fr;margin-top:12px"><label>งานที่ทำวันนี้ <a href="#" id="lgAuto">ดึงงานตามแผนวันนี้ (' + act.length + ' งาน)</a><textarea id="lgWork" rows="4">' + esc(L.work || '') + '</textarea></label><label>หมายเหตุ / เหตุการณ์สำคัญ<textarea id="lgNote" rows="2">' + esc(L.note || '') + '</textarea></label></div>' +
      '<div class="h4" style="margin-top:10px">รูปถ่ายวันนี้</div><div class="v7gal">' + S.photos.filter(x => x.date === L.date).map(x => '<figure data-ph="' + x.id + '"><img src="' + (media(p)[x.mid] || '') + '"><figcaption>' + esc(x.cap || '') + '</figcaption></figure>').join('') + '<label class="v7add">+ เพิ่มรูป<input type="file" accept="image/*" multiple id="lgPh" hidden></label></div>' +
      '<div style="margin-top:12px;display:flex;gap:8px;align-items:center"><button class="btn pri" id="lgSave">บันทึก</button><span class="mut" id="lgMsg"></span></div>';
  }
  function readLog(L) {
    const g = s => K.OV.querySelector(s);
    L.wAM = g('#lgAM').value; L.wPM = g('#lgPM').value; L.rainH = +g('#lgRH').value || 0; L.stop = g('#lgST').value === '1';
    L.workers = (L.workers || []).map((a, i) => ({ trade: g('[data-wt="' + i + '"]').value.trim(), n: +g('[data-wn="' + i + '"]').value || 0 }));
    L.machines = (L.machines || []).map((a, i) => ({ name: g('[data-mt="' + i + '"]').value.trim(), n: +g('[data-mn="' + i + '"]').value || 0, hrs: +g('[data-mh="' + i + '"]').value || 0 }));
    L.work = g('#lgWork').value; L.note = g('#lgNote').value;
  }
  function bindLogForm(p, S, L) {
    const OV = K.OV, dirty = () => { const m = $('#lgMsg'); if (m) m.textContent = 'ยังไม่ได้บันทึก'; };
    OV.querySelectorAll('.v7split input, .v7split select, .v7split textarea').forEach(e => e.addEventListener('input', dirty));
    const keep = fn => () => { const c = JSON.parse(JSON.stringify(L)); readLog(c); K.change(() => { Object.assign(L, c); fn && fn(L); }); };
    on('#lgSave', keep(() => toast('บันทึกแล้ว')));
    on('#lgWA', keep(L2 => L2.workers.push({ trade: '', n: 0 })));
    on('#lgMA', keep(L2 => L2.machines.push({ name: '', n: 1, hrs: 8 })));
    OV.querySelectorAll('[data-wx]').forEach(b => b.onclick = keep(L2 => L2.workers.splice(+b.dataset.wx, 1)));
    OV.querySelectorAll('[data-mx]').forEach(b => b.onclick = keep(L2 => L2.machines.splice(+b.dataset.mx, 1)));
    on('#lgAuto', () => { const a = activeOn(p, DN(L.date)); const ta = $('#lgWork'); ta.value = (ta.value ? ta.value + '\n' : '') + a.map(t => '- ' + (t.code ? t.code + ' ' : '') + t.name + ' (แผน ' + (+t.pct || 0) + '%)').join('\n'); dirty(); });
    on('#lgDel', () => K.confirmBox('ลบบันทึก', 'ลบบันทึกวันที่ ' + F(DN(L.date)) + ' ใช่หรือไม่? (รูปของวันนั้นยังอยู่ในแท็บรูปถ่าย)').then(ok => ok && K.change(() => { S.logs = S.logs.filter(x => x !== L); logSel = null; })));
    on('#lgPr', () => { const c = JSON.parse(JSON.stringify(L)); readLog(c); dailyReport(p, S, c); });
    const fi = $('#lgPh'); if (fi) fi.onchange = () => addPhotos(p, S, fi.files, L.date, '');
    OV.querySelectorAll('.v7split [data-ph]').forEach(f => f.onclick = () => photoView(p, S, S.photos.find(x => x.id === +f.dataset.ph)));
  }
  function dailyReport(p, S, L) {
    const d = DN(L.date), t = logTotals(L), ph = S.photos.filter(x => x.date === L.date), iss = S.issues.filter(x => x.date === L.date || (x.status !== 'ปิดแล้ว' && x.date <= L.date));
    const html = '<div class="v7kp"><div>วันที่<b>' + esc(F(d)) + '</b></div><div>สภาพอากาศ เช้า / บ่าย<b>' + esc((L.wAM || '-') + ' / ' + (L.wPM || '-')) + '</b></div><div>ฝนตก<b>' + (+L.rainH || 0) + ' ชม.' + (L.stop ? ' · หยุดงาน' : '') + '</b></div><div>แรงงานรวม<b>' + t.w + ' คน</b></div></div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px"><div><h2>แรงงาน</h2><table><thead><tr><th>ประเภท</th><th class="r">คน</th></tr></thead>' + (L.workers || []).filter(x => x.trade || x.n).map(x => '<tr><td>' + esc(x.trade) + '</td><td class="r">' + (+x.n || 0) + '</td></tr>').join('') + '<tr><td><b>รวม</b></td><td class="r"><b>' + t.w + '</b></td></tr></table></div>' +
      '<div><h2>เครื่องจักร / อุปกรณ์</h2><table><thead><tr><th>รายการ</th><th class="r">จำนวน</th><th class="r">ชม.</th></tr></thead>' + ((L.machines || []).filter(x => x.name).map(x => '<tr><td>' + esc(x.name) + '</td><td class="r">' + (+x.n || 0) + '</td><td class="r">' + (+x.hrs || 0) + '</td></tr>').join('') || '<tr><td colspan="3" class="mut">-</td></tr>') + '</table></div></div>' +
      '<h2>งานที่ทำวันนี้</h2><div style="white-space:pre-wrap;border:1px solid #dbe2ee;border-radius:6px;padding:8px;min-height:40px">' + esc(L.work || '-') + '</div>' +
      (L.note ? '<h2>หมายเหตุ</h2><div style="white-space:pre-wrap">' + esc(L.note) + '</div>' : '') +
      (iss.length ? '<h2>ปัญหา / อุปสรรค</h2><table><thead><tr><th>เลขที่</th><th>เรื่อง</th><th>ผู้รับผิดชอบ</th><th>สถานะ</th></tr></thead>' + iss.map(x => '<tr><td>' + esc(x.no) + '</td><td>' + esc(x.title) + '</td><td>' + esc(x.owner || '') + '</td><td>' + esc(x.status) + '</td></tr>').join('') + '</table>' : '') +
      (ph.length ? '<h2>รูปถ่าย</h2><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' + ph.map(x => '<div style="page-break-inside:avoid"><img src="' + (media(p)[x.mid] || '') + '" style="width:100%;height:230px;object-fit:cover;border-radius:6px"><div style="font-size:12px;margin-top:3px">' + esc(x.cap || '') + '</div></div>').join('') + '</div>' : '') +
      '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:18px;margin-top:40px;text-align:center;page-break-inside:avoid">' + [['ผู้บันทึก', brand().prep], ['ผู้ควบคุมงาน', brand().chk], ['ผู้อนุมัติ', brand().appr]].map(([a, n]) => '<div><div style="border-bottom:1px dotted #64748b;height:34px"></div><div>(' + esc(n || '..............................') + ')</div><div class="mut">' + a + '</div></div>').join('') + '</div>';
    printDoc('รายงานประจำวัน ' + F(d), html, {});
  }
  // ---- photos ----
  async function shrink(file) {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), w = Math.round(bmp.width * s), h = Math.round(bmp.height * s);
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(bmp, 0, 0, w, h); bmp.close && bmp.close();
    return c.toDataURL('image/jpeg', 0.82);
  }
  async function addPhotos(p, S, files, date, task) {
    if (!files || !files.length) return;
    toast('กำลังเพิ่มรูป ' + files.length + ' รูป…');
    const out = [];
    for (const f of files) { try { out.push({ url: await shrink(f), name: f.name.replace(/\.[^.]+$/, '') }); } catch (e) { toast('เปิดรูป ' + f.name + ' ไม่ได้'); } }
    const M = media(p);
    K.change(() => { for (const o of out) { const id = nid(S.photos), mid = 'ph' + Date.now().toString(36) + id; M[mid] = o.url; S.photos.push({ id, mid, date: date || today(), cap: '', task: task || '', file: o.name }); } });
    toast('เพิ่มรูปแล้ว ' + out.length + ' รูป');
  }
  async function photoView(p, S, x) {
    if (!x) return;
    const v = await modal('รูปถ่าย ' + F(DN(x.date)), '<img src="' + (media(p)[x.mid] || '') + '" style="max-width:100%;max-height:58vh;display:block;margin:0 auto 10px;border-radius:8px"><div class="form" style="grid-template-columns:1fr 1fr"><label class="w2">คำอธิบายรูป<input name="cap" value="' + esc(x.cap || '') + '"></label><label>วันที่ถ่าย<input type="date" name="date" value="' + esc(x.date) + '"></label><label>งานที่เกี่ยวข้อง (รหัส)<input name="task" list="v7tasks" value="' + esc(x.task || '') + '"></label></div>', [{ t: 'ลบรูป', v: 'del', dang: 1 }, { t: 'ยกเลิก' }, { t: 'บันทึก', v: 'form', pri: 1 }]);
    if (v === 'del') { if (await K.confirmBox('ลบรูป', 'ลบรูปนี้ใช่หรือไม่?')) K.change(() => { S.photos = S.photos.filter(y => y !== x); delete media(p)[x.mid]; }); return; }
    if (v && typeof v === 'object') K.change(() => { x.cap = v.cap; x.date = v.date || x.date; x.task = v.task.trim(); });
  }
  function sitePho(p, S, el) {
    const months = [...new Set(S.photos.map(x => x.date.slice(0, 7)))].sort().reverse();
    let list = S.photos.slice().sort((a, b) => a.date < b.date ? 1 : -1);
    if (phoFilter) list = list.filter(x => x.date.startsWith(phoFilter) || x.task === phoFilter);
    const byDate = new Map(); for (const x of list) { if (!byDate.has(x.date)) byDate.set(x.date, []); byDate.get(x.date).push(x); }
    el.innerHTML = '<div class="box"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px"><select id="phF" style="height:32px"><option value="">ทุกเดือน</option>' + months.map(m => '<option value="' + m + '"' + (m === phoFilter ? ' selected' : '') + '>' + KP.TH_M[+m.slice(5) - 1] + ' ' + m.slice(0, 4) + '</option>').join('') + '</select><input type="date" id="phD" value="' + esc(today()) + '"><input id="phT" list="v7tasks" placeholder="รหัสงาน (ถ้ามี)" style="width:150px"><label class="btn pri">+ เพิ่มรูป<input type="file" accept="image/*" multiple id="phIn" hidden></label><span style="flex:1"></span><button class="btn" id="phPr">' + K.ic('print') + 'รายงานรูปถ่าย PDF</button></div>' +
      (list.length ? [...byDate].map(([d, a]) => '<div class="h4">' + esc(F(DN(d))) + ' · ' + a.length + ' รูป</div><div class="v7gal">' + a.map(x => '<figure data-ph="' + x.id + '"><img loading="lazy" src="' + (media(p)[x.mid] || '') + '"><figcaption>' + esc(x.cap || '') + (x.task ? ' <small class="mut">[' + esc(x.task) + ']</small>' : '') + '</figcaption></figure>').join('') + '</div>').join('') : '<p class="mut">ยังไม่มีรูป · กด "+ เพิ่มรูป" เลือกได้หลายรูปพร้อมกัน (ระบบย่อขนาดให้อัตโนมัติ)</p>') + '</div>';
    $('#phF').onchange = e => { phoFilter = e.target.value; K.EXT.site(); };
    $('#phIn').onchange = e => addPhotos(p, S, e.target.files, $('#phD').value, $('#phT').value.trim());
    el.querySelectorAll('[data-ph]').forEach(f => f.onclick = () => photoView(p, S, S.photos.find(x => x.id === +f.dataset.ph)));
    on('#phPr', () => { if (!list.length) return toast('ยังไม่มีรูป'); printDoc('รายงานรูปถ่ายความก้าวหน้า' + (phoFilter ? ' ' + phoFilter : ''), '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">' + list.map(x => '<div style="page-break-inside:avoid;border:1px solid #dbe2ee;border-radius:8px;padding:6px"><img src="' + (media(p)[x.mid] || '') + '" style="width:100%;height:250px;object-fit:cover;border-radius:5px"><div style="margin-top:4px"><b>' + esc(F(DN(x.date))) + '</b> ' + esc(x.cap || '') + (x.task ? ' <span class="mut">· ' + esc(taskLabel(p, x.task)) + '</span>' : '') + '</div></div>').join('') + '</div>', {}); });
  }
  // ---- issues ----
  let issF = 'open';
  function siteIss(p, S, el) {
    const dd = DN(p.dataDate);
    let L = S.issues.slice().sort((a, b) => (b.date || '') < (a.date || '') ? -1 : 1);
    if (issF === 'open') L = L.filter(x => x.status !== 'ปิดแล้ว'); else if (issF === 'late') L = L.filter(x => x.status !== 'ปิดแล้ว' && x.due && DN(x.due) < dd);
    const cnt = s => S.issues.filter(x => x.status === s).length, late = S.issues.filter(x => x.status !== 'ปิดแล้ว' && x.due && DN(x.due) < dd).length;
    el.innerHTML = '<div class="cards">' + K.card('ทั้งหมด', S.issues.length, 'เรื่อง', 'b') + K.card('เปิดอยู่', cnt('เปิด'), 'เรื่อง', cnt('เปิด') ? 'y' : 'g') + K.card('กำลังแก้ไข', cnt('กำลังแก้ไข'), 'เรื่อง') + K.card('เลยกำหนดแก้', late, 'เรื่อง', late ? 'c' : 'g') + K.card('ผลกระทบเวลา (รวม)', S.issues.reduce((s, x) => s + (+x.impact || 0), 0), 'วัน', 'c') + '</div>' +
      '<div class="box"><div style="display:flex;gap:8px;align-items:center;margin-bottom:10px"><select id="isF" style="height:32px">' + opt([['open', 'เฉพาะที่ยังไม่ปิด'], ['late', 'เลยกำหนดแก้'], ['all', 'ทั้งหมด']], issF) + '</select><span style="flex:1"></span><button class="btn" id="isX">' + K.ic('dl') + 'Excel</button><button class="btn" id="isP">' + K.ic('print') + 'PDF</button><button class="btn pri" id="isA">+ เพิ่มปัญหา</button></div>' +
      (L.length ? '<table class="dt"><tr><th>เลขที่</th><th>วันที่พบ</th><th>เรื่อง</th><th>งานที่เกี่ยวข้อง</th><th>ผู้รับผิดชอบ</th><th>กำหนดแก้</th><th>ผลกระทบ (วัน)</th><th>สถานะ</th><th></th></tr>' + L.map(x => '<tr><td>' + esc(x.no) + '</td><td>' + esc(x.date ? F(DN(x.date)) : '') + '</td><td><b>' + esc(x.title) + '</b>' + (x.detail ? '<br><small class="mut">' + esc(x.detail) + '</small>' : '') + '</td><td>' + esc(taskLabel(p, x.task)) + '</td><td>' + esc(x.owner || '') + '</td><td class="' + (x.status !== 'ปิดแล้ว' && x.due && DN(x.due) < dd ? 'neg' : '') + '">' + esc(x.due ? F(DN(x.due)) : '') + '</td><td>' + (+x.impact || 0) + '</td><td><span class="v7st s' + ISS.indexOf(x.status) + '">' + esc(x.status) + '</span></td><td style="white-space:nowrap"><button class="btn" data-ie="' + x.id + '">แก้ไข</button></td></tr>').join('') + '</table>' : '<p class="mut">ไม่มีรายการ</p>') + '</div>';
    $('#isF').onchange = e => { issF = e.target.value; K.EXT.site(); };
    on('#isA', () => issEdit(p, S));
    el.querySelectorAll('[data-ie]').forEach(b => b.onclick = () => issEdit(p, S, S.issues.find(x => x.id === +b.dataset.ie)));
    const rows = S.issues.map(x => [x.no, x.date, x.title, x.detail || '', taskLabel(p, x.task), x.owner || '', x.due || '', +x.impact || 0, x.status, x.solution || '', x.closed || '']);
    on('#isX', () => xlsx('ปัญหาและอุปสรรค', [{ name: 'Issues', head: ['เลขที่', 'วันที่พบ', 'เรื่อง', 'รายละเอียด', 'งาน', 'ผู้รับผิดชอบ', 'กำหนดแก้', 'ผลกระทบ(วัน)', 'สถานะ', 'วิธีแก้', 'วันที่ปิด'], rows, widths: [9, 12, 30, 40, 30, 16, 12, 10, 12, 30, 12] }]));
    on('#isP', () => printDoc('ทะเบียนปัญหาและอุปสรรค', '<table><thead><tr><th>เลขที่</th><th>วันที่พบ</th><th>เรื่อง</th><th>งาน</th><th>ผู้รับผิดชอบ</th><th>กำหนดแก้</th><th class="r">ผลกระทบ</th><th>สถานะ</th></tr></thead>' + L.map(x => '<tr><td>' + esc(x.no) + '</td><td>' + esc(x.date ? F(DN(x.date)) : '') + '</td><td><b>' + esc(x.title) + '</b>' + (x.detail ? '<br><span class="mut">' + esc(x.detail) + '</span>' : '') + (x.solution ? '<br>แก้ไข: ' + esc(x.solution) : '') + '</td><td>' + esc(taskLabel(p, x.task)) + '</td><td>' + esc(x.owner || '') + '</td><td>' + esc(x.due ? F(DN(x.due)) : '') + '</td><td class="r">' + (+x.impact || 0) + ' วัน</td><td>' + esc(x.status) + '</td></tr>').join('') + '</table>', { landscape: true }));
  }
  async function issEdit(p, S, x) {
    const v = await modal(x ? 'แก้ไขปัญหา ' + x.no : 'เพิ่มปัญหา / อุปสรรค', '<div class="form" style="grid-template-columns:1fr 1fr"><label>เลขที่<input name="no" value="' + esc(x ? x.no : 'IS-' + String(S.issues.length + 1).padStart(3, '0')) + '"></label><label>วันที่พบ<input type="date" name="date" value="' + esc(x ? x.date : today()) + '"></label><label class="w2">เรื่อง<input name="title" value="' + esc(x ? x.title : '') + '"></label><label class="w2">รายละเอียด<textarea name="detail" rows="3">' + esc(x ? x.detail || '' : '') + '</textarea></label><label>งานที่เกี่ยวข้อง (รหัส)<input name="task" list="v7tasks" value="' + esc(x ? x.task || '' : '') + '"></label><label>ผู้รับผิดชอบ<input name="owner" value="' + esc(x ? x.owner || '' : '') + '"></label><label>กำหนดแก้<input type="date" name="due" value="' + esc(x ? x.due || '' : '') + '"></label><label>ผลกระทบต่อเวลา (วัน)<input type="number" min="0" name="impact" value="' + (x ? +x.impact || 0 : 0) + '"></label><label>สถานะ<select name="status">' + opt(ISS, x ? x.status : 'เปิด') + '</select></label><label>วันที่ปิด<input type="date" name="closed" value="' + esc(x ? x.closed || '' : '') + '"></label><label class="w2">วิธีแก้ไข<textarea name="solution" rows="2">' + esc(x ? x.solution || '' : '') + '</textarea></label></div>', (x ? [{ t: 'ลบ', v: 'del', dang: 1 }] : []).concat([{ t: 'ยกเลิก' }, { t: 'บันทึก', v: 'form', pri: 1 }]));
    if (v === 'del') { if (await K.confirmBox('ลบปัญหา', 'ลบ ' + x.no + ' ใช่หรือไม่?')) K.change(() => { S.issues = S.issues.filter(y => y !== x); }); return; }
    if (!v || typeof v !== 'object') return;
    if (!v.title.trim()) return toast('กรุณาใส่เรื่อง');
    const o = { no: v.no, date: v.date, title: v.title.trim(), detail: v.detail, task: v.task.trim(), owner: v.owner, due: v.due, impact: +v.impact || 0, status: v.status, closed: v.status === 'ปิดแล้ว' ? (v.closed || today()) : v.closed, solution: v.solution };
    K.change(() => { if (x) Object.assign(x, o); else S.issues.push(Object.assign({ id: nid(S.issues) }, o)); });
  }
  function siteMan(p, S, el) {
    const logs = S.logs.slice().sort((a, b) => a.date < b.date ? -1 : 1);
    if (!logs.length) { el.innerHTML = '<div class="box"><p class="mut">ยังไม่มีบันทึกประจำวัน</p></div>'; return; }
    const pts = logs.map(l => [DN(l.date), logTotals(l).w]), x0 = pts[0][0], x1 = pts[pts.length - 1][0];
    const months = [...new Set(logs.map(l => l.date.slice(0, 7)))];
    const trades = [...new Set(logs.flatMap(l => (l.workers || []).map(w => w.trade).filter(Boolean)))], machs = [...new Set(logs.flatMap(l => (l.machines || []).map(w => w.name).filter(Boolean)))];
    const sumBy = (m, f) => logs.filter(l => l.date.startsWith(m)).reduce((s, l) => s + f(l), 0);
    const mh = m => KP.TH_M[+m.slice(5) - 1] + ' ' + String(+m.slice(0, 4)).slice(2);
    const tbl = (head, rows) => '<div style="overflow:auto"><table class="dt"><tr><th>' + head + '</th>' + months.map(m => '<th>' + mh(m) + '</th>').join('') + '<th>รวม</th></tr>' + rows + '</table></div>';
    const peak = pts.reduce((m, q) => q[1] > m[1] ? q : m, pts[0]);
    el.innerHTML = '<div class="cards">' + K.card('วันที่บันทึก', logs.length, 'วัน', 'b') + K.card('แรงงานเฉลี่ย', Math.round(pts.reduce((s, q) => s + q[1], 0) / pts.length), 'คน/วัน') + K.card('สูงสุด', peak[1], 'คน · ' + F(peak[0])) + K.card('รวมแรงงาน', m0(pts.reduce((s, q) => s + q[1], 0)), 'แรง (คน-วัน)') + K.card('วันฝนตก', logs.filter(rainy).length, 'วัน', 'y') + K.card('หยุดงานเพราะสภาพอากาศ', logs.filter(l => l.stop).length, 'วัน (ใช้ขอ EOT ได้)', 'c') + '</div>' +
      '<div class="box"><h3>แรงงานรายวัน (คน)</h3>' + lineChart({ x0, x1: Math.max(x1, x0 + 7), series: [{ t: 'แรงงานรวม', c: '#3b82f6', pts }], h: 240, fmtY: v => Math.round(v), ink: '#8a95ab' }) + '</div>' +
      '<div class="box"><h3>แรงงาน (คน-วัน) รายเดือน</h3>' + tbl('ประเภทช่าง', trades.map(t => '<tr><td>' + esc(t) + '</td>' + months.map(m => '<td>' + m0(sumBy(m, l => (l.workers || []).filter(w => w.trade === t).reduce((s, w) => s + (+w.n || 0), 0))) + '</td>').join('') + '<td><b>' + m0(logs.reduce((s, l) => s + (l.workers || []).filter(w => w.trade === t).reduce((a, w) => a + (+w.n || 0), 0), 0)) + '</b></td></tr>').join('')) + '</div>' +
      '<div class="box"><h3>เครื่องจักร (ชั่วโมงใช้งาน) รายเดือน</h3>' + (machs.length ? tbl('เครื่องจักร', machs.map(t => '<tr><td>' + esc(t) + '</td>' + months.map(m => '<td>' + m0(sumBy(m, l => (l.machines || []).filter(w => w.name === t).reduce((s, w) => s + (+w.n || 0) * (+w.hrs || 0), 0))) + '</td>').join('') + '<td><b>' + m0(logs.reduce((s, l) => s + (l.machines || []).filter(w => w.name === t).reduce((a, w) => a + (+w.n || 0) * (+w.hrs || 0), 0), 0)) + '</b></td></tr>').join('')) : '<p class="mut">ยังไม่มีข้อมูลเครื่องจักร</p>') + '</div>' +
      '<div class="box"><h3>สภาพอากาศรายเดือน</h3>' + tbl('รายการ', [['วันที่บันทึก', l => 1], ['วันฝนตก', l => rainy(l) ? 1 : 0], ['ชั่วโมงฝนตก', l => +l.rainH || 0], ['หยุดงานเพราะสภาพอากาศ', l => l.stop ? 1 : 0]].map(([t, f]) => '<tr><td>' + t + '</td>' + months.map(m => '<td>' + m0(sumBy(m, f)) + '</td>').join('') + '<td><b>' + m0(logs.reduce((s, l) => s + f(l), 0)) + '</b></td></tr>').join('')) + '</div>';
  }

  // =====================================================================
  //  COST CONTROL & MATERIALS
  // =====================================================================
  const CATS = ['ค่าวัสดุ', 'ค่าแรงงาน', 'ค่าเครื่องจักร', 'ผู้รับเหมาช่วง', 'ค่าดำเนินการ', 'อื่น ๆ'];
  const DOCS = ['ใบกำกับภาษี', 'บิลเงินสด', 'ใบเสร็จรับเงิน', 'ไม่มีเอกสาร'];
  let costTab = 'exp', expQ = '', expS = '';
  const expNet = e => (+e.amount || 0) * (1 + (+e.vat || 0) / 100) - (+e.amount || 0) * (+e.wht || 0) / 100;
  function matNeed(p, m) { if (m.need) return DN(m.need); const t = taskByCode(p, m.task); return t ? t._es : DN(p.dataDate); }
  function matStatus(p, m) {
    const dd = DN(p.dataDate), need = matNeed(p, m), ob = need - (+m.lead || 0), q = +m.qty || 0, r = +m.recv || 0, o = +m.ord || 0;
    if (q && r >= q) return ['รับครบแล้ว', 'g'];
    if (need < dd) return ['ขาดของ งานอาจหยุด', 'c'];
    if (o >= q && q) return [r ? 'รับบางส่วน' : 'สั่งแล้ว รอของ', 'b'];
    if (ob < dd) return ['เลยกำหนดสั่ง', 'c'];
    if (ob - dd <= 7) return ['ต้องสั่งภายใน 7 วัน', 'y'];
    return ['วางแผน', ''];
  }
  K.EXT.cost = function () {
    const p = P(), C = costs(p), OV = K.OV;
    const T = [['exp', 'บันทึกรายจ่าย'], ['mat', 'วัสดุ / จัดซื้อ'], ['sum', 'สรุปต้นทุนตาม WBS / หมวด']];
    OV.innerHTML = '<div class="vh"><div><h2>ควบคุมต้นทุน / วัสดุ</h2><p>บันทึกรายจ่ายจริงผูกกับงาน · ติดตามการสั่งซื้อ-รับของ · วันต้องใช้ของเลื่อนตามแผนงานอัตโนมัติ</p></div></div>' + tabs(T, costTab, 'ct') + '<div id="v7body"></div>' + taskList(p);
    bindTabs('ct', k => { costTab = k; K.EXT.cost(); });
    ({ exp: costExp, mat: costMat, sum: costSum })[costTab](p, C, $('#v7body'));
  };
  function costExp(p, C, el) {
    let L = C.exp.slice().sort((a, b) => (b.date || '') < (a.date || '') ? -1 : 1);
    if (expS) L = L.filter(e => e.status === expS || e.cat === expS);
    if (expQ) { const q = expQ.toLowerCase(); L = L.filter(e => [e.item, e.payee, e.doc, e.no, taskLabel(p, e.task)].join(' ').toLowerCase().includes(q)); }
    const paid = C.exp.filter(e => e.status === 'จ่ายแล้ว').reduce((s, e) => s + expNet(e), 0), due = C.exp.filter(e => e.status !== 'จ่ายแล้ว').reduce((s, e) => s + expNet(e), 0);
    const costEx = C.exp.reduce((s, e) => s + (+e.amount || 0), 0), vat = C.exp.reduce((s, e) => s + (+e.amount || 0) * (+e.vat || 0) / 100, 0), bac = BAC(p);
    el.innerHTML = '<div class="cards">' + K.card('จ่ายแล้ว (Cash Out)', m0(paid), 'บาท', 'g') + K.card('ค้างจ่าย', m0(due), 'บาท', due ? 'y' : '') + K.card('ต้นทุนรวม (ไม่รวม VAT)', m0(costEx), 'บาท', 'b') + K.card('VAT ซื้อ', m0(vat), 'บาท') + K.card('งบโครงการ (BAC)', m0(bac), 'บาท') + K.card('งบคงเหลือ', m0(bac - costEx), bac ? pc1(costEx / bac * 100) + ' ใช้ไปแล้ว' : '', bac - costEx < 0 ? 'c' : 'g') + '</div>' +
      '<div class="box"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px"><input id="exQ" placeholder="ค้นหา รายการ / ผู้รับเงิน / เลขที่บิล" value="' + esc(expQ) + '" style="width:260px"><select id="exS" style="height:32px"><option value="">ทั้งหมด</option>' + opt(['จ่ายแล้ว', 'ค้างจ่าย'].concat(CATS), expS) + '</select><span style="flex:1"></span><button class="btn" id="exAC" title="ใส่ต้นทุนจริง (AC) ของแต่ละงานจากผลรวมรายจ่ายที่ผูกกับงานนั้น">อัปเดต AC ของงานจากรายจ่าย</button><button class="btn" id="exX">' + K.ic('dl') + 'Excel</button><button class="btn pri" id="exA">+ เพิ่มรายจ่าย</button></div>' +
      (L.length ? '<div style="overflow:auto"><table class="dt"><tr><th>วันที่</th><th>งาน</th><th>หมวด</th><th>รายการ</th><th>ผู้รับเงิน</th><th>เอกสาร</th><th>ยอดก่อน VAT</th><th>VAT</th><th>หัก ณ ที่จ่าย</th><th>จ่ายสุทธิ</th><th>สถานะ</th><th>เลขที่</th><th></th></tr>' + L.map(e => '<tr><td>' + esc(e.date ? F(DN(e.date)) : '') + '</td><td>' + esc(taskLabel(p, e.task) || '— ไม่ผูกงาน —') + '</td><td>' + esc(e.cat) + '</td><td>' + esc(e.item) + (e.qty ? ' <small class="mut">' + m0(e.qty) + ' ' + esc(e.unit || '') + '</small>' : '') + '</td><td>' + esc(e.payee || '') + '</td><td>' + esc(e.doc || '') + '</td><td style="text-align:right">' + m2(e.amount) + '</td><td style="text-align:right">' + m2((+e.amount || 0) * (+e.vat || 0) / 100) + '</td><td style="text-align:right">' + m2((+e.amount || 0) * (+e.wht || 0) / 100) + '</td><td style="text-align:right"><b>' + m2(expNet(e)) + '</b></td><td><span class="v7st ' + (e.status === 'จ่ายแล้ว' ? 's2' : 's0') + '">' + esc(e.status) + '</span></td><td>' + esc(e.no || '') + '</td><td><button class="btn" data-ee="' + e.id + '">แก้ไข</button></td></tr>').join('') + '</table></div>' : '<p class="mut">ยังไม่มีรายจ่าย</p>') + '<p class="mut">ต้นทุนงาน (AC) คิดจากยอดก่อน VAT เพราะ VAT ซื้อขอคืนได้ · จ่ายสุทธิ = ยอด + VAT − หัก ณ ที่จ่าย</p></div>';
    const q = $('#exQ'); q.oninput = () => { clearTimeout(q.h); q.h = setTimeout(() => { expQ = q.value; K.EXT.cost(); const n = $('#exQ'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 300); };
    $('#exS').onchange = e => { expS = e.target.value; K.EXT.cost(); };
    on('#exA', () => expEdit(p, C));
    el.querySelectorAll('[data-ee]').forEach(b => b.onclick = () => expEdit(p, C, C.exp.find(x => x.id === +b.dataset.ee)));
    on('#exX', () => xlsx('รายจ่าย', [{ name: 'รายจ่าย', head: ['วันที่', 'รหัสงาน', 'งาน', 'หมวด', 'รายการ', 'จำนวน', 'หน่วย', 'ผู้รับเงิน', 'เอกสาร', 'เลขที่', 'ยอดก่อน VAT', 'VAT', 'หัก ณ ที่จ่าย', 'จ่ายสุทธิ', 'สถานะ', 'หมายเหตุ'], rows: C.exp.map(e => [e.date, e.task || '', taskLabel(p, e.task), e.cat, e.item, +e.qty || null, e.unit || '', e.payee || '', e.doc || '', e.no || '', +e.amount || 0, (+e.amount || 0) * (+e.vat || 0) / 100, (+e.amount || 0) * (+e.wht || 0) / 100, expNet(e), e.status, e.note || '']), widths: [12, 10, 30, 14, 30, 9, 8, 20, 14, 12, 14, 12, 12, 14, 10, 24], money: [10, 11, 12, 13] }]));
    on('#exAC', async () => {
      const sums = new Map(); for (const e of C.exp) { const t = taskByCode(p, e.task); if (t) sums.set(t, (sums.get(t) || 0) + (+e.amount || 0)); }
      if (!sums.size) return toast('ยังไม่มีรายจ่ายที่ผูกกับงาน');
      const rows = [...sums].map(([t, v]) => '<tr><td>' + esc(t.code || '') + '</td><td>' + esc(t.name) + '</td><td style="text-align:right">' + m2(t.aCost) + '</td><td style="text-align:right"><b>' + m2(v) + '</b></td></tr>').join('');
      if (await K.confirmBox('อัปเดตต้นทุนจริง (AC) ของงาน', '<p>จะใส่ต้นทุนจริงของ ' + sums.size + ' งานตามผลรวมรายจ่าย (ก่อน VAT) · งานที่ไม่มีรายจ่ายไม่ถูกเปลี่ยน</p><div style="max-height:300px;overflow:auto"><table class="dt"><tr><th>รหัส</th><th>งาน</th><th>AC เดิม</th><th>AC ใหม่</th></tr>' + rows + '</table></div>')) K.change(() => { for (const [t, v] of sums) t.aCost = Math.round(v * 100) / 100; }), toast('อัปเดต AC แล้ว ' + sums.size + ' งาน');
    });
  }
  async function expEdit(p, C, e) {
    const v = await modal(e ? 'แก้ไขรายจ่าย' : 'เพิ่มรายจ่าย', '<div class="form" style="grid-template-columns:1fr 1fr 1fr"><label>วันที่จ่าย/วันที่บิล<input type="date" name="date" value="' + esc(e ? e.date : today()) + '"></label><label>งานที่เกี่ยวข้อง (รหัส)<input name="task" list="v7tasks" value="' + esc(e ? e.task || '' : '') + '"></label><label>หมวด<select name="cat">' + opt(CATS, e ? e.cat : 'ค่าวัสดุ') + '</select></label><label class="w2">รายการ<input name="item" value="' + esc(e ? e.item : '') + '"></label><label>ผู้รับเงิน / ผู้ขาย<input name="payee" value="' + esc(e ? e.payee || '' : '') + '"></label><label>จำนวน<input type="number" step="any" name="qty" value="' + esc(e ? e.qty || '' : '') + '"></label><label>หน่วย<input name="unit" value="' + esc(e ? e.unit || '' : '') + '"></label><label>ยอดก่อน VAT (บาท)<input type="number" step="0.01" name="amount" value="' + (e ? +e.amount || 0 : '') + '"></label><label>VAT (%)<input type="number" step="0.01" name="vat" value="' + (e ? +e.vat || 0 : 7) + '"></label><label>หัก ณ ที่จ่าย (%)<input type="number" step="0.01" name="wht" value="' + (e ? +e.wht || 0 : 0) + '"></label><label>ประเภทเอกสาร<select name="doc">' + opt(DOCS, e ? e.doc : 'ใบกำกับภาษี') + '</select></label><label>เลขที่บิล<input name="no" value="' + esc(e ? e.no || '' : '') + '"></label><label>สถานะ<select name="status">' + opt(['จ่ายแล้ว', 'ค้างจ่าย'], e ? e.status : 'จ่ายแล้ว') + '</select></label><label class="w3" style="grid-column:1/-1">หมายเหตุ<input name="note" value="' + esc(e ? e.note || '' : '') + '"></label></div>', (e ? [{ t: 'ลบ', v: 'del', dang: 1 }] : []).concat([{ t: 'ยกเลิก' }, { t: 'บันทึก', v: 'form', pri: 1 }]));
    if (v === 'del') { if (await K.confirmBox('ลบรายจ่าย', 'ลบรายการนี้ใช่หรือไม่?')) K.change(() => { C.exp = C.exp.filter(x => x !== e); }); return; }
    if (!v || typeof v !== 'object') return;
    if (!v.item.trim() || !(+v.amount)) return toast('กรุณาใส่รายการและยอดเงิน');
    if (v.task.trim() && !taskByCode(p, v.task.trim())) toast('ไม่พบรหัสงาน "' + v.task + '" — บันทึกแบบไม่ผูกงาน', 3500);
    const o = { date: v.date, task: taskByCode(p, v.task.trim()) ? v.task.trim() : '', cat: v.cat, item: v.item.trim(), payee: v.payee, qty: +v.qty || 0, unit: v.unit, amount: +v.amount || 0, vat: +v.vat || 0, wht: +v.wht || 0, doc: v.doc, no: v.no, status: v.status, note: v.note };
    K.change(() => { if (e) Object.assign(e, o); else C.exp.push(Object.assign({ id: nid(C.exp) }, o)); });
  }
  function costMat(p, C, el) {
    const dd = DN(p.dataDate), L = C.mat.slice().sort((a, b) => matNeed(p, a) - (+a.lead || 0) - (matNeed(p, b) - (+b.lead || 0)));
    const planV = C.mat.reduce((s, m) => s + (+m.qty || 0) * (+m.price || 0), 0), ordV = C.mat.reduce((s, m) => s + (+m.ord || 0) * (+m.price || 0), 0), recV = C.mat.reduce((s, m) => s + (+m.recv || 0) * (+m.price || 0), 0);
    const risk = C.mat.filter(m => matStatus(p, m)[1] === 'c').length, soon = C.mat.filter(m => matStatus(p, m)[0] === 'ต้องสั่งภายใน 7 วัน').length;
    el.innerHTML = '<div class="cards">' + K.card('มูลค่าตามแผน', m0(planV), 'บาท', 'b') + K.card('สั่งซื้อแล้ว', m0(ordV), planV ? pc1(ordV / planV * 100) : '') + K.card('รับเข้าหน้างาน', m0(recV), planV ? pc1(recV / planV * 100) : '', 'g') + K.card('ต้องสั่งภายใน 7 วัน', soon, 'รายการ', soon ? 'y' : 'g') + K.card('เสี่ยงงานหยุดรอของ', risk, 'รายการ', risk ? 'c' : 'g') + '</div>' +
      '<div class="box"><div style="display:flex;gap:8px;align-items:center;margin-bottom:10px"><span class="mut">วันต้องใช้ = วันเริ่มของงานที่ผูกไว้ (เลื่อนตามแผนอัตโนมัติ) · ต้องสั่งภายใน = วันต้องใช้ − ระยะเวลารอของ</span><span style="flex:1"></span><button class="btn" id="mtX">' + K.ic('dl') + 'Excel</button><button class="btn pri" id="mtA">+ เพิ่มวัสดุ</button></div>' +
      (L.length ? '<div style="overflow:auto"><table class="dt"><tr><th>วัสดุ</th><th>หมวด</th><th>งานที่ใช้</th><th>ตามแผน</th><th>สั่งแล้ว</th><th>รับแล้ว</th><th>ค้าง</th><th>ต้องใช้</th><th>รอของ (วัน)</th><th>ต้องสั่งภายใน</th><th>เหลือ (วัน)</th><th>สถานะ</th><th>ผู้ขาย</th><th></th></tr>' + L.map(m => { const nd = matNeed(p, m), ob = nd - (+m.lead || 0), st = matStatus(p, m), u = ' ' + esc(m.unit || ''); return '<tr><td><b>' + esc(m.name) + '</b></td><td>' + esc(m.cat || '') + '</td><td>' + esc(taskLabel(p, m.task)) + '</td><td>' + m0(m.qty) + u + '</td><td>' + m0(m.ord) + u + '</td><td>' + m0(m.recv) + u + '</td><td>' + m0((+m.qty || 0) - (+m.recv || 0)) + u + '</td><td>' + esc(F(nd)) + (m.need ? ' <small class="mut">(กำหนดเอง)</small>' : '') + '</td><td>' + (+m.lead || 0) + '</td><td>' + esc(F(ob)) + '</td><td class="' + (ob - dd < 0 ? 'neg' : '') + '">' + (ob - dd) + '</td><td><span class="v7st t' + st[1] + '">' + st[0] + '</span></td><td>' + esc(m.supplier || '') + '</td><td style="white-space:nowrap"><button class="btn" data-mr="' + m.id + '">รับของ</button> <button class="btn" data-me="' + m.id + '">แก้ไข</button></td></tr>'; }).join('') + '</table></div>' : '<p class="mut">ยังไม่มีรายการวัสดุ · เพิ่มวัสดุแล้วผูกกับงาน ระบบจะบอกวันที่ต้องสั่งให้เอง</p>') + '</div>';
    on('#mtA', () => matEdit(p, C));
    el.querySelectorAll('[data-me]').forEach(b => b.onclick = () => matEdit(p, C, C.mat.find(x => x.id === +b.dataset.me)));
    el.querySelectorAll('[data-mr]').forEach(b => b.onclick = () => matRecv(p, C, C.mat.find(x => x.id === +b.dataset.mr)));
    on('#mtX', () => xlsx('วัสดุและการจัดซื้อ', [{ name: 'วัสดุ', head: ['วัสดุ', 'หมวด', 'รหัสงาน', 'งาน', 'หน่วย', 'ตามแผน', 'สั่งแล้ว', 'รับแล้ว', 'ค้าง', 'ราคา/หน่วย', 'มูลค่าตามแผน', 'ต้องใช้', 'รอของ(วัน)', 'ต้องสั่งภายใน', 'สถานะ', 'ผู้ขาย'], rows: C.mat.map(m => { const nd = matNeed(p, m); return [m.name, m.cat || '', m.task || '', taskLabel(p, m.task), m.unit || '', +m.qty || 0, +m.ord || 0, +m.recv || 0, (+m.qty || 0) - (+m.recv || 0), +m.price || 0, (+m.qty || 0) * (+m.price || 0), F(nd), +m.lead || 0, F(nd - (+m.lead || 0)), matStatus(p, m)[0], m.supplier || '']; }), widths: [28, 14, 10, 30, 8, 10, 10, 10, 10, 12, 14, 12, 10, 14, 18, 20], money: [9, 10] }]));
  }
  async function matEdit(p, C, m) {
    const v = await modal(m ? 'แก้ไขวัสดุ' : 'เพิ่มวัสดุ', '<div class="form" style="grid-template-columns:1fr 1fr 1fr"><label class="w2">ชื่อวัสดุ<input name="name" value="' + esc(m ? m.name : '') + '"></label><label>หมวด<input name="cat" list="v7mcat" value="' + esc(m ? m.cat || '' : '') + '"></label><label>งานที่ใช้ (รหัส)<input name="task" list="v7tasks" value="' + esc(m ? m.task || '' : '') + '"></label><label>หน่วย<input name="unit" value="' + esc(m ? m.unit || '' : '') + '"></label><label>ปริมาณตามแผน<input type="number" step="any" name="qty" value="' + (m ? +m.qty || 0 : '') + '"></label><label>สั่งซื้อแล้ว<input type="number" step="any" name="ord" value="' + (m ? +m.ord || 0 : 0) + '"></label><label>ราคา/หน่วย (บาท)<input type="number" step="0.01" name="price" value="' + (m ? +m.price || 0 : '') + '"></label><label>ระยะเวลารอของ (วัน)<input type="number" min="0" name="lead" value="' + (m ? +m.lead || 0 : 7) + '"></label><label>ผู้ขาย<input name="supplier" value="' + esc(m ? m.supplier || '' : '') + '"></label><label>เลขที่ PO<input name="po" value="' + esc(m ? m.po || '' : '') + '"></label><label>กำหนดวันต้องใช้เอง (เว้นว่าง = ตามแผนงาน)<input type="date" name="need" value="' + esc(m ? m.need || '' : '') + '"></label></div><datalist id="v7mcat">' + ['เหล็ก', 'คอนกรีต/ปูน', 'ไม้แบบ/ค้ำยัน', 'อิฐ/บล็อก', 'ท่อ/สุขภัณฑ์', 'ไฟฟ้า', 'สถาปัตย์/ตกแต่ง', 'หลังคา'].map(x => '<option value="' + x + '">').join('') + '</datalist>', (m ? [{ t: 'ลบ', v: 'del', dang: 1 }] : []).concat([{ t: 'ยกเลิก' }, { t: 'บันทึก', v: 'form', pri: 1 }]));
    if (v === 'del') { if (await K.confirmBox('ลบวัสดุ', 'ลบ ' + m.name + ' ใช่หรือไม่?')) K.change(() => { C.mat = C.mat.filter(x => x !== m); }); return; }
    if (!v || typeof v !== 'object') return;
    if (!v.name.trim()) return toast('กรุณาใส่ชื่อวัสดุ');
    const o = { name: v.name.trim(), cat: v.cat, task: taskByCode(p, v.task.trim()) ? v.task.trim() : '', unit: v.unit, qty: +v.qty || 0, ord: +v.ord || 0, price: +v.price || 0, lead: +v.lead || 0, supplier: v.supplier, po: v.po, need: v.need };
    K.change(() => { if (m) Object.assign(m, o); else C.mat.push(Object.assign({ id: nid(C.mat), recv: 0, log: [] }, o)); });
  }
  async function matRecv(p, C, m) {
    const v = await modal('รับของ: ' + m.name, '<p class="mut">ค้างรับ ' + m0((+m.qty || 0) - (+m.recv || 0)) + ' ' + esc(m.unit || '') + '</p><div class="form" style="grid-template-columns:1fr 1fr"><label>วันที่รับ<input type="date" name="date" value="' + esc(today()) + '"></label><label>จำนวนที่รับ<input type="number" step="any" name="q" value="' + Math.max(0, (+m.qty || 0) - (+m.recv || 0)) + '"></label><label class="w2"><span><input type="checkbox" name="exp" checked> บันทึกเป็นรายจ่าย (จำนวน × ' + m2(m.price) + ' บาท) สถานะค้างจ่าย</span></label></div>', [{ t: 'ยกเลิก' }, { t: 'บันทึกรับของ', v: 'form', pri: 1 }]);
    if (!v || typeof v !== 'object' || !(+v.q)) return;
    K.change(() => {
      m.recv = (+m.recv || 0) + (+v.q); m.ord = Math.max(+m.ord || 0, m.recv); (m.log = m.log || []).push({ date: v.date, q: +v.q });
      if (v.exp && +m.price) C.exp.push({ id: nid(C.exp), date: v.date, task: m.task || '', cat: 'ค่าวัสดุ', item: m.name, payee: m.supplier || '', qty: +v.q, unit: m.unit || '', amount: Math.round(+v.q * (+m.price) * 100) / 100, vat: 7, wht: 0, doc: 'ใบกำกับภาษี', no: m.po || '', status: 'ค้างจ่าย', note: 'จากการรับของ' });
    });
  }
  function costSum(p, C, el) {
    const groups = p.tasks.map((t, i) => [t, i]).filter(([t]) => t.level === 1);
    const byTask = new Map(); for (const e of C.exp) { const t = taskByCode(p, e.task); const g = t ? groupOf(p, t) : null; byTask.set(g, (byTask.get(g) || 0) + (+e.amount || 0)); }
    const rows = groups.map(([t, i]) => { const bud = t._sum ? p.tasks.slice(i + 1, KP.descEnd(p, i)).filter(x => !x._sum).reduce((s, x) => s + K.budget(x), 0) : K.budget(t); const act = byTask.get(t) || 0; return { name: t.name, bud, act }; });
    const un = byTask.get(null) || 0; if (un) rows.push({ name: '— ไม่ผูกงาน —', bud: 0, act: un });
    const cat = CATS.map(c => [c, C.exp.filter(e => e.cat === c).reduce((s, e) => s + (+e.amount || 0), 0)]).filter(x => x[1]);
    const sup = new Map(); for (const e of C.exp) sup.set(e.payee || '-', (sup.get(e.payee || '-') || 0) + (+e.amount || 0));
    const tot = rows.reduce((s, r) => s + r.act, 0) || 1;
    const bar = (v, mx, c) => '<div style="height:8px;background:var(--line);border-radius:4px;overflow:hidden;min-width:80px"><i style="display:block;height:100%;width:' + Math.min(100, v / (mx || 1) * 100) + '%;background:' + c + '"></i></div>';
    el.innerHTML = '<div class="box"><h3>ต้นทุนจริงเทียบงบประมาณ ตามหมวดงาน (WBS)</h3><table class="dt"><tr><th>หมวดงาน</th><th>งบประมาณ</th><th>ต้นทุนจริง</th><th>ใช้ไป</th><th style="width:22%"></th><th>คงเหลือ</th></tr>' + rows.map(r => '<tr><td>' + esc(r.name) + '</td><td style="text-align:right">' + m0(r.bud) + '</td><td style="text-align:right">' + m0(r.act) + '</td><td style="text-align:right" class="' + (r.bud && r.act > r.bud ? 'neg' : '') + '">' + (r.bud ? pc1(r.act / r.bud * 100) : '-') + '</td><td>' + bar(r.act, r.bud || r.act, r.bud && r.act > r.bud ? '#ef4444' : '#3b82f6') + '</td><td style="text-align:right" class="' + (r.bud - r.act < 0 ? 'neg' : '') + '">' + m0(r.bud - r.act) + '</td></tr>').join('') + '<tr style="font-weight:700"><td>รวม</td><td style="text-align:right">' + m0(rows.reduce((s, r) => s + r.bud, 0)) + '</td><td style="text-align:right">' + m0(rows.reduce((s, r) => s + r.act, 0)) + '</td><td></td><td></td><td style="text-align:right">' + m0(rows.reduce((s, r) => s + r.bud - r.act, 0)) + '</td></tr></table></div>' +
      '<div class="grid2"><div class="box"><h3>ตามหมวดค่าใช้จ่าย</h3><table class="dt">' + (cat.map(([c, v]) => '<tr><td>' + c + '</td><td style="width:45%">' + bar(v, tot, '#8b5cf6') + '</td><td style="text-align:right">' + m0(v) + '</td><td style="text-align:right">' + pc1(v / tot * 100) + '</td></tr>').join('') || '<tr><td class="mut">ยังไม่มีข้อมูล</td></tr>') + '</table></div>' +
      '<div class="box"><h3>ผู้รับเงินสูงสุด 10 อันดับ</h3><table class="dt">' + ([...sup].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([c, v]) => '<tr><td>' + esc(c) + '</td><td style="width:45%">' + bar(v, tot, '#f59e0b') + '</td><td style="text-align:right">' + m0(v) + '</td></tr>').join('') || '<tr><td class="mut">ยังไม่มีข้อมูล</td></tr>') + '</table></div></div>';
  }

  // =====================================================================
  //  CASH FLOW / EVM
  // =====================================================================
  function monthsBetween(a, b) { const o = []; const d = new Date(a * 864e5); let y = d.getUTCFullYear(), m = d.getUTCMonth(); for (;;) { const s = Math.round(Date.UTC(y, m, 1) / 864e5), e = Math.round(Date.UTC(y, m + 1, 1) / 864e5) - 1; if (s > b) break; o.push({ y, m, s, e }); m++; if (m > 11) { m = 0; y++; } if (o.length > 240) break; } return o; }
  function evm(p) {
    const C = costs(p), cv = KPV.curves(p, 'cost'), dd = DN(p.dataDate), bac = cv.tot;
    const acTask = leaves(p).reduce((s, t) => s + (+t.aCost || 0), 0), acExp = C.exp.reduce((s, e) => s + (+e.amount || 0), 0);
    const src = C.cfg.acSrc === 'exp' ? 'exp' : 'task', ac = src === 'exp' ? acExp : acTask;
    const pv = cv.base(dd) / 100 * bac, ev = cv.earned() / 100 * bac;
    const spi = pv ? ev / pv : 0, cpi = ac ? ev / ac : 0, eac = cpi ? bac / cpi : bac, etc = eac - ac, vac = bac - eac, tcpi = bac - ac ? (bac - ev) / (bac - ac) : 0;
    return { C, cv, dd, bac, pv, ev, ac, src, acTask, acExp, spi, cpi, eac, etc, vac, tcpi };
  }
  K.EXT.cash = function () {
    const p = P(), OV = K.OV, E = evm(p), C = E.C, cv = E.cv, dd = E.dd, cfg = C.cfg;
    if (!E.bac) { OV.innerHTML = '<div class="vh"><div><h2>Cash Flow / EVM</h2></div></div><div class="box"><p>ยังไม่มีมูลค่างานในแผน · ใส่ "ต้นทุน" ให้แต่ละงาน หรือนำเข้า BOQ ก่อน แล้วหน้านี้จะแสดง Cash Flow และ EVM ให้</p></div>'; return; }
    const r = p._r, bl = leaves(p).reduce((m, t) => t.blFinish ? Math.max(m, DN(t.blFinish)) : m, -Infinity), x0 = r.start, x1 = Math.max(r.finish, isFinite(bl) ? bl : r.finish);
    const step = Math.max(1, Math.round((x1 - x0) / 160)), pvPts = [], evPts = [], fcPts = [];
    for (let d = x0; d <= x1 + step; d += step) { const q = Math.min(d, x1); pvPts.push([q, cv.base(q) / 100 * E.bac]); if (q >= dd) fcPts.push([q, cv.fore(q) / 100 * E.bac]); }
    for (const [d, v] of cv.act) evPts.push([d, v / 100 * E.bac]);
    let acPts;
    if (E.src === 'exp') { const ex = C.exp.slice().sort((a, b) => a.date < b.date ? -1 : 1); let s = 0; acPts = [[x0, 0]]; for (const e of ex) { s += +e.amount || 0; acPts.push([Math.max(x0, DN(e.date)), s]); } acPts.push([dd, s]); }
    else acPts = E.ac ? [[x0, 0], [dd, E.ac]] : [];
    const o1 = { x0, x1, dd, series: [{ t: 'มูลค่าตามแผน (PV)', c: '#3b82f6', pts: pvPts }, { t: 'มูลค่างานที่ได้ (EV)', c: '#22c55e', pts: evPts }, { t: 'ต้นทุนจริง (AC)', c: '#f97316', pts: acPts }, { t: 'คาดการณ์ (Forecast)', c: '#22c55e', dash: '6 4', w: 1.8, pts: fcPts }], hlines: [{ v: E.bac, c: '#64748b', t: 'BAC ' + m0(E.bac) }].concat(E.cpi && Math.abs(E.eac - E.bac) > E.bac * 0.002 ? [{ v: E.eac, c: '#ef4444', t: 'EAC ' + m0(E.eac) }] : []), ink: '#8a95ab' }, ch1 = lineChart(o1);
    // monthly cash flow
    const f = finOf(p), contract = contractValue(p), ret = +f.ret || 0, lag = +cfg.payLag || 0, ratio = (+cfg.costRatio || 0) / 100;
    const ms = monthsBetween(x0, x1 + lag + 31);
    const ipc = KPV.ipcCalc ? KPV.ipcCalc(p) : [];
    let cumIn = 0, cumOut = 0, cumNet = 0, cumAIn = 0, cumAOut = 0;
    const rows = ms.map(q => {
      const valAt = d => (d <= dd ? (cv.actualAt(d) || 0) : cv.fore(d)) / 100;
      const earnPrev = valAt(q.s - 1 - lag), earnNow = valAt(q.e - lag), costPrev = valAt(q.s - 1), costNow = valAt(q.e);
      const inP = Math.max(0, (earnNow - earnPrev)) * contract * (1 - ret / 100), outP = Math.max(0, (costNow - costPrev)) * contract * ratio;
      const aIn = ipc.filter(x => { const d = DN(x.c.date); return d >= q.s && d <= q.e; }).reduce((s, x) => s + x.thisAmt, 0);
      const aOut = C.exp.filter(e => e.status === 'จ่ายแล้ว' && DN(e.date) >= q.s && DN(e.date) <= q.e).reduce((s, e) => s + (+e.amount || 0), 0);
      cumIn += inP; cumOut += outP; cumNet = cumIn - cumOut; cumAIn += aIn; cumAOut += aOut;
      return { q, inP, outP, net: inP - outP, cumNet, aIn, aOut, cumA: cumAIn - cumAOut, past: q.s <= dd };
    });
    const minNet = rows.reduce((m, x) => Math.min(m, x.cumNet), 0);
    const mx = Math.max(1, ...rows.map(x => Math.max(x.inP, x.outP)));
    const o2 = { x0: ms[0].s, x1: ms[ms.length - 1].e, dd, ymax: mx, bars: rows.flatMap(x => [{ x0: x.q.s, x1: x.q.e, v: x.inP, c: '#22c55e', off: 0 }, { x0: x.q.s, x1: x.q.e, v: x.outP, c: '#ef4444', off: 1 }]), barLegend: [{ t: 'เงินเข้า (แผน)', c: '#22c55e' }, { t: 'เงินออก (แผน)', c: '#ef4444' }], hlines: [{ v: 0, c: '#94a3b8', t: '' }], series: [{ t: 'เงินสดสะสมสุทธิ (แผน)', c: '#3b82f6', w: 2.8, pts: rows.map(x => [x.q.e, x.cumNet]) }], ink: '#8a95ab' }, ch2 = lineChart(o2);
    const card = (k, v, s, c) => K.card(k, v, s, c);
    OV.innerHTML = '<div class="vh"><div><h2>Cash Flow / Earned Value (EVM)</h2><p>ณ Data Date ' + esc(F(dd)) + ' · PV จาก Baseline · ต้นทุนจริง (AC) จาก ' + (E.src === 'exp' ? 'บันทึกรายจ่าย' : 'ต้นทุนจริงที่กรอกในงาน') + '</p></div><div class="act"><select id="cfS" style="height:32px">' + opt([['task', 'AC จากต้นทุนจริงในงาน'], ['exp', 'AC จากบันทึกรายจ่าย']], E.src) + '</select><button class="btn" id="cfX">' + K.ic('dl') + 'Excel</button><button class="btn pri" id="cfP">' + K.ic('print') + 'PDF</button></div></div>' +
      '<div class="cards">' + card('งบประมาณ (BAC)', m0(E.bac), 'บาท', 'b') + card('PV (BCWS)', m0(E.pv), 'มูลค่าตามแผน') + card('EV (BCWP)', m0(E.ev), 'มูลค่างานที่ได้', 'g') + card('AC (ACWP)', m0(E.ac), E.ac ? 'ต้นทุนจริง' : 'ยังไม่มีต้นทุนจริง', 'y') +
      card('SV', m0(E.ev - E.pv), 'EV − PV', E.ev - E.pv < 0 ? 'c' : 'g') + card('CV', E.ac ? m0(E.ev - E.ac) : '-', 'EV − AC', E.ac && E.ev - E.ac < 0 ? 'c' : 'g') + card('SPI', E.pv ? E.spi.toFixed(2) : '-', E.spi < 1 ? 'ช้ากว่าแผน' : 'ตามหรือเร็วกว่าแผน', E.spi < 1 ? 'c' : 'g') + card('CPI', E.ac ? E.cpi.toFixed(2) : '-', E.ac ? (E.cpi < 1 ? 'ใช้เงินเกินมูลค่างาน' : 'อยู่ในงบ') : '', E.ac && E.cpi < 1 ? 'c' : 'g') +
      card('EAC', E.ac ? m0(E.eac) : '-', 'ประมาณการต้นทุนเมื่อจบ (BAC/CPI)', E.ac && E.eac > E.bac ? 'c' : 'b') + card('ETC', E.ac ? m0(E.etc) : '-', 'ต้นทุนที่ต้องใช้อีก') + card('VAC', E.ac ? m0(E.vac) : '-', E.vac < 0 ? 'เกินงบเมื่อจบ' : 'ต่ำกว่างบ', E.ac && E.vac < 0 ? 'c' : 'g') + card('TCPI', E.ac ? E.tcpi.toFixed(2) : '-', 'ประสิทธิภาพที่ต้องทำได้ให้จบในงบ', E.tcpi > 1.05 ? 'c' : 'g') + '</div>' +
      '<div class="box"><h3>Cash Flow — มูลค่าตามแผน / มูลค่างานที่ได้ / ต้นทุนจริง (สะสม)</h3>' + ch1 + '</div>' +
      '<div class="box"><h3 style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">กระแสเงินสดรายเดือน<span style="flex:1"></span><label class="chip">ต้นทุน % ของมูลค่างาน <input id="cfR" type="number" value="' + (+cfg.costRatio || 0) + '" style="width:60px"></label><label class="chip">ได้รับเงินหลังส่งงาน (วัน) <input id="cfL" type="number" value="' + lag + '" style="width:60px"></label></h3>' + ch2 +
      '<p class="mut">เงินเข้า = มูลค่าสัญญา ' + m0(contract) + ' บาท × ผลงานที่ได้ในเดือน − ประกันผลงาน ' + ret + '% (รับหลังส่งงาน ' + lag + ' วัน) · เงินออก = ผลงานในเดือน × ต้นทุน ' + (+cfg.costRatio || 0) + '% · ไม่รวม VAT · ' + (minNet < 0 ? '<b class="neg">ต้องมีเงินทุนหมุนเวียนสำรองอย่างน้อย ' + m0(-minNet) + ' บาท</b>' : 'เงินสดสะสมไม่ติดลบตลอดโครงการ') + '</p>' +
      '<div style="overflow:auto"><table class="dt"><tr><th>เดือน</th><th>เงินเข้า (แผน)</th><th>เงินออก (แผน)</th><th>สุทธิ</th><th>สะสมสุทธิ</th><th>รับจริง (IPC)</th><th>จ่ายจริง</th><th>สะสมจริง</th></tr>' + rows.map(x => '<tr' + (x.q.s <= dd && dd <= x.q.e ? ' class="now"' : '') + '><td>' + KP.TH_M[x.q.m] + ' ' + String(x.q.y).slice(2) + '</td><td style="text-align:right">' + m0(x.inP) + '</td><td style="text-align:right">' + m0(x.outP) + '</td><td style="text-align:right" class="' + (x.net < 0 ? 'neg' : '') + '">' + m0(x.net) + '</td><td style="text-align:right" class="' + (x.cumNet < 0 ? 'neg' : '') + '"><b>' + m0(x.cumNet) + '</b></td><td style="text-align:right">' + (x.past ? m0(x.aIn) : '') + '</td><td style="text-align:right">' + (x.past ? m0(x.aOut) : '') + '</td><td style="text-align:right" class="' + (x.cumA < 0 ? 'neg' : '') + '">' + (x.past ? m0(x.cumA) : '') + '</td></tr>').join('') + '</table></div></div>';
    $('#cfS').onchange = e => K.change(() => { cfg.acSrc = e.target.value; });
    const setN = (id, k) => { const el = $(id); el.onchange = () => K.change(() => { cfg[k] = Math.max(0, +el.value || 0); }); };
    setN('#cfR', 'costRatio'); setN('#cfL', 'payLag');
    on('#cfX', () => xlsx('Cash Flow และ EVM', [{ name: 'EVM', head: ['รายการ', 'ค่า'], rows: [['BAC', E.bac], ['PV', E.pv], ['EV', E.ev], ['AC', E.ac], ['SV', E.ev - E.pv], ['CV', E.ev - E.ac], ['SPI', E.spi], ['CPI', E.cpi], ['EAC', E.eac], ['ETC', E.etc], ['VAC', E.vac], ['TCPI', E.tcpi]], widths: [16, 18], money: [1] }, { name: 'Cash Flow รายเดือน', head: ['เดือน', 'เงินเข้า(แผน)', 'เงินออก(แผน)', 'สุทธิ', 'สะสมสุทธิ', 'รับจริง', 'จ่ายจริง', 'สะสมจริง'], rows: rows.map(x => [KP.TH_M[x.q.m] + ' ' + x.q.y, x.inP, x.outP, x.net, x.cumNet, x.past ? x.aIn : null, x.past ? x.aOut : null, x.past ? x.cumA : null]), widths: [14, 16, 16, 16, 16, 16, 16, 16], money: [1, 2, 3, 4, 5, 6, 7] }]));
    on('#cfP', () => printDoc('Cash Flow และ Earned Value', '<div class="v7kp">' + [['BAC', m0(E.bac)], ['PV', m0(E.pv)], ['EV', m0(E.ev)], ['AC', m0(E.ac)], ['SPI', E.pv ? E.spi.toFixed(2) : '-'], ['CPI', E.ac ? E.cpi.toFixed(2) : '-'], ['EAC', E.ac ? m0(E.eac) : '-'], ['VAC', E.ac ? m0(E.vac) : '-']].map(([a, b]) => '<div>' + a + '<b>' + b + '</b></div>').join('') + '</div><div style="page-break-inside:avoid"><h2>Cash Flow สะสม</h2>' + lineChart(Object.assign({}, o1, { w: 1000, h: 400, fs: 13, ink: '#475569' })) + '</div><div style="page-break-inside:avoid"><h2>กระแสเงินสดรายเดือน</h2>' + lineChart(Object.assign({}, o2, { w: 1000, h: 380, fs: 13, ink: '#475569' })) + '</div><table><thead><tr><th>เดือน</th><th class="r">เงินเข้า</th><th class="r">เงินออก</th><th class="r">สุทธิ</th><th class="r">สะสม</th><th class="r">รับจริง</th><th class="r">จ่ายจริง</th></tr></thead>' + rows.map(x => '<tr><td>' + KP.TH_M[x.q.m] + ' ' + String(x.q.y).slice(2) + '</td><td class="r">' + m0(x.inP) + '</td><td class="r">' + m0(x.outP) + '</td><td class="r">' + m0(x.net) + '</td><td class="r' + (x.cumNet < 0 ? ' neg' : '') + '">' + m0(x.cumNet) + '</td><td class="r">' + (x.past ? m0(x.aIn) : '') + '</td><td class="r">' + (x.past ? m0(x.aOut) : '') + '</td></tr>').join('') + '</table>', { landscape: true }));
  };

  // =====================================================================
  //  DELAY ANALYSIS · FORECAST · EOT · LIQUIDATED DAMAGES
  // =====================================================================
  const EOTC = ['ฝนตก / สภาพอากาศ', 'เจ้าของงานส่งมอบพื้นที่ล่าช้า', 'แก้ไขแบบ / แบบไม่ชัดเจน', 'งานเพิ่ม-ลด (VO)', 'รออนุมัติวัสดุ / แบบ', 'เหตุสุดวิสัย', 'อื่น ๆ'];
  const EOTS = ['ยื่นแล้ว รอพิจารณา', 'อนุมัติ', 'อนุมัติบางส่วน', 'ไม่อนุมัติ'];
  let delayTab = 'ana', ldExtra = 0;
  function forecast(p) {
    const r = p._r, dd = DN(p.dataDate), cv = KPV.curves(p, 'cost'), D = delay(p);
    const ev = cv.earned(), x0 = r.start;
    let blEnd = leaves(p).reduce((m, t) => t.blFinish ? Math.max(m, DN(t.blFinish)) : m, -Infinity); if (!isFinite(blEnd)) blEnd = r.finish;
    let es = x0; if (ev >= 100) es = blEnd; else { let lo = x0, hi = blEnd; while (lo < hi) { const mid = (lo + hi) >> 1; if (cv.base(mid) >= ev) hi = mid; else lo = mid + 1; } es = lo; }
    const at = Math.max(1, dd - x0), esd = Math.max(0, es - x0), spit = esd / at, pd = blEnd - x0;
    const esFinish = spit > 0.05 ? Math.round(x0 + pd / spit) : null;
    const approved = D.eot.reduce((s, e) => s + (e.status === 'อนุมัติ' || e.status === 'อนุมัติบางส่วน' ? (+e.appr || 0) : 0), 0);
    const cf = DN(D.contractFinish), rev = cf + approved;
    return { r, dd, cv, D, ev, plan: cv.base(dd), blEnd, es, spit, esFinish, cpm: r.finish, cf, approved, rev };
  }
  function ldCalc(p, finish) {
    const D = delay(p), L = D.ld, Fo = forecast(p), val = L.value != null && L.value !== '' ? +L.value : contractValue(p);
    const late = Math.max(0, finish - Fo.rev), perDay = L.mode === 'pct' ? Math.max(+L.min || 0, val * (+L.rate || 0) / 100) : (+L.perDay || 0);
    const raw = late * perDay, capV = val * (+L.cap || 0) / 100, capDays = perDay ? Math.ceil(capV / perDay) : Infinity;
    return { val, late, perDay, raw, capV, capDays, over: capV && raw > capV, pctOf: val ? raw / val * 100 : 0, capDate: Fo.rev + capDays };
  }
  K.EXT.delay = function () {
    const p = P(), OV = K.OV, Fo = forecast(p), D = Fo.D;
    const T = [['ana', 'วิเคราะห์ความล่าช้า & คาดการณ์วันจบ'], ['eot', 'ขยายเวลา (EOT)'], ['ld', 'จำลองค่าปรับ']];
    const fin = D.ld.basis === 'es' && Fo.esFinish ? Fo.esFinish : Fo.cpm, late = fin - Fo.rev;
    OV.innerHTML = '<div class="vh"><div><h2>ความล่าช้า / EOT / ค่าปรับ</h2><p>สิ้นสุดสัญญา ' + esc(F(Fo.cf)) + (Fo.approved ? ' + EOT ' + Fo.approved + ' วัน = ' + esc(F(Fo.rev)) : '') + ' · คาดว่าเสร็จ ' + esc(F(fin)) + ' · ' + (late > 0 ? '<b class="neg">ช้ากว่าสัญญา ' + late + ' วัน</b>' : '<b style="color:var(--ok)">ทันสัญญา (เผื่อ ' + (-late) + ' วัน)</b>') + '</p></div><div class="act"><label class="chip">วันสิ้นสุดตามสัญญา <input type="date" id="dlCF" value="' + esc(D.contractFinish) + '"></label></div></div>' + tabs(T, delayTab, 'dt') + '<div id="v7body"></div>';
    $('#dlCF').onchange = e => e.target.value && K.change(() => { D.contractFinish = e.target.value; });
    bindTabs('dt', k => { delayTab = k; K.EXT.delay(); });
    ({ ana: delayAna, eot: delayEot, ld: delayLd })[delayTab](p, Fo, $('#v7body'));
  };
  function delayRows(p) {
    const dd = DN(p.dataDate);
    return leaves(p).map(t => { const bf = t.blFinish ? DN(t.blFinish) : null, bs = t.blStart ? DN(t.blStart) : null; const v = bf == null ? 0 : t._ef - bf; const exp = bs == null ? null : dd < bs ? 0 : dd >= bf ? 100 : (dd - bs + 1) / (bf - bs + 1) * 100; return { t, bf, v, exp, behind: exp == null ? 0 : exp - (+t.pct || 0) }; }).filter(x => +x.t.pct < 100 && (x.v > 0 || x.behind > 0.5));
  }
  function delayAna(p, Fo, el) {
    const R = delayRows(p).sort((a, b) => b.v - a.v || b.behind - a.behind), crit = R.filter(x => x.t._crit && x.v > 0);
    const groups = p.tasks.map((t, i) => [t, i]).filter(([t]) => t._sum && t.level === 1).map(([t, i]) => { const L = p.tasks.slice(i + 1, KP.descEnd(p, i)).filter(x => !x._sum); const bf = L.reduce((m, x) => x.blFinish ? Math.max(m, DN(x.blFinish)) : m, -Infinity); const cf = L.reduce((m, x) => Math.max(m, x._ef), -Infinity); return { t, v: isFinite(bf) ? cf - bf : null, cf, bf }; });
    const cv = Fo.cv, x0 = Fo.r.start, x1 = Math.max(Fo.cpm, Fo.blEnd, Fo.esFinish || 0, Fo.rev);
    const step = Math.max(1, Math.round((x1 - x0) / 160)), b = [], fc = [];
    for (let d = x0; d <= x1 + step; d += step) { const q = Math.min(d, x1); b.push([q, cv.base(q)]); if (q >= Fo.dd) fc.push([q, cv.fore(q)]); }
    const es = Fo.esFinish ? (() => { const o = []; for (let d = Fo.dd; d <= Fo.esFinish; d += step) o.push([d, Fo.ev + (100 - Fo.ev) * (d - Fo.dd) / Math.max(1, Fo.esFinish - Fo.dd)]); o.push([Fo.esFinish, 100]); return o; })() : [];
    const o3 = { x0, x1, dd: Fo.dd, ymax: 100, fmtY: v => Math.round(v) + '%', series: [{ t: 'แผน (Baseline)', c: '#3b82f6', pts: b }, { t: 'ผลงานจริง', c: '#f97316', w: 2.8, pts: cv.act.map(([d, v]) => [d, v]) }, { t: 'คาดการณ์ตามแผนปัจจุบัน (CPM)', c: '#22c55e', dash: '6 4', pts: fc }, { t: 'คาดการณ์ตามอัตราจริง (Earned Schedule)', c: '#a855f7', dash: '3 3', pts: es }], vlines: [{ d: Fo.rev, c: '#ef4444', t: 'สิ้นสุดสัญญา' + (Fo.approved ? ' (รวม EOT)' : '') }], ink: '#8a95ab' }, ch = lineChart(o3);
    const vr = Fo.ev - Fo.plan;
    el.innerHTML = '<div class="cards">' + K.card('แผน ณ Data Date', pc1(Fo.plan), 'ทำได้จริง ' + pc1(Fo.ev), 'b') + K.card('ช้า/เร็วกว่าแผน', (vr >= 0 ? '+' : '') + pc1(vr), Fo.es ? 'เทียบเท่าแผนวันที่ ' + F(Fo.es) + ' (' + (Fo.es - Fo.dd >= 0 ? 'เร็ว ' : 'ช้า ') + Math.abs(Fo.es - Fo.dd) + ' วัน)' : '', vr < 0 ? 'c' : 'g') + K.card('SPI(t)', Fo.spit ? Fo.spit.toFixed(2) : '-', 'Earned Schedule ÷ เวลาที่ผ่านไป', Fo.spit < 1 ? 'c' : 'g') +
      K.card('คาดว่าเสร็จ (CPM)', F(Fo.cpm), (Fo.cpm - Fo.rev > 0 ? 'ช้ากว่าสัญญา ' + (Fo.cpm - Fo.rev) : 'ทันสัญญา เผื่อ ' + (Fo.rev - Fo.cpm)) + ' วัน', Fo.cpm > Fo.rev ? 'c' : 'g') + K.card('คาดว่าเสร็จ (อัตราจริง)', Fo.esFinish ? F(Fo.esFinish) : '-', Fo.esFinish ? (Fo.esFinish - Fo.rev > 0 ? 'ช้ากว่าสัญญา ' + (Fo.esFinish - Fo.rev) + ' วัน' : 'ทันสัญญา') : 'ยังไม่มีผลงานพอคำนวณ', Fo.esFinish > Fo.rev ? 'c' : 'g') + K.card('สิ้นสุดสัญญา (รวม EOT)', F(Fo.rev), 'EOT อนุมัติ ' + Fo.approved + ' วัน', 'b') + '</div>' +
      '<div class="box"><h3>S-Curve แผนเทียบผลงานจริง และเส้นคาดการณ์วันจบ</h3>' + ch + '<p class="mut">คาดการณ์ (CPM) = วันจบตามความสัมพันธ์ของงานในแผนปัจจุบัน · คาดการณ์ (อัตราจริง) = ถ้าทำงานต่อด้วยความเร็วเท่าที่ผ่านมา (SPI(t)) จะเสร็จวันไหน</p></div>' +
      '<div class="grid2"><div class="box"><h3>หมวดงานเทียบ Baseline</h3><table class="dt"><tr><th>หมวดงาน</th><th>Baseline เสร็จ</th><th>ปัจจุบัน</th><th>ต่าง (วัน)</th></tr>' + groups.map(g => '<tr><td>' + esc(g.t.name) + '</td><td>' + (isFinite(g.bf) ? esc(F(g.bf)) : '-') + '</td><td>' + esc(F(g.cf)) + '</td><td class="' + (g.v > 0 ? 'neg' : '') + '">' + (g.v == null ? '-' : (g.v > 0 ? '+' : '') + g.v) + '</td></tr>').join('') + '</table></div>' +
      '<div class="box"><h3>งานวิกฤตที่ทำให้วันจบเลื่อน (' + crit.length + ')</h3>' + (crit.length ? '<table class="dt"><tr><th>รหัส</th><th>งาน</th><th>ช้า (วัน)</th><th>%</th></tr>' + crit.slice(0, 12).map(x => '<tr><td>' + esc(x.t.code || '') + '</td><td>' + esc(x.t.name) + '</td><td class="neg">+' + x.v + '</td><td>' + (+x.t.pct || 0) + '</td></tr>').join('') + '</table>' : '<p class="mut">ไม่มีงานวิกฤตที่ช้ากว่า Baseline</p>') + '</div></div>' +
      '<div class="box"><h3>งานที่ล่าช้ากว่าแผน (' + R.length + ')</h3>' + (R.length ? '<div style="overflow:auto;max-height:520px"><table class="dt"><tr><th>รหัส</th><th>งาน</th><th>Baseline เสร็จ</th><th>เสร็จปัจจุบัน</th><th>ช้ากว่า Baseline</th><th>ควรได้ ณ วันนี้</th><th>ทำได้</th><th>Float</th></tr>' + R.slice(0, 200).map(x => '<tr><td>' + esc(x.t.code || '') + '</td><td' + (x.t._crit ? ' style="color:var(--crit);font-weight:600"' : '') + '>' + esc(x.t.name) + '</td><td>' + (x.bf == null ? '-' : esc(F(x.bf))) + '</td><td>' + esc(F(x.t._ef)) + '</td><td class="' + (x.v > 0 ? 'neg' : '') + '">' + (x.v > 0 ? '+' + x.v + ' วัน' : '-') + '</td><td>' + (x.exp == null ? '-' : pc1(x.exp)) + '</td><td class="' + (x.behind > 0.5 ? 'neg' : '') + '">' + (+x.t.pct || 0) + '%</td><td>' + x.t._tf + '</td></tr>').join('') + '</table></div>' : '<p class="mut">ไม่มีงานที่ช้ากว่าแผน</p>') + '<div style="margin-top:8px"><button class="btn" id="dlP">' + K.ic('print') + 'รายงานความล่าช้า PDF</button></div></div>';
    on('#dlP', () => printDoc('รายงานวิเคราะห์ความล่าช้า', '<div class="v7kp">' + [['แผน ณ Data Date', pc1(Fo.plan)], ['ทำได้จริง', pc1(Fo.ev)], ['SPI(t)', Fo.spit ? Fo.spit.toFixed(2) : '-'], ['สิ้นสุดสัญญา (รวม EOT)', F(Fo.rev)], ['คาดว่าเสร็จ (CPM)', F(Fo.cpm)], ['คาดว่าเสร็จ (อัตราจริง)', Fo.esFinish ? F(Fo.esFinish) : '-'], ['ช้ากว่าสัญญา (CPM)', Math.max(0, Fo.cpm - Fo.rev) + ' วัน'], ['งานล่าช้า', R.length + ' งาน']].map(([a, b2]) => '<div>' + a + '<b>' + esc(b2) + '</b></div>').join('') + '</div>' + lineChart(Object.assign({}, o3, { w: 1000, h: 400, fs: 13, ink: '#475569' })) + '<h2>งานที่ล่าช้ากว่าแผน</h2><table><thead><tr><th>รหัส</th><th>งาน</th><th>Baseline เสร็จ</th><th>เสร็จปัจจุบัน</th><th class="r">ช้า (วัน)</th><th class="r">ควรได้</th><th class="r">ทำได้</th></tr></thead>' + R.map(x => '<tr><td>' + esc(x.t.code || '') + '</td><td>' + esc(x.t.name) + (x.t._crit ? ' <b class="neg">(วิกฤต)</b>' : '') + '</td><td>' + (x.bf == null ? '-' : esc(F(x.bf))) + '</td><td>' + esc(F(x.t._ef)) + '</td><td class="r">' + (x.v > 0 ? x.v : '-') + '</td><td class="r">' + (x.exp == null ? '-' : pc1(x.exp)) + '</td><td class="r">' + (+x.t.pct || 0) + '%</td></tr>').join('') + '</table>', { landscape: true }));
  }
  function delayEot(p, Fo, el) {
    const D = Fo.D, S = site(p), rainM = new Map();
    for (const l of S.logs) if (l.stop) { const m = l.date.slice(0, 7); rainM.set(m, (rainM.get(m) || 0) + 1); }
    const req = D.eot.reduce((s, e) => s + (+e.req || 0), 0), pend = D.eot.filter(e => e.status === 'ยื่นแล้ว รอพิจารณา');
    el.innerHTML = '<div class="cards">' + K.card('ขอขยายเวลารวม', req, 'วัน', 'b') + K.card('อนุมัติแล้ว', Fo.approved, 'วัน', 'g') + K.card('รอพิจารณา', pend.reduce((s, e) => s + (+e.req || 0), 0), 'วัน · ' + pend.length + ' เรื่อง', pend.length ? 'y' : '') + K.card('สิ้นสุดสัญญาเดิม', F(Fo.cf), '') + K.card('สิ้นสุดสัญญาใหม่', F(Fo.rev), 'รวม EOT ที่อนุมัติ', 'b') + '</div>' +
      (rainM.size ? '<div class="box"><h3>วันหยุดงานเพราะสภาพอากาศ (จากบันทึกหน้างาน)</h3><div style="display:flex;gap:8px;flex-wrap:wrap">' + [...rainM].map(([m, n]) => '<button class="btn" data-rm="' + m + '">' + KP.TH_M[+m.slice(5) - 1] + ' ' + m.slice(0, 4) + ': ' + n + ' วัน → สร้างคำขอ EOT</button>').join('') + '</div></div>' : '') +
      '<div class="box"><div style="display:flex;gap:8px;align-items:center;margin-bottom:10px"><h3 style="margin:0;flex:1">ทะเบียนขอขยายเวลา (Extension of Time)</h3><button class="btn" id="eoX">' + K.ic('dl') + 'Excel</button><button class="btn" id="eoP">' + K.ic('print') + 'PDF</button><button class="btn pri" id="eoA">+ ขอขยายเวลา</button></div>' +
      (D.eot.length ? '<table class="dt"><tr><th>เลขที่</th><th>วันที่ยื่น</th><th>สาเหตุ</th><th>รายละเอียด</th><th>อ้างอิง</th><th>ขอ (วัน)</th><th>อนุมัติ (วัน)</th><th>สถานะ</th><th></th></tr>' + D.eot.map(e => '<tr><td>' + esc(e.no) + '</td><td>' + esc(e.date ? F(DN(e.date)) : '') + '</td><td>' + esc(e.cause) + '</td><td>' + esc(e.detail || '') + '</td><td>' + esc([taskLabel(p, e.task), e.ref].filter(Boolean).join(' · ')) + '</td><td>' + (+e.req || 0) + '</td><td>' + (+e.appr || 0) + '</td><td><span class="v7st ' + (e.status === 'อนุมัติ' ? 's2' : e.status === 'ไม่อนุมัติ' ? 'tc' : 's0') + '">' + esc(e.status) + '</span></td><td><button class="btn" data-eo="' + e.id + '">แก้ไข</button></td></tr>').join('') + '</table>' : '<p class="mut">ยังไม่มีคำขอขยายเวลา</p>') + '<p class="mut">สิ้นสุดสัญญาใหม่ = วันสิ้นสุดตามสัญญา + วันที่อนุมัติ (นับวันปฏิทิน) · เก็บหลักฐาน เช่น บันทึกประจำวัน รูปถ่าย หนังสือโต้ตอบ ไว้ประกอบคำขอทุกครั้ง</p></div>';
    on('#eoA', () => eotEdit(p, D));
    el.querySelectorAll('[data-eo]').forEach(b => b.onclick = () => eotEdit(p, D, D.eot.find(x => x.id === +b.dataset.eo)));
    el.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { const m = b.dataset.rm; eotEdit(p, D, null, { cause: EOTC[0], req: rainM.get(m), detail: 'หยุดงานเพราะฝนตก/สภาพอากาศ เดือน' + KP.TH_M[+m.slice(5) - 1] + ' ' + m.slice(0, 4) + ' รวม ' + rainM.get(m) + ' วัน (ตามบันทึกประจำวัน: ' + S.logs.filter(l => l.stop && l.date.startsWith(m)).map(l => F(DN(l.date))).join(', ') + ')' }); });
    const rows = D.eot.map(e => [e.no, e.date, e.cause, e.detail || '', taskLabel(p, e.task), e.ref || '', +e.req || 0, +e.appr || 0, e.status, e.adate || '', e.note || '']);
    on('#eoX', () => xlsx('ทะเบียนขอขยายเวลา', [{ name: 'EOT', head: ['เลขที่', 'วันที่ยื่น', 'สาเหตุ', 'รายละเอียด', 'งาน', 'อ้างอิง', 'ขอ(วัน)', 'อนุมัติ(วัน)', 'สถานะ', 'วันที่อนุมัติ', 'หมายเหตุ'], rows, widths: [10, 12, 26, 50, 30, 18, 9, 10, 16, 12, 24] }]));
    on('#eoP', () => printDoc('ทะเบียนขอขยายเวลา (EOT)', '<div class="v7kp"><div>สิ้นสุดสัญญาเดิม<b>' + esc(F(Fo.cf)) + '</b></div><div>ขอขยายรวม<b>' + req + ' วัน</b></div><div>อนุมัติแล้ว<b>' + Fo.approved + ' วัน</b></div><div>สิ้นสุดสัญญาใหม่<b>' + esc(F(Fo.rev)) + '</b></div></div><table><thead><tr><th>เลขที่</th><th>วันที่ยื่น</th><th>สาเหตุ / รายละเอียด</th><th class="r">ขอ</th><th class="r">อนุมัติ</th><th>สถานะ</th></tr></thead>' + D.eot.map(e => '<tr><td>' + esc(e.no) + '</td><td>' + esc(e.date ? F(DN(e.date)) : '') + '</td><td><b>' + esc(e.cause) + '</b><br>' + esc(e.detail || '') + (e.ref ? '<br><span class="mut">อ้างอิง ' + esc(e.ref) + '</span>' : '') + '</td><td class="r">' + (+e.req || 0) + '</td><td class="r">' + (+e.appr || 0) + '</td><td>' + esc(e.status) + '</td></tr>').join('') + '</table>', {}));
  }
  async function eotEdit(p, D, e, pre) {
    const s = e || pre || {}, vos = (finOf(p).vos || []).map(v => v.no).filter(Boolean);
    const v = await modal(e ? 'แก้ไขคำขอ ' + e.no : 'ขอขยายเวลา (EOT)', '<div class="form" style="grid-template-columns:1fr 1fr"><label>เลขที่<input name="no" value="' + esc(e ? e.no : 'EOT-' + String(D.eot.length + 1).padStart(2, '0')) + '"></label><label>วันที่ยื่น<input type="date" name="date" value="' + esc(s.date || today()) + '"></label><label class="w2">สาเหตุ<select name="cause">' + opt(EOTC, s.cause || EOTC[0]) + '</select></label><label class="w2">รายละเอียด<textarea name="detail" rows="3">' + esc(s.detail || '') + '</textarea></label><label>งานที่ได้รับผลกระทบ (รหัส)<input name="task" list="v7tasks" value="' + esc(s.task || '') + '"></label><label>อ้างอิง (เลขหนังสือ / VO)<input name="ref" list="v7vo" value="' + esc(s.ref || '') + '"></label><label>จำนวนวันที่ขอ<input type="number" min="0" name="req" value="' + (+s.req || 0) + '"></label><label>จำนวนวันที่อนุมัติ<input type="number" min="0" name="appr" value="' + (+s.appr || 0) + '"></label><label>สถานะ<select name="status">' + opt(EOTS, s.status || EOTS[0]) + '</select></label><label>วันที่อนุมัติ<input type="date" name="adate" value="' + esc(s.adate || '') + '"></label><label class="w2">หมายเหตุ<input name="note" value="' + esc(s.note || '') + '"></label></div><datalist id="v7vo">' + vos.map(x => '<option value="' + esc(x) + '">').join('') + '</datalist>', (e ? [{ t: 'ลบ', v: 'del', dang: 1 }] : []).concat([{ t: 'ยกเลิก' }, { t: 'บันทึก', v: 'form', pri: 1 }]));
    if (v === 'del') { if (await K.confirmBox('ลบคำขอ', 'ลบ ' + e.no + ' ใช่หรือไม่?')) K.change(() => { D.eot = D.eot.filter(x => x !== e); }); return; }
    if (!v || typeof v !== 'object') return;
    if (+v.appr > +v.req) return toast('จำนวนวันที่อนุมัติมากกว่าที่ขอไม่ได้');
    if ((v.status === 'อนุมัติ' || v.status === 'อนุมัติบางส่วน') && !(+v.appr)) toast('สถานะอนุมัติแต่ยังไม่ได้ใส่จำนวนวันที่อนุมัติ', 3500);
    const o = { no: v.no, date: v.date, cause: v.cause, detail: v.detail, task: v.task.trim(), ref: v.ref, req: +v.req || 0, appr: v.status === 'ไม่อนุมัติ' ? 0 : +v.appr || 0, status: v.status, adate: v.adate, note: v.note };
    K.change(() => { if (e) Object.assign(e, o); else D.eot.push(Object.assign({ id: nid(D.eot) }, o)); });
  }
  function delayLd(p, Fo, el) {
    const D = Fo.D, L = D.ld, base = L.basis === 'es' && Fo.esFinish ? Fo.esFinish : Fo.cpm;
    const cur = ldCalc(p, base + ldExtra), val = cur.val;
    const sc = [-30, -15, 0, 15, 30, 60, 90, 120].map(x => ({ x, c: ldCalc(p, base + x) }));
    el.innerHTML = '<div class="grid2"><div class="box"><h3>ตั้งค่าค่าปรับตามสัญญา</h3><div class="form" style="grid-template-columns:1fr 1fr"><label>มูลค่าสัญญา (บาท)<input type="number" id="ldV" value="' + Math.round(val) + '"></label><label>วิธีคิดค่าปรับ<select id="ldM">' + opt([['pct', '% ของมูลค่าสัญญา ต่อวัน'], ['fix', 'จำนวนเงินคงที่ ต่อวัน']], L.mode) + '</select></label>' +
      (L.mode === 'pct' ? '<label>อัตราค่าปรับ (% ต่อวัน)<input type="number" step="0.01" id="ldR" value="' + (+L.rate || 0) + '"></label><label>ขั้นต่ำ (บาท/วัน)<input type="number" id="ldMin" value="' + (+L.min || 0) + '"></label>' : '<label class="w2">ค่าปรับ (บาท/วัน)<input type="number" id="ldF" value="' + (+L.perDay || 0) + '"></label>') +
      '<label>เพดานค่าปรับ (% ของสัญญา)<input type="number" step="0.5" id="ldC" value="' + (+L.cap || 0) + '"></label><label>ใช้วันจบจาก<select id="ldB">' + opt([['cpm', 'แผนปัจจุบัน (CPM) ' + F(Fo.cpm)], ['es', 'อัตราจริง (Earned Schedule) ' + (Fo.esFinish ? F(Fo.esFinish) : '-')]], L.basis) + '</select></label></div>' +
      '<p class="mut">สัญญาจ้างก่อสร้างภาครัฐส่วนใหญ่กำหนดค่าปรับร้อยละ 0.01–0.10 ของค่าจ้างต่อวัน (ไม่ต่ำกว่าวันละ 100 บาท) และเมื่อค่าปรับเกินร้อยละ 10 ผู้ว่าจ้างพิจารณาบอกเลิกสัญญาได้ · ตรวจตัวเลขกับสัญญาจริงของโครงการอีกครั้ง</p></div>' +
      '<div class="box"><h3>ผลการจำลอง</h3><div style="margin:4px 0 12px"><label>ถ้างานเลื่อนเพิ่ม / เร่งได้ <b id="ldXv">' + (ldExtra > 0 ? '+' : '') + ldExtra + '</b> วัน<input type="range" id="ldX" min="-90" max="180" step="1" value="' + ldExtra + '" style="width:100%"></label></div>' +
      '<div class="cards" style="grid-template-columns:repeat(2,1fr)">' + K.card('วันจบที่ใช้คำนวณ', F(base + ldExtra), 'สิ้นสุดสัญญา (รวม EOT) ' + F(Fo.rev), 'b') + K.card('จำนวนวันที่ล่าช้า', cur.late, 'วัน', cur.late ? 'c' : 'g') + K.card('ค่าปรับต่อวัน', m0(cur.perDay), 'บาท') + K.card('ค่าปรับรวม', m0(cur.raw), pc1(cur.pctOf) + ' ของสัญญา', cur.over ? 'c' : cur.late ? 'y' : 'g') + '</div>' +
      (cur.capV ? '<p style="margin:8px 0 0">' + (cur.over ? '<b class="neg">⚠ ค่าปรับเกินเพดาน ' + (+L.cap) + '% (' + m0(cur.capV) + ' บาท) แล้ว — ผู้ว่าจ้างมีสิทธิ์พิจารณาบอกเลิกสัญญา</b>' : 'ค่าปรับจะถึงเพดาน ' + (+L.cap) + '% (' + m0(cur.capV) + ' บาท) เมื่อช้า ' + cur.capDays + ' วัน คือวันที่ <b>' + esc(F(cur.capDate)) + '</b>') + '</p>' : '') + '</div></div>' +
      '<div class="box"><h3>ตารางสถานการณ์</h3><table class="dt"><tr><th>สถานการณ์</th><th>วันจบ</th><th>ล่าช้า (วัน)</th><th>ค่าปรับ (บาท)</th><th>% ของสัญญา</th><th></th></tr>' + sc.map(({ x, c }) => '<tr' + (x === 0 ? ' class="now"' : '') + '><td>' + (x === 0 ? 'ตามคาดการณ์' : x < 0 ? 'เร่งงานได้ ' + (-x) + ' วัน' : 'เลื่อนเพิ่ม ' + x + ' วัน') + '</td><td>' + esc(F(base + x)) + '</td><td>' + c.late + '</td><td style="text-align:right">' + m0(c.raw) + '</td><td>' + pc1(c.pctOf) + '</td><td>' + (c.over ? '<b class="neg">เกินเพดาน</b>' : '') + '</td></tr>').join('') + '</table></div>';
    const sv = (id, k, num) => { const e = $(id); if (e) e.onchange = () => K.change(() => { L[k] = num ? (+e.value || 0) : e.value; }); };
    sv('#ldM', 'mode'); sv('#ldR', 'rate', 1); sv('#ldMin', 'min', 1); sv('#ldF', 'perDay', 1); sv('#ldC', 'cap', 1); sv('#ldB', 'basis');
    const ve = $('#ldV'); ve.onchange = () => K.change(() => { L.value = Math.round(+ve.value) === Math.round(contractValue(p)) ? null : +ve.value || 0; });
    const x = $('#ldX'); x.oninput = () => { ldExtra = +x.value; $('#ldXv').textContent = (ldExtra > 0 ? '+' : '') + ldExtra; clearTimeout(x.h); x.h = setTimeout(() => { K.EXT.delay(); const n = $('#ldX'); if (n) n.focus(); }, 120); };
  }

  // =====================================================================
  //  DASHBOARD extras (status banner + charts)
  // =====================================================================
  function dashExtra(o) {
    o = o || {}; const p = P(); if (!p || !p._r) return '';
    const L = leaves(p), dd = DN(p.dataDate), cv = KPV.curves(p, 'cost');
    const done = L.filter(t => +t.pct >= 100).length, prog = L.filter(t => +t.pct > 0 && +t.pct < 100).length, late = L.filter(t => +t.pct < 100 && t.blFinish && DN(t.blFinish) < dd).length, ns = L.length - done - prog;
    const act = o.act != null ? o.act : cv.earned(), plan = o.plan != null ? o.plan : cv.base(dd), vr = act - plan;
    const ac = L.reduce((s, t) => s + (+t.aCost || 0), 0), evC = cv.earned() / 100 * cv.tot, spi = plan > 0 ? act / plan : 1, cpi = ac && cv.useCost ? evC / ac : null;
    const st = vr >= -2 && spi >= 0.95 ? ['ปกติ (On Track)', '#16a34a'] : vr >= -5 && spi >= 0.9 ? ['เฝ้าระวัง (At Risk)', '#d97706'] : ['วิกฤต (Behind Schedule)', '#dc2626'];
    const groups = p.tasks.map((t, i) => [t, i]).filter(([t]) => t._sum && t.level === 1).map(([t, i]) => ({ t, v: p.tasks.slice(i + 1, KP.descEnd(p, i)).filter(x => !x._sum).reduce((s, x) => s + (cv.useCost ? K.budget(x) : Math.max(1, x._d || 0)), 0) })).sort((a, b) => b.v - a.v);
    const tot = groups.reduce((s, g) => s + g.v, 0) || 1, COL = ['#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#ef4444', '#14b8a6', '#94a3b8'];
    const top = groups.slice(0, 6).map((g, i) => ({ t: (g.t.name.length > 18 ? g.t.name.slice(0, 17) + '…' : g.t.name), v: Math.round(g.v / tot * 100), u: '%', c: COL[i] }));
    if (groups.length > 6) top.push({ t: 'อื่น ๆ', v: Math.round(groups.slice(6).reduce((s, g) => s + g.v, 0) / tot * 100), u: '%', c: COL[6] });
    return '<div class="v7banner" style="background:' + st[1] + '"><div><b>สถานะโครงการ: ' + st[0] + '</b><small>' + (vr >= 0 ? 'เร็วกว่าแผน ' : 'ช้ากว่าแผน ') + pc1(Math.abs(vr)) + ' · SPI ' + spi.toFixed(2) + (cpi ? ' · CPI ' + cpi.toFixed(2) : '') + ' · เกณฑ์: ปกติ = ช้าไม่เกิน 2% และ SPI ≥ 0.95 · เฝ้าระวัง = ช้าไม่เกิน 5% และ SPI ≥ 0.90 · วิกฤต = ต่ำกว่านั้น</small></div></div>' +
      '<div class="grid3"><div class="box" style="text-align:center"><h3>สถานะงาน</h3>' + donut([{ t: 'เสร็จแล้ว', v: done, c: '#22c55e' }, { t: 'กำลังทำ', v: prog, c: '#f59e0b' }, { t: 'ยังไม่เริ่ม', v: ns, c: '#94a3b8' }, { t: 'ช้ากว่า Baseline', v: late, c: '#ef4444' }], L.length + ' งาน') + '</div>' +
      '<div class="box" style="text-align:center"><h3>ความก้าวหน้าจริง</h3>' + gauge(act, plan) + '</div>' +
      '<div class="box" style="text-align:center"><h3>สัดส่วน' + (cv.useCost ? 'งบประมาณ' : 'งาน (ตามระยะเวลา)') + ' (Top 6)</h3>' + donut(top, '') + '</div></div>';
  }

  // =====================================================================
  //  Primavera P6 export
  // =====================================================================
  async function exportP6() {
    const p = P(); KP.schedule(p);
    const L = leaves(p), W = p.tasks.filter(t => t._sum), links = L.reduce((s, t) => s + (t.preds || []).length, 0) + W.reduce((s, t) => s + (t.preds || []).length, 0);
    const wrap = document.createElement('div'); wrap.style.cssText = 'padding:16px;background:var(--panel);min-width:760px';
    wrap.innerHTML = '<div class="form" style="grid-template-columns:1fr"><label><b>รูปแบบไฟล์</b><select id="p6f"><option value="pmxml">Primavera P6 XML (.xml) — แนะนำ ภาษาไทยไม่เพี้ยน</option><option value="xer">Primavera P6 XER (.xer) — UTF-8</option></select></label></div>' +
      '<div class="cards" style="margin-top:12px">' + K.card('กิจกรรม (Activity)', L.length, 'งาน', 'b') + K.card('WBS', W.length, 'หมวดงาน') + K.card('ความสัมพันธ์', links, 'ลิงก์ (ลิงก์ที่ต่อกับหมวดงานจะย้ายไปผูกกับงานย่อย เพราะ P6 ผูกลิงก์กับ WBS ไม่ได้)') + K.card('ปฏิทิน', (p.calendar.workDays || []).filter(Boolean).length + ' วัน/สัปดาห์', (p.calendar.holidays || []).length + ' วันหยุด · ' + (p.calendar.hoursPerDay || 8) + ' ชม./วัน') + '</div>' +
      '<table class="dt"><tr><th>Activity ID</th><th>ชื่องาน</th><th>WBS</th><th>เริ่ม</th><th>เสร็จ</th><th>ระยะเวลา</th><th>%</th></tr>' + L.slice(0, 18).map(t => { const g = groupOf(p, t); return '<tr><td>' + esc(t.code || '') + '</td><td>' + esc(t.name) + '</td><td>' + esc(g && g !== t ? g.name : '') + '</td><td>' + esc(F(t._es)) + '</td><td>' + esc(F(t._ef)) + '</td><td>' + (t._ms ? 0 : t._d) + '</td><td>' + (+t.pct || 0) + '</td></tr>'; }).join('') + '</table>' + (L.length > 18 ? '<p class="mut">… และอีก ' + (L.length - 18) + ' งาน</p>' : '') +
      '<p class="mut">นำเข้าใน P6: File → Import → เลือก Primavera PM - (XML) หรือ Primavera PM - (XER) · ถ้าภาษาไทยใน XER แสดงผิด ให้ใช้แบบ XML แทน</p>';
    if (!(await K.preview('ส่งออก Primavera P6', wrap, { ok: 'บันทึกไฟล์' }))) return;
    const kind = wrap.querySelector('#p6f').value;
    const text = kind === 'xer' ? KPIO.toXER(p) : KPIO.toPMXML(p);
    const r = await K.api.save({ text, defaultName: safe(p.name) + (kind === 'xer' ? '.xer' : ' (P6).xml'), kind });
    if (r) toast('บันทึกไฟล์ P6 แล้ว');
  }

  window.KPV = Object.assign(window.KPV || {}, { dashExtra, exportP6, lookData, forecast, ldCalc, evm, matStatus, site, costs, delay });
})();
