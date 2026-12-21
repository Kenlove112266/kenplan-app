/* KenPlan: print layout, reports, Excel export, Monte Carlo, compare */
(() => {
  'use strict';
  const K = window.KPI; if (!K) return;
  const $ = s => document.querySelector(s);
  const { esc, num, F, FD, toast, modal } = K;
  const OV = K.OV, P = () => K.P;
  const leaves = () => P().tasks.filter(t => !t._sum);
  const font = () => getComputedStyle(document.body).fontFamily;
  const PAPER = { A4: [297, 210], A3: [420, 297], A2: [594, 420], A1: [841, 594], Letter: [279, 216] };
  const today = () => KP.fmt(KP.todayDn(), K.UI.dfmt);
  const head = (t, p, act) => '<div class="vh"><div><h2>' + t + '</h2><p>' + p + '</p></div><div class="act">' + (act || '') + '</div></div>';

  // ================= printable gantt renderer =================
  // light palette for paper
  const LP = { bg: '#ffffff', ink: '#1b2438', ink2: '#56627c', ink3: '#8a95ab', line: '#d9dfea', head: '#eef2fa', sum: '#2b3550', bar: '#3b7cf0', crit: '#e5484d', done: '#9aa3b5', bl: '#e8a317', ms: '#8b5cf6', acc: '#2563eb', week: '#f5f7fb' };
  function printColumns() {
    const vis = K.UI.cols.filter(k => !['ind', 'pct'].includes(k));
    const W = { id: 30, code: 64, name: 230, dur: 44, rem: 44, start: 66, finish: 66, tf: 40, ff: 40, pred: 110, succ: 100, bls: 66, blf: 66, var: 46, as: 66, af: 66, owner: 80, res: 120, cost: 80, mode: 56, dl: 66, cal: 70, cons: 90 };
    return vis.map(k => ({ k, w: W[k] || 80, t: ({ id: '#', code: 'รหัส', name: 'ชื่องาน', dur: 'ระยะ', rem: 'คงเหลือ', start: 'เริ่ม', finish: 'เสร็จ', tf: 'TF', ff: 'FF', pred: 'งานก่อนหน้า', succ: 'งานถัดไป', bls: 'BL เริ่ม', blf: 'BL เสร็จ', var: 'ส่วนต่าง', as: 'เริ่มจริง', af: 'เสร็จจริง', owner: 'ผู้รับผิดชอบ', res: 'ทรัพยากร', cost: 'งบประมาณ', mode: 'โหมด', dl: 'Deadline', cal: 'ปฏิทิน', cons: 'ข้อจำกัด' })[k] || (k.startsWith('code:') ? ((P().codes || []).find(c => c.id === k.slice(5)) || {}).name : k.startsWith('cf:') ? ((P().fields || []).find(f => f.key === k.slice(3)) || {}).name : k) }));
  }
  function cellText(c, t, i) {
    const p = P(), s = t._sum;
    switch (c.k) {
      case 'id': return String(i + 1); case 'code': return s ? K.wbsNo[t.uid] || '' : t.code; case 'name': return t.name; case 'dur': return String(t._d); case 'rem': return s ? '' : String(t._rem);
      case 'start': return F(t._es); case 'finish': return F(t._ef); case 'tf': return s ? '' : String(t._tf); case 'ff': return s ? '' : String(t._ff);
      case 'pred': return KP.predText(p, t); case 'succ': return p.tasks.filter(x => (x.preds || []).some(l => l.uid === t.uid)).map(x => x.code).join(', ');
      case 'bls': return FD(K.blOf(t).s); case 'blf': return FD(K.blOf(t).f); case 'var': { const b = K.blOf(t).f; return b ? String(t._ef - KP.dn(b)) : ''; }
      case 'as': return FD(t.aStart); case 'af': return FD(t.aFinish); case 'owner': return t.owner || ''; case 'cost': return num(K.budget(t));
      case 'res': return (t.res || []).map(a => (p.resources.find(r => r.uid === a.r) || {}).name || '').join(', ');
      case 'mode': return s ? '' : t.manual ? 'Manual' : 'Auto'; case 'dl': return FD(t.deadline); case 'cal': return s ? '' : K.calName(t.cal); case 'cons': return t.cons !== 'ASAP' ? t.cons + ' ' + FD(t.consDate) : '';
    }
    if (c.k.startsWith('code:')) return (t.codes || {})[c.k.slice(5)] || '';
    if (c.k.startsWith('cf:')) { const f = (p.fields || []).find(x => x.key === c.k.slice(3)); return f ? String(K.fieldVal(t, f)) : ''; }
    return '';
  }
  // draws a block of rows [r0,r1) and days [d0,d1) at pxPerDay into a canvas; returns canvas
  function renderBlock(o) {
    const p = P(), rh = o.rh || 20, hh = 34, cols = o.cols, tw = o.showTable ? cols.reduce((a, c) => a + c.w, 0) : 0;
    const gw = Math.ceil((o.d1 - o.d0) * o.px);
    const W = tw + gw, H = hh + (o.r1 - o.r0) * rh;
    const can = document.createElement('canvas'); const sc = o.scale || 2; can.width = W * sc; can.height = H * sc;
    const g = can.getContext('2d'); g.scale(sc, sc);
    g.fillStyle = LP.bg; g.fillRect(0, 0, W, H);
    g.font = '10px ' + font(); g.textBaseline = 'middle';
    const rows = o.rows;
    // header
    g.fillStyle = LP.head; g.fillRect(0, 0, W, hh);
    let x = 0;
    if (o.showTable) for (const c of cols) { g.fillStyle = LP.ink2; g.fillText(c.t, x + 4, hh / 2); g.fillStyle = LP.line; g.fillRect(x + c.w - 1, 0, 1, H); x += c.w; }
    const X = d => tw + (d - o.d0) * o.px;
    const cal = p._r.cal;
    for (let d = o.d0; d < o.d1; d++) {
      const q = KP.parts(d);
      if (o.px >= 3 && !cal.isWork(d)) { g.fillStyle = LP.week; g.fillRect(X(d), hh, o.px, H - hh); }
      const mStart = q.d === 1 || (d === o.d0 && q.d < 24);
      if (mStart) { g.fillStyle = LP.line; g.fillRect(X(d), 0, 1, H); g.fillStyle = LP.ink; g.fillText(KP.TH_M[q.m] + ' ' + String(q.y).slice(2), X(d) + 3, 10); }
      if (o.px >= 10 && KP.wd(d) === 1) { g.fillStyle = LP.ink3; g.fillText(String(q.d), X(d) + 2, 26); g.fillStyle = '#eceff5'; g.fillRect(X(d), hh, 1, H - hh); }
      else if (o.px >= 2 && o.px < 10 && q.d === 1) { /* month line already */ }
    }
    g.fillStyle = LP.line; g.fillRect(0, hh - 1, W, 1);
    const rowY = new Map(); for (let r = o.r0; r < o.r1; r++) if (rows[r] >= 0) rowY.set(p.tasks[rows[r]].uid, hh + (r - o.r0) * rh);
    // links
    g.lineWidth = .8;
    for (let r = o.r0; r < o.r1; r++) {
      if (rows[r] < 0) continue; const t = p.tasks[rows[r]];
      for (const l of (t.preds || [])) {
        const y1 = rowY.get(l.uid); if (y1 == null) continue; const pr = p.tasks.find(z => z.uid === l.uid); if (!pr) continue;
        const y2 = rowY.get(t.uid); const fx = X(pr._ef + (pr._ms ? 0 : 1)), tx = X(t._es + (t._msEnd ? 1 : 0));
        g.strokeStyle = g.fillStyle = pr._crit && t._crit ? LP.crit : '#5b6478'; g.lineWidth = 1; g.beginPath(); g.moveTo(fx, y1 + rh / 2); g.lineTo(fx + 5, y1 + rh / 2); g.lineTo(fx + 5, y2 + rh / 2); g.lineTo(tx - 5, y2 + rh / 2); g.stroke();
        g.beginPath(); g.moveTo(tx - .5, y2 + rh / 2); g.lineTo(tx - 6.5, y2 + rh / 2 - 3.5); g.lineTo(tx - 6.5, y2 + rh / 2 + 3.5); g.fill();
      }
    }
    for (let r = o.r0; r < o.r1; r++) {
      const y = hh + (r - o.r0) * rh, ri = rows[r];
      g.fillStyle = '#eef0f5'; g.fillRect(0, y + rh - 1, W, .6);
      if (ri < 0) continue;
      const t = p.tasks[ri];
      if (t._sum) { g.fillStyle = '#f2f5fb'; g.fillRect(0, y, W, rh - 1); }
      // table
      x = 0;
      if (o.showTable) for (const c of cols) {
        let tx = cellText(c, t, ri); const pad = c.k === 'name' ? 4 + (t.level - 1) * 10 : 4;
        g.fillStyle = t._crit && !t._sum && c.k === 'name' ? LP.crit : (t._sum ? LP.ink : LP.ink2); g.font = (t._sum ? '600 ' : '') + '10px ' + font();
        while (tx && g.measureText(tx).width > c.w - pad - 3) tx = tx.slice(0, -1);
        g.save(); g.beginPath(); g.rect(x, y, c.w - 1, rh); g.clip(); g.fillText(tx, x + pad, y + rh / 2); g.restore(); x += c.w;
      }
      g.font = '10px ' + font();
      const x1 = X(t._es + (t._msEnd ? 1 : 0)), x2 = X(t._ef + 1), B = K.blOf(t);
      if (K.UI.showBL && B.s && B.f && !t._sum) { g.fillStyle = LP.bl; g.fillRect(X(KP.dn(B.s)), y + rh - 6, Math.max(2, (KP.dn(B.f) - KP.dn(B.s) + 1) * o.px), 3); }
      if (t._sum) { g.fillStyle = LP.sum; g.fillRect(x1, y + 6, x2 - x1, 4); g.beginPath(); g.moveTo(x1, y + 6); g.lineTo(x1 + 4, y + 6); g.lineTo(x1, y + 13); g.fill(); g.beginPath(); g.moveTo(x2, y + 6); g.lineTo(x2 - 4, y + 6); g.lineTo(x2, y + 13); g.fill(); }
      else if (t._ms) { g.fillStyle = t._crit ? LP.crit : LP.ms; const cy = y + rh / 2 - 1; g.beginPath(); g.moveTo(x1, cy - 5); g.lineTo(x1 + 5, cy); g.lineTo(x1, cy + 5); g.lineTo(x1 - 5, cy); g.fill(); }
      else {
        const segs = t._segs ? t._segs.map(s => [X(s[0]), X(s[1])]) : [[x1, x2]];
        for (const [a, b] of segs) { g.fillStyle = t._crit ? LP.crit : (t.color || LP.bar); g.fillRect(a, y + 4, Math.max(2, b - a), rh - 11); }
        if (+t.pct > 0) { g.fillStyle = LP.done; g.fillRect(x1, y + 4, (x2 - x1) * Math.min(100, t.pct) / 100, rh - 11); }
      }
      if (o.labels) { g.fillStyle = t._crit && !t._sum ? LP.crit : LP.ink2; g.fillText(t.name, (t._ms ? x1 + 8 : x2 + 4), y + rh / 2 - 1); }
    }
    const xd = X(KP.dn(p.dataDate)); if (xd > tw) { g.strokeStyle = LP.acc; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(xd, hh); g.lineTo(xd, H); g.stroke(); g.setLineDash([]); }
    return can;
  }
  // ================= vector (SVG) renderer for PDF: real text, sharp at any zoom =================
  function renderSVG(o) {
    const p = P(), fs = o.fs || 10, rh = o.rh || 20, hh = Math.round(fs * 3.4), cols = o.cols, tw = o.showTable ? cols.reduce((a, c) => a + c.w, 0) : 0;
    const W = tw + Math.ceil((o.d1 - o.d0) * o.px), H = hh + (o.r1 - o.r0) * rh, rows = o.rows;
    const X = d => +(tw + (d - o.d0) * o.px).toFixed(2), cal = p._r.cal, f = n => +(+n).toFixed(2), ty = y => f(y + rh / 2 + fs * .36);
    // group colour = top-level WBS
    const GP = ['#2563eb', '#7c3aed', '#0d9488', '#ea580c', '#db2777', '#16a34a', '#0891b2', '#ca8a04', '#4f46e5', '#be123c'];
    const grp = new Array(p.tasks.length); { let g = -1; p.tasks.forEach((t, i) => { if (t.level === 1) g++; grp[i] = GP[(Math.max(0, g)) % GP.length]; }); }
    const S = Object.assign({ crit: 1, done: 1, pct: 1, bl: K.UI.showBL, ms: 1, dd: 1, links: 1, dl: 1 }, o.show || {});
    const CR = '#e11d48', DONE = '#475569', BL = '#f59e0b', HEAD = '#1e3a8a', HEAD2 = '#1d4ed8', DD = '#e11d48';
    const isC = t => S.crit && t._crit;
    const out = [];
    out.push('<svg class="pv" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + f(W * o.k) + '" height="' + f(H * o.k) + '" style="display:block;font-family:inherit;text-rendering:geometricPrecision" font-size="' + fs + '">');
    out.push('<rect width="' + W + '" height="' + H + '" fill="#fff"/>');
    // zebra + weekends
    for (let r = o.r0; r < o.r1; r++) if ((r - o.r0) % 2) out.push('<rect x="0" y="' + (hh + (r - o.r0) * rh) + '" width="' + W + '" height="' + rh + '" fill="#f8fafc"/>');
    if (o.px >= 2.5) { let a = null; for (let d = o.d0; d <= o.d1; d++) { const off = d < o.d1 && !cal.isWork(d); if (off && a == null) a = d; if (!off && a != null) { out.push('<rect x="' + X(a) + '" y="' + hh + '" width="' + f((d - a) * o.px) + '" height="' + (H - hh) + '" fill="#eef2f7"/>'); a = null; } } }
    // header band
    out.push('<rect width="' + W + '" height="' + hh + '" fill="' + HEAD2 + '"/><rect y="' + f(hh * .52) + '" width="' + W + '" height="' + f(hh * .48) + '" fill="' + HEAD + '"/>');
    let mi = 0;
    for (let d = o.d0; d < o.d1; d++) {
      const q = KP.parts(d);
      if (q.d === 1 || d === o.d0) {
        let e = d + 1; while (e < o.d1 && KP.parts(e).d !== 1) e++;
        out.push('<rect x="' + X(d) + '" y="0" width="' + f((e - d) * o.px) + '" height="' + f(hh * .52) + '" fill="' + (mi++ % 2 ? 'rgba(255,255,255,.10)' : 'rgba(255,255,255,0)') + '"/>');
        if ((e - d) * o.px > fs * 3.2 || q.d === 1) out.push('<text x="' + f(X(d) + 4) + '" y="' + f(hh * .36) + '" fill="#fff" font-weight="700">' + KP.TH_M[q.m] + ' ' + String(q.y + (/-be$/.test(K.UI.dfmt || '') ? 543 : 0)).slice(2) + '</text>');
        out.push('<line x1="' + X(d) + '" y1="0" x2="' + X(d) + '" y2="' + H + '" stroke="#c7d2fe" stroke-width=".9"/>');
      }
      if (o.px * 7 >= fs * 2 && KP.wd(d) === 1) out.push('<line x1="' + X(d) + '" y1="' + hh + '" x2="' + X(d) + '" y2="' + H + '" stroke="#e2e8f0" stroke-width=".6"/><text x="' + f(X(d) + 2) + '" y="' + f(hh * .86) + '" fill="#c7d2fe" font-size="' + f(fs * .82) + '">' + q.d + '</text>');
    }
    let x = 0;
    if (o.showTable) { out.push('<rect width="' + tw + '" height="' + hh + '" fill="' + HEAD + '"/>'); for (const c of cols) { out.push('<text x="' + (x + 5) + '" y="' + f(hh * .62) + '" fill="#fff" font-weight="700">' + esc(c.t) + '</text><line x1="' + (x + c.w) + '" y1="0" x2="' + (x + c.w) + '" y2="' + H + '" stroke="#dbe3ef" stroke-width=".8"/>'); x += c.w; } }
    // rows: table + group tint
    const rowY = new Map();
    for (let r = o.r0; r < o.r1; r++) if (rows[r] >= 0) rowY.set(p.tasks[rows[r]].uid, hh + (r - o.r0) * rh);
    for (let r = o.r0; r < o.r1; r++) {
      const y = hh + (r - o.r0) * rh, ri = rows[r]; if (ri < 0) continue;
      const t = p.tasks[ri], gc = grp[ri];
      if (t._sum) out.push('<rect x="0" y="' + y + '" width="' + W + '" height="' + rh + '" fill="' + gc + '" fill-opacity="' + (t.level === 1 ? .16 : .08) + '"/>');
      out.push('<line x1="0" y1="' + (y + rh) + '" x2="' + W + '" y2="' + (y + rh) + '" stroke="#e5e9f0" stroke-width=".6"/>');
      if (o.showTable) out.push('<rect x="0" y="' + y + '" width="4" height="' + rh + '" fill="' + gc + '"/>');
      x = 0;
      if (o.showTable) for (const c of cols) {
        const tx = cellText(c, t, ri), pad = c.k === 'name' ? 6 + (t.level - 1) * fs : 7;
        const right = ['dur', 'rem', 'tf', 'ff', 'var', 'cost'].includes(c.k);
        let col = isC(t) && !t._sum && (c.k === 'name' || c.k === 'code') ? CR : (t._sum ? '#0f172a' : '#334155');
        if (c.k === 'tf' && !t._sum && t._tf < 0) col = CR;
        if (tx !== '') out.push('<svg x="' + x + '" y="' + y + '" width="' + (c.w - 2) + '" height="' + rh + '"><text x="' + (right ? c.w - 7 : pad) + '" y="' + ty(0) + '" fill="' + col + '"' + (right ? ' text-anchor="end"' : '') + (t._sum ? ' font-weight="700"' : '') + '>' + esc(tx) + '</text></svg>');
        x += c.w;
      }
    }
    // links
    const ah = fs * .6;
    if (S.links) for (let r = o.r0; r < o.r1; r++) {
      if (rows[r] < 0) continue; const t = p.tasks[rows[r]];
      for (const l of (t.preds || [])) {
        const pr = p.tasks.find(z => z.uid === l.uid); if (!pr) continue;
        const y1r = rowY.get(l.uid), y2r = rowY.get(t.uid); if (y1r == null || y2r == null) continue;
        const crit = isC(pr) && isC(t), col = crit ? CR : '#64748b';
        const pS = X(pr._es + (pr._msEnd ? 1 : 0)), pE = pr._ms ? pS : X(pr._ef + 1), tS = X(t._es + (t._msEnd ? 1 : 0)), tE = t._ms ? tS : X(t._ef + 1);
        const y1 = y1r + rh / 2, y2 = y2r + rh / 2;
        const fromX = (l.type === 'SS' || l.type === 'SF') ? pS : pE, toEnd = (l.type === 'FF' || l.type === 'SF'), toX = toEnd ? tE : tS;
        const dir = (l.type === 'SS' || l.type === 'SF') ? -1 : 1, ex = fromX + dir * 6;
        let d;
        if (!toEnd && toX - 8 >= ex) d = 'M' + f(fromX) + ' ' + f(y1) + 'H' + f(ex) + 'V' + f(y2) + 'H' + f(toX - ah);
        else { const ym = y2 + (y2 > y1 ? -rh / 2 : rh / 2), ax = toEnd ? toX + 10 : toX - 10; d = 'M' + f(fromX) + ' ' + f(y1) + 'H' + f(ex) + 'V' + f(ym) + 'H' + f(ax) + 'V' + f(y2) + 'H' + f(toEnd ? toX + ah : toX - ah); }
        const s2 = toEnd ? 1 : -1, hx = toEnd ? toX + .5 : toX - .5;
        out.push('<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + (crit ? 1.4 : 1) + '"/><polygon points="' + f(hx) + ',' + f(y2) + ' ' + f(hx + s2 * ah) + ',' + f(y2 - ah * .6) + ' ' + f(hx + s2 * ah) + ',' + f(y2 + ah * .6) + '" fill="' + col + '"/>');
      }
    }
    // bars
    for (let r = o.r0; r < o.r1; r++) {
      const y = hh + (r - o.r0) * rh, ri = rows[r]; if (ri < 0) continue;
      const t = p.tasks[ri], gc = t.color || grp[ri], B = K.blOf(t), bh = Math.round(rh * .46), by = y + Math.round(rh * .18);
      const x1 = X(t._es + (t._msEnd ? 1 : 0)), x2 = X(t._ef + 1);
      if (S.bl && B.s && B.f && !t._sum && !t._ms) out.push('<rect x="' + X(KP.dn(B.s)) + '" y="' + f(by + bh + 2) + '" width="' + f(Math.max(2, (KP.dn(B.f) - KP.dn(B.s) + 1) * o.px)) + '" height="' + f(Math.max(2.5, rh * .12)) + '" rx="1" fill="' + BL + '"/>');
      let lx;
      if (t._sum) {
        const sy = y + rh * .3, sh = rh * .22;
        out.push('<rect x="' + x1 + '" y="' + f(sy) + '" width="' + f(Math.max(1, x2 - x1)) + '" height="' + f(sh) + '" fill="' + gc + '"/><polygon points="' + x1 + ',' + f(sy) + ' ' + f(x1 + rh * .3) + ',' + f(sy) + ' ' + x1 + ',' + f(sy + rh * .5) + '" fill="' + gc + '"/><polygon points="' + x2 + ',' + f(sy) + ' ' + f(x2 - rh * .3) + ',' + f(sy) + ' ' + x2 + ',' + f(sy + rh * .5) + '" fill="' + gc + '"/>');
        if (S.done && +t.pct > 0) out.push('<rect x="' + x1 + '" y="' + f(sy + sh * .35) + '" width="' + f((x2 - x1) * Math.min(100, t.pct) / 100) + '" height="' + f(sh * .3) + '" fill="#fff" fill-opacity=".85"/>');
        lx = x2 + 6;
      } else if (t._ms) {
        if (!S.ms) { lx = x1 + 4; } else {
        const cy = y + rh / 2, s = rh * .3;
        out.push('<polygon points="' + x1 + ',' + f(cy - s) + ' ' + f(x1 + s) + ',' + cy + ' ' + x1 + ',' + f(cy + s) + ' ' + f(x1 - s) + ',' + cy + '" fill="' + (+t.pct >= 100 && S.done ? DONE : isC(t) ? CR : '#f59e0b') + '" stroke="#7c2d12" stroke-width=".8"/>');
        lx = x1 + s + 4; }
      } else {
        const segs = t._segs ? t._segs.map(s => [X(s[0]), X(s[1])]) : [[x1, x2]];
        const fill = isC(t) ? CR : gc;
        if (segs.length > 1) out.push('<line x1="' + segs[0][1] + '" y1="' + f(by + bh / 2) + '" x2="' + segs[segs.length - 1][0] + '" y2="' + f(by + bh / 2) + '" stroke="' + fill + '" stroke-dasharray="2 2"/>');
        for (const [a, b] of segs) out.push('<rect x="' + a + '" y="' + by + '" width="' + f(Math.max(2, b - a)) + '" height="' + bh + '" rx="' + f(bh * .3) + '" fill="' + fill + '"/>');
        if (S.done && +t.pct > 0) {
          const dw = (x2 - x1) * Math.min(100, t.pct) / 100;
          out.push('<rect x="' + x1 + '" y="' + by + '" width="' + f(dw) + '" height="' + bh + '" rx="' + f(bh * .3) + '" fill="' + DONE + '"/>');
          let st = ''; for (let sx = x1 + 3; sx < x1 + dw - 1; sx += 4) st += 'M' + f(sx) + ' ' + f(by + bh) + 'L' + f(Math.min(x1 + dw, sx + bh * .5)) + ' ' + f(by + bh - Math.min(bh, (x1 + dw - sx) * 2)) + ' ';
          if (st) out.push('<path d="' + st + '" stroke="#94a3b8" stroke-width="1.2" fill="none"/>');
        }
        if (S.pct && +t.pct > 0 && +t.pct < 100 && x2 - x1 > fs * 3) out.push('<text x="' + f((x1 + x2) / 2) + '" y="' + f(by + bh / 2 + fs * .3) + '" fill="#fff" font-size="' + f(fs * .78) + '" font-weight="700" text-anchor="middle">' + Math.round(t.pct) + '%</text>');
        lx = x2 + 5;
      }
      if (S.dl && t.deadline) { const dx = X(KP.dn(t.deadline) + 1); out.push('<polygon points="' + f(dx - 4) + ',' + (y + 1) + ' ' + f(dx + 4) + ',' + (y + 1) + ' ' + dx + ',' + (y + 7) + '" fill="' + (t._late ? CR : '#16a34a') + '"/>'); }
      // a name that would run off the right edge of the page goes on the left of its bar instead
      let anc = ''; if (o.labels && lx + t.name.length * fs * .56 > W - 4) { lx = (t._ms ? x1 - fs * .6 - 4 : x1 - 6); anc = ' text-anchor="end"'; }
      if (o.labels) out.push('<text x="' + f(lx) + '"' + anc + ' y="' + ty(y) + '" style="paint-order:stroke;stroke:#fff;stroke-width:3px;stroke-linejoin:round" fill="' + (isC(t) && !t._sum ? CR : t._sum ? '#0f172a' : '#334155') + '"' + (t._sum ? ' font-weight="700"' : '') + '>' + esc(t.name) + '</text>');
    }
    const xd = X(KP.dn(p.dataDate));
    if (S.dd && xd > tw && xd < W) out.push('<line x1="' + xd + '" y1="' + hh + '" x2="' + xd + '" y2="' + H + '" stroke="' + DD + '" stroke-width="1.4" stroke-dasharray="5 3"/><rect x="' + f(xd - fs * 2.6) + '" y="' + f(hh - fs * 1.25) + '" width="' + f(fs * 5.2) + '" height="' + f(fs * 1.25) + '" rx="' + f(fs * .6) + '" fill="' + DD + '"/><text x="' + xd + '" y="' + f(hh - fs * .3) + '" fill="#fff" font-size="' + f(fs * .78) + '" font-weight="700" text-anchor="middle">Data Date</text>');
    out.push('</svg>');
    return out.join('');
  }

  // ---- print / PDF designer: settings + WBS tree on the left, live pages on the right ----
  async function printDialog(direct) {
    const p = P(); const U = K.UI; const br = brand(); const orig = Object.assign({}, br);
    const T = p.tasks, N = T.length;
    const ends = T.map((t, i) => KP.descEnd(p, i));
    const isSum = i => ends[i] > i + 1;
    const inc = new Set(T.filter((t, i) => !isSum(i)).map(t => t.uid));
    const open = new Set(T.filter((t, i) => isSum(i) && t.level === 1).map(t => t.uid));
    let incA = [];
    // what to show on the chart (each item can be switched on/off) and which kinds of task to print
    const show = { labels: 1, crit: 1, done: 1, pct: 1, bl: K.UI.showBL ? 1 : 0, ms: 1, dd: 1, links: 1, dl: 1 };
    const flt = { crit: 1, ncrit: 1, done: 1, prog: 1, todo: 1, ms: 1 };
    const pass = t => (t._crit ? flt.crit : flt.ncrit) && (+t.pct >= 100 ? flt.done : +t.pct > 0 ? flt.prog : flt.todo) && (!t._ms || flt.ms);
    const calcInc = () => { incA = new Array(N).fill(false); for (let i = N - 1; i >= 0; i--) { if (!isSum(i)) incA[i] = inc.has(T[i].uid) && !!pass(T[i]); else for (let j = i + 1; j < ends[i]; j++) if (!isSum(j) && incA[j]) { incA[i] = true; break; } } };
    const leafStat = i => { let a = 0, c = 0; for (let j = i + 1; j < ends[i]; j++) if (!isSum(j)) { a++; if (inc.has(T[j].uid)) c++; } return [c, a]; };
    function build(v) {
    const [mw, mh] = PAPER[v.paper]; const land = v.orient === 'l';
    const pw = Math.round((land ? mw : mh) / 25.4 * 96), ph = Math.round((land ? mh : mw) / 25.4 * 96);
    const M = 26, headH = br.logo || br.company ? 52 : 40, signH = 70, footH = (v.legend === '1' ? 40 : 26) + (v.sign === 'all' ? signH : 0);
    const cw = pw - 2 * M, chh = ph - 2 * M - headH - footH;
    // rows
    let rows = (v.rows === 'all' ? p.tasks.map((t, i) => i) : K.__rows()).filter(i => i < 0 || incA[i]);
    if (!rows.some(i => i >= 0)) return { html: '<div class="pp" style="width:' + pw + 'px;height:' + ph + 'px;background:#fff;display:flex;align-items:center;justify-content:center;font-size:22px;color:#94a3b8">ยังไม่ได้เลือกงานที่จะพิมพ์</div>', n: 0, pw, land, empty: 1 };
    const cols = printColumns(); const tw = cols.reduce((a, c) => a + c.w, 0) * 1.25;
    let d0, d1;
    if (v.range === 'dd') { const dd = KP.dn(p.dataDate); d0 = dd - 14; d1 = dd + 56; }
    else { d0 = Infinity; d1 = -Infinity; for (const i of rows) { const t = p.tasks[i]; if (i < 0 || !t) continue; d0 = Math.min(d0, t._es); d1 = Math.max(d1, t._ef); const b = KP.dn(K.blOf(t).f); if (b != null) d1 = Math.max(d1, b); } d0 -= 3; d1 += 10; }
    const fit = +v.fit;
    // scale content to fill the page: grow text/rows up to 1.8x when there is room; paginate when it would get smaller than 100%
    // standard print text: 12px (= 9 pt) on rows of 26px; content may grow to fill the page (max 1.3x) but never shrinks — extra rows/days go to new pages
    const FS = 12, hdr = Math.round(FS * 3.4);
    cols.forEach(c => c.w = Math.round(c.w * 1.25)); const twS = cols.reduce((a, c) => a + c.w, 0);
    // row height 22–26px (text stays 12px): use the tighter spacing only when it saves a page, so no page holds just a few leftover rows
    const avail0 = chh - hdr, pagesMin = Math.max(1, Math.ceil(rows.length / Math.floor(avail0 / 22)));
    const rh = Math.max(22, Math.min(26, Math.floor(avail0 / Math.ceil(rows.length / pagesMin))));
    let k = Math.min(1.3, chh / (hdr + rows.length * rh)); if (k < 1) k = 1;
    let cwb = cw / k, chb = chh / k;
    if (v.labels === '1' && fit) { const d1max = d1 + Math.ceil((d1 - d0) * .35); for (let it = 0; it < 4; it++) {
      const pxt = Math.max(1.6, (cwb * fit - twS) / (d1 - d0)); let need = d1;
      for (const i of rows) { const t = p.tasks[i]; if (i < 0 || !t) continue; need = Math.max(need, t._ef + 1 + (t.name.length * FS * .55 + 14) / pxt); }
      // never let the room for names push the timeline onto an extra page: names near the edge are drawn left of their bars
      const d1fit = d0 + Math.floor((cwb * fit - twS) / 1.6);
      d1 = Math.max(d1, Math.min(d1max, Math.ceil(need), d1fit));
    } }
    const days = d1 - d0;
    // with few rows the content is enlarged; if that would push the timeline onto an extra page, enlarge less (never below 100%)
    if (fit && k > 1) { const kMax = cw * fit / (twS + 1.6 * days); if (k > kMax) { k = Math.max(1, kMax); cwb = cw / k; chb = chh / k; } }
    let px = fit ? (cwb * fit - twS) / days : 14;
    let pagesH = fit || Math.ceil((twS + days * px) / cwb);
    if (px < 1.6) { px = 1.6; pagesH = Math.ceil((twS + days * px) / cwb); }   // never squash the timeline: continue on more pages
    const rowsPerPage = Math.max(1, Math.floor((chb - hdr) / rh));
    const pagesV = Math.ceil(rows.length / rowsPerPage);
    const pages = [];
    for (let vi = 0; vi < pagesV; vi++) for (let hi = 0; hi < pagesH; hi++) {
      const r0 = vi * rowsPerPage, r1 = Math.min(rows.length, r0 + rowsPerPage);
      const showTable = hi === 0, startX = hi * cwb;
      const dA = showTable ? d0 : d0 + Math.floor((startX - twS) / px), dB = Math.min(d1, d0 + Math.ceil(((hi + 1) * cwb - twS) / px));
      if (dA >= d1) continue;
      pages.push({ spec: { rows, r0, r1, d0: dA, d1: Math.max(dA + 1, dB), px, cols, showTable, rh, fs: FS, labels: v.labels === '1', k, show }, vi, hi }); // drawn on demand (preview draws only the pages on screen)
    }
    const n = pages.length;
    const chip = (bg, t, st) => '<span style="display:inline-flex;align-items:center;gap:5px"><i style="display:inline-block;width:18px;height:8px;border-radius:3px;background:' + bg + (st || '') + '"></i>' + t + '</span>';
    // one chip per main group (level-1) that is printed, in the same colour as its bars
    const GPc = ['#2563eb', '#7c3aed', '#0d9488', '#ea580c', '#db2777', '#16a34a', '#0891b2', '#ca8a04', '#4f46e5', '#be123c'];
    let grpLegend = '', gN = -1;
    p.tasks.forEach((t, i) => { if (t.level !== 1) return; gN++; if (!incA[i] || !(ends[i] > i + 1)) return; const nm = t.name.length > 26 ? t.name.slice(0, 25) + '…' : t.name; grpLegend += chip(GPc[gN % GPc.length], esc(nm)); });
    const legend = v.legend === '1' ? '<span style="display:inline-flex;gap:12px;align-items:center;font-size:9.5px;color:#334155">' + grpLegend + (show.crit ? chip('#e11d48', 'วิกฤต') : '') + (show.done ? chip('repeating-linear-gradient(45deg,#475569 0 3px,#94a3b8 3px 5px)', 'ส่วนที่เสร็จ') : '') + (show.bl ? chip('#f59e0b', 'Baseline', ';height:3px') : '') + (show.ms ? '<span><span style="color:#f59e0b">◆</span> Milestone</span>' : '') + (show.dd ? '<span><span style="color:#e11d48;font-weight:700">┆</span> Data Date</span>' : '') + '</span>' : '';
    let html = '<style>@page{size:' + v.paper + ' ' + (land ? 'landscape' : 'portrait') + ';margin:0}</style>' + pages.map((pg, k) => '<div class="pp" style="width:' + pw + 'px;height:' + ph + 'px;padding:' + M + 'px;box-sizing:border-box;font-family:inherit;color:#1b2438;background:#fff">' +
      '<div style="height:' + headH + 'px;display:flex;gap:12px;justify-content:space-between;align-items:center;background:linear-gradient(90deg,#1e3a8a,#2563eb 60%,#7c3aed);color:#fff;border-radius:8px;padding:0 14px;margin-bottom:6px">' + (br.logo ? '<img src="' + br.logo + '" style="height:' + (headH - 10) + 'px;max-width:150px;object-fit:contain">' : '') + '<div style="flex:1;line-height:1.25">' + (br.company ? '<div style="font-size:10px;color:#c7d2fe">' + esc(br.company) + '</div>' : '') + '<b style="font-size:16px">' + esc(v.header) + '</b></div><span style="font-size:11px;color:#e0e7ff;text-align:right">เริ่ม <b>' + F(p._r.start) + '</b> · เสร็จ <b>' + F(p._r.finish) + '</b><br>ความก้าวหน้า <b style="font-size:14px;color:#fde68a">' + p._r.pct.toFixed(1) + '%</b></span></div>' +
      '<div style="height:' + chh + 'px;overflow:hidden" class="pgx" data-pg="' + k + '"></div>' +
      (v.sign === 'all' ? '<div style="height:' + signH + 'px">' + signBlock() + '</div>' : '') +
      '<div style="height:' + (footH - (v.sign === 'all' ? signH : 0) - 6) + 'px;display:flex;justify-content:space-between;align-items:center;border-top:1px solid #d9dfea;margin-top:6px;font-size:9.5px;color:#56627c"><span>' + esc(v.footer) + '</span>' + legend + '<span>หน้า ' + (k + 1 + (v.cover ? 1 : 0)) + ' / ' + (n + (v.cover ? 1 : 0) + (v.sign === 'last' ? 1 : 0)) + (pagesH > 1 ? ' (แถว ' + (pg.vi + 1) + ', ช่วงเวลา ' + (pg.hi + 1) + ')' : '') + '</span></div></div>').join('');
    const pageWrap = inner => '<div class="pp" style="width:' + pw + 'px;height:' + ph + 'px;padding:' + (M + 8) + 'px;box-sizing:border-box;color:#1b2438;background:#fff"><div class="rep" style="max-width:none;padding:0;border-radius:0;zoom:' + Math.min(1.3, pw / 1150, (ph - 2 * M - 16) / 980).toFixed(3) + '">' + inner + '</div></div>';
    if (v.cover) html = html.replace('</style>', '</style>' + pageWrap(execHTML()));
    if (v.sign === 'last') html += (pageWrap(brandHead('การรับรองแผนงาน') + '<p style="margin:30px 0 60px;font-size:13px">แผนงานฉบับนี้จัดทำ ณ Data Date ' + FD(p.dataDate) + ' ประกอบด้วย ' + leaves().length + ' งาน ระยะเวลา ' + F(p._r.start) + ' – ' + F(p._r.finish) + '</p>' + signBlock()));
    const svgAt = k => pages[k] ? (pages[k].svg || (pages[k].svg = renderSVG(pages[k].spec))) : '';
    const full = () => html.replace(/(<div style="height:\d+px;overflow:hidden" class="pgx" data-pg="(\d+)">)(<\/div>)/g, (m, a, k, b) => a + svgAt(+k) + b);
    return { html, n: n + (v.cover ? 1 : 0) + (v.sign === 'last' ? 1 : 0), pw, land, svgAt, full };
    }
    // header/footer: a text typed for one project must not appear on another project's printout; untouched texts are rebuilt each time (fresh Data Date / print date)
    const autoHdr = p.name, autoFtr = 'Data Date ' + FD(p.dataDate) + ' · พิมพ์ ' + today();
    const hdr0 = (U.pHeader && U.pHeaderFor === p.name) ? U.pHeader : autoHdr;
    const ftr0 = (U.pFooter && U.pFooterFor === p.name) ? U.pFooter : autoFtr;
    const sel = (n, opts, cur) => '<select name="' + n + '">' + opts.map(o => '<option value="' + o[0] + '"' + (String(cur) === String(o[0]) ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select>';
    const form = '<div class="form" style="grid-template-columns:1fr 1fr">' +
      '<label>ขนาดกระดาษ' + sel('paper', Object.keys(PAPER).map(k => [k, k]), U.pPaper || 'A3') + '</label>' +
      '<label>แนวกระดาษ' + sel('orient', [['l', 'แนวนอน'], ['p', 'แนวตั้ง']], U.pOrient || 'l') + '</label>' +
      '<label>ช่วงเวลา' + sel('range', [['all', 'ตามงานที่เลือก'], ['dd', 'Data Date −2 ถึง +8 สัปดาห์']], 'all') + '</label>' +
      '<label>พอดีกระดาษ (กว้าง)' + sel('fit', [['1', '1 หน้า'], ['2', '2 หน้า'], ['3', '3 หน้า'], ['0', 'ตามมาตราส่วนหน้าจอ']], '1') + '</label>' +
      '<label>แถวที่พิมพ์' + sel('rows', [['all', 'ทุกงาน'], ['view', 'ตามที่แสดง (ตัวกรอง/ยุบ)']], 'all') + '</label>' +

      '<label class="w2">หัวกระดาษ<input name="header" value="' + esc(hdr0) + '"></label>' +
      '<label class="w2">ท้ายกระดาษ (ซ้าย)<input name="footer" value="' + esc(ftr0) + '"></label>' +
      '<label>หน้าปก' + sel('cover', [['', 'ไม่มี'], ['exec', 'สรุปผู้บริหาร']], U.pCover || '') + '</label>' +
      '<label>ช่องลงนาม' + sel('sign', [['', 'ไม่มี'], ['last', 'หน้าสุดท้าย'], ['all', 'ทุกหน้า']], U.pSign || '') + '</label>' +
      '<label class="w2">คำอธิบายสัญลักษณ์ท้ายหน้า' + sel('legend', [['1', 'แสดง'], ['0', 'ไม่แสดง']], '1') + '</label>' +
      '<label>โลโก้ (PNG/JPG)<input type="file" id="pLogo" accept="image/png,image/jpeg"></label>' +
      '<label class="w2">บริษัท / หน่วยงาน<input name="company" value="' + esc(br.company || '') + '"></label>' +
      '<label>ผู้จัดทำ<input name="prep" value="' + esc(br.prep || '') + '"></label><label>ผู้ตรวจสอบ<input name="chk" value="' + esc(br.chk || '') + '"></label>' +
      '<label>ผู้อนุมัติ<input name="appr" value="' + esc(br.appr || '') + '"></label>' +
      (br.logo ? '<label>โลโก้ปัจจุบัน<div class="ro" style="display:flex;gap:8px;align-items:center"><img src="' + br.logo + '" style="height:20px">' + sel('logoKeep', [['1', 'ใช้'], ['0', 'ลบ']], '1') + '</div></label>' : '') +
      '</div>';
    let el = $('#pv'); if (!el) { el = document.createElement('div'); el.id = 'pv'; document.body.appendChild(el); }
    el.innerHTML = '<div class="pvbox"><div class="pvhead"><div><h3>' + (direct ? 'พิมพ์ Gantt' : 'ส่งออก PDF') + '</h3><div class="mut" style="font-size:12.5px" id="pdInfo">กำลังสร้างตัวอย่าง…</div></div><span style="flex:1"></span>' +
      '<span class="mut" id="pdBusy" style="font-size:12px"></span><button class="btn" data-z="-1">−</button><span id="pvz" class="mut" style="min-width:52px;text-align:center"></span><button class="btn" data-z="1">+</button><button class="btn" data-z="0">พอดีจอ</button></div>' +
      '<div class="pd"><div class="pdside">' +
      '<div class="pdsec"><div class="pdtt">เลือกงานที่จะพิมพ์ <span class="mut" id="pdCnt"></span></div>' +
      '<div class="pdlab">พิมพ์งานประเภท <span class="mut">(กดเพื่อเปิด/ปิด)</span></div><div class="pdchips" id="pdFlt"></div>' +
      '<div class="pdlab">แสดงบนแผนภูมิ <span class="mut">(กดเพื่อเปิด/ปิด)</span></div><div class="pdchips" id="pdShow"></div>' +
      '<div class="pdlab">เลือกหมวด / งาน</div><div class="pdq"><button class="btn" data-q="all">เลือกทั้งหมด</button><button class="btn" data-q="none">ไม่เลือกเลย</button><button class="btn" data-q="exp">ขยายทุกหมวด</button><button class="btn" data-q="col">ยุบทุกหมวด</button></div>' +
      '<div class="pdtree" id="pdTree"></div></div><details open class="pdsec"><summary>ตั้งค่าหน้ากระดาษ</summary>' + form + '</details></div>' +
      '<div class="pvbody paper pdview"><div class="pvin"></div></div></div>' +
      '<div class="pvfoot"><span class="mut">ปรับค่าหรือติ๊กเลือกงานทางซ้าย ตัวอย่างทางขวาเปลี่ยนทันที</span><span style="flex:1"></span><button class="btn" data-a="0">ยกเลิก</button><button class="btn pri" data-a="1">' + (direct ? 'พิมพ์' : 'บันทึก PDF') + '</button></div></div>';
    el.style.display = 'flex';
    const inn = el.querySelector('.pvin'), view = el.querySelector('.pdview'), tree = el.querySelector('#pdTree');
    let z = 0, cur = null, newLogo = null;
    const vals = () => { const o = {}; el.querySelectorAll('.pdside [name]').forEach(i => o[i.name] = i.value); o.labels = show.labels ? '1' : '0'; return o; };
    const FLT = [['crit', 'งานวิกฤต', '#e11d48'], ['ncrit', 'งานไม่วิกฤต', '#2563eb'], ['done', 'เสร็จแล้ว', '#64748b'], ['prog', 'กำลังทำ', '#0d9488'], ['todo', 'ยังไม่เริ่ม', '#7c3aed'], ['ms', 'Milestone', '#f59e0b']];
    const SHW = [['labels', 'ชื่องานบนแท่ง', '#94a3b8'], ['crit', 'สีแดงงานวิกฤต', '#e11d48'], ['done', 'ส่วนที่เสร็จ (ลายขีด)', '#64748b'], ['pct', '% บนแท่ง', '#0d9488'], ['bl', 'Baseline', '#f59e0b'], ['ms', 'สัญลักษณ์ Milestone ◆', '#f59e0b'], ['dd', 'เส้น Data Date', '#e11d48'], ['links', 'เส้นความสัมพันธ์', '#64748b'], ['dl', 'Deadline ▼', '#16a34a']];
    const drawChips = () => {
      const cnt = k => T.filter((t, i) => !isSum(i) && (k === 'crit' ? t._crit : k === 'ncrit' ? !t._crit : k === 'done' ? +t.pct >= 100 : k === 'prog' ? +t.pct > 0 && +t.pct < 100 : k === 'todo' ? !(+t.pct > 0) : t._ms)).length;
      el.querySelector('#pdFlt').innerHTML = FLT.map(([k, t, c]) => '<button class="pdchip' + (flt[k] ? ' on' : '') + '" data-f="' + k + '" style="--c:' + c + '"><i></i>' + t + ' <span>' + cnt(k) + '</span></button>').join('');
      el.querySelector('#pdShow').innerHTML = SHW.map(([k, t, c]) => '<button class="pdchip' + (show[k] ? ' on' : '') + '" data-s="' + k + '" style="--c:' + c + '"><i></i>' + t + '</button>').join('');
    };
    const applyBrand = v => { Object.assign(br, { company: v.company, prep: v.prep, chk: v.chk, appr: v.appr, logo: newLogo || (v.logoKeep === '0' ? '' : orig.logo || '') }); };
    const zoomTxt = () => { inn.style.zoom = z; el.querySelector('#pvz').textContent = Math.round(z * 100) + '%'; };
    const fitZ = () => { if (cur) { z = Math.max(.15, Math.min(2, (view.clientWidth - 40) / cur.pw)); zoomTxt(); } };
    function render() {
      const v = vals(); applyBrand(v); calcInc();
      const t0 = performance.now(); const st = view.scrollTop / Math.max(1, view.scrollHeight);
      cur = build(v); cur.v = v;
      inn.innerHTML = cur.html; if (!z) fitZ(); else zoomTxt(); view.scrollTop = st * view.scrollHeight;
      // draw only the pages that come into view (a big plan can have hundreds of pages)
      if (render.io) render.io.disconnect();
      const c0 = cur; render.io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !e.target.firstChild) e.target.innerHTML = c0.svgAt(+e.target.dataset.pg); }), { root: view, rootMargin: '1200px 0px' });
      inn.querySelectorAll('.pgx').forEach(x => render.io.observe(x));
      const nl = T.filter((t, i) => !isSum(i) && incA[i]).length, al = T.filter((t, i) => !isSum(i)).length;
      el.querySelector('#pdInfo').textContent = (cur.empty ? 'ยังไม่ได้เลือกงาน' : cur.n + ' หน้า') + ' · ' + v.paper + ' ' + (cur.land ? 'แนวนอน' : 'แนวตั้ง') + ' · ' + nl + '/' + al + ' งาน';
      el.querySelector('#pdBusy').textContent = ''; render.ms = performance.now() - t0;
    }
    let h = 0; const later = (ms) => { el.querySelector('#pdBusy').textContent = 'กำลังอัปเดตตัวอย่าง…'; clearTimeout(h); h = setTimeout(render, ms == null ? 180 : ms); };
    function drawTree() {
      let out = '', skip = -1;
      for (let i = 0; i < N; i++) {
        if (i < skip) continue;
        const t = T[i], s = isSum(i);
        let ch = '', cls = '';
        if (s) { const [c, a] = leafStat(i); ch = c && c === a ? ' checked' : ''; cls = c && c < a ? ' data-ind="1"' : ''; if (!open.has(t.uid)) skip = ends[i]; }
        else ch = inc.has(t.uid) ? ' checked' : '';
        const col = !s && !pass(t) ? ' style="opacity:.38;text-decoration:line-through"' : t._crit && !s ? ' style="color:#fb7185"' : '';
        out += '<div class="pdr' + (s ? ' sum' : '') + '" style="padding-left:' + (6 + (t.level - 1) * 16) + 'px">' +
          (s ? '<span class="pdx" data-tog="' + i + '">' + (open.has(t.uid) ? '▾' : '▸') + '</span>' : '<span class="pdx"></span>') +
          '<label><input type="checkbox" data-c="' + i + '"' + ch + cls + '><span class="pdc">' + esc(K.wbsNo[t.uid] || t.code || '') + '</span><span' + col + '>' + esc(t.name) + '</span>' + (s ? ' <span class="mut">(' + leafStat(i).join('/') + ')</span>' : '') + '</label></div>';
      }
      tree.innerHTML = out; tree.querySelectorAll('[data-ind]').forEach(c => c.indeterminate = true);
      const nl = T.filter((t, i) => !isSum(i) && inc.has(t.uid) && pass(t)).length; el.querySelector('#pdCnt').textContent = '(' + nl + ' งาน)';
    }
    tree.onclick = e => { const tg = e.target.closest('[data-tog]'); if (tg) { const u = T[+tg.dataset.tog].uid; open.has(u) ? open.delete(u) : open.add(u); drawTree(); } };
    tree.onchange = e => { const c = e.target.closest('[data-c]'); if (!c) return; const i = +c.dataset.c; if (isSum(i)) { for (let j = i + 1; j < ends[i]; j++) if (!isSum(j)) c.checked ? inc.add(T[j].uid) : inc.delete(T[j].uid); } else c.checked ? inc.add(T[i].uid) : inc.delete(T[i].uid); drawTree(); later(60); };
    const side = el.querySelector('.pdside');
    side.addEventListener('input', e => { if (e.target.closest('.pdtree')) return; later(e.target.tagName === 'INPUT' ? 350 : 60); });
    side.addEventListener('change', e => { if (e.target.closest('.pdtree') || e.target.type === 'file') return; later(60); });
    const fi = el.querySelector('#pLogo'); fi.onchange = () => { const f = fi.files[0]; if (!f) return; if (f.size > 600000) { toast('ไฟล์โลโก้ใหญ่เกิน 600 KB'); fi.value = ''; return; } const rd = new FileReader(); rd.onload = () => { newLogo = rd.result; later(10); }; rd.readAsDataURL(f); };
    el.querySelector('.pdside').addEventListener('click', e => { const b = e.target.closest('[data-f],[data-s]'); if (!b) return; const o = b.dataset.f ? flt : show, k = b.dataset.f || b.dataset.s; o[k] = o[k] ? 0 : 1; drawChips(); drawTree(); later(30); });
    drawChips(); drawTree(); setTimeout(render, 30);
    const ok = await new Promise(res => {
      const key = e => { if (e.key === 'Escape') { e.stopPropagation(); fin(false); } };
      const fin = r => { document.removeEventListener('keydown', key, true); res(r); };
      document.addEventListener('keydown', key, true);
      el.querySelector('.pvhead').onclick = e => { const b = e.target.closest('[data-z]'); if (!b) return; if (b.dataset.z === '0') fitZ(); else { z = Math.max(.15, Math.min(3, z * (b.dataset.z === '1' ? 1.25 : .8))); zoomTxt(); } };
      el.querySelector('.pdq').onclick = e => { const b = e.target.closest('[data-q]'); if (!b) return; const q = b.dataset.q;
        if (q === 'exp') { T.forEach((t, i) => isSum(i) && open.add(t.uid)); drawTree(); return; } if (q === 'col') { open.clear(); drawTree(); return; }
        inc.clear(); if (q === 'all') { T.forEach((t, i) => { if (!isSum(i)) inc.add(t.uid); }); Object.keys(flt).forEach(k => flt[k] = 1); drawChips(); } drawTree(); later(30); };
      el.querySelector('.pvfoot').onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === '1' && h) { clearTimeout(h); render(); } if (b.dataset.a === '1' && (!cur || cur.empty)) return toast('ยังไม่ได้เลือกงานที่จะพิมพ์'); fin(b.dataset.a === '1'); };
    });
    const v = cur && cur.v;
    el.style.display = 'none'; el.innerHTML = '';
    if (!ok || !v) { Object.keys(br).forEach(k => delete br[k]); Object.assign(br, orig); return; }
    Object.assign(U, { pPaper: v.paper, pOrient: v.orient, pHeader: v.header !== autoHdr ? v.header : '', pHeaderFor: p.name, pFooter: v.footer !== autoFtr ? v.footer : '', pFooterFor: p.name, pCover: v.cover, pSign: v.sign }); K.saveUI();
    K.setDirty(true);
    if (render.io) render.io.disconnect();
    $('#printArea').innerHTML = cur.full();
    const n = cur.n;
    document.body.classList.add('printing');
    await new Promise(r => setTimeout(r, 120));
    const opt = { pageSize: v.paper, landscape: cur.land };
    try { if (direct) await K.api.print(opt); else { const r = await K.api.pdf((p.name || 'plan').replace(/[\\/:*?"<>|]/g, '') + '.pdf', opt); if (r) toast('ส่งออก PDF ' + n + ' หน้าแล้ว'); } }
    finally { document.body.classList.remove('printing'); $('#printArea').innerHTML = ''; }
  }
  async function exportPNGFull() {
    const p = P(); const rows = K.__rows(); const cols = printColumns();
    const d0 = p._r.start - 3, d1 = p._r.finish + 10; let px = K.UI.zoom <= 1 ? 8 : 4;
    const tw = cols.reduce((a, c) => a + c.w, 0); if ((tw + (d1 - d0) * px) * rows.length * 20 * 9 > 2.4e8) px = 2;
    const can = renderBlock({ rows, r0: 0, r1: rows.length, d0, d1, px, cols, showTable: true, rh: 20, labels: true, scale: 3 });
    const url = can.toDataURL('image/png');
    if (!(await K.preview('ตัวอย่างภาพ Gantt (PNG)', '<img src="' + url + '" style="display:block;background:#fff">', { zoom: can.width, ok: 'บันทึกภาพ', info: can.width + ' × ' + can.height + ' พิกเซล' }))) return;
    const r = await K.api.save({ text: url, defaultName: (p.name || 'plan').replace(/[\\/:*?"<>|]/g, '') + '.png', kind: 'png' });
    if (r) toast('ส่งออกภาพแล้ว: ' + r.name);
  }

  // ================= Excel export =================
  function xlPreview(wb) {
    const argb = c => c && c.argb ? '#' + c.argb.slice(2) : '';
    return wb.worksheets.map(ws => {
      const nc = Math.min(ws.columnCount, 70), nr = Math.min(ws.rowCount, 150);
      let h = '<h4 style="margin:14px 0 6px">ชีต: ' + esc(ws.name) + '</h4><div style="overflow:auto;max-height:62vh;border:1px solid var(--line)"><table class="xl"><tr><td class="rh"></td>';
      for (let c = 1; c <= nc; c++) { let n = '', x = c; while (x > 0) { n = String.fromCharCode(65 + (x - 1) % 26) + n; x = Math.floor((x - 1) / 26); } h += '<td class="rh" style="min-width:' + Math.round((ws.getColumn(c).width || 9) * 7) + 'px">' + n + '</td>'; }
      h += '</tr>';
      for (let r = 1; r <= nr; r++) {
        const row = ws.getRow(r); h += '<tr' + (row.height ? ' style="height:' + Math.round(row.height * 1.33) + 'px"' : '') + '><td class="rh">' + r + '</td>';
        for (let c = 1; c <= nc; c++) {
          const cell = row.getCell(c); let v = cell.value;
          if (cell.isMerged && cell.master && cell.master.address !== cell.address) { h += '<td style="border-left-color:transparent"></td>'; continue; }
          if (v instanceof Date) v = F(Math.round(v.getTime() / 86400000)); else if (typeof v === 'number' && /%/.test(cell.numFmt || '')) v = Math.round(v * 100) + '%'; else if (typeof v === 'number' && /#,##0/.test(cell.numFmt || '')) v = num(v); else if (v && typeof v === 'object') v = v.text || v.result || '';
          const st = []; const bg = cell.fill && cell.fill.fgColor ? argb(cell.fill.fgColor) : ''; if (bg) st.push('background:' + bg);
          if (cell.font) { if (cell.font.bold) st.push('font-weight:700'); if (cell.font.color) st.push('color:' + argb(cell.font.color)); if (cell.font.size) st.push('font-size:' + cell.font.size + 'px'); }
          if (cell.alignment && cell.alignment.indent) st.push('padding-left:' + (5 + cell.alignment.indent * 12) + 'px');
          if (cell.alignment && cell.alignment.textRotation) { st.push('writing-mode:vertical-rl;transform:rotate(180deg);height:46px'); }
          h += '<td' + (st.length ? ' style="' + st.join(';') + '"' : '') + '>' + esc(v == null ? '' : v) + '</td>';
        }
        h += '</tr>';
      }
      return h + '</table></div>' + (ws.rowCount > nr ? '<p class="mut">… แสดง ' + nr + ' จาก ' + ws.rowCount + ' แถว</p>' : '');
    }).join('');
  }
  async function exportExcel() {
    if (!window.ExcelJS) return toast('ไม่พบไลบรารี Excel');
    const p = P(); const wb = new ExcelJS.Workbook(); wb.creator = 'KenPlan'; wb.created = new Date();
    const ws = wb.addWorksheet('แผนงาน', { views: [{ state: 'frozen', xSplit: 3, ySplit: 2 }], properties: { outlineLevelRow: 1 } });
    const toDate = d => d == null ? null : new Date(d * 86400000);
    const base = [['WBS', 8], ['รหัส', 10], ['ชื่องาน', 44], ['ระยะเวลา', 9], ['%', 7], ['เริ่ม', 11], ['เสร็จ', 11], ['Total Float', 9], ['งานก่อนหน้า', 22], ['BL เริ่ม', 11], ['BL เสร็จ', 11], ['ส่วนต่าง', 8], ['ผู้รับผิดชอบ', 14], ['ทรัพยากร', 22], ['งบประมาณ', 14]];
    const extra = (p.codes || []).map(c => [c.name, 12]).concat((p.fields || []).map(f => [f.name, 14]));
    const weeks = []; { let d = p._r.start - ((KP.wd(p._r.start) + 6) % 7); while (d <= p._r.finish) { weeks.push(d); d += 7; } }
    const hdr = base.concat(extra);
    ws.mergeCells(1, 1, 1, hdr.length); ws.getCell(1, 1).value = p.name + '  ·  Data Date ' + FD(p.dataDate) + '  ·  เสร็จ ' + F(p._r.finish) + '  ·  ' + p._r.pct.toFixed(1) + '%';
    ws.getCell(1, 1).font = { bold: true, size: 14, color: { argb: 'FF1B2438' } };
    const hr = ws.getRow(2); hdr.forEach(([h, w], i) => { hr.getCell(i + 1).value = h; ws.getColumn(i + 1).width = w; });
    weeks.forEach((d, k) => { const c = hr.getCell(hdr.length + 1 + k); c.value = toDate(d); c.numFmt = 'd mmm'; ws.getColumn(hdr.length + 1 + k).width = 4.2; c.alignment = { textRotation: 90 }; });
    hr.height = 46; hr.eachCell(c => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } }; c.alignment = Object.assign({ vertical: 'middle', wrapText: true }, c.alignment || {}); });
    p.tasks.forEach((t, i) => {
      const B = K.blOf(t);
      const vals = [K.wbsNo[t.uid], t._sum ? '' : t.code, t.name, t._d, (+t.pct || 0) / 100, toDate(t._es), toDate(t._ef), t._sum ? null : t._tf, KP.predText(p, t), toDate(KP.dn(B.s)), toDate(KP.dn(B.f)), B.f ? t._ef - KP.dn(B.f) : null, t.owner || '', (t.res || []).map(a => (p.resources.find(r => r.uid === a.r) || {}).name).filter(Boolean).join(', '), K.budget(t)]
        .concat((p.codes || []).map(c => (t.codes || {})[c.id] || ''), (p.fields || []).map(f => { const v = f.type === 'formula' ? KP.evalField(p, t, f) : (t.cf || {})[f.key]; return f.type === 'date' ? toDate(KP.dn(v)) : f.type === 'flag' ? (v ? 'ใช่' : '') : v ?? ''; }));
      const row = ws.addRow(vals);
      row.getCell(3).alignment = { indent: t.level - 1 }; row.getCell(5).numFmt = '0%';
      [6, 7, 10, 11].forEach(k => row.getCell(k).numFmt = 'dd-mmm-yy'); row.getCell(15).numFmt = '#,##0';
      if (t._sum) row.eachCell({ includeEmpty: true }, c => { c.font = { bold: true }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEEF2FA' } }; });
      else if (t._crit) { row.getCell(2).font = { color: { argb: 'FFE5484D' } }; row.getCell(3).font = { color: { argb: 'FFE5484D' } }; }
      if (B.f && t._ef - KP.dn(B.f) > 0) row.getCell(12).font = { color: { argb: 'FFE5484D' }, bold: true };
      if (t.level > 1) row.outlineLevel = Math.min(7, t.level - 1);
      // weekly bars
      weeks.forEach((d, k) => {
        if (t._ef < d || t._es > d + 6) return;
        const c = row.getCell(hdr.length + 1 + k);
        const doneTo = t._es + (t._ef - t._es + 1) * (+t.pct || 0) / 100;
        const col = t._sum ? 'FF2B3550' : t._ms ? 'FF8B5CF6' : d + 3 < doneTo ? 'FF9AA3B5' : t._crit ? 'FFE5484D' : 'FF3B7CF0';
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: col } };
        if (t._ms) { c.value = '◆'; c.font = { color: { argb: 'FFFFFFFF' } }; c.alignment = { horizontal: 'center' }; }
      });
    });
    ws.autoFilter = { from: { row: 2, column: 1 }, to: { row: 2, column: hdr.length } };
    const ddCol = weeks.findIndex(d => KP.dn(p.dataDate) >= d && KP.dn(p.dataDate) < d + 7);
    if (ddCol >= 0) ws.getColumn(hdr.length + 1 + ddCol).eachCell(c => { c.border = { left: { style: 'medium', color: { argb: 'FF2563EB' } } }; });
    // resources
    const wr = wb.addWorksheet('ทรัพยากร'); wr.columns = [{ header: 'ชื่อ', width: 24 }, { header: 'ประเภท', width: 12 }, { header: 'สูงสุด/วัน', width: 11 }, { header: 'อัตรา', width: 12 }, { header: 'จำนวนงาน', width: 11 }, { header: 'ต้นทุนรวม', width: 15 }];
    for (const r of p.resources) { const ts = leaves().filter(t => (t.res || []).some(a => a.r === r.uid)); wr.addRow([r.name, r.type === 'material' ? 'วัสดุ' : 'แรงงาน', r.max, r.rate, ts.length, ts.reduce((s, t) => s + t.res.filter(a => a.r === r.uid).reduce((q, a) => q + K.resCost(t, a), 0), 0)]).getCell(6).numFmt = '#,##0'; }
    wr.getRow(1).font = { bold: true };
    // summary
    const wsu = wb.addWorksheet('สรุป'); wsu.columns = [{ width: 28 }, { width: 22 }];
    [['โครงการ', p.name], ['เริ่ม', toDate(p._r.start)], ['เสร็จ (คาดการณ์)', toDate(p._r.finish)], ['Data Date', toDate(KP.dn(p.dataDate))], ['ความก้าวหน้า', p._r.pct / 100], ['จำนวนงาน', leaves().length], ['งานวิกฤต', p._r.critCount], ['Float ติดลบ', p._r.negFloat], ['งบประมาณรวม (BAC)', leaves().reduce((s, t) => s + K.budget(t), 0)]].forEach(r => { const row = wsu.addRow(r); row.getCell(1).font = { bold: true }; if (r[1] instanceof Date) row.getCell(2).numFmt = 'dd-mmm-yy'; });
    wsu.getCell('B5').numFmt = '0.0%'; wsu.getCell('B9').numFmt = '#,##0';
    if (!(await K.preview('ตัวอย่างไฟล์ Excel', xlPreview(wb), { ok: 'บันทึกไฟล์ Excel', info: wb.worksheets.length + ' ชีต: ' + wb.worksheets.map(w => w.name).join(', ') }))) return;
    const buf = await wb.xlsx.writeBuffer();
    let bin = ''; const u8 = new Uint8Array(buf); for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    const r = await K.api.save({ text: 'data:;base64,' + btoa(bin), defaultName: (p.name || 'plan').replace(/[\\/:*?"<>|]/g, '') + '.xlsx', kind: 'xlsx' });
    if (r) toast('ส่งออก Excel แล้ว: ' + r.name);
    return buf;
  }

  // ================= reports =================
  let repSel = 'exec', repWeeks = 2;
  const REPORTS = [['exec', 'สรุปผู้บริหาร (1 หน้า)'], ['overview', 'ภาพรวมโครงการ'], ['crit', 'งานวิกฤต'], ['late', 'งานล่าช้า'], ['upcoming', 'งานช่วงถัดไป'], ['ms', 'Milestone'], ['cost', 'ต้นทุน'], ['res', 'ทรัพยากร'], ['wbs', 'ความก้าวหน้ารายหมวด']];
  function repTable(list, cols) { return '<table><tr>' + cols.map(c => '<th>' + c[0] + '</th>').join('') + '</tr>' + list.map(t => '<tr>' + cols.map(c => '<td' + (c[2] ? ' style="text-align:right"' : '') + '>' + c[1](t) + '</td>').join('') + '</tr>').join('') + (list.length ? '' : '<tr><td colspan="' + cols.length + '" style="color:#8a95ab">ไม่มีรายการ</td></tr>') + '</table>'; }
  const cCode = ['รหัส', t => esc(t.code)], cName = ['ชื่องาน', t => esc(t.name)], cS = ['เริ่ม', t => F(t._es)], cF = ['เสร็จ', t => F(t._ef)], cD = ['ระยะ', t => t._d, 1], cP = ['%', t => Math.round(+t.pct || 0) + '%', 1], cTF = ['TF', t => '<span class="' + (t._tf < 0 ? 'neg' : '') + '">' + t._tf + '</span>', 1], cO = ['ผู้รับผิดชอบ', t => esc(t.owner || '')];
  function reportHTML(k) {
    const p = P(), r = p._r, dd = KP.dn(p.dataDate), L = leaves();
    const blF = p.tasks.reduce((m, t) => t.blFinish ? Math.max(m, KP.dn(t.blFinish)) : m, -Infinity);
    if (k === 'exec') return execHTML() + (brand().prep || brand().chk || brand().appr ? '<div style="margin-top:22px">' + signBlock() + '</div>' : '');
    const top = brandHead((REPORTS.find(x => x[0] === k) || [])[1]);
    if (k === 'overview') {
      const ms = L.filter(t => t._ms);
      const g1 = p.tasks.filter(t => t.level === 1 && t._sum);
      return top + '<div class="kp"><div>เริ่ม<b>' + F(r.start) + '</b></div><div>เสร็จคาดการณ์<b class="' + (isFinite(blF) && r.finish > blF ? 'neg' : '') + '">' + F(r.finish) + '</b></div><div>Baseline เสร็จ<b>' + (isFinite(blF) ? F(blF) : '-') + '</b></div><div>ความก้าวหน้า<b>' + r.pct.toFixed(1) + '%</b></div><div>จำนวนงาน<b>' + L.length + '</b></div><div>งานวิกฤต<b>' + r.critCount + '</b></div><div>Float ติดลบ<b>' + r.negFloat + '</b></div><div>เสร็จแล้ว<b>' + L.filter(t => +t.pct >= 100).length + '</b></div></div>' +
        '<h2>หมวดงานหลัก</h2>' + repTable(g1, [['หมวด', t => esc(t.name)], cS, cF, cD, cP]) + '<h2>Milestone</h2>' + repTable(ms, [cCode, cName, ['วันที่', t => F(t._es)], ['Baseline', t => FD(t.blFinish)], ['สถานะ', t => +t.pct >= 100 ? 'เสร็จ' : t._crit ? '<span class="neg">วิกฤต</span>' : 'ตามแผน']]);
    }
    if (k === 'crit') return top + '<h2>งานบนเส้นทางวิกฤต (' + L.filter(t => t._crit).length + ')</h2>' + repTable(L.filter(t => t._crit).sort((a, b) => a._es - b._es), [cCode, cName, cS, cF, cD, cP, cTF, cO]);
    if (k === 'late') { const late = L.filter(t => (t.blFinish && t._ef > KP.dn(t.blFinish)) || t._late).sort((a, b) => (b._ef - KP.dn(b.blFinish || KP.ds(b._ef))) - (a._ef - KP.dn(a.blFinish || KP.ds(a._ef)))); return top + '<h2>งานที่เสร็จช้ากว่า Baseline หรือเลย Deadline (' + late.length + ')</h2>' + repTable(late, [cCode, cName, cF, ['BL เสร็จ', t => FD(t.blFinish)], ['ช้า (วัน)', t => '<span class="neg">' + (t.blFinish ? t._ef - KP.dn(t.blFinish) : '') + '</span>', 1], ['Deadline', t => FD(t.deadline) + (t._late ? ' <span class="neg">เลย</span>' : '')], cP, cO]); }
    if (k === 'upcoming') { const e = dd + repWeeks * 7; const st = L.filter(t => +t.pct === 0 && t._es >= dd && t._es <= e).sort((a, b) => a._es - b._es), fi = L.filter(t => +t.pct < 100 && t._ef >= dd && t._ef <= e).sort((a, b) => a._ef - b._ef), pr = L.filter(t => +t.pct > 0 && +t.pct < 100); return top + '<h2>งานที่จะเริ่มใน ' + repWeeks + ' สัปดาห์ (' + st.length + ')</h2>' + repTable(st, [cCode, cName, cS, cF, cD, cTF, cO]) + '<h2>งานที่ต้องเสร็จใน ' + repWeeks + ' สัปดาห์ (' + fi.length + ')</h2>' + repTable(fi, [cCode, cName, cF, cP, cTF, cO]) + '<h2>งานที่กำลังดำเนินการ (' + pr.length + ')</h2>' + repTable(pr, [cCode, cName, cS, cF, cP, ['คงเหลือ', t => t._rem + ' วัน', 1], cO]); }
    if (k === 'ms') return top + '<h2>Milestone ทั้งหมด</h2>' + repTable(L.filter(t => t._ms), [cCode, cName, ['วันที่', t => F(t._es)], ['Baseline', t => FD(t.blFinish)], ['ส่วนต่าง', t => t.blFinish ? '<span class="' + (t._es - KP.dn(t.blFinish) > 0 ? 'neg' : '') + '">' + (t._es - KP.dn(t.blFinish)) + '</span>' : '', 1], ['Deadline', t => FD(t.deadline)], ['สถานะ', t => +t.pct >= 100 ? 'เสร็จ' : 'ยังไม่ถึง']]);
    if (k === 'cost') { const g1 = p.tasks.map((t, i) => [t, i]).filter(([t]) => t.level === 1 && t._sum); let tb = 0, ta = 0, te = 0; const rowsC = g1.map(([t, i]) => { const e = KP.descEnd(p, i); let b = 0, a = 0, ev = 0; for (let j = i + 1; j < e; j++) if (!p.tasks[j]._sum) { const x = p.tasks[j]; b += K.budget(x); a += +x.aCost || 0; ev += K.budget(x) * (+x.pct || 0) / 100; } tb += b; ta += a; te += ev; return { name: t.name, b, a, ev }; }); return top + '<h2>ต้นทุนตามหมวดงาน (บาท)</h2><table><tr><th>หมวด</th><th style="text-align:right">งบประมาณ (BAC)</th><th style="text-align:right">มูลค่างานที่ได้ (EV)</th><th style="text-align:right">ต้นทุนจริง (AC)</th><th style="text-align:right">CPI</th></tr>' + rowsC.map(x => '<tr><td>' + esc(x.name) + '</td><td style="text-align:right">' + num(x.b) + '</td><td style="text-align:right">' + num(x.ev) + '</td><td style="text-align:right">' + num(x.a) + '</td><td style="text-align:right">' + (x.a ? (x.ev / x.a).toFixed(2) : '-') + '</td></tr>').join('') + '<tr style="font-weight:700"><td>รวม</td><td style="text-align:right">' + num(tb) + '</td><td style="text-align:right">' + num(te) + '</td><td style="text-align:right">' + num(ta) + '</td><td style="text-align:right">' + (ta ? (te / ta).toFixed(2) : '-') + '</td></tr></table>'; }
    if (k === 'res') return top + '<h2>ทรัพยากร</h2><table><tr><th>ชื่อ</th><th>ประเภท</th><th style="text-align:right">สูงสุด/วัน</th><th style="text-align:right">งาน</th><th style="text-align:right">คน-วันรวม</th><th style="text-align:right">ต้นทุนรวม</th></tr>' + p.resources.map(rs => { const ts = L.filter(t => (t.res || []).some(a => a.r === rs.uid)); const pd = ts.reduce((s, t) => s + t.res.filter(a => a.r === rs.uid).reduce((q, a) => q + (+a.units || 0) * t._d, 0), 0); return '<tr><td>' + esc(rs.name) + '</td><td>' + (rs.type === 'material' ? 'วัสดุ' : 'แรงงาน') + '</td><td style="text-align:right">' + rs.max + '</td><td style="text-align:right">' + ts.length + '</td><td style="text-align:right">' + num(pd, 1) + '</td><td style="text-align:right">' + num(ts.reduce((s, t) => s + t.res.filter(a => a.r === rs.uid).reduce((q, a) => q + K.resCost(t, a), 0), 0)) + '</td></tr>'; }).join('') + '</table>';
    if (k === 'wbs') return top + '<h2>ความก้าวหน้าตามโครงสร้างงาน</h2>' + repTable(p.tasks.filter(t => t._sum), [['WBS', t => esc(K.wbsNo[t.uid])], ['หมวด', t => '<span style="padding-left:' + (t.level - 1) * 14 + 'px">' + esc(t.name) + '</span>'], cS, cF, cD, ['ความก้าวหน้า', t => '<span style="display:inline-block;width:90px;height:7px;background:#e1e6f0;border-radius:4px;vertical-align:middle;margin-right:6px"><span style="display:block;height:7px;width:' + t.pct + '%;background:#2563eb;border-radius:4px"></span></span>' + Math.round(t.pct) + '%']]);
    return top;
  }
  K.EXT.rep = function () {
    OV.innerHTML = '<div class="vh"><div><h2>รายงาน</h2><p>รายงานสำเร็จรูป พิมพ์หรือบันทึกเป็น PDF ได้</p></div><div class="act">' + (repSel === 'upcoming' ? '<select id="rpW" style="height:32px">' + [1, 2, 4, 8].map(w => '<option value="' + w + '"' + (w === repWeeks ? ' selected' : '') + '>' + w + ' สัปดาห์</option>').join('') + '</select>' : '') + '<button class="btn" id="rpPrint">' + K.ic('print') + 'พิมพ์</button><button class="btn pri" id="rpPdf">PDF</button></div></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px">' + REPORTS.map(([k, t]) => '<button class="btn' + (k === repSel ? ' pri' : '') + '" data-rp="' + k + '">' + t + '</button>').join('') + '</div><div class="rep" id="repBody">' + reportHTML(repSel) + '</div>';
    OV.querySelectorAll('[data-rp]').forEach(b => b.onclick = () => { repSel = b.dataset.rp; K.EXT.rep(); });
    if ($('#rpW')) $('#rpW').onchange = e => { repWeeks = +e.target.value; K.EXT.rep(); };
    const out = async direct => {
      $('#printArea').innerHTML = '<style>@page{size:A4 portrait;margin:12mm}</style><div class="rep" style="max-width:none;padding:0;border-radius:0">' + reportHTML(repSel) + '</div>';
      const pv = '<div class="pp" style="width:794px;min-height:1123px;padding:45px;background:#fff;color:#1b2438"><div class="rep" style="max-width:none;padding:0;border-radius:0">' + reportHTML(repSel) + '</div></div>';
      if (!(await K.preview(direct ? 'ตัวอย่างก่อนพิมพ์รายงาน' : 'ตัวอย่าง PDF รายงาน', pv, { paper: true, zoom: 794, ok: direct ? 'พิมพ์' : 'บันทึก PDF', info: (REPORTS.find(x => x[0] === repSel) || [])[1] + ' · A4 แนวตั้ง' }))) { $('#printArea').innerHTML = ''; return; }
      document.body.classList.add('printing'); await new Promise(r => setTimeout(r, 80));
      try { if (direct) await K.api.print({ pageSize: 'A4', landscape: false }); else { const r = await K.api.pdf((P().name + ' - ' + (REPORTS.find(x => x[0] === repSel) || [])[1]).replace(/[\\/:*?"<>|]/g, '') + '.pdf', { pageSize: 'A4', landscape: false }); if (r) toast('บันทึก PDF แล้ว'); } }
      finally { document.body.classList.remove('printing'); $('#printArea').innerHTML = ''; }
    };
    $('#rpPrint').onclick = () => out(true); $('#rpPdf').onclick = () => out(false);
  };

  // ================= Monte Carlo =================
  let mcRes = null, mcRun = false;
  K.EXT.mc = function () {
    const p = P(), S = p.settings.mc = p.settings.mc || { n: 1000, opt: -10, pess: 30, dist: 'tri' };
    const L = leaves().filter(t => +t.pct < 100 && !t._ms);
    let res = '';
    if (mcRes) {
      const r = mcRes, fmtP = q => F(r.sorted[Math.min(r.sorted.length - 1, Math.floor(q * r.sorted.length))]);
      const det = p._r.finish, pDet = r.sorted.filter(x => x <= det).length / r.sorted.length * 100;
      const dl = KP.dn(p.deadline) ?? null, blF = p.tasks.reduce((m, t) => t.blFinish ? Math.max(m, KP.dn(t.blFinish)) : m, -Infinity);
      res = '<div class="cards">' + K.card('P50 (มัธยฐาน)', fmtP(.5), 'โอกาส 50% เสร็จภายในวันนี้', 'b') + K.card('P80', fmtP(.8), 'แนะนำใช้วางแผน/เผื่อเวลา', 'y') + K.card('P90', fmtP(.9), 'ค่อนข้างปลอดภัย', 'g') + K.card('แผนปัจจุบัน', F(det), 'โอกาสเสร็จทัน ' + pDet.toFixed(0) + '%', pDet < 50 ? 'c' : 'g') +
        (dl != null ? K.card('กำหนดเสร็จตามสัญญา', F(dl), 'โอกาสทัน ' + (r.sorted.filter(x => x <= dl).length / r.sorted.length * 100).toFixed(0) + '%', 'c') : '') + (isFinite(blF) ? K.card('Baseline', F(blF), 'โอกาสทัน ' + (r.sorted.filter(x => x <= blF).length / r.sorted.length * 100).toFixed(0) + '%') : '') + '</div>' +
        '<div class="grid2"><div class="box"><h3>การกระจายของวันเสร็จ (' + r.sorted.length + ' รอบ)</h3><canvas class="chart" id="mcH"></canvas><div class="legend"><span><i style="background:' + K.C.acc2 + '"></i>จำนวนรอบ</span><span><i style="background:' + K.C.ok + '"></i>ความน่าจะเป็นสะสม</span><span><i style="background:' + K.C.crit + '"></i>แผนปัจจุบัน</span></div></div>' +
        '<div class="box"><h3>Criticality Index (โอกาสที่งานจะอยู่บนเส้นทางวิกฤต)</h3><table class="dt">' + r.crit.slice(0, 14).map(([u, c]) => { const t = p.tasks.find(x => x.uid === u); return t ? '<tr class="click" data-sel="' + u + '"><td>' + esc(t.code) + '</td><td>' + esc(t.name) + '</td><td style="width:40%"><div style="height:8px;border-radius:4px;background:var(--line)"><div style="height:8px;border-radius:4px;width:' + (c * 100) + '%;background:var(--crit)"></div></div></td><td style="text-align:right">' + (c * 100).toFixed(0) + '%</td></tr>' : ''; }).join('') + '</table></div></div>';
    }
    OV.innerHTML = head('Monte Carlo — วิเคราะห์ความเสี่ยงด้านเวลา', 'สุ่มระยะเวลางานที่ยังไม่เสร็จหลายพันรอบเพื่อดูโอกาสเสร็จตามวันที่ต่าง ๆ (สิ่งที่ MS Project ไม่มีในตัว)') +
      '<div class="box"><div class="form" style="grid-template-columns:repeat(auto-fill,minmax(170px,1fr))"><label>จำนวนรอบ<select id="mcN">' + [300, 1000, 3000].map(n => '<option' + (S.n === n ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label><label>ค่าเร็วสุด (% จากระยะเวลา)<input id="mcO" type="number" value="' + S.opt + '"></label><label>ค่าช้าสุด (% จากระยะเวลา)<input id="mcP" type="number" value="' + S.pess + '"></label><label>การกระจาย<select id="mcD"><option value="tri">สามเหลี่ยม (Triangular)</option><option value="pert"' + (S.dist === 'pert' ? ' selected' : '') + '>PERT (Beta)</option><option value="uni"' + (S.dist === 'uni' ? ' selected' : '') + '>สม่ำเสมอ (Uniform)</option></select></label><label>&nbsp;<button class="btn pri" id="mcGo" style="height:31px">' + (mcRun ? 'กำลังคำนวณ...' : 'เริ่มจำลอง') + '</button></label></div>' +
      '<div id="mcBar" style="height:6px;border-radius:4px;background:var(--line);margin-top:12px;overflow:hidden"><div style="height:6px;width:0;background:var(--acc)"></div></div>' +
      '<details style="margin-top:12px"><summary class="mut" style="cursor:pointer">กำหนดค่าเร็วสุด/ช้าสุดรายงาน (วัน) — ' + L.filter(t => t.opt != null || t.pess != null).length + ' งานกำหนดเอง</summary><div style="max-height:300px;overflow:auto;margin-top:8px"><table class="minitbl"><tr><th>รหัส</th><th>ชื่องาน</th><th>ระยะเวลา</th><th>เร็วสุด</th><th>ช้าสุด</th></tr>' + L.map(t => '<tr><td>' + esc(t.code) + '</td><td>' + esc(t.name) + '</td><td>' + t._d + '</td><td><input type="number" data-mo="' + t.uid + '" value="' + (t.opt ?? '') + '" placeholder="' + Math.max(0, Math.round(t._d * (1 + S.opt / 100))) + '" style="width:80px"></td><td><input type="number" data-mp="' + t.uid + '" value="' + (t.pess ?? '') + '" placeholder="' + Math.round(t._d * (1 + S.pess / 100)) + '" style="width:80px"></td></tr>').join('') + '</table></div></details></div>' + res;
    const sv = () => { S.n = +$('#mcN').value; S.opt = +$('#mcO').value || 0; S.pess = +$('#mcP').value || 0; S.dist = $('#mcD').value; };
    ['#mcN', '#mcO', '#mcP', '#mcD'].forEach(id => $(id).onchange = () => { sv(); K.setDirty(true); });
    OV.querySelectorAll('[data-mo],[data-mp]').forEach(el => el.onchange = () => { const t = p.tasks.find(x => x.uid === +(el.dataset.mo || el.dataset.mp)); const k = el.dataset.mo ? 'opt' : 'pess'; t[k] = el.value === '' ? null : +el.value; K.setDirty(true); });
    $('#mcGo').onclick = () => { if (!mcRun) { sv(); runMC(); } };
    if (mcRes) drawMC();
  };
  function sample(d, lo, hi, dist) {
    if (hi <= lo) return d;
    const u = Math.random();
    if (dist === 'uni') return lo + u * (hi - lo);
    if (dist === 'pert') { const a = 1 + 4 * (d - lo) / (hi - lo), b = 1 + 4 * (hi - d) / (hi - lo); const g = k => { let x = 0; for (let i = 0; i < 12; i++) x -= Math.log(Math.random()); return k <= 0 ? 0 : jk(k); }; const jk = k => { // gamma via Marsaglia-Tsang
        if (k < 1) return jk(k + 1) * Math.pow(Math.random(), 1 / k); const dd = k - 1 / 3, c = 1 / Math.sqrt(9 * dd); for (;;) { let x, v; do { x = gauss(); v = 1 + c * x; } while (v <= 0); v = v * v * v; const uu = Math.random(); if (uu < 1 - .0331 * x * x * x * x || Math.log(uu) < .5 * x * x + dd * (1 - v + Math.log(v))) return dd * v; } };
      const X = jk(a), Y = jk(b); return lo + X / (X + Y) * (hi - lo); }
    const c = (d - lo) / (hi - lo); return u < c ? lo + Math.sqrt(u * (hi - lo) * (d - lo)) : hi - Math.sqrt((1 - u) * (hi - lo) * (hi - d));
  }
  function gauss() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function runMC() {
    const p = P(), S = p.settings.mc; mcRun = true; K.EXT.mc();
    const Q = KPIO.fromNative(KPIO.toNative(p)); KP.schedule(Q);
    const range = [Q._r.range[0], Q._r.range[1] + 2000];
    const items = Q.tasks.filter(t => !t._sum && !t._ms && +t.pct < 100).map(t => { const d = +t.dur; return { t, d, lo: t.opt != null ? +t.opt : Math.max(0, d * (1 + S.opt / 100)), hi: t.pess != null ? +t.pess : d * (1 + S.pess / 100) }; });
    const fin = [], critCnt = new Map(); let i = 0; const N = S.n;
    const step = () => {
      const t0 = performance.now();
      while (i < N && performance.now() - t0 < 40) {
        for (const it of items) it.t.dur = Math.max(it.d > 0 ? 1 : 0, Math.round(sample(it.d, it.lo, it.hi, S.dist)));
        const r = KP.schedule(Q, { fast: true, range });
        fin.push(r.finish);
        for (const t of Q.tasks) if (t._crit && !t._sum) critCnt.set(t.uid, (critCnt.get(t.uid) || 0) + 1);
        i++;
      }
      const bar = $('#mcBar div'); if (bar) bar.style.width = (i / N * 100) + '%';
      if (i < N) setTimeout(step, 0);
      else { mcRun = false; mcRes = { sorted: fin.sort((a, b) => a - b), crit: [...critCnt.entries()].map(([u, c]) => [u, c / N]).sort((a, b) => b[1] - a[1]) }; if (K.view === 'mc') K.EXT.mc(); toast('จำลองเสร็จ ' + N + ' รอบ'); }
    };
    setTimeout(step, 30);
  }
  function drawMC() {
    const can = $('#mcH'); if (!can) return; const C = K.C, r = mcRes, W = can.clientWidth, H = can.clientHeight;
    can.width = W * devicePixelRatio; can.height = H * devicePixelRatio; const g = can.getContext('2d'); g.scale(devicePixelRatio, devicePixelRatio);
    const a = r.sorted[0], b = r.sorted[r.sorted.length - 1] + 1, bins = Math.min(40, Math.max(8, b - a)); const bw = (b - a) / bins;
    const h = new Array(bins).fill(0); for (const x of r.sorted) h[Math.min(bins - 1, Math.floor((x - a) / bw))]++;
    const mx = Math.max(...h), L = 34, B = 26, T = 10, R = 34; const X = d => L + (d - a) / (b - a) * (W - L - R);
    g.font = '11px ' + font(); g.fillStyle = C.ink3;
    h.forEach((v, k) => { g.fillStyle = C.acc2; g.globalAlpha = .8; const bh = v / mx * (H - T - B); g.fillRect(X(a + k * bw) + 1, H - B - bh, Math.max(1, X(a + (k + 1) * bw) - X(a + k * bw) - 2), bh); g.globalAlpha = 1; });
    g.strokeStyle = C.ok; g.lineWidth = 2; g.beginPath(); r.sorted.forEach((x, k) => { const px = X(x + .5), py = T + (1 - (k + 1) / r.sorted.length) * (H - T - B); k ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke();
    g.fillStyle = C.ink3; for (let k = 0; k <= 4; k++) { const d = Math.round(a + (b - a) * k / 4); g.fillText(F(d), Math.min(W - 60, X(d) - 20), H - 8); g.fillText(k * 25 + '%', W - R + 4, T + (1 - k / 4) * (H - T - B) + 4); }
    const det = P()._r.finish; g.strokeStyle = C.crit; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(X(det + .5), T); g.lineTo(X(det + .5), H - B); g.stroke(); g.setLineDash([]);
  }

  // ================= compare two versions =================
  let cmpQ = null, cmpName = '';
  async function parseOther(o) {
    if (o.ext === '.kenplan') return KPIO.fromNative(o.text);
    if (o.isBinary || /^\.(mpp|mpt|mpx|pp|ppx|gan)$/.test(o.ext) || (o.ext === '.xml' && !/<Project[\s>]/.test(o.text.slice(0, 4000)))) { const r = await K.api.convert(o.path); if (!r || r.error) throw new Error((r && r.error) || 'แปลงไฟล์ไม่สำเร็จ'); return KPIO.fromMSPDI(r.text); }
    if (o.ext === '.xer') return KPIO.fromXER(o.text);
    return KPIO.fromMSPDI(o.text);
  }
  K.EXT.cmp = function () {
    const p = P();
    let body = '<div class="box"><p>เลือกไฟล์แผนอีกฉบับ (.kenplan / .mpp / .xml / .xer) เพื่อเปรียบเทียบกับแผนที่เปิดอยู่ เช่น แผนเดือนที่แล้ว เทียบกับแผนอัปเดตล่าสุด</p></div>';
    if (cmpQ) {
      const Q = cmpQ; const key = t => t.code || ('#' + t.name);
      const A = new Map(leaves().map(t => [key(t), t])), Bm = new Map(Q.tasks.filter(t => !t._sum).map(t => [key(t), t]));
      const added = [...A.keys()].filter(k => !Bm.has(k)).map(k => A.get(k)), removed = [...Bm.keys()].filter(k => !A.has(k)).map(k => Bm.get(k));
      const changed = [];
      for (const [k, t] of A) { const o = Bm.get(k); if (!o) continue; const diffs = []; if (o._d !== t._d) diffs.push('ระยะ ' + o._d + '→' + t._d); if (o._es !== t._es) diffs.push('เริ่ม ' + (t._es - o._es > 0 ? '+' : '') + (t._es - o._es) + 'ว.'); if (o._ef !== t._ef) diffs.push('เสร็จ ' + (t._ef - o._ef > 0 ? '+' : '') + (t._ef - o._ef) + 'ว.'); if (Math.round(+o.pct) !== Math.round(+t.pct)) diffs.push('% ' + Math.round(o.pct) + '→' + Math.round(t.pct)); if (KP.predText(Q, o) !== KP.predText(p, t)) diffs.push('ความสัมพันธ์'); if (o.name !== t.name) diffs.push('ชื่อ'); if (diffs.length) changed.push({ t, o, diffs }); }
      const df = p._r.finish - Q._r.finish;
      body = '<div class="cards">' + K.card('วันเสร็จ (เดิม → ปัจจุบัน)', F(Q._r.finish) + ' → ' + F(p._r.finish), df ? (df > 0 ? 'ช้าลง ' : 'เร็วขึ้น ') + Math.abs(df) + ' วัน' : 'เท่าเดิม', df > 0 ? 'c' : 'g') + K.card('งานที่เพิ่ม', added.length, 'มีในแผนปัจจุบันเท่านั้น', 'b') + K.card('งานที่ลบ', removed.length, 'มีในแผนเดิมเท่านั้น', removed.length ? 'y' : '') + K.card('งานที่เปลี่ยน', changed.length, 'วันที่/ระยะ/%/ความสัมพันธ์', changed.length ? 'y' : '') + K.card('ความก้าวหน้า', Q._r.pct.toFixed(1) + '% → ' + p._r.pct.toFixed(1) + '%', '') + '</div>' +
        '<div class="box"><h3>งานที่เปลี่ยนแปลง</h3><table class="dt"><tr><th>รหัส</th><th>ชื่องาน</th><th>เริ่ม (เดิม)</th><th>เริ่ม</th><th>เสร็จ (เดิม)</th><th>เสร็จ</th><th>สิ่งที่เปลี่ยน</th></tr>' + changed.sort((a, b) => (b.t._ef - b.o._ef) - (a.t._ef - a.o._ef)).map(x => '<tr class="click" data-sel="' + x.t.uid + '"><td>' + esc(x.t.code) + '</td><td>' + esc(x.t.name) + '</td><td>' + F(x.o._es) + '</td><td>' + F(x.t._es) + '</td><td>' + F(x.o._ef) + '</td><td class="' + (x.t._ef > x.o._ef ? 'neg' : '') + '">' + F(x.t._ef) + '</td><td>' + esc(x.diffs.join(' · ')) + '</td></tr>').join('') + '</table></div>' +
        '<div class="grid2"><div class="box"><h3>งานที่เพิ่ม</h3><table class="dt">' + added.map(t => '<tr class="click" data-sel="' + t.uid + '"><td>' + esc(t.code) + '</td><td>' + esc(t.name) + '</td><td>' + F(t._es) + '</td></tr>').join('') + '</table></div><div class="box"><h3>งานที่ลบ</h3><table class="dt">' + removed.map(t => '<tr><td>' + esc(t.code) + '</td><td>' + esc(t.name) + '</td><td>' + F(t._es) + '</td></tr>').join('') + '</table></div></div>';
    }
    OV.innerHTML = head('เปรียบเทียบแผน 2 เวอร์ชัน', cmpQ ? 'แผนปัจจุบัน เทียบกับ ' + esc(cmpName) + ' (จับคู่ด้วยรหัสงาน)' : 'ดูว่าแผนเปลี่ยนอะไรไปบ้างระหว่างสองฉบับ', '<button class="btn pri" id="cmpOpen">เลือกไฟล์เพื่อเปรียบเทียบ...</button>') + body;
    $('#cmpOpen').onclick = async () => { const o = await K.api.open('any'); if (!o) return; try { modal('กำลังอ่านไฟล์', '<p>' + esc(o.name) + '</p>', []); const Q = await parseOther(o); KP.schedule(Q); cmpQ = Q; cmpName = o.name; } catch (e) { toast('เปิดไฟล์ไม่สำเร็จ: ' + e.message, 4000); } $('#modal').classList.remove('on'); K.EXT.cmp(); };
  };

  // ================= branding, S-curve SVG, executive summary =================
  const brand = () => { const p = P(); p.settings = p.settings || {}; return p.settings.brand = p.settings.brand || { company: '', logo: '', prep: '', chk: '', appr: '' }; };
  function planAt(d, mode, list) {
    let w = 0, s = 0;
    for (const t of list || P().tasks) { if (t._sum) continue; const dw = Math.max(1, t._d); w += dw; let a = t._es, b = t._ef; if (mode === 'bl') { const x = KP.dn(t.blStart), y = KP.dn(t.blFinish); if (x != null && y != null) { a = x; b = y; } } s += dw * (d < a ? 0 : d >= b ? 1 : (d - a + 1) / (b - a + 1)); }
    return w ? s / w * 100 : 0;
  }
  function sCurveSVG(W, H, dark) {
    const p = P(), r = p._r; let a = r.start, b = r.finish; for (const t of p.tasks) if (t.blFinish) b = Math.max(b, KP.dn(t.blFinish));
    const c = dark ? { ink: '#c7d0e2', ink3: '#7d89a6', line: '#2a3756', bg: 'transparent' } : { ink: '#1b2438', ink3: '#8a95ab', line: '#e1e6f0', bg: '#fff' };
    const L = 42, R = 14, T = 12, B = 28, x = d => L + (d - a) / Math.max(1, b - a) * (W - L - R), y = v => T + (1 - v / 100) * (H - T - B);
    const o = ['<svg class="pv" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" style="display:block;max-width:100%;height:auto;font-family:inherit" font-size="11">'];
    for (let v = 0; v <= 100; v += 25) o.push('<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="' + c.line + '"/><text x="6" y="' + (y(v) + 4) + '" fill="' + c.ink3 + '">' + v + '%</text>');
    for (let d = a; d <= b; d++) { const q = KP.parts(d); if (q.d === 1) o.push('<line x1="' + x(d) + '" x2="' + x(d) + '" y1="' + T + '" y2="' + (H - B) + '" stroke="' + c.line + '"/><text x="' + (x(d) + 3) + '" y="' + (H - 9) + '" fill="' + c.ink3 + '">' + KP.TH_M[q.m] + '</text>'); }
    const step = Math.max(1, Math.round((b - a) / 160)), line = (mode, col, wd) => { let s = ''; for (let d = a; d <= b; d += step) s += (s ? 'L' : 'M') + x(d).toFixed(1) + ' ' + y(planAt(d, mode)).toFixed(1); o.push('<path d="' + s + '" fill="none" stroke="' + col + '" stroke-width="' + wd + '"/>'); };
    if (p.tasks.some(t => t.blStart)) line('bl', '#e8a317', 2.4);
    line('cur', '#3b82f6', 2.4);
    const dd = KP.dn(p.dataDate), xd = x(dd);
    if (window.KPV && KPV.actualSeries) { const A = KPV.actualSeries(); o.push('<path d="' + A.map(([d, v], k) => (k ? 'L' : 'M') + x(d).toFixed(1) + ' ' + y(v).toFixed(1)).join('') + '" fill="none" stroke="#22c55e" stroke-width="2.6"/>' + A.slice(1, -1).map(([d, v]) => '<circle cx="' + x(d).toFixed(1) + '" cy="' + y(v).toFixed(1) + '" r="3" fill="#22c55e"/>').join('')); }
    o.push('<line x1="' + xd + '" x2="' + xd + '" y1="' + T + '" y2="' + (H - B) + '" stroke="' + c.ink3 + '" stroke-dasharray="4 3"/><circle cx="' + xd + '" cy="' + y(r.pct) + '" r="6" fill="#22c55e" stroke="#fff" stroke-width="2"/><text x="' + (xd + 9) + '" y="' + (y(r.pct) - 8) + '" fill="#16a34a" font-weight="700">' + r.pct.toFixed(1) + '%</text>');
    o.push('</svg>');
    return o.join('');
  }
  const legendS = '<div style="display:flex;gap:18px;font-size:12px;color:#56627c;margin-top:6px"><span><i style="display:inline-block;width:16px;height:3px;background:#e8a317;vertical-align:middle;margin-right:6px"></i>Baseline</span><span><i style="display:inline-block;width:16px;height:3px;background:#3b82f6;vertical-align:middle;margin-right:6px"></i>แผนปัจจุบัน</span><span><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:#22c55e;vertical-align:middle;margin-right:6px"></i>ผลงานจริง (Snapshot)</span></div>';
  function brandHead(title) {
    const br = brand(), p = P();
    return '<div style="display:flex;align-items:center;gap:14px;border-bottom:3px solid #2563eb;padding-bottom:10px;margin-bottom:14px">' + (br.logo ? '<img src="' + br.logo + '" style="height:46px;max-width:160px;object-fit:contain">' : '') + '<div style="flex:1"><div style="font-size:12px;color:#56627c">' + esc(br.company || '') + '</div><div style="font-size:21px;font-weight:700;line-height:1.2">' + esc(p.name) + '</div><div style="font-size:12px;color:#56627c">' + esc(title) + ' · Data Date ' + FD(p.dataDate) + ' · พิมพ์ ' + today() + '</div></div></div>';
  }
  function signBlock() {
    const br = brand(); const box = (t, n) => '<div style="flex:1;text-align:center;font-size:11px;color:#3b4660"><div style="height:34px;border-bottom:1px dotted #8a95ab;margin:0 16px"></div><div style="margin-top:4px">(' + esc(n || '..............................') + ')</div><div style="color:#8a95ab">' + t + ' · วันที่ ....../....../......</div></div>';
    return '<div style="display:flex;gap:10px;margin-top:6px">' + box('ผู้จัดทำ', br.prep) + box('ผู้ตรวจสอบ', br.chk) + box('ผู้อนุมัติ', br.appr) + '</div>';
  }
  function execHTML() {
    const p = P(), r = p._r, L = leaves(), dd = KP.dn(p.dataDate);
    const blF = p.tasks.reduce((m, t) => t.blFinish ? Math.max(m, KP.dn(t.blFinish)) : m, -Infinity), plan = planAt(dd, p.tasks.some(t => t.blStart) ? 'bl' : 'cur');
    const varD = isFinite(blF) ? r.finish - blF : 0;
    const kp = (k, v, s, c) => '<div style="background:#f3f6fc;border-radius:8px;padding:10px 12px"><div style="font-size:11px;color:#56627c">' + k + '</div><div style="font-size:20px;font-weight:700;color:' + (c || '#1b2438') + '">' + v + '</div><div style="font-size:10.5px;color:#8a95ab">' + s + '</div></div>';
    const g1 = p.tasks.map((t, i) => [t, i]).filter(([t]) => t.level === 1 && t._sum);
    const ms = L.filter(t => t._ms).slice(0, 8), crit = L.filter(t => t._crit && +t.pct < 100).sort((a, b) => a._es - b._es).slice(0, 8);
    const risks = (p.risks || []).filter(x => x.status !== 'ปิด').sort((a, b) => b.prob * b.impact - a.prob * a.impact).slice(0, 4);
    return brandHead('สรุปสำหรับผู้บริหาร') +
      '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px">' + kp('ความก้าวหน้าจริง', r.pct.toFixed(1) + '%', 'แผน ' + plan.toFixed(1) + '% · ' + (r.pct >= plan ? 'ตามแผน' : 'ช้ากว่าแผน ' + (plan - r.pct).toFixed(1) + '%'), r.pct >= plan ? '#16a34a' : '#d93a50') + kp('วันเสร็จคาดการณ์', F(r.finish), isFinite(blF) ? 'Baseline ' + F(blF) + (varD ? ' (' + (varD > 0 ? '+' : '') + varD + ' วัน)' : '') : '', varD > 0 ? '#d93a50' : '#1b2438') + kp('งานวิกฤต', r.critCount, 'จาก ' + L.length + ' งาน', '#d93a50') + kp('Float ติดลบ', r.negFloat, p.deadline ? 'กำหนดเสร็จ ' + FD(p.deadline) : 'งาน', r.negFloat ? '#d93a50' : '#16a34a') + '</div>' +
      '<div style="display:grid;grid-template-columns:1.35fr 1fr;gap:14px"><div><div style="font-weight:700;margin-bottom:4px">S-Curve ความก้าวหน้าสะสม</div>' + sCurveSVG(560, 230) + legendS + '</div>' +
      '<div><div style="font-weight:700;margin-bottom:6px">ความก้าวหน้าตามหมวดงาน</div>' + g1.map(([t, i]) => { const pl = planAt(dd, p.tasks.some(x => x.blStart) ? 'bl' : 'cur', p.tasks.slice(i + 1, KP.descEnd(p, i))); return '<div style="display:grid;grid-template-columns:1fr 120px 40px;gap:8px;align-items:center;font-size:11.5px;padding:3px 0"><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(t.name) + '</span><span style="position:relative;height:9px;border-radius:5px;background:#e1e6f0"><span style="position:absolute;left:0;top:0;bottom:0;width:' + t.pct + '%;border-radius:5px;background:#2563eb"></span><span style="position:absolute;top:-3px;bottom:-3px;width:2px;left:' + pl + '%;background:#e8a317"></span></span><b style="text-align:right">' + Math.round(t.pct) + '%</b></div>'; }).join('') + '</div></div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:12px"><div><div style="font-weight:700;margin-bottom:4px">Milestone</div><table>' + ms.map(t => '<tr><td>' + esc(t.name) + '</td><td>' + F(t._es) + '</td><td>' + (+t.pct >= 100 ? '<span style="color:#16a34a">เสร็จ</span>' : t.blFinish && t._es > KP.dn(t.blFinish) ? '<span class="neg">ช้า ' + (t._es - KP.dn(t.blFinish)) + ' วัน</span>' : 'ตามแผน') + '</td></tr>').join('') + '</table></div>' +
      '<div><div style="font-weight:700;margin-bottom:4px">งานวิกฤตที่ต้องติดตาม</div><table>' + crit.map(t => '<tr><td>' + esc(t.code) + '</td><td>' + esc(t.name) + '</td><td>' + F(t._es) + ' – ' + F(t._ef) + '</td></tr>').join('') + '</table></div></div>' +
      (risks.length ? '<div style="margin-top:12px"><div style="font-weight:700;margin-bottom:4px">ความเสี่ยงสำคัญ</div><table>' + risks.map(x => '<tr><td>' + esc(x.title) + '</td><td>คะแนน ' + x.prob * x.impact + '</td><td>' + esc(x.action || '') + '</td></tr>').join('') + '</table></div>' : '');
  }

  // ================= presentation mode =================
  let presI = 0;
  function slides() {
    const p = P(), r = p._r, L = leaves(), dd = KP.dn(p.dataDate), br = brand();
    const blF = p.tasks.reduce((m, t) => t.blFinish ? Math.max(m, KP.dn(t.blFinish)) : m, -Infinity), plan = planAt(dd, p.tasks.some(t => t.blStart) ? 'bl' : 'cur');
    const card = (k, v, s, c) => '<div class="ps-card"><div class="k">' + k + '</div><div class="v" style="color:' + (c || '#fff') + '">' + v + '</div><div class="s">' + s + '</div></div>';
    const tbl = (rows, cols) => '<table class="ps-t"><tr>' + cols.map(c => '<th>' + c[0] + '</th>').join('') + '</tr>' + rows.map(t => '<tr>' + cols.map(c => '<td>' + c[1](t) + '</td>').join('') + '</tr>').join('') + (rows.length ? '' : '<tr><td colspan="9" style="color:#7d89a6">ไม่มีรายการ</td></tr>') + '</table>';
    const S = [];
    S.push('<div style="display:flex;flex-direction:column;justify-content:center;height:100%;gap:18px">' + (br.logo ? '<img src="' + br.logo + '" style="height:90px;max-width:300px;object-fit:contain;align-self:flex-start;background:#fff;border-radius:12px;padding:8px">' : '') + '<div style="color:#8fb3ff;font-size:22px">' + esc(br.company || 'รายงานความก้าวหน้าโครงการ') + '</div><div style="font-size:58px;font-weight:700;line-height:1.1">' + esc(p.name) + '</div><div style="font-size:24px;color:#c7d0e2">สถานะ ณ ' + FD(p.dataDate) + ' · ความก้าวหน้า ' + r.pct.toFixed(1) + '%</div><div style="font-size:18px;color:#7d89a6">ระยะเวลา ' + F(r.start) + ' – ' + F(r.finish) + '</div></div>');
    const varD = isFinite(blF) ? r.finish - blF : 0;
    S.push('<h1>ภาพรวมโครงการ</h1><div class="ps-cards">' + card('ความก้าวหน้าจริง', r.pct.toFixed(1) + '%', 'แผน ' + plan.toFixed(1) + '%', r.pct >= plan ? '#4ade80' : '#ff7a8a') + card('วันเสร็จคาดการณ์', F(r.finish), isFinite(blF) ? 'Baseline ' + F(blF) : '', varD > 0 ? '#ff7a8a' : '#fff') + card('ส่วนต่าง Baseline', isFinite(blF) ? (varD > 0 ? '+' : '') + varD + ' วัน' : '-', varD > 0 ? 'ช้ากว่าแผน' : 'ตามหรือเร็วกว่าแผน', varD > 0 ? '#ff7a8a' : '#4ade80') + card('งานวิกฤต', r.critCount, 'จาก ' + L.length + ' งาน', '#ff7a8a') + '</div><div class="ps-box">' + sCurveSVG(1100, Math.max(300, Math.min(560, window.innerHeight - 440)), true).replace('#e8a317', '#f2b544') + '<div style="display:flex;gap:22px;color:#c7d0e2;font-size:15px;margin-top:6px"><span><i style="display:inline-block;width:20px;height:4px;background:#e8a317;vertical-align:middle;margin-right:8px"></i>Baseline</span><span><i style="display:inline-block;width:20px;height:4px;background:#3b82f6;vertical-align:middle;margin-right:8px"></i>แผนปัจจุบัน</span><span><i style="display:inline-block;width:11px;height:11px;border-radius:50%;background:#22c55e;vertical-align:middle;margin-right:8px"></i>ผลงานจริง</span></div></div>');
    const g1 = p.tasks.map((t, i) => [t, i]).filter(([t]) => t.level === 1 && t._sum);
    S.push('<h1>ความก้าวหน้าตามหมวดงาน</h1><div class="ps-box">' + g1.map(([t, i]) => { const pl = planAt(dd, p.tasks.some(x => x.blStart) ? 'bl' : 'cur', p.tasks.slice(i + 1, KP.descEnd(p, i))); return '<div style="display:grid;grid-template-columns:340px 1fr 90px;gap:18px;align-items:center;padding:12px 0;border-bottom:1px solid #22304f"><span style="font-size:22px">' + esc(t.name) + '</span><span style="position:relative;height:22px;border-radius:12px;background:#22304f"><span style="position:absolute;left:0;top:0;bottom:0;width:' + t.pct + '%;border-radius:12px;background:linear-gradient(90deg,#3b82f6,#8b5cf6)"></span><span style="position:absolute;top:-6px;bottom:-6px;width:4px;left:' + pl + '%;background:#f2b544;border-radius:2px"></span></span><b style="font-size:26px;text-align:right">' + Math.round(t.pct) + '%</b></div>'; }).join('') + '<div style="color:#7d89a6;margin-top:10px;font-size:15px">แถบสีเหลือง = แผน ณ Data Date</div></div>');
    // gantt slide
    const gRows = p.tasks.map((t, i) => i).filter(i => { const t = p.tasks[i]; return (t.level === 1 && t._sum) || t._ms || (t._crit && !t._sum); }).slice(0, 26);
    const cols = [{ k: 'name', w: 300, t: 'งาน' }, { k: 'start', w: 76, t: 'เริ่ม' }, { k: 'finish', w: 76, t: 'เสร็จ' }];
    const availW = window.innerWidth - 170, availH = window.innerHeight - 250;
    const k = Math.max(.6, Math.min(2.2, availH / (34 + gRows.length * 20), availW / 720));
    const gw = availW / k, d0 = r.start - 3, d1 = r.finish + Math.ceil((r.finish - r.start) * .2) + 5, pxx = (gw - 452) / (d1 - d0);
    S.push('<h1>แผนงานหลักและเส้นทางวิกฤต</h1><div class="ps-box" style="background:#fff;padding:10px">' + renderSVG({ rows: gRows, r0: 0, r1: gRows.length, d0, d1, px: pxx, cols, showTable: true, rh: 20, labels: true, k }) + '</div>');
    const critL = L.filter(t => t._crit && +t.pct < 100).sort((a, b) => a._es - b._es).slice(0, 10);
    S.push('<h1>งานวิกฤตที่ต้องเร่งติดตาม</h1>' + tbl(critL, [['รหัส', t => esc(t.code)], ['งาน', t => esc(t.name)], ['เริ่ม', t => F(t._es)], ['เสร็จ', t => F(t._ef)], ['%', t => Math.round(+t.pct || 0) + '%'], ['ผู้รับผิดชอบ', t => esc(t.owner || '-')]]));
    S.push('<h1>Milestone</h1>' + tbl(L.filter(t => t._ms), [['Milestone', t => esc(t.name)], ['วันที่', t => F(t._es)], ['Baseline', t => FD(t.blFinish) || '-'], ['สถานะ', t => +t.pct >= 100 ? '<span style="color:#4ade80">✓ เสร็จ</span>' : t.blFinish && t._es > KP.dn(t.blFinish) ? '<span style="color:#ff7a8a">ช้า ' + (t._es - KP.dn(t.blFinish)) + ' วัน</span>' : 'ตามแผน']]));
    const la = L.filter(t => +t.pct < 100 && t._es <= dd + 21 && t._ef >= dd).sort((a, b) => a._es - b._es).slice(0, 11);
    S.push('<h1>งาน 3 สัปดาห์ข้างหน้า</h1>' + tbl(la, [['รหัส', t => esc(t.code)], ['งาน', t => esc(t.name) + (t._crit ? ' <span style="color:#ff7a8a">●</span>' : '')], ['เริ่ม', t => F(t._es)], ['เสร็จ', t => F(t._ef)], ['%', t => Math.round(+t.pct || 0) + '%']]));
    const rk = (p.risks || []).filter(x => x.status !== 'ปิด').sort((a, b) => b.prob * b.impact - a.prob * a.impact).slice(0, 8);
    if (rk.length) S.push('<h1>ความเสี่ยงสำคัญ</h1>' + tbl(rk, [['ความเสี่ยง', x => esc(x.title)], ['คะแนน', x => '<b style="color:' + (x.prob * x.impact >= 15 ? '#ff7a8a' : x.prob * x.impact >= 8 ? '#f2b544' : '#4ade80') + '">' + x.prob * x.impact + '</b>'], ['มาตรการ', x => esc(x.action || '')], ['ผู้รับผิดชอบ', x => esc(x.owner || '')]]));
    return S;
  }
  function presShow() {
    const S = slides(); presI = Math.max(0, Math.min(S.length - 1, presI));
    const el = $('#pres');
    el.innerHTML = '<div class="ps-slide">' + S[presI] + '</div><div class="ps-bar"><span>' + esc(P().name) + '</span><span style="flex:1"></span><button data-pv="-1">‹</button><span>' + (presI + 1) + ' / ' + S.length + '</span><button data-pv="1">›</button><button data-pv="x" title="Esc">✕</button></div>';
    el.onclick = e => { const b = e.target.closest('[data-pv]'); if (!b) return; if (b.dataset.pv === 'x') presClose(); else { presI += +b.dataset.pv; presShow(); } };
  }
  function presOpen() { presI = 0; let el = $('#pres'); if (!el) { el = document.createElement('div'); el.id = 'pres'; document.body.appendChild(el); } el.style.display = 'flex'; presShow(); K.api.toggleFull && K.api.toggleFull(); document.addEventListener('keydown', presKey, true); }
  function presClose() { $('#pres').style.display = 'none'; document.removeEventListener('keydown', presKey, true); K.api.toggleFull && K.api.toggleFull(); }
  function presKey(e) { const k = e.key; if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(k)) presI++; else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(k)) presI--; else if (k === 'Home') presI = 0; else if (k === 'End') presI = 99; else if (k === 'Escape' || k === 'F5') { e.preventDefault(); e.stopPropagation(); return presClose(); } else return; e.preventDefault(); e.stopPropagation(); presShow(); }
  document.addEventListener('keydown', e => { if (e.key === 'F5' && e.shiftKey && !($('#pres') && $('#pres').style.display === 'flex')) { e.preventDefault(); presOpen(); } });

  window.KPV = Object.assign(window.KPV || {}, { brand, presOpen, execHTML, sCurveSVG, renderSVG, printDialog, exportExcel, exportPNGFull, renderBlock, reportHTML });
})();
