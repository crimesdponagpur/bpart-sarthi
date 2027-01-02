/**
 * बी-पार्ट सारथी: मुख्य डेटाशीट
 * ॲप इथूनच वाचते आणि इथेच जतन करते. SDPO ला सर्व, पो.स्टे. ला फक्त स्वतःची माहिती; हे बंधन इथेच तपासले जाते.
 * पासवर्ड या कोडमध्ये नसतात. Sheet च्या मेनूत "बी-पार्ट सारथी → पासवर्ड ठेवा / बदला" इथून ठेवायचे.
 * @OnlyCurrentDoc
 */
var VER = 2, USERS = { sdpo: 'SDPO', bela: 'बेला', bori: 'बोरी', midc: 'एमआयडीसी' }, PSN = ['बेला', 'बोरी', 'एमआयडीसी'];
var TRY_MAX = 8, TRY_WAIT = 10 * 60000;

function onOpen() {
  SpreadsheetApp.getUi().createMenu('बी-पार्ट सारथी').addItem('पासवर्ड ठेवा / बदला', 'askPassword').addItem('सर्व उपकरणांवरून बाहेर काढा', 'logoutAll').addToUi();
}
function askPassword() {
  var ui = SpreadsheetApp.getUi(), ids = Object.keys(USERS), yes = ui.Button.OK;
  var a = ui.prompt('कोणाचा पासवर्ड?', ids.map(function (k, i) { return (i + 1) + ' = ' + USERS[k]; }).join('\n') + '\n\nक्रमांक लिहा:', ui.ButtonSet.OK_CANCEL); if (a.getSelectedButton() !== yes) return;
  var id = ids[+String(a.getResponseText()).trim() - 1]; if (!id) { ui.alert('1 ते 4 मधील क्रमांक लिहा.'); return; }
  var b = ui.prompt(USERS[id] + ' चा नवीन पासवर्ड', 'किमान 6 अक्षरे किंवा अंक:', ui.ButtonSet.OK_CANCEL); if (b.getSelectedButton() !== yes) return;
  var e = setPassword_(id, b.getResponseText()); old_(); ui.alert(e || USERS[id] + ' चा पासवर्ड ठेवला. या लॉगिनने उघडलेल्या जुन्या उपकरणांवर तो पुन्हा विचारला जाईल.');
}
function logoutAll() { kick_(); SpreadsheetApp.getUi().alert('झाले. आता प्रत्येक उपकरणावर पुन्हा लॉगिन करावे लागेल.'); }

/* --- लॉगिन --- */
function props_() { return PropertiesService.getScriptProperties(); }
function sha_(t) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, t, Utilities.Charset.UTF_8)); }
function pwHash_(pw, salt) { var h = salt + '|' + pw; for (var i = 0; i < 300; i++) h = sha_(salt + h); return h; }
function setPassword_(id, pw) {
  pw = String(pw || '').trim(); if (pw.length < 6) return 'पासवर्ड किमान 6 अक्षरांचा हवा.';
  var s = Utilities.getUuid(); props_().setProperty('P_' + id, s + ' ' + pwHash_(pw, s)); props_().deleteProperty('F_' + id); kick_(id); return '';
}
function kick_(id) { var p = props_(), a = p.getProperties(); Object.keys(a).forEach(function (k) { if (k.indexOf('T_') === 0 && (!id || a[k].split(' ')[0] === id)) p.deleteProperty(k); }); }
function login_(q) {
  var id = String(q.user || ''), p = props_(), now = Date.now(); if (!USERS.hasOwnProperty(id)) return { err: 'लॉगिन निवडा' };
  var h = (p.getProperty('P_' + id) || '').split(' '); if (!h[1]) return { err: USERS[id] + ' चा पासवर्ड अजून ठेवलेला नाही. Sheet च्या मेनूतून ठेवा.' };
  var f = (p.getProperty('F_' + id) || '0 0').split(' '), n = now - f[1] < TRY_WAIT ? +f[0] : 0;
  if (n >= TRY_MAX) return { err: 'पासवर्ड बऱ्याच वेळा चुकला. 10 मिनिटांनी पुन्हा करा.' };
  if (pwHash_(String(q.pw || '').trim(), h[0]) !== h[1]) { p.setProperty('F_' + id, (n + 1) + ' ' + now); return { err: 'पासवर्ड चुकला' }; }
  p.deleteProperty('F_' + id);
  var a = p.getProperties(), t = Object.keys(a).filter(function (k) { return k.indexOf('T_') === 0 && a[k].split(' ')[0] === id; }).sort(function (x, y) { return a[x].split(' ')[1] - a[y].split(' ')[1]; });
  while (t.length >= 25) p.deleteProperty(t.shift());
  var tok = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); p.setProperty('T_' + sha_(tok), id + ' ' + now);
  return { ok: 1, token: tok, user: id };
}
function who_(key) { var v = key ? props_().getProperty('T_' + sha_(String(key))) : ''; return v ? v.split(' ')[0] : ''; }

function doGet() { return out_({ ok: 1, app: 'bps-sheet', v: VER }); }
function doPost(e) {
  var q, u, lock = LockService.getScriptLock();
  try { q = JSON.parse(e.postData.contents); } catch (x) { return out_({ err: 'विनंती समजली नाही' }); }
  try {
    if (q.action !== 'login') { u = who_(q.key); if (!u) return out_({ err: 'पुन्हा लॉगिन करा', login: 1 }); }
    lock.waitLock(60000); old_();
    if (q.action === 'login') return out_(login_(q));
    if (q.action === 'logout') { props_().deleteProperty('T_' + sha_(String(q.key))); return out_({ ok: 1 }); }
    var f = { list: list_, put: put_, get: get_, del: del_ }[q.action];
    return out_(f ? f(q, u) : { err: 'अनोळखी विनंती' });
  } catch (x) { return out_({ err: String(x && x.message || x) }); }
  finally { lock.releaseLock(); }
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* --- कोणाला काय: महिन्याची खूण "2026-12|bela". SET = नियम, NIP = MCR मधील निपटारा --- */
function part_(k) { var m = /^(\d{4}-\d\d)\|(bela|bori|midc)$/.exec(String(k)); return m ? { mk: m[1], ps: m[2] } : null; }
function may_(u, k, write) { var p = part_(k); if (!p && k !== 'SET' && k !== 'NIP') return false; return u === 'sdpo' || (p ? p.ps === u : !write); }
function deny_() { return { err: 'ही माहिती या लॉगिनसाठी नाही' }; }
// सामाईक माहितीतून पो.स्टे. ला फक्त स्वतःचा भाग
function mine_(k, t, u) {
  if (u === 'sdpo' || part_(k)) return t; var o = JSON.parse(t) || {};
  if (k === 'SET') { delete o.psnum; return JSON.stringify(o); }
  var cut = function (x) { var r = {}; Object.keys(x || {}).forEach(function (q) { if (q.split('|')[0] === u) r[q] = x[q]; }); return r; };
  // MCR चे लहान रूप: r = गुन्हे, d = त्यांचे शब्द (3, 4, 8 ते 11 या रकान्यांत शब्दाचा क्रमांक). इतरांचे शब्दही जाऊ द्यायचे नाहीत
  var mcr = function (x) {
    var y = cut(x.r), use = {}, z = { at: x.at, part: x.part, ev: x.ev, r: y };
    Object.keys(y).forEach(function (q) { var a = String(y[q]).split('~'); [3, 4, 8, 9, 10, 11].forEach(function (i) { if (a[i]) use[parseInt(a[i], 36)] = 1; }); });
    z.d = (x.d || []).map(function (t, i) { return use[i] ? t : ''; }); return z;
  };
  var r = { e: cut(o.e), m: o.m || {} }; if (o.x) r.x = mcr(o.x); if (o.o) r.o = mcr(o.o);
  return JSON.stringify(r);
}

function book_() { return SpreadsheetApp.getActiveSpreadsheet(); }
function hidden_(name) {
  var s = book_().getSheetByName(name);
  if (!s) { s = book_().insertSheet(name, book_().getNumSheets()); s.hideSheet(); }
  return s;
}
function values_(s, w) { if (s.getMaxColumns() < w) s.insertColumnsAfter(s.getMaxColumns(), w - s.getMaxColumns()); var n = s.getLastRow(); return n ? s.getRange(1, 1, n, w).getValues() : []; }
function write_(s, row, rows) {
  if (!rows.length) return;
  var need = row + rows.length - 1, w = rows[0].length;
  if (s.getMaxRows() < need) s.insertRowsAfter(s.getMaxRows(), need - s.getMaxRows());
  if (s.getMaxColumns() < w) s.insertColumnsAfter(s.getMaxColumns(), w - s.getMaxColumns());
  s.getRange(row, 1, rows.length, w).setNumberFormat('@').setValues(rows);
}

// _index: खूण, आवृत्ती, जतन वेळ, नोंदी, तुकड्यांची खूण, कोणी
function index_() { var o = {}; values_(hidden_('_index'), 6).forEach(function (r) { if (r[0]) o[r[0]] = { key: String(r[0]), hash: String(r[1]), savedAt: +r[2] || 0, n: +r[3] || 0, gen: String(r[4]), by: String(r[5]) }; }); return o; }
function saveIndex_(o) {
  var s = hidden_('_index'), rows = Object.keys(o).sort().map(function (k) { var x = o[k]; return [k, x.hash, String(x.savedAt), String(x.n), x.gen, x.by || '']; }), old = s.getLastRow();
  write_(s, 1, rows); if (old > rows.length) s.getRange(rows.length + 1, 1, old - rows.length, 6).clearContent();
}
function list_(q, u) { var o = index_(); return { ok: 1, v: VER, user: u, name: book_().getName(), url: u === 'sdpo' ? book_().getUrl() : '', items: Object.keys(o).filter(function (k) { return may_(u, k); }).map(function (k) { return o[k]; }) }; }
function put_(q, u) {
  if (!may_(u, q.k, true)) return deny_();
  var P = part_(q.k), o = index_(), cur = o[q.k];
  if (cur && cur.hash !== q.base && cur.hash !== q.hash && !q.force) return { conflict: 1, hash: cur.hash, savedAt: cur.savedAt, n: cur.n, by: cur.by };
  var all = JSON.parse(q.parts.join('')); if (P && (!all || all.key !== P.mk || !all.records || all.records.some(function (r) { return r.ps !== P.ps; }))) return deny_();
  var gen = Utilities.getUuid(), d = hidden_('_data'), parts = q.parts.map(function (t, i) { return [q.k, gen, String(i), '|' + t]; });
  write_(d, d.getLastRow() + 1, parts);
  o[q.k] = { hash: q.hash, savedAt: Date.now(), n: q.n || 0, gen: gen, by: u }; saveIndex_(o); sweep_(d, o);
  var shown = 1; if (P) try { (q.tabs || []).forEach(function (t) { tab_(t, P); }); sum_(P.mk.slice(0, 4)); } catch (x) { shown = 0; console.error(x); }   // माहिती जतन झालेलीच आहे; तक्ते पुढच्या वेळी
  return { ok: 1, hash: q.hash, shown: shown };
}
// जुन्या आवृत्तीचे तुकडे काढणे (नवीन पूर्ण लिहिल्यावरच)
function sweep_(d, o) {
  var v = values_(d, 2), i = v.length, live = function (r) { return o[r[0]] && o[r[0]].gen === r[1]; };
  while (i > 0) {
    if (live(v[i - 1])) { i--; continue; }
    var end = i; while (i > 0 && !live(v[i - 1])) i--;
    if (end - i >= d.getMaxRows()) d.insertRowsAfter(d.getMaxRows(), 1);
    d.deleteRows(i + 1, end - i);
  }
}
function get_(q, u) {
  if (!may_(u, q.k)) return deny_();
  var x = index_()[q.k]; if (!x || x.hash === 'DEL') return { err: 'हा महिना Sheet मध्ये नाही' };
  var p = values_(hidden_('_data'), 4).filter(function (r) { return r[0] === q.k && r[1] === x.gen; }).sort(function (a, b) { return a[2] - b[2]; });
  return { ok: 1, hash: x.hash, savedAt: x.savedAt, by: x.by, data: mine_(q.k, p.map(function (r) { return String(r[3]).slice(1); }).join(''), u) };
}
function del_(q, u) {
  var P = part_(q.k); if (!P || !may_(u, q.k, true)) return deny_();
  var o = index_(); o[q.k] = { hash: 'DEL', savedAt: Date.now(), n: 0, gen: '-', by: u }; saveIndex_(o);   // खूण ठेवते, म्हणजे दुसऱ्या उपकरणांवरूनही निघतो
  sweep_(hidden_('_data'), o);
  TABS.forEach(function (t) { tab_({ name: t + ' ' + P.mk.slice(0, 4), rows: [] }, P); }); sum_(P.mk.slice(0, 4));
  return { ok: 1 };
}

/* जुन्या Sheet मधून आणलेले महिने (एका महिन्यात तिन्ही पो.स्टे.) एकदाच पो.स्टे. नुसार वेगळे करणे. मजकूर बदलत नाही.
   by = old: पहिल्या SDPO लॉगिनला ॲप त्याचे तक्ते नव्याने मांडते */
function old_() {
  var o = index_(), ks = Object.keys(o).filter(function (k) { return /^\d{4}-\d\d$/.test(k); }); if (!ks.length) return;
  var d = hidden_('_data'), t = {}; values_(d, 4).forEach(function (r) { if (o[r[0]] && o[r[0]].gen === r[1]) (t[r[0]] = t[r[0]] || []).push(r); });
  ks.forEach(function (k) {
    var m = JSON.parse((t[k] || []).sort(function (a, b) { return a[2] - b[2]; }).map(function (r) { return String(r[3]).slice(1); }).join('')), rows = [], n = 0;
    Object.keys(USERS).forEach(function (u) {
      if (u === 'sdpo') return; var c = m.records.filter(function (r) { return r.ps === u; }); n += c.length; if (!c.length) return;
      var s = JSON.stringify({ key: k, month: m.month, gen: !!m.gen, records: c, skipped: (m.skipped || []).filter(function (x) { return x.ps === u; }) }), gen = Utilities.getUuid();
      for (var i = 0, j = 0; i < s.length; j++) { var e = Math.min(i + 45000, s.length), h = s.charCodeAt(e - 1); if (e < s.length && h >= 0xD800 && h < 0xDC00) e--; rows.push([k + '|' + u, gen, String(j), '|' + s.slice(i, e)]); i = e; }
      o[k + '|' + u] = { hash: 'old-' + gen, savedAt: o[k].savedAt, n: c.length, gen: gen, by: 'old' };
    });
    if (n !== m.records.length) throw new Error(k + ': पो.स्टे. नसलेल्या नोंदी आहेत'); write_(d, d.getLastRow() + 1, rows); delete o[k];
  });
  saveIndex_(o); sweep_(d, o);
}

/* --- वाचता येणारे तक्ते: गुन्हे, मर्ग, ॲट्रॉसिटी, अपघात (वर्षाला एक पान) आणि गोषवारा, हेडनुसार --- */
var TABS = ['गुन्हे', 'मर्ग', 'ॲट्रॉसिटी', 'अपघात'], TINT = { 'गुन्हे': '#1F4E9E', 'मर्ग': '#9C2F4B', 'ॲट्रॉसिटी': '#6A3FA0', 'अपघात': '#B4530A', 'गोषवारा': '#14294D', 'हेडनुसार': '#14294D' };
var WIDE = { 'महिना': 70, 'अ.क्र.': 46, 'पो.स्टे.': 84, 'गुन्हा क्र.': 84, 'मर्ग क्र.': 78, 'हेड': 150, 'अप.क्र. व कलम': 200, 'मर्ग क्र. व कलम': 180, 'हकिकत': 380, 'फिर्यादी व आरोपी': 260, 'फिर्यादी / खबर देणार': 220, 'घटनास्थळ': 190, 'उघड / अउघड': 84, 'SC / ST': 60 };
function sheet_(name, at) { var b = book_(), s = b.getSheetByName(name); return s || b.insertSheet(name, at == null ? 0 : at); }
// त्या महिन्याच्या त्या पो.स्टे. च्या ओळी बदलतो, बाकी तशाच
function tab_(t, P) {
  var kind = TABS.filter(function (x) { return t.name === x + ' ' + P.mk.slice(0, 4); })[0], name = USERS[P.ps]; if (!kind) return;
  var s = book_().getSheetByName(t.name); if (!s && !t.rows.length) return; var fresh = !s; if (!s) s = sheet_(t.name);
  if (!fresh && t.headers && s.getRange(1, 1, 1, Math.min(t.headers.length, s.getMaxColumns())).getValues()[0].join('|') !== t.headers.join('|')) { s.clear(); fresh = true; }   // जुन्या मांडणीचे पान
  var last = s.getLastRow(), head = t.headers || s.getRange(1, 1, 1, s.getLastColumn()).getValues()[0], w = head.length, c = head.indexOf('पो.स्टे.');
  var old = last > 1 ? s.getRange(2, 1, last - 1, w).getValues().filter(function (r) { return r[0] && !(r[0] === P.mk && r[c] === name); }) : [];
  var rows = old.concat(t.rows.filter(function (r) { return r[0] === P.mk && r[c] === name && r.length === w; }).map(function (r) { return r.map(function (x) { x = String(x == null ? '' : x).slice(0, 45000); return /^[=+]/.test(x) ? ' ' + x : x; }); }));
  rows = rows.map(function (r, i) { return { r: r, i: i }; }).sort(function (a, b) { return (a.r[0] < b.r[0] ? -1 : a.r[0] > b.r[0] ? 1 : 0) || PSN.indexOf(a.r[c]) - PSN.indexOf(b.r[c]) || a.i - b.i; }).map(function (x, i) { x.r[1] = String(i + 1); return x.r; });
  write_(s, 1, [head]); write_(s, 2, rows);
  if (last > rows.length + 1) s.getRange(rows.length + 2, 1, last - rows.length - 1, w).clearContent();
  if (fresh) look_(s, kind, head, 5);
  if (rows.length) s.getRange(2, 1, rows.length, w).setVerticalAlignment('top').setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP);
}
function look_(s, kind, head, cols) {
  s.setFrozenRows(1); s.setFrozenColumns(cols); s.setTabColor(TINT[kind]);
  s.getRange(1, 1, 1, head.length).setFontWeight('bold').setFontColor('#FFFFFF').setBackground(TINT[kind]).setVerticalAlignment('middle').setWrap(true); s.setRowHeight(1, 38);
  head.forEach(function (h, i) { s.setColumnWidth(i + 1, WIDE[h] || 130); });
}
function rows_(name, want) {
  var s = book_().getSheetByName(name), n = s ? s.getLastRow() : 0; if (n < 2) return [];
  var v = s.getRange(1, 1, n, s.getLastColumn()).getValues(), ix = want.map(function (h) { return v[0].indexOf(h); });
  return v.slice(1).filter(function (r) { return r[0]; }).map(function (r) { return ix.map(function (i) { return i < 0 ? '' : String(r[i]); }); });
}
var MON = ['जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून', 'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर'];
function sum_(y) {
  var K = [], Z = {}, H = {}, zero = function () { return [0, 0, 0, 0, 0, 0, 0]; }, add = function (mk, ps, i) { [mk + '|' + ps, mk + '|एकूण', y + '|' + ps, y + '|एकूण'].forEach(function (k) { (Z[k] = Z[k] || zero())[i]++; }); if (K.indexOf(mk) < 0) K.push(mk); };
  rows_('गुन्हे ' + y, ['महिना', 'पो.स्टे.', 'हेड', 'उघड / अउघड', 'निपटारा']).forEach(function (r) { add(r[0], r[1], 0); if (r[3] === 'उघड') add(r[0], r[1], 1); add(r[0], r[1], r[4] ? 2 : 3); var h = H[r[2] || 'हेड नाही'] = H[r[2] || 'हेड नाही'] || [0, 0, 0, 0], i = PSN.indexOf(r[1]); if (i >= 0) h[i]++; h[3]++; });
  ['मर्ग', 'ॲट्रॉसिटी', 'अपघात'].forEach(function (t, i) { rows_(t + ' ' + y, ['महिना', 'पो.स्टे.']).forEach(function (r) { add(r[0], r[1], 4 + i); }); });
  var out = [], bold = [], line = function (k, l) { PSN.concat('एकूण').forEach(function (p) { out.push([p === PSN[0] ? l : '', p].concat((Z[k + '|' + p] || zero()).map(String))); if (p === 'एकूण') bold.push(out.length); }); };
  if (K.length) line(y, 'सन ' + y); K.sort().forEach(function (k) { line(k, MON[+k.slice(5) - 1] + ' ' + y); });
  table_('गोषवारा ' + y, 'गोषवारा', ['महिना', 'पो.स्टे.', 'गुन्हे दाखल', 'उघड', 'निपटारा', 'प्रलंबित', 'मर्ग', 'ॲट्रॉसिटी', 'अपघात'], out, bold);
  var hs = Object.keys(H).sort(function (a, b) { return H[b][3] - H[a][3] || (a < b ? -1 : 1); }).map(function (h) { return [h].concat(H[h].map(String)); });
  if (hs.length) hs.push(['एकूण'].concat([0, 1, 2, 3].map(function (i) { return String(hs.reduce(function (a, r) { return a + +r[i + 1]; }, 0)); })));
  table_('हेडनुसार ' + y, 'हेडनुसार', ['हेड'].concat(PSN, 'एकूण'), hs, hs.length ? [hs.length] : []);
}
function table_(name, kind, head, rows, bold) {
  var s = book_().getSheetByName(name); if (!s && !rows.length) return; var fresh = !s; if (!s) s = sheet_(name);
  var last = s.getLastRow(), w = head.length; if (fresh) { write_(s, 1, [head]); look_(s, kind, head, 1); }
  write_(s, 2, rows); if (last > rows.length + 1) s.getRange(rows.length + 2, 1, last - rows.length - 1, w).clearContent().setBackground(null);
  if (!rows.length) return; var b = {}; bold.forEach(function (i) { b[i] = 1; });
  var g = s.getRange(2, 1, rows.length, w); g.setFontWeights(rows.map(function (r, i) { return r.map(function (x, j) { return b[i + 1] || !j ? 'bold' : 'normal'; }); })); g.setBackgrounds(rows.map(function (r, i) { return r.map(function () { return b[i + 1] ? '#E4EAF5' : '#FFFFFF'; }); }));
  s.getRange(2, 2, rows.length, w - 1).setHorizontalAlignment('center');
}
