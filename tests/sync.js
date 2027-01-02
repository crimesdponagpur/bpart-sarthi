/* दोन उपकरणांची चाचणी: एका ठिकाणी केलेले काम Google Sheet मधून दुसरीकडे आपोआप येते; दोन्हीकडे बदल असेल तर विचारते. Sheet सेवेची नक्कल इथेच.
   save.js मधून आपोआप चालते. */
'use strict';
module.exports = async function (b, base, ok) {
  const DB = {}, calls = {}, reply = q => {
    calls[q.action] = (calls[q.action] || 0) + 1; const cur = DB[q.k];
    if (q.action === 'list') return { ok: 1, name: 'x', url: 'https://docs.google.com/x', items: Object.keys(DB).map(k => ({ key: k, hash: DB[k].hash, savedAt: DB[k].savedAt, n: DB[k].n })) };
    if (q.action === 'put') { if (cur && cur.hash !== q.base && cur.hash !== q.hash && !q.force) return { conflict: 1, hash: cur.hash, savedAt: cur.savedAt, n: cur.n }; DB[q.k] = { hash: q.hash, savedAt: q.savedAt, n: q.n, data: q.parts.join('') }; return { ok: 1, hash: q.hash }; }
    if (q.action === 'get') return cur ? { ok: 1, hash: cur.hash, savedAt: cur.savedAt, data: cur.data } : { err: 'नाही' };
    if (q.action === 'del') { delete DB[q.k]; return { ok: 1 }; } return { err: '?' };
  };
  const errs = [], W = ms => new Promise(r => setTimeout(r, ms)), ready = p => p.waitForFunction(() => typeof S !== 'undefined' && S.heads && S.heads.length, null, { timeout: 25000 });
  const dev = async () => {
    const c = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1200, height: 800 } });
  await c.addInitScript(() => { window.BPS_FULL = 1; }); // लपवलेला कोडही (रजिस्टर, MCR, Sheet) तपासत राहतो
    await c.route(u => u.hostname !== 'localhost', r => /script\.google\.com/.test(r.request().url()) ? r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(reply(JSON.parse(r.request().postData()))) }) : r.abort());
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept()); await p.goto(base); await ready(p); await W(600); return p;
  };
  const join = p => p.evaluate(() => { document.getElementById('shUrl').value = 'https://script.google.com/macros/s/x/exec#0123456789abcdef0123456789'; document.querySelector('[data-sh=join]').click(); }), until = async (p, f, a, t) => { for (let i = 0; i < (t || 60); i++) { if (await p.evaluate(f, a)) return true; await W(150); } return false; };
  const edit = (p, no, v) => p.evaluate(async ([no, v]) => { const r = S.records.filter(x => x.no === no)[0]; r.u.place = v; r.place = TEXT.u2k(v); await autoSaveNow(); await CLOG.idle(); }, [no, v]), push = p => p.evaluate(() => SHEET.flush());
  const place = ([no, v]) => S.records.some(x => x.no === no && x.u.place === v), wake = p => p.evaluate(() => { if (SHEET.sync) return SHEET.sync(); document.dispatchEvent(new Event('visibilitychange')); });
  const arc = (p, no) => p.evaluate(async no => (await ARC.get('2026-12')).records.filter(x => x.no === no)[0].u.place, no);
  const A = await dev(); await A.evaluate(async () => {
    const mk = no => { const u = { crime: no + '/2026 कलम 303(2) बीएनएस', place: 'जुने ठिकाण', occ: '05/12/2026 चे 10.00 वा.', filed: '05/12/2026 चे 14.00 वा.', party: 'नमुना फिर्यादी\nआरोपी अज्ञात', arrest: 'निरंक', stolen: 'निरंक', recovered: 'निरंक', invest: 'पोहवा नमुना', details: 'नमुना हकिकत' }, r = { id: 'z' + no, ps: 'bori', table: 'A', no: String(no), head: 'चोरी', u, hx: {} }; Object.keys(u).forEach(k => r[k] = TEXT.u2k(u[k])); return r; };
    S.month = '12/2026'; S.records = [901, 902, 903].map(mk); S.batch = CHECKS.batch(S.records); await autoSaveNow(); });
  await join(A); ok(await until(A, () => SHEET.info().on && !SHEET.info().n) && DB['2026-12'] && DB['2026-12'].n === 3, 'दोन उपकरणे: पहिल्याचे काम Sheet मध्ये');
  const B = await dev(); ok(await B.evaluate(() => !!document.getElementById('hmJoin')), 'दोन उपकरणे: रिकाम्या ॲपमध्ये "Google Sheet जोडा" दिसते'); await join(B); ok(await until(B, place, ['901', 'जुने ठिकाण']), 'दोन उपकरणे: जोडल्यावर दुसरीकडे महिना उघडतो');
  // दुसरीकडे महिना उघडा आहे, नुसते दाबले (बदल नाही); पहिल्यात बदल
  await B.evaluate(() => show('files')); await B.mouse.click(600, 700); await W(1600); await B.evaluate(() => show('home')); await W(300);
  await edit(A, '901', 'नवीन ठिकाण'); await push(A); await wake(B);
  ok(await until(B, place, ['901', 'नवीन ठिकाण']) && await arc(B, '901') === 'नवीन ठिकाण' && !await B.evaluate(() => Object.keys(JSON.parse(lsGet('bps_sheet_st')).conf).length), 'दोन उपकरणे: उघड्या महिन्यातही नवीन काम आपोआप येते');
  // ॲप बंद करून पुन्हा उघडल्यावर
  await edit(A, '902', 'दुसरे ठिकाण'); await push(A); await B.reload(); await ready(B); ok(await until(B, place, ['902', 'दुसरे ठिकाण']), 'दोन उपकरणे: पुन्हा उघडल्यावर नवीन काम येते');
  // जुन्या आवृत्तीत "दुसरीकडे बदलला" म्हणून अडकलेले उपकरण, तिथे स्वतःचा बदल नाही: आपोआप सुटते
  await B.evaluate(() => { const s = JSON.parse(lsGet('bps_sheet_st')); delete s.at; s.conf = { '2026-12': { at: 1, n: 3 } }; lsSet('bps_sheet_st', JSON.stringify(s)); }); await edit(A, '902', 'अडकलेले ठिकाण'); await push(A); await B.reload(); await ready(B);
  ok(await until(B, place, ['902', 'अडकलेले ठिकाण']) && await until(B, () => !Object.keys(JSON.parse(lsGet('bps_sheet_st')).conf).length && !document.getElementById('hmConf')), 'दोन उपकरणे: आधी अडकलेले उपकरण आपोआप सुटते');
  // उलट दिशेने
  await edit(B, '903', 'तिसरे ठिकाण'); await push(B); await wake(A); ok(await until(A, place, ['903', 'तिसरे ठिकाण']), 'दोन उपकरणे: दुसऱ्यातील बदल पहिल्यात');
  // लिहित असताना उघडे काम बदलत नाही
  await B.evaluate(() => { show('rules'); document.getElementById('moreSet').open = true; const i = document.createElement('input'); i.id = 'tmpI'; document.getElementById('v-rules').prepend(i); i.focus(); }); await edit(A, '901', 'चौथे ठिकाण'); await push(A); await wake(B); await W(900);
  const held = !await B.evaluate(place, ['901', 'चौथे ठिकाण']); await B.evaluate(() => { document.getElementById('tmpI').remove(); show('home'); }); await wake(B); ok(held && await until(B, place, ['901', 'चौथे ठिकाण']), 'दोन उपकरणे: लिहित असताना थांबते, नंतर येते');
  // दोन्हीकडे वेगळा बदल: काहीही न पुसता विचारते
  await edit(A, '901', 'अ ठिकाण'); await push(A); await edit(B, '902', 'ब ठिकाण'); await wake(B); await W(1200);
  const cf = await B.evaluate(() => ({ c: !!JSON.parse(lsGet('bps_sheet_st')).conf['2026-12'], h: !!document.querySelector('#hmConf [data-shc=get]') })); ok(cf.c && cf.h && await arc(B, '902') === 'ब ठिकाण' && JSON.parse(DB['2026-12'].data).records[0].u.place === 'अ ठिकाण', 'दोन उपकरणे: दोन्हीकडे बदल असेल तर मुख्यपानावर विचारते, काही पुसत नाही ' + JSON.stringify(cf));
  await B.evaluate(() => { const b = document.querySelector('#hmConf [data-shc=get]'); if (b) b.click(); }); await W(900); await ready(B); ok(await until(B, place, ['901', 'अ ठिकाण']), 'दोन उपकरणे: "Sheet ची" निवडल्यावर तीच प्रत');
  // शांत: बदल नसताना पुन्हा पुन्हा पाठवत / आणत नाही
  await W(500); await wake(A); await wake(B); await W(800); const c0 = [calls.put, calls.get].join(); for (let i = 0; i < 3; i++) { await A.mouse.click(600, 790); await B.mouse.click(600, 790); await W(1400); await wake(A); await wake(B); await push(A); await push(B); } ok([calls.put, calls.get].join() === c0, 'दोन उपकरणे: बदल नसताना काहीच पाठवत नाही ' + c0 + ' → ' + [calls.put, calls.get]);
  ok(!errs.length, 'दोन उपकरणे: पानात चूक नाही ' + errs.slice(0, 3)); await A.context().close(); await B.context().close();
};
