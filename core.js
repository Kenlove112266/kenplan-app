/* KenPlan core: dates, calendar, CPM scheduling, model helpers */
(function (G) {
  'use strict';
  const DAY = 86400000;
  const TH_M = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const EN_M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // ---- day numbers (integer days since 1970-01-01, UTC) ----
  function dn(s) {
    if (s == null || s === '') return null;
    if (typeof s === 'number') return s;
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(String(s));
    if (!m) return null;
    return Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAY);
  }
  function ds(n) {
    if (n == null) return '';
    const d = new Date(n * DAY);
    return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
  }
  function wd(n) { return (((n % 7) + 7) % 7 + 4) % 7; } // 0=Sun
  function parts(n) { const d = new Date(n * DAY); return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate() }; }
  function fmt(n, style) {
    if (n == null) return '';
    const p = parts(n);
    const dd = String(p.d).padStart(2, '0');
    if (style === 'iso') return ds(n);
    // style keys: th, th-be, thf, thf-be, en, enf, d2, d2-be, d4, d4-be, m2, m2-be, m4, m4-be, ymd, ymd-be (…-be = พ.ศ.)
    const st = style || 'th', be = /-be$/.test(st), k = st.replace(/-be$/, ''), Y = p.y + (be ? 543 : 0), y2 = String(Y).slice(2), mm = String(p.m + 1).padStart(2, '0');
    if (k === 'en') return dd + '-' + EN_M[p.m] + '-' + y2;
    if (k === 'enf') return dd + ' ' + EN_M[p.m] + ' ' + Y;
    if (k === 'thf') return dd + ' ' + TH_M[p.m] + ' ' + Y;
    if (k === 'd2') return dd + '/' + mm + '/' + y2;
    if (k === 'd4') return dd + '/' + mm + '/' + Y;
    if (k === 'm2') return mm + '/' + dd + '/' + y2;
    if (k === 'm4') return mm + '/' + dd + '/' + Y;
    if (k === 'ymd') return Y + '/' + mm + '/' + dd;
    return dd + '-' + TH_M[p.m] + '-' + y2;
  }
  function todayDn() { const t = new Date(); return Math.round(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / DAY); }

  // ---- calendar ----
  class Cal {
    constructor(cal, from, to) {
      this.work = (cal && cal.workDays) || [false, true, true, true, true, true, false];
      this.hol = new Set(((cal && cal.holidays) || []).map(h => dn(h.date || h)).filter(x => x != null));
      this.from = from; this.to = to; this.list = [];
      for (let d = from; d <= to; d++) if (this.isWork(d)) this.list.push(d);
      if (!this.list.length) this.list.push(from);
    }
    isWork(d) { return !!this.work[wd(d)] && !this.hol.has(d); }
    // index of first work day >= d
    idx(d) {
      const a = this.list; let lo = 0, hi = a.length;
      while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] < d) lo = m + 1; else hi = m; }
      return lo;
    }
    // index of last work day <= d
    idxFloor(d) { const i = this.idx(d); return (i < this.list.length && this.list[i] === d) ? i : i - 1; }
    day(i) {
      const a = this.list;
      if (i < 0) return a[0] + i; // fallback (should not happen)
      if (i >= a.length) return a[a.length - 1] + (i - a.length + 1);
      return a[i];
    }
    count(a, b) { // working days in [a,b] inclusive
      if (b < a) return 0; return this.idxFloor(b) - this.idx(a) + 1;
    }
  }

  // ---- model helpers ----
  let uidSeq = 1;
  function nextUid(p) { let m = 0; for (const t of p.tasks) m = Math.max(m, t.uid); return m + 1; }
  function newTask(p, o) {
    return Object.assign({
      uid: nextUid(p), code: '', name: 'งานใหม่', level: 1, dur: 5, pct: 0, preds: [],
      cons: 'ASAP', consDate: '', aStart: '', aFinish: '', blStart: '', blFinish: '', blDur: null, bl: {}, manual: false, mStart: '', deadline: '', splits: [], cal: '', lvl: 0, codes: {}, cf: {}, color: '', timeline: false,
      notes: '', res: [], cost: 0, aCost: 0, collapsed: false, owner: ''
    }, o || {});
  }
  function newProject() {
    const s = ds(todayDn());
    return {
      kind: 'kenplan', ver: 1, name: 'โครงการใหม่', start: s, dataDate: s,
      calendar: { name: 'มาตรฐาน', workDays: [false, true, true, true, true, true, false], hoursPerDay: 8, holidays: [] },
      tasks: [], resources: [], risks: [], settings: {}, calendars: [], codes: [], fields: [], deadline: ''
    };
  }
  function nextCode(p) {
    let m = 990, pre = 'A';
    for (const t of p.tasks) { const r = /^([A-Za-z]*)(\d+)$/.exec(t.code || ''); if (r && !isSummary(p, t)) { const v = +r[2]; if (v > m) { m = v; pre = r[1] || pre; } } }
    return pre + (Math.floor(m / 10) * 10 + 10);
  }
  function isSummary(p, t) { const i = p.tasks.indexOf(t); const n = p.tasks[i + 1]; return !!(n && n.level > t.level); }
  function children(p, i) { // indices of direct children
    const t = p.tasks[i], out = [];
    for (let j = i + 1; j < p.tasks.length && p.tasks[j].level > t.level; j++) if (p.tasks[j].level === t.level + 1) out.push(j);
    return out;
  }
  function descEnd(p, i) { let j = i + 1; while (j < p.tasks.length && p.tasks[j].level > p.tasks[i].level) j++; return j; } // exclusive
  function normalizeLevels(p) {
    let prev = 0;
    for (const t of p.tasks) { t.level = Math.max(1, Math.min(t.level || 1, prev + 1)); prev = t.level; }
  }
  function wbsNumbers(p) {
    const cnt = []; const out = {};
    for (const t of p.tasks) {
      cnt.length = t.level; cnt[t.level - 1] = (cnt[t.level - 1] || 0) + 1;
      for (let k = 0; k < t.level - 1; k++) if (!cnt[k]) cnt[k] = 1;
      out[t.uid] = cnt.slice(0, t.level).join('.');
    }
    return out;
  }

  // ---- CPM (multi-calendar, index arithmetic per task calendar) ----
  const LTYPES = ['FS', 'SS', 'FF', 'SF'];
  const calCache = new Map();
  function getCal(cal, from, to) {
    const key = JSON.stringify([(cal && cal.workDays) || null, (cal && cal.holidays) || null, from, to]);
    let c = calCache.get(key);
    if (!c) { c = new Cal(cal, from, to); if (calCache.size > 40) calCache.clear(); calCache.set(key, c); }
    return c;
  }
  const spanOf = t => Math.max(0, Math.round(+t.dur || 0)) + ((t.splits || []).reduce((a, s) => a + Math.max(0, +s.gap || 0), 0));
  function schedule(p, opt) {
    opt = opt || {};
    normalizeLevels(p);
    p.settings = p.settings || {};
    const T = p.tasks, n = T.length;
    const start = dn(p.start) || todayDn();
    const dd = dn(p.dataDate) || start;
    let minD = Math.min(start, dd), maxD = Math.max(start, dd);
    if (!opt.fast) for (const t of T) for (const k of ['aStart', 'aFinish', 'consDate', 'blStart', 'blFinish', 'mStart', 'deadline']) { const v = dn(t[k]); if (v != null) { minD = Math.min(minD, v); maxD = Math.max(maxD, v); } }
    let totalDur = 0; for (const t of T) totalDur += spanOf(t) + Math.abs(lagSum(t)) + (+t.lvl || 0);
    const from = opt.range ? opt.range[0] : minD - 60, to = opt.range ? opt.range[1] : maxD + Math.ceil(totalDur * 7 / 5) + 800;
    const base = getCal(p.calendar, from, to);
    const cals = { '': base };
    for (const c of (p.calendars || [])) cals[c.id] = getCal(c, from, to);
    const calOf = t => (t.cal && cals[t.cal]) || base;
    const uidIdx = new Map(); T.forEach((t, i) => uidIdx.set(t.uid, i));
    const summ = T.map(t => false);
    for (let i = 0; i < n - 1; i++) summ[i] = T[i + 1].level > T[i].level;
    const parentOf = new Array(n).fill(-1);
    { const st = []; for (let i = 0; i < n; i++) { while (st.length && T[st[st.length - 1]].level >= T[i].level) st.pop(); parentOf[i] = st.length ? st[st.length - 1] : -1; st.push(i); } }
    const ends = new Array(n); for (let i = n - 1; i >= 0; i--) { let j = i + 1; while (j < n && T[j].level > T[i].level) j = ends[j]; ends[i] = j; }
    const leavesOf = i => { const out = []; for (let j = i + 1; j < ends[i]; j++) if (!summ[j]) out.push(j); return out; };
    const succ = Array.from({ length: n }, () => []), pred = Array.from({ length: n }, () => []);
    T.forEach((t, i) => {
      for (const l of (t.preds || [])) {
        const a = uidIdx.get(l.uid); if (a == null || a === i) continue;
        const froms = summ[a] ? leavesOf(a) : [a], tos = summ[i] ? leavesOf(i) : [i];
        for (const f of froms) for (const k of tos) if (f !== k) { const e = { type: l.type || 'FS', lag: Math.round(+l.lag || 0) }; succ[f].push(Object.assign({ j: k }, e)); pred[k].push(Object.assign({ j: f }, e)); }
      }
    });
    const indeg = new Array(n).fill(0), order = [], q = [];
    for (let i = 0; i < n; i++) if (!summ[i]) indeg[i] = pred[i].length;
    for (let i = 0; i < n; i++) if (!summ[i] && indeg[i] === 0) q.push(i);
    for (let h = 0; h < q.length; h++) { const i = q[h]; order.push(i); for (const e of succ[i]) if (--indeg[e.j] === 0) q.push(e.j); }
    const leafCount = summ.filter(s => !s).length;
    const cycle = order.length < leafCount;
    if (cycle) { const seen = new Set(order); for (let i = 0; i < n; i++) if (!summ[i] && !seen.has(i)) order.push(i); }

    const ESd = new Array(n), EFd = new Array(n), LSd = new Array(n), LFd = new Array(n), TF = new Array(n), FFl = new Array(n), D = new Array(n), SP = new Array(n), esI = new Array(n), lfI = new Array(n);
    // forward pass
    for (const i of order) {
      const t = T[i], c = calOf(t);
      const d = Math.max(0, Math.round(+t.dur || 0)); D[i] = d;
      const sp = d === 0 ? 0 : spanOf(t); SP[i] = sp;
      const as = dn(t.aStart), af = dn(t.aFinish), ddI = c.idx(dd);
      let es = c.idx(start);
      if (as != null) es = c.idx(as);
      else if (t.manual && dn(t.mStart) != null) es = c.idx(dn(t.mStart));
      else {
        for (const e of pred[i]) {
          if (ESd[e.j] == null) continue;
          let v;
          if (e.type === 'SS') v = c.idx(ESd[e.j]) + e.lag;
          else if (e.type === 'FF') v = c.idx(EFd[e.j]) + e.lag - sp;
          else if (e.type === 'SF') v = c.idx(ESd[e.j]) + e.lag - sp;
          else v = c.idx(EFd[e.j]) + e.lag;
          if (v > es) es = v;
        }
        const cd = dn(t.consDate);
        if (cd != null) {
          if (t.cons === 'SNET' && c.idx(cd) > es) es = c.idx(cd);
          if (t.cons === 'MSO') es = c.idx(cd);
          if (t.cons === 'FNET' && c.idxFloor(cd) + 1 - sp > es) es = c.idxFloor(cd) + 1 - sp;
          if (t.cons === 'MFO') es = c.idxFloor(cd) + 1 - sp;
        }
        if (!(+t.pct > 0) && !p.settings.noDataDate && es < ddI) es = ddI;
        if (+t.lvl > 0) es += Math.round(+t.lvl);
      }
      let ef;
      if (sp === 0) ef = es;
      else if (af != null && +t.pct >= 100) ef = Math.max(es + 1, c.idxFloor(af) + 1);
      else if (as != null && +t.pct > 0) {
        const rem = Math.max(0, Math.ceil(d * (1 - Math.min(100, +t.pct) / 100)));
        const done = es + (sp - rem);
        ef = rem === 0 ? done : Math.max(done, ddI) + rem;
      } else ef = es + sp;
      esI[i] = es;
      ESd[i] = c.day(es);
      EFd[i] = ef > es ? c.day(ef - 1) + 1 : (es > 0 ? Math.min(ESd[i], c.day(es - 1) + 1) : ESd[i]);
      t._spanI = ef - es;
    }
    let pfD = start;
    for (let i = 0; i < n; i++) if (!summ[i] && EFd[i] != null) pfD = Math.max(pfD, EFd[i]);
    const dl = dn(p.deadline);
    const limD = dl != null ? dl + 1 : pfD;
    // backward pass
    for (let k = order.length - 1; k >= 0; k--) {
      const i = order[k], t = T[i], c = calOf(t), w = t._spanI;
      let lf = c.idx(limD);
      for (const e of succ[i]) {
        if (LSd[e.j] == null) continue;
        const st = T[e.j];
        if (dn(st.aStart) != null && (e.type === 'FS' || e.type === 'SS')) continue;
        if (+st.pct >= 100) continue;
        let v;
        if (e.type === 'SS') v = c.idx(LSd[e.j]) - e.lag + w;
        else if (e.type === 'FF') v = c.idx(LFd[e.j]) - e.lag;
        else if (e.type === 'SF') v = c.idx(LFd[e.j]) - e.lag + w;
        else v = c.idx(LSd[e.j]) - e.lag;
        if (v < lf) lf = v;
      }
      const cd = dn(t.consDate);
      if (cd != null) {
        if (t.cons === 'FNLT' && c.idxFloor(cd) + 1 < lf) lf = c.idxFloor(cd) + 1;
        if (t.cons === 'SNLT' && c.idx(cd) + w < lf) lf = c.idx(cd) + w;
      }
      const tdl = dn(t.deadline); if (tdl != null && c.idxFloor(tdl) + 1 < lf) lf = c.idxFloor(tdl) + 1;
      if (t.cons === 'MSO' || t.cons === 'MFO' || +t.pct >= 100) lf = esI[i] + w;
      lfI[i] = lf;
      LFd[i] = lf > 0 ? c.day(lf - 1) + 1 : c.day(lf);
      LSd[i] = c.day(lf - w);
      TF[i] = lf - w - esI[i];
    }
    // ALAP
    for (const i of order) { const t = T[i]; if (t.cons === 'ALAP' && !dn(t.aStart) && TF[i] > 0) { const c = calOf(t), w = t._spanI; esI[i] += TF[i]; ESd[i] = c.day(esI[i]); EFd[i] = w > 0 ? c.day(esI[i] + w - 1) + 1 : c.day(esI[i] - 1) + 1; } }
    // free float
    for (const i of order) {
      const t = T[i], c = calOf(t);
      let ff = c.idx(limD) - c.idx(EFd[i]);
      for (const e of succ[i]) {
        let v;
        if (e.type === 'SS') v = c.idx(ESd[e.j]) - e.lag - c.idx(ESd[i]);
        else if (e.type === 'FF') v = c.idx(EFd[e.j]) - e.lag - c.idx(EFd[i]);
        else if (e.type === 'SF') v = c.idx(EFd[e.j]) - e.lag - c.idx(ESd[i]);
        else v = c.idx(ESd[e.j]) - e.lag - c.idx(EFd[i]);
        ff = Math.min(ff, v);
      }
      FFl[i] = Math.max(0, ff);
    }
    // summaries
    for (let i = n - 1; i >= 0; i--) {
      if (!summ[i]) continue;
      let es = Infinity, ef = -Infinity, ls = Infinity, lf = -Infinity, w = 0, wp = 0;
      for (let j = i + 1; j < ends[i]; j++) if (!summ[j]) {
        es = Math.min(es, ESd[j]); ef = Math.max(ef, EFd[j]); ls = Math.min(ls, LSd[j]); lf = Math.max(lf, LFd[j]);
        const dw = Math.max(1, D[j]); w += dw; wp += dw * (+T[j].pct || 0);
      }
      if (es === Infinity) { es = base.day(base.idx(start)); ef = es; ls = es; lf = es; }
      ESd[i] = es; EFd[i] = ef; LSd[i] = ls; LFd[i] = lf; TF[i] = 0; FFl[i] = 0;
      D[i] = Math.max(0, base.idx(ef) - base.idx(es));
      T[i].pct = w ? Math.round(wp / w * 10) / 10 : 0;
    }
    const thr = p.settings.critThreshold || 0;
    let wsum = 0, wp = 0;
    T.forEach((t, i) => {
      const c = calOf(t);
      const ms = !summ[i] && D[i] === 0;
      t._sum = summ[i]; t._ms = ms;
      t._es = ESd[i];
      t._ef = EFd[i] > ESd[i] ? EFd[i] - 1 : ESd[i];
      t._ls = LSd[i]; t._lf = LFd[i] > LSd[i] ? LFd[i] - 1 : LSd[i];
      if (summ[i] && t._ef < t._es) t._ef = t._es;
      t._msEnd = ms && pred[i].length > 0 && dn(t.aStart) == null && !(t.manual && t.mStart);
      if (t._msEnd) { t._es = t._ef = c.day(c.idx(ESd[i]) - 1); t._ls = t._lf = c.day(c.idx(LSd[i]) - 1); }
      t._d = D[i]; t._tf = TF[i]; t._ff = FFl[i];
      t._crit = !summ[i] && TF[i] <= thr && +t.pct < 100;
      t._rem = summ[i] ? null : (+t.pct >= 100 ? 0 : (dn(t.aStart) != null && +t.pct > 0 ? Math.max(0, Math.ceil(D[i] * (1 - t.pct / 100))) : D[i]));
      t._parent = parentOf[i] >= 0 ? T[parentOf[i]].uid : 0;
      t._late = !summ[i] && dn(t.deadline) != null && t._ef > dn(t.deadline);
      t._predCount = pred[i].length;
      // split segments (calendar days, end exclusive)
      t._segs = null;
      if (!summ[i] && D[i] > 0 && (t.splits || []).length && !(+t.pct >= 100 && t.aFinish)) {
        const segs = []; let cur = esI[i], done = 0;
        const sp = (t.splits || []).filter(s => +s.at > 0 && +s.at < D[i] && +s.gap > 0).sort((a, b) => a.at - b.at);
        for (const s of sp) { segs.push([c.day(cur), c.day(cur + (s.at - done) - 1) + 1]); cur += (s.at - done) + (+s.gap); done = +s.at; }
        segs.push([c.day(cur), c.day(cur + (D[i] - done) - 1) + 1]);
        t._segs = segs;
      }
      if (!summ[i]) { const dw = Math.max(1, D[i]); wsum += dw; wp += dw * (+t.pct || 0); }
    });
    for (let i = n - 1; i >= 0; i--) if (summ[i]) { let cr = false; for (let j = i + 1; j < ends[i]; j++) if (T[j]._crit) { cr = true; break; } T[i]._crit = cr; }
    const res = {
      cal: base, cals, calOf, start: base.day(base.idx(start)), finish: Math.max(base.day(base.idx(start)), pfD - 1), cycle,
      pct: wsum ? wp / wsum : 0, critCount: T.filter(t => t._crit && !t._sum).length,
      negFloat: T.filter(t => !t._sum && t._tf < 0).length, uidIdx, ends, range: [from, to]
    };
    p._r = res;
    return res;
  }
  function lagSum(t) { let s = 0; for (const l of (t.preds || [])) s += Math.abs(+l.lag || 0); return s; }

  // ---- predecessor text (MS Project style, using task codes) ----
  function predText(p, t) {
    const by = p._r ? p._r.uidIdx : null;
    return (t.preds || []).map(l => {
      const o = p.tasks.find(x => x.uid === l.uid); if (!o) return '';
      let s = (o.code || ('#' + o.uid));
      if (l.type !== 'FS' || l.lag) s += l.type;
      if (l.lag) s += (l.lag > 0 ? '+' : '') + l.lag + 'd';
      return s;
    }).filter(Boolean).join(', ');
  }
  function parsePredText(p, t, txt) {
    const out = [], errs = [];
    String(txt || '').split(/[,;]+/).map(s => s.trim()).filter(Boolean).forEach(tok => {
      const m = /^(.+?)(FS|SS|FF|SF)?([+-]\s*\d+(?:\.\d+)?)?\s*(d|วัน)?$/i.exec(tok.replace(/\s+/g, ''));
      if (!m) { errs.push(tok); return; }
      let key = m[1], o = null;
      if (/^#\d+$/.test(key)) o = p.tasks.find(x => x.uid === +key.slice(1));
      if (!o) o = p.tasks.find(x => (x.code || '').toLowerCase() === key.toLowerCase());
      if (!o && /^\d+$/.test(key)) o = p.tasks[+key - 1]; // row number like MS Project ID
      if (!o || o === t) { errs.push(tok); return; }
      out.push({ uid: o.uid, type: (m[2] || 'FS').toUpperCase(), lag: m[3] ? Math.round(parseFloat(m[3].replace(/\s/g, ''))) : 0 });
    });
    return { preds: out, errs };
  }

  // ---- formula engine for custom fields (no eval) ----
  function formula(src) {
    const toks = []; let i = 0; const s = String(src || '');
    while (i < s.length) {
      const ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === '[') { const j = s.indexOf(']', i); if (j < 0) throw new Error('ขาด ]'); toks.push({ t: 'f', v: s.slice(i + 1, j).trim() }); i = j + 1; continue; }
      if (ch === '"') { let j = i + 1, v = ''; while (j < s.length && s[j] !== '"') v += s[j++]; toks.push({ t: 's', v }); i = j + 1; continue; }
      const nm = /^\d+(\.\d+)?/.exec(s.slice(i)); if (nm) { toks.push({ t: 'n', v: +nm[0] }); i += nm[0].length; continue; }
      const op = /^(<=|>=|<>|[-+*/^&=<>(),])/.exec(s.slice(i)); if (op) { toks.push({ t: 'o', v: op[0] }); i += op[0].length; continue; }
      const id = /^[A-Za-z_฀-๿][\w฀-๿]*/.exec(s.slice(i)); if (id) { toks.push({ t: 'i', v: id[0] }); i += id[0].length; continue; }
      throw new Error('อักขระไม่ถูกต้อง: ' + ch);
    }
    let k = 0;
    const peek = () => toks[k], eat = v => { const t = toks[k]; if (!t || (v && t.v !== v)) throw new Error('คาดว่า ' + (v || 'ค่า')); k++; return t; };
    const isKw = (t, w) => t && t.t === 'i' && t.v.toLowerCase() === w;
    function expr() { return orE(); }
    function orE() { let a = andE(); while (isKw(peek(), 'or')) { k++; const b = andE(), x = a; a = c => (x(c) || b(c)) ? 1 : 0; } return a; }
    function andE() { let a = notE(); while (isKw(peek(), 'and')) { k++; const b = notE(), x = a; a = c => (x(c) && b(c)) ? 1 : 0; } return a; }
    function notE() { if (isKw(peek(), 'not')) { k++; const a = notE(); return c => a(c) ? 0 : 1; } return cmp(); }
    function cmp() {
      let a = cat();
      while (peek() && ['=', '<>', '<', '>', '<=', '>='].includes(peek().v)) {
        const o = eat().v, b = cat(), x = a;
        a = c => { const l = x(c), r = b(c); return ({ '=': l == r, '<>': l != r, '<': l < r, '>': l > r, '<=': l <= r, '>=': l >= r }[o]) ? 1 : 0; };
      }
      return a;
    }
    function cat() { let a = add(); while (peek() && peek().v === '&') { k++; const b = add(), x = a; a = c => String(x(c) ?? '') + String(b(c) ?? ''); } return a; }
    function add() { let a = mul(); while (peek() && (peek().v === '+' || peek().v === '-')) { const o = eat().v, b = mul(), x = a; a = o === '+' ? c => x(c) + b(c) : c => x(c) - b(c); } return a; }
    function mul() { let a = pow(); while (peek() && (peek().v === '*' || peek().v === '/' || isKw(peek(), 'mod'))) { const o = eat().v.toLowerCase(), b = pow(), x = a; a = o === '*' ? c => x(c) * b(c) : o === '/' ? c => { const d = b(c); return d ? x(c) / d : 0; } : c => x(c) % b(c); } return a; }
    function pow() { let a = un(); if (peek() && peek().v === '^') { k++; const b = pow(), x = a; return c => Math.pow(x(c), b(c)); } return a; }
    function un() { if (peek() && peek().v === '-') { k++; const a = un(); return c => -a(c); } if (peek() && peek().v === '+') { k++; return un(); } return prim(); }
    const FN = {
      iif: (c, a) => a[0] ? a[1] : a[2], abs: (c, a) => Math.abs(a[0]), round: (c, a) => { const m = Math.pow(10, a[1] || 0); return Math.round(a[0] * m) / m; },
      min: (c, a) => Math.min(...a), max: (c, a) => Math.max(...a), len: (c, a) => String(a[0] ?? '').length, left: (c, a) => String(a[0] ?? '').slice(0, a[1]), right: (c, a) => String(a[0] ?? '').slice(-a[1]),
      year: (c, a) => parts(a[0]).y, month: (c, a) => parts(a[0]).m + 1, day: (c, a) => parts(a[0]).d, weekday: (c, a) => wd(a[0]) + 1,
      datediff: (c, a) => (a[2] - a[1]) / ({ d: 1, ww: 7, m: 30.4375, yyyy: 365.25 }[String(a[0]).toLowerCase()] || 1),
      dateadd: (c, a) => a[2] + a[1] * ({ d: 1, ww: 7 }[String(a[0]).toLowerCase()] || 1),
      today: () => todayDn(), now: () => todayDn(), cstr: (c, a) => String(a[0]), val: (c, a) => parseFloat(a[0]) || 0, format: (c, a) => typeof a[0] === 'number' && a[0] > 3000 ? fmt(a[0]) : String(a[0]),
      ucase: (c, a) => String(a[0]).toUpperCase(), lcase: (c, a) => String(a[0]).toLowerCase(), switch: (c, a) => { for (let j = 0; j + 1 < a.length; j += 2) if (a[j]) return a[j + 1]; return ''; }
    };
    function prim() {
      const t = eat();
      if (t.t === 'n' || t.t === 's') return () => t.v;
      if (t.t === 'f') return c => c(t.v);
      if (t.t === 'o' && t.v === '(') { const a = expr(); eat(')'); return a; }
      if (t.t === 'i') {
        const nm = t.v.toLowerCase();
        if (nm === 'true' || nm === 'yes') return () => 1;
        if (nm === 'false' || nm === 'no') return () => 0;
        if (peek() && peek().v === '(') {
          k++; const args = [];
          if (peek() && peek().v !== ')') { args.push(expr()); while (peek() && peek().v === ',') { k++; args.push(expr()); } }
          eat(')');
          const f = FN[nm]; if (!f) throw new Error('ไม่รู้จักฟังก์ชัน ' + t.v);
          if (nm === 'iif') return c => args[0](c) ? args[1](c) : args[2](c);
          return c => f(c, args.map(a => a(c)));
        }
        return c => c(t.v);
      }
      throw new Error('สูตรไม่ถูกต้อง');
    }
    const fn = expr();
    if (k < toks.length) throw new Error('สูตรไม่ถูกต้องใกล้ "' + toks[k].v + '"');
    return fn;
  }
  // task field resolver for formulas
  function fieldGetter(p, t) {
    const F = {
      'duration': t._d, 'ระยะเวลา': t._d, '% complete': +t.pct || 0, 'percent complete': +t.pct || 0, '%': +t.pct || 0,
      'total float': t._tf, 'total slack': t._tf, 'free float': t._ff, 'free slack': t._ff, 'start': t._es, 'finish': t._ef, 'เริ่ม': t._es, 'เสร็จ': t._ef,
      'baseline start': dn(t.blStart), 'baseline finish': dn(t.blFinish), 'deadline': dn(t.deadline), 'remaining duration': t._rem, 'cost': +t.cost || 0, 'actual cost': +t.aCost || 0,
      'name': t.name, 'ชื่องาน': t.name, 'code': t.code, 'รหัส': t.code, 'owner': t.owner, 'ผู้รับผิดชอบ': t.owner, 'critical': t._crit ? 1 : 0, 'milestone': t._ms ? 1 : 0, 'summary': t._sum ? 1 : 0,
      'outline level': t.level, 'finish variance': t.blFinish ? t._ef - dn(t.blFinish) : 0, 'status date': dn(p.dataDate), 'project finish': p._r ? p._r.finish : null
    };
    return name => {
      const k = String(name).toLowerCase();
      if (k in F) return F[k];
      const f = (p.fields || []).find(x => x.name.toLowerCase() === k || x.key === k);
      if (f) return f.type === 'formula' ? evalField(p, t, f) : (t.cf || {})[f.key];
      const c = (p.codes || []).find(x => x.name.toLowerCase() === k);
      if (c) return (t.codes || {})[c.id] || '';
      return '';
    };
  }
  const fCache = new Map();
  function evalField(p, t, f) {
    try {
      let fn = fCache.get(f.formula); if (!fn) { fn = formula(f.formula); fCache.set(f.formula, fn); }
      t.__depth = (t.__depth || 0) + 1; if (t.__depth > 8) throw new Error('loop');
      const v = fn(fieldGetter(p, t)); return v;
    } catch (e) { return '#ERR'; } finally { t.__depth = (t.__depth || 1) - 1; }
  }

  const API = { DAY, TH_M, EN_M, dn, ds, wd, fmt, parts, todayDn, Cal, newTask, newProject, nextCode, nextUid, isSummary, children, descEnd, normalizeLevels, wbsNumbers, schedule, predText, parsePredText, LTYPES, formula, evalField, fieldGetter, getCal };
  G.KP = Object.assign(G.KP || {}, API);
  if (typeof module !== 'undefined') module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
