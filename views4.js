/* KenPlan: progress snapshots, import tasks from Excel/CSV/clipboard */
(() => {
  'use strict';
  const K = window.KPI; if (!K) return;
  const $ = s => document.querySelector(s);
  const { esc, F, FD, toast, modal } = K;
  const P = () => K.P;

  // ================= progress snapshots =================
  function planPct(p, d) {
    const useBL = p.tasks.some(t => t.blStart); let w = 0, s = 0;
    for (const t of p.tasks) { if (t._sum) continue; const dw = Math.max(1, t._d); w += dw; let a = t._es, b = t._ef; if (useBL && t.blStart && t.blFinish) { a = KP.dn(t.blStart); b = KP.dn(t.blFinish); } s += dw * (d < a ? 0 : d >= b ? 1 : (d - a + 1) / (b - a + 1)); }
    return w ? s / w * 100 : 0;
  }
  async function takeSnapshot() {
    const p = P(); p.snapshots = p.snapshots || [];
    const ex = p.snapshots.find(s => s.date === p.dataDate);
    const v = await modal('บันทึกความก้าวหน้า (Snapshot)', '<p>เก็บสถานะ ณ Data Date <b>' + FD(p.dataDate) + '</b>: ความก้าวหน้าจริง <b>' + p._r.pct.toFixed(1) + '%</b>, แผน ' + planPct(p, KP.dn(p.dataDate)).toFixed(1) + '%, วันเสร็จคาดการณ์ ' + F(p._r.finish) + '</p>' + (ex ? '<p class="neg">มี Snapshot ของวันนี้อยู่แล้ว จะถูกแทนที่</p>' : '') + '<div class="form"><label class="w2">หมายเหตุ (ถ้ามี)<input name="note" placeholder="เช่น รายงานประจำสัปดาห์ที่ 18"></label></div><p class="mut">เส้นผลงานจริงบน S-Curve จะลากผ่านทุก Snapshot · แนะนำให้บันทึกทุกครั้งที่อัปเดตความก้าวหน้า แล้วค่อยเลื่อน Data Date</p>', [{ t: 'ยกเลิก' }, { t: 'บันทึก', v: 'form', pri: 1 }]);
    if (!v) return;
    K.change(() => {
      p.snapshots = p.snapshots.filter(s => s.date !== p.dataDate);
      const tasks = {}; for (const t of p.tasks) if (!t._sum) tasks[t.uid] = [+t.pct || 0, KP.ds(t._es), KP.ds(t._ef)];
      p.snapshots.push({ date: p.dataDate, pct: Math.round(p._r.pct * 100) / 100, plan: Math.round(planPct(p, KP.dn(p.dataDate)) * 100) / 100, finish: KP.ds(p._r.finish), crit: p._r.critCount, note: v.note || '', at: new Date().toISOString().slice(0, 16), tasks });
      p.snapshots.sort((a, b) => a.date.localeCompare(b.date));
    });
    toast('บันทึก Snapshot ' + FD(p.dataDate) + ' แล้ว');
  }
  // series for charts: [[day, pct], ...] incl. project start (0%) and current data date
  function actualSeries() {
    const p = P(), out = [[p._r.start, 0]];
    for (const s of (p.snapshots || [])) out.push([KP.dn(s.date), s.pct]);
    const dd = KP.dn(p.dataDate); if (!out.some(x => x[0] === dd)) out.push([dd, p._r.pct]);
    return out.sort((a, b) => a[0] - b[0]);
  }
  function historyHTML() {
    const p = P(), S = p.snapshots || [];
    return '<div class="box"><h3 style="display:flex;align-items:center;gap:10px">ประวัติความก้าวหน้า (Snapshot)<span style="flex:1"></span><button class="btn pri" id="snapBtn">+ บันทึก Snapshot ' + FD(p.dataDate) + '</button></h3>' +
      (S.length ? '<table class="dt"><tr><th>Data Date</th><th>จริง</th><th>แผน</th><th>ส่วนต่าง</th><th>วันเสร็จคาดการณ์</th><th>งานวิกฤต</th><th>หมายเหตุ</th><th></th></tr>' + S.slice().reverse().map(s => { const d = s.pct - s.plan; return '<tr><td>' + FD(s.date) + '</td><td><b>' + s.pct.toFixed(1) + '%</b></td><td>' + s.plan.toFixed(1) + '%</td><td class="' + (d < 0 ? 'neg' : '') + '">' + (d > 0 ? '+' : '') + d.toFixed(1) + '%</td><td>' + FD(s.finish) + '</td><td>' + s.crit + '</td><td>' + esc(s.note || '') + '</td><td><button class="x" data-snapdel="' + esc(s.date) + '">✕</button></td></tr>'; }).join('') + '</table>' : '<p class="mut">ยังไม่มี Snapshot — กดปุ่มด้านบนทุกครั้งที่อัปเดตความก้าวหน้า เพื่อให้ S-Curve แสดงเส้นผลงานจริงย้อนหลัง</p>') + '</div>';
  }
  function bindHistory(root) {
    const b = root.querySelector('#snapBtn'); if (b) b.onclick = takeSnapshot;
    root.querySelectorAll('[data-snapdel]').forEach(x => x.onclick = () => K.change(() => { P().snapshots = P().snapshots.filter(s => s.date !== x.dataset.snapdel); }));
  }

  // ================= import from Excel / CSV / paste =================
  const FIELDS = [['', '— ไม่นำเข้า —'], ['code', 'รหัสงาน'], ['name', 'ชื่องาน'], ['dur', 'ระยะเวลา (วัน)'], ['wbs', 'WBS (เช่น 1.2.3)'], ['level', 'ระดับ (1,2,3)'], ['pred', 'งานก่อนหน้า'], ['start', 'วันเริ่ม'], ['finish', 'วันเสร็จ'], ['pct', '% ความก้าวหน้า'], ['owner', 'ผู้รับผิดชอบ'], ['cost', 'ต้นทุน/งบประมาณ'], ['notes', 'หมายเหตุ']];
  const GUESS = [['code', /^(รหัส|code|id|activity id|task id|wbs code)$/i], ['name', /(ชื่อ|รายการ|name|task|activity|description|งาน$)/i], ['dur', /(ระยะ|duration|dur|วัน|days)/i], ['wbs', /^(wbs|outline|ลำดับ|no\.?)$/i], ['level', /(ระดับ|level|outline level)/i], ['pred', /(ก่อนหน้า|pred|predecessor)/i], ['start', /(เริ่ม|start)/i], ['finish', /(เสร็จ|finish|end)/i], ['pct', /(%|percent|ความก้าวหน้า|complete)/i], ['owner', /(ผู้รับผิดชอบ|owner|resource|ผู้ทำ)/i], ['cost', /(ต้นทุน|งบ|ราคา|cost|budget|amount|บาท)/i], ['notes', /(หมายเหตุ|note|remark)/i]];
  function parseTSV(text) {
    const sep = text.indexOf('\t') >= 0 ? '\t' : ',';
    const rows = []; let row = [], cur = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; continue; }
      if (c === '"' && cur === '') q = true; else if (c === sep) { row.push(cur); cur = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; } else cur += c;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(r => r.some(x => String(x).trim() !== ''));
  }
  async function readXlsx(buf) {
    const wb = new ExcelJS.Workbook(); await wb.xlsx.load(buf);
    const ws = wb.worksheets[0]; const rows = [];
    ws.eachRow({ includeEmpty: false }, r => {
      const arr = []; for (let c = 1; c <= ws.columnCount; c++) {
        const cell = r.getCell(c); let v = cell.value;
        if (v && typeof v === 'object') { if (v instanceof Date) v = v.toISOString().slice(0, 10); else if ('result' in v) v = v.result instanceof Date ? v.result.toISOString().slice(0, 10) : v.result; else if (v.richText) v = v.richText.map(x => x.text).join(''); else if ('text' in v) v = v.text; }
        let s = v == null ? '' : String(v);
        if (c === 1 || true) { const ind = cell.alignment && cell.alignment.indent; if (ind) s = '\u0000' + ind + '\u0000' + s; }
        arr.push(s);
      }
      rows.push(arr);
    });
    return rows;
  }
  function toDate(s) {
    s = String(s || '').trim(); if (!s) return '';
    let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s); if (m) return m[1] + '-' + m[2].padStart(2, '0') + '-' + m[3].padStart(2, '0');
    m = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})$/.exec(s); if (m) { let y = +m[3]; if (y < 100) y += 2000; if (y > 2400) y -= 543; return y + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0'); }
    if (/^\d{5}$/.test(s)) return KP.ds(+s - 25569); // Excel serial
    return '';
  }
  async function importDialog(pre) {
    if (pre) impBuf = pre; // file dropped on the window: skip the first step
    const v = pre ? { txt: '' } : await modal('นำเข้างานจาก Excel', '<p>เลือกไฟล์ <b>.xlsx</b> หรือ <b>.csv</b> หรือคัดลอกตารางจาก Excel (รวมแถวหัวตาราง) แล้ววางในช่องด้านล่าง</p><input type="file" id="impFile" accept=".xlsx,.csv,.txt" style="width:100%;margin-bottom:8px"><textarea name="txt" id="impTxt" style="width:100%;height:170px;font-family:Consolas,monospace;font-size:12px" placeholder="รหัส&#9;ชื่องาน&#9;ระยะเวลา&#9;งานก่อนหน้า&#10;A1000&#9;งานดิน&#9;5&#9;&#10;A1010&#9;งานฐานราก&#9;10&#9;A1000"></textarea><p class="mut">ระดับ WBS อ่านได้จากคอลัมน์ WBS (1.2.3), คอลัมน์ระดับ หรือการเยื้องข้อความใน Excel · งานก่อนหน้าใช้รหัสงานหรือเลขแถว เช่น 3FS+2</p>', [{ t: 'ยกเลิก' }, { t: 'ถัดไป', v: 'form', pri: 1 }]);
    if (!v) return;
    let rows = v.__rows || null;
    if (!rows && impBuf) { try { rows = impBuf.kind === 'xlsx' ? await readXlsx(impBuf.data) : parseTSV(impBuf.data); } catch (e) { return toast('อ่านไฟล์ไม่ได้: ' + e.message, 4000); } }
    if (!rows && v.txt.trim()) rows = parseTSV(v.txt);
    impBuf = null;
    if (!rows || rows.length < 2) return toast('ไม่พบข้อมูล (ต้องมีแถวหัวตารางและอย่างน้อย 1 แถว)');
    // find header row = first row with >=2 non-empty cells
    let h = rows.findIndex(r => r.filter(x => String(x).replace(/\u0000\d+\u0000/, '').trim()).length >= 2); if (h < 0) h = 0;
    const header = rows[h].map(x => String(x).replace(/\u0000\d+\u0000/, '').trim()), data = rows.slice(h + 1);
    const map = header.map(hd => { const g = GUESS.find(([, re]) => re.test(hd)); return g ? g[0] : ''; });
    // de-duplicate guesses (keep first)
    // BOQ: prefer the total-amount column (รวม / จำนวนเงิน / total) over unit price as the task budget
    const tot = header.findIndex(hd => /(^รวม|รวมเงิน|ราคารวม|จำนวนเงิน|total|amount)/i.test(hd) && !/ต่อหน่วย|unit/i.test(hd));
    if (tot >= 0) map.forEach((m, i) => { if (m === 'cost' && i !== tot) map[i] = ''; if (i === tot) map[i] = 'cost'; });
    const seen = new Set(); map.forEach((m, i) => { if (m && seen.has(m)) map[i] = ''; else if (m) seen.add(m); });
    if (!map.includes('name')) { const i = header.findIndex((x, k) => !map[k]); if (i >= 0) map[i] = 'name'; }
    const prev = data.slice(0, 6);
    const r2 = await modal('จับคู่คอลัมน์ (' + data.length + ' แถว)', '<div style="overflow:auto;max-height:46vh"><table class="minitbl"><tr>' + header.map((hd, i) => '<th><select name="m' + i + '">' + FIELDS.map(([k, t]) => '<option value="' + k + '"' + (map[i] === k ? ' selected' : '') + '>' + t + '</option>').join('') + '</select><div style="margin-top:4px">' + esc(hd) + '</div></th>').join('') + '</tr>' + prev.map(r => '<tr>' + header.map((_, i) => '<td>' + esc(String(r[i] || '').replace(/\u0000(\d+)\u0000/, (m, n) => '·'.repeat(+n) + ' ')) + '</td>').join('') + '</tr>').join('') + '</table></div>' +
      '<div class="form" style="grid-template-columns:1fr 1fr;margin-top:12px"><label>วิธีนำเข้า<select name="mode"><option value="append">ต่อท้ายแผนปัจจุบัน</option><option value="replace">แทนที่งานทั้งหมด</option></select></label><label>ระยะเวลาเริ่มต้น (ถ้าว่าง)<input name="defdur" type="number" value="5"></label><label>เชื่อมงานต่อกันอัตโนมัติ (FS) ถ้าไม่มีงานก่อนหน้า<select name="chain"><option value="0">ไม่</option><option value="1">ใช่</option></select></label></div>', [{ t: 'ยกเลิก' }, { t: 'นำเข้า', v: 'form', pri: 1 }]);
    if (!r2) return;
    const M = header.map((_, i) => r2['m' + i]);
    const col = k => M.indexOf(k);
    const get = (r, k) => { const i = col(k); return i < 0 ? '' : String(r[i] == null ? '' : r[i]).trim(); };
    const p = P();
    K.change(() => {
      if (r2.mode === 'replace') p.tasks = [];
      const base = p.tasks.length ? p.tasks[p.tasks.length - 1].level : 1;
      let uid = KP.nextUid(p); const added = [];
      for (const r of data) {
        let rawName = col('name') >= 0 ? String(r[col('name')] || '') : '';
        let indent = 0; rawName = rawName.replace(/\u0000(\d+)\u0000/, (m, n) => { indent = +n; return ''; });
        const lead = /^(\s+)/.exec(rawName); if (lead && !indent) indent = Math.floor(lead[1].replace(/\t/g, '    ').length / 2);
        const name = rawName.trim(); if (!name && !get(r, 'code')) continue;
        let level = 1;
        if (col('level') >= 0 && +get(r, 'level') > 0) level = Math.round(+get(r, 'level'));
        else if (col('wbs') >= 0 && get(r, 'wbs')) level = get(r, 'wbs').replace(/\u0000\d+\u0000/, '').split('.').filter(Boolean).length;
        else level = 1 + indent;
        const durS = get(r, 'dur').replace(/[^\d.\-]/g, '');
        const t = KP.newTask(p, { uid: uid++, code: get(r, 'code').replace(/\u0000\d+\u0000/, ''), name: name || get(r, 'code'), level: (r2.mode === 'replace' ? 0 : 0) + level, dur: durS !== '' ? Math.max(0, Math.round(+durS)) : +r2.defdur || 0, owner: get(r, 'owner'), notes: get(r, 'notes'), cost: +get(r, 'cost').replace(/[^\d.\-]/g, '') || 0 });
        const st = toDate(get(r, 'start')), fi = toDate(get(r, 'finish'));
        if (st) { t.cons = 'SNET'; t.consDate = st; }
        if (st && fi && durS === '') { const c = KP.getCal(p.calendar, KP.dn(st) - 10, KP.dn(fi) + 10); t.dur = Math.max(1, c.count(KP.dn(st), KP.dn(fi))); }
        const pc = get(r, 'pct').replace(/[^\d.]/g, ''); if (pc !== '') { let x = +pc; if (x > 0 && x <= 1 && get(r, 'pct').indexOf('%') < 0) x *= 100; t.pct = Math.min(100, x); if (t.pct > 0) t.aStart = st || p.dataDate; if (t.pct >= 100) t.aFinish = fi || p.dataDate; }
        t.__pred = get(r, 'pred');
        added.push(t);
      }
      // auto codes
      for (const t of added) if (!t.code && !(added[added.indexOf(t) + 1] && added[added.indexOf(t) + 1].level > t.level)) { p.tasks.push(t); t.code = KP.nextCode(p); p.tasks.pop(); }
      p.tasks.push(...added);
      KP.normalizeLevels(p);
      // predecessors: row numbers refer to imported rows
      added.forEach((t, k) => {
        if (t.__pred) {
          const txt = t.__pred.split(/[,;]+/).map(s => s.trim()).map(s => { const m = /^(\d+)(.*)$/.exec(s); if (m && added[+m[1] - 1]) { const o = added[+m[1] - 1]; return (o.code || '#' + o.uid) + m[2]; } return s; }).join(',');
          t.preds = KP.parsePredText(p, t, txt).preds;
        } else if (r2.chain === '1' && k > 0) {
          let j = k - 1; while (j >= 0 && (added[j + 1] && added[j + 1].level > added[j].level)) j--;
          const isSum = added[k + 1] && added[k + 1].level > t.level;
          if (j >= 0 && !isSum && added[j] !== t) t.preds = [{ uid: added[j].uid, type: 'FS', lag: 0 }];
        }
        delete t.__pred;
      });
      toast('นำเข้า ' + added.length + ' รายการ', 3000);
    });
  }
  let impBuf = null;
  document.addEventListener('change', e => {
    if (e.target.id !== 'impFile') return;
    const f = e.target.files[0]; if (!f) return; const rd = new FileReader();
    if (/\.xlsx$/i.test(f.name)) { rd.onload = () => { impBuf = { kind: 'xlsx', data: rd.result }; toast('เลือกไฟล์ ' + f.name + ' แล้ว กด ถัดไป'); }; rd.readAsArrayBuffer(f); }
    else { rd.onload = () => { impBuf = { kind: 'csv', data: String(rd.result).replace(/^﻿/, '') }; toast('เลือกไฟล์ ' + f.name + ' แล้ว กด ถัดไป'); }; rd.readAsText(f, 'utf-8'); }
  });

  window.KPV = Object.assign(window.KPV || {}, { readXlsx, takeSnapshot, actualSeries, historyHTML, bindHistory, importDialog, parseTSV });
})();
