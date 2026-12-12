/* Sample project: 5-storey office building (example data) */
(function (G) {
  const KP = G.KP || require('./core.js');
  function sample() {
    const p = KP.newProject();
    p.name = 'ตัวอย่าง: อาคารสำนักงาน 5 ชั้น';
    p.start = '2026-08-03'; p.dataDate = '2026-12-07';
    p.calendar.workDays = [false, true, true, true, true, true, true]; // จันทร์-เสาร์
    p.calendar.holidays = ['2026-08-12', '2026-10-13', '2026-10-23', '2026-12-05', '2026-12-10', '2026-12-31', '2027-01-01'].map(d => ({ date: d, name: '' }));
    p.resources = [
      { uid: 1, name: 'โฟร์แมน', type: 'labor', max: 2, rate: 1200, unit: '' },
      { uid: 2, name: 'ช่างไม้แบบ', type: 'labor', max: 10, rate: 550, unit: '' },
      { uid: 3, name: 'ช่างเหล็ก', type: 'labor', max: 8, rate: 550, unit: '' },
      { uid: 4, name: 'กรรมกร', type: 'labor', max: 20, rate: 400, unit: '' },
      { uid: 5, name: 'ช่างไฟฟ้า', type: 'labor', max: 6, rate: 650, unit: '' },
      { uid: 6, name: 'ช่างประปา', type: 'labor', max: 4, rate: 600, unit: '' },
      { uid: 7, name: 'คอนกรีต 280 ksc', type: 'material', max: 1, rate: 2450, unit: 'ลบ.ม.' }
    ];
    // [level, code, name, dur, preds "code[type][lag]", pct, res]
    const rows = [
      [1, '', 'งานเตรียมการ'],
      [2, 'A1000', 'เริ่มโครงการ', 0, '', 100],
      [2, 'A1010', 'ขออนุญาตและเตรียมพื้นที่', 10, 'A1000', 100, [[1, 1], [4, 4]]],
      [2, 'A1020', 'สำนักงานสนามและรั้วชั่วคราว', 8, 'A1010SS+3', 100, [[4, 6]]],
      [2, 'A1030', 'วางผังและหมุดอ้างอิง', 3, 'A1010', 100, [[1, 1]]],
      [1, '', 'งานฐานราก'],
      [2, 'A1040', 'ตอกเสาเข็ม', 15, 'A1030', 100, [[4, 4]]],
      [2, 'A1050', 'ขุดดินและตัดหัวเข็ม', 8, 'A1040SS+5', 100, [[4, 8]]],
      [2, 'A1060', 'หล่อฐานรากและคานคอดิน', 12, 'A1050', 100, [[2, 6], [3, 6], [7, 20]]],
      [1, '', 'งานโครงสร้าง'],
      [2, 'A1070', 'เสาและพื้นชั้น 1', 12, 'A1060', 100, [[2, 8], [3, 6], [7, 8]]],
      [2, 'A1080', 'เสาและพื้นชั้น 2', 10, 'A1070', 100, [[2, 8], [3, 6], [7, 8]]],
      [2, 'A1090', 'เสาและพื้นชั้น 3', 10, 'A1080', 100, [[2, 8], [3, 6], [7, 8]]],
      [2, 'A1100', 'เสาและพื้นชั้น 4', 10, 'A1090', 85, [[2, 8], [3, 6], [7, 8]]],
      [2, 'A1110', 'เสาและพื้นชั้น 5', 10, 'A1100', 0, [[2, 8], [3, 6], [7, 8]]],
      [2, 'A1120', 'โครงหลังคาเหล็ก', 8, 'A1110', 0, [[3, 4]]],
      [1, '', 'งานสถาปัตยกรรม'],
      [2, 'A1160', 'ก่อผนังชั้น 1–2', 18, 'A1080FS+3', 100, [[4, 6]]],
      [2, 'A1170', 'ก่อผนังชั้น 3–5', 20, 'A1160, A1110', 0, [[4, 6]]],
      [2, 'A1180', 'ฉาบปูนทั้งอาคาร', 25, 'A1160SS+10, A1170SS+5', 40, [[4, 8]]],
      [2, 'A1190', 'ติดตั้งประตูและหน้าต่าง', 15, 'A1180SS+10', 0, [[4, 2]]],
      [2, 'A1200', 'งานฝ้าเพดาน', 15, 'A1180SS+8', 0, [[4, 3]]],
      [2, 'A1210', 'ปูพื้นกระเบื้องและแกรนิตโต้', 20, 'A1180', 0, [[4, 4]]],
      [2, 'A1220', 'งานทาสี', 18, 'A1200, A1210SS+5', 0, [[4, 4]]],
      [2, 'A1230', 'ติดตั้งสุขภัณฑ์', 8, 'A1220SS+10', 0, [[6, 2]]],
      [1, '', 'งานระบบ (MEP)'],
      [2, 'A1240', 'เดินท่อร้อยสายไฟและท่อประปาในผนัง', 20, 'A1160SS+5', 100, [[5, 3], [6, 2]]],
      [2, 'A1250', 'ติดตั้งตู้ไฟและเดินสายไฟ', 18, 'A1240', 60, [[5, 4]]],
      [2, 'A1260', 'ระบบปรับอากาศ', 20, 'A1200SS+5', 0, [[5, 2]]],
      [2, 'A1270', 'ติดตั้งลิฟต์', 25, 'A1120', 0, []],
      [2, 'A1280', 'ระบบป้องกันอัคคีภัย', 15, 'A1250SS+5', 0, [[6, 3]]],
      [1, '', 'งานภายนอกและส่งมอบ'],
      [2, 'A1290', 'ถนน ที่จอดรถ และระบบระบายน้ำ', 20, 'A1120FS+5', 0, [[4, 8]]],
      [2, 'A1300', 'งานภูมิทัศน์', 10, 'A1290SS+10', 0, [[4, 4]]],
      [2, 'A1310', 'ทดสอบระบบทั้งหมด (T&C)', 10, 'A1260, A1270, A1280, A1230', 0, [[5, 2], [6, 1]]],
      [2, 'A1320', 'ทำความสะอาดและแก้ไขงาน (Defect)', 8, 'A1310, A1300', 0, [[4, 6]]],
      [2, 'A1330', 'ส่งมอบงาน', 0, 'A1320', 0]
    ];
    let uid = 1;
    for (const r of rows) {
      const t = KP.newTask(p, { uid: uid++, level: r[0], code: r[1], name: r[2], dur: r[3] == null ? 0 : r[3], pct: r[5] || 0 });
      t.res = (r[6] || []).map(([ru, u]) => ({ r: ru, units: u }));
      t._p = r[4] || '';
      p.tasks.push(t);
    }
    for (const t of p.tasks) { if (t._p) t.preds = KP.parsePredText(p, t, t._p).preds; delete t._p; }
    // fixed costs (material lump sums) for EVM demo
    for (const t of p.tasks) if (t.code) t.cost = t.dur * 4500;
    // baseline = plan with no progress, data date at start
    const saved = p.tasks.map(t => t.pct);
    p.tasks.forEach(t => t.pct = 0);
    const dd = p.dataDate; p.dataDate = p.start;
    KP.schedule(p);
    p.tasks.forEach(t => { t.blStart = KP.ds(t._es); t.blFinish = KP.ds(t._ef); t.blDur = t._d; });
    p.dataDate = dd; p.tasks.forEach((t, i) => t.pct = saved[i]);
    // actual dates from baseline (with some slippage for realism)
    const slip = { A1060: 3, A1070: 4, A1080: 5, A1090: 6, A1100: 7, A1160: 5, A1240: 4, A1250: 5, A1180: 6 };
    for (const t of p.tasks) if (t.code && t.pct > 0) {
      const s = KP.dn(t.blStart) + (slip[t.code] || 0);
      t.aStart = KP.ds(s);
      if (t.pct >= 100) t.aFinish = KP.ds(KP.dn(t.blFinish) + (slip[t.code] || 0) + 1);
      t.aCost = Math.round(t.cost * t.pct / 100 * 1.06);
    }
    // keep actual dates on/before data date
    const ddn = KP.dn(p.dataDate);
    for (const t of p.tasks) { if (t.aFinish && KP.dn(t.aFinish) > ddn) t.aFinish = KP.ds(ddn - 1); if (t.aStart && KP.dn(t.aStart) > ddn) t.aStart = KP.ds(ddn - 2); }
    // example progress snapshots (actual progress history) for the S-curve
    KP.schedule(p);
    const plan = d => { let w = 0, s2 = 0; for (const t of p.tasks) { if (t._sum) continue; const dw = Math.max(1, t._d); w += dw; const a2 = KP.dn(t.blStart), b2 = KP.dn(t.blFinish); s2 += dw * (d < a2 ? 0 : d >= b2 ? 1 : (d - a2 + 1) / (b2 - a2 + 1)); } return w ? s2 / w * 100 : 0; };
    p.snapshots = [['2026-08-31', .97], ['2026-09-28', .93], ['2026-10-26', .86], ['2026-11-23', .78]].map(([d, f]) => ({ date: d, pct: Math.round(plan(KP.dn(d)) * f * 10) / 10, plan: Math.round(plan(KP.dn(d)) * 10) / 10, finish: '', crit: 0, note: 'ตัวอย่าง', at: '', tasks: {} }));
    p.risks = [
      { id: 1, title: 'ฝนตกหนักช่วงงานโครงสร้าง', prob: 4, impact: 3, owner: 'PM', task: 'A1110', action: 'เตรียมผ้าใบคลุมและเผื่อเวลา 5 วัน', status: 'เปิด' },
      { id: 2, title: 'ลิฟต์นำเข้าล่าช้า', prob: 3, impact: 5, owner: 'จัดซื้อ', task: 'A1270', action: 'สั่งซื้อล่วงหน้าและติดตามรายสัปดาห์', status: 'เปิด' },
      { id: 3, title: 'ขาดแคลนช่างฉาบ', prob: 2, impact: 3, owner: 'โฟร์แมน', task: 'A1180', action: 'ทำสัญญาผู้รับเหมาช่วงสำรอง', status: 'เฝ้าระวัง' }
    ];
    return p;
  }
  G.KPSample = sample;
  if (typeof module !== 'undefined') module.exports = sample;
})(typeof window !== 'undefined' ? window : globalThis);
