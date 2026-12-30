/**
 * बी-पार्ट सारथी: Google Sheet जतन सेवा
 * ही Sheet फक्त प्रत आहे. बदल ॲपमध्येच करा; ॲप इथे आपोआप लिहिते.
 * @OnlyCurrentDoc
 */
var KEY = '__KEY__';

function doGet() { return out_({ ok: 1, app: 'bps-sheet' }); }
function doPost(e) {
  var q, lock = LockService.getScriptLock();
  try { q = JSON.parse(e.postData.contents); } catch (x) { return out_({ err: 'विनंती समजली नाही' }); }
  if (q.key !== KEY) return out_({ err: 'चावी जुळत नाही' });
  try {
    lock.waitLock(60000);
    var f = { list: list_, put: put_, get: get_, del: del_ }[q.action];
    return out_(f ? f(q) : { err: 'अनोळखी विनंती' });
  } catch (x) { return out_({ err: String(x && x.message || x) }); }
  finally { lock.releaseLock(); }
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function book_() { return SpreadsheetApp.getActiveSpreadsheet(); }
function hidden_(name) {
  var s = book_().getSheetByName(name);
  if (!s) { s = book_().insertSheet(name, book_().getNumSheets()); s.hideSheet(); }
  return s;
}
function values_(s, w) { var n = s.getLastRow(); return n ? s.getRange(1, 1, n, w).getValues() : []; }
function write_(s, row, rows) {
  if (!rows.length) return;
  var need = row + rows.length - 1, w = rows[0].length;
  if (s.getMaxRows() < need) s.insertRowsAfter(s.getMaxRows(), need - s.getMaxRows());
  if (s.getMaxColumns() < w) s.insertColumnsAfter(s.getMaxColumns(), w - s.getMaxColumns());
  s.getRange(row, 1, rows.length, w).setNumberFormat('@').setValues(rows);
}

// _यादी: महिना, आवृत्ती, जतन वेळ, गुन्हे, तुकड्यांची खूण
function index_() { var o = {}; values_(hidden_('_index'), 5).forEach(function (r) { if (r[0]) o[r[0]] = { key: String(r[0]), hash: String(r[1]), savedAt: +r[2] || 0, n: +r[3] || 0, gen: String(r[4]) }; }); return o; }
function saveIndex_(o) {
  var s = hidden_('_index'), rows = Object.keys(o).sort().map(function (k) { var x = o[k]; return [k, x.hash, String(x.savedAt), String(x.n), x.gen]; }), old = s.getLastRow();
  write_(s, 1, rows); if (old > rows.length) s.getRange(rows.length + 1, 1, old - rows.length, 5).clearContent();
}
function list_() { var o = index_(); return { ok: 1, name: book_().getName(), url: book_().getUrl(), items: Object.keys(o).map(function (k) { return o[k]; }) }; }
function put_(q) {
  var o = index_(), cur = o[q.k];
  if (cur && cur.hash !== q.base && cur.hash !== q.hash && !q.force) return { conflict: 1, hash: cur.hash, savedAt: cur.savedAt, n: cur.n };
  var gen = Utilities.getUuid(), d = hidden_('_data'), parts = q.parts.map(function (t, i) { return [q.k, gen, String(i), '|' + t]; });
  write_(d, d.getLastRow() + 1, parts);
  (q.tabs || []).forEach(function (t) { tab_(t, q.k); });
  o[q.k] = { hash: q.hash, savedAt: q.savedAt || 0, n: q.n || 0, gen: gen }; saveIndex_(o);
  sweep_(d, o);
  return { ok: 1, hash: q.hash };
}
// जुन्या आवृत्तीचे तुकडे काढणे (नवीन पूर्ण लिहिल्यावरच)
function sweep_(d, o) {
  var v = values_(d, 2), i = v.length;
  while (i > 0) {
    if (o[v[i - 1][0]] && o[v[i - 1][0]].gen === v[i - 1][1]) { i--; continue; }
    var end = i; while (i > 0 && !(o[v[i - 1][0]] && o[v[i - 1][0]].gen === v[i - 1][1])) i--;
    if (end - i >= d.getMaxRows()) d.insertRowsAfter(d.getMaxRows(), 1);
    d.deleteRows(i + 1, end - i);
  }
}
function get_(q) {
  var x = index_()[q.k]; if (!x) return { err: 'हा महिना Sheet मध्ये नाही' };
  var p = values_(hidden_('_data'), 4).filter(function (r) { return r[0] === q.k && r[1] === x.gen; }).sort(function (a, b) { return a[2] - b[2]; });
  return { ok: 1, hash: x.hash, savedAt: x.savedAt, data: p.map(function (r) { return String(r[3]).slice(1); }).join('') };
}
function del_(q) {
  var o = index_(); delete o[q.k]; saveIndex_(o); sweep_(hidden_('_data'), o);
  book_().getSheets().forEach(function (s) { var n = s.getName(); if (n.charAt(0) !== '_' && n.slice(-5) === ' ' + q.k.slice(0, 4) && s.getLastRow() > 1) tab_({ name: n, rows: [] }, q.k); });
  return { ok: 1 };
}
// वाचता येणारा तक्ता: त्या महिन्याच्या ओळी बदलतो, बाकी तशाच
function tab_(t, key) {
  var s = book_().getSheetByName(t.name); if (!s && !t.rows.length) return;
  if (!s) s = book_().insertSheet(t.name, 0);
  var last = s.getLastRow(), head = t.headers || s.getRange(1, 1, 1, s.getLastColumn()).getValues()[0], w = head.length;
  var old = last > 1 ? s.getRange(2, 1, last - 1, w).getValues().filter(function (r) { return r[0] && r[0] !== key; }) : [];
  var rows = old.concat(t.rows.map(function (r) { return r.map(function (c) { c = String(c == null ? '' : c).slice(0, 45000); return /^[=+]/.test(c) ? ' ' + c : c; }); }));
  var P = ['बेला', 'बोरी', 'एमआयडीसी'], atro = head[2] === 'SC / ST';
  var part = function (r) { return /SC/.test(r[2]) ? 0 : r[2] === 'ST' ? 1 : 2; }, cmp = function (a, b) { return a < b ? -1 : a > b ? 1 : 0; };
  rows = rows.map(function (r, i) { return { r: r, i: i }; }).sort(function (a, b) {
    return (atro ? part(a.r) - part(b.r) || P.indexOf(a.r[3]) - P.indexOf(b.r[3]) : 0) || cmp(a.r[0], b.r[0]) || a.i - b.i;
  }).map(function (x) { return x.r; });
  var c = [0, 0, 0]; rows.forEach(function (r, i) { r[1] = String(atro ? ++c[part(r)] : i + 1); });
  write_(s, 1, [head]); write_(s, 2, rows);
  if (last > rows.length + 1) s.getRange(rows.length + 2, 1, last - rows.length - 1, w).clearContent();
  s.setFrozenRows(1); s.getRange(1, 1, 1, w).setFontWeight('bold').setBackground('#DCE6F2');
  if (rows.length) s.getRange(2, 1, rows.length, w).setVerticalAlignment('top').setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP);
}
