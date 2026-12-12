/* KenPlan I/O: MS Project XML (MSPDI) read/write, Primavera P6 XER read, CSV write */
(function (G) {
  'use strict';
  const KP = G.KP || (typeof require !== 'undefined' ? require('./core.js') : null);
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // ---------- MSPDI helpers ----------
  const CONS_TO_MS = { ASAP: 0, ALAP: 1, MSO: 2, MFO: 3, SNET: 4, SNLT: 5, FNET: 6, FNLT: 7 };
  const MS_TO_CONS = ['ASAP', 'ALAP', 'MSO', 'MFO', 'SNET', 'SNLT', 'FNET', 'FNLT'];
  const LINK_TO_MS = { FF: 0, FS: 1, SF: 2, SS: 3 };
  const MS_TO_LINK = ['FF', 'FS', 'SF', 'SS'];
  const FID = {"DATE1": 188743945, "DATE2": 188743946, "DATE3": 188743947, "DATE4": 188743948, "DATE5": 188743949, "DATE6": 188743950, "DATE7": 188743951, "DATE8": 188743952, "DATE9": 188743953, "DATE10": 188743954, "FLAG1": 188743752, "FLAG2": 188743753, "FLAG3": 188743754, "FLAG4": 188743755, "FLAG5": 188743756, "FLAG6": 188743757, "FLAG7": 188743758, "FLAG8": 188743759, "FLAG9": 188743760, "FLAG10": 188743761, "FLAG11": 188743972, "FLAG12": 188743973, "FLAG13": 188743974, "FLAG14": 188743975, "FLAG15": 188743976, "FLAG16": 188743977, "FLAG17": 188743978, "FLAG18": 188743979, "FLAG19": 188743980, "FLAG20": 188743981, "NUMBER1": 188743767, "NUMBER2": 188743768, "NUMBER3": 188743769, "NUMBER4": 188743770, "NUMBER5": 188743771, "NUMBER6": 188743982, "NUMBER7": 188743983, "NUMBER8": 188743984, "NUMBER9": 188743985, "NUMBER10": 188743986, "NUMBER11": 188743987, "NUMBER12": 188743988, "NUMBER13": 188743989, "NUMBER14": 188743990, "NUMBER15": 188743991, "NUMBER16": 188743992, "NUMBER17": 188743993, "NUMBER18": 188743994, "NUMBER19": 188743995, "NUMBER20": 188743996, "TEXT1": 188743731, "TEXT2": 188743734, "TEXT3": 188743737, "TEXT4": 188743740, "TEXT5": 188743743, "TEXT6": 188743746, "TEXT7": 188743747, "TEXT8": 188743748, "TEXT9": 188743749, "TEXT10": 188743750, "TEXT11": 188743997, "TEXT12": 188743998, "TEXT13": 188743999, "TEXT14": 188744000, "TEXT15": 188744001, "TEXT16": 188744002, "TEXT17": 188744003, "TEXT18": 188744004, "TEXT19": 188744005, "TEXT20": 188744006, "TEXT21": 188744007, "TEXT22": 188744008, "TEXT23": 188744009, "TEXT24": 188744010, "TEXT25": 188744011, "TEXT26": 188744012, "TEXT27": 188744013, "TEXT28": 188744014, "TEXT29": 188744015, "TEXT30": 188744016};
  const FID_REV = {}; for (const k in FID) FID_REV[FID[k]] = k;
  function dur(h) { return 'PT' + Math.round(h) + 'H0M0S'; }
  function parseDur(s, hpd) {
    if (!s) return 0;
    const m = /P(?:(\d+(?:\.\d+)?)D)?T?(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?/.exec(s);
    if (!m) return 0;
    const hours = (+(m[1] || 0)) * 24 + (+(m[2] || 0)) + (+(m[3] || 0)) / 60 + (+(m[4] || 0)) / 3600;
    return hours / hpd;
  }
  const dt = (n, time) => KP.ds(n) + 'T' + time;

  function toMSPDI(p) {
    const r = KP.schedule(p);
    const hpd = +p.calendar.hoursPerDay || 8;
    const mpd = hpd * 60;
    const wdays = p.calendar.workDays;
    const wbs = KP.wbsNumbers(p);
    const L = [];
    L.push('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>');
    L.push('<Project xmlns="http://schemas.microsoft.com/project">');
    L.push('<SaveVersion>14</SaveVersion>');
    L.push('<Name>' + esc(p.name) + '.xml</Name><Title>' + esc(p.name) + '</Title>');
    L.push('<ScheduleFromStart>1</ScheduleFromStart>');
    L.push('<StartDate>' + dt(r.start, '08:00:00') + '</StartDate><FinishDate>' + dt(r.finish, '17:00:00') + '</FinishDate>');
    L.push('<CurrentDate>' + dt(KP.dn(p.dataDate), '08:00:00') + '</CurrentDate><StatusDate>' + dt(KP.dn(p.dataDate), '08:00:00') + '</StatusDate>');
    L.push('<CalendarUID>1</CalendarUID><DefaultStartTime>08:00:00</DefaultStartTime><DefaultFinishTime>17:00:00</DefaultFinishTime>');
    L.push('<MinutesPerDay>' + mpd + '</MinutesPerDay><MinutesPerWeek>' + mpd * wdays.filter(Boolean).length + '</MinutesPerWeek><DaysPerMonth>20</DaysPerMonth>');
    L.push('<DurationFormat>7</DurationFormat><WorkFormat>2</WorkFormat><NewTasksEstimated>0</NewTasksEstimated><NewTaskStartDate>0</NewTaskStartDate>');
    L.push('<DefaultTaskType>0</DefaultTaskType><CurrencySymbol>฿</CurrencySymbol><CurrencyCode>THB</CurrencyCode>');
    // calendars (UID 1 = project calendar, 2.. = extra task calendars)
    const calUid = { '': 1 }; (p.calendars || []).forEach((c, k) => calUid[c.id] = k + 2);
    const half = hpd / 2;
    const t2 = h => { const hh = Math.floor(h), mm = Math.round((h - hh) * 60); return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0') + ':00'; };
    const calXml = (c, uid) => {
      const wd = c.workDays || [false, true, true, true, true, true, false];
      const o = ['<Calendar><UID>' + uid + '</UID><Name>' + esc(c.name || ('Calendar ' + uid)) + '</Name><IsBaseCalendar>1</IsBaseCalendar><BaseCalendarUID>-1</BaseCalendarUID><WeekDays>'];
      for (let d = 0; d < 7; d++) o.push('<WeekDay><DayType>' + (d + 1) + '</DayType><DayWorking>' + (wd[d] ? 1 : 0) + '</DayWorking>' + (wd[d] ? '<WorkingTimes><WorkingTime><FromTime>08:00:00</FromTime><ToTime>' + t2(8 + half) + '</ToTime></WorkingTime><WorkingTime><FromTime>' + t2(9 + half) + '</FromTime><ToTime>' + t2(9 + hpd) + '</ToTime></WorkingTime></WorkingTimes>' : '') + '</WeekDay>');
      for (const h of (c.holidays || [])) { const d = KP.dn(h.date || h); if (d == null) continue; o.push('<WeekDay><DayType>0</DayType><DayWorking>0</DayWorking><TimePeriod><FromDate>' + dt(d, '00:00:00') + '</FromDate><ToDate>' + dt(d, '23:59:00') + '</ToDate></TimePeriod></WeekDay>'); }
      o.push('</WeekDays></Calendar>'); return o.join('');
    };
    L.push('<Calendars>' + calXml(p.calendar, 1) + (p.calendars || []).map(c => calXml(c, calUid[c.id])).join('') + '</Calendars>');
    // extended attributes: Text1 = owner, codes -> Text2.., custom fields -> Text/Number/Flag/Date
    const xmap = []; const used = { TEXT: 1, NUMBER: 0, FLAG: 0, DATE: 0 }; const lim = { TEXT: 30, NUMBER: 20, FLAG: 20, DATE: 10 };
    const take = (kind) => (used[kind] < lim[kind] ? kind + (++used[kind]) : null);
    xmap.push({ fld: 'TEXT1', alias: 'ผู้รับผิดชอบ', get: t => t.owner });
    xmap.push({ fld: take('TEXT'), alias: 'รหัสงาน', get: t => t.code });
    for (const c of (p.codes || [])) { const f = take('TEXT'); if (f) xmap.push({ fld: f, alias: 'รหัส: ' + c.name, get: t => (t.codes || {})[c.id] || '' }); }
    for (const fd of (p.fields || [])) {
      const kind = fd.type === 'number' ? 'NUMBER' : fd.type === 'flag' ? 'FLAG' : fd.type === 'date' ? 'DATE' : 'TEXT';
      const f = take(kind); if (!f) continue;
      xmap.push({ fld: f, alias: fd.name, kind, get: t => fd.type === 'formula' ? KP.evalField(p, t, fd) : (t.cf || {})[fd.key] });
    }
    L.push('<ExtendedAttributes>' + xmap.map(x => '<ExtendedAttribute><FieldID>' + FID[x.fld] + '</FieldID><FieldName>' + x.fld.charAt(0) + x.fld.slice(1).toLowerCase() + '</FieldName><Alias>' + esc(x.alias) + '</Alias></ExtendedAttribute>').join('') + '</ExtendedAttributes>');
    const xval = (x, v) => { if (v == null || v === '') return null; if (x.kind === 'FLAG') return v ? '1' : '0'; if (x.kind === 'DATE') { const d = KP.dn(v); return d == null ? null : dt(d, '08:00:00'); } return String(v); };
    // tasks
    L.push('<Tasks>');
    L.push('<Task><UID>0</UID><ID>0</ID><Name>' + esc(p.name) + '</Name><Type>1</Type><IsNull>0</IsNull><OutlineNumber>0</OutlineNumber><OutlineLevel>0</OutlineLevel><Start>' + dt(r.start, '08:00:00') + '</Start><Finish>' + dt(r.finish, '17:00:00') + '</Finish><Summary>1</Summary><PercentComplete>' + Math.round(r.pct) + '</PercentComplete></Task>');
    p.tasks.forEach((t, i) => {
      const h = (t._d || 0) * hpd;
      const s = [];
      s.push('<UID>' + t.uid + '</UID><ID>' + (i + 1) + '</ID><Name>' + esc(t.name) + '</Name><Type>' + (t._sum ? 1 : 0) + '</Type><IsNull>0</IsNull>');
      s.push('<WBS>' + esc(wbs[t.uid]) + '</WBS><OutlineNumber>' + esc(wbs[t.uid]) + '</OutlineNumber><OutlineLevel>' + t.level + '</OutlineLevel>');
      const msT = t._msEnd ? '17:00:00' : '08:00:00';
      s.push('<Priority>500</Priority><Start>' + dt(t._es, t._ms ? msT : '08:00:00') + '</Start><Finish>' + dt(t._ef, t._ms ? msT : '17:00:00') + '</Finish>');
      s.push('<Duration>' + dur(h) + '</Duration><DurationFormat>7</DurationFormat>');
      s.push('<Work>' + dur(0) + '</Work>');
      s.push('<Manual>' + (t.manual ? 1 : 0) + '</Manual><Milestone>' + (t._ms ? 1 : 0) + '</Milestone><Summary>' + (t._sum ? 1 : 0) + '</Summary><Critical>' + (t._crit ? 1 : 0) + '</Critical>');
      s.push('<PercentComplete>' + Math.round(+t.pct || 0) + '</PercentComplete>');
      if (!t._sum) {
        const rem = (t._rem || 0) * hpd;
        s.push('<ActualDuration>' + dur(Math.max(0, h - rem)) + '</ActualDuration><RemainingDuration>' + dur(rem) + '</RemainingDuration>');
      }
      if (t.aStart) s.push('<ActualStart>' + dt(KP.dn(t.aStart), '08:00:00') + '</ActualStart>');
      if (t.aFinish) s.push('<ActualFinish>' + dt(KP.dn(t.aFinish), '17:00:00') + '</ActualFinish>');
      s.push('<ConstraintType>' + (CONS_TO_MS[t.cons] || 0) + '</ConstraintType>');
      if (t.consDate && t.cons !== 'ASAP' && t.cons !== 'ALAP') s.push('<ConstraintDate>' + dt(KP.dn(t.consDate), /^F/.test(t.cons) || t.cons === 'MFO' ? '17:00:00' : '08:00:00') + '</ConstraintDate>');
      if (t.deadline) s.push('<Deadline>' + dt(KP.dn(t.deadline), '17:00:00') + '</Deadline>');
      if (+t.lvl > 0) s.push('<LevelingDelay>' + Math.round(t.lvl * mpd * 10) + '</LevelingDelay><LevelingDelayFormat>7</LevelingDelayFormat>');
      s.push('<CalendarUID>' + (t.cal && calUid[t.cal] ? calUid[t.cal] : -1) + '</CalendarUID><TotalSlack>' + Math.round((t._tf || 0) * mpd * 10) + '</TotalSlack><FreeSlack>' + Math.round((t._ff || 0) * mpd * 10) + '</FreeSlack>');
      if (!t._sum) s.push('<FixedCost>' + (+t.cost || 0) + '</FixedCost><FixedCostAccrual>3</FixedCostAccrual><ActualCost>' + (+t.aCost || 0) + '</ActualCost>');
      if (t.notes) s.push('<Notes>' + esc(t.notes) + '</Notes>');
      for (const l of (t.preds || [])) {
        if (!p.tasks.some(x => x.uid === l.uid)) continue;
        s.push('<PredecessorLink><PredecessorUID>' + l.uid + '</PredecessorUID><Type>' + LINK_TO_MS[l.type || 'FS'] + '</Type><CrossProject>0</CrossProject><LinkLag>' + Math.round((+l.lag || 0) * mpd * 10) + '</LinkLag><LagFormat>7</LagFormat></PredecessorLink>');
      }
      if (t.blStart && t.blFinish) {
        const bd = t.blDur != null ? t.blDur : t._d;
        s.push('<Baseline><Number>0</Number><Start>' + dt(KP.dn(t.blStart), '08:00:00') + '</Start><Finish>' + dt(KP.dn(t.blFinish), '17:00:00') + '</Finish><Duration>' + dur(bd * hpd) + '</Duration><DurationFormat>7</DurationFormat></Baseline>');
      }
      for (const k of Object.keys(t.bl || {})) { const b = t.bl[k]; if (b && b.s && b.f && +k >= 1 && +k <= 10) s.push('<Baseline><Number>' + (+k) + '</Number><Start>' + dt(KP.dn(b.s), '08:00:00') + '</Start><Finish>' + dt(KP.dn(b.f), '17:00:00') + '</Finish><Duration>' + dur((b.d || 0) * hpd) + '</Duration><DurationFormat>7</DurationFormat></Baseline>'); }
      for (const x of xmap) { const v = xval(x, x.get(t)); if (v != null) s.push('<ExtendedAttribute><FieldID>' + FID[x.fld] + '</FieldID><Value>' + esc(v) + '</Value></ExtendedAttribute>'); }
      L.push('<Task>' + s.join('') + '</Task>');
    });
    L.push('</Tasks>');
    // resources
    L.push('<Resources><Resource><UID>0</UID><ID>0</ID><Type>1</Type><IsNull>0</IsNull></Resource>');
    (p.resources || []).forEach((rs, i) => {
      L.push('<Resource><UID>' + rs.uid + '</UID><ID>' + (i + 1) + '</ID><Name>' + esc(rs.name) + '</Name><Type>' + (rs.type === 'material' ? 0 : 1) + '</Type><IsNull>0</IsNull>' +
        (rs.type === 'material' ? '<MaterialLabel>' + esc(rs.unit || '') + '</MaterialLabel>' : '') +
        '<MaxUnits>' + ((+rs.max || 1)) + '</MaxUnits><StandardRate>' + (rs.type === 'material' ? (+rs.rate || 0) : (+rs.rate || 0) / hpd) + '</StandardRate><StandardRateFormat>' + (rs.type === 'material' ? 7 : 2) + '</StandardRateFormat><CalendarUID>1</CalendarUID></Resource>');
    });
    L.push('</Resources>');
    // assignments
    L.push('<Assignments>');
    let au = 1;
    for (const t of p.tasks) for (const a of (t.res || [])) {
      const rs = (p.resources || []).find(x => x.uid === a.r); if (!rs) continue;
      const work = rs.type === 'material' ? 0 : (t._d || 0) * hpd * (+a.units || 1);
      L.push('<Assignment><UID>' + (au++) + '</UID><TaskUID>' + t.uid + '</TaskUID><ResourceUID>' + rs.uid + '</ResourceUID><Units>' + (+a.units || 1) + '</Units><Work>' + dur(work) + '</Work><Start>' + dt(t._es, '08:00:00') + '</Start><Finish>' + dt(t._ef, '17:00:00') + '</Finish></Assignment>');
    }
    L.push('</Assignments>');
    L.push('</Project>');
    return L.join('\n');
  }

  function fromMSPDI(xml, DOMParserImpl) {
    const DP = DOMParserImpl || G.DOMParser;
    const doc = new DP().parseFromString(xml, 'text/xml');
    const root = doc.documentElement;
    if (!root || root.nodeName.replace(/^.*:/, '') !== 'Project') throw new Error('ไม่ใช่ไฟล์ Microsoft Project XML (MSPDI)');
    const kids = (el, name) => { const out = []; if (!el) return out; for (let c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 1 && c.nodeName.replace(/^.*:/, '') === name) out.push(c); return out; };
    const one = (el, name) => kids(el, name)[0];
    const txt = (el, name) => { const e = one(el, name); return e ? (e.textContent || '').trim() : ''; };
    const p = KP.newProject();
    p.name = txt(root, 'Title') || (txt(root, 'Name') || 'นำเข้า').replace(/\.(xml|mpp)$/i, '');
    const mpd = +txt(root, 'MinutesPerDay') || 480;
    const hpd = mpd / 60;
    p.calendar.hoursPerDay = hpd;
    const sd = txt(root, 'StartDate'); if (sd) p.start = sd.slice(0, 10);
    // MS Project schedules from the project start unless a status date is set (CurrentDate is just 'today')
    const st = txt(root, 'StatusDate');
    p.dataDate = st && !/^1984|^2149|NA/.test(st) ? st.slice(0, 10) : p.start;
    // calendars
    const calUid = txt(root, 'CalendarUID') || '1';
    const cals = kids(one(root, 'Calendars'), 'Calendar');
    const parseCal = cal => {
      const wdays = [false, true, true, true, true, true, false], hol = [];
      const addRange = (f, t2) => { const a = KP.dn(f), b = KP.dn(t2); if (a == null || b == null) return; for (let d = a; d <= b && d - a < 400; d++) hol.push({ date: KP.ds(d), name: '' }); };
      for (const w of kids(one(cal, 'WeekDays'), 'WeekDay')) {
        const t = +txt(w, 'DayType'), working = txt(w, 'DayWorking') === '1';
        if (t >= 1 && t <= 7) wdays[t - 1] = working;
        else if (t === 0 && !working) { const tp = one(w, 'TimePeriod'); if (tp) addRange(txt(tp, 'FromDate'), txt(tp, 'ToDate')); }
      }
      for (const ex of kids(one(cal, 'Exceptions'), 'Exception')) { if (txt(ex, 'DayWorking') === '1') continue; const tp = one(ex, 'TimePeriod'); if (tp) addRange(txt(tp, 'FromDate'), txt(tp, 'ToDate')); }
      return { name: txt(cal, 'Name'), workDays: wdays, holidays: hol };
    };
    const cal = cals.find(c => txt(c, 'UID') === calUid) || cals[0];
    if (cal) { const c = parseCal(cal); p.calendar.name = c.name || p.calendar.name; p.calendar.workDays = c.workDays; p.calendar.holidays = c.holidays; }
    const calById = {};
    for (const c of cals) { if (c === cal || txt(c, 'IsBaseCalendar') !== '1') continue; calById[txt(c, 'UID')] = c; }
    // resources
    const resMap = new Map();
    for (const r of kids(one(root, 'Resources'), 'Resource')) {
      const uid = +txt(r, 'UID'); if (!uid || txt(r, 'IsNull') === '1' || !txt(r, 'Name')) continue;
      const type = txt(r, 'Type') === '0' ? 'material' : 'labor';
      const rate = +txt(r, 'StandardRate') || 0;
      const rs = { uid, name: txt(r, 'Name'), type, unit: txt(r, 'MaterialLabel'), max: +txt(r, 'MaxUnits') || 1, rate: type === 'material' ? rate : rate * hpd };
      p.resources.push(rs); resMap.set(uid, rs);
    }
    // extended attribute definitions
    const xdef = {};
    for (const x of kids(one(root, 'ExtendedAttributes'), 'ExtendedAttribute')) {
      const fid = txt(x, 'FieldID'), fld = FID_REV[fid]; if (!fld) continue;
      const alias = txt(x, 'Alias');
      if (fld === 'TEXT1' && (!alias || alias === 'ผู้รับผิดชอบ')) { xdef[fid] = { owner: 1 }; continue; }
      if (/^(รหัสงาน|activity id|task code)$/i.test(alias)) { xdef[fid] = { code: 1, isTaskCode: 1 }; continue; }
      if (/^รหัส: /.test(alias)) { const c = { id: 'k' + (p.codes.length + 1), name: alias.replace(/^รหัส:\s*/, ''), values: [] }; p.codes.push(c); xdef[fid] = { code: c }; continue; }
      const type = /^NUMBER/.test(fld) ? 'number' : /^FLAG/.test(fld) ? 'flag' : /^DATE/.test(fld) ? 'date' : 'text';
      const fd = { key: 'f' + (p.fields.length + 1), name: alias || fld, type }; p.fields.push(fd); xdef[fid] = { field: fd };
    }
    // tasks
    const tlist = [];
    for (const t of kids(one(root, 'Tasks'), 'Task')) {
      const uid = +txt(t, 'UID');
      const lvl = +txt(t, 'OutlineLevel');
      if (txt(t, 'IsNull') === '1') continue;
      if (uid === 0 || lvl === 0) continue;
      tlist.push(t);
    }
    tlist.sort((a, b) => (+txt(a, 'ID')) - (+txt(b, 'ID')));
    for (const t of tlist) {
      const isSum = txt(t, 'Summary') === '1';
      const durDays = parseDur(txt(t, 'Duration'), hpd);
      const ms = txt(t, 'Milestone') === '1' && durDays < 0.01;
      const task = KP.newTask(p, {
        uid: +txt(t, 'UID'), name: txt(t, 'Name') || '(ไม่มีชื่อ)', level: +txt(t, 'OutlineLevel') || 1,
        dur: ms ? 0 : Math.max(isSum ? 0 : 1, Math.round(durDays)), pct: +txt(t, 'PercentComplete') || 0,
        notes: txt(t, 'Notes'), cost: +txt(t, 'FixedCost') || 0, aCost: +txt(t, 'ActualCost') || 0
      });
      const wbs = txt(t, 'WBS');
      task.code = isSum ? '' : (wbs && !/^[\d.]+$/.test(wbs) ? wbs : 'A' + (1000 + (+txt(t, 'ID')) * 10));
      for (const ea of kids(t, 'ExtendedAttribute')) {
        const fid = txt(ea, 'FieldID'), v = txt(ea, 'Value'); let d = xdef[fid];
        if (!d && fid === '188743731') d = { owner: 1 };
        if (!d) continue;
        if (d.owner) task.owner = v;
        else if (d.isTaskCode) { if (v) task.code = v; }
        else if (d.code) { task.codes[d.code.id] = v; if (v && !d.code.values.some(z => z.v === v)) d.code.values.push({ v, desc: '', color: '' }); }
        else if (d.field) task.cf[d.field.key] = d.field.type === 'number' ? (+v || 0) : d.field.type === 'flag' ? (v === '1' || v === 'true') : d.field.type === 'date' ? v.slice(0, 10) : v;
      }
      const tcu = txt(t, 'CalendarUID');
      if (tcu && tcu !== '-1' && calById[tcu]) { const id = 'c' + tcu; if (!p.calendars.some(c => c.id === id)) p.calendars.push(Object.assign({ id }, parseCal(calById[tcu]))); task.cal = id; }
      const dlx = txt(t, 'Deadline'); if (dlx && !/^2149|NA/.test(dlx)) task.deadline = dlx.slice(0, 10);
      const lvd = +txt(t, 'LevelingDelay') || 0; if (lvd) task.lvl = Math.round(lvd / 10 / mpd);
      const ct = +txt(t, 'ConstraintType') || 0;
      task.cons = MS_TO_CONS[ct] || 'ASAP';
      const cd = txt(t, 'ConstraintDate'); task.consDate = cd && task.cons !== 'ASAP' && task.cons !== 'ALAP' ? cd.slice(0, 10) : '';
      if (txt(t, 'Manual') === '1' && !isSum) { task.manual = true; task.mStart = txt(t, 'Start').slice(0, 10); }
      const as = txt(t, 'ActualStart'), af = txt(t, 'ActualFinish');
      if (as) task.aStart = as.slice(0, 10);
      if (af) task.aFinish = af.slice(0, 10);
      if (task.pct > 0 && !task.aStart) task.aStart = txt(t, 'Start').slice(0, 10);
      if (task.pct >= 100 && !task.aFinish) task.aFinish = txt(t, 'Finish').slice(0, 10);
      for (const pl of kids(t, 'PredecessorLink')) {
        const pu = +txt(pl, 'PredecessorUID'); if (!pu) continue;
        const lagFmt = +txt(pl, 'LagFormat') || 7;
        let lag = (+txt(pl, 'LinkLag') || 0) / 10 / mpd; // tenths of minutes -> working days
        if (lagFmt === 19 || lagFmt === 20) lag = (+txt(pl, 'LinkLag') || 0) / 100 * durDays; // percent lag
        task.preds.push({ uid: pu, type: MS_TO_LINK[+txt(pl, 'Type')] || 'FS', lag: Math.round(lag) });
      }
      for (const bl of kids(t, 'Baseline')) {
        const num = +txt(bl, 'Number') || 0;
        const bs = txt(bl, 'Start'), bf = txt(bl, 'Finish'); if (!bs || !bf) continue;
        const bd = Math.round(parseDur(txt(bl, 'Duration'), hpd));
        if (num === 0) { task.blStart = bs.slice(0, 10); task.blFinish = bf.slice(0, 10); task.blDur = bd; }
        else if (num <= 10) task.bl[num] = { s: bs.slice(0, 10), f: bf.slice(0, 10), d: bd };
      }
      p.tasks.push(task);
    }
    // assignments
    const byUid = new Map(p.tasks.map(t => [t.uid, t]));
    for (const a of kids(one(root, 'Assignments'), 'Assignment')) {
      const t = byUid.get(+txt(a, 'TaskUID')), r = resMap.get(+txt(a, 'ResourceUID'));
      if (t && r) t.res.push({ r: r.uid, units: +txt(a, 'Units') || 1 });
    }
    // drop predecessor links to missing tasks
    for (const t of p.tasks) t.preds = t.preds.filter(l => byUid.has(l.uid) && l.uid !== t.uid);
    KP.normalizeLevels(p);
    return p;
  }

  // ---------- Primavera P6 XER (import) ----------
  function fromXER(text) {
    const tables = {}; let cur = null, fields = null;
    for (const raw of text.split(/\r?\n/)) {
      const cols = raw.split('\t');
      if (cols[0] === '%T') { cur = cols[1]; tables[cur] = []; fields = null; }
      else if (cols[0] === '%F') fields = cols.slice(1);
      else if (cols[0] === '%R' && cur && fields) { const o = {}; fields.forEach((f, i) => o[f] = cols[i + 1] == null ? '' : cols[i + 1]); tables[cur].push(o); }
    }
    if (!tables.TASK) throw new Error('ไม่พบตาราง TASK ในไฟล์ XER');
    const projs = tables.PROJECT || [];
    const proj = projs.find(x => x.export_flag === 'Y') || projs[0] || {};
    const pid = proj.proj_id;
    const p = KP.newProject();
    p.name = proj.proj_short_name || 'นำเข้าจาก P6';
    const d10 = s => (s || '').slice(0, 10);
    p.start = d10(proj.plan_start_date) || d10(proj.last_recalc_date) || p.start;
    p.dataDate = d10(proj.last_recalc_date) || p.start;
    const cal = (tables.CALENDAR || []).find(c => c.default_flag === 'Y') || (tables.CALENDAR || [])[0];
    const hpd = cal && +cal.day_hr_cnt ? +cal.day_hr_cnt : 8;
    p.calendar.hoursPerDay = hpd;
    if (cal && cal.clndr_data) {
      // DaysOfWeek: (0||1()( ... ) day 1=Sunday; a day with no time slots is non-working
      const m = /DaysOfWeek\(\)\((.*?)\)\(0\|\|VIEW/s.exec(cal.clndr_data) || /DaysOfWeek\(\)\((.*)\)\)/s.exec(cal.clndr_data);
      if (m) {
        const wd = [false, false, false, false, false, false, false];
        const re = /\(0\|\|(\d)\(\)\((.*?)\)\)/gs; let mm, found = false;
        while ((mm = re.exec(m[1]))) { found = true; wd[+mm[1] - 1] = /s\|/.test(mm[2]); }
        if (found && wd.some(Boolean)) p.calendar.workDays = wd;
      }
      const ex = /Exceptions\(\)\((.*)/s.exec(cal.clndr_data);
      if (ex) { const re2 = /\(0\|\|\d+\(d\|(\d+)\)\(\s*\)\)/g; let e2; while ((e2 = re2.exec(ex[1]))) { const n = +e2[1] - 25569; p.calendar.holidays.push({ date: KP.ds(n), name: '' }); } }
    }
    const wbs = (tables.PROJWBS || []).filter(w => !pid || w.proj_id === pid);
    const root = wbs.find(w => w.proj_node_flag === 'Y');
    const kids = new Map();
    for (const w of wbs) { if (w === root) continue; const k = w.parent_wbs_id; if (!kids.has(k)) kids.set(k, []); kids.get(k).push(w); }
    for (const a of kids.values()) a.sort((x, y) => (+x.seq_num || 0) - (+y.seq_num || 0));
    const tasks = (tables.TASK || []).filter(t => !pid || t.proj_id === pid);
    const tByWbs = new Map();
    for (const t of tasks) { if (!tByWbs.has(t.wbs_id)) tByWbs.set(t.wbs_id, []); tByWbs.get(t.wbs_id).push(t); }
    for (const a of tByWbs.values()) a.sort((x, y) => (x.task_code || '').localeCompare(y.task_code || '', undefined, { numeric: true }));
    let uid = 1; const idMap = new Map();
    const CS = { CS_MSO: 'MSO', CS_MSOB: 'SNLT', CS_MSOA: 'SNET', CS_MEO: 'MFO', CS_MEOB: 'FNLT', CS_MEOA: 'FNET', CS_ALAP: 'ALAP', CS_MANDSTART: 'MSO', CS_MANDFIN: 'MFO' };
    const addTasks = (wid, lvl) => {
      for (const t of (tByWbs.get(wid) || [])) {
        const ms = /Mile/.test(t.task_type || '');
        const durD = (+t.target_drtn_hr_cnt || 0) / hpd;
        const status = t.status_code || '';
        let pct = +t.phys_complete_pct || 0;
        if (status === 'TK_Complete') pct = 100;
        else if (t.complete_pct_type === 'CP_Drtn' && +t.target_drtn_hr_cnt > 0) pct = Math.round((1 - (+t.remain_drtn_hr_cnt || 0) / +t.target_drtn_hr_cnt) * 100);
        const k = KP.newTask(p, {
          uid: uid++, code: t.task_code || '', name: t.task_name || '', level: lvl,
          dur: ms ? 0 : Math.max(1, Math.round(durD)), pct: Math.max(0, Math.min(100, pct)),
          aStart: d10(t.act_start_date), aFinish: status === 'TK_Complete' ? d10(t.act_end_date) : '',
          cons: CS[t.cstr_type] || 'ASAP', consDate: CS[t.cstr_type] ? d10(t.cstr_date) : ''
        });
        if (status === 'TK_NotStart') { k.pct = 0; k.aStart = ''; }
        idMap.set(t.task_id, k); p.tasks.push(k);
      }
    };
    const walk = (pidw, lvl) => {
      for (const w of (kids.get(pidw) || [])) {
        p.tasks.push(KP.newTask(p, { uid: uid++, code: '', name: (w.wbs_name || w.wbs_short_name || 'WBS'), level: lvl, dur: 0 }));
        addTasks(w.wbs_id, lvl + 1);
        walk(w.wbs_id, lvl + 1);
      }
    };
    if (root) { addTasks(root.wbs_id, 1); walk(root.wbs_id, 1); }
    else { const ids = new Set(wbs.map(w => w.wbs_id)); for (const w of wbs) if (!ids.has(w.parent_wbs_id)) { p.tasks.push(KP.newTask(p, { uid: uid++, code: '', name: w.wbs_name, level: 1, dur: 0 })); addTasks(w.wbs_id, 2); walk(w.wbs_id, 2); } }
    for (const t of tasks) if (!idMap.has(t.task_id)) addTasks(t.wbs_id, 1); // orphans
    // remove empty WBS summaries (level n followed by not deeper)
    p.tasks = p.tasks.filter((t, i) => !(t.code === '' && t.dur === 0 && !(p.tasks[i + 1] && p.tasks[i + 1].level > t.level)));
    for (const r of (tables.TASKPRED || [])) {
      const s = idMap.get(r.task_id), pr = idMap.get(r.pred_task_id); if (!s || !pr) continue;
      s.preds.push({ uid: pr.uid, type: (r.pred_type || 'PR_FS').replace('PR_', ''), lag: Math.round((+r.lag_hr_cnt || 0) / hpd) });
    }
    // resources
    const rsrc = new Map();
    for (const r of (tables.RSRC || [])) { const rs = { uid: p.resources.length + 1, name: r.rsrc_name || r.rsrc_short_name, type: r.rsrc_type === 'RT_Mat' ? 'material' : 'labor', unit: '', max: 1, rate: 0 }; p.resources.push(rs); rsrc.set(r.rsrc_id, rs); }
    for (const a of (tables.TASKRSRC || [])) { const t = idMap.get(a.task_id), r = rsrc.get(a.rsrc_id); if (t && r) t.res.push({ r: r.uid, units: Math.round(((+a.target_qty_per_hr) || 1) * 100) / 100 }); }
    KP.normalizeLevels(p);
    return p;
  }

  // ---------- CSV ----------
  function toCSV(p) {
    KP.schedule(p);
    const wbs = KP.wbsNumbers(p);
    const q = v => { const s = String(v == null ? '' : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const rows = [['WBS', 'รหัส', 'ชื่องาน', 'ระดับ', 'ระยะเวลา(วัน)', 'คงเหลือ', '%', 'เริ่ม', 'เสร็จ', 'เริ่มช้าสุด', 'เสร็จช้าสุด', 'Total Float', 'Free Float', 'งานก่อนหน้า', 'วิกฤต', 'BL เริ่ม', 'BL เสร็จ', 'เริ่มจริง', 'เสร็จจริง', 'ผู้รับผิดชอบ', 'ต้นทุน']];
    for (const t of p.tasks) rows.push([wbs[t.uid], t.code, '  '.repeat(t.level - 1) + t.name, t.level, t._d, t._rem == null ? '' : t._rem, t.pct, KP.ds(t._es), KP.ds(t._ef), KP.ds(t._ls), KP.ds(t._lf), t._tf, t._ff, KP.predText(p, t), t._crit ? 'Y' : '', t.blStart, t.blFinish, t.aStart, t.aFinish, t.owner, t.cost]);
    return '﻿' + rows.map(r => r.map(q).join(',')).join('\r\n');
  }

  function toNative(p) {
    const clean = JSON.parse(JSON.stringify(p, (k, v) => (k[0] === '_' ? undefined : v)));
    return JSON.stringify(clean, null, 1);
  }
  function fromNative(text) {
    const p = JSON.parse(text);
    if (!p || !Array.isArray(p.tasks)) throw new Error('ไฟล์ .kenplan ไม่ถูกต้อง');
    const base = KP.newProject();
    const out = Object.assign(base, p);
    out.calendar = Object.assign(KP.newProject().calendar, p.calendar || {});
    out.settings = p.settings || {}; out.resources = p.resources || []; out.risks = p.risks || []; out.calendars = p.calendars || []; out.codes = p.codes || []; out.fields = p.fields || [];
    out.tasks = p.tasks.map(t => KP.newTask(out, t));
    return out;
  }

  const API = { toMSPDI, fromMSPDI, fromXER, toCSV, toNative, fromNative };
  G.KPIO = API;
  if (typeof module !== 'undefined') module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
