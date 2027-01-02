#!/usr/bin/env node
/* B Part जतन चाचणी: फाईल टाकणे, नवीन नोंद, दुरुस्ती, निपटारा, बॅकअप प्रत्यक्ष करून माहिती खरोखर जतन झाली का. फोनवर खरा स्पर्श.
   हाताने: PW_CHANNEL=chrome node tests/save.js m */
'use strict';
const { chromium } = require('playwright-core'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), desk = process.argv[2] === 'd'; let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + (desk ? 'संगणक: ' : 'फोन: ') + t); };
const web = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; try { const f = path.join(ROOT, path.normalize(u)), b = fs.readFileSync(f); r.writeHead(200, { 'content-type': { '.js': 'text/javascript', '.html': 'text/html; charset=utf-8' }[path.extname(f)] || 'application/octet-stream' }); r.end(b); } catch (e) { r.writeHead(404); r.end(); } });
(async () => {
  await new Promise(k => web.listen(0, k)); const b = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const c = await b.newContext(Object.assign({ serviceWorkers: 'block' }, desk ? { viewport: { width: 1366, height: 800 } } : { viewport: { width: 400, height: 780 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36' })); await c.route(u => u.hostname !== 'localhost', r => r.abort());
  await c.addInitScript(() => { window.BPS_FULL = 1; }); // लपवलेला कोडही (रजिस्टर, MCR, Sheet) तपासत राहतो
  const q = await c.newPage(), errs = [], T = x => q.waitForTimeout(x || 400); q.setDefaultTimeout(5000); q.on('pageerror', e => errs.push(e.message)); q.on('dialog', d => d.accept());
  const ready = () => q.waitForFunction(() => typeof S !== 'undefined' && S.heads && S.heads.length, null, { timeout: 25000 }), press = async s => { const l = typeof s === 'string' ? q.locator(s).filter({ visible: true }).first() : s; await l.scrollIntoViewIfNeeded(); await (desk ? l.click() : l.tap()); };
  const step = async (t, f) => { const e0 = errs.length; let r; try { r = await f(); } catch (e) { r = 'चूक: ' + e.message.replace(/\s+/g, ' ').slice(0, 500); } ok(r === true && errs.length === e0, t + (r === true ? '' : ' | ' + JSON.stringify(r)) + ' ' + errs.slice(e0).join()); };
  await q.goto('http://localhost:' + web.address().port + '/'); await ready(); await T(1200);

  // 1. पो.स्टे. ची Word फाईल टाकणे (Kruti Dev): वाचते, मोजते, आपोआप जतन होते
  const docx = await q.evaluate(() => {
    const A = (n, k, d, x) => [String(n % 100), n + '/' + (x || 2026) + ' कलम ' + k, 'नमुना चौक', d + ' चे 10.30 वा.', d + ' चे 14.20 वा.', 'नमुना फिर्यादी वय 35 वर्षे पु, आरोपी अज्ञात', 'निरंक', 'मोबाईल किंमत 9000 रु', 'निरंक', 'पोउपनि नमुना', 'नमुना हकिकत.'], B = (...a) => { const r = A(...a); r.splice(7, 2); return r; };
    return ['bori', 'bela', 'midc'].map((p, i) => { const f = psTemplateDocx(p, '11/2026', { A: [A(101 + i * 100, '303(2) बीएनएस', '02/11/2026'), A(102 + i * 100, '331(4), 305 बीएनएस', '05/11/2026')], B: [B(103 + i * 100, '118(1) बीएनएस', '07/11/2026', i ? 2026 : 226), B(104 + i * 100, '281, 125(अ) बीएनएस', i ? '09/11/2026' : '09/11/21026')], D: [B(105 + i * 100, '65(ई) मदाका', '11/11/2026')], M: [['1', 7 + i + '/2026 कलम 194 बीएनएसएस', 'नमुना', '03/11/2026 चे 08.00 वा.', '03/11/2026 चे 11.00 वा.', 'नमुना खबर', 'नमुना मृतक वय 40', 'पोहवा नमुना', 'आजारपण']] }); return { name: 'PS ' + { bori: 'BORI', bela: 'BELA', midc: 'MIDC' }[p] + ' B PART 11-2026.docx', b64: f.b64 }; });
  });
  await q.evaluate(() => show('files')); await T(300);
  await step('तीन Word फाईली एकदम', async () => {
    await q.setInputFiles('#fileIn', docx.map(f => ({ name: f.name, mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: Buffer.from(f.b64, 'base64') }))); await q.waitForFunction(() => S.records.length >= 18, null, { timeout: 15000 }); await T(1500);
    const r = await q.evaluate(async () => { await autoSaveNow(); const a = await ARC.get('2026-11'); return { n: S.records.length, m: S.month, arc: a && a.records.length, no: S.records.filter(x => x.ps === 'bori' && x.table !== 'M').map(x => x.no).join(), un: S.records.filter(x => x.table !== 'M' && !x.head).map(x => x.u.crime) }; });
    return r.n === 18 && r.m === '11/2026' && r.arc === 18 && r.no === '101,102,103,104,105' && !r.un.length || r;
  });
  await step('WhatsApp मध्ये चुकीचे वर्ष आणि तारीख फाईलमध्ये लिहिली तशीच', async () => { await q.evaluate(() => PSM.open('bori')); await T(500); const t = await q.evaluate(() => [...document.querySelectorAll('.pmt')].map(x => x.value).join('\n')); return /वर्ष "226" लिहिले आहे, 2026 हवे/.test(t) && /09\/11\/21026/.test(t) || t; });
  await step('पुन्हा उघडल्यावर काम तसेच', async () => { await q.reload(); await ready(); await T(1800); const r = await q.evaluate(() => [S.records.length, S.month]); return r.join() === '18,11/2026' || r; });
  // 2. नवीन गुन्हा आणि मर्ग हाताने
  for (const [v, k, cr] of [['yearly', 'A', '106/2026 कलम 303(2) बीएनएस'], ['marg', 'M', '8/2026 कलम 194 बीएनएसएस']]) await step('नवीन ' + (k === 'M' ? 'मर्ग' : 'गुन्हा') + ' जतन', async () => {
    await q.evaluate(v => show(v), v); await T(900); await press('[data-ednew="' + k + '"]'); await T(400); await q.selectOption('#edPs', 'bori'); if (await q.locator('#edMo option[value="2026-11"]').count()) await q.selectOption('#edMo', '2026-11');
    for (const x of await q.locator('#edC textarea').all()) { const f = await x.getAttribute('data-edk'); await x.fill(f === 'crime' ? cr : /occ|filed/.test(f) ? '15/11/2026 चे 10.00 वा.' : 'नमुना'); } await T(300);
    if (k === 'A' && await q.locator('#edHd').count() && !await q.inputValue('#edHd')) await q.selectOption('#edHd', { index: 2 });
    await press('#edSave'); await T(1200); const r = await q.evaluate(async ([k, n]) => { const a = (await ARC.get('2026-11')).records.filter(r => r.ps === 'bori' && (r.table === 'M') === (k === 'M') && r.no === n); return [a.length, a[0] && a[0].head, document.getElementById('edp').classList.contains('on')]; }, [k, cr.split('/')[0]]); return r[0] === 1 && !!r[1] && !r[2] || r;
  });
  // 3. दुरुस्ती: गुन्हा उघडून ठिकाण बदल
  await step('गुन्ह्याची दुरुस्ती जतन', async () => {
    await q.evaluate(() => show('yearly')); await T(900); await press('.rc[data-edopen]'); await T(500); const F = await q.evaluate(() => [...document.querySelectorAll('#edC [data-edf],#edC [data-ed1],#edC button')].map(b => b.outerHTML.slice(0, 110)));
    const p = q.locator('#edC [data-edf="place"]').filter({ visible: true }).first(); if (!await p.count()) return F.slice(0, 14); await press(p); await T(300); await q.fill('#edFi', 'बदललेले ठिकाण'); await press(q.locator('#edC button', { hasText: 'जतन' }).filter({ visible: true }).first()); await T(1200);
    return await q.evaluate(async () => (await ARC.get('2026-11')).records.filter(r => r.u.place === 'बदललेले ठिकाण').length === 1);
  });
  // 4. बॅकअप फाईल घेणे आणि परत आणणे
  await step('बॅकअप घेणे व परत आणणे', async () => {
    await q.evaluate(() => { lsSet('psnum_bori', '9000000001'); }); const f = await q.evaluate(async () => { let g = null; const o = showFile; window.showFile = function (b, f) { g = f; return o.apply(this, arguments); }; show('rules'); makeBackup(); for (let i = 0; i < 30 && !g; i++) await new Promise(r => setTimeout(r, 100)); return g; }); if (!f) return 'फाईल नाही';
    await q.evaluate(() => { lsDel('psnum_bori'); S.heads = []; }); await q.setInputFiles('#bkIn', { name: f.name, mimeType: 'application/json', buffer: Buffer.from(f.b64, 'base64') }); await T(1200); return await q.evaluate(() => lsGet('psnum_bori') === '9000000001' && S.heads.length > 20 || [lsGet('psnum_bori'), S.heads.length]);
  });
  await step('संग्रह फाईल घेणे व परत आणणे', async () => {
    const f = await q.evaluate(async () => { let g = null; const o = showFile; window.showFile = function (b, f) { g = f; return o.apply(this, arguments); }; document.getElementById('arcExp').click(); for (let i = 0; i < 40 && !g; i++) await new Promise(r => setTimeout(r, 100)); return g; }); if (!f) return 'फाईल नाही';
    await q.evaluate(async () => { S.records = []; await ARC.del('2026-11'); }); await q.setInputFiles('#bkIn', { name: f.name, mimeType: 'application/json', buffer: Buffer.from(f.b64, 'base64') }); await T(2000); return await q.evaluate(async () => { const a = await ARC.get('2026-11'); return !!a && a.records.length === 20 || (a ? a.records.length : 'नाही'); });
  });
  // 5. चुकीची फाईल, मग PS ने दुरुस्त केलेली फाईल: जुन्या चुका राहायला नकोत; न सुधारलेली फाईल पुन्हा आली तर दुरुस्ती तशीच. तिन्ही PS
  const mk = (p, fixed, no) => q.evaluate(([p, fixed, no]) => {
    const A = (n, k, pl, det) => [String(n % 100), n + '/2026 कलम ' + k, pl, '05/10/2026 चे 10.30 वा.', '05/10/2026 चे 14.20 वा.', 'नमुना फिर्यादी वय 35 वर्षे पु, आरोपी अज्ञात', 'निरंक', 'निरंक', 'निरंक', 'पोहवा नमुना', det];
    const f = psTemplateDocx(p, '10/2026', { A: [A(no, fixed ? '285 बीएनएस' : '285 मोवाका', 'नमुना चौक', 'नमुना हकिकत एक'), A(no + 1, fixed ? '65(इ) मदाका' : '65(इ) मपोका', fixed ? 'नमुना  चौक.' : 'नमुना चौक', fixed ? 'नमुना हकिकत, दोन' : 'नमुना हकिकत दोन'), A(no + 2, '303(2) बीएनएस', fixed ? 'नवीन नगर' : 'जुने नगर', 'नमुना हकिकत तीन')].concat(fixed ? [A(no + 3, '281 बीएनएस', 'नमुना चौक', 'नमुना हकिकत चार')] : []) }); return f;
  }, [p, fixed, no]);
  const put = async (p, f) => { await q.evaluate(() => show('files')); await T(300); await q.setInputFiles('input[data-slot="' + p + '"]', { name: f.name, mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: Buffer.from(f.b64, 'base64') }); await T(900); if (await q.locator('#goNow').filter({ visible: true }).count()) await press('#goNow'); await T(1300); };
  const st = p => q.evaluate(p => { const R = S.records.filter(r => r.ps === p); PSM.open(p); const t = [...document.querySelectorAll('.pmi')].map(e => e.innerText).join(' '); return { n: R.length, old: /285|65\(इ\)/.test(t), look: R.filter(needsLook).length, chg: R.filter(r => r.chg || r.isNew).map(r => r.no).join(), c: R.slice(0, 2).map(r => r.u.crime.replace(/^\S+ कलम /, '')).join('|') }; }, p);
  await q.evaluate(async () => { await autoSaveNow(); clearWork(); });
  for (const [p, no] of [['bela', 501], ['bori', 601], ['midc', 701]]) await step('दुरुस्त फाईल टाकल्यावर जुन्या चुका निघतात: ' + p, async () => {
    const bad = await mk(p, 0, no), good = await mk(p, 1, no), L = [];
    await put(p, bad); L.push(await st(p)); await put(p, bad); L.push(await st(p)); await put(p, good); L.push(await st(p)); await put(p, good); L.push(await st(p));
    const C = '285 बीएनएस|65(इ) मदाका', k = (x, n, o, c) => x.n === n && x.old === o && x.chg === c && x.c === C;
    return k(L[0], 3, true, '') && k(L[1], 3, true, '') && k(L[2], 4, false, (no + 2) + ',' + (no + 3)) && L[2].look === L[0].look && k(L[3], 4, false, '') || L;
  });
  await step('PS ने क्रमांक सुधारला (1169 → 1069) तर गुन्हा एकदाच; फक्त फॉन्ट / जागा बदलली तर बदल नाही', async () => q.evaluate(() => {
    const keep = [S.records, S.month, S.batch], mk = (no, x) => { const u = Object.assign({ crime: no + '/2026 कलम 281 बीएनएस', place: 'नमुना चौक', occ: '', filed: '05/10/2026 चे 14.' + (10 + no % 50) + ' वा.', party: 'नमुना फिर्यादी ' + no % 100 + '\nआरोपी अज्ञात', invest: 'पोहवा नमुना', details: 'हकिकत' }, x), r = { id: 'q' + no, ps: 'bori', table: 'A', no: String(no), head: '', u, hx: {} }; Object.keys(u).forEach(k => r[k] = TEXT.u2k(u[k])); return r; };
    S.month = '10/2026'; const o = [1065, 1066, 1067, 1068, 1169, 1070].map(n => mk(n)); o[0].details = 'ekslk dz \u0001MH-32 – Q2529 \u0002fg'; o[0].u.details = 'मोसा क्र MH-32 – Q2529 हि'; S.records = o; S.batch = CHECKS.batch(o);
    const n = [1065, 1066, 1067, 1068, 1069, 1070].map(i => mk(i, i === 1069 ? { filed: o[4].u.filed } : {})); n[0].details = 'ekslk  dz MH-32 - Q2529 fg'; n[0].u.details = 'मोसा क्र डभ्-32 - फ2529 हि'; mergeRecords(n, { bori: 1 }); S.batch = CHECKS.batch(S.records);
    const r = [S.records.map(r => r.no).join(), S.batch.odd.length, S.records.filter(r => r.missing || r.isNew).length, S.records.filter(r => r.chg).map(r => r.no).join(), S.records[0].u.details]; S.records.push(Object.assign(mk(1169), { id: 'qq', missing: true })); mergeRecords([1065, 1066, 1067, 1068, 1069, 1070].map(i => mk(i, i === 1069 ? { filed: o[4].u.filed } : {})), { bori: 1 }); r.push(S.records.map(r => r.no).join()); [S.records, S.month, S.batch] = keep; return r.join('|') === '1065,1066,1067,1068,1069,1070|0|0|1069|मोसा क्र MH-32 – Q2529 हि|1065,1066,1067,1068,1069,1070' || r;
  }));
  await step('तोच महिना पुन्हा नव्याने: जुने पहिल्या फाईलपर्यंत जतन, मग फक्त नवीन, आणि परत आणता येते', async () => {
    const n = () => q.evaluate(async () => { const a = await ARC.get('2026-10'); return [S.records.length, a ? a.records.length : 0, S.month]; }), L = [];
    await q.evaluate(() => show('files')); await T(300); await press('[data-fresh="go"]'); await T(900); L.push(await n());
    await put('bela', await mk('bela', 1, 501)); L.push(await n()); await put('bori', await mk('bori', 1, 601)); L.push(await n());
    await q.reload(); await ready(); await T(1500); await q.evaluate(() => show('files')); await T(500); await press('[data-fresh="back"]'); await T(1800); L.push(await n());
    await q.evaluate(() => show('files')); await T(300); await press('[data-fresh="go"]'); await T(700); await press('[data-fresh="stop"]'); await T(1500); L.push(await n());
    return L.map(x => x.join()).join(' ') === '0,12,10/2026 4,4,10/2026 8,8,10/2026 12,12,10/2026 12,12,10/2026' || L;
  });
  if (desk) await require('./sync.js')(b, 'http://localhost:' + web.address().port + '/', ok);
  ok(!errs.length, 'पानात चूक नाही ' + errs.slice(0, 3)); await b.close(); web.close(); console.log(bad ? '\n✗ ' + bad + ' चुका' : '\nसर्व बरोबर'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✗ ' + (e.stack || e).slice(0, 800)); process.exit(1); });
