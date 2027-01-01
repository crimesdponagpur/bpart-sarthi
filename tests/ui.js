#!/usr/bin/env node
/* B Part screen चाचणी: खरे ॲप, नमुना माहिती (खरी नाही), फोन (m) आणि संगणक (d). GitHub वर प्रत्येक बदलावर आपोआप.
   हाताने: npm i --no-save playwright-core && PW_CHANNEL=chrome node tests/ui.js m */
'use strict';
const { chromium } = require('playwright-core'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), desk = process.argv[2] === 'd'; let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + (desk ? 'संगणक: ' : 'फोन: ') + t); };
const web = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; try { const f = path.join(ROOT, path.normalize(u)), b = fs.readFileSync(f); r.writeHead(200, { 'content-type': { '.js': 'text/javascript', '.html': 'text/html; charset=utf-8' }[path.extname(f)] || 'application/octet-stream' }); r.end(b); } catch (e) { r.writeHead(404); r.end(); } });
// 2025: ऑक्टो, नोव्हें; 2026: ऑग ते नोव्हें. बोरी क्र. 17 मुद्दाम सोडलेला, बेला क्र. 5 मुद्दाम दोनदा
async function seed() {
  const HA = S.heads.map(x => x.name || x), HH = ['चोरी', 'दुखापत', 'निष्काळजी', 'फसवणूक', 'घरफोडी', 'विनयभंग', '279|125', 'दंगा'].map(z => HA.find(h => new RegExp(z).test(h)) || HA[3]), K = ['303(2)', '115(2), 352', '106(1), 281', '318(4)', '331(4), 305', '74, 75', '281, 125(अ)', '189(2), 191(2)'], P2 = n => ('0' + n).slice(-2);
  for (const [y, ms] of [['2025', [10, 11]], ['2026', [8, 9, 10, 11]]]) {
    const at = { bela: 1, bori: 1, midc: 1 };
    for (const mo of ms) {
      const rs = []; Object.keys(at).forEach((ps, i) => {
        for (let k = 0; k < 9 + ((mo * 7 + i * 5 + +y) % 9); k++) { if (y === '2026' && ps === 'bori' && at[ps] === 17) at[ps]++; const no = at[ps]++, h = (k * 3 + i + mo) % 8, d = P2((k * 2) % 28 + 1) + '/' + P2(mo) + '/' + y; rs.push({ id: y + ps + mo + '_' + k, ps, table: '1', head: HH[h], no: String(no), u: { sr: String(k + 1), crime: no + '/' + y + ' कलम ' + K[h] + ' बीएनएस', place: 'नमुना चौक', occ: d + ' चे 10.30 वा.', filed: d + ' चे 14.20 वा.', party: 'नमुना फिर्यादी वय 35 वर्षे', arrest: k % 2 ? 'नाही' : 'अटक 1', stolen: 'निरंक', recovered: 'निरंक', invest: 'नमुना अधिकारी', details: 'नमुना हकिकत.' } }); }
        rs.push({ id: 'M' + y + ps + mo, ps, table: 'M', head: 'मर्ग', no: String(mo), u: { sr: '1', crime: mo + '/' + y + ' कलम 194 बीएनएसएस', place: 'नमुना', occ: '05/' + P2(mo) + '/' + y, filed: '05/' + P2(mo) + '/' + y, party: 'नमुना', deceased: 'नमुना वय 40', cause: 'आजारपण' } });
      });
      if (y === '2026' && mo === 11) rs.push(Object.assign({}, rs[2], { id: 'dup', no: '5', u: Object.assign({}, rs[2].u, { crime: '5/2026 कलम 303(2) बीएनएस' }) }));
      await ARC.put({ key: y + '-' + P2(mo), month: P2(mo) + '/' + y, savedAt: Date.now(), files: [], records: rs });
    }
  }
  await CLOG.idle();
}
(async () => {
  await new Promise(k => web.listen(0, k)); const b = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
  const c = await b.newContext(Object.assign({ serviceWorkers: 'block' }, desk ? { viewport: { width: 1366, height: 800 } } : { viewport: { width: 400, height: 860 }, isMobile: true, hasTouch: true }, process.env.SHOT ? { deviceScaleFactor: 2, colorScheme: process.env.DARK ? 'dark' : 'light' } : {})); await c.route(u => u.hostname !== 'localhost', r => r.abort());
  const q = await c.newPage(), errs = [], T = x => q.waitForTimeout(x || 400); q.on('pageerror', e => errs.push(e.message)); q.on('dialog', d => d.accept());
  const ready = () => q.waitForFunction(() => typeof S !== 'undefined' && S.heads && S.heads.length); await q.goto('http://localhost:' + web.address().port + '/'); await ready(); await q.evaluate(seed); await q.reload(); await ready(); await T(2000);
  const log = () => q.evaluate(async () => { await CLOG.idle(); return (await CLOG.all()).map(x => ({ n: x.n, op: x.op, nm: x.nm, back: x.back, un: x.un, c: x.c })); });
  for (const v of ['home', 'files', 'queue', 'review', 'ncrb', 'yearly', 'atro', 'marg', 'acci', 'reports', 'women', 'more', 'rules', 'fix', 'cmp', 'log']) { await q.evaluate(v => show(v), v); await T(450); const w = await q.evaluate(v => [document.documentElement.scrollWidth, innerWidth, document.getElementById('v-' + v).textContent.trim().length], v); ok(w[0] <= w[1] + 1 && w[2] > 20, v + ' पान'); }
  await q.evaluate(() => autoSaveNow()); await T(300); ok((await log()).every(x => x.op === 'n'), 'काहीही न बदलता बदलांची नोंद होत नाही');
  // कलम 285 नेहमी बीएनएस: PS ने मोवाका / मपोका टाइप केले तरी, आणि "मूळ परत" चालते
  const b5 = await q.evaluate(() => { const g = x => bns285('1/2026 ' + x).slice(7), mk = (no, a, o) => Object.assign({ id: 'z' + no, ps: 'bela', table: 'A', no, head: '', crime: TEXT.u2k(no + '/2026 कलम ' + a), u: { crime: no + '/2026 कलम ' + a } }, o), l = [mk('901', '285 मोवाका'), mk('902', '285 मपोका'), mk('903', '185 मोवाका'), mk('904', '285 मोवाका', { head: 'कलम 285 बीएनएस', rule: 'learned:x' })], keep = S.records; S.records = l; const n = fix285(l), again = fix285(l), h = l.map(r => r.u.crime + '|' + r.head + '|' + (r.acts || []).join()); S.records = keep; return JSON.stringify([n, again, h, g('कलम 285, 184 मोवाका'), g('कलम 281 बीएनएस सह कलम 285 मोवाका'), g('कलम 142 मपोका'), g('कलम 285 बीएनएस सह कलम 185 मोवाका')]); });
  ok(b5 === JSON.stringify([3, 0, ['901/2026 कलम 285 बीएनएस|कलम 285 बीएनएस|BNS', '902/2026 कलम 285 बीएनएस|कलम 285 बीएनएस|BNS', '903/2026 कलम 185 मोवाका||', '904/2026 कलम 285 बीएनएस|कलम 285 बीएनएस|BNS'], 'कलम 285 बीएनएस सह कलम 184 मोवाका', 'कलम 281 बीएनएस सह कलम 285 बीएनएस', 'कलम 142 मपोका', 'कलम 285 बीएनएस सह कलम 185 मोवाका']), 'कलम 285 नेहमी बीएनएस ' + b5);
  // चुकीचा टाइप झालेला क्रमांक (1005 च्या जागी 1105): मधले 90 क्रमांक "सुटले" म्हणायचे नाही, बटणाने दुरुस्ती, पुन्हा फाईल टाकली तरी टिकते
  await q.evaluate(() => {
    const mk = n => { const c = n + '/2026 कलम 303(2) बीएनएस'; return { id: 'o' + n, ps: 'bori', table: 'A', no: String(n), head: 'चोरी', secs: [], crime: c, u: { crime: c, filed: '05/12/2026', party: 'नमुना ' + n, place: 'नमुनागाव', details: 'नमुना ' + n } }; };
    window._k2 = [S.records, S.month, S.batch, S.lastMerge, S.qIds, S.qTotal, S.log, S.batchOk, saveDraftSoon]; saveDraftSoon = () => {}; window._mk = mk; S.records = [1001, 1002, 1003, 1004, 1105, 1006, 1007, 1008, 1010, 1011].map(mk); S.month = '12/2026'; S.batch = CHECKS.batch(S.records); show('queue');
  }); await T(400);
  const od = await q.evaluate(() => ({ g: S.batch.gaps.map(x => x.missing.join()), o: S.batch.odd.map(x => x.no + '>' + x.to), n: S.records.map(r => r.no).join(), c: contInfo().filter(x => x.ps === 'bori').map(x => x.miss.length).join() }));
  ok(od.g.join() === '1009' && od.o.join() === '1105>1005' && /1105/.test(od.n), 'चुकीचा क्रमांक: फक्त 1009 सुटलेला, 1105 साठी 1005 सुचवला, आपोआप बदल नाही ' + JSON.stringify(od));
  if (process.env.SHOT) await q.locator('#qBatch').screenshot({ path: process.env.SHOT + process.argv[2] + '.png' });
  await q.evaluate(() => document.querySelector('[data-oddfix=o1105]').click()); await T(400);
  ok(await q.evaluate(() => { const r = S.records.find(x => x.id === 'o1105'); return r.no === '1005' && /^1005\/2026/.test(r.u.crime) && r.no0 === '1105' && !S.batch.odd.length && document.documentElement.scrollWidth <= innerWidth; }), 'चुकीचा क्रमांक: बटणाने दुरुस्त');
  ok(await q.evaluate(() => { mergeRecords(S.records.map(r => _mk(r.no0 || r.no)), ['bori']); return S.records.length === 10 && S.records.filter(r => r.no === '1005').length === 1 && !S.records.some(r => r.no === '1105' || r.missing); }), 'चुकीचा क्रमांक: तीच फाईल पुन्हा टाकली तरी दुरुस्ती टिकते');
  await q.evaluate(() => { S.records = [1001, 1002, 1003, 1004, 1105, 1006, 1007, 1008, 1009, 1010].map(_mk); S.batch = CHECKS.batch(S.records); renderQueue(); document.querySelector('[data-oddok=o1105]').click(); }); await T(200);
  ok(await q.evaluate(() => { const r = !S.batch.odd.length && S.records.some(x => x.no === '1105') && !document.querySelector('[data-oddfix]'); clearTimeout(_dt); [S.records, S.month, S.batch, S.lastMerge, S.qIds, S.qTotal, S.log, S.batchOk, saveDraftSoon] = window._k2; S.arcDirty = false; return r; }), 'चुकीचा क्रमांक: "बरोबर आहे" दाबले की पुन्हा विचारत नाही');
  // तपासणीतून पो.स्टे. रायटरला WhatsApp: निवड, स्वतःची चूक, एक गुन्हा, पो.स्टे. वेगळे
  await q.evaluate(() => {
    window._keep = [S.records, S.month, S.batch, S.skipped, window.open]; window.open = u => { window._wa = decodeURIComponent(u); };
    const mk = (ps, no, a, o) => ({ id: 'w' + no, ps, table: 'A', no: '' + no, head: 'कलम 285 बीएनएस', rule: 's285', crime: TEXT.u2k(no + '/2026 कलम ' + a), hx: {}, u: Object.assign({ crime: no + '/2026 कलम ' + a, place: 'नमुना', occ: '01/12/2026', filed: '01/12/2026', party: '', arrest: '', stolen: '', invest: 'नमुना', details: '' }, o) });
    S.records = [mk('bela', 701, '285 मोवाका'), mk('bela', 702, '285 बीएनएस', { place: '' }), mk('bela', 704, '285 बीएनएस'), mk('bori', 801, '285 बीएनएस', { invest: '' })]; S.month = '12/2026'; S.skipped = []; fix285(S.records); S.batch = CHECKS.batch(S.records); lsSet('psnum_bela', '9000000000'); show('review');
  }); await T(500);
  await q.click('[data-pmo=bela]'); await T(200); const pt = () => q.evaluate(() => document.querySelector('.pmt').value), p1 = await pt();
  ok(/बेला/.test(p1) && /क्र\. 703 /.test(p1) && /"कलम 285 मोवाका" लिहिले आहे/.test(p1) && /702\/2026[^\n]*\n   - घटनास्थळ नाही/.test(p1) && !/801|704\/2026/.test(p1), 'WhatsApp: चुका, सुटलेला क्रमांक, फक्त त्याच पो.स्टे. चे');
  await q.evaluate(() => { show('files'); PSM.open('bela'); }); await T(500); ok(await q.evaluate(() => { const h = document.querySelector('.pmc h2').getBoundingClientRect(), e = document.elementFromPoint(h.left + 20, h.top + h.height / 2); return h.top >= 0 && !!e.closest('.pmc'); }), 'WhatsApp: फाईल पानावरून उघडल्यावर शीर्षक दिसते');
  await q.evaluate(() => show('review')); await T(300);
  await q.click('[data-pmx=w702]'); await T(200); ok(!/702\/2026/.test(await pt()), 'WhatsApp: खूण काढली की मुद्दा जातो');
  await q.evaluate(() => { document.querySelectorAll('#groups header[data-op="0"]').forEach(x => x.click()); document.querySelector('[data-pmone=w704]').click(); }); await q.fill('.pm1 textarea', 'आरोपीचे वय लिहा'); await q.click('[data-pmadd=w704]'); await T(200); ok(/704\/2026[^\n]*\n   - आरोपीचे वय लिहा/.test(await pt()), 'WhatsApp: स्वतः लिहिलेली चूक यादीत येते');
  await q.click('[data-pms=bela]'); await T(200); ok(await q.evaluate(() => /^https:\/\/wa\.me\/919000000000\?text=नमस्कार, पो\.स्टे\. बेला/.test(window._wa)), 'WhatsApp: बरोबर नंबर व संदेश');
  await q.evaluate(() => document.querySelector('[data-pmone=w704]').click()); await q.click('[data-pm1=w704]'); await T(200); ok(await q.evaluate(() => /704\/2026/.test(window._wa) && !/701|702/.test(window._wa) && document.documentElement.scrollWidth <= innerWidth), 'WhatsApp: फक्त एक गुन्हा, पान रुंदीत बसते');
  await q.evaluate(async () => { clearTimeout(_dt); [S.records, S.month, S.batch, S.skipped, window.open] = window._keep; S.arcDirty = false; lsDel('psnum_bela'); await ARC.del?.('2026-12'); show('home'); }); await T(400);
  // तपासणी: नंतर आलेला गुन्हाही आपल्या पो.स्टे. मध्ये; पो.स्टे. निहाय आकडे बरोबर
  const ord = await q.evaluate(async () => { const k0 = [S.records, S.month, S.batch, S.skipped], mk = (ps, no, t) => ({ id: 'o' + ps + no, ps, table: t || 'A', no: '' + no, head: t ? 'मर्ग' : 'मोटार वाहन कायदा 1988', rule: 'mva185', crime: TEXT.u2k(no + '/2026 कलम 185 मोवाका'), hx: {}, u: { crime: no + '/2026 कलम 185 मोवाका', place: 'नमुना', occ: '', filed: '', party: '', arrest: '', stolen: '', invest: '', details: '' } });
    const A = [mk('bela', 1), mk('bela', 9)].concat([...Array(20).keys()].map(i => mk('bori', 101 + i)), [mk('midc', 50), mk('bela', 3, 'M')]); S.records = A.slice(); S.month = '12/2026'; S.skipped = []; S.rvHead = ''; S.ps = ''; S.rvMax = {}; S.collapsed = {};
    S.records.push(mk('bela', 5)); S.batch = CHECKS.batch(S.records); show('review'); S.rvHead = 'मोटार वाहन कायदा 1988'; renderReview(); const no = () => [...document.querySelectorAll('#groups .item')].map(x => x.id.slice(4)), a = no().join(), h = [...document.querySelectorAll('#groups .pnh b,#groups .pssub span')].map(x => x.textContent).join();
    document.querySelector('[data-rvm]').click(); const n = no().length, v = [...document.querySelectorAll('#rvNav button')][0].textContent, w = document.documentElement.scrollWidth <= innerWidth;
    S.records = A.slice(); mergeRecords([mk('bela', 1), mk('bela', 9), mk('bela', 4), mk('bela', 3, 'M')], { bela: 1 }); const g = S.records.map(r => r.ps + r.no).join(); S.rvMax = {}; rvShow(S.records.find(r => r.no === '120')); renderReview(); const z = !!document.getElementById('it-obori120');
    clearTimeout(_dt); [S.records, S.month, S.batch, S.skipped] = k0; S.rvHead = ''; S.rvMax = {}; S.collapsed = {}; S.arcDirty = false; await ARC.del?.('2026-12'); show('home'); return { a, h, n, v, w, g, z }; });
  ok(/^bela1,bela5,bela9,bori101,.*bori115,midc50$/.test(ord.a) && ord.h === '3,20,1,3 गुन्हे,20 गुन्हे,1 गुन्हा' && ord.n === 24 && /25गुन्हे 24, मर्ग 1/.test(ord.v) && ord.w && /^bela1,bela4,bela9,bela3,bori101,.*bori120,midc50$/.test(ord.g) && ord.z, 'तपासणी पो.स्टे. निहाय ' + (ord.z ? ord.h : JSON.stringify(ord)));
  // मोवाका 185 दारूबंदी तक्त्यात लिहिला तरी मोटार वाहन हेड; दारूचे खरे गुन्हे तिथेच; हाताने निवडलेला हेड तसाच
  const mv = await q.evaluate(() => { const k = (c, t) => (ENG.classify({ table: t || 'D', crimeText: TEXT.u2k('12/2026 कलम ' + c), extraText: '' }).head || '').slice(0, 14), R = (no, c, o) => Object.assign({ id: 'm' + no, ps: 'midc', table: 'D', no: '' + no, head: 'महाराष्ट्र दारूबंदी कायदा', rule: 'table-daru', crime: TEXT.u2k(no + '/2026 कलम ' + c), hx: {}, u: { crime: no + '/2026 कलम ' + c, party: '', details: '' } }, o);
    const L = [R(1, '185 मोवाका'), R(2, '65(ई) मदाका'), R(3, '185 मोवाका', { manual: true })], n = fixMva(L); return [k('185 मोवाका'), k('185, 130 मोवाका'), k('185 मोटार वाहन कायदा'), k('185 मोवाका', 'A'), k('65(ई) मदाका'), k('65(ई) मोवाका'), k('85 मदाका सह कलम 185 मोवाका'), k('85 मदाका'), k('65(ई)'), n].concat(L.map(r => r.head.slice(0, 14))).join(); });
  const MV = 'मोटार वाहन काय', DB = 'महाराष्ट्र दार', g4 = (x, n) => Array(n).fill(x.slice(0, 14)); ok(mv === g4(MV, 4).concat(g4(DB, 5), 1, g4(MV, 1), g4(DB, 2)).join(), 'मोवाका कोणत्याही तक्त्यात ' + mv);
  // घरफोडी / चोरी / दुखापत तपशील: B Part मधूनच भरतो; आधी जतन झालेल्या नोंदीही; हाताने लिहिलेले / पुसलेले तसेच
  const hb = await q.evaluate(async () => { const k0 = [S.records, S.month, S.batch, S.skipped], U = TEXT.u2k, P2 = 'अबक नमुना वय 30 वर्ष रा- नमुनागाव ता- नमुना\nआरोपी\n1) कखग चाचणी वय 25 वर्ष रा- नमुनागाव\n2) चछज चाचणी वय 27 वर्ष रा- नमुनागाव', mk = (no, head, o, x) => { const u = Object.assign({ crime: no + '/2026 कलम 118(1) बीएनएस', place: 'नमुना', occ: '', filed: '10/12/2026', party: P2, arrest: '', stolen: '', recovered: '', invest: '', details: 'आरोपीने शिवीगाळ करून लाकडी दांडयाने मारले' }, o), r = { id: 'h' + no, ps: 'midc', table: 'A', no: '' + no, head, rule: 'hand', u }; Object.keys(u).forEach(k => { r[k] = U(u[k]); }); return Object.assign(r, x); };
    const E0 = () => ({ weapon: 'काठी', reason: '', cAge: '30', aAge: '25, 27', total: '2', arrested: '', relation: '', action: '', disposal: 'पोस्टे' }), D = 'दुखापत कलम 118(1) बीएनएस', N = 'सूचना पत्र आरोपी क- 1 ते 2 यांना दि- 14/12/2026 चे 18/04 वा- इस्त क्र- 66/2026 कलम 129 बीएनएसएस प्रमाणे';
    const L = [mk(1, D, { arrest: N }, { hx: E0(), hx0: E0() }), mk(2, D, { arrest: N }, { hx: Object.assign(E0(), { weapon: '', relation: 'ओळखीचे' }), hx0: E0() }), mk(3, D, { arrest: 'अटक सूचनापत्र होणे बाकी', details: 'आरोपीने मारले प्रतिबंधक - कलम 126 (1) 135(3) बीएनएन इस्तगाशा क्र- 97 ते 99' }),
      mk(4, D, {}), mk(5, 'चोरी', { arrest: 'आरोपी अटक दि 21-09-26 चे 14-34 वा' }, { hx: { desc: 'x', value: '5', recovered: '0', arrest: '0' } }), mk(6, 'चोरी', { party: 'अबक\nआरोपी\nअज्ञात' }), mk(7, 'घरफोडी रात्री', { arrest: 'अटक 31-10-26 चे 14-18 वा' }, { hx: { aa: '02' }, hx0: { aa: '00' } })];
    S.records = L; S.month = '12/2026'; S.skipped = []; S.batch = CHECKS.batch(L); show('hbt'); renderHbt(); const g = (i, k) => L[i].hx[k], f = ['arrested', 'action'].map(k => g(0, k)).concat(g(0, 'weapon'), g(0, 'reason'), g(0, 'relation'), g(1, 'weapon'), g(1, 'relation'), g(2, 'arrested'), g(2, 'action'), g(3, 'arrested') + g(3, 'action'), g(4, 'arrest'), g(5, 'arrest'), g(6, 'aa'));
    L[0].hx.action = ''; renderHbt(); f.push(g(0, 'action')); const seen = /सूचनापत्र-2/.test([...document.querySelectorAll('#hbtBody [data-k=arrested]')].map(x => x.value).join()), M = JSON.stringify(REPORT.hbtModel(L, '12/2026', S.fixes));
    clearTimeout(_dt); [S.records, S.month, S.batch, S.skipped] = k0; S.arcDirty = false; await ARC.del?.('2026-12'); show('home'); return { f: f.join('|'), seen: seen || ONE.on(), rep: /इस्त क्र\. 66\/2026 कलम 129 बीएनएसएस/.test(M) }; });
  ok(hb.seen && hb.rep && hb.f === 'सूचनापत्र-2, दि. 14/12/2026|इस्त क्र. 66/2026 कलम 129 बीएनएसएस|लाकडी दांडा|किरकोळ|एकाच गावातील||ओळखीचे|सूचनापत्र होणे बाकी|इस्त क्र. 97 ते 99/2026 कलम 126(1), 135(3) बीएनएसएस||अटक-2, दि. 21/09/26|0|02|', 'दुखापत / चोरी तपशील B Part मधून ' + JSON.stringify(hb));
  // मुख्यपान
  await q.evaluate(() => show('home')); await T(900); const raw = await q.evaluate(async () => (await ARC.all()).filter(m => m.key.slice(0, 4) === '2026').reduce((a, m) => a + m.records.filter(r => r.table !== 'M').length, 0)); ok(await q.evaluate(() => HOME.t.a) === raw, 'सन 2026 एकूण गुन्हे ' + raw + ' (मर्ग सोडून)'); ok(await q.evaluate(() => /आज काय करायचं/.test($('hmP').textContent)), 'आज काय करायचं');
  // स्क्रोल करताना मजकूर हलू नये (फोनच्या वरच्या कडेची जागा धरून)
  if (!desk) await (await c.newCDPSession(q)).send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 47, bottom: 34 } }).catch(() => {});
  for (const v of ['home', 'yearly', 'marg']) {
    await q.evaluate(v => show(v), v); await T(1200); const j = await q.evaluate(async v => {
      const e = [...document.querySelectorAll('#v-' + v + ' .card, #v-' + v + ' .rc')].filter(x => x.offsetParent && x.getBoundingClientRect().top > 300).pop(); if (!e) return ['काहीच नाही']; const o = [], fr = () => new Promise(requestAnimationFrame); let p = e.getBoundingClientRect().top + scrollY; const m = Math.min(260, document.documentElement.scrollHeight - innerHeight);
      for (const y of [...Array(53).keys()].map(i => i * 5).concat([...Array(53).keys()].map(i => 260 - i * 5))) { if (y > m) continue; scrollTo(0, y); await fr(); await fr(); const n = e.getBoundingClientRect().top + scrollY; if (Math.abs(n - p) > 1) o.push(y + ':' + Math.round(n - p)); p = n; } return o;
    }, v); ok(!j.length, v + ' स्क्रोल करताना हलत नाही ' + j.slice(0, 4).join(' '));
  }
  await q.evaluate(() => { show('home'); scrollTo(0, 500); show('yearly'); }); await T(900); ok(await q.evaluate(() => scrollY) === 0, 'नवीन पान वरून उघडते');
  // चुका
  await q.evaluate(() => FIX.open('')); await T(700); const f = await q.evaluate(() => $('fxB').textContent); ok(/गुन्हा क्र\. 17 B Part मध्ये नाहीत/.test(f), 'सुटलेला क्रमांक सापडतो'); ok(/हाच क्रमांक 2 नोंदींना/.test(f), 'दुहेरी क्रमांक सापडतो');
  await q.click('#fxB [data-fxw=bori]'); await T(200); ok(await q.evaluate(() => /पो\.स्टे\. बोरी|पो\.स्टे\. /.test($('fxT').value) && /17/.test($('fxT').value)), 'WhatsApp संदेश');
  await q.click('#fxB [data-fxo]'); await T(500); ok(await q.evaluate(() => $('edp').classList.contains('on')), 'यादीतून गुन्हा उघडतो'); await q.goBack(); await T(600); ok(await q.evaluate(() => !$('edp').classList.contains('on') && S.cur === 'fix'), 'back ने गुन्हा बंद, यादी तशीच');
  // तुलना
  await q.evaluate(() => show('cmp')); await T(700); const m = await q.evaluate(async () => { const n = async k => (await ARC.get(k)).records.filter(r => r.table !== 'M').length; return { t: document.querySelector('.cpk .card').textContent, a: await n('2026-11'), b: await n('2026-10'), c: await n('2025-11') }; }); ok(m.t.includes(String(m.a)) && m.t.includes('ऑक्टोबर ' + m.b) && m.t.includes('2025 ' + m.c), 'तुलना: ' + m.a + ' / ' + m.b + ' / ' + m.c);
  // MCR शी तपासणी: महिना आणि वर्ष. मुद्दाम फरक: बोरी क्र. 3 MCR मध्ये नाही, बेला क्र. 900 फक्त MCR मध्ये, एका गुन्ह्याचा हेड वेगळा, एकाचा महिना वेगळा
  await q.evaluate(async () => {
    const X = {}, all = (await ARC.all()).filter(m => m.key.slice(0, 4) === '2026');
    const E = (f, h, s) => ({ st: 'P', f, s, why: '', io: '', cs: '', det: 'N', ac: 0, h, h1: '', h2: '', h3: '', ar: '', nt: '', po: '' });
    const T = Object.keys(MCRX.HM.IPC).map(k => ['IPC ' + k + (MCRX.heads('IPC ' + k + ' X', '', 0, '').includes('चोरी') ? ' Theft' : ' Other'), k]), of = H => { for (const [h] of T) if (MCRX.heads(h, '', 0, '').includes(H)) return h; return ''; };
    all.forEach(m => m.records.forEach(r => { if (r.table === 'M' || r.id === 'dup') return; const d = r.u.filed.match(/(\d\d)\/(\d\d)\/(\d{4})/); X[r.ps + '|26|' + r.no] = E(d[3] + '-' + d[2] + '-' + d[1], of(r.head), r.u.crime.replace(/^\S+ कलम /, '')); }));
    const nov = all.find(m => m.key === '2026-11').records.filter(r => r.table !== 'M' && r.id !== 'dup'), k = (ps, i) => ps + '|26|' + nov.filter(r => r.ps === ps)[i].no;
    delete X[k('bori', 1)]; X['bela|26|900'] = E('2026-11-20', of('चोरी'), '303(2)'); X[k('midc', 0)].h = X[k('midc', 0)].h === of('चोरी') ? of(nov.find(r => r.head !== 'चोरी' && of(r.head)).head) : of('चोरी'); X[k('bela', 2)].f = '2026-10-30';
    localStorage.setItem('bps_nip', JSON.stringify({ e: {}, m: { MCR: { n: 'x', at: 1 } }, x: MCRX.pack(X, Date.now(), 0, 0) }));
  });
  await q.reload(); await ready(); await T(1500); await q.evaluate(() => show('mcr')); await T(1200);
  const mc = await q.evaluate(() => {
    const bad = [], inv = (n, z) => Object.keys(z.h).forEach(H => { const b = z.w.filter(w => w.bh === H).length, m = z.w.filter(w => w.mh === H).length; if (z.h[H][0] - z.h[H][1] !== b - m) bad.push(n + ' ' + H); });
    const y = NIP.cmpW('', '2026'), S0 = [0, 0]; inv('वर्ष', y); ['08', '09', '10', '11'].forEach(m => { const z = NIP.cmpW('2026-' + m), P = [0, 0]; inv(m, z); ['bela', 'bori', 'midc'].forEach(p => { const e = NIP.cmpW('2026-' + m, '', p); inv(m + p, e); P[0] += e.tot[0]; P[1] += e.tot[1]; }); if (P + '' !== z.tot + '') bad.push(m + ' पो.स्टे. बेरीज'); S0[0] += z.tot[0]; S0[1] += z.tot[1]; }); if (S0 + '' !== y.tot + '') bad.push('महिन्यांची बेरीज');
    const z = NIP.cmpW('2026-11'), c = t => z.w.filter(w => w.t === t).length; return { bad, c: ['bp', 'mc', 'mv', 'du', 'hd'].map(c) + '', w: document.documentElement.scrollWidth <= innerWidth + 1 };
  });
  ok(!mc.bad.length, 'MCR तपासणी: प्रत्येक फरकाचे कारण आहे, महिने आणि पो.स्टे. ची बेरीज जुळते ' + mc.bad.join(', ')); ok(mc.c === '1,1,1,1,1', 'MCR तपासणी: मुद्दाम केलेले पाचही फरक सापडतात ' + mc.c); ok(mc.w, 'MCR तपासणी रुंदीत बसते');
  await q.click('#mcrCmp [data-mcm=""]'); await T(200); await q.click('#mcrCmp [data-mcg="2026-10"]'); await T(200); ok(await q.evaluate(() => $('mcSel').value === '2026-10'), 'वर्षातून महिना उघडतो');
  await q.click('#mcrCmp [data-mch]'); await q.click('#mcrCmp .mcx:not([hidden]) [data-mco]'); await T(600); ok(await q.evaluate(() => $('edp').classList.contains('on')), 'हेडमधील फरकातून गुन्हा उघडतो'); await q.goBack(); await T(600);
  if (process.env.SHOT) { for (const [n, k] of [['mo', '2026-11'], ['yr', '']]) { await q.evaluate(k => { NIP.cmpW(k, '2026'); document.activeElement.blur(); scrollTo(0, 0); }, k); if (k) await q.evaluate(() => document.querySelector('#mcrCmp [data-mch]').click()); await T(300); await q.screenshot({ path: process.env.SHOT + (desk ? 'd_' : 'm_') + n + '.png', fullPage: true }); } }
  // बदल, नोंद, परत
  const get = () => q.evaluate(async () => { const r = Object.assign({}, (await ARC.get('2026-09')).records[3]); delete r.edAt; return JSON.stringify(Object.keys(r).sort().map(k => [k, r[k]])); });
  await q.evaluate(async () => { const m = await EDIT.month('2026-09'); await EDIT.store(m, m.records); }); const r0 = await get();
  await q.evaluate(async () => { const m = await EDIT.month('2026-09'), r = m.records[3]; r.u.place = 'नवीन ठिकाण'; r.head = 'चोरी' === r.head ? S.heads[5].name || S.heads[5] : 'चोरी'; await EDIT.store(m, m.records); }); let l = await log(), e = l[l.length - 1]; ok(e.op === 'e' && e.nm.includes('घटनास्थळ') && e.nm.includes('हेड'), 'बदल नोंदला');
  await q.evaluate(() => show('log')); await T(500); await q.click('#clB [data-clu]'); await T(1000); ok(await get() === r0, 'परत फिरवल्यावर तंतोतंत आधीसारखा'); l = await log(); ok(l.some(x => x.un) && l[l.length - 1].back === 1, 'परत फिरवल्याचीही नोंद');
  await q.evaluate(async () => { for (const t of ['एक', 'दोन']) { const m = await EDIT.month('2026-09'); m.records[5].u.place = t; await EDIT.store(m, m.records); } }); l = await log(); ok(await q.evaluate(n => CLOG.undo(n).then(() => false, x => /पुन्हा बदल/.test(x.message)), l[l.length - 2].n), 'नंतरच्या बदलावर जुने लिहित नाही');
  const n0 = await q.evaluate(async () => { const m = await EDIT.month('2026-08'), n = m.records.length; m.records.splice(2, 1); await EDIT.store(m, m.records); return n; }); l = await log(); await q.evaluate(n => CLOG.undo(n), l[l.length - 1].n); ok(await q.evaluate(async () => (await ARC.get('2026-08')).records.length) === n0, 'काढलेली नोंद परत येते');
  // अडचण नोंदलेली असतानाही सेटिंग उघडते
  await q.evaluate(() => { errLog(new Error('test')); show('rules'); }); await T(300); ok(await q.evaluate(() => /test/.test($('errTx').textContent)), 'सेटिंगमध्ये शेवटची अडचण दिसते');
  ok(!errs.length, 'पानात चूक नाही ' + errs.slice(0, 3).join(' | ')); await b.close(); web.close(); console.log(bad ? '\n✗ ' + bad + ' चाचण्या चुकल्या' : '\n✓ सर्व screen चाचण्या बरोबर'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✗ ' + (e.stack || e).slice(0, 800)); process.exit(1); });
