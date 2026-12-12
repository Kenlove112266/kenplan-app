/* KenPlan extra views: codes/fields, usage, team planner, leveling, network, calendar, reports, print, excel, monte carlo, compare */
(() => {
  'use strict';
  const K = window.KPI; if (!K) return;
  const $ = s => document.querySelector(s);
  const { esc, num, F, FD, ic, toast, modal, confirmBox } = K;
  const OV = K.OV;
  const P = () => K.P;
  const change = f => K.change(f);
  const leaves = () => P().tasks.filter(t => !t._sum);
  const dpr = () => window.devicePixelRatio || 1;
  const font = () => getComputedStyle(document.body).fontFamily;
  function sized(can, W, H) { can.width = Math.round(W * dpr()); can.height = Math.round(H * dpr()); can.style.width = W + 'px'; can.style.height = H + 'px'; const g = can.getContext('2d'); g.setTransform(dpr(), 0, 0, dpr(), 0, 0); return g; }
  const head = (t, p, act) => '<div class="vh"><div><h2>' + t + '</h2><p>' + p + '</p></div><div class="act">' + (act || '') + '</div></div>';
  const PAL = ['#4f8df9', '#8b5cf6', '#14b8a6', '#f59e0b', '#ec4899', '#22c55e', '#06b6d4', '#f97316', '#ef4444', '#a3e635'];

  // ================= codes & custom fields =================
  K.EXT.codes = function () {
    const p = P(); p.codes = p.codes || []; p.fields = p.fields || [];
    OV.innerHTML = head('รหัสงาน และ ฟิลด์กำหนดเอง', 'รหัสงาน (Activity Codes) ใช้จัดกลุ่ม/กรอง/ระบายสีงาน เช่น โซน ชั้น ผู้รับเหมา · ฟิลด์กำหนดเองเพิ่มเป็นคอลัมน์ได้ รองรับสูตรแบบ MS Project') +
      '<div class="grid2"><div class="box"><h3>รหัสงาน</h3>' + p.codes.map((c, ci) => '<div style="border:1px solid var(--line);border-radius:10px;padding:10px;margin-bottom:10px"><div style="display:flex;gap:8px;align-items:center;margin-bottom:8px"><input data-cn="' + ci + '" value="' + esc(c.name) + '" style="flex:1;font-weight:600"><button class="btn" data-cadd="' + ci + '">+ ค่า</button><button class="x" data-cdel="' + ci + '">✕</button></div><table class="minitbl"><tr><th>ค่า</th><th>คำอธิบาย</th><th>สี</th><th>จำนวนงาน</th><th></th></tr>' +
        c.values.map((v, vi) => '<tr><td><input data-cv="' + ci + ',' + vi + '" data-f="v" value="' + esc(v.v) + '"></td><td><input data-cv="' + ci + ',' + vi + '" data-f="desc" value="' + esc(v.desc || '') + '"></td><td><input type="color" data-cv="' + ci + ',' + vi + '" data-f="color" value="' + esc(v.color || PAL[vi % PAL.length]) + '" style="width:44px;padding:2px"></td><td>' + p.tasks.filter(t => (t.codes || {})[c.id] === v.v).length + '</td><td><button class="x" data-cvdel="' + ci + ',' + vi + '">✕</button></td></tr>').join('') + '</table></div>').join('') +
      '<button class="btn pri" id="codeNew">+ เพิ่มรหัสงาน</button><p class="mut">กำหนดรหัสให้งานได้ที่แผงรายละเอียด แท็บ ทั่วไป หรือเปิดคอลัมน์รหัสในตาราง · ส่งออกไป MS Project เป็นฟิลด์ Text</p></div>' +
      '<div class="box"><h3>ฟิลด์กำหนดเอง</h3><table class="minitbl"><tr><th>ชื่อ</th><th>ชนิด</th><th>สูตร (ถ้าเป็นสูตร)</th><th></th></tr>' +
      p.fields.map((f, k) => { let err = ''; if (f.type === 'formula') { try { KP.formula(f.formula); } catch (e) { err = e.message; } } return '<tr><td><input data-fn="' + k + '" data-f="name" value="' + esc(f.name) + '"></td><td><select data-fn="' + k + '" data-f="type">' + [['text', 'ข้อความ'], ['number', 'ตัวเลข'], ['flag', 'ใช่/ไม่'], ['date', 'วันที่'], ['formula', 'สูตร']].map(([a, b]) => '<option value="' + a + '"' + (f.type === a ? ' selected' : '') + '>' + b + '</option>').join('') + '</select></td><td>' + (f.type === 'formula' ? '<input data-fn="' + k + '" data-f="formula" value="' + esc(f.formula || '') + '" style="width:100%;font-family:Consolas,monospace">' + (err ? '<div class="neg" style="font-size:11px">' + esc(err) + '</div>' : '') : '<span class="mut">—</span>') + '</td><td><button class="x" data-fdel="' + k + '">✕</button></td></tr>'; }).join('') +
      '</table><button class="btn pri" id="fieldNew" style="margin-top:8px">+ เพิ่มฟิลด์</button>' +
      '<details style="margin-top:12px"><summary class="mut" style="cursor:pointer">ตัวอย่างสูตรและฟิลด์ที่ใช้ได้</summary><div class="mut" style="font-size:12px;line-height:1.7;margin-top:6px">ฟิลด์: [Duration] [% Complete] [Total Float] [Free Float] [Start] [Finish] [Baseline Finish] [Finish Variance] [Deadline] [Cost] [Actual Cost] [Name] [Code] [Owner] [Critical] [Milestone] [Outline Level] [Status Date] หรือชื่อฟิลด์/รหัสที่สร้างเอง<br>ฟังก์ชัน: IIf, Switch, Abs, Round, Min, Max, Len, Left, Right, Year, Month, Day, Weekday, DateDiff("d",a,b), DateAdd("d",n,a), Today, UCase, LCase, Val, CStr<br>ตัวดำเนินการ: + - * / ^ Mod &amp; = &lt;&gt; &lt; &gt; &lt;= &gt;= And Or Not<br>ตัวอย่าง: <code>IIf([% Complete]=100,"เสร็จ",IIf([Finish Variance]&gt;0,"ล่าช้า","ตามแผน"))</code> · <code>[Cost]*1.07</code> · <code>DateDiff("d",[Status Date],[Finish])</code></div></details></div></div>';
    const upd = f => change(f);
    $('#codeNew').onclick = () => upd(() => { p.codes.push({ id: 'k' + Date.now().toString(36), name: 'รหัสใหม่', values: [{ v: 'A', desc: '', color: PAL[0] }] }); });
    $('#fieldNew').onclick = () => upd(() => { p.fields.push({ key: 'f' + Date.now().toString(36), name: 'ฟิลด์ใหม่', type: 'text', formula: '' }); });
    OV.querySelectorAll('[data-cn]').forEach(el => el.onchange = () => upd(() => { p.codes[+el.dataset.cn].name = el.value; }));
    OV.querySelectorAll('[data-cadd]').forEach(el => el.onclick = () => upd(() => { const c = p.codes[+el.dataset.cadd]; c.values.push({ v: String.fromCharCode(65 + c.values.length % 26) + (c.values.length >= 26 ? c.values.length : ''), desc: '', color: PAL[c.values.length % PAL.length] }); }));
    OV.querySelectorAll('[data-cdel]').forEach(el => el.onclick = async () => { const c = p.codes[+el.dataset.cdel]; if (await confirmBox('ลบรหัสงาน', 'ลบรหัส "' + esc(c.name) + '" และค่าที่กำหนดในทุกงาน?')) upd(() => { p.codes.splice(+el.dataset.cdel, 1); p.tasks.forEach(t => { if (t.codes) delete t.codes[c.id]; }); }); });
    OV.querySelectorAll('[data-cv]').forEach(el => el[el.type === 'color' ? 'onchange' : 'onchange'] = () => upd(() => { const [ci, vi] = el.dataset.cv.split(',').map(Number); const c = p.codes[ci], v = c.values[vi]; if (el.dataset.f === 'v') { const old = v.v; v.v = el.value; p.tasks.forEach(t => { if ((t.codes || {})[c.id] === old) t.codes[c.id] = el.value; }); } else v[el.dataset.f] = el.value; }));
    OV.querySelectorAll('[data-cvdel]').forEach(el => el.onclick = () => upd(() => { const [ci, vi] = el.dataset.cvdel.split(',').map(Number); p.codes[ci].values.splice(vi, 1); }));
    OV.querySelectorAll('[data-fn]').forEach(el => el.onchange = () => upd(() => { const f = p.fields[+el.dataset.fn]; f[el.dataset.f] = el.value; }));
    OV.querySelectorAll('[data-fdel]').forEach(el => el.onclick = () => upd(() => { const f = p.fields.splice(+el.dataset.fdel, 1)[0]; p.tasks.forEach(t => { if (t.cf) delete t.cf[f.key]; }); K.UI.cols = K.UI.cols.filter(c => c !== 'cf:' + f.key); }));
  };

  // ================= timephased helpers =================
  function periods(scale) {
    const r = P()._r; const a = r.start, b = r.finish;
    const out = [];
    if (scale === 'day') for (let d = a; d <= b; d++) out.push([d, d + 1]);
    else if (scale === 'month') { let p = KP.parts(a), d = KP.dn(p.y + '-' + String(p.m + 1).padStart(2, '0') + '-01'); while (d <= b) { const q = KP.parts(d); const nx = KP.dn((q.m === 11 ? q.y + 1 : q.y) + '-' + String((q.m + 1) % 12 + 1).padStart(2, '0') + '-01'); out.push([d, nx]); d = nx; } }
    else { let d = a - ((KP.wd(a) + 6) % 7); while (d <= b) { out.push([d, d + 7]); d += 7; } }
    return out;
  }
  const plabel = (pr, scale) => { const p = KP.parts(pr[0]); return scale === 'month' ? KP.TH_M[p.m] + ' ' + String(p.y).slice(2) : scale === 'day' ? p.d + '/' + (p.m + 1) : p.d + ' ' + KP.TH_M[p.m]; };
  function workIn(t, a, b) { // working days of task t inside [a,b)
    const c = P()._r.calOf(t); const segs = t._segs || [[t._es, t._ef + 1]]; let n = 0;
    for (const [s, e] of segs) { const lo = Math.max(s, a), hi = Math.min(e, b); if (hi > lo) n += c.count(lo, hi - 1); }
    return n;
  }
  function dailyLoad() { // resource uid -> Map(day -> units)
    const m = new Map();
    for (const t of leaves()) for (const a of (t.res || [])) {
      const r = P().resources.find(x => x.uid === a.r); if (!r || r.type === 'material') continue;
      const c = P()._r.calOf(t); const segs = t._segs || [[t._es, t._ef + 1]];
      if (!m.has(r.uid)) m.set(r.uid, new Map()); const mm = m.get(r.uid);
      for (const [s, e] of segs) for (let d = s; d < e; d++) if (c.isWork(d)) mm.set(d, (mm.get(d) || 0) + (+a.units || 0));
    }
    return m;
  }
  let uScale = 'week';
  const fmtU = v => v ? (Math.round(v * 10) / 10).toLocaleString('th-TH') : '';
  K.EXT.tusage = function () {
    const p = P(), per = periods(uScale);
    let html = '<table class="usage"><tr><th class="nm">งาน / ทรัพยากร</th><th>รวม</th>' + per.map(x => '<th>' + plabel(x, uScale) + '</th>').join('') + '</tr>';
    for (const t of p.tasks) {
      if (t._sum) { html += '<tr class="rh"><td class="nm" style="padding-left:' + (t.level * 12 - 6) + 'px">' + esc(t.name) + '</td><td></td>' + per.map(() => '<td></td>').join('') + '</tr>'; continue; }
      const asg = (t.res || []).map(a => ({ a, r: p.resources.find(x => x.uid === a.r) })).filter(x => x.r);
      const tot = per.map(pr => asg.reduce((s, x) => s + workIn(t, pr[0], pr[1]) * (+x.a.units || 0), 0));
      html += '<tr data-sel="' + t.uid + '" class="click"><td class="nm" style="padding-left:' + (t.level * 12) + 'px">' + esc((t.code ? t.code + ' ' : '') + t.name) + '</td><td>' + fmtU(tot.reduce((a, b) => a + b, 0)) + '</td>' + tot.map(v => '<td class="' + (v ? '' : 'z') + '">' + fmtU(v) + '</td>').join('') + '</tr>';
      for (const x of asg) { const vals = per.map(pr => workIn(t, pr[0], pr[1]) * (+x.a.units || 0)); html += '<tr><td class="nm" style="padding-left:' + (t.level * 12 + 18) + 'px;color:var(--ink2)">↳ ' + esc(x.r.name) + ' × ' + x.a.units + (x.r.type === 'material' ? ' ' + esc(x.r.unit || '') : '') + '</td><td>' + fmtU(vals.reduce((a, b) => a + b, 0)) + '</td>' + vals.map(v => '<td class="' + (v ? '' : 'z') + '">' + fmtU(v) + '</td>').join('') + '</tr>'; }
    }
    OV.innerHTML = head('Task Usage', 'ปริมาณงานของแต่ละงานแยกตามทรัพยากร หน่วย: คน-วัน (วัสดุ: หน่วยของวัสดุ)', scaleSel()) + '<div class="box" style="padding:0;overflow:auto;max-height:calc(100vh - 210px)">' + html + '</table></div>';
    bindScale();
  };
  K.EXT.rusage = function () {
    const p = P(), per = periods(uScale), load = dailyLoad();
    let html = '<table class="usage"><tr><th class="nm">ทรัพยากร / งาน</th><th>รวม</th>' + per.map(x => '<th>' + plabel(x, uScale) + '</th>').join('') + '</tr>';
    for (const r of p.resources) {
      const tasks = leaves().filter(t => (t.res || []).some(a => a.r === r.uid));
      const lm = load.get(r.uid) || new Map();
      const tot = per.map(pr => tasks.reduce((s, t) => s + t.res.filter(a => a.r === r.uid).reduce((q, a) => q + workIn(t, pr[0], pr[1]) * (+a.units || 0), 0), 0));
      const over = per.map(pr => { let o = false; for (let d = pr[0]; d < pr[1]; d++) if ((lm.get(d) || 0) > (+r.max || 1) + 1e-9) { o = true; break; } return o; });
      html += '<tr class="rh"><td class="nm">' + (over.some(Boolean) ? '<span style="color:var(--crit)">⚠ </span>' : '') + esc(r.name) + ' <span class="mut" style="font-weight:400">(สูงสุด ' + r.max + '/วัน)</span></td><td>' + fmtU(tot.reduce((a, b) => a + b, 0)) + '</td>' + tot.map((v, i) => '<td class="' + (over[i] ? 'ov' : v ? '' : 'z') + '">' + fmtU(v) + '</td>').join('') + '</tr>';
      for (const t of tasks) { const vals = per.map(pr => t.res.filter(a => a.r === r.uid).reduce((q, a) => q + workIn(t, pr[0], pr[1]) * (+a.units || 0), 0)); html += '<tr class="click" data-sel="' + t.uid + '"><td class="nm" style="padding-left:22px;color:var(--ink2)">' + esc((t.code ? t.code + ' ' : '') + t.name) + '</td><td>' + fmtU(vals.reduce((a, b) => a + b, 0)) + '</td>' + vals.map(v => '<td class="' + (v ? '' : 'z') + '">' + fmtU(v) + '</td>').join('') + '</tr>'; }
    }
    const overN = p.resources.filter(r => { const lm = load.get(r.uid); if (!lm) return false; for (const v of lm.values()) if (v > (+r.max || 1) + 1e-9) return true; return false; }).length;
    OV.innerHTML = head('Resource Usage', 'การใช้ทรัพยากรรายช่วงเวลา หน่วย: คน-วัน · ช่องสีแดง = ใช้เกินจำนวนสูงสุดอย่างน้อย 1 วัน' + (overN ? ' · <b class="neg">' + overN + ' ทรัพยากรเกินกำลัง</b>' : ''), scaleSel() + '<button class="btn pri" id="lvlBtn">เกลี่ยทรัพยากร...</button>') + '<div class="box" style="padding:0;overflow:auto;max-height:calc(100vh - 210px)">' + html + '</table></div>';
    bindScale(); $('#lvlBtn').onclick = levelDialog;
  };
  const scaleSel = () => '<select id="uScale" style="height:32px"><option value="day"' + (uScale === 'day' ? ' selected' : '') + '>รายวัน</option><option value="week"' + (uScale === 'week' ? ' selected' : '') + '>รายสัปดาห์</option><option value="month"' + (uScale === 'month' ? ' selected' : '') + '>รายเดือน</option></select>';
  const bindScale = () => { $('#uScale').onchange = e => { uScale = e.target.value; K.renderAll(); }; };

  // ================= resource leveling =================
  async function levelDialog() {
    const p = P();
    if (!p.resources.some(r => r.type !== 'material')) return toast('ยังไม่มีทรัพยากรแรงงาน');
    const v = await modal('เกลี่ยทรัพยากร (Resource Leveling)', '<p>เลื่อนงานที่ใช้ทรัพยากรเกินจำนวนสูงสุด โดยเลื่อนงานที่มี Float มากและเริ่มทีหลังก่อน (แบบ Standard ของ MS Project) งานที่เริ่มแล้ว งาน Manual และงานที่มีข้อจำกัดแข็งจะไม่ถูกเลื่อน</p><div class="form" style="grid-template-columns:1fr 1fr"><label>วิธี<select name="mode"><option value="all">เกลี่ยทั้งหมด (อาจเลื่อนวันเสร็จ)</option><option value="slack">เฉพาะภายใน Float (ไม่เลื่อนวันเสร็จ)</option></select></label><label>ก่อนเกลี่ย<select name="clear"><option value="1">ล้างการเกลี่ยเดิมก่อน</option><option value="0">คงค่าเดิม</option></select></label></div>', [{ t: 'ล้างการเกลี่ยทั้งหมด', v: 'clear' }, { t: 'ยกเลิก' }, { t: 'เกลี่ยเลย', v: 'form', pri: 1 }]);
    if (!v) return;
    if (v === 'clear') { change(() => { p.tasks.forEach(t => t.lvl = 0); }); return toast('ล้างการเกลี่ยแล้ว'); }
    const before = p._r.finish;
    let moved = new Set(), iter = 0, unresolved = 0;
    K.change(() => {
      if (v.clear === '1') p.tasks.forEach(t => t.lvl = 0);
      const skip = new Set();
      while (iter++ < 4000) {
        KP.schedule(p);
        const load = dailyLoad(); let hitD = null, hitR = null;
        for (const r of p.resources) { const lm = load.get(r.uid); if (!lm) continue; for (const [d, u] of lm) if (u > (+r.max || 1) + 1e-9 && !skip.has(r.uid + ':' + d) && (hitD == null || d < hitD)) { hitD = d; hitR = r; } }
        if (hitD == null) break;
        const cands = leaves().filter(t => !t.aStart && !t.manual && !['MSO', 'MFO'].includes(t.cons) && hitD >= t._es && hitD <= t._ef && (t.res || []).some(a => a.r === hitR.uid) && P()._r.calOf(t).isWork(hitD) && (v.mode !== 'slack' || t._tf > 0));
        const active = leaves().filter(t => hitD >= t._es && hitD <= t._ef && (t.res || []).some(a => a.r === hitR.uid));
        if (cands.length === 0 || (cands.length === active.length && active.length === 1)) { skip.add(hitR.uid + ':' + hitD); unresolved++; continue; }
        cands.sort((a, b) => (b._tf - a._tf) || (b._es - a._es) || (P().tasks.indexOf(b) - P().tasks.indexOf(a)));
        const t = cands[0], c = P()._r.calOf(t);
        if (cands.length === active.length) { /* keep the highest-priority one in place */ }
        t.lvl = (+t.lvl || 0) + Math.max(1, c.idx(hitD + 1) - c.idx(t._es));
        moved.add(t.uid);
      }
    });
    const after = P()._r.finish;
    modal('ผลการเกลี่ยทรัพยากร', '<p>เลื่อน <b>' + moved.size + '</b> งาน · วันเสร็จ ' + F(before) + ' → <b>' + F(after) + '</b>' + (after > before ? ' <span class="neg">(+' + P()._r.cal.count(before + 1, after) + ' วันทำงาน)</span>' : '') + '</p>' + (unresolved ? '<p class="neg">มี ' + unresolved + ' จุดที่เกลี่ยไม่ได้ (เช่น งานเดียวใช้เกินจำนวนสูงสุด หรือเป็นงานที่เริ่มแล้ว) — ตรวจที่ Resource Usage</p>' : '<p>ไม่มีทรัพยากรเกินกำลังแล้ว</p>') + '<p class="mut">ดูจำนวนวันที่เลื่อนได้ที่ฟิลด์ Leveling delay (กด Ctrl+Z เพื่อเลิกทำ)</p>');
  }

  // ================= team planner =================
  let tpDrag = null;
  K.EXT.team = function () {
    const p = P(), r = p._r;
    OV.innerHTML = head('Team Planner', 'งานของแต่ละทรัพยากรบนเส้นเวลา · ลากแท่งไปแถวทรัพยากรอื่นเพื่อเปลี่ยนผู้ทำ · แดง = เกินกำลัง · ดับเบิลคลิกเพื่อไปที่ Gantt') + '<div class="box" style="padding:0;overflow:auto;max-height:calc(100vh - 210px)" id="tpWrap"><canvas id="tp"></canvas></div>';
    const lanesOf = list => { const lanes = []; for (const t of list.sort((a, b) => a._es - b._es)) { let k = lanes.findIndex(e => e < t._es); if (k < 0) { k = lanes.length; lanes.push(0); } lanes[k] = t._ef; t.__lane = k; } return Math.max(1, lanes.length); };
    const rowsR = p.resources.filter(x => x.type !== 'material').map(res => ({ res, tasks: leaves().filter(t => (t.res || []).some(a => a.r === res.uid)) }));
    rowsR.push({ res: null, tasks: leaves().filter(t => !(t.res || []).length && !t._ms) });
    let y = 34; for (const rw of rowsR) { rw.y = y; rw.n = lanesOf(rw.tasks.slice()); rw.h = rw.n * 22 + 12; y += rw.h; }
    const px = 7, L = 190, a = r.start - 7, b = r.finish + 14, W = L + (b - a) * px, H = y + 10;
    const can = $('#tp'), g = sized(can, W, H), C = K.C, load = dailyLoad();
    const x = d => L + (d - a) * px;
    g.font = '11.5px ' + font(); g.textBaseline = 'middle';
    for (let d = a; d <= b; d++) { const pp = KP.parts(d); if (!r.cal.isWork(d)) { g.fillStyle = C.weekend; g.fillRect(x(d), 0, px, H); } if (pp.d === 1) { g.fillStyle = C.line; g.fillRect(x(d), 0, 1, H); g.fillStyle = C.ink2; g.fillText(KP.TH_M[pp.m] + ' ' + String(pp.y).slice(2), x(d) + 4, 14); } }
    for (const rw of rowsR) {
      g.fillStyle = C.line; g.fillRect(0, rw.y + rw.h - 1, W, 1);
      g.fillStyle = C.panel; g.fillRect(0, rw.y, L - 4, rw.h - 1); g.fillStyle = rw.res ? C.ink : C.ink3; g.fillText(rw.res ? rw.res.name : 'ไม่มีทรัพยากร', 10, rw.y + 14);
      if (rw.res) { const lm = load.get(rw.res.uid) || new Map(); g.fillStyle = C.crit; g.globalAlpha = .25; for (const [d, u] of lm) if (u > (+rw.res.max || 1) + 1e-9) g.fillRect(x(d), rw.y, px, rw.h - 1); g.globalAlpha = 1; }
      for (const t of rw.tasks) {
        const ty = rw.y + 6 + t.__lane * 22, x1 = x(t._es), x2 = x(t._ef + 1);
        g.fillStyle = t._crit ? C.crit : (t.color || PAL[(P().tasks.indexOf(t)) % PAL.length]); K.rr(g, x1, ty, Math.max(4, x2 - x1), 18, 4);
        if (+t.pct > 0) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x1, ty, (x2 - x1) * t.pct / 100, 18); }
        g.save(); g.beginPath(); g.rect(x1, ty, x2 - x1, 18); g.clip(); g.fillStyle = '#fff'; g.fillText(t.name, x1 + 5, ty + 9); g.restore();
        t.__box = [x1, ty, x2, ty + 18, rw];
      }
    }
    const xd = x(KP.dn(p.dataDate)); g.setLineDash([4, 4]); g.strokeStyle = C.acc2; g.beginPath(); g.moveTo(xd, 20); g.lineTo(xd, H); g.stroke(); g.setLineDash([]);
    const find = e => { const rc = can.getBoundingClientRect(), mx = e.clientX - rc.left, my = e.clientY - rc.top; let t = null; for (const rw of rowsR) for (const tt of rw.tasks) { const bx = tt.__box; if (bx && mx >= bx[0] && mx <= bx[2] && my >= bx[1] && my <= bx[3]) t = tt; } const row = rowsR.find(rw => my >= rw.y && my < rw.y + rw.h); return { t, row }; };
    can.onmousedown = e => { const f = find(e); if (f.t) tpDrag = { t: f.t, from: f.row }; };
    can.onmouseup = e => { if (!tpDrag) return; const f = find(e), d = tpDrag; tpDrag = null; if (!f.row || f.row === d.from) return; const t = d.t; change(() => { const fromR = d.from.res, toR = f.row.res; if (!toR) { t.res = (t.res || []).filter(a => !fromR || a.r !== fromR.uid); return; } const ex = (t.res || []).find(a => fromR && a.r === fromR.uid); if (ex) ex.r = toR.uid; else t.res = (t.res || []).concat([{ r: toR.uid, units: 1 }]); const seen = new Set(); t.res = t.res.filter(a => !seen.has(a.r) && seen.add(a.r)); }); toast('ย้าย "' + t.name + '" ไปที่ ' + (f.row.res ? f.row.res.name : 'ไม่มีทรัพยากร')); };
    can.ondblclick = e => { const f = find(e); if (f.t) goTask(f.t); };
  };
  function goTask(t) { K.go('act'); K.selectTask(t.uid, {}); K.gotoDate(t._es); }

  // ================= network diagram =================
  let netZoom = 1, netCrit = false;
  K.EXT.net = function () {
    const p = P(), T = leaves().filter(t => !netCrit || t._crit);
    const set = new Set(T.map(t => t.uid)), by = new Map(T.map(t => [t.uid, t]));
    const col = new Map();
    const order = T.slice().sort((a, b) => a._es - b._es || p.tasks.indexOf(a) - p.tasks.indexOf(b));
    for (let pass = 0; pass < 3; pass++) for (const t of order) { let c = 0; for (const l of (t.preds || [])) if (set.has(l.uid) && col.has(l.uid)) c = Math.max(c, col.get(l.uid) + 1); col.set(t.uid, c); }
    const cols = []; for (const t of order) { const c = col.get(t.uid); (cols[c] = cols[c] || []).push(t); }
    const BW = 178, BH = 78, GX = 54, GY = 18, z = netZoom;
    const pos = new Map(); let maxY = 0;
    cols.forEach((list, c) => (list || []).forEach((t, k) => { pos.set(t.uid, [20 + c * (BW + GX), 20 + k * (BH + GY)]); maxY = Math.max(maxY, 20 + k * (BH + GY) + BH); }));
    const W = (20 + cols.length * (BW + GX)) * z, H = (maxY + 30) * z;
    OV.innerHTML = head('Network Diagram', T.length + ' งาน · กรอบแดง = เส้นทางวิกฤต · พื้นเทา = เสร็จแล้ว · ดับเบิลคลิกกล่องเพื่อไปที่ Gantt', '<button class="btn' + (netCrit ? ' pri' : '') + '" id="nCrit">เฉพาะงานวิกฤต</button><button class="btn" id="nOut">−</button><button class="btn" id="nIn">+</button>') + '<div class="box" style="padding:0;overflow:auto;max-height:calc(100vh - 210px)"><canvas id="netc"></canvas></div>';
    $('#nCrit').onclick = () => { netCrit = !netCrit; K.EXT.net(); }; $('#nIn').onclick = () => { netZoom = Math.min(2, netZoom + .15); K.EXT.net(); }; $('#nOut').onclick = () => { netZoom = Math.max(.4, netZoom - .15); K.EXT.net(); };
    if (W * H * dpr() * dpr() > 2.5e8) { OV.querySelector('.box').innerHTML = '<p style="padding:16px">แผนใหญ่เกินไปสำหรับแสดงทั้งหมด ลองเลือก "เฉพาะงานวิกฤต" หรือย่อขนาด</p>'; return; }
    const can = $('#netc'), g = sized(can, W, H), C = K.C; g.scale(z, z);
    g.lineWidth = 1.2;
    for (const t of T) for (const l of (t.preds || [])) {
      if (!set.has(l.uid)) continue; const a = pos.get(l.uid), b = pos.get(t.uid); const pt = by.get(l.uid);
      const crit = pt._crit && t._crit; g.strokeStyle = crit ? C.crit : C.ink3; g.fillStyle = g.strokeStyle;
      const x1 = a[0] + BW, y1 = a[1] + BH / 2, x2 = b[0], y2 = b[1] + BH / 2, mx = x2 - GX / 2;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(Math.max(x1 + 8, mx), y1); g.lineTo(Math.max(x1 + 8, mx), y2); g.lineTo(x2 - 2, y2); g.stroke();
      g.beginPath(); g.moveTo(x2 - 1, y2); g.lineTo(x2 - 7, y2 - 4); g.lineTo(x2 - 7, y2 + 4); g.fill();
      if (l.type !== 'FS' || l.lag) { g.fillStyle = C.ink2; g.font = '10px ' + font(); g.fillText(l.type + (l.lag ? (l.lag > 0 ? '+' : '') + l.lag : ''), Math.max(x1 + 8, mx) + 3, y2 - 5); }
    }
    g.textBaseline = 'middle';
    for (const t of T) {
      const [x, y] = pos.get(t.uid), done = +t.pct >= 100;
      g.fillStyle = done ? C.panel2 : C.panel; K.rr(g, x, y, BW, BH, 8);
      g.strokeStyle = t._crit ? C.crit : (t._ms ? C.ms : C.line2); g.lineWidth = t._crit ? 2 : 1.2; g.beginPath(); g.roundRect ? g.roundRect(x, y, BW, BH, 8) : g.rect(x, y, BW, BH); g.stroke();
      g.fillStyle = t._crit ? C.crit : C.acc2; g.font = '600 11px ' + font(); g.fillText((t._ms ? '◆ ' : '') + (t.code || ''), x + 8, y + 12);
      g.fillStyle = C.ink2; g.font = '10.5px ' + font(); g.fillText(t._d + ' วัน · ' + Math.round(+t.pct || 0) + '%', x + BW - 76, y + 12);
      g.fillStyle = C.ink; g.font = '12px ' + font(); let nm = t.name; while (g.measureText(nm).width > BW - 16 && nm.length > 3) nm = nm.slice(0, -2); if (nm !== t.name) nm += '…'; g.fillText(nm, x + 8, y + 30);
      g.fillStyle = C.line; g.fillRect(x + 1, y + 42, BW - 2, 1);
      g.font = '10.5px ' + font(); g.fillStyle = C.ink2;
      g.fillText('ES ' + F(t._es), x + 8, y + 54); g.fillText('EF ' + F(t._ef), x + BW / 2 + 4, y + 54);
      g.fillText('TF ' + t._tf, x + 8, y + 68); g.fillStyle = C.ink3; g.fillText('LF ' + F(t._lf), x + BW / 2 + 4, y + 68);
    }
    can.ondblclick = e => { const rc = can.getBoundingClientRect(), mx = (e.clientX - rc.left) / z, my = (e.clientY - rc.top) / z; for (const t of T) { const [x, y] = pos.get(t.uid); if (mx >= x && mx <= x + BW && my >= y && my <= y + BH) return goTask(t); } };
  };

  // ================= calendar view =================
  let calMonth = null;
  K.EXT.calv = function () {
    const p = P(); if (calMonth == null) { const q = KP.parts(KP.dn(p.dataDate)); calMonth = q.y * 12 + q.m; }
    const y = Math.floor(calMonth / 12), m = calMonth % 12;
    const first = KP.dn(y + '-' + String(m + 1).padStart(2, '0') + '-01'); const start = first - KP.wd(first);
    const dnames = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];
    let cells = '';
    for (let k = 0; k < 42; k++) {
      const d = start + k, q = KP.parts(d);
      const evs = leaves().filter(t => d >= t._es && d <= t._ef && (t._ms ? d === t._es : p._r.calOf(t).isWork(d)));
      evs.sort((a, b) => (b._crit - a._crit) || a._es - b._es);
      cells += '<div class="d' + (p._r.cal.isWork(d) ? '' : ' off') + (q.m !== m ? ' out' : '') + '"><div class="n">' + q.d + (d === KP.dn(p.dataDate) ? ' <b style="color:var(--acc2)">Data Date</b>' : '') + '</div>' + evs.slice(0, 4).map(t => '<div class="ev" data-sel="' + t.uid + '" title="' + esc(t.name) + '" style="background:' + (t._ms ? 'var(--ms)' : +t.pct >= 100 ? 'var(--done)' : t._crit ? 'var(--crit)' : (t.color || 'var(--bar)')) + '">' + (t._ms ? '◆ ' : '') + esc(t.name) + '</div>').join('') + (evs.length > 4 ? '<div class="mut" style="font-size:11px">+' + (evs.length - 4) + ' งาน</div>' : '') + '</div>';
    }
    OV.innerHTML = head('ปฏิทินงาน', KP.TH_M[m] + ' ' + y + ' (พ.ศ. ' + (y + 543) + ')', '<button class="btn" id="cmPrev">‹ เดือนก่อน</button><button class="btn" id="cmNow">Data Date</button><button class="btn" id="cmNext">เดือนถัดไป ›</button>') + '<div class="calgrid">' + dnames.map(n => '<div class="h">' + n + '</div>').join('') + cells + '</div>';
    $('#cmPrev').onclick = () => { calMonth--; K.EXT.calv(); }; $('#cmNext').onclick = () => { calMonth++; K.EXT.calv(); }; $('#cmNow').onclick = () => { calMonth = null; K.EXT.calv(); };
  };

  window.KPV = Object.assign(window.KPV || {}, { levelDialog, goTask, periods, workIn });
})();
