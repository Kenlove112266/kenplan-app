/* KenPlan: Master Schedule (Gantt + S-Curve + monthly % table + manpower), Financial forecast & IPC (ใบเบิกงวดงาน),
   Variation orders, Task Board (Kanban), 2-storey house template, drag & drop of files onto the window. */
(() => {
  'use strict';
  const K = window.KPI; if (!K) return;
  const $ = s => document.querySelector(s);
  const { esc, toast, modal } = K;
  const P = () => K.P;
  const F = n => K.F(n);
  const m2 = v => (Math.round(v * 100) / 100).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const m0 = v => Math.round(v).toLocaleString('th-TH');
  const pc1 = v => (Math.round(v * 10) / 10).toFixed(1) + '%';
  const css = n => getComputedStyle(document.documentElement).getPropertyValue('--' + n).trim();

  // ================= weighting & progress curves =================
  const leaves = p => p.tasks.filter(t => !t._sum);
  const BAC = p => leaves(p).reduce((a, t) => a + K.budget(t), 0);
  function weigher(p, mode) {
    const useCost = mode !== 'dur' && BAC(p) > 0;
    return { useCost, w: t => useCost ? K.budget(t) : Math.max(1, t._d || 0) };
  }
  const frac = (d, a, b) => d < a ? 0 : d >= b ? 1 : (d - a + 1) / (b - a + 1);
  const blSpan = t => { const a = KP.dn(t.blStart), b = KP.dn(t.blFinish); return a == null || b == null ? null : [a, b]; };
  function curves(p, mode, list) {
    const L = (list || leaves(p)).filter(t => !t._sum), W = weigher(p, mode);
    let tot = 0; for (const t of L) tot += W.w(t);
    const dd = KP.dn(p.dataDate);
    // cumulative curves are pre-summed per day once (fast even for thousands of tasks and years of days)
    let lo = Infinity, hi = -Infinity;
    for (const t of L) { const sp = blSpan(t) || [t._es, t._ef]; lo = Math.min(lo, sp[0], t._es, dd); hi = Math.max(hi, sp[1], t._ef, dd); }
    if (!isFinite(lo)) { lo = dd; hi = dd; }
    const n = hi - lo + 2, B = new Float64Array(n), Pl = new Float64Array(n), Fo = new Float64Array(n); let foConst = 0;
    const spread = (A, a, b, w) => { if (b < a) b = a; const inc = w / (b - a + 1); for (let d = a; d <= b; d++) A[d - lo] += inc; };
    for (const t of L) {
      const w = W.w(t); if (!w) continue; const sp = blSpan(t) || [t._es, t._ef];
      spread(B, sp[0], sp[1], w); spread(Pl, t._es, t._ef, w);
      const pc = Math.min(1, (+t.pct || 0) / 100); foConst += w * pc;
      if (pc < 1) { const s0 = Math.max(t._es, dd); spread(Fo, s0, Math.max(s0, t._ef), w * (1 - pc)); }
    }
    for (let i = 1; i < n; i++) { B[i] += B[i - 1]; Pl[i] += Pl[i - 1]; Fo[i] += Fo[i - 1]; }
    const at = (A, d) => d < lo ? 0 : A[Math.min(n - 1, d - lo)];
    const base = d => tot ? at(B, d) / tot * 100 : 0;
    const plan = d => tot ? at(Pl, d) / tot * 100 : 0;
    const fore = d => tot ? (foConst + at(Fo, d)) / tot * 100 : 0;
    const earned = () => { if (!tot) return 0; let s = 0; for (const t of L) s += W.w(t) * (+t.pct || 0) / 100; return s / tot * 100; };
    // forecast after the data date: done part now + remaining part spread over the current (re-planned) dates
    // actual history: snapshots (re-weighted when they hold per-task progress) + today's earned value
    const act = [[p._r.start - 1, 0]];
    for (const sn of (p.snapshots || [])) {
      const d = KP.dn(sn.date); if (d == null || d >= dd) continue;
      // without per-task detail: keep the snapshot's actual/plan ratio, applied to this weighting's baseline
      let v = +sn.plan > 0 ? base(d) * sn.pct / sn.plan : sn.pct;
      if (sn.tasks && Object.keys(sn.tasks).length && tot) { let s = 0; for (const t of L) { const x = sn.tasks[t.uid]; s += W.w(t) * ((x ? +x[0] : 0) || 0) / 100; } v = s / tot * 100; }
      act.push([d, v]);
    }
    act.push([dd, earned()]);
    act.sort((a, b) => a[0] - b[0]);
    const actualAt = d => { if (d > dd) return null; let prev = act[0]; for (const q of act) { if (q[0] >= d) { if (q[0] === prev[0]) return q[1]; return prev[1] + (q[1] - prev[1]) * (d - prev[0]) / (q[0] - prev[0]); } prev = q; } return prev[1]; };
    return { tot, useCost: W.useCost, w: W.w, base, plan, earned, fore, act, actualAt, dd };
  }
  function monthsOf(a, b) {
    const out = []; let { y, m } = KP.parts(a);
    for (;;) { const s = KP.dn(y + '-' + String(m + 1).padStart(2, '0') + '-01'); if (s > b) break; m++; if (m > 11) { m = 0; y++; } const e = KP.dn(y + '-' + String(m + 1).padStart(2, '0') + '-01') - 1; out.push({ s, e, y: KP.parts(s).y, m: KP.parts(s).m }); }
    return out;
  }

  // ================= finance model =================
  function fin(p) {
    p.fin = p.fin || {};
    const f = p.fin;
    if (f.contract == null) f.contract = Math.round(BAC(p));
    if (f.vat == null) f.vat = 7; if (f.wht == null) f.wht = 3; if (f.ret == null) f.ret = 5; if (f.adv == null) f.adv = 0;
    f.vos = f.vos || []; f.ipcs = f.ipcs || [];
    return f;
  }
  const voTo = (f, date) => f.vos.filter(v => v.status === 'อนุมัติ' && (!date || !v.date || v.date <= date)).reduce((a, v) => a + (+v.amount || 0), 0);
  function ipcCalc(p) {
    const f = fin(p); let prevNet = 0, prevGross = 0;
    return f.ipcs.slice().sort((a, b) => (a.date || '').localeCompare(b.date || '')).map((c, k) => {
      const revised = (+f.contract || 0) + voTo(f, c.date);
      const gross = revised * (+c.pct || 0) / 100;
      const ret = gross * (+f.ret || 0) / 100;
      const adv = (+f.contract || 0) * (+f.adv || 0) / 100 * Math.min(1, (+c.pct || 0) / 100);
      const net = gross - ret - adv;
      const thisAmt = net - prevNet, thisGross = gross - prevGross;
      const vat = thisAmt * (+f.vat || 0) / 100, wht = thisAmt * (+f.wht || 0) / 100;
      const r = { c, no: k + 1, revised, gross, ret, adv, net, thisGross, thisAmt, vat, wht, pay: thisAmt + vat - wht, prevNet };
      prevNet = net; prevGross = gross; return r;
    });
  }

  // ================= Master Schedule =================
  const MS = () => { const U = K.UI; U.ms = Object.assign({ q: 'all', lvl: 0, curve: 1, table: 1, man: 0, status: 1, bl: 1, scale: 'w', weight: 'cost', cut: '', target: '' }, U.ms || {}); return U.ms; };
  function msRows(p, o) {
    const dd = KP.dn(p.dataDate), cut = KP.dn(o.cut) || dd;
    const late = t => !t._sum && +t.pct < 100 && (() => { const b = blSpan(t); return (b && (b[1] < cut || t._ef > b[1])) || t._ef < cut; })();
    const pass = t => o.q === 'crit' ? t._crit : o.q === 'late' ? late(t) : o.q === 'open' ? +t.pct < 100 : o.q === 'ms' ? t._ms : true;
    const out = []; const T = p.tasks;
    for (let i = 0; i < T.length; i++) {
      const t = T[i]; if (o.lvl && t.level > o.lvl) continue;
      if (t._sum) { const e = KP.descEnd(p, i); let any = o.q === 'all'; for (let j = i + 1; j < e && !any; j++) if (!T[j]._sum && pass(T[j])) any = true; if (any) out.push(i); }
      else if (pass(t)) out.push(i);
    }
    return { rows: out, late };
  }
  function buildMaster(o, Wavail, print, vis) { // vis = {r0, r1}: on screen only the rows near the view are drawn
    const p = P(), T = p.tasks; const cv = curves(p, o.weight);
    const { rows, late } = msRows(p, o);
    const dd = cv.dd, cut = KP.dn(o.cut) || dd, today = KP.todayDn();
    let target = KP.dn(o.target); if (target == null) { let b = null; for (const t of leaves(p)) { const s = blSpan(t); if (s) b = Math.max(b == null ? -1e9 : b, s[1]); } target = KP.dn(p.deadline) != null ? KP.dn(p.deadline) : b; }
    let a = p._r.start, b = p._r.finish; for (const t of leaves(p)) { const s = blSpan(t); if (s) { a = Math.min(a, s[0]); b = Math.max(b, s[1]); } } if (target != null) b = Math.max(b, target);
    a = KP.parts(a).d > 1 ? KP.dn(KP.ds(a).slice(0, 8) + '01') : a; b += 10;
    const days = b - a + 1;
    const pal = print ? { bg: '#ffffff', panel: '#f8fafc', panel2: '#eef2f7', ink: '#1b2438', ink2: '#475569', ink3: '#94a3b8', line: '#e2e8f0', bar: '#3b82f6', crit: '#e11d48', ms: '#7c3aed', head: '#1e3a8a' }
      : { bg: css('bg'), panel: css('panel'), panel2: css('panel2'), ink: css('ink'), ink2: css('ink2'), ink3: css('ink3'), line: css('line'), bar: css('bar'), crit: css('crit'), ms: css('ms'), head: css('panel2') };
    const fs = 11, rh = 22, cols = [['#', 34], ['ชื่องาน', 250], ['ระยะ', 44], ['เริ่ม', 78], ['เสร็จ', 78]];
    const tw = cols.reduce((s, c) => s + c[1], 0);
    let px = o.scale === 'm' ? 1.7 : 5.5; if (o.scale === 'fit' || (Wavail && tw + days * px < Wavail - 60)) px = Math.max(o.scale === 'fit' ? .6 : px, (Wavail - tw - 60) / days);
    const X = d => tw + (d - a) * px, cw = days * px, W = Math.ceil(tw + cw + 52);
    const hh = 46, bodyH = Math.max(rows.length * rh, 160), manH = o.man ? 120 : 0;
    const ms = monthsOf(a, b);
    const trows = o.table ? [['% Baseline (สะสม)', '#f59e0b'], ['% Plan (สะสม)', '#3b82f6'], ['% Actual (สะสม)', '#22c55e']].concat(cv.useCost ? [['Forecast (สะสม) บาท', '#a855f7'], ['เบิกจ่ายแล้ว (สะสม) บาท', '#0d9488']] : []) : [];
    const tabH = o.table ? 22 + trows.length * 20 : 0;
    const y0 = hh, yMan = y0 + bodyH, yTab = yMan + manH, H = yTab + tabH + 6;
    const f1 = v => Math.round(v * 10) / 10;
    const out = [];
    out.push('<svg class="pv" xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" font-family="KP Inter, KP Thai, sans-serif" font-size="' + fs + '" style="background:' + pal.bg + ';display:block">');
    // header
    out.push('<rect width="' + W + '" height="' + hh + '" fill="' + pal.head + '"/>');
    const hc = print ? '#ffffff' : pal.ink;
    let cx = 0; for (const [n, w] of cols) { out.push('<text x="' + (cx + 6) + '" y="' + (hh - 10) + '" fill="' + hc + '" font-weight="700">' + n + '</text>'); cx += w; }
    for (const q of ms) { const x1 = Math.max(tw, X(q.s)), x2 = X(q.e + 1); out.push('<line x1="' + x1 + '" y1="0" x2="' + x1 + '" y2="' + (yTab + tabH) + '" stroke="' + pal.line + '"/>'); if (x2 - x1 > 30) out.push('<text x="' + (x1 + 5) + '" y="16" fill="' + hc + '" font-weight="700">' + KP.TH_M[q.m] + ' ' + String(q.y + (/-be$/.test(K.UI.dfmt || '') ? 543 : 0)).slice(2) + '</text>'); }
    if (px >= 3) for (let d = a; d <= b; d++) { if (KP.wd(d) !== 1) continue; out.push('<text x="' + (X(d) + 2) + '" y="' + (hh - 8) + '" fill="' + hc + '" opacity=".75" font-size="' + (fs - 1.5) + '">' + KP.parts(d).d + '</text>'); }
    // rows
    const wbs = K.wbsNo;
    const G = ['#2563eb', '#7c3aed', '#0d9488', '#ea580c', '#db2777', '#16a34a', '#0891b2', '#ca8a04'];
    let gi = -1;
    rows.forEach((i, r) => {
      const t = T[i], y = y0 + r * rh;
      if (t.level === 1 && t._sum) gi++;
      if (vis && (r < vis.r0 || r >= vis.r1)) return;
      if (t._sum) out.push('<rect x="0" y="' + y + '" width="' + W + '" height="' + rh + '" fill="' + G[(gi + 8) % 8] + '" opacity="' + (print ? .08 : .10) + '"/>');
      else if (r % 2) out.push('<rect x="0" y="' + y + '" width="' + tw + '" height="' + rh + '" fill="' + pal.panel2 + '" opacity=".5"/>');
      const ty = y + rh / 2 + 4, ink = t._crit && !t._sum ? pal.crit : pal.ink;
      out.push('<text x="6" y="' + ty + '" fill="' + pal.ink3 + '" font-size="' + (fs - 1) + '">' + esc(wbs[t.uid] || '') + '</text>');
      const nm = (t.name || ''); const maxc = Math.floor((250 - 10 - (t.level - 1) * 12) / (fs * .58));
      out.push('<text x="' + (34 + 4 + (t.level - 1) * 12) + '" y="' + ty + '" fill="' + ink + '"' + (t._sum ? ' font-weight="700"' : '') + '>' + esc(nm.length > maxc ? nm.slice(0, maxc - 1) + '…' : nm) + '</text>');
      out.push('<text x="' + (284 + 40) + '" y="' + ty + '" fill="' + pal.ink2 + '" text-anchor="end">' + (t._ms ? 0 : t._d) + '</text>');
      out.push('<text x="' + (330 + 2) + '" y="' + ty + '" fill="' + pal.ink2 + '" font-size="' + (fs - 1) + '">' + esc(F(t._es)) + '</text><text x="' + (408 + 2) + '" y="' + ty + '" fill="' + pal.ink2 + '" font-size="' + (fs - 1) + '">' + esc(F(t._ef)) + '</text>');
      // bars
      const x1 = X(t._es), x2 = Math.max(x1 + 2, X(t._ef + 1)), by = y + 5, bh = rh - 10;
      const tip = ''; // hover text comes from one listener on the view (keeps the drawing small for big plans)
      if (o.bl && !t._sum && !t._ms) { const s = blSpan(t); if (s) out.push('<rect x="' + X(s[0]) + '" y="' + (by + bh + 1) + '" width="' + Math.max(2, X(s[1] + 1) - X(s[0])) + '" height="2.5" fill="#f59e0b" opacity=".85"/>'); }
      if (t._sum) { const c = G[(gi + 8) % 8]; out.push('<g>' + tip + '<rect x="' + x1 + '" y="' + (by + 2) + '" width="' + (x2 - x1) + '" height="4" fill="' + c + '"/><path d="M' + x1 + ' ' + (by + 2) + 'v9l5-5zM' + x2 + ' ' + (by + 2) + 'v9l-5-5z" fill="' + c + '"/></g>'); }
      else if (t._ms) { const cxm = x1, cy = y + rh / 2, s = 6; out.push('<g>' + tip + '<path d="M' + cxm + ' ' + (cy - s) + 'l' + s + ' ' + s + 'l-' + s + ' ' + s + 'l-' + s + '-' + s + 'z" fill="' + (+t.pct >= 100 ? '#64748b' : t._crit ? pal.crit : pal.ms) + '"/><text x="' + (cxm + 9) + '" y="' + (cy + 4) + '" fill="' + pal.ink2 + '" font-size="' + (fs - 1.5) + '">' + esc(F(t._es)) + '</text></g>'); }
      else {
        let c = pal.bar;
        if (o.status) c = +t.pct >= 100 ? '#22c55e' : late(t) ? '#ef4444' : +t.pct > 0 ? '#3b82f6' : '#93c5fd';
        else if (t._crit) c = pal.crit;
        out.push('<g>' + tip + '<rect x="' + x1 + '" y="' + by + '" width="' + (x2 - x1) + '" height="' + bh + '" rx="2.5" fill="' + c + '" opacity="' + (+t.pct >= 100 && !o.status ? .55 : .92) + '"' + (t._crit && o.status ? ' stroke="' + pal.crit + '" stroke-width="1.4"' : '') + '/>');
        if (+t.pct > 0 && +t.pct < 100) out.push('<rect x="' + x1 + '" y="' + (by + bh / 2 - 1.5) + '" width="' + ((x2 - x1) * t.pct / 100) + '" height="3" fill="#0f172a" opacity=".55"/>');
        out.push('</g>');
      }
    });
    out.push('<line x1="' + tw + '" y1="0" x2="' + tw + '" y2="' + (yTab + tabH) + '" stroke="' + pal.ink3 + '" opacity=".6"/>');
    // S-curves over the bar area
    if (o.curve) {
      const top = y0 + 10, bot = y0 + bodyH - 10, Y = v => bot - (bot - top) * Math.max(0, Math.min(100, v)) / 100;
      for (let v = 0; v <= 100; v += 25) out.push('<text x="' + (tw + cw + 6) + '" y="' + (Y(v) + 4) + '" fill="' + pal.ink3 + '" font-size="' + (fs - 1.5) + '">' + v + '%</text><line x1="' + tw + '" x2="' + (tw + cw) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="' + pal.ink3 + '" stroke-dasharray="1 5" opacity=".5"/>');
      const step = Math.max(1, Math.round(3 / px));
      const path = (fn, d0, d1) => { let s = ''; for (let d = d0; d <= d1; d += step) { const v = fn(d); if (v == null) continue; s += (s ? 'L' : 'M') + X(d + 1).toFixed(1) + ' ' + Y(v).toFixed(1); } const v = fn(d1); if (v != null) s += 'L' + X(d1 + 1).toFixed(1) + ' ' + Y(v).toFixed(1); return s; };
      out.push('<path d="' + path(cv.base, a, b) + '" fill="none" stroke="#f59e0b" stroke-width="2" stroke-dasharray="6 4"/>');
      out.push('<path d="' + path(cv.plan, a, b) + '" fill="none" stroke="#3b82f6" stroke-width="2.2"/>');
      out.push('<path d="' + path(cv.fore, dd, b) + '" fill="none" stroke="#a855f7" stroke-width="1.8" stroke-dasharray="3 3"/>');
      let ap = ''; for (const [d, v] of cv.act) ap += (ap ? 'L' : 'M') + X(d + 1).toFixed(1) + ' ' + Y(v).toFixed(1);
      out.push('<path d="' + ap + '" fill="none" stroke="#22c55e" stroke-width="2.6"/>');
      for (const [d, v] of cv.act.slice(1)) out.push('<circle cx="' + X(d + 1) + '" cy="' + Y(v) + '" r="3.4" fill="#22c55e" stroke="' + pal.bg + '" stroke-width="1.2"><title>จริง ' + F(d) + ': ' + pc1(v) + '</title></circle>');
      // labels at month ends
      for (const q of ms) {
        const x = X(q.e + 1); if (X(q.e + 1) - X(q.s) < 44 || q.e > b) continue;
        const vb = cv.base(q.e), vp = cv.plan(q.e), va = cv.actualAt(q.e);
        out.push('<circle cx="' + x + '" cy="' + Y(vb) + '" r="2.6" fill="#f59e0b"/><text x="' + (x - 3) + '" y="' + (Y(vb) + 13) + '" fill="#d97706" font-size="' + (fs - 2) + '" text-anchor="end">' + f1(vb) + '%</text>');
        out.push('<circle cx="' + x + '" cy="' + Y(vp) + '" r="2.6" fill="#3b82f6"/><text x="' + (x - 3) + '" y="' + (Y(vp) - 5) + '" fill="#3b82f6" font-size="' + (fs - 2) + '" text-anchor="end">' + f1(vp) + '%</text>');
        if (va != null) out.push('<text x="' + (x + 3) + '" y="' + (Y(va) + 13) + '" fill="#16a34a" font-size="' + (fs - 2) + '" font-weight="700">' + f1(va) + '%</text>');
      }
      // legend
      const lg = [['#f59e0b', 'Baseline', '6 4'], ['#3b82f6', 'Plan (แผนปัจจุบัน)', ''], ['#22c55e', 'Actual (จริง)', ''], ['#a855f7', 'Forecast', '3 3']];
      let lx = tw + 10; out.push('<rect x="' + (tw + 4) + '" y="' + (y0 + 4) + '" width="' + (lg.length * 128 + 10) + '" height="20" rx="4" fill="' + pal.panel + '" opacity=".88"/>');
      for (const [c, t, da] of lg) { out.push('<line x1="' + lx + '" x2="' + (lx + 22) + '" y1="' + (y0 + 14) + '" y2="' + (y0 + 14) + '" stroke="' + c + '" stroke-width="2.4"' + (da ? ' stroke-dasharray="' + da + '"' : '') + '/><text x="' + (lx + 27) + '" y="' + (y0 + 18) + '" fill="' + pal.ink2 + '" font-size="' + (fs - 1) + '">' + t + '</text>'); lx += 128; }
    }
    // manpower histogram (weekly average of labour on site)
    if (o.man) {
      const labor = new Set((p.resources || []).filter(r => r.type !== 'material' && r.type !== 'cost').map(r => r.uid));
      const per = new Float64Array(days);
      for (const t of leaves(p)) { const u = (t.res || []).filter(x => labor.has(x.r)).reduce((s, x) => s + (+x.units || 0), 0); if (!u) continue; for (let d = Math.max(a, t._es); d < Math.min(b + 1, t._ef); d++) per[d - a] += u; }
      const wk = []; for (let d = a; d <= b; d += 7) { let s = 0, n = 0; for (let k = 0; k < 7 && d + k <= b; k++) { s += per[d + k - a]; n++; } wk.push([d, s / Math.max(1, n) * 7 / 6]); }
      const mx = Math.max(1, ...wk.map(x => x[1])), top = yMan + 22, hb = manH - 30;
      out.push('<rect x="0" y="' + yMan + '" width="' + W + '" height="' + manH + '" fill="' + pal.panel2 + '" opacity=".55"/><text x="8" y="' + (yMan + 16) + '" fill="' + pal.ink + '" font-weight="700">Manpower (คน/วัน เฉลี่ยรายสัปดาห์)</text><text x="8" y="' + (yMan + 32) + '" fill="' + pal.ink3 + '" font-size="' + (fs - 1) + '">สูงสุด ' + Math.round(mx) + ' คน</text>');
      for (const [d, v] of wk) { const h = hb * v / mx, x = X(d); if (v <= 0) continue; out.push('<rect x="' + (x + 1) + '" y="' + (top + hb - h) + '" width="' + Math.max(1, 7 * px - 2) + '" height="' + h + '" fill="#0ea5e9" opacity=".8"><title>สัปดาห์ ' + F(d) + ': ' + Math.round(v) + ' คน</title></rect>'); if (7 * px > 18) out.push('<text x="' + (x + 7 * px / 2) + '" y="' + (top + hb - h - 3) + '" fill="' + pal.ink2 + '" font-size="' + (fs - 2.5) + '" text-anchor="middle">' + Math.round(v) + '</text>'); }
    }
    // monthly cumulative table
    if (o.table) {
      const ipc = ipcCalc(p), f = fin(p);
      out.push('<rect x="0" y="' + yTab + '" width="' + W + '" height="' + tabH + '" fill="' + pal.panel + '"/><rect x="0" y="' + yTab + '" width="' + W + '" height="22" fill="' + pal.panel2 + '"/>');
      out.push('<text x="8" y="' + (yTab + 15) + '" fill="' + pal.ink + '" font-weight="700">เดือนของโครงการ</text>');
      trows.forEach(([n, c], k) => { const y = yTab + 22 + k * 20; out.push('<rect x="0" y="' + y + '" width="4" height="20" fill="' + c + '"/><text x="10" y="' + (y + 14) + '" fill="' + pal.ink2 + '">' + n + '</text><line x1="0" x2="' + W + '" y1="' + (y + 20) + '" y2="' + (y + 20) + '" stroke="' + pal.line + '"/>'); });
      ms.forEach((q, k) => {
        const x1 = Math.max(tw, X(q.s)), x2 = Math.min(tw + cw, X(q.e + 1)), w = x2 - x1, cx2 = x1 + w / 2; if (w < 24) return;
        const e = Math.min(q.e, b); const small = w < 60;
        out.push('<text x="' + cx2 + '" y="' + (yTab + 15) + '" fill="' + pal.ink + '" text-anchor="middle" font-weight="700">M' + (k + 1) + '</text>');
        const va = cv.actualAt(e);
        const cash = ipc.filter(r => KP.dn(r.c.date) <= e).reduce((s, r) => s + r.pay, 0);
        const vals = [f1(cv.base(e)) + '%', f1(cv.plan(e)) + '%', va == null ? '-' : f1(va) + '%'].concat(cv.useCost ? [m0((e <= dd ? (va || 0) : cv.fore(e)) / 100 * cv.tot), cash ? m0(cash) : '-'] : []);
        vals.forEach((v, j) => out.push('<text x="' + cx2 + '" y="' + (yTab + 22 + j * 20 + 14) + '" fill="' + pal.ink + '" text-anchor="middle" font-size="' + (small && j > 2 ? fs - 2.5 : fs - 1) + '">' + v + '</text>'));
      });
    }
    // Today / Cut-off / Target lines with tags
    const vline = (d, c, lab, dash, low) => { if (d == null || d < a || d > b) return; const x = X(d); out.push('<line x1="' + x + '" x2="' + x + '" y1="' + hh + '" y2="' + (yTab + tabH) + '" stroke="' + c + '" stroke-width="1.6"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>'); const tw2 = lab.length * 6.6 + 10, ty0 = low ? hh + 2 : hh - 13; out.push('<rect x="' + (x - tw2 / 2) + '" y="' + ty0 + '" width="' + tw2 + '" height="14" rx="3" fill="' + c + '"/><text x="' + x + '" y="' + (ty0 + 10) + '" fill="#fff" font-size="' + (fs - 2) + '" text-anchor="middle" font-weight="700">' + lab + '</text>'); };
    vline(today, '#f97316', 'วันนี้', '3 3', 1);
    vline(cut, '#2563eb', 'Cut-off', '6 3');
    vline(target, '#dc2626', 'Target', '');
    out.push('</svg>');
    return { svg: out.join(''), W, H, rows: rows.length, cv };
  }
  K.EXT.master = function () {
    const p = P(), o = MS(), OV = K.OV;
    const chip = (k, t, on, attr) => '<button class="pdchip' + (on ? ' on' : '') + (attr === 'data-q' ? ' rad' : '') + '" ' + attr + '="' + k + '" style="--c:var(--acc)"><i></i>' + t + '</button>';
    const Q = [['all', 'ทั้งหมด'], ['crit', 'วิกฤต'], ['late', 'ล่าช้า'], ['open', 'ยังไม่เสร็จ'], ['ms', 'Milestone']];
    const TG = [['curve', 'S-Curve'], ['table', 'ตาราง % รายเดือน'], ['man', 'Manpower'], ['status', 'สีตามสถานะ'], ['bl', 'แถบ Baseline']];
    const cv = curves(p, o.weight);
    OV.innerHTML = '<div class="vh"><div><h2>Master Schedule</h2><p>Gantt + S-Curve + ตาราง % สะสมรายเดือน ในหน้าเดียว · ' + (cv.useCost ? 'ถ่วงน้ำหนักด้วยมูลค่างาน (BOQ/งบประมาณ)' : 'ถ่วงน้ำหนักด้วยระยะเวลา (ยังไม่มีมูลค่างาน)') + '</p></div><div class="act"><button class="btn" id="msPng">PNG</button><button class="btn pri" id="msPdf">' + K.ic('print') + 'PDF</button></div></div>' +
      '<div class="msbar"><div class="pdchips">' + Q.map(([k, t]) => chip(k, t, o.q === k, 'data-q')).join('') + '</div><span class="sep"></span><div class="pdchips">' + TG.map(([k, t]) => chip(k, t, o[k], 'data-g')).join('') + '</div></div>' +
      '<div class="msbar2"><label>WBS<select id="msLvl"><option value="0">ทั้งหมด</option><option value="1">ระดับ 1</option><option value="2">ระดับ 1–2</option><option value="3">ระดับ 1–3</option></select></label>' +
      '<label>มาตราส่วน<select id="msScale"><option value="w">สัปดาห์</option><option value="m">เดือน</option><option value="fit">พอดีจอ</option></select></label>' +
      '<label>น้ำหนัก<select id="msW"><option value="cost">มูลค่างาน</option><option value="dur">ระยะเวลา</option></select></label>' +
      '<label>Cut-off<input type="date" id="msCut" value="' + (o.cut || p.dataDate) + '"></label><label>Target<input type="date" id="msTgt" value="' + esc(o.target || '') + '"></label>' +
      '<span class="mut" id="msSum"></span></div><div class="mswrap" id="msWrap"></div>';
    const wrap = $('#msWrap');
    $('#msLvl').value = o.lvl; $('#msScale').value = o.scale; $('#msW').value = o.weight;
    let vis = null;
    const draw = () => {
      const top = wrap.scrollTop, left = wrap.scrollLeft, first = Math.max(0, Math.floor((top - 46) / 22));
      vis = { r0: Math.max(0, first - 80), r1: first + Math.ceil(wrap.clientHeight / 22) + 80 };
      const r = buildMaster(o, wrap.clientWidth - 4, false, vis);
      wrap.innerHTML = r.svg; wrap.scrollTop = top; wrap.scrollLeft = left;
      const c = r.cv, dd = c.dd;
      $('#msSum').innerHTML = 'ณ ' + esc(F(KP.dn(o.cut) || dd)) + ' · แผน (Baseline) <b style="color:#f59e0b">' + pc1(c.base(KP.dn(o.cut) || dd)) + '</b> · จริง <b style="color:#22c55e">' + pc1(c.earned()) + '</b> · ' + r.rows + ' แถว';
    };
    const save = () => { K.saveUI(); draw(); };
    OV.querySelector('.msbar').onclick = e => { const b = e.target.closest('[data-q],[data-g]'); if (!b) return; if (b.dataset.q) o.q = b.dataset.q; else o[b.dataset.g] = o[b.dataset.g] ? 0 : 1; K.EXT.master(); K.saveUI(); };
    $('#msLvl').onchange = e => { o.lvl = +e.target.value; save(); };
    $('#msScale').onchange = e => { o.scale = e.target.value; save(); };
    $('#msW').onchange = e => { o.weight = e.target.value; K.EXT.master(); K.saveUI(); };
    $('#msCut').onchange = e => { o.cut = e.target.value === p.dataDate ? '' : e.target.value; save(); };
    $('#msTgt').onchange = e => { o.target = e.target.value; save(); };
    let rq = 0; wrap.onscroll = () => { const first = Math.floor((wrap.scrollTop - 46) / 22), last = first + Math.ceil(wrap.clientHeight / 22); if (vis && (first < vis.r0 + 20 && vis.r0 > 0 || last > vis.r1 - 20)) { cancelAnimationFrame(rq); rq = requestAnimationFrame(draw); } };
    const rowsC = msRows(p, o).rows;
    wrap.onmousemove = e => { const svg = wrap.querySelector('svg'); if (!svg) return; const rr = svg.getBoundingClientRect(); const rows = rowsC; const t = p.tasks[rows[Math.floor((e.clientY - rr.top - 46) / 22)]]; const s = t ? (t.code ? t.code + ' ' : '') + t.name + ' · ' + F(t._es) + ' – ' + F(t._ef) + ' · ' + (+t.pct || 0) + '%' : ''; if (wrap.title !== s) wrap.title = s; };
    wrap.ondblclick = e => { const svg = wrap.querySelector('svg'); if (!svg) return; const rr = svg.getBoundingClientRect(); const y = e.clientY - rr.top - 46; const { rows } = msRows(p, o); const i = rows[Math.floor(y / 22)]; if (i != null) { K.go('act'); K.selectTask(p.tasks[i].uid); } };
    draw();
    $('#msPdf').onclick = () => masterPDF();
    $('#msPng').onclick = () => masterPNG();
  };
  async function masterPDF() {
    const p = P(), o = MS();
    const r = await modal('ส่งออก Master Schedule เป็น PDF', '<div class="form" style="grid-template-columns:1fr 1fr"><label>ขนาดกระดาษ<select name="paper"><option>A3</option><option>A4</option><option>A2</option><option>A1</option></select></label><label>แนวกระดาษ<select name="o"><option value="l">แนวนอน</option><option value="p">แนวตั้ง</option></select></label></div><p class="mut">ย่อ/ขยายให้พอดี 1 หน้า (ตัวหนังสือยังเป็นข้อความ แก้ไขและค้นหาได้)</p>', [{ t: 'ยกเลิก' }, { t: 'ถัดไป', v: 'form', pri: 1 }]);
    if (!r) return;
    const S = { A4: [297, 210], A3: [420, 297], A2: [594, 420], A1: [841, 594] }[r.paper], land = r.o === 'l';
    const pw = Math.round((land ? S[0] : S[1]) * 3.78), ph = Math.round((land ? S[1] : S[0]) * 3.78);
    const b = buildMaster(Object.assign({}, o, o.scale === 'fit' ? {} : {}), pw - 60, true);
    const head = '<div style="display:flex;align-items:center;gap:14px;background:linear-gradient(90deg,#1e3a8a,#2563eb,#7c3aed);color:#fff;padding:10px 16px;border-radius:6px;margin-bottom:8px;font-family:KP Inter,KP Thai,sans-serif"><b style="font-size:17px">' + esc(p.name) + '</b><span style="opacity:.9">Master Schedule · Cut-off ' + esc(F(KP.dn(o.cut) || KP.dn(p.dataDate))) + '</span><span style="flex:1"></span><span style="opacity:.85;font-size:12px">KenPlan · พิมพ์ ' + esc(F(KP.todayDn())) + '</span></div>';
    const page = (w, h) => '<div class="pp" style="width:' + w + 'px;height:' + h + 'px;padding:22px;box-sizing:border-box;background:#fff;overflow:hidden">' + head + '<div style="width:100%;height:calc(100% - 52px)"><svg class="pv" viewBox="0 0 ' + b.W + ' ' + b.H + '" width="100%" height="100%" preserveAspectRatio="xMidYMin meet">' + b.svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '') + '</svg></div></div>';
    if (!(await K.preview('ตัวอย่าง PDF Master Schedule', page(pw, ph), { paper: true, zoom: pw, ok: 'บันทึก PDF', info: r.paper + ' ' + (land ? 'แนวนอน' : 'แนวตั้ง') + ' · 1 หน้า' }))) return;
    $('#printArea').innerHTML = '<style>@page{size:' + r.paper + ' ' + (land ? 'landscape' : 'portrait') + ';margin:0}</style>' + page(pw, ph);
    document.body.classList.add('printing'); await new Promise(x => setTimeout(x, 100));
    try { const ok = await K.api.pdf((p.name + ' - Master Schedule').replace(/[\\/:*?"<>|]/g, '') + '.pdf', { pageSize: r.paper, landscape: land }); if (ok) toast('บันทึก PDF แล้ว'); }
    finally { document.body.classList.remove('printing'); $('#printArea').innerHTML = ''; }
  }
  async function masterPNG() {
    const p = P(), b = buildMaster(MS(), 0, true), sc = 2;
    const img = new Image(); const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(b.svg);
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
    const c = document.createElement('canvas'); c.width = b.W * sc; c.height = b.H * sc; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.scale(sc, sc); g.drawImage(img, 0, 0);
    const data = c.toDataURL('image/png').split(',')[1];
    if (!(await K.preview('ตัวอย่างภาพ PNG', '<img src="data:image/png;base64,' + data + '" style="width:' + b.W + 'px;display:block;background:#fff">', { paper: true, zoom: b.W, ok: 'บันทึก PNG', info: b.W * sc + ' × ' + b.H * sc + ' px' }))) return;
    const r = await K.api.save({ text: 'data:image/png;base64,' + data, defaultName: (p.name + ' - Master Schedule').replace(/[\\/:*?"<>|]/g, '') + '.png', kind: 'png' }); if (r) toast('บันทึกภาพแล้ว');
  }

  // ================= Finance: forecast worksheet, IPC, VO =================
  let finTab = 'sum';
  K.EXT.fin = function () {
    const p = P(), f = fin(p), OV = K.OV, cv = curves(p, 'cost'), ipc = ipcCalc(p);
    const vo = voTo(f), revised = (+f.contract || 0) + vo;
    const last = ipc[ipc.length - 1];
    const tabs = [['sum', 'สรุป & Forecast รายเดือน'], ['ipc', 'ใบเบิกงวดงาน (IPC)'], ['vo', 'งานเพิ่ม-ลด (VO)'], ['set', 'ตั้งค่าสัญญา']];
    let body = '';
    if (finTab === 'sum') {
      const ms = monthsOf(p._r.start, Math.max(p._r.finish, ...leaves(p).map(t => (blSpan(t) || [0, 0])[1])));
      let pb = 0, pp = 0, pf = 0;
      body = '<div class="cards">' + K.card('มูลค่าสัญญา', m0(f.contract), 'บาท (ไม่รวม VAT)', 'b') + K.card('งานเพิ่ม-ลด (VO) อนุมัติ', (vo >= 0 ? '+' : '') + m0(vo), 'บาท') + K.card('มูลค่าสัญญาปรับปรุง', m0(revised), 'บาท') +
        K.card('ผลงานสะสม (จริง)', pc1(cv.earned()), m0(revised * cv.earned() / 100) + ' บาท', 'g') + K.card('เบิกแล้ว ' + ipc.length + ' งวด', m0(ipc.reduce((s, r) => s + r.pay, 0)), 'บาท (สุทธิรับจริง)') + K.card('เงินประกันผลงานถูกหัก', m0(last ? last.ret : 0), 'บาท (' + f.ret + '%)') + '</div>' +
        (cv.tot ? '' : '<div class="box"><p>ยังไม่มีมูลค่างานในแผน · ใส่ "ต้นทุน" ให้แต่ละงาน หรือ <a href="#" id="finImp">นำเข้า BOQ จาก Excel</a> เพื่อคำนวณ Forecast</p></div>') +
        '<div class="box"><h3>Financial Forecast Worksheet (มูลค่างานรายเดือน ตามงบประมาณงาน ' + m0(cv.tot) + ' บาท)</h3><div style="overflow:auto"><table class="dt fin"><tr><th>เดือน</th><th>ช่วง</th><th>Baseline เดือนนี้</th><th>Baseline สะสม</th><th>แผนปัจจุบัน เดือนนี้</th><th>แผนสะสม</th><th>Forecast สะสม</th><th>ผลงานจริงสะสม</th><th>เบิกจ่าย (สุทธิ)</th><th>เบิกจ่ายสะสม</th></tr>' +
        ms.map((q, k) => {
          const b1 = cv.base(q.e) / 100 * cv.tot, p1 = cv.plan(q.e) / 100 * cv.tot, va = cv.actualAt(q.e), fc = (q.e <= cv.dd ? (va || 0) : cv.fore(q.e)) / 100 * cv.tot;
          const cash = ipc.filter(r => { const d = KP.dn(r.c.date); return d >= q.s && d <= q.e; }).reduce((s, r) => s + r.pay, 0), cc = ipc.filter(r => KP.dn(r.c.date) <= q.e).reduce((s, r) => s + r.pay, 0);
          const row = '<tr' + (q.s <= cv.dd && cv.dd <= q.e ? ' class="now"' : '') + '><td>M' + (k + 1) + '</td><td>' + KP.TH_M[q.m] + ' ' + String(q.y).slice(2) + '</td><td>' + m0(b1 - pb) + '</td><td>' + m0(b1) + '</td><td>' + m0(p1 - pp) + '</td><td>' + m0(p1) + '</td><td>' + m0(fc) + '</td><td>' + (va == null ? '-' : m0(va / 100 * cv.tot) + ' <small class="mut">(' + pc1(va) + ')</small>') + '</td><td>' + (cash ? m0(cash) : '-') + '</td><td>' + (cc ? m0(cc) : '-') + '</td></tr>';
          pb = b1; pp = p1; pf = fc; return row;
        }).join('') + '</table></div><p class="mut">Forecast = ผลงานจริงถึง Data Date + งานที่เหลือตามวันที่ในแผนปัจจุบัน · เบิกจ่ายมาจากแท็บใบเบิกงวดงาน</p></div>';
    } else if (finTab === 'ipc') {
      body = '<div class="box"><h3 style="display:flex;gap:10px;align-items:center">ใบเบิกงวดงาน (Interim Payment Certificate)<span style="flex:1"></span><button class="btn pri" id="ipcAdd">+ เพิ่มงวด</button></h3>' +
        (ipc.length ? '<div style="overflow:auto"><table class="dt fin"><tr><th>งวด</th><th>วันที่</th><th>ผลงานสะสม</th><th>มูลค่าผลงานสะสม</th><th>หักประกันผลงาน ' + f.ret + '%</th>' + (+f.adv ? '<th>หักเงินล่วงหน้า</th>' : '') + '<th>ยอดเบิกงวดนี้</th><th>VAT ' + f.vat + '%</th><th>หัก ณ ที่จ่าย ' + f.wht + '%</th><th>รับสุทธิ</th><th></th></tr>' +
          ipc.map(r => '<tr><td>' + r.no + '</td><td>' + esc(F(KP.dn(r.c.date))) + '</td><td>' + pc1(+r.c.pct) + '</td><td>' + m2(r.gross) + '</td><td>' + m2(r.ret) + '</td>' + (+f.adv ? '<td>' + m2(r.adv) + '</td>' : '') + '<td><b>' + m2(r.thisAmt) + '</b></td><td>' + m2(r.vat) + '</td><td>' + m2(r.wht) + '</td><td><b>' + m2(r.pay) + '</b></td><td style="white-space:nowrap"><button class="btn" data-ipe="' + r.c.id + '">แก้</button> <button class="btn" data-ipp="' + r.c.id + '">' + K.ic('print') + 'ใบเบิก</button> <button class="btn" data-ipd="' + r.c.id + '">ลบ</button></td></tr>').join('') +
          '<tr style="font-weight:700"><td colspan="' + (+f.adv ? 6 : 5) + '">รวม</td><td>' + m2(ipc.reduce((s, r) => s + r.thisAmt, 0)) + '</td><td>' + m2(ipc.reduce((s, r) => s + r.vat, 0)) + '</td><td>' + m2(ipc.reduce((s, r) => s + r.wht, 0)) + '</td><td>' + m2(ipc.reduce((s, r) => s + r.pay, 0)) + '</td><td></td></tr></table></div>' : '<p class="mut">ยังไม่มีงวดเบิก · กด "+ เพิ่มงวด" โปรแกรมจะเสนอ % ผลงานสะสมจากความก้าวหน้าในแผนให้</p>') +
        '<p class="mut">ยอดเบิกงวดนี้ = มูลค่าผลงานสะสม − ประกันผลงาน − เงินล่วงหน้า (สะสม) − ที่เบิกไปแล้ว · VAT คิดจากยอดเบิก · หัก ณ ที่จ่ายคิดจากยอดก่อน VAT · มูลค่าผลงานคิดจากมูลค่าสัญญา + VO ที่อนุมัติถึงวันที่เบิก</p></div>';
    } else if (finTab === 'vo') {
      body = '<div class="box"><h3 style="display:flex;gap:10px;align-items:center">งานเพิ่ม-ลด (Variation Order)<span style="flex:1"></span><button class="btn pri" id="voAdd">+ เพิ่ม VO</button></h3>' +
        (f.vos.length ? '<table class="dt fin"><tr><th>เลขที่</th><th>วันที่</th><th>รายการ</th><th>มูลค่า (บาท)</th><th>สถานะ</th><th></th></tr>' + f.vos.map(v => '<tr><td>' + esc(v.no || '') + '</td><td>' + esc(v.date ? F(KP.dn(v.date)) : '') + '</td><td>' + esc(v.desc || '') + '</td><td class="' + (+v.amount < 0 ? 'neg' : '') + '">' + m2(+v.amount || 0) + '</td><td>' + esc(v.status) + '</td><td><button class="btn" data-voe="' + v.id + '">แก้</button> <button class="btn" data-vod="' + v.id + '">ลบ</button></td></tr>').join('') +
          '<tr style="font-weight:700"><td colspan="3">รวม VO ที่อนุมัติ</td><td>' + m2(vo) + '</td><td colspan="2"></td></tr></table>' : '<p class="mut">ยังไม่มีรายการงานเพิ่ม-ลด · ใส่มูลค่าติดลบสำหรับงานลด</p>') + '</div>';
    } else {
      body = '<div class="box" style="max-width:640px"><h3>ตั้งค่าสัญญา</h3><div class="form" style="grid-template-columns:1fr 1fr">' +
        '<label class="w2">มูลค่าสัญญา (บาท ไม่รวม VAT)<input id="fCon" type="number" step="0.01" value="' + (+f.contract || 0) + '"></label>' +
        '<label>VAT (%)<input id="fVat" type="number" step="0.01" value="' + f.vat + '"></label><label>หัก ณ ที่จ่าย (%)<input id="fWht" type="number" step="0.01" value="' + f.wht + '"></label>' +
        '<label>เงินประกันผลงาน (Retention %)<input id="fRet" type="number" step="0.01" value="' + f.ret + '"></label><label>เงินล่วงหน้า (% ของสัญญา, หักคืนตามผลงาน)<input id="fAdv" type="number" step="0.01" value="' + f.adv + '"></label>' +
        '</div><p class="mut">งบประมาณรวมของงานในแผนตอนนี้ ' + m0(BAC(p)) + ' บาท · <a href="#" id="fUseBac">ใช้ค่านี้เป็นมูลค่าสัญญา</a></p><button class="btn pri" id="fSave">บันทึก</button></div>';
    }
    OV.innerHTML = '<div class="vh"><div><h2>การเงิน / เบิกงวดงาน</h2><p>Forecast รายเดือน · ใบเบิกงวด (IPC) คิด VAT ' + f.vat + '% / หัก ณ ที่จ่าย ' + f.wht + '% / ประกันผลงาน ' + f.ret + '% · งานเพิ่ม-ลด (VO)</p></div><div class="act"><button class="btn" id="finXls">Excel</button></div></div>' +
      '<div style="display:flex;gap:6px;margin-bottom:12px;flex-wrap:wrap">' + tabs.map(([k, t]) => '<button class="btn' + (k === finTab ? ' pri' : '') + '" data-ft="' + k + '">' + t + '</button>').join('') + '</div>' + body;
    OV.querySelectorAll('[data-ft]').forEach(b => b.onclick = () => { finTab = b.dataset.ft; K.EXT.fin(); });
    const on = (id, fn) => { const e = $(id); if (e) e.onclick = ev => { ev.preventDefault(); fn(); }; };
    on('#finImp', () => KPV.importDialog());
    on('#ipcAdd', () => ipcEdit());
    on('#voAdd', () => voEdit());
    on('#finXls', () => finExcel());
    on('#fUseBac', () => { $('#fCon').value = Math.round(BAC(p)); });
    on('#fSave', () => { K.change(() => { f.contract = +$('#fCon').value || 0; f.vat = +$('#fVat').value || 0; f.wht = +$('#fWht').value || 0; f.ret = +$('#fRet').value || 0; f.adv = +$('#fAdv').value || 0; }); toast('บันทึกการตั้งค่าสัญญาแล้ว'); });
    OV.onclick = e => {
      const b = e.target.closest('[data-ipe],[data-ipd],[data-ipp],[data-voe],[data-vod]'); if (!b) return;
      if (b.dataset.ipe) ipcEdit(f.ipcs.find(x => x.id === +b.dataset.ipe));
      if (b.dataset.ipp) ipcPrint(+b.dataset.ipp);
      if (b.dataset.voe) voEdit(f.vos.find(x => x.id === +b.dataset.voe));
      if (b.dataset.ipd) K.confirmBox('ลบงวดเบิก', 'ลบงวดเบิกนี้ใช่หรือไม่?').then(ok => ok && K.change(() => { f.ipcs = f.ipcs.filter(x => x.id !== +b.dataset.ipd); }));
      if (b.dataset.vod) K.confirmBox('ลบ VO', 'ลบรายการ VO นี้ใช่หรือไม่?').then(ok => ok && K.change(() => { f.vos = f.vos.filter(x => x.id !== +b.dataset.vod); }));
    };
  };
  const nid = arr => arr.reduce((m, x) => Math.max(m, x.id || 0), 0) + 1;
  async function ipcEdit(c) {
    const p = P(), f = fin(p), cv = curves(p, 'cost');
    const sug = Math.round(cv.earned() * 100) / 100;
    const v = await modal(c ? 'แก้ไขงวดเบิก' : 'เพิ่มงวดเบิก', '<div class="form" style="grid-template-columns:1fr 1fr"><label>วันที่เบิก<input type="date" name="date" value="' + esc(c ? c.date : p.dataDate) + '"></label><label>ผลงานสะสม (%)<input type="number" step="0.01" name="pct" value="' + (c ? c.pct : sug) + '"></label><label class="w2">หมายเหตุ<input name="note" value="' + esc(c ? c.note || '' : '') + '"></label></div><p class="mut">ผลงานจริงตามแผน ณ Data Date = <b>' + sug + '%</b> (ถ่วงน้ำหนักด้วยมูลค่างาน)</p>', [{ t: 'ยกเลิก' }, { t: 'บันทึก', v: 'form', pri: 1 }]);
    if (!v || !v.date) return;
    K.change(() => { if (c) Object.assign(c, { date: v.date, pct: Math.max(0, Math.min(100, +v.pct || 0)), note: v.note }); else f.ipcs.push({ id: nid(f.ipcs), date: v.date, pct: Math.max(0, Math.min(100, +v.pct || 0)), note: v.note }); });
  }
  async function voEdit(c) {
    const p = P(), f = fin(p);
    const v = await modal(c ? 'แก้ไข VO' : 'เพิ่มงานเพิ่ม-ลด (VO)', '<div class="form" style="grid-template-columns:1fr 1fr"><label>เลขที่<input name="no" value="' + esc(c ? c.no : 'VO-' + String(f.vos.length + 1).padStart(2, '0')) + '"></label><label>วันที่<input type="date" name="date" value="' + esc(c ? c.date || '' : p.dataDate) + '"></label><label class="w2">รายการ<input name="desc" value="' + esc(c ? c.desc : '') + '"></label><label>มูลค่า (บาท, งานลดใส่ติดลบ)<input type="number" step="0.01" name="amount" value="' + (c ? c.amount : 0) + '"></label><label>สถานะ<select name="status">' + ['อนุมัติ', 'รออนุมัติ', 'ไม่อนุมัติ'].map(s => '<option' + (c && c.status === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></label></div>', [{ t: 'ยกเลิก' }, { t: 'บันทึก', v: 'form', pri: 1 }]);
    if (!v) return;
    K.change(() => { const o = { no: v.no, date: v.date, desc: v.desc, amount: +v.amount || 0, status: v.status }; if (c) Object.assign(c, o); else f.vos.push(Object.assign({ id: nid(f.vos) }, o)); });
  }
  const thaiBaht = n => { // จำนวนเงินเป็นตัวหนังสือ
    const D = ['', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'], U = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน'];
    const rd = s => { let o = ''; const L = s.length; for (let i = 0; i < L; i++) { const d = +s[i], pos = L - i - 1; if (!d) continue; if (pos === 1 && d === 1) o += 'สิบ'; else if (pos === 1 && d === 2) o += 'ยี่สิบ'; else if (pos === 0 && d === 1 && L > 1) o += 'เอ็ด'; else o += D[d] + U[pos]; } return o; };
    const big = s => { if (s.length > 6) return big(s.slice(0, -6)) + 'ล้าน' + rd(s.slice(-6)); return rd(s); };
    n = Math.round(Math.abs(n) * 100); const b = String(Math.floor(n / 100)), st = n % 100;
    return (b === '0' ? 'ศูนย์' : big(b)) + 'บาท' + (st ? big(String(st)) + 'สตางค์' : 'ถ้วน');
  };
  async function ipcPrint(id) {
    const p = P(), f = fin(p), all = ipcCalc(p), r = all.find(x => x.c.id === id); if (!r) return;
    const br = (KPV.brand && KPV.brand()) || {};
    const row = (a, b, bold) => '<tr' + (bold ? ' style="font-weight:700;background:#eef2ff"' : '') + '><td>' + a + '</td><td style="text-align:right">' + b + '</td></tr>';
    const html = '<div style="font-family:KP Inter,KP Thai,sans-serif;color:#1b2438;font-size:13px">' +
      '<div style="display:flex;align-items:center;gap:14px;border-bottom:3px solid #1e3a8a;padding-bottom:10px;margin-bottom:14px">' + (br.logo ? '<img src="' + br.logo + '" style="height:48px">' : '') + '<div><div style="font-size:19px;font-weight:700">ใบเบิกเงินงวดงาน งวดที่ ' + r.no + '</div><div style="color:#475569">Interim Payment Certificate No. ' + r.no + '</div></div><span style="flex:1"></span><div style="text-align:right">' + esc(br.company || '') + '<br>วันที่ ' + esc(F(KP.dn(r.c.date))) + '</div></div>' +
      '<table style="width:100%;margin-bottom:12px"><tr><td style="width:150px;color:#475569">โครงการ</td><td><b>' + esc(p.name) + '</b></td></tr><tr><td style="color:#475569">มูลค่าสัญญา</td><td>' + m2(f.contract) + ' บาท (ไม่รวม VAT)</td></tr><tr><td style="color:#475569">งานเพิ่ม-ลด (อนุมัติ)</td><td>' + m2(r.revised - f.contract) + ' บาท</td></tr><tr><td style="color:#475569">มูลค่าสัญญาปรับปรุง</td><td><b>' + m2(r.revised) + '</b> บาท</td></tr><tr><td style="color:#475569">ผลงานสะสม</td><td><b>' + pc1(+r.c.pct) + '</b></td></tr></table>' +
      '<table class="ipc" style="width:100%;border-collapse:collapse">' +
      row('มูลค่าผลงานสะสมถึงงวดนี้', m2(r.gross)) + row('หัก เงินประกันผลงานสะสม (' + f.ret + '%)', '(' + m2(r.ret) + ')') + (+f.adv ? row('หัก คืนเงินล่วงหน้าสะสม (' + f.adv + '%)', '(' + m2(r.adv) + ')') : '') +
      row('ยอดสุทธิสะสม', m2(r.net)) + row('หัก ยอดที่เบิกแล้วงวดก่อน', '(' + m2(r.prevNet) + ')') + row('ยอดเบิกงวดนี้ (ก่อน VAT)', m2(r.thisAmt), 1) +
      row('บวก ภาษีมูลค่าเพิ่ม ' + f.vat + '%', m2(r.vat)) + row('รวมเป็นเงิน', m2(r.thisAmt + r.vat)) + row('หัก ภาษีหัก ณ ที่จ่าย ' + f.wht + '%', '(' + m2(r.wht) + ')') + row('ยอดชำระสุทธิงวดนี้', m2(r.pay), 1) + '</table>' +
      '<p style="margin:10px 0 0;padding:8px 10px;background:#f8fafc;border-radius:6px">(' + thaiBaht(r.pay) + ')</p>' + (r.c.note ? '<p>หมายเหตุ: ' + esc(r.c.note) + '</p>' : '') +
      '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:18px;margin-top:60px;text-align:center">' + [['ผู้รับจ้าง', ''], ['ผู้ควบคุมงาน', br.chk], ['ผู้อนุมัติ', br.appr]].map(([t, n]) => '<div><div style="border-bottom:1px dotted #64748b;height:40px"></div><div>(' + esc(n || '..............................') + ')</div><div style="color:#475569">' + t + '</div><div style="color:#475569">วันที่ ......../......../........</div></div>').join('') + '</div></div>' +
      '<style>.ipc td{border:1px solid #cbd5e1;padding:7px 10px}</style>';
    const pv = '<div class="pp" style="width:794px;min-height:1123px;padding:56px;background:#fff">' + html + '</div>';
    if (!(await K.preview('ตัวอย่างใบเบิกงวดที่ ' + r.no, pv, { paper: true, zoom: 794, ok: 'บันทึก PDF', info: 'A4 แนวตั้ง' }))) return;
    $('#printArea').innerHTML = '<style>@page{size:A4 portrait;margin:0}</style><div style="background:#fff;padding:14mm;min-height:297mm;box-sizing:border-box">' + html + '</div>';
    document.body.classList.add('printing'); await new Promise(x => setTimeout(x, 80));
    try { const ok = await K.api.pdf((p.name + ' - ใบเบิกงวดที่ ' + r.no).replace(/[\\/:*?"<>|]/g, '') + '.pdf', { pageSize: 'A4', landscape: false }); if (ok) toast('บันทึก PDF แล้ว'); }
    finally { document.body.classList.remove('printing'); $('#printArea').innerHTML = ''; }
  }
  async function finExcel() {
    const p = P(), f = fin(p), cv = curves(p, 'cost'), ipc = ipcCalc(p);
    const wb = new ExcelJS.Workbook(); const ws = wb.addWorksheet('Forecast');
    ws.addRow([p.name + ' — Financial Forecast']).font = { bold: true, size: 14 };
    ws.addRow(['เดือน', 'ช่วง', 'Baseline สะสม', 'แผนสะสม', 'Forecast สะสม', 'ผลงานจริงสะสม', 'เบิกจ่ายสะสม']).font = { bold: true };
    monthsOf(p._r.start, p._r.finish).forEach((q, k) => { const va = cv.actualAt(q.e); ws.addRow(['M' + (k + 1), KP.TH_M[q.m] + ' ' + q.y, Math.round(cv.base(q.e) / 100 * cv.tot), Math.round(cv.plan(q.e) / 100 * cv.tot), Math.round((q.e <= cv.dd ? (va || 0) : cv.fore(q.e)) / 100 * cv.tot), va == null ? null : Math.round(va / 100 * cv.tot), Math.round(ipc.filter(r => KP.dn(r.c.date) <= q.e).reduce((s, r) => s + r.pay, 0)) || null]); });
    ws.columns.forEach((c, i) => { c.width = i < 2 ? 12 : 18; if (i >= 2) c.numFmt = '#,##0'; });
    const w2 = wb.addWorksheet('IPC');
    w2.addRow(['งวด', 'วันที่', 'ผลงานสะสม %', 'มูลค่าผลงานสะสม', 'ประกันผลงาน', 'เงินล่วงหน้า', 'ยอดเบิกงวดนี้', 'VAT', 'หัก ณ ที่จ่าย', 'รับสุทธิ']).font = { bold: true };
    ipc.forEach(r => w2.addRow([r.no, r.c.date, +r.c.pct, r.gross, r.ret, r.adv, r.thisAmt, r.vat, r.wht, r.pay]));
    w2.columns.forEach((c, i) => { c.width = i < 2 ? 12 : 16; if (i >= 3) c.numFmt = '#,##0.00'; });
    const w3 = wb.addWorksheet('VO'); w3.addRow(['เลขที่', 'วันที่', 'รายการ', 'มูลค่า', 'สถานะ']).font = { bold: true }; f.vos.forEach(v => w3.addRow([v.no, v.date, v.desc, +v.amount, v.status]));
    const buf = await wb.xlsx.writeBuffer(); let bin = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 8192) bin += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
    const r = await K.api.save({ text: 'data:;base64,' + btoa(bin), defaultName: (p.name + ' - การเงิน').replace(/[\\/:*?"<>|]/g, '') + '.xlsx', kind: 'xlsx' }); if (r) toast('บันทึก Excel แล้ว');
  }

  // ================= Task Board (Kanban) =================
  let boardGrp = '';
  K.EXT.board = function () {
    const p = P(), OV = K.OV, dd = KP.dn(p.dataDate);
    const groups = p.tasks.map((t, i) => [t, i]).filter(([t]) => t._sum && t.level === 1);
    let L = leaves(p).map(t => [t, p.tasks.indexOf(t)]);
    if (boardGrp !== '') { const i = +boardGrp, e = KP.descEnd(p, i); L = L.filter(([, j]) => j > i && j < e); }
    const late = t => +t.pct < 100 && ((blSpan(t) && t._ef > blSpan(t)[1]) || t._ef <= dd);
    const COLS = [['todo', 'ยังไม่เริ่ม', '#64748b', t => !(+t.pct > 0)], ['prog', 'กำลังทำ', '#3b82f6', t => +t.pct > 0 && +t.pct < 100], ['done', 'เสร็จแล้ว', '#22c55e', t => +t.pct >= 100]];
    const card = t => '<div class="kc' + (t._crit ? ' crit' : '') + '" draggable="true" data-u="' + t.uid + '"><div class="kt"><span class="mut">' + esc(t.code || '') + '</span>' + (t._crit ? '<span class="kb c">วิกฤต</span>' : '') + (late(t) ? '<span class="kb l">ล่าช้า</span>' : '') + (t._ms ? '<span class="kb m">◆</span>' : '') + '</div><div class="kn">' + esc(t.name) + '</div><div class="kd">' + esc(F(t._es)) + ' – ' + esc(F(t._ef)) + (t.owner ? ' · ' + esc(t.owner) : '') + '</div><div class="kp"><i style="width:' + (+t.pct || 0) + '%"></i></div><div class="kd" style="text-align:right">' + (+t.pct || 0) + '%</div></div>';
    OV.innerHTML = '<div class="vh"><div><h2>Task Board</h2><p>ลากการ์ดไปคอลัมน์อื่นเพื่อเปลี่ยนสถานะ · ดับเบิลคลิกการ์ดเพื่อไปที่งาน</p></div><div class="act"><select id="kbG" style="height:32px"><option value="">ทุกหมวดงาน</option>' + groups.map(([t, i]) => '<option value="' + i + '"' + (String(i) === boardGrp ? ' selected' : '') + '>' + esc(t.name) + '</option>').join('') + '</select></div></div>' +
      '<div class="kanban">' + COLS.map(([k, t, c, fn]) => { const it = L.filter(([x]) => fn(x)); return '<div class="kcol" data-col="' + k + '"><div class="kh" style="--c:' + c + '"><i></i>' + t + '<span>' + it.length + '</span></div><div class="kl">' + it.map(([x]) => card(x)).join('') + '</div></div>'; }).join('') + '</div>';
    $('#kbG').onchange = e => { boardGrp = e.target.value; K.EXT.board(); };
    let drag = null;
    OV.querySelectorAll('.kc').forEach(el => { el.ondragstart = e => { drag = +el.dataset.u; e.dataTransfer.effectAllowed = 'move'; el.classList.add('drag'); }; el.ondragend = () => el.classList.remove('drag'); el.ondblclick = () => { K.go('act'); K.selectTask(+el.dataset.u); }; });
    OV.querySelectorAll('.kcol').forEach(col => {
      col.ondragover = e => { e.preventDefault(); col.classList.add('over'); };
      col.ondragleave = () => col.classList.remove('over');
      col.ondrop = async e => {
        e.preventDefault(); col.classList.remove('over'); const t = p.tasks.find(x => x.uid === drag); if (!t) return; const k = col.dataset.col;
        if (k === 'done') K.change(() => { t.pct = 100; if (!t.aStart) t.aStart = KP.ds(Math.min(t._es, dd)); if (!t.aFinish) t.aFinish = p.dataDate; });
        else if (k === 'prog') { const v = await modal('กำลังทำ: ' + t.name, '<div class="form"><label>ความก้าวหน้า (%)<input type="number" name="pct" min="1" max="99" value="' + (+t.pct > 0 && +t.pct < 100 ? t.pct : 10) + '"></label><label>วันเริ่มจริง<input type="date" name="as" value="' + (t.aStart || p.dataDate) + '"></label></div>', [{ t: 'ยกเลิก' }, { t: 'บันทึก', v: 'form', pri: 1 }]); if (!v) return; K.change(() => { t.pct = Math.max(1, Math.min(99, +v.pct || 10)); t.aStart = v.as || p.dataDate; t.aFinish = ''; }); }
        else { if (!(await K.confirmBox('ย้ายกลับเป็นยังไม่เริ่ม', 'ล้าง % และวันที่จริงของ "' + esc(t.name) + '" ใช่หรือไม่?'))) return; K.change(() => { t.pct = 0; t.aStart = ''; t.aFinish = ''; }); }
      };
    });
  };

  // ================= template: 2-storey house =================
  async function houseTemplate() {
    if (!(await K.guardDirty())) return;
    const p = KP.newProject(); p.name = 'บ้านพักอาศัย 2 ชั้น (เทมเพลต)';
    const d = new Date(); const mon = KP.todayDn() + ((8 - (KP.wd(KP.todayDn()) || 7)) % 7);
    p.start = KP.ds(mon); p.dataDate = p.start;
    p.calendar.workDays = [false, true, true, true, true, true, true];
    p.resources = [{ uid: 1, name: 'โฟร์แมน', type: 'labor', max: 1, rate: 1000 }, { uid: 2, name: 'ช่างไม้', type: 'labor', max: 6, rate: 550 }, { uid: 3, name: 'ช่างเหล็ก', type: 'labor', max: 4, rate: 550 }, { uid: 4, name: 'ช่างปูน', type: 'labor', max: 6, rate: 550 }, { uid: 5, name: 'กรรมกร', type: 'labor', max: 10, rate: 400 }, { uid: 6, name: 'ช่างไฟฟ้า', type: 'labor', max: 3, rate: 650 }, { uid: 7, name: 'ช่างประปา', type: 'labor', max: 2, rate: 600 }, { uid: 8, name: 'ช่างสี', type: 'labor', max: 4, rate: 500 }];
    // [level, code, name, dur, preds, cost(บาท), res]
    const R = [
      [1, '', 'งานเตรียมการ'], [2, 'H100', 'เริ่มงาน / ส่งมอบพื้นที่', 0, '', 0], [2, 'H110', 'ปรับพื้นที่และรั้วชั่วคราว', 4, 'H100', 35000, [[5, 4]]], [2, 'H120', 'วางผังอาคาร', 2, 'H110', 8000, [[1, 1], [5, 2]]],
      [1, '', 'งานฐานราก'], [2, 'H200', 'ตอกเสาเข็ม', 6, 'H120', 180000, [[5, 3]]], [2, 'H210', 'ขุดดิน ตัดหัวเข็ม', 4, 'H200', 30000, [[5, 6]]], [2, 'H220', 'หล่อฐานราก', 6, 'H210', 95000, [[3, 3], [4, 3], [5, 4]]], [2, 'H230', 'คานคอดินและพื้นชั้น 1', 8, 'H220', 150000, [[2, 3], [3, 3], [4, 3]]], [2, 'H240', 'ฐานรากแล้วเสร็จ (M1)', 0, 'H230', 0],
      [1, '', 'งานโครงสร้าง'], [2, 'H300', 'เสาชั้น 1', 6, 'H230', 85000, [[2, 3], [3, 3], [4, 2]]], [2, 'H310', 'คานและพื้นชั้น 2', 12, 'H300', 210000, [[2, 5], [3, 4], [4, 3]]], [2, 'H320', 'เสาชั้น 2 และคานหลังคา', 8, 'H310', 120000, [[2, 4], [3, 3], [4, 2]]], [2, 'H330', 'บันได', 5, 'H310SS+4', 45000, [[2, 2], [4, 2]]], [2, 'H340', 'โครงหลังคาเหล็กและมุงหลังคา', 10, 'H320', 260000, [[3, 3], [5, 3]]], [2, 'H350', 'โครงสร้างแล้วเสร็จ (M2)', 0, 'H340,H330', 0],
      [1, '', 'งานสถาปัตยกรรม'], [2, 'H400', 'ก่อผนังชั้น 1', 8, 'H310', 110000, [[4, 4], [5, 2]]], [2, 'H410', 'ก่อผนังชั้น 2', 8, 'H400,H340', 100000, [[4, 4], [5, 2]]], [2, 'H420', 'ฉาบผนังภายในภายนอก', 14, 'H400SS+5,H410', 190000, [[4, 6], [5, 3]]], [2, 'H430', 'ฝ้าเพดาน', 8, 'H420SS+6', 95000, [[2, 3]]], [2, 'H440', 'ปูกระเบื้องพื้นและผนัง', 12, 'H420', 240000, [[4, 4]]], [2, 'H450', 'ติดตั้งประตูหน้าต่าง', 6, 'H420', 210000, [[2, 3]]], [2, 'H460', 'งานสีภายในภายนอก', 10, 'H430,H440', 120000, [[8, 4]]],
      [1, '', 'งานระบบ'], [2, 'H500', 'เดินท่อร้อยสายไฟฟ้าฝังผนัง', 6, 'H400SS+3', 60000, [[6, 2]]], [2, 'H510', 'ท่อประปาและสุขาภิบาล', 6, 'H400SS+3', 70000, [[7, 2]]], [2, 'H520', 'ร้อยสายไฟ ติดตั้งตู้ไฟ', 6, 'H500,H420', 85000, [[6, 3]]], [2, 'H530', 'ติดตั้งสุขภัณฑ์และโคมไฟ', 5, 'H460,H520,H510', 110000, [[6, 2], [7, 2]]], [2, 'H540', 'ทดสอบระบบไฟฟ้าประปา', 2, 'H530', 10000, [[6, 1], [7, 1]]],
      [1, '', 'งานภายนอกและส่งมอบ'], [2, 'H600', 'งานรั้วและถนนภายใน', 10, 'H420', 160000, [[4, 3], [5, 4]]], [2, 'H610', 'ทำความสะอาดและแก้ไขงาน (Defect)', 4, 'H540,H600', 15000, [[5, 4]]], [2, 'H620', 'ส่งมอบบ้าน (M3)', 0, 'H610', 0]
    ];
    let uid = 1;
    for (const r of R) { const t = KP.newTask(p, { uid: uid++, level: r[0], code: r[1], name: r[2], dur: r[3] || 0 }); t.cost = r[5] || 0; t.res = (r[6] || []).map(([ru, u]) => ({ r: ru, units: u })); t._p = r[4] || ''; p.tasks.push(t); }
    for (const t of p.tasks) { if (t._p) t.preds = KP.parsePredText(p, t, t._p).preds; delete t._p; }
    KP.schedule(p);
    p.tasks.forEach(t => { t.blStart = KP.ds(t._es); t.blFinish = KP.ds(t._ef); t.blDur = t._d; });
    p.fin = { contract: 3150000, vat: 7, wht: 3, ret: 5, adv: 0, vos: [], ipcs: [] };
    K.loadProject(p, null); K.setDirty(true); K.go('master');
    toast('สร้างแผนบ้าน 2 ชั้น ' + leaves(p).length + ' งาน พร้อม Baseline แล้ว · ลองดู Master Schedule / Task Board / การเงิน', 4500);
  }

  // ================= drag & drop files onto the window =================
  let dragDepth = 0;
  const hint = on => { let h = $('#dropHint'); if (!h) { h = document.createElement('div'); h.id = 'dropHint'; h.innerHTML = '<div><b>วางไฟล์ที่นี่</b><span>.kenplan · .mpp · .xml · .xer · .xlsx / .csv (BOQ / รายการงาน)</span></div>'; document.body.appendChild(h); } h.classList.toggle('on', on); };
  window.addEventListener('dragenter', e => { if (!e.dataTransfer || ![...e.dataTransfer.types].includes('Files')) return; dragDepth++; hint(true); });
  window.addEventListener('dragleave', () => { dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) hint(false); });
  window.addEventListener('dragover', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
  window.addEventListener('drop', async e => {
    if (!e.dataTransfer || !e.dataTransfer.files.length) return;
    e.preventDefault(); dragDepth = 0; hint(false);
    const f = e.dataTransfer.files[0], ext = (/\.[^.]+$/.exec(f.name) || [''])[0].toLowerCase();
    if (ext === '.xlsx' || ext === '.csv' || ext === '.txt') {
      const buf = ext === '.xlsx' ? await f.arrayBuffer() : (await f.text()).replace(/^﻿/, '');
      return KPV.importDialog({ kind: ext === '.xlsx' ? 'xlsx' : 'csv', data: buf });
    }
    const path = K.api.pathForFile ? K.api.pathForFile(f) : '';
    if (path) return K.openPath(path);
    if (ext === '.mpp' || ext === '.mpt') return modal('เปิดไฟล์ .mpp', '<p>การลากไฟล์ .mpp มาวางต้องใช้ตัวติดตั้งเวอร์ชันใหม่ (1.8.0 ขึ้นไป)</p><p>ตอนนี้เปิดได้จากเมนู <b>ไฟล์ → เปิดไฟล์ Microsoft Project (.mpp)</b></p>');
    if (!(await K.guardDirty())) return;
    K.openObj({ name: f.name, ext, text: await f.text(), path: null });
  });

  window.KPV = Object.assign(window.KPV || {}, { houseTemplate, buildMaster, curves, ipcCalc, thaiBaht, masterPDF });
})();
