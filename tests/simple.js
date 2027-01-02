#!/usr/bin/env node
/* साधे ॲप: फाईल -> तपासणी, हेड -> सर्व अहवाल. रजिस्टर, MCR, Sheet दिसत नाही. नमुना माहिती.  node tests/simple.js m | d */
'use strict';
const { chromium } = require('playwright-core'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), desk = process.argv[2] === 'd'; let bad = 0;
const ok = (r, t) => { if (r !== true) bad++; console.log((r === true ? '✓ ' : '✗ ') + (desk ? 'संगणक: ' : 'फोन: ') + t + (r === true ? '' : ' ' + JSON.stringify(r))); };
const web = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; try { const f = path.join(ROOT, path.normalize(u)), b = fs.readFileSync(f); r.writeHead(200, { 'content-type': { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript' }[path.extname(f)] || 'application/octet-stream' }); r.end(b); } catch (e) { r.writeHead(404); r.end(); } });
(async () => {
  await new Promise(k => web.listen(0, k));
  const b = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const c = await b.newContext(Object.assign({ serviceWorkers: 'block', acceptDownloads: true }, desk ? { viewport: { width: 1366, height: 800 } } : { viewport: { width: 400, height: 780 }, isMobile: true, hasTouch: true }));
  await c.addInitScript(d => { if (!d) { navigator.canShare = () => true; navigator.share = async x => { window.SHARED = x.files.map(f => [f.name, f.size]); }; } localStorage.setItem('bps_sheet_test', 'x'); }, desk);
  const q = await c.newPage(), errs = [], out = [], dl = [], T = x => q.waitForTimeout(x || 400); q.setDefaultTimeout(8000);
  q.on('pageerror', e => errs.push(e.message)); q.on('dialog', d => d.accept()); q.on('download', d => dl.push(d.suggestedFilename())); q.on('request', r => { if (!/^(http:\/\/localhost|data:|blob:)/.test(r.url())) out.push(r.url()); });
  await q.goto('http://localhost:' + web.address().port + '/'); await q.waitForFunction(() => typeof S !== 'undefined' && S.heads && S.heads.length, null, { timeout: 25000 }); await T(3500);
  const vis = s => q.locator(s).filter({ visible: true }).count();
  ok(await q.evaluate(() => [...document.querySelectorAll('nav.tabs button, #bnav button')].filter(e => e.offsetParent).map(e => e.dataset.v || e.dataset.b).filter(v => /^(reg|mcr|more)$/.test(v)).length === 0), 'मेनूत रजिस्टर आणि MCR नाही');
  ok(await q.evaluate(() => { const o = []; for (const v of ['mcr', 'mcrh', 'reg', 'yearly', 'atro', 'marg', 'acci', 'ncrb', 'cmp', 'fix', 'log']) { show(v); if (S.cur !== 'files') o.push(v); } return o.length ? o : true; }), 'बंद पाने उघडत नाहीत');
  const docx = await q.evaluate(() => ['bori', 'bela', 'midc'].map((p, i) => { const A = (n, k, d) => [String(n % 100), n + '/2026 कलम ' + k, 'नमुना चौक', d + ' चे 10.30 वा.', d + ' चे 14.20 वा.', 'नमुना फिर्यादी वय 35 वर्षे रा. नमुना', '', '', '', 'नमुना अधिकारी', 'नमुना हकिकत']; const f = psTemplateDocx(p, '11/2026', { A: [A(101 + i * 100, '303(2) बीएनएस', '02/11/2026'), A(102 + i * 100, '331(4), 305 बीएनएस', '05/11/2026')] }); return { name: f.name, b64: f.b64 }; }));
  ok(await q.evaluate(() => [...document.querySelectorAll(innerWidth < 1024 ? '#bnav button' : 'nav.tabs button')].filter(e => e.offsetParent).map(e => e.innerText.replace(/\s+/g, ' ').trim()).join('|')) === (desk ? '1 फाईल टाका|2 तपासणी|3 मासिक अहवाल|सेटिंग' : '1 फाईल टाका|2 तपासणी|3 अहवाल|सेटिंग') || await q.evaluate(() => document.getElementById('tabs').innerText), 'तीनच पायऱ्या आणि सेटिंग');
  await q.setInputFiles('#fileIn', docx.map(f => ({ name: f.name, mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: Buffer.from(f.b64, 'base64') })));
  await q.waitForFunction(() => S.records.length >= 6, null, { timeout: 30000 }); await T(1500);
  const r = await q.evaluate(() => ({ n: S.records.length, h: S.records.every(x => x.table === 'M' || x.head), c: S.cur }));
  ok(r.n === 6 && r.h || r, 'तिन्ही फाईल वाचल्या, हेड आपोआप');
  await q.evaluate(() => show('files')); await q.locator('#smN button').click(); await T(); ok(await q.evaluate(() => S.cur) === 'queue', 'पुढे: तपासणी');
  await q.goBack(); await T(500); ok(await q.evaluate(() => S.cur) === 'files', 'मागे बटण फाईल पानावर आणते');
  const hd = await q.evaluate(async () => { const x = S.records.find(r => r.table !== 'M'), h = S.heads.map(z => z.name || z).find(z => z !== x.head); show('review'); await new Promise(k => setTimeout(k, 500)); const e = [...document.querySelectorAll('#v-review select')].filter(s => [...s.options].some(o => o.value === h || o.text === h)); return { sel: e.length }; });
  ok(hd.sel > 0 || hd, 'हेड बदलता येतो');
  await q.evaluate(() => { PRE.gate = (k, f) => f(); show('reports'); }); await T(600);
  ok(await vis('#dlMcr') + await vis('#shCard') === 0, 'अहवालात MCR चा पर्याय नाही');
  await q.click('#smGo'); await q.waitForFunction(() => /अहवाल तयार/.test(document.getElementById('smR').textContent), null, { timeout: 60000 }); await T(6000);
  const nm = await q.evaluate(() => [...document.querySelectorAll('#smR a[download]')].map(a => a.download)), want = await q.evaluate(() => document.querySelectorAll('#smR a[download]').length);
  ok(nm.length >= 4 && new Set(nm).size === nm.length || nm, 'सर्व अहवाल तयार, नावे वेगळी (' + want + ')');
  if (desk) ok(dl.length === nm.length || dl, 'सर्व फाईल्स डाउनलोड'); else { await q.click('#smS'); await T(); const s = await q.evaluate(() => window.SHARED); ok(!!s && s.length === nm.length && s.every(x => x[1] > 1000) || s, 'एकाच शेअरमध्ये सर्व फाईल्स'); }
  const same = await q.evaluate(async () => { const a = [...document.querySelectorAll('#smR a[download]')], o = []; for (const x of a) { const u = new Uint8Array(await (await fetch(x.href)).arrayBuffer()); if (u[0] !== 80 || u[1] !== 75) o.push(x.download); } return o.length ? o : true; }); ok(same, 'सर्व Word फाईल्स उघडण्यासारख्या');
  await q.evaluate(() => show('rules')); await T(); ok(await vis('#shCard') + await vis('[data-go=log]') === 0 && await vis('.appver') === 1, 'सेटिंग साधी');
  const again = async () => { await q.evaluate(() => autoSaveNow()); await q.reload(); await q.waitForFunction(() => typeof S !== 'undefined' && S.heads && S.heads.length); await T(3500); return q.evaluate(() => S.records.length); };
  ok(await again() === 0, 'अहवाल झाल्यावर पुढचा महिना रिकामा सुरू'); await q.locator('#smO summary').click(); await q.locator('[data-smo="2026-11"]').click(); await T(1500);
  ok(await q.evaluate(() => S.records.length + ' ' + S.month + ' ' + S.cur) === '6 11/2026 files', 'आधीचा महिना पुन्हा उघडतो');
  await q.evaluate(() => { S.gen = false; S.arcDirty = true; }); ok(await again() === 6, 'अर्धवट काम पुन्हा उघडल्यावर तसेच');
  ok(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'पान बाजूला सरकत नाही');
  ok(!errs.length || errs, 'JavaScript चूक नाही'); ok(!out.filter(u => /script\.google/.test(u)).length || out, 'Google Sheet कडे काही जात नाही');
  await b.close(); web.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
