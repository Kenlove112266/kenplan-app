/* KenPlan: publish a read-only web page of the plan to GitHub Pages */
(() => {
  'use strict';
  const K = window.KPI; if (!K) return;
  const $ = s => document.querySelector(s);
  const { esc, F, FD, toast, modal } = K;
  const P = () => K.P;

  function reportFragment() {
    const p = P(), r = p._r, L = p.tasks.filter(t => !t._sum), dd = KP.dn(p.dataDate);
    const br = (p.settings && p.settings.brand) || {};
    const useBL = p.tasks.some(t => t.blStart);
    const planAt = (d, list) => { let w = 0, s = 0; for (const t of list || p.tasks) { if (t._sum) continue; const dw = Math.max(1, t._d); w += dw; let a = t._es, b = t._ef; if (useBL && t.blStart && t.blFinish) { a = KP.dn(t.blStart); b = KP.dn(t.blFinish); } s += dw * (d < a ? 0 : d >= b ? 1 : (d - a + 1) / (b - a + 1)); } return w ? s / w * 100 : 0; };
    const plan = planAt(dd), blF = p.tasks.reduce((m, t) => t.blFinish ? Math.max(m, KP.dn(t.blFinish)) : m, -Infinity), varD = isFinite(blF) ? r.finish - blF : 0;
    const card = (k, v, s, c) => '<div class="c"><div class="k">' + k + '</div><div class="v" style="color:' + (c || '#1b2438') + '">' + v + '</div><div class="s">' + s + '</div></div>';
    const g1 = p.tasks.map((t, i) => [t, i]).filter(([t]) => t.level === 1 && t._sum);
    const rows = p.tasks.map((t, i) => i);
    const cols = [{ k: 'code', w: 62, t: 'รหัส' }, { k: 'name', w: 250, t: 'ชื่องาน' }, { k: 'start', w: 70, t: 'เริ่ม' }, { k: 'finish', w: 70, t: 'เสร็จ' }];
    const d0 = r.start - 3, d1 = r.finish + Math.ceil((r.finish - r.start) * .18) + 6, px = Math.max(2.2, (1500 - 452) / (d1 - d0));
    const gantt = KPV.renderSVG({ rows, r0: 0, r1: rows.length, d0, d1, px, cols, showTable: true, rh: 20, labels: true, k: 1 });
    const tbl = (list, c) => '<table><tr>' + c.map(x => '<th>' + x[0] + '</th>').join('') + '</tr>' + list.map(t => '<tr>' + c.map(x => '<td>' + x[1](t) + '</td>').join('') + '</tr>').join('') + (list.length ? '' : '<tr><td colspan="9" class="m">ไม่มีรายการ</td></tr>') + '</table>';
    const la = L.filter(t => +t.pct < 100 && t._es <= dd + 21 && t._ef >= dd).sort((a, b) => a._es - b._es);
    const updated = new Date().toLocaleString('th-TH-u-ca-gregory', { dateStyle: 'medium', timeStyle: 'short' });
    return '<header>' + (br.logo ? '<img class="logo" src="' + br.logo + '">' : '') + '<div><div class="co">' + esc(br.company || 'รายงานความก้าวหน้าโครงการ') + '</div><h1>' + esc(p.name) + '</h1><div class="m">สถานะ ณ ' + FD(p.dataDate) + ' · อัปเดตล่าสุด ' + esc(updated) + ' · กด F5 เพื่อดูข้อมูลล่าสุด</div></div></header>' +
      '<section class="cards">' + card('ความก้าวหน้าจริง', r.pct.toFixed(1) + '%', 'แผน ' + plan.toFixed(1) + '%', r.pct >= plan ? '#16a34a' : '#d93a50') + card('วันเสร็จคาดการณ์', F(r.finish), isFinite(blF) ? 'Baseline ' + F(blF) + (varD ? ' (' + (varD > 0 ? '+' : '') + varD + ' วัน)' : '') : '', varD > 0 ? '#d93a50' : '#1b2438') + card('งานวิกฤต', r.critCount, 'จาก ' + L.length + ' งาน', '#d93a50') + card('เสร็จแล้ว', L.filter(t => +t.pct >= 100).length + ' งาน', 'กำลังทำ ' + L.filter(t => +t.pct > 0 && +t.pct < 100).length + ' งาน') + '</section>' +
      '<section class="g2"><div class="box"><h2>S-Curve ความก้าวหน้าสะสม</h2>' + KPV.sCurveSVG(640, 260) + '<div class="lg"><span><i style="background:#e8a317"></i>Baseline</span><span><i style="background:#3b82f6"></i>แผนปัจจุบัน</span><span><i style="background:#22c55e"></i>ผลงานจริง</span></div></div>' +
      '<div class="box"><h2>ความก้าวหน้าตามหมวดงาน</h2>' + g1.map(([t, i]) => { const pl = planAt(dd, p.tasks.slice(i + 1, KP.descEnd(p, i))); return '<div class="bar"><span>' + esc(t.name) + '</span><span class="trk"><b style="width:' + t.pct + '%"></b><i style="left:' + pl + '%"></i></span><b>' + Math.round(t.pct) + '%</b></div>'; }).join('') + '<div class="m" style="margin-top:6px">ขีดสีเหลือง = แผน ณ วันสถานะ</div></div></section>' +
      '<section class="box"><h2>แผนงาน (Gantt)</h2><div class="scroll">' + gantt + '</div></section>' +
      '<section class="g2"><div class="box"><h2>งาน 3 สัปดาห์ข้างหน้า</h2>' + tbl(la, [['งาน', t => esc(t.name) + (t._crit ? ' <span class="r">●</span>' : '')], ['เริ่ม', t => F(t._es)], ['เสร็จ', t => F(t._ef)], ['%', t => Math.round(+t.pct || 0) + '%']]) + '</div>' +
      '<div class="box"><h2>Milestone</h2>' + tbl(L.filter(t => t._ms), [['Milestone', t => esc(t.name)], ['วันที่', t => F(t._es)], ['สถานะ', t => +t.pct >= 100 ? '<span class="gr">เสร็จ</span>' : t.blFinish && t._es > KP.dn(t.blFinish) ? '<span class="r">ช้า ' + (t._es - KP.dn(t.blFinish)) + ' วัน</span>' : 'ตามแผน']]) + '</div></section>' +
      '<footer>สร้างด้วย KenPlan Project Controls · หน้านี้เป็นแบบอ่านอย่างเดียว</footer>';
  }
  const CSS = "*{box-sizing:border-box}body{margin:0;background:#f3f5fa;color:#1b2438;font:15px/1.5 'Noto Sans Thai','Leelawadee UI',Tahoma,sans-serif}#app{max-width:1240px;margin:0 auto;padding:18px 16px 40px}header{display:flex;gap:14px;align-items:center;border-bottom:3px solid #2563eb;padding-bottom:12px;margin-bottom:16px}.logo{height:54px;max-width:170px;object-fit:contain}.co{color:#56627c;font-size:14px}h1{margin:0;font-size:clamp(22px,4vw,34px);line-height:1.15}h2{font-size:17px;margin:0 0 10px}.m{color:#8a95ab;font-size:13px}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:14px}.c,.box{background:#fff;border:1px solid #e1e6f0;border-radius:12px;padding:14px 16px}.box{margin-bottom:14px}.k{color:#56627c;font-size:13px}.v{font-size:28px;font-weight:700}.s{color:#8a95ab;font-size:12.5px}.g2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,460px),1fr));gap:14px}.g2 .box{margin-bottom:0}.g2{margin-bottom:14px}.scroll{overflow-x:auto}.bar{display:grid;grid-template-columns:minmax(0,1fr) 40% 44px;gap:10px;align-items:center;padding:6px 0;border-bottom:1px solid #eef1f6;font-size:14px}.bar span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.trk{position:relative;height:10px;border-radius:6px;background:#e1e6f0}.trk b{position:absolute;left:0;top:0;bottom:0;border-radius:6px;background:#2563eb}.trk i{position:absolute;top:-3px;bottom:-3px;width:3px;background:#e8a317;border-radius:2px}.bar>b{text-align:right}.lg{display:flex;gap:16px;flex-wrap:wrap;color:#56627c;font-size:13px;margin-top:6px}.lg i{display:inline-block;width:16px;height:3px;vertical-align:middle;margin-right:6px}table{width:100%;border-collapse:collapse;font-size:14px}th{text-align:left;color:#56627c;font-weight:500;border-bottom:2px solid #e1e6f0;padding:6px}td{border-bottom:1px solid #eef1f6;padding:6px}.r{color:#d93a50}.gr{color:#16a34a}footer{color:#8a95ab;font-size:12px;text-align:center;margin-top:20px}";
  function webFiles() {
    const frag = reportFragment(), name = esc(P().name);
    const index = '<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + name + '</title>' +
      '<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@400;600;700&display=swap" rel="stylesheet"><style>' + CSS + '</style></head><body><div id="app">' + frag + '</div>' +
      '<script>(async()=>{try{const r=await fetch("report.html?t="+Date.now(),{cache:"no-store"});if(r.ok){const h=await r.text();if(h.indexOf("<header>")>=0)document.getElementById("app").innerHTML=h;}}catch(e){}})();</script></body></html>';
    return [{ path: 'report.html', content: frag }, { path: 'index.html', content: index }];
  }
  let busy = false;
  async function publish(silent) {
    if (!K.api.webPublish) return toast('ฟีเจอร์นี้ใช้ได้ในโปรแกรมที่ติดตั้งเท่านั้น');
    if (busy) return; busy = true;
    const files = webFiles();
    if (!silent) {
      const fr = document.createElement('iframe'); fr.setAttribute('sandbox', ''); fr.srcdoc = files.find(f => f.path === 'index.html').content; fr.style.cssText = 'width:100%;height:calc(90vh - 150px);border:0;border-radius:8px;background:#f3f5fa';
      const ok = await K.preview('ตัวอย่างหน้าเว็บก่อนอัปโหลด', fr, { ok: 'อัปโหลดขึ้นเว็บ', info: 'หน้านี้คือสิ่งที่ทีมจะเห็นเมื่อเปิดลิงก์ (ฟอนต์บนเว็บจริงจะสวยกว่านี้เล็กน้อย)' });
      if (!ok) { busy = false; return; }
      toast('กำลังอัปโหลดขึ้น GitHub...', 8000);
    }
    try {
      const r = await K.api.webPublish(files);
      if (r.error) { if (silent) toast('เผยแพร่เว็บไม่สำเร็จ: ' + r.error, 5000); else modal('เผยแพร่ไม่สำเร็จ', '<p>' + esc(r.error) + '</p>'); return; }
      if (silent) toast('อัปเดตหน้าเว็บแล้ว (ประมาณ 1 นาทีจึงเห็นผล)', 3500);
      else modal('เผยแพร่สำเร็จ', '<p>อัปโหลดแผนขึ้นเว็บแล้ว หน้าเว็บจะอัปเดตภายในประมาณ 1 นาที</p><p style="font-size:16px"><a href="' + esc(r.url) + '" target="_blank">' + esc(r.url) + '</a></p><p class="mut">ส่งลิงก์นี้ให้ทีม · เปิดได้จากมือถือ · กด F5 ในเบราว์เซอร์เพื่อดูข้อมูลล่าสุด</p>');
    } finally { busy = false; }
  }
  async function settingsDialog() {
    if (!K.api.webGet) return toast('ฟีเจอร์นี้ใช้ได้ในโปรแกรมที่ติดตั้งเท่านั้น');
    const c = await K.api.webGet();
    const v = await modal('เผยแพร่ขึ้นเว็บ (GitHub Pages)', '<div class="form" style="grid-template-columns:1fr 1fr">' +
      '<label>ชื่อผู้ใช้ GitHub (เว้นว่างได้ อ่านจาก Token ให้)<input name="user" value="' + esc(c.user) + '" placeholder="อ่านจาก Token อัตโนมัติ"></label>' +
      '<label>ชื่อ Repository<input name="repo" value="' + esc(c.repo) + '" placeholder="เช่น plans"></label>' +
      '<label>ชื่อหน้า (ภาษาอังกฤษ/ตัวเลข)<input name="folder" value="' + esc(c.folder) + '" placeholder="เช่น office5"></label>' +
      '<label>เผยแพร่อัตโนมัติเมื่อกดบันทึก<select name="auto"><option value="1"' + (c.auto ? ' selected' : '') + '>ใช่</option><option value="0"' + (c.auto ? '' : ' selected') + '>ไม่ (กดเผยแพร่เอง)</option></select></label>' +
      '<label class="w2">Personal access token<input name="token" type="password" placeholder="' + (c.hasToken ? '•••••• บันทึกไว้แล้ว (เว้นว่างเพื่อใช้ค่าเดิม)' : 'วาง token ที่ขึ้นต้นด้วย github_pat_') + '"></label></div>' +
      '<p class="mut">Token เก็บแบบเข้ารหัสในเครื่องนี้เท่านั้น ไม่ได้อยู่ในไฟล์แผน · ถ้า Repository เป็นสาธารณะ ใครมีลิงก์ก็ดูแผนได้</p><p class="mut">ดูวิธีตั้งค่าได้ที่เมนู ช่วยเหลือ → วิธีตั้งค่า GitHub</p>',
      [{ t: 'ยกเลิก' }, { t: 'ทดสอบการเชื่อมต่อ', v: 'test' }, { t: 'บันทึกและเผยแพร่', v: 'form', pri: 1 }]);
    if (!v) return;
    if (v === 'test') { const r = await K.api.webTest(); modal('ทดสอบการเชื่อมต่อ', r.error ? '<p class="neg">' + esc(r.error) + '</p>' : '<p>✓ เชื่อมต่อ ' + esc((r.user || c.user) + '/' + c.repo) + ' สำเร็จ' + (r.push ? '' : ' แต่ Token ไม่มีสิทธิ์เขียน') + '</p><p>ลิงก์หน้าเว็บ: ' + esc(r.url) + '</p>' + (r.priv ? '<p class="neg">Repository เป็นแบบส่วนตัว — GitHub Pages ของบัญชีฟรีใช้ได้เฉพาะ Repository สาธารณะ</p>' : '')); return; }
    await K.api.webSet({ user: v.user, repo: v.repo, folder: v.folder || 'plan', auto: v.auto === '1', token: v.token });
    const t = await K.api.webTest(); if (t.error) return modal('ตั้งค่าแล้ว แต่ทดสอบไม่ผ่าน', '<p class="neg">' + esc(t.error) + '</p>');
    publish(false);
  }
  async function autoPublish() { if (!K.api.webGet) return; const c = await K.api.webGet(); if (c.auto && c.hasToken && c.user && c.repo) publish(true); }
  function helpGitHub() {
    modal('วิธีตั้งค่า GitHub Pages (ทำครั้งเดียว)', '<ol style="padding-left:18px;line-height:1.8"><li>สมัครบัญชีฟรีที่ github.com</li><li>กด + (มุมขวาบน) → New repository → ตั้งชื่อ เช่น <b>plans</b> → เลือก <b>Public</b> → ติ๊ก Add a README → Create repository</li><li>ใน repository นั้น: Settings → Pages → Source: <b>Deploy from a branch</b> → Branch: <b>main</b> / <b>(root)</b> → Save</li><li>สร้าง Token: รูปโปรไฟล์ → Settings → Developer settings → Personal access tokens → <b>Fine-grained tokens</b> → Generate new token → Repository access: Only select repositories → เลือก <b>plans</b> → Permissions → Repository permissions → <b>Contents: Read and write</b> → Generate → คัดลอก token</li><li>ใน KenPlan: ไฟล์ → เผยแพร่ขึ้นเว็บ → ตั้งค่า... → กรอกชื่อผู้ใช้, plans, ชื่อหน้า และวาง token → บันทึกและเผยแพร่</li></ol><p>ลิงก์จะเป็น <b>https://ชื่อผู้ใช้.github.io/plans/ชื่อหน้า/</b> · ครั้งแรกอาจใช้เวลา 1–2 นาทีกว่าหน้าเว็บจะขึ้น</p><p class="mut">หลายโครงการใช้ repository เดียวกันได้ โดยตั้ง "ชื่อหน้า" ต่างกัน · Token ควรตั้งวันหมดอายุ และสร้างใหม่เมื่อหมดอายุ</p>');
  }
  window.KPV = Object.assign(window.KPV || {}, { webFiles, publishWeb: publish, webSettings: settingsDialog, autoPublish, helpGitHub });
})();
