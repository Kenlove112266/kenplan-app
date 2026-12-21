/* KenPlan sign-in — same model as KenCon:
   - the owner (อาทิตย์ รัตนะ) creates customer IDs; each ID's password is computed from the ID with the key below, so no approval step is needed
   - customers enter ID + password once, set their own name, and re-enter after every update
   - revoked IDs: revoked.json on the KenPlan update site (+ KP_REVOKED below), cached for offline use
   - owner mode needs the owner code (only a PBKDF2 hash of it is stored here) */
(() => {
  'use strict';
  const KP_OWNER = 'อาทิตย์ รัตนะ (Atid Rattana)', KP_EULA_V = 1;
  const KP_HK = 'f1ceb1ec636bdc00b80a66d406858186d8a3e5dbb2fe5d45a708503361e12930';
  const KP_OWN = { s: '8mXFFTYdFafOJOUfHUs0Gg==', it: 600000, h: 'a4c64f8c918f2be1c4eaa8ea2bbb9554f393904c7fe575b33a3b22dbbb4fd9be' };
  const KP_REVOKED = [];
  const KP_WEB = 'https://kenlove112266.github.io/kenplan-app/';
  const LS = { get: k => { try { return localStorage.getItem('kp.lic.' + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('kp.lic.' + k, v); } catch { } }, del: k => { try { localStorage.removeItem('kp.lic.' + k); } catch { } } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const today = () => new Date().toISOString().slice(0, 10);
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  const pwHash = (u, pw) => sha('kp1|' + String(u).trim().toLowerCase() + '|' + pw);
  const ALPH = 'abcdefghjkmnpqrstuvwxyz23456789';
  async function idPw(u) {
    const k = await crypto.subtle.importKey('raw', new Uint8Array(KP_HK.match(/../g).map(h => parseInt(h, 16))), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const b = new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode('kp1|' + String(u).trim().toLowerCase())));
    return [...b.slice(0, 10)].map(x => ALPH[x % ALPH.length]).join('');
  }
  async function ownerOk(code) {
    const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(code).trim().toUpperCase()), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: Uint8Array.from(atob(KP_OWN.s), c => c.charCodeAt(0)), iterations: KP_OWN.it, hash: 'SHA-256' }, raw, 256);
    return hex(bits) === KP_OWN.h;
  }
  async function revList() {
    let L = []; try { L = JSON.parse(LS.get('rvk') || '[]'); } catch { }
    try { const ac = new AbortController(), t = setTimeout(() => ac.abort(), 3500); const r = await fetch(KP_WEB + 'revoked.json?t=' + Date.now(), { cache: 'no-store', signal: ac.signal }); clearTimeout(t); if (r.ok) { const j = await r.json(); if (Array.isArray(j.ids)) { L = j.ids.map(x => String(x).toLowerCase()); LS.set('rvk', JSON.stringify(L)); } } } catch { }
    return new Set([...KP_REVOKED, ...L].map(x => String(x).toLowerCase()));
  }
  const ver = () => window.KP_UI_VERSION || '';
  // ---- 1 ID = 1 computer: registration server (Cloudflare Worker); its link comes from reg.json on the update site ----
  async function regUrl() {
    let u = LS.get('regurl') || '';
    try { const ac = new AbortController(), t = setTimeout(() => ac.abort(), 3500); const r = await fetch(KP_WEB + 'reg.json?t=' + Date.now(), { cache: 'no-store', signal: ac.signal }); clearTimeout(t); if (r.ok) { const j = await r.json(); u = String(j.url || '').trim(); LS.set('regurl', u); } } catch { }
    return LS.get('regurlOwn') || u;
  }
  const machine = async () => { try { return window.api && window.api.machineId ? await window.api.machineId() : ''; } catch { return ''; } };
  async function reg(path, opt) {
    const base = await regUrl(); if (!base) return { skip: true };
    try { const ac = new AbortController(), t = setTimeout(() => ac.abort(), 8000); const r = await fetch(base.replace(/\/?$/, '') + path, Object.assign({ signal: ac.signal, cache: 'no-store' }, opt || {})); clearTimeout(t); const j = await r.json().catch(() => ({})); return Object.assign({ status: r.status }, j); }
    catch { return { net: true }; }
  }
  const activate = (u, pw, mc, n) => reg('/activate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: u, pw, mc, n }) });
  const actWhy = (r, mc) => r.why === 'other' ? 'ID นี้ลงทะเบียนกับเครื่องอื่นแล้ว (1 ID ใช้ได้ 1 เครื่อง) — ถ้าเปลี่ยนเครื่อง ติดต่อ ' + KP_OWNER + ' ให้ย้ายเครื่อง · รหัสเครื่องนี้ ' + mc
    : r.why === 'revoked' ? 'ID นี้ถูกยกเลิกแล้ว — ติดต่อ ' + KP_OWNER : r.why === 'unknown' || r.why === 'bad' ? 'ID หรือรหัสผ่านไม่ถูกต้อง' : r.net ? 'ต้องต่ออินเทอร์เน็ตเพื่อลงทะเบียนเครื่องครั้งแรก' : 'ลงทะเบียนเครื่องไม่สำเร็จ';
  let USER = null;

  // ---------- screens ----------
  const css = `#kpLogin{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 30% 20%,#1e3a8a,#0b1222 60%);font-family:"KP Inter","KP Thai",sans-serif}
#kpLogin form{width:min(420px,94vw);background:#fff;color:#1b2438;border-radius:16px;padding:26px 26px 20px;box-shadow:0 30px 80px rgba(0,0,0,.45);display:flex;flex-direction:column;gap:9px}
#kpLogin .lg{display:flex;align-items:center;gap:12px;margin-bottom:4px}#kpLogin .lg img{width:46px;height:46px;border-radius:12px}
#kpLogin h2{margin:0;font-size:20px}#kpLogin .sub{margin:0;color:#64748b;font-size:12.5px}
#kpLogin input{height:40px;border:1px solid #cbd5e1;border-radius:9px;padding:0 12px;font:inherit;font-size:14px;color:#1b2438;background:#fff}
#kpLogin input:focus{outline:none;border-color:#2563eb;box-shadow:0 0 0 3px rgba(37,99,235,.18)}
#kpLogin button{height:42px;border:0;border-radius:9px;background:linear-gradient(90deg,#2563eb,#7c3aed);color:#fff;font:inherit;font-size:15px;font-weight:700;cursor:pointer}
#kpLogin button:disabled{opacity:.6}#kpLogin .err{color:#dc2626;font-size:13px;min-height:18px}#kpLogin .ok{color:#15803d;font-weight:700;font-size:13px}
#kpLogin .rem{display:flex;align-items:center;gap:7px;font-size:13px;color:#475569}#kpLogin .rem input{height:auto}
#kpLogin .foot{font-size:12px;color:#64748b;margin:4px 0 0}#kpLogin a{color:#64748b}
#kpLogin .eula{max-height:46vh;overflow:auto;font-size:12.5px;line-height:1.55;border:1px solid #e2e8f0;border-radius:9px;padding:6px 14px;background:#f8fafc}
#kpUser{margin-left:12px;font-size:12px;opacity:.85;cursor:pointer}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  // block the program's keyboard shortcuts while the sign-in screen is up
  window.addEventListener('keydown', e => { const o = document.getElementById('kpLogin'); if (o && !o.contains(e.target)) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  const head = '<div class="lg"><img src="icon.png" alt=""><div><h2>KenPlan Project Controls</h2><p class="sub">โปรแกรมวางแผนงานก่อสร้าง · © ' + KP_OWNER + '</p></div></div>';
  function screen(html) { let o = document.getElementById('kpLogin'); if (!o) { o = document.createElement('div'); o.id = 'kpLogin'; document.body.appendChild(o); } o.innerHTML = html; const f = o.querySelector('input:not([type=checkbox])'); if (f) setTimeout(() => f.focus(), 30); return o; }
  const EULA = `<h3 style="font-size:14px">ข้อตกลงการใช้งานโปรแกรม KenPlan Project Controls (ฉบับที่ ${KP_EULA_V})</h3>
<p>โปรแกรม KenPlan Project Controls รวมถึงโค้ด หน้าจอ รูปแบบรายงาน และเอกสารประกอบ เป็นลิขสิทธิ์ของ <b>${KP_OWNER}</b> สงวนลิขสิทธิ์ตามพระราชบัญญัติลิขสิทธิ์</p><ol>
<li><b>สิทธิ์การใช้งาน</b> — ผู้ได้รับ ID และรหัสผ่านจากเจ้าของโปรแกรมใช้งานได้ตามเงื่อนไขที่ตกลงกัน ห้ามเปิดเผย ID/รหัสผ่านให้ผู้อื่น</li>
<li><b>สิ่งที่ไม่อนุญาต</b> — ห้ามคัดลอก แจกจ่าย ขาย ให้เช่า ดัดแปลง ถอดรหัส หรือหลีกเลี่ยงระบบตรวจสิทธิ์ และห้ามนำชื่อหรือส่วนใดของโปรแกรมไปใช้โดยไม่ได้รับอนุญาต</li>
<li><b>ความรับผิดชอบทางวิชาชีพ</b> — โปรแกรมเป็นเครื่องมือช่วยวางแผนและคำนวณเท่านั้น แผนงาน วันที่ ต้นทุน และเอกสารเบิกงวดที่ได้ ผู้ใช้ต้องตรวจสอบและรับผิดชอบเองก่อนนำไปใช้หรือยื่นต่อผู้อื่น</li>
<li><b>การไม่รับประกัน</b> — โปรแกรมให้ใช้ “ตามสภาพที่เป็นอยู่” ไม่รับประกันว่าปราศจากข้อผิดพลาด</li>
<li><b>การจำกัดความรับผิด</b> — เท่าที่กฎหมายอนุญาต เจ้าของโปรแกรมไม่ต้องรับผิดต่อความเสียหายใด ๆ ที่เกิดจากการใช้โปรแกรม รวมถึงความล่าช้าของโครงการหรือค่าปรับ</li>
<li><b>ข้อมูลของผู้ใช้</b> — ไฟล์แผนงานเก็บอยู่ในเครื่องของผู้ใช้ โปรแกรมไม่ส่งข้อมูลโครงการออกไปภายนอก ยกเว้นเมื่อผู้ใช้สั่งเผยแพร่ขึ้นเว็บเอง</li>
<li><b>การยกเลิกสิทธิ์</b> — เจ้าของโปรแกรมอาจยกเลิก ID ได้หากผู้ใช้ฝ่าฝืนข้อตกลงนี้</li>
<li><b>กฎหมายที่ใช้บังคับ</b> — ข้อตกลงนี้อยู่ภายใต้กฎหมายแห่งราชอาณาจักรไทย</li></ol>`;
  function eula(go) {
    const o = screen('<form>' + head + '<div class="eula">' + EULA + '</div><label class="rem"><input type="checkbox" id="kpAg"> ข้าพเจ้าได้อ่านและยอมรับข้อตกลงการใช้งาน</label><button id="kpEg" disabled>ยอมรับและเข้าใช้งาน</button></form>');
    o.querySelector('#kpAg').onchange = e => { o.querySelector('#kpEg').disabled = !e.target.checked; };
    o.querySelector('form').onsubmit = e => { e.preventDefault(); LS.set('eula', String(KP_EULA_V)); go(); };
  }
  function enter(d) {
    LS.set('ver', ver());
    USER = { u: d.u, n: d.n || d.u, owner: !!d.owner };
    const go = () => { const o = document.getElementById('kpLogin'); if (o) o.remove(); badge(); };
    if (+LS.get('eula') === KP_EULA_V) go(); else eula(go);
  }
  function badge() {
    const s = document.getElementById('status'); if (!s || !USER) return;
    let b = document.getElementById('kpUser'); if (!b) { b = document.createElement('span'); b.id = 'kpUser'; s.appendChild(b); }
    b.textContent = (USER.owner ? '👑 ' : '👤 ') + USER.n; b.title = 'ID ' + USER.u + (USER.owner ? ' · เจ้าของโปรแกรม' : '');
    b.onclick = () => USER.owner && admin();
  }
  // the status bar is redrawn by the program: put the badge back when it disappears
  new MutationObserver(() => { if (USER && !document.getElementById('kpUser')) badge(); }).observe(document.documentElement, { childList: true, subtree: true });

  async function gate() {
    let lic = null; try { lic = JSON.parse(LS.get('lic') || 'null'); } catch { }
    const RV = await revList();
    let why = '';
    if (lic && !lic.owner && RV.has(String(lic.u).toLowerCase())) { LS.del('lic'); LS.del('rem'); why = 'ID ' + esc(lic.u) + ' ถูกยกเลิกโดยเจ้าของโปรแกรมแล้ว — ติดต่อ ' + KP_OWNER; lic = null; }
    const mc = await machine();
    if (lic && !lic.owner && lic.mc && mc && lic.mc !== mc) { LS.del('lic'); LS.del('rem'); why = 'สิทธิ์ที่บันทึกไว้ไม่ใช่ของเครื่องนี้'; lic = null; }
    if (lic && !lic.owner && lic.act && mc) { // registered: has the owner moved this ID to another computer or cancelled it?
      const r = await reg('/check?id=' + encodeURIComponent(lic.u) + '&mc=' + mc);
      if (r.ok === false && (r.why === 'other' || r.why === 'revoked')) { LS.del('lic'); LS.del('rem'); why = r.why === 'other' ? 'ID ' + esc(lic.u) + ' ถูกย้ายไปใช้กับเครื่องอื่นแล้ว' : 'ID ' + esc(lic.u) + ' ถูกยกเลิกโดยเจ้าของโปรแกรมแล้ว — ติดต่อ ' + KP_OWNER; lic = null; }
    }
    if (lic) {
      const upd = LS.get('ver') && LS.get('ver') !== ver();
      const needAct = !lic.owner && !lic.act && (await regUrl()) && mc; // signed in before registration existed: register on the next password entry
      if (LS.get('rem') === lic.ph && !upd && !needAct) return enter(lic); // remembered and no new version since last sign-in
      const o = screen('<form>' + head + (upd ? '<p class="ok">✓ อัปเดตเป็นเวอร์ชัน ' + esc(ver()) + ' แล้ว — ใส่ ID/รหัสผ่านเพื่อเข้าใช้งาน</p>' : '') +
        '<input id="kpU" placeholder="ID" value="' + esc(lic.u) + '" autocomplete="username"><input id="kpP" type="password" placeholder="รหัสผ่าน" autocomplete="current-password">' +
        '<label class="rem"><input type="checkbox" id="kpR"' + (LS.get('rem') ? ' checked' : '') + '> จำการเข้าสู่ระบบในเครื่องนี้</label><button>เข้าใช้งาน</button><div class="err" id="kpE"></div>' +
        '<p class="foot">' + esc(lic.n) + (lic.owner ? ' · เจ้าของโปรแกรม' : '') + ' · <a href="#" id="kpOut">ใช้ ID อื่น</a></p></form>');
      setTimeout(() => o.querySelector('#kpP').focus(), 40);
      o.querySelector('#kpOut').onclick = e => { e.preventDefault(); if (!confirm('ลบการเข้าสู่ระบบของ ID นี้ออกจากเครื่อง แล้วใส่ ID ใหม่?')) return; LS.del('lic'); LS.del('rem'); gate(); };
      o.querySelector('form').onsubmit = async e => {
        e.preventDefault(); const u = o.querySelector('#kpU').value.trim(), pw = o.querySelector('#kpP').value;
        if (u.toLowerCase() === String(lic.u).toLowerCase() && await pwHash(lic.u, lic.owner ? pw : pw.trim().toLowerCase()) === lic.ph) {
          if (needAct) { const r = await activate(lic.u, pw.trim().toLowerCase(), mc, lic.n); if (r.ok) { lic.act = 1; lic.mc = mc; LS.set('lic', JSON.stringify(lic)); } else if (!r.skip) return o.querySelector('#kpE').textContent = actWhy(r, mc); }
          if (o.querySelector('#kpR').checked) LS.set('rem', lic.ph); else LS.del('rem'); enter(lic);
        }
        else o.querySelector('#kpE').textContent = 'ID หรือรหัสผ่านไม่ถูกต้อง';
      };
      return;
    }
    const o = screen('<form>' + head + (why ? '<div class="err">' + why + '</div>' : '') +
      '<p style="margin:0;font-size:13.5px"><b>เข้าใช้งานครั้งแรก</b> — ใส่ ID / รหัสผ่าน ที่ได้รับจาก ' + KP_OWNER + ' และตั้งชื่อของคุณ</p>' +
      '<input id="kpU" placeholder="ID" autocomplete="username"><input id="kpP" type="password" placeholder="รหัสผ่าน" autocomplete="current-password"><input id="kpN" placeholder="ชื่อ–นามสกุล / บริษัท ของคุณ">' +
      '<label class="rem"><input type="checkbox" id="kpR"> จำการเข้าสู่ระบบในเครื่องนี้</label><button>เข้าใช้งาน</button><div class="err" id="kpE"></div>' +
      '<p class="foot">ยังไม่มี ID? ติดต่อ ' + KP_OWNER + (mc ? ' · รหัสเครื่องนี้ <b>' + mc + '</b>' : '') + ' · <a href="#" id="kpOwn">เจ้าของโปรแกรม</a></p></form>');
    o.querySelector('#kpOwn').onclick = e => { e.preventDefault(); ownerSetup(); };
    o.querySelector('form').onsubmit = async e => {
      e.preventDefault(); const er = o.querySelector('#kpE'), u = o.querySelector('#kpU').value.trim(), pw = o.querySelector('#kpP').value.trim().toLowerCase(), n = o.querySelector('#kpN').value.trim(); er.textContent = '';
      if (!u || !pw) return er.textContent = 'ใส่ ID และรหัสผ่าน';
      if (!/^[A-Za-z0-9._-]{3,32}$/.test(u) || pw !== await idPw(u)) return er.textContent = 'ID หรือรหัสผ่านไม่ถูกต้อง';
      if (RV.has(u.toLowerCase())) return er.textContent = 'ID นี้ถูกยกเลิกแล้ว — ติดต่อ ' + KP_OWNER;
      if (!n) return er.textContent = 'ใส่ชื่อของคุณ';
      const d = { u: u.toLowerCase(), n, ph: await pwHash(u, pw), iss: today(), mc };
      if (mc) { er.textContent = 'กำลังลงทะเบียนเครื่อง…'; const r = await activate(d.u, pw, mc, n); er.textContent = ''; if (r.ok) d.act = 1; else if (!r.skip) return er.textContent = actWhy(r, mc); }
      LS.set('lic', JSON.stringify(d)); if (o.querySelector('#kpR').checked) LS.set('rem', d.ph); else LS.del('rem'); enter(d);
    };
  }
  function ownerSetup() {
    const o = screen('<form>' + head + '<p style="margin:0;font-size:13.5px"><b>ตั้งค่าเจ้าของโปรแกรม</b> (ทำครั้งเดียวต่อเครื่อง)</p>' +
      '<input id="kpC" placeholder="รหัสเจ้าของโปรแกรม XXXXX-XXXXX-XXXXX-XXXXX" style="font-family:monospace;text-transform:uppercase"><input id="kpU" placeholder="ตั้ง ID ของคุณ" value="ken"><input id="kpN" placeholder="ชื่อ–นามสกุล" value="อาทิตย์ รัตนะ">' +
      '<input id="kpP" type="password" placeholder="ตั้งรหัสผ่าน (อย่างน้อย 8 ตัว)" autocomplete="new-password"><input id="kpP2" type="password" placeholder="ยืนยันรหัสผ่าน" autocomplete="new-password">' +
      '<button>ยืนยัน</button><div class="err" id="kpE"></div><p class="foot"><a href="#" id="kpBack">กลับ</a></p></form>');
    o.querySelector('#kpBack').onclick = e => { e.preventDefault(); gate(); };
    o.querySelector('form').onsubmit = async e => {
      e.preventDefault(); const er = o.querySelector('#kpE'), b = o.querySelector('button'), u = o.querySelector('#kpU').value.trim(), n = o.querySelector('#kpN').value.trim(), pw = o.querySelector('#kpP').value;
      if (!/^[A-Za-z0-9._-]{3,32}$/.test(u)) return er.textContent = 'ID ต้องเป็นอังกฤษ/ตัวเลข 3–32 ตัว';
      if (pw.length < 8) return er.textContent = 'รหัสผ่านอย่างน้อย 8 ตัว'; if (pw !== o.querySelector('#kpP2').value) return er.textContent = 'ยืนยันรหัสผ่านไม่ตรงกัน';
      er.textContent = 'กำลังตรวจรหัส…'; b.disabled = true; const ok = await ownerOk(o.querySelector('#kpC').value); b.disabled = false;
      if (!ok) return er.textContent = 'รหัสเจ้าของโปรแกรมไม่ถูกต้อง';
      const d = { u: u.toLowerCase(), n: n || u, ph: await pwHash(u, pw), iss: today(), owner: true };
      LS.set('lic', JSON.stringify(d)); LS.del('rem'); enter(d);
      setTimeout(() => window.KPI && KPI.toast && KPI.toast('ตั้งค่าเจ้าของโปรแกรมแล้ว — สร้าง ID ให้ลูกค้าได้ที่ ไฟล์ → 👤 สร้าง ID ผู้ใช้', 6000), 600);
    };
  }

  // ---------- owner: create / revoke customer IDs ----------
  const LOG = () => { try { return JSON.parse(LS.get('apl') || '[]'); } catch { return []; } };
  const saveLog = L => LS.set('apl', JSON.stringify(L));
  const dl = (name, text, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); };
  function admin() {
    if (!USER || !USER.owner || !window.KPI) return window.KPI && KPI.toast('สร้าง ID ได้เฉพาะเจ้าของโปรแกรม');
    const K = window.KPI;
    K.modal('👤 สร้าง ID ผู้ใช้ KenPlan', '<div id="cuCnt" style="font-size:15px;margin:0 0 8px"></div><div class="form"><label>หมายเหตุ (ชื่อลูกค้า/เบอร์ — ไม่บังคับ)<input id="cuNote" placeholder="เช่น คุณสมชาย 081-xxx"></label></div>' +
      '<p><button class="btn pri" type="button" id="cuGo">สร้าง ID ใหม่</button></p><div id="cuOut" style="display:none"><p style="margin:8px 0 4px">ส่งข้อความนี้ให้ลูกค้า (LINE / อีเมล)</p><textarea id="cuMsg" rows="7" readonly style="width:100%;font:13px monospace"></textarea><button class="btn" type="button" id="cuCp">คัดลอกข้อความ</button></div>' +
      '<details style="margin-top:10px" id="cuSrvBox"><summary>เซิร์ฟเวอร์ลงทะเบียนเครื่อง (1 ID ต่อ 1 เครื่อง)</summary><div class="form" style="grid-template-columns:1fr 1fr;margin-top:6px"><label>ลิงก์ Worker<input id="cuUrl" placeholder="https://kenplan-reg.xxx.workers.dev"></label><label>รหัสผู้ดูแล (ADMIN_KEY)<input id="cuAdm" type="password"></label></div><p style="margin:6px 0 0"><button class="btn" type="button" id="cuSrvSave">บันทึกและเชื่อมต่อ</button> <span class="mut" id="cuSrvSt"></span></p></details>' +
      '<details style="margin-top:12px" open><summary>รายการ ID ที่สร้างแล้ว</summary><div id="cuLog" style="max-height:260px;overflow:auto;margin-top:6px"></div>' +
      '<p style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button class="btn" type="button" id="cuCsv">ส่งออกรายการ (Excel/CSV)</button><button class="btn" type="button" id="cuRv">ดาวน์โหลด revoked.json</button></p>' +
      '<p class="mut" style="font-size:12px;margin:4px 0 0">ลบ ID = ยกเลิกสิทธิ์ · มีผลกับลูกค้าเมื่อ revoked.json ขึ้นเว็บอัปเดตของ KenPlan แล้ว (ส่งไฟล์ให้ Claude อัปขึ้นให้ได้)</p></details>', [{ t: 'ปิด', pri: 1 }]);
    const q = id => document.getElementById(id);
    let SRV = null; // { id: {mc, at, name, revoked} } from the registration server
    const adm = (path, body) => reg(path, body ? { method: 'POST', headers: { 'content-type': 'application/json', 'x-admin': LS.get('adm') || '' }, body: JSON.stringify(body) } : { headers: { 'x-admin': LS.get('adm') || '' } });
    const loadSrv = async () => { let r = await adm('/list');
      if (r.ok) { const have = new Set(r.ids.map(x => x.id)), miss = LOG().filter(x => !have.has(x.u)); if (miss.length) { for (const x of miss) { await adm('/create', { id: x.u, note: x.note || '' }); if (x.del) await adm('/revoke', { id: x.u }); } r = await adm('/list'); } } // IDs made before the server existed
      if (r.ok) { SRV = {}; r.ids.forEach(x => SRV[x.id] = x); q('cuSrvSt').textContent = '✓ เชื่อมต่อแล้ว · ลงทะเบียน ' + r.ids.filter(x => x.mc).length + ' เครื่อง'; } else { SRV = null; q('cuSrvSt').textContent = r.skip ? 'ยังไม่ได้ใส่ลิงก์' : r.why === 'admin' ? 'รหัสผู้ดูแลไม่ถูกต้อง' : 'เชื่อมต่อไม่ได้'; } draw(); };
    const draw = () => {
      const L = LOG(), nd = L.filter(r => r.del).length;
      q('cuCnt').innerHTML = 'สร้างไปแล้ว <b style="font-size:20px">' + L.length + '</b> ID · ใช้งาน <b>' + (L.length - nd) + '</b> · ยกเลิก <b style="color:#dc2626">' + nd + '</b>';
      q('cuLog').innerHTML = L.length ? '<table class="dt"><tr><th>#</th><th>วันที่</th><th>ID</th><th>หมายเหตุ</th><th>เครื่อง</th><th></th></tr>' + L.map((r, i) => { const sv = SRV && SRV[r.u]; return '<tr style="' + (r.del ? 'opacity:.55' : '') + '"><td>' + (i + 1) + '</td><td>' + esc(r.iss) + '</td><td style="font-family:monospace;' + (r.del ? 'text-decoration:line-through' : '') + '">' + esc(r.u) + '</td><td>' + esc(r.note || '') + (sv && sv.name ? ' <span class="mut">· ' + esc(sv.name) + '</span>' : '') + (r.del ? ' <span style="color:#dc2626">(ยกเลิก ' + esc(r.del) + ')</span>' : '') + '</td><td style="font-family:monospace;font-size:12px">' + (!SRV ? '<span class="mut">–</span>' : sv && sv.mc ? esc(sv.mc) + '<br><span class="mut">ตั้งแต่ ' + esc(sv.at) + '</span>' : '<span class="mut">ยังไม่ได้ใช้</span>') + '</td><td style="white-space:nowrap">' + (SRV && sv && sv.mc && !r.del ? '<button class="btn" data-mv="' + i + '">ย้ายเครื่อง</button> ' : '') + (r.del ? '<button class="btn" data-un="' + i + '">กู้คืน</button>' : '<button class="btn" data-del="' + i + '">ลบ</button>') + '</td></tr>'; }).join('') + '</table>' : '<p class="mut">ยังไม่มี</p>';
      q('cuLog').querySelectorAll('[data-del],[data-un],[data-mv]').forEach(b => b.onclick = async () => {
        const L2 = LOG(), i = +(b.dataset.del ?? b.dataset.un ?? b.dataset.mv), r = L2[i]; if (!r) return;
        if (b.dataset.mv != null) {
          if (!confirm('ย้ายเครื่องให้ ID ' + r.u + '?\nเครื่องเดิมจะใช้ไม่ได้ และเครื่องถัดไปที่ใส่ ID/รหัสผ่านนี้จะถูกลงทะเบียนแทน')) return;
          const x = await adm('/reset', { id: r.u }); K.toast(x.ok ? 'ย้ายเครื่องให้ ' + r.u + ' แล้ว — ให้ลูกค้าใส่ ID/รหัสผ่านที่เครื่องใหม่' : 'ย้ายเครื่องไม่สำเร็จ'); return loadSrv();
        }
        if (b.dataset.del != null) { if (!confirm('ลบ (ยกเลิก) ID ' + r.u + (r.note ? ' — ' + r.note : '') + ' ?')) return; r.del = today(); } else delete r.del;
        saveLog(L2);
        const x = SRV ? await adm(b.dataset.del != null ? '/revoke' : '/unrevoke', { id: r.u }) : null;
        draw(); K.toast(b.dataset.del != null ? 'ยกเลิก ID ' + r.u + ' แล้ว' + (x && x.ok ? ' — มีผลทันทีเมื่อลูกค้าเปิดโปรแกรม' : ' — ดาวน์โหลด revoked.json ไปขึ้นเว็บเพื่อให้มีผล') : 'กู้คืน ID ' + r.u + ' แล้ว');
        if (SRV) loadSrv();
      });
    };
    q('cuUrl').value = LS.get('regurlOwn') || LS.get('regurl') || ''; q('cuAdm').value = LS.get('adm') || '';
    if (!q('cuUrl').value) q('cuSrvBox').open = true;
    q('cuSrvSave').onclick = () => { LS.set('regurlOwn', q('cuUrl').value.trim()); LS.set('adm', q('cuAdm').value.trim()); q('cuSrvSt').textContent = 'กำลังเชื่อมต่อ…'; loadSrv(); };
    draw(); if (q('cuUrl').value && LS.get('adm')) loadSrv();
    q('cuGo').onclick = async () => {
      const L = LOG(), used = new Set(L.map(r => r.u)); let u; do { const r = crypto.getRandomValues(new Uint8Array(6)); u = 'kp' + [...r].map(x => ALPH[x % ALPH.length]).join(''); } while (used.has(u));
      const pw = await idPw(u), note = q('cuNote').value.trim();
      L.push({ iss: today(), u, note }); saveLog(L);
      if (SRV || (LS.get('regurlOwn') && LS.get('adm'))) { const x = await adm('/create', { id: u, note }); if (!x.ok) K.toast('บันทึก ID ลงเซิร์ฟเวอร์ไม่สำเร็จ — เปิดหน้านี้ใหม่ขณะต่อเน็ต โปรแกรมจะส่งให้อีกครั้ง', 5000); else if (SRV) SRV[u] = { id: u, note }; }
      draw();
      q('cuMsg').value = 'KenPlan Project Controls — สิทธิ์ใช้งาน\nID: ' + u + '\nรหัสผ่าน: ' + pw + '\n\n1) ติดตั้งโปรแกรม KenPlan_Setup\n2) เปิดโปรแกรม ใส่ ID / รหัสผ่าน และชื่อของคุณ\n3) อัปเดตเวอร์ชันใหม่ ให้ใส่ ID / รหัสผ่านอีกครั้ง\nห้ามเปิดเผย ID/รหัสผ่านนี้ให้ผู้อื่น · ' + KP_OWNER;
      q('cuOut').style.display = ''; q('cuNote').value = '';
    };
    q('cuCp').onclick = () => { const t = q('cuMsg'); t.select(); try { navigator.clipboard.writeText(t.value); } catch { document.execCommand('copy'); } q('cuCp').textContent = 'คัดลอกแล้ว ✓'; };
    q('cuCsv').onclick = () => dl('KenPlan_IDs_' + today() + '.csv', '\uFEFF' + 'ลำดับ,วันที่สร้าง,ID,หมายเหตุ,สถานะ\n' + LOG().map((r, i) => [i + 1, r.iss, r.u, '"' + String(r.note || '').replace(/"/g, '""') + '"', r.del ? 'ยกเลิก ' + r.del : 'ใช้งาน'].join(',')).join('\n'), 'text/csv');
    q('cuRv').onclick = () => dl('revoked.json', JSON.stringify({ ids: LOG().filter(r => r.del).map(r => r.u), at: today() }, null, 1), 'application/json');
  }
  function signOut() { LS.del('rem'); USER = null; const b = document.getElementById('kpUser'); if (b) b.remove(); gate(); }

  window.KPL = { admin, signOut, get user() { return USER; }, get owner() { return !!(USER && USER.owner); } };
  const start = () => gate();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
