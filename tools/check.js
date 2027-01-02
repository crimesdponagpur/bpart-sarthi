/* बी-पार्ट सारथी: प्रत्येक बदलावरची तपासणी.  चालवणे: node tools/check.js
   Head, नोंदी किंवा अहवालातील आकडे बदलले तर लाल ✗ दिसते. बदल मुद्दाम केला असेल तरच: node tools/check.js --update
   सर्व नमुने बनावट आहेत; खरी माहिती इथे ठेवू नये. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..'), FILE = process.env.BPS_HTML || path.join(ROOT, 'index.html'), GOLD = path.join(ROOT, 'tests', 'golden.json');
const html = fs.readFileSync(FILE, 'utf8'), old = !!process.env.BPS_HTML;
let bad = 0, n = 0;
const ok = (c, t, x) => { n++; if (!c) { bad++; console.log('✗ ' + t + (x === undefined ? '' : '\n    ' + x)); } };
const eq = (a, b, t) => ok(JSON.stringify(a) === JSON.stringify(b), t, 'मिळाले: ' + JSON.stringify(a) + '\n    हवे:    ' + JSON.stringify(b));
const sha = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);

/* 1. फाईलची रचना */
const scripts = [...html.matchAll(/<script(?![^>]*text\/plain)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).filter(x => x.trim());
scripts.forEach((c, i) => { try { new vm.Script(c); } catch (e) { ok(false, 'script ' + (i + 1) + ' मध्ये चूक', e.message); } });
const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
new vm.Script(sw);
[...sw.matchAll(/'\.\/([^']+)'/g)].forEach(m => ok(fs.existsSync(path.join(ROOT, m[1])), 'sw.js मधील फाईल नाही: ' + m[1]));
const GS = fs.readFileSync(path.join(ROOT, 'apps-script/SheetSync.gs'), 'utf8'); new vm.Script(GS); ok(!/setProperty\('P_\w+', '/.test(GS) && /action !== 'login'/.test(GS), 'डेटाशीट सेवेत पासवर्ड लिहिलेला नको');
ok(new Set([...html.matchAll(/आवृत्ती: (\d\d-\d\d-\d{4}[^<]*)</g)].map(m => m[1].trim())).size === 1, 'आवृत्ती दोन ठिकाणी वेगळी');

/* 2. ॲपचे इंजिन browser शिवाय चालवणे */
const mem = {}, w = { console, setTimeout, clearTimeout, TextEncoder, TextDecoder, Blob, Response, DecompressionStream, atob, btoa, Uint8Array, navigator: {}, location: { protocol: 'http:' }, document: {},
  localStorage: { getItem: k => k in mem ? mem[k] : null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } } };
w.window = w; vm.createContext(w); vm.runInContext(scripts[0], w);
const call = (fn, ...a) => new Promise((y, no) => w.google.script.run.withSuccessHandler(y).withFailureHandler(no)[fn](...a));
const X = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
function docx(paras, tables) {
  const run = (t, k) => '<w:p><w:r><w:rPr><w:rFonts w:ascii="' + (k ? 'Kruti Dev 010' : 'Mangal') + '" w:hAnsi="' + (k ? 'Kruti Dev 010' : 'Mangal') + '"/></w:rPr><w:t xml:space="preserve">' + X(k ? w.TEXT.u2k(t) : t) + '</w:t></w:r></w:p>';
  const body = paras.map(p => run(p, 1)).join('') + tables.map(t => run(t.title, 1) + '<w:tbl>' + t.rows.map(r => '<w:tr>' + r.map(c => '<w:tc>' + run(c, 1) + '</w:tc>').join('') + '</w:tr>').join('') + '</w:tbl>').join('');
  const xml = '<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + body + '</w:body></w:document>';
  return w.Utilities.base64Encode(w.Utilities.zip([w.Utilities.newBlob(xml, 'application/xml', 'word/document.xml')], 'x.docx').getBytes());
}
const H = ['अ.क्र.', 'अप.क्र. व कलम', 'घटनास्थळ', 'घटना ता.वेळ', 'दाखल ता.वेळ', 'नाव व पत्ता फिर्यादी आणि आरोपी नाव व पत्ता', 'अटक ता. वेळ व प्रतिबंधक', 'चोरीस माल', 'वसुल माल', 'दाखल / तपास', 'हकिकत'];
const HM = ['अ.क्र.', 'मर्ग क्र. व कलम', 'घटनास्थळ', 'घटना ता.वेळ', 'दाखल ता.वेळ', 'फिर्यादीचे नाव व पत्ता', 'मृतक नाव व पत्ता', 'दाखल / तपास', 'मरणाचे कारण'];
const N = ' भा.न्या.सं.', C = [
  '103(1)' + N, '109' + N, '105' + N, '106(1), 281' + N, '80(2)' + N, '108' + N, '115(2), 352, 351(2)' + N, '118(1), 352' + N, '118(2)' + N, '124' + N, '126(2)' + N, '132, 121(1)' + N, '74, 75' + N, '79' + N, '85' + N, '137(2)' + N, '64' + N, '64' + N + ' सह कलम 4, 6 पोक्सो', '74' + N + ' सह कलम 8, 12 पोक्सो', '189(2), 191(2), 190' + N,
  '303(2)' + N, '303(2), 3(5)' + N, '305' + N, '331(4), 305' + N, '331(3), 305' + N, '309(4)' + N, '310(2)' + N, '308(2)' + N, '316(2)' + N, '317(2)' + N, '318(4)' + N, '336(3), 340(2)' + N, '223' + N, '281' + N, '281, 125(अ)' + N, '281, 125(ब)' + N, '285' + N, '296' + N, '324(4)' + N, '329(4)' + N, '351(3)' + N, '194(2)' + N,
  '12(अ) महाराष्ट्र जुगार कायदा', '8(क), 20(ब) एन.डी.पी.एस. ॲक्ट', '8(क), 27 एन.डी.पी.एस. ॲक्ट', '4, 25 आर्म ॲक्ट', '185 मोटार वाहन कायदा', '122 महाराष्ट्र पोलीस अधिनियम', '65(ई) महाराष्ट्र दारूबंदी कायदा', '65(ई), 77(अ) महाराष्ट्र दारूबंदी कायदा', '66(क) माहिती तंत्रज्ञान अधिनियम', '5, 9 महाराष्ट्र प्राणी संरक्षण अधिनियम', '135 विद्युत कायदा', '379 भादवि', '324, 504, 506 भादवि', '420 भादवि', '3(1)(आर) अनुसूचित जाती जमाती अत्याचार प्रतिबंधक कायदा, 115(2)' + N, '999' + N];
const DET = ['फिर्यादी यांची हिरो कंपनीची मोटार सायकल क्र. एमएच 40 एबी 1234 किंमत 40,000 रु. अज्ञात चोरट्याने चोरून नेली.', 'रात्रीचे वेळी घराचे कुलूप तोडून सोन्याचे दागिने किंमत 1,20,000 रु. चोरून नेले.', 'शेतीच्या जुन्या वादातून काठीने मारहाण करून जखमी केले.', 'ट्रक चालकाने निष्काळजीपणे वाहन चालवून मोटार सायकलला धडक दिली, फिर्यादी जखमी झाला.', 'गावठी मोहा दारू 10 लिटर किंमत 1,000 रु. बाळगताना मिळून आला.'];
function rows(ps, from) {
  return C.map((c, i) => { const no = from + i, d = ('0' + (1 + i % 28)).slice(-2) + '/11/2026', th = /303|305|309|310|379/.test(c); return [String(i + 1), 'अप.क्र. ' + no + '/2026 कलम ' + c, 'नमुनागाव', d + ' 10.00 वा.', d + ' 18.00 वा.', 'फिर्यादी सीता नमुना वय ' + (20 + i % 40) + ' वर्ष रा. नमुनागाव आरोपी ' + (i % 3 ? 'राम चाचणी वय ' + (19 + i % 30) + ' वर्ष रा. नमुनापूर' : 'अज्ञात'), i % 3 ? d + ' अटक' : '', th ? 'रोख व माल किंमत ' + (5 + i) + ',000 रु.' : '', th && i % 2 ? (2 + i % 3) + ',000 रु.' : '', 'पोहवा नमुना', DET[(i + ps.length) % DET.length]]; });
}
const MARG = ['गळफास घेऊन आत्महत्या', 'विष प्राशन केल्याने मृत्यू', 'पाण्यात बुडून मृत्यू', 'वीज पडून मृत्यू', 'आजाराने मृत्यू', 'रेल्वे अपघातात मृत्यू'].map((c, i) => [String(i + 1), 'मर्ग क्र. ' + (i + 1) + '/2026 कलम 194 भा.ना.सु.सं.', 'नमुनागाव', '05/11/2026', '05/11/2026', 'खबर देणार नमुना', (i % 2 ? 'सीता' : 'राम') + ' नमुना वय ' + (20 + i * 9) + ' वर्ष', 'पोहवा नमुना', c]);
const file = (ps, name, a, m) => ({ name, ps, b64: docx(['पोलीस स्टेशन ' + name + ' बी पार्ट माहे 11/2026'], [{ title: 'भाग 1 ते 6', rows: [H].concat(a) }].concat(m ? [{ title: 'मर्ग', rows: [HM].concat(m) }] : [])) });

(async () => {
  /* 3. Head, नोंदी आणि अहवाल आधीसारखेच आहेत का */
  const files = [file('bela', 'बेला', rows('bela', 1), MARG), file('bori', 'बोरी', rows('bori', 201), MARG.slice(0, 3)), file('midc', 'एमआयडीसी', rows('midc', 401))];
  const r = await call('api_process', files), g = { month: r.month, count: r.files.map(f => f.count), heads: {}, text: sha(JSON.stringify(r.records.map(x => x.u))), hbt: sha(JSON.stringify(r.records.map(x => x.hx))), reports: {} };
  r.records.forEach(x => { if (x.ps === 'bela') g.heads[(x.table === 'M' ? 'मर्ग ' : '') + x.no + ': ' + (x.table === 'M' ? MARG[x.no - 1][8] : C[x.no - 1])] = x.head; });
  g.allHeads = sha(JSON.stringify(r.records.map(x => [x.ps, x.no, x.head, x.rule])));
  const xml = async res => { const b = Buffer.from(res.b64, 'base64'); let s = ''; for (let i = 0; i + 30 < b.length && b.readUInt32LE(i) === 0x04034b50;) { const sz = b.readUInt32LE(i + 18), nl = b.readUInt16LE(i + 26), el = b.readUInt16LE(i + 28), nm = b.toString('utf8', i + 30, i + 30 + nl); if (/document\.xml$/.test(nm)) s = b.toString('utf8', i + 30 + nl + el, i + 30 + nl + el + sz); i += 30 + nl + el + sz; } return s; };
  for (const [k, q] of [['division', {}], ['division kruti', { kruti: true }], ['division full', { full: true }], ['hbt', {}]]) g.reports[k] = sha(await xml(await call('api_generate', Object.assign({ kind: k.split(' ')[0], month: '11/2026', records: r.records, paper: 'a4' }, q))));
  for (const x of w.AHWAL.LIST) if (x.id !== 'adr') /* ADR ला मर्ग रजिस्टरचा पडदा लागतो, तो इथे चालत नाही */
    g.reports['अहवाल ' + x.id] = sha(await xml(await call('api_ahwal', { kind: x.id, fmt: 'docx', month: '11/2026', records: r.records })));
  if (process.argv.includes('--update')) { fs.mkdirSync(path.dirname(GOLD), { recursive: true }); fs.writeFileSync(GOLD, JSON.stringify(g, null, 1) + '\n'); console.log('नोंद बदलली: tests/golden.json'); }
  const G = JSON.parse(fs.readFileSync(GOLD, 'utf8'));
  ok(Object.keys(G.reports).length >= 8 && r.records.length === C.length * 3 + 9, 'सर्व नोंदी वाचल्या', r.records.length);
  /* बांधणीची प्रत: मांडणी बदलते, अंक आणि मजकूर नाही */
  if (!old) {
    const B = vm.runInContext('(function () { var PSU = {}; ' + html.match(/var BOOK = [\s\S]*?\n\}\)\(\);/)[0] + ' return BOOK; })()', w);
    [['16/3/26 चे 9-20 वा-', '16/03/2026\n09:20 वा.'], ['दि. 16-03-2026 चे 09/20 वा दर', '16/03/2026\n09:20 वा. दरम्यान'], ['16/03/2026 चे 13.20 ते 19-00 वा-', '16/03/2026\n13:20 ते 19:00 वा.'], ['16/03/2026 चे 22-00 वा- ते 17/03/2026 चे 6-00 वा-', '16/03/2026\n22:00 वा. ते\n17/03/2026\n06:00 वा.'], ['१६/०३/२०२६', '16/03/2026'], ['45/13/2026 चे 10-00 वा', '45/13/2026 चे 10-00 वा'], ['मार्च 2026 ते आजपावेतो', 'मार्च 2026 ते आजपावेतो'], ['', '']].forEach(([a, b]) => eq(B.when(a), b, 'तारीख मांडणी: ' + a));
    eq(B.crime('145/2026 कलम 303(2) बीएनएस\nगुन्हा उघड\nप्रकार: मोबाईल'), '\u0002145/2026\nकलम 303(2) बीएनएस\n\u0002गुन्हा उघड\nप्रकार: मोबाईल', 'वर अप.क्र., खाली कलम');
    eq(B.arrest('सूचनापत्र 16-3-26 चे 17-30 वा-'), 'सूचनापत्र\n16/03/2026\n17:30 वा.', 'अटक मांडणी'); eq(B.arrest('इस्त. क्र. 35/2026 कलम 126, 135(3)'), 'इस्त. क्र. 35/2026 कलम 126, 135(3)', 'प्रतिबंधक कलम तसेच');
  }
  Object.keys(G.heads).forEach(k => eq(g.heads[k], G.heads[k], 'head बदलला – ' + k));
  Object.keys(G.reports).forEach(k => eq(g.reports[k], G.reports[k], 'अहवाल बदलला – ' + k));
  ['month', 'count', 'text', 'hbt', 'allHeads'].forEach(k => eq(g[k], G[k], k + ' बदलले'));
  if (old) return;

  eq(['285 मोवाका', '285 मपोका', '285 भा.न्या.सं.', '142 मपोका', '185 मोवाका'].map(q => w.ENG.classify({ table: 'A', crimeText: w.TEXT.u2k('1/2026 कलम ' + q), extraText: '' }).head), ['कलम 285 बीएनएस', 'कलम 285 बीएनएस', 'कलम 285 बीएनएस', 'महाराष्ट्र पोलीस अधिनियम 1951', 'मोटार वाहन कायदा 1988'], 'कलम 285 कोणत्याही कायद्यासोबत लिहिले तरी बीएनएस');
  /* 4. न वाचलेली ओळ लपत नाही */
  const good = rows('bela', 1).slice(0, 3), row = (i, v) => { const x = good[0].slice(); x[1] = v; x[10] = 'लहान मजकूर'; x[0] = String(i); return x; };
  const sk = async (a, hd) => (await call('api_process', [{ name: 'बेला', ps: 'bela', b64: docx(['बेला माहे 11/2026'], [{ title: 'भाग 1', rows: (hd === false ? [] : [H]).concat(a) }]) }])).files[0];
  eq((await sk(good)).skipped, [], 'बरोबर फाईलमध्ये खोटी सूचना नको');
  eq((await sk(good.concat([row(4, '303(2) भा.न्या.सं.')]))).skipped.map(x => x.row), [4], 'क्रमांक नसलेली लहान ओळ कळली पाहिजे');
  eq((await sk(good, false)).skipped.map(x => x.row), [0], 'शीर्षक नसलेल्या तक्त्याची पहिली ओळ कळली पाहिजे');
  eq((await sk(good.concat([H.map((_, i) => String(i + 1)), ['', 'निरंक', '', '', '', '', '', '', '', '', ''], H]))).skipped, [], 'रकाना क्रमांक, निरंक व पुन्हा आलेले शीर्षक यांना सूचना नको');
  const fin = async a => (await call('api_finalImport', [{ name: 'B 11-2026.docx', b64: docx(['विभाग बी पार्ट माहे 11/2026'], [{ title: 'चोरी', rows: [H].concat(a) }]) }]))[0];
  eq([(await fin(good)).skipped.length, (await fin(good.concat([row(4, 'कलम')]))).skipped.map(x => x.row)], [0, [4]], 'एकत्र फाईल: न वाचलेली ओळ');

  /* 5. Word आधीची अंतिम तपासणी */
  const rec = (ps, o) => Object.assign({ ps, head: 'चोरी', no: '1' }, o), all = ['bela', 'bori', 'midc'].map(p => rec(p)), pre = o => w.CHECKS.precheck(Object.assign({ recs: all, skipped: [], gaps: [], cont: [], dupList: [], look: 0 }, o)).map(x => x.k + ':' + x.lv);
  eq(pre({}), [], 'सर्व ठीक असेल तर विचारायचे नाही');
  eq(pre({ recs: all.slice(0, 1) }), ['ps:hi', 'ps:hi'], 'PS ची फाईल नाही');
  const nums = a => w.CHECKS.batch(a.map((n, i) => ({ id: 'n' + i, ps: 'bori', table: 'A', no: String(n), crime: n + '/2026', u: { crime: n + '/2026', details: '' } }))), sq = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  eq(nums(sq.concat(12)).gaps.map(g => g.missing.join()), ['11'], 'सुटलेला क्रमांक');
  eq(nums(sq.concat([99, 100, 101, 102])).odd.length, 0, 'खरी मोठी तूट: चुकीचा क्रमांक म्हणायचे नाही');
  eq(w.TEXT.normCrime('1044/226 कलम 281 बीएनएस', 2026).split('\n')[0], '1044/2026 कलम 281 बीएनएस', 'वर्षाचा अंक सुटला');
  eq(w.TEXT.normCrime('नमुनागाव\nअप.क्र.1076/2026 कलम 303(2)\nबीएनएस', 2026).split('\n')[0], '1076/2026 कलम 303(2) बीएनएस', 'पहिल्या ओळीत पो.स्टे. चे नाव');
  eq(pre({ skipped: [{ ps: 'bela', table: 1, row: 4 }, { ps: '', table: 1, row: 5 }], gaps: [{ ps: 'bori', missing: [4] }], look: 3 }), ['skip:hi', 'skip:hi', 'gap:mid', 'look:mid'], 'न वाचलेली ओळ, सुटलेले क्रमांक, चुका');
  eq(pre({ recs: all.concat([rec('bela', { head: '', missing: true })]) }), ['unc:hi', 'gone:mid'], 'head नाही / नवीन फाईलमध्ये नाही');

  const nn = await call('api_process', [{ name: 'बेला', ps: 'bela', b64: docx(['बेला माहे 11/2026'], [{ title: 'भाग 1', rows: [H].concat(good, [row(4, 'कलम 303(2) भा.न्या.सं.')]) }]) }]);
  eq([nn.records.filter(w.CHECKS.noNum).length, r.records.filter(w.CHECKS.noNum).length], [1, 0], 'गुन्हा क्रमांक नसलेली नोंद ओळखणे');

  /* 6. शिकवलेले नियम दोन फोनमध्ये एकत्र करणे */
  const D = ['अ', 'ब', 'क'], M = (b, l, x) => w.SETS.merge(b, l, x, D), S = o => Object.assign({ v: 1, rules: [], heads: D, fixes: [], learn: {}, psnum: {} }, o), R1 = { id: 'R1', head: 'अ' }, R2 = { id: 'R2', head: 'ब' }, R1b = { id: 'R1', head: 'क' };
  eq(M(undefined, S({ rules: [R1] }), S({ rules: [R2] })).rules, [R2, R1], 'पहिल्यांदा जोडताना दोन्हीकडचे नियम राहतात');
  eq(M(S({ rules: [R1, R2] }), S({ rules: [R2] }), S({ rules: [R1, R2] })).rules, [R2], 'काढलेला नियम परत येत नाही');
  eq(M(S({ rules: [R1] }), S({ rules: [R1] }), S({ rules: [R1b] })).rules, [R1b], 'दुसरीकडे बदललेला नियम येतो');
  eq(M(S({ rules: [R1] }), S({ rules: [R1, R2] }), S({ rules: [] })).rules, [R2], 'एकीकडे वाढवला, दुसरीकडे काढला');
  eq(M(undefined, S({}), S({ heads: ['ब', 'अ', 'क', 'नवा'] })).heads, ['ब', 'अ', 'क', 'नवा'], 'नवीन फोनवर head क्रम येतो');
  eq(M(S({}), S({ heads: ['क', 'ब', 'अ'] }), S({ heads: ['अ', 'नवा', 'ब', 'क'] })).heads, ['क', 'ब', 'अ', 'नवा'], 'क्रम आणि नवीन head दोन्ही राहतात');
  eq(M(S({ learn: { x: 1 } }), S({ learn: { x: 3 } }), S({ learn: { x: 2, y: 1 } })).learn, { x: 3, y: 1 }, 'शिकलेले शब्द');
  ok(w.SETS.empty(S({}), D) && !w.SETS.empty(S({ rules: [R1] }), D), 'रिकामे ओळखणे');

  /* 7. MCR मधून आणलेली माहिती (नमुना) */
  const cols = ['id', 'ps', 'type', 'year', 'crno', 'kalam', 'date', 'status', 'closeDate', 'closeType', 'closeCode', 'closeNo', 'ccNo', 'deleted', 'delReason', 'src'], cs = (id, no, d, o) => cols.map(c => Object.assign({ id, ps: 'BELA', type: 'IPC-BNS', year: 2026, crno: no, kalam: '303(2) BNS', date: d, status: 'IO' }, o)[c] || ''), cl = (d, o) => Object.assign({ status: 'CLOSED', closeDate: d, closeCode: 'CC', closeNo: '5' }, o);
  const got = w.MCRX.read({ cols, today: '2026-12-29', rows: [cs('a', 1, '2026-11-01'), cs('b', 2, '2026-11-02', cl('2026-11-05')), cs('c', 3, '2026-11-03', cl('2026-11-06', { closeCode: '', closeType: 'ब फायनल' })), cs('d', 4, '2026-11-04', cl('2026-10-20')), cs('e', 5, '2026-11-05', cl('2026-11-20')), cs('f', 6, '2026-11-06', cl('2026-11-20')), cs('g', 7, '2026-11-07', cl('2026-11-20', { closeCode: 'W' })),
    cs('h', 8, '2026-11-08', { deleted: '1', delReason: 'दुहेरी नोंद' }), cs('i', 9, '2026-11-09', cl('2026-11-20', { src: 'missed' })), cs('j', 1, '2026-11-01', { type: 'AD' }), cs('l', 10, '2026-11-10')],
    log: [['2026-12-05 10:00:00', 'x', 'BELA', 'e', 'निपटारा'], ['2026-12-06 10:00:00', 'x', 'BELA', 'f', 'CC मिळाला'], ['2026-11-30 10:00:00', 'x', 'BELA', 'b', 'निपटारा']], rpt: [['d', 'BELA', '2026-10-20', '2026-11-12']] },
    { cols: ['ps', 'year', 'cr', 'sec', 'date', 'mdis', 'dno', 'ddt'], rows: [['BELA', '2026', '1', '', '2026-11-01', 'CC', '1', '2026-11-20'], ['BELA', '2026', '11', '303 BNS', '2026-11-11', 'AF', '9', '2026-12-03'], ['BELA', '2026', '8', '', '2026-11-08', '', '', '']] });
  eq(got.rows.map(x => [+x.k.split('|')[2], x.c, x.mo]), [[2, 'CC', '2026-10'], [3, 'BF', '2026-11'], [4, 'CC', '2026-11'], [5, 'CC', '2026-11'], [6, 'CC', '2026-12'], [9, 'CC', '2026-11'], [11, 'AF', '2026-11']], 'MCR निपटाऱ्याचा महिना (५ ते ५)');
  eq([got.oth, got.ext, got.from, got.to, got.crimes.length], [1, 2, '2026-10', '2026-12', 11], 'MCR गुन्ह्यांची मोजणी');
  const br = (no, d, x) => Object.assign({ k: 'bela|26|' + no, mk: d.slice(0, 7), f: d, g: d.slice(0, 5) + d.slice(8) + d.slice(4, 7), s: '303(2)' }, x), cp = w.MCRX.compare(got.crimes, [1, 2, 3, 4, 5, 6, 7, 8].map(n => br(n, '2026-11-0' + n)).concat(br(9, '2026-11-15'), br(99, '2026-11-10'), { k: 'bori|26|3', mk: '2026-11', f: '2026-11-03', g: '', s: '' }), () => 1), nos = a => a.map(x => +x.k.split('|')[2]);
  eq([nos(cp.bp), nos(cp.mc), nos(cp.dt), cp.no], [[8, 99], [10, 11], [9], [{ h: 'bori|2026-11', n: 1 }]], 'B Part आणि MCR ची जुळणी');
  ok(/हटवलेला: दुहेरी/.test(cp.bp[0].why) && /10\/2026/.test(cp.bp[1].why) && /99\/2026/.test(cp.mc[0].why), 'हटवलेला गुन्हा आणि चुकलेला क्रमांक', JSON.stringify([cp.bp, cp.mc]));
  /* 8. MCR मधून: स्थिती, head ची जोडी, उपप्रकार, अटक */
  const EH = w.ENG.HEADS, X1 = w.MCRX, hd = (a, b) => X1.heads(a, b).map(h => EH.indexOf(h));
  eq([hd('IPC D.33 Theft', ''), hd('IPC D.35 Burglary', 'D.35.2 Night'), hd('IPC D.35 Burglary', ''), hd('IPC नवीन', '')], [[28], [29], [29, 30], []], 'MCR head ची B Part head शी जोडी');
  ok(['IPC', 'SLL'].every(t => Object.values(X1.HM[t]).every(v => [].concat(v).every(i => i >= 0 && i < EH.length))), 'जोडीच्या तक्त्यातले सर्व head B Part मध्ये आहेत');
  eq(X1.subs({ h1: 'D.33A.1.1 Motor cycle/scooters', h2: 'D.33B.1 Pick Pocketing', h3: 'D.33C.5.1 Theft in Temple' }), { t: 'मोटारसायकल / स्कूटर', p: 'मंदिर', w: 'खिसे कापणे' }, 'चोरीचा प्रकार, पद्धत, ठिकाण');
  eq(X1.subs({ h1: 'D.33A.16 Other', h2: 'D.33B.5 Other', h3: 'D.33C.7 Other' }), { t: 'इतर माल', p: 'इतर ठिकाण', w: 'इतर पद्धत' }, 'Other चे तीन अर्थ');
  eq([X1.subs({ h1: '5.1 Section 4 & 6 of POCSO Act', h2: 'Girl' }).t, X1.subs({ h1: 'A.20A.1.2 Other Kidnapping', h2: 'A.20B.2 Girls' }).t, X1.subs({ h1: 'A.25A.1 Sec. 64 (1) BNS - Punishment for Rape', h2: 'A.25 B.3 Other' }).t, X1.subs({ h1: 'नवीन उपप्रकार' }).t], ['POCSO कलम 4 व 6, मुलगी', 'इतर अपहरण, मुली', 'कलम 64(1) BNS, इतर', 'नवीन उपप्रकार'], 'sub head 1, 2, 3 एकही वगळला नाही');
  eq(w.REPORT.under('1/2026 कलम 303\nगुन्हा उघड', 'गुन्हा अउघड\nप्रकार: मोबाईल'), '1/2026 कलम 303\nगुन्हा अउघड\nप्रकार: मोबाईल', 'उघड / अउघड एकदाच, MCR प्रमाणे');
  const A15 = 'IPC A.15 Assault on Woman', P5 = 'SLL 5 The Protection of Children';
  eq([X1.heads(A15, '')[0], X1.heads(A15, '', 1)[0], X1.heads('IPC A.19 Stalking', '')[0], X1.heads(P5, '5.2 Section 8 & 10 of POCSO Act')[0], X1.heads(A15, '').length], ['विनयभंग वयस्क', 'विनयभंग अल्पवयीन (पोक्सो)', 'विनयभंग वयस्क', 'विनयभंग अल्पवयीन (पोक्सो)', 1], 'विनयभंग: वयस्क आणि अल्पवयीन दोनच भाग');
  eq([15, 16, 17, 18, 19].map(n => X1.subs({ h: 'IPC A.' + n + ' x', s: '7' + (n - 11) + ' BNS' }).t).concat(X1.subs({ h: 'IPC A.16 x', h1: 'A.16.1 At work or Office Premises', s: '354(A) IPC' }).t, X1.subs({ h: P5, h1: '5.2 Section 8 & 10 of POCSO Act', h2: 'Girl', s: '74, 78 BNS, 8, 12 POCSO' }).t, X1.subs({ h: P5, h1: '5.1 Section 4 & 6 of POCSO Act', s: '64, 74 BNS' }).t),
    ['विनयभंग (कलम 74)', 'लैंगिक छळ (कलम 75)', 'विवस्त्र करण्यासाठी बळाचा वापर (कलम 76)', 'चोरून पाहणे (कलम 77)', 'पाठलाग (कलम 78)', 'लैंगिक छळ (कलम 354 अ), कामाचे ठिकाण / कार्यालय', 'विनयभंग (कलम 74), पाठलाग (कलम 78), POCSO कलम 8 व 10, मुलगी', 'POCSO कलम 4 व 6'], 'विनयभंगाचा प्रकार कलमाखाली');
  const A25 = 'IPC A.25 Rape';
  eq([X1.heads(A25, 'A.25A.1 Sec. 64 (1) BNS'), X1.heads(A25, 'A.25A.1 Sec. 64 (1) BNS', 1), X1.heads(A25, 'A.25A3.1 Sec. 65 (1) BNS - Rape'), X1.heads(P5, '5.1 Section 4 & 6 of POCSO Act')], [['बलात्कार वयस्क'], ['बलात्कार अल्पवयीन (पोक्सो)'], ['बलात्कार अल्पवयीन (पोक्सो)'], ['बलात्कार अल्पवयीन (पोक्सो)']], 'बलात्कार: वयस्क आणि अल्पवयीन दोनच भाग');
  eq(X1.subs({ h: A25, h1: 'A.25A.2.2.1 Sec. 64 (2)(f) BNS - By Relative/Guardian', h2: 'A.25 B.2 Rape by Total Stranger' }).t, 'कलम 64(2)(f) BNS (नातेवाईक / पालक / शिक्षकाकडून), अनोळखी व्यक्तीकडून', 'बलात्काराचा प्रकार कलमाखाली');
  const D35 = 'IPC D.35 Burglary', E46 = 'IPC E.46 Forgery, Cheating & Fraud';
  eq([hd(D35, 'D.35.1 Day Time'), X1.heads(D35, '', 0, '331(4), 305 BNS')[0], X1.heads(D35, '', 0, '331(3), 305 BNS')[0], X1.heads(D35, '', 0, '457, 380 IPC')[0], X1.heads(D35, 'D.35.1 Day Time', 0, '331(4) BNS')[0], X1.heads(D35, '', 0, '305 BNS').length], [[30], 'घरफोडी रात्री', 'घरफोडी दिवसा', 'घरफोडी रात्री', 'घरफोडी दिवसा', 2], 'घरफोडी: आधी sub head, नाहीतर कलम');
  eq([hd(E46, ''), hd(E46, 'E.46.1.2 ATMs'), hd(E46, 'E.46.3 Other Forgery'), X1.subs({ h: E46, h1: 'E.46.3 Other Forgery' }).t], [[36], [36], [36], 'इतर बनावटीकरण'], 'फसवणूक सर्व एकाच head खाली');
  eq(['64(1), 4, 6 POCSO', '376(2), 6 POCSO', '74, 8 POCSO', '137(2), 8 POCSO'].map(q => X1.heads(P5, '', 1, q).length + X1.heads(P5, '', 1, q)[0]).concat(X1.heads(P5, '5.5 Section 14 & 15 of POCSO Act', 1, '67(B) IT ACT')[0]), ['1बलात्कार अल्पवयीन (पोक्सो)', '1बलात्कार अल्पवयीन (पोक्सो)', '1विनयभंग अल्पवयीन (पोक्सो)', '3विनयभंग अल्पवयीन (पोक्सो)', 'लैंगिक गुन्ह्यांपासून मुलांचे संरक्षण (पोक्सो) कायदा 2012'], 'पोक्सो: बलात्कार / विनयभंग अल्पवयीन');
  eq([hd('SLL 55 Representation of People Act, 1951', ''), hd('SLL 66 Other SLL Crimes', ''), hd('IPC 66 Other IPC / BNS Crimes', '')], [[97], [97], [57]], 'MCR मधले इतर = B Part मध्ये इतर');
  const K = w.TEXT.u2k, ot = (no, c, h) => ({ ps: 'bela', table: 'A', no: '' + no, head: h, crime: K(no + '/2026 कलम ' + c), place: K('नमुनागाव'), filed: '01/11/2026 10.00', occ: '01/11/2026 09.00', party: K('फिर्यादी - राम नमुना रा. नमुनागाव'), arrest: K('निरंक'), invest: K('पोहवा नमुना'), details: K('नमुना घटनेचे विवरण येथे लिहिलेले आहे') });
  const OS = EH[97], OB = EH[57], om = w.REPORT.divisionModel([ot(1, '8 मानसिक आरोग्य अधिनियम 2017', OS), ot(2, '135 विद्युत कायदा 2003', OS), ot(3, '9 मानसिक आरोग्य कायदा', OS), ot(4, '5', OS), ot(6, '221 भा.न्या.सं.', OB), ot(7, '125 भा.न्या.सं.', OB)], EH, '11/2026', {}, {});
  eq(om.sections.map(q => [q.title, q.n].concat(q.rows.filter(r => r.band).map(r => r.band))), [[OB, 2, 'कलम 125 बीएनएस जीवित धोक्यात आणणे (1)', 'कलम 221 बीएनएस लोकसेवकाच्या कामात अडथळा (1)'], [OS, 4, 'मानसिक आरोग्य अधिनियम 2017 (2)', 'विद्युत कायदा 2003 (1)', 'कायद्याचे नाव स्पष्ट नाही (1)']], 'इतर head खाली कायद्यानुसार उप-head');
  const oh = w.REPORT.modelHtml(om), of = w.REPORT.buildDocx(om, { kruti: true }), oz = w.Utilities.base64Encode(w.Utilities.zip(Object.keys(of).map(k => w.Utilities.newBlob(of[k], 'application/xml', k)), 'x.docx').getBytes());
  eq([oh.split('<table').length - 1, /इतर एसएलएल – मानसिक आरोग्य अधिनियम 2017 \(2\)/.test(oh), of['word/document.xml'].split('<w:tbl>').length - 1], [5, true, 5], 'इतर: प्रत्येक उप-head चा स्वतंत्र तक्ता');
  eq((await call('api_finalImport', [{ name: 'B 11-2026.docx', b64: oz }]))[0].records.map(x => x.head), [OB, OB, OS, OS, OS, OS], 'इतर चे तक्ते परत वाचताना head इतरच राहतो');
  const kd = (no, c, d, b, h) => Object.assign(ot(no, c + ' भा.न्या.सं.', h || EH[18]), { details: K(d), below: b }), V = EH[14], VP = EH[15];
  const km = w.REPORT.divisionModel([kd(1, '137(2)', 'यातील फिर्यादी यांची अल्पवयीन मुलगी घरातून निघून गेली'), kd(2, '137(2)', 'यातील अल्पवयीन मुलगा शाळेतून परत आला नाही'), kd(3, '137(2)', 'नमुना'), kd(4, '140(3)', 'नमुना'), kd(5, '137(2)', 'नमुना', 'गुन्हा अउघड\nप्रकार: मुली'), kd(6, '87', 'नमुना', 'प्रकार: महिला'), kd(7, '74', 'नमुना', '', V), kd(8, '74', 'नमुना', '', VP), kd(9, '75', 'नमुना', '', VP)], EH, '11/2026', {}, {});
  eq(km.sections.map(q => [q.title, q.n, q.main, q.mainN || 0].concat(q.rows.filter(r => r.band).map(r => r.band))), [[V, 1, 'विनयभंग', 3], [VP, 2, 'विनयभंग', 0], [EH[18], 6, '', 0, 'अल्पवयीन मुलगी (2)', 'अल्पवयीन मुलगा (1)', 'अल्पवयीन (मुलगी / मुलगा स्पष्ट नाही) (1)', 'वयस्क (2)']], 'विनयभंग आणि पळवून नेणे: मुख्य head खाली विभागणी');
  const kf = w.REPORT.buildDocx(km, { kruti: true }), kz = w.Utilities.base64Encode(w.Utilities.zip(Object.keys(kf).map(k => w.Utilities.newBlob(kf[k], 'application/xml', k)), 'x.docx').getBytes());
  eq((await call('api_finalImport', [{ name: 'B 11-2026.docx', b64: kz }]))[0].records.map(x => EH.indexOf(x.head)), [14, 15, 15, 18, 18, 18, 18, 18, 18], 'विभागणीचे तक्ते परत वाचताना head तोच राहतो');
  const T1 = 'चोरी', FR = EH[36], tm = w.REPORT.divisionModel([kd(1, '303(2)', 'यातील फिर्यादी यांची हिरो कंपनीची मोटार सायकल चोरून नेली', '', T1), kd(2, '303(2)', 'नमुना', 'प्रकार: मोबाईल\nठिकाण: बँक', T1), kd(3, '303(2)', 'यातील आरोपीने कार चोरून नेली', 'प्रकार: कार / जीप', T1), Object.assign(kd(4, '303(2)', 'नमुना', 'प्रकार: इतर माल', T1), { stolen: K('नगदी 5000 रुपये') }), kd(5, '303(2)', 'मोबाईल चोरून नेला', 'प्रकार: इतर माल', T1), kd(6, '318(4)', 'नमुना', 'प्रकार: एटीएम', FR), kd(7, '318(4)', 'नमुना', '', FR), kd(8, '331(4)', 'नमुना', '', EH[29]), kd(9, '331(3)', 'नमुना', '', EH[30])], EH, '11/2026', {}, {});
  eq(tm.sections.map(q => [q.title, q.n, q.mainN || 0].concat(q.rows.filter(r => r.band).map(r => r.band))), [[T1, 5, 0, 'मोटारसायकल चोरी (1)', 'चारचाकी वाहन चोरी (1)', 'मोबाईल चोरी (1)', 'रोख रक्कम चोरी (1)', 'इतर चोरी (1)'], [EH[29], 1, 2], [EH[30], 1, 0], [FR, 2, 0, 'एटीएम फसवणूक (1)', 'प्रकार MCR मध्ये भरलेला नाही (1)']], 'चोरी, घरफोडी, फसवणूक: प्रकारानुसार तक्ते');
  const tf = w.REPORT.buildDocx(tm, { kruti: true }), tz = w.Utilities.base64Encode(w.Utilities.zip(Object.keys(tf).map(k => w.Utilities.newBlob(tf[k], 'application/xml', k)), 'x.docx').getBytes());
  eq((await call('api_finalImport', [{ name: 'B 11-2026.docx', b64: tz }]))[0].records.map(x => EH.indexOf(x.head)), [28, 28, 28, 28, 28, 29, 30, 36, 36], 'चोरी / फसवणूक तक्ते परत वाचताना head तोच');
  const rm = w.REPORT.divisionModel([kd(1, '281', 'नमुना', '', EH[42]), kd(2, '281, 125(अ)', 'नमुना', '', EH[44]), kd(3, '281, 125(ब)', 'नमुना', '', EH[45])], EH, '11/2026', {}, {});
  eq(rm.sections.map(q => [EH.indexOf(q.title), q.main, q.mainN || 0]), [[42, 'बेदरकारपणे वाहन चालविणे', 3], [44, 'बेदरकारपणे वाहन चालविणे', 0], [45, 'बेदरकारपणे वाहन चालविणे', 0]], 'बेदरकार वाहन: एका मुख्य head खाली');
  eq(X1.subs({ h: 'IPC D.33 Theft', h1: 'D.33A.1.1 Motor cycle/scooters' }).t, 'मोटारसायकल / स्कूटर', 'MCR चोरी प्रकाराचं नाव तक्त्याशी जुळतं');
  const rg = { cols: ['key', 'ps', 'reg', 'year', 'cr', 'sec', 'date', 'head', 'sh1', 'sh2', 'sh3', 'det', 'acus', 'ok', 'mdis', 'dno', 'ddt'], rows: [['IPC|BELA|2026|10', 'BELA', 'IPC', '2026', '10', '303(2)', '2026-11-10', 'D.33 Theft', 'D.33A.13 Mobile', '', '', 'Y', '2', '1', '', '', ''], ['IPC|BELA|2026|1', 'BELA', 'IPC', '2026', '1', '', '2026-11-01', 'D.33 Theft', '', '', '', '', '', '0', '', '', '']] };
  const rx = X1.read({ cols, today: '2026-12-29', rows: [cs('l', 10, '2026-11-10'), cs('a', 1, '2026-11-01')], log: [], rpt: [] }, rg, { 'IPC|BELA|2026|10': [0, 1, 2] }).x, pk = JSON.parse(JSON.stringify(X1.pack(rx, 'आता', false, 1))), o10 = X1.open(pk, 'bela|26|10'), o1 = X1.open(pk, 'bela|26|1');
  eq([o10.st, o10.det, o10.ac, o10.ar, o10.nt, o10.h, o10.h1], ['P', 'Y', 2, 1, 2, 'IPC D.33 Theft', 'D.33A.13 Mobile'], 'MCR ची माहिती जतन होऊन तशीच परत येते');
  eq([o1.det, o1.ar, o1.nt, o1.h], ['N', 0, 0, ''], 'अउघड, आणि मंजूर नसलेला head घेतला नाही');
})().catch(e => { bad++; console.log('✗ ' + (e && e.stack || e)); }).finally(() => { console.log(bad ? '\n' + bad + ' चुका (' + n + ' पैकी)' : '✓ सर्व ' + n + ' तपासण्या बरोबर'); process.exit(bad ? 1 : 0); });
