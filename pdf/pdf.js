/* बी-पार्ट सारथी: रजिस्टरची PDF. ब्राउझरमध्येच तयार होते, कुठेही पाठवली जात नाही.
   देवनागरी अक्षरजोडणी HarfBuzz ने, फॉन्ट Noto Sans Devanagari (फाईलमध्येच जोडलेला). */
import * as hb from './hb.js';

const url = f => new URL(f, import.meta.url);
let ready = null;
async function loadFont(file, name) {
  const r = await fetch(url(file)); if (!r.ok) throw new Error('PDF चा फॉन्ट मिळाला नाही');
  const buf = await r.arrayBuffer(), face = new hb.Face(new hb.Blob(buf)), dv = new DataView(buf), T = {};
  for (let i = 0, n = dv.getUint16(4); i < n; i++) { const o = 12 + i * 16; T[String.fromCharCode(dv.getUint8(o), dv.getUint8(o + 1), dv.getUint8(o + 2), dv.getUint8(o + 3))] = dv.getUint32(o + 8); }
  const upm = dv.getUint16(T.head + 18), nh = dv.getUint16(T.hhea + 34), adv = g => dv.getUint16(T.hmtx + Math.min(g, nh - 1) * 4) * 1000 / upm;
  return { name, buf, font: new hb.Font(face), upm, adv, used: new Map(), cache: new Map(), asc: dv.getInt16(T.hhea + 4) * 1000 / upm, desc: dv.getInt16(T.hhea + 6) * 1000 / upm, bbox: [36, 38, 40, 42].map(o => Math.round(dv.getInt16(T.head + o) * 1000 / upm)) };
}
function init() { return ready || (ready = Promise.all([loadFont('NotoSansDevanagari-Regular.ttf', 'F1'), loadFont('NotoSansDevanagari-Bold.ttf', 'F2')]).then(f => ({ F: f, buf: new hb.Buffer() })).catch(e => { ready = null; throw e; })); }

const hex4 = n => n.toString(16).padStart(4, '0'), num = n => String(Math.round(n * 100) / 100);
const u16 = s => { let o = ''; for (let i = 0; i < s.length; i++) o += hex4(s.charCodeAt(i)); return o; };
async function deflate(u8) {
  if (typeof CompressionStream === 'undefined') return null;
  return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
}

/* model.book: बांधणीची प्रत (मुखपृष्ठ, अनुक्रमणिका, बांधणीची जागा, शोध सूची). रकान्यातील \u0002 ने सुरू होणारी ओळ ठळक.
   model: buildDocx चाच model. o: {tick(पान), foot} -> Uint8Array */
export async function makePdf(model, o = {}) {
  const R = await init(), [REG, BOLD] = R.F, B = model.book || null, W = B && B.legal ? 1008 : 841.89, H = B && B.legal ? 612 : 595.28, G = B ? 40 : 0, MX = 30 + G, TOP = B ? 50 : 30, BOT = 34, UW = W - MX - 30;
  const at = [], secs = [];  // at: [[ठाणे, क्रमांक], पान]; secs: अनुक्रमणिकेच्या ओळी {t, n, p, l: 0 हेड / 1 उपहेड, k: हेडचा क्रमांक}
  let cur = null, top = 0;
  R.F.forEach(f => f.used.clear());
  // एक शब्द: रुंदी (1/1000 em) आणि PDF आदेश
  function word(f, t) {
    let w = f.cache.get(t);
    if (!w) {
      R.buf.clearContents(); R.buf.addText(t); R.buf.guessSegmentProperties(); hb.shape(f.font, R.buf);
      const g = R.buf.getGlyphInfosAndPositions(), k = 1000 / f.upm, seq = []; let pen = 0, cur = 0;
      const cl = [...new Set(g.map(x => x.cluster))].sort((a, b) => a - b);
      g.forEach((x, i) => {
        const id = x.codepoint, want = pen + (x.xOffset || 0) * k, a = f.adv(id), first = !i || g[i - 1].cluster !== x.cluster, nx = cl[cl.indexOf(x.cluster) + 1];
        seq.push({ id, adj: cur - want, y: (x.yOffset || 0) * k, u: first ? t.slice(x.cluster, nx === undefined ? t.length : nx) : '' });
        cur = want + a; pen += (x.xAdvance || 0) * k;
      });
      w = { w: pen, seq, tail: cur - pen }; f.cache.set(t, w); if (f.cache.size > 60000) f.cache.clear();
    }
    w.seq.forEach(q => { if (!f.used.has(q.id)) f.used.set(q.id, q.u); });
    return w;
  }
  const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('mr', { granularity: 'grapheme' }) : null;
  const graph = s => seg ? [...seg.segment(s)].map(x => x.segment) : s.match(/[\s\S][\u0900-\u0903\u093a-\u094f\u0951-\u0957\u0962\u0963\u200c\u200d]*/g) || [];
  // ओळी पाडणे
  function wrap(f, text, size, width) {
    const out = [], sp = word(f, ' ').w * size / 1000;
    String(text == null ? '' : text).split(/\n+/).map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean).forEach(p => {
      let line = [], lw = 0; const put = (t, w) => { if (line.length && lw + sp + w > width) { out.push({ t: line.join(' '), w: lw }); line = []; lw = 0; } lw += (line.length ? sp : 0) + w; line.push(t); };
      p.split(' ').forEach(t => {
        const w = word(f, t).w * size / 1000; if (w <= width) { put(t, w); return; }
        // रकान्यापेक्षा लांब शब्द: शक्यतो , / - नंतर, नाहीतर अक्षरानंतर तोडणे
        let part = ''; (t.match(/[^,\/\-()]+[,\/\-()]*|[,\/\-()]+/g) || [t]).forEach(piece => {
          if (word(f, part + piece).w * size / 1000 <= width) { part += piece; return; }
          if (part) { put(part, word(f, part).w * size / 1000); part = ''; }
          if (word(f, piece).w * size / 1000 <= width) { part = piece; return; }
          graph(piece).forEach(c => { if (part && word(f, part + c).w * size / 1000 > width) { put(part, word(f, part).w * size / 1000); part = ''; } part += c; });
        });
        if (part) put(part, word(f, part).w * size / 1000);
      });
      if (line.length) out.push({ t: line.join(' '), w: lw });
    });
    return out.length ? out : [{ t: '', w: 0 }];
  }
  const cell = (f, t, size, width) => B && String(t).includes('\u0002') ? String(t).split('\n').flatMap(q => q[0] === '\u0002' ? wrap(BOLD, q.slice(1), size, width).map(l => (l.b = 1, l)) : wrap(f, q, size, width)) : wrap(f, t, size, width);
  /* --- पाने --- */
  const pages = []; let P, y;
  const page = () => { P = []; P.hd = cur; pages.push(P); y = TOP; if (o.tick) o.tick(pages.length); };
  const Y = v => num(H - v);
  function text(f, size, x, base, t, col) {
    if (!t) return; const a = []; let ts = 0, run = '', arr = [], pend = 0;
    const flush = () => { if (run) { arr.push('<' + run + '>'); run = ''; } }, end = () => { flush(); if (arr.length) a.push('[' + arr.join('') + ']TJ'); arr = []; };
    t.split(' ').forEach((w, i) => { const q = word(f, w); if (i) { const s = word(f, ' ').seq[0]; if (ts) { end(); ts = 0; a.push('0 Ts'); } if (Math.abs(pend) > .5) { flush(); arr.push(num(pend)); } pend = 0; run += hex4(s.id); }
      q.seq.forEach(g => { const adj = g.adj + pend, r = Math.round(g.y * size / 10) / 100; pend = 0; if (r !== ts) { end(); ts = r; a.push(num(r) + ' Ts'); } if (Math.abs(adj) > .5) { flush(); arr.push(num(adj)); } run += hex4(g.id); }); pend = q.tail; });
    end(); if (ts) a.push('0 Ts');
    P.push('/Span<</ActualText<feff' + u16(t) + '>>>BDC BT /' + f.name + ' ' + size + ' Tf ' + (col || '0.07 0.11 0.18') + ' rg ' + num(x) + ' ' + Y(base) + ' Td ' + a.join(' ') + ' ET EMC');
  }
  const rect = (x, t, w, h, col) => P.push(col + ' rg ' + num(x) + ' ' + Y(t + h) + ' ' + num(w) + ' ' + num(h) + ' re f');
  const rgb = h => [0, 2, 4].map(i => num(parseInt(h.slice(i, i + 2), 16) / 255)).join(' ');
  const LH = 1.42, PADY = 3;
  function lines(L, f, size, x, top, w, al, col) { L.forEach((l, i) => text(l.b ? BOLD : f, size, al === 'center' ? x + (w - l.w) / 2 : al === 'right' ? x + w - l.w : x, top + size * (LH * i + 1.06), l.t, col)); }
  function para(t, f, size, al, col, before, after) { const L = wrap(f, t, size, UW); if (y + (before || 0) + L.length * size * LH > H - BOT) page(); y += before || 0; lines(L, f, size, MX, y, UW, al, col); y += L.length * size * LH + (after || 0); }
  if (B) ; else page();
  if (B) ; else if (model.cover) {
    y = 130; rect(MX, 104, UW, 3, rgb('1F3864'));
    model.cover.forEach((t, i) => para(t, BOLD, i === 2 ? 28 : i === 0 || i === 3 ? 18 : 14, 'center', i === 2 ? rgb('1F3864') : null, i ? 10 : 0, 8)); rect(MX, y + 18, UW, 3, rgb('1F3864'));
  } else if (model.titles && model.titles.length) {
    model.titles.forEach((t, i) => para(t, i > 1 ? REG : BOLD, i === 0 ? 12 : i === 1 ? 16 : 10.5, 'center', i === 1 ? rgb('1F3864') : null, 0, 1)); y += 4; rect(MX, y, UW, 1.5, rgb('1F3864')); y += 10;
  }
  let n = model.cover && !B ? 1 : 0, beat = performance.now();
  for (const sec of model.sections) {
    const cn = sec.noCount ? 0 : sec.n || sec.rows.length, inn = !!(sec.main && !sec.mainN), brk = B ? n > 0 && !inn && !sec.join : model.flow ? !!sec.pageBreak && n > 0 : n > 0 && !sec.join;
    if (B) { if (!inn) top++; cur = { k: top, t: sec.main || sec.title, s: sec.main ? sec.title : '' }; if (!n) page(); }
    if (brk) page(); else if (n) y += 12;
    if (y > H - BOT - (B ? 130 : 90)) page();
    const bar = (t, big) => { const z = big ? 12.5 : 11.5, L = wrap(BOLD, t, z, UW - 16), h = L.length * z * LH + 6; rect(MX, y, UW, h, rgb(big ? '1F3864' : 'E9EFF8')); if (!big) rect(MX, y, 3.5, h, rgb('1F3864')); lines(L, BOLD, z, MX + 10, y + 3, UW - 16, 'left', big ? '1 1 1' : rgb('1F3864')); y += h + 5; };
    const add = (t, c, l) => { if (B) secs.push({ t, n: c, p: pages.length, l, k: top }); };
    if (B && sec.mainN) { add(sec.main, sec.mainN, 0); bar(sec.main + '   (' + sec.mainN + ')', 1); }
    if (sec.title) { add(sec.title, cn, sec.main ? 1 : 0); bar(sec.title + (model.flow || !cn ? '' : '   (' + cn + ')'), B && !sec.main); }
    // groups: दोन ओळींचे शीर्षक. 1 = एकच रकाना (दोन्ही ओळी), [नाव, n] = n रकान्यांवर एक नाव
    const PADX = sec.pad || 3.5, gs = []; if (sec.groups) sec.groups.reduce((i, g) => { gs.push(g === 1 ? { i, n: 1 } : { i, n: g[1], t: g[0] }); return i + (g === 1 ? 1 : g[1]); }, 0);
    const tw = UW * (sec.widthPct || 1), sum = sec.weights.reduce((a, b) => a + b, 0), cw = sec.weights.map(w => w * tw / sum), x0 = MX + (UW - tw) / 2, cx = cw.map((_, i) => x0 + cw.slice(0, i).reduce((a, b) => a + b, 0));
    const size = Math.round((sec.size || 9.5) * 8.6) / 10; let hs = Math.min(size + .2, 9.5);
    sec.headers.forEach((h, i) => String(h).split(/\s+/).forEach(w => { const q = word(BOLD, w).w * hs / 1000, m = cw[i] - 2 * PADX + 1; if (q > m) hs = Math.max(6, hs * m / q - .02); }));   // शीर्षकातील शब्द मध्येच तुटू नये
    const grid = (top, h, one) => { P.push(rgb('9FB0C6') + ' RG .5 w ' + num(x0) + ' ' + Y(top + h) + ' ' + num(tw) + ' ' + num(h) + ' re S'); if (!one) for (let i = 1; i < cw.length; i++) P.push(num(cx[i]) + ' ' + Y(top) + ' m ' + num(cx[i]) + ' ' + Y(top + h) + ' l S'); if (!one) gs.forEach(g => { if (g.t) P.push(rgb('1F3864') + ' RG .8 w ' + num(cx[g.i]) + ' ' + Y(top) + ' m ' + num(cx[g.i]) + ' ' + Y(top + h) + ' l S'); }); };
    const HL = sec.headers.map((h, i) => wrap(BOLD, h, hs, cw[i] - 2 * PADX + 1)), hh = Math.max(...HL.map(l => l.length)) * hs * LH + 2 * PADY + 1, gh = gs.length ? 15 : 0;
    const head = () => {
      const fg = B ? rgb('1F3864') : '1 1 1', H2 = hh + gh; rect(x0, y, tw, H2, rgb(B ? 'DCE6F2' : '1F3864'));
      HL.forEach((l, i) => { const one = !gs.some(g => g.t && i >= g.i && i < g.i + g.n), t = one ? y : y + gh, h = one ? H2 : hh; lines(l, BOLD, hs, cx[i] + PADX, t + (h - l.length * hs * LH) / 2, cw[i] - 2 * PADX, 'center', fg); });
      if (gh) { gs.forEach(g => { if (!g.t) return; const w = cw.slice(g.i, g.i + g.n).reduce((a, b) => a + b, 0); lines(wrap(BOLD, g.t, 7.6, w), BOLD, 7.6, cx[g.i], y + 2.2, w, 'center', fg); }); const ln = (a, b, c, d) => P.push(num(a) + ' ' + Y(b) + ' m ' + num(c) + ' ' + Y(d) + ' l S'); grid(y, H2, 1); ln(cx[gs.find(g => g.t).i], y + gh, x0 + tw, y + gh);
        gs.forEach(g => { for (let k = 1; k < g.n; k++) ln(cx[g.i + k], y + gh, cx[g.i + k], y + H2); if (!g.t && g.i) ln(cx[g.i], y, cx[g.i], y + H2); }); P.push(rgb('1F3864') + ' RG .8 w'); gs.forEach(g => { if (g.t) ln(cx[g.i], y, cx[g.i], y + H2); }); }
      else grid(y, hh);
      y += H2;
    };
    const split = B && sec.sub && sec.rows[0] && sec.rows[0].band; if (!split) head(); let z = 0;
    for (const r of sec.rows) {
      if (performance.now() - beat > 60) { await new Promise(k => setTimeout(k, 0)); beat = performance.now(); }
      if (split && r.band) {                                                          // उपहेड = स्वतंत्र तक्ता
        const m = r.band.match(/^(.*?)\s*\((\d+)\)$/), t = m ? m[1] : r.band; if (z) y += 12; cur = { k: top, t: sec.main || sec.title, s: t };
        if (y > H - BOT - 130) page(); add(t, m ? +m[2] : 0, 1); bar(t + (m ? '   (' + m[2] + ')' : '')); head(); z = 0; continue;
      }
      if (r.band) { const L = wrap(BOLD, r.band, size, tw - 2 * PADX), h = L.length * size * LH + 2 * PADY; if (y + h + 40 > H - BOT) { page(); head(); } rect(x0, y, tw, h, rgb(r.shade || 'DCE6F2')); lines(L, BOLD, size, x0 + PADX, y + PADY, tw, 'left'); grid(y, h, 1); y += h; z = 0; continue; }
      const c = Array.isArray(r) ? r : r.c, bold = !Array.isArray(r) && r.bold, f = bold ? BOLD : REG, al = i => sec.aligns ? sec.aligns[i] || 'center' : i < 2 ? 'center' : 'left', full = H - BOT - TOP - hh - gh;
      const pk = sec.key && sec.key(c);
      let L = c.map((t, i) => cell(f, t, size, cw[i] - 2 * PADX)), nl = Math.max(...L.map(l => l.length)), from = 0;
      if (y + nl * size * LH + 2 * PADY > H - BOT && (nl * size * LH + 2 * PADY <= full || y + 60 > H - BOT)) { page(); head(); }
      if (pk) at.push([pk, pages.length]);
      while (from < nl) {                                                             // एका पानात न मावणारी नोंद पुढच्या पानावर चालू राहते
        const fit = Math.max(1, Math.min(nl - from, Math.floor((H - BOT - y - 2 * PADY) / (size * LH)))), h = fit * size * LH + 2 * PADY;
        if (r.shade) rect(x0, y, tw, h, rgb(r.shade)); else if (z % 2) rect(x0, y, tw, h, rgb('F7F9FC'));
        L.forEach((l, i) => lines(l.slice(from, from + fit), f, size, cx[i] + PADX, y + PADY, cw[i] - 2 * PADX, al(i))); grid(y, h); y += h; from += fit; if (from < nl) { page(); head(); }
      }
      z++;
    }
    if (sec.note) para(sec.note, REG, 8, 'left', rgb('595959'), 4, 0); n++;
  }
  if (!model.sections.length) para('नोंदी नाहीत', REG, 11, 'center', null, 20);
  if (!B) pages.forEach((q, i) => { P = q; const t = 'पान ' + (i + 1) + ' / ' + pages.length, w = wrap(REG, t, 8, 200)[0]; rect(MX, H - 25, UW, .6, rgb('9FB0C6')); text(REG, 8, W - MX - w.w, H - 13, t, rgb('595959')); if (o.foot) text(REG, 8, MX, H - 13, o.foot, rgb('595959')); });
  else {
    const NV = rgb('1F3864'), GY = rgb('595959'), GOLD = rgb('B08D3C'), nb = pages.length, C = (t, f, size, base, col) => { const w = wrap(f, t, size, UW)[0]; text(f, size, MX + (UW - w.w) / 2, base, w.t, col); }, Rt = (t, f, size, x, base, col) => { const w = wrap(f, t, size, 400)[0]; text(f, size, x - w.w, base, w.t, col); };
    // मुख्य पाने: वर head चे नाव, खाली पान क्रमांक, बाहेरच्या कडेला head चा क्रमांक
    const body = pages.splice(0);
    body.forEach((q, i) => { P = q; const x = q.hd, ty = TOP + (H - TOP - BOT - 26) * (top > 1 ? (x.k - 1) / (top - 1) : 0);
      text(BOLD, 9, MX, 34, wrap(BOLD, x.t + (x.s && x.s !== x.t ? '  ›  ' + x.s : ''), 9, UW - 150)[0].t, NV); Rt(B.run, REG, 8.5, MX + UW, 34, GY); rect(MX, 40, UW, .8, NV); rect(MX, H - 25, UW, .6, rgb('9FB0C6')); C('– ' + (i + 1) + ' –', BOLD, 10, H - 11, NV); text(REG, 8, MX, H - 12, o.foot || '', GY); Rt('एकूण पाने ' + nb, REG, 8, MX + UW, H - 12, GY);
      const ex = B.duplex && i % 2 ? MX - 23 : MX + UW + 6; rect(ex, ty, 17, 24, NV); const w = wrap(BOLD, String(x.k), 9.5, 30)[0]; text(BOLD, 9.5, ex + (17 - w.w) / 2, ty + 15.5, w.t, '1 1 1'); });
    /* मुखपृष्ठ */
    P = []; pages.push(P); const bx = (d, lw, col) => P.push(col + ' RG ' + lw + ' w ' + num(MX - 4 + d) + ' ' + num(28 + d) + ' ' + num(UW + 8 - 2 * d) + ' ' + num(H - 56 - 2 * d) + ' re S');
    bx(0, 3, NV); bx(7, .8, GOLD); C(B.office[0], BOLD, 19, 92, NV); C(B.office[1], REG, 13.5, 116, GY); rect(MX + UW / 2 - 60, 134, 120, 1.6, GOLD);
    C(B.title, BOLD, 42, 222, NV); C(B.sub, REG, 16, 258, GY); C('सन ' + B.year, BOLD, 64, 346, NV);
    const cw = Math.min(150, (UW - 80) / B.tiles.length - 10), sx = MX + (UW - B.tiles.length * (cw + 10) + 10) / 2; B.tiles.forEach((t, i) => { const x = sx + i * (cw + 10); P.push(rgb('9FB0C6') + ' RG .8 w ' + num(x) + ' ' + Y(456) + ' ' + num(cw) + ' 58 re S'); let w = wrap(BOLD, t[1], 23, cw)[0]; text(BOLD, 23, x + (cw - w.w) / 2, 426, w.t, NV); w = wrap(REG, t[0], 11, cw)[0]; text(REG, 11, x + (cw - w.w) / 2, 447, w.t, GY); });
    C(B.scope, BOLD, 14, 500, NV); C(B.vol, REG, 11.5, 524, GY);
    /* प्रमाणपत्र */
    // पानाच्या मध्यभागी दुहेरी चौकटीत; सही फक्त SDPO ची
    P = []; pages.push(P); const qw = Math.min(UW - 60, 640), qh = 400, qx = MX + (UW - qw) / 2, qy = (H - qh) / 2, fr = (d, lw, col) => P.push(col + ' RG ' + lw + ' w ' + num(qx + d) + ' ' + Y(qy + qh - d) + ' ' + num(qw - 2 * d) + ' ' + num(qh - 2 * d) + ' re S');
    rect(qx, qy, qw, qh, rgb('FBFCFE')); fr(0, 2.6, NV); fr(7, .8, GOLD);
    [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(c => rect(qx + 12 + c[0] * (qw - 34), qy + 12 + c[1] * (qh - 34), 10, 10, GOLD));
    C(B.office[0], BOLD, 14, qy + 50, NV); C(B.office[1], REG, 11, qy + 68, GY); C('प्रमाणपत्र', BOLD, 32, qy + 118, NV); rect(MX + UW / 2 - 55, qy + 134, 110, 1.6, GOLD);
    wrap(REG, 'प्रमाणित करण्यात येते की, या रजिस्टरमध्ये ' + B.scope + ' येथे ' + B.period + ' या कालावधीत दाखल झालेल्या ' + (B.total + ' यांची').replace(/गुन्हे यांची$/, 'गुन्ह्यांची') + ' हेडनिहाय नोंद असून, त्यात पान क्रमांक 1 ते ' + nb + ' अशी एकूण ' + nb + ' पाने आहेत.', 15, qw - 110).forEach((l, i) => text(REG, 15, MX + (UW - l.w) / 2, qy + 174 + i * 27, l.t, null));
    const sx2 = qx + qw - 262, Sg = (t, f, z, b, c) => { const w = wrap(f, t, z, 222)[0]; text(f, z, sx2 + (222 - w.w) / 2, b, w.t, c); }; rect(sx2, qy + qh - 74, 222, .9, NV); Sg('उपविभागीय पोलीस अधिकारी', BOLD, 13, qy + qh - 54, NV); Sg(B.office[0].replace(/^.*,\s*/, '') + ', ' + B.office[1], REG, 11, qy + qh - 36, GY); text(REG, 12, qx + 42, qy + qh - 54, 'दिनांक:       /       / 20', GY);
    const cap = (t, s2) => { P = []; pages.push(P); text(BOLD, 20, MX, 52, t, NV); if (s2) Rt(s2, REG, 10, MX + UW, 52, GY); rect(MX, 62, UW, 1.5, NV); };
    /* अनुक्रमणिका: दोन स्तंभ */
    const per = 21, col2 = (UW - 26) / 2; for (let a = 0; a < secs.length; a += per * 2) { cap('अनुक्रमणिका' + (a ? ' (पुढे)' : ''), 'हेडचा क्रमांक पानाच्या बाहेरच्या कडेला गडद चौकटीत आहे'); [0, 1].forEach(c => { const x = MX + c * (col2 + 26), L = secs.slice(a + c * per, a + (c + 1) * per); if (!L.length) return; text(BOLD, 9.5, x, 82, 'क्र.  हेड / उपहेड', GY); Rt('संख्या', BOLD, 9.5, x + col2 - 46, 82, GY); Rt('पान', BOLD, 9.5, x + col2, 82, GY);
      L.forEach((q, i) => { const b = 102 + i * 21.4, f = q.l ? REG : BOLD, tx = x + (q.l ? 38 : 24), w = wrap(f, q.t, 10.5, x + col2 - 78 - tx); if (!q.l) { rect(x - 4, b - 14, col2 + 8, 20, rgb('EDF2FA')); Rt(String(q.k), BOLD, 10.5, x + 16, b, NV); } text(f, 10.5, tx, b, w[0].t + (w.length > 1 ? '…' : ''), null); if (q.n) Rt(String(q.n), f, 10.5, x + col2 - 46, b, null); Rt(String(q.p), BOLD, 11, x + col2, b, NV); }); }); }
    /* शोध सूची: गुन्हा क्रमांक -> पान */
    const back = [], front = pages.splice(0), g = {}; at.forEach(q => { const k = q[0]; (g[k[0]] = g[k[0]] || []).push([k[1], q[1]]); });
    Object.keys(g).forEach(k => { const L = g[k].sort((a, b) => a[0] - b[0]), nc = 9, nr = 27, w = UW / nc; for (let a = 0; a < L.length; a += nc * nr) { cap('शोध सूची: ' + k + (a ? ' (पुढे)' : ''), 'गुन्हा क्रमांक आणि त्याचे पान'); const S = L.slice(a, a + nc * nr), rows = Math.max(12, Math.min(nr, Math.ceil(S.length / nc)));
      for (let c = 0; c * rows < S.length; c++) { const x = MX + c * w; rect(x, 70, w - 8, 16, NV); text(BOLD, 8.5, x + 5, 81.5, 'गु.क्र.', '1 1 1'); Rt('पान', BOLD, 8.5, x + w - 13, 81.5, '1 1 1'); S.slice(c * rows, (c + 1) * rows).forEach((q, i) => { const b = 100 + i * 17; if (i % 2) rect(x, b - 12, w - 8, 17, rgb('F3F6FB')); text(BOLD, 10.5, x + 5, b, String(q[0]), null); Rt(String(q[1]), REG, 10.5, x + w - 13, b, NV); }); } } });
    back.push(...pages.splice(0)); if (B.duplex && front.length % 2) front.push([]); pages.push(...front, ...body, ...back);
    // दोन्ही बाजूंनी छपाई: सम पानाची बांधणीची जागा उजवीकडे
    if (B.duplex) pages.forEach((q, i) => { if (i % 2) q.unshift('1 0 0 1 -' + G + ' 0 cm'); });
  }
  /* --- फाईल --- */
  const enc = new TextEncoder(), parts = [], off = []; let pos = 0;
  const raw = u => { parts.push(u); pos += u.length; }, str = s => raw(enc.encode(s));
  const obj = async (i, body, stream) => { off[i] = pos; if (!stream) { str(i + ' 0 obj\n' + body + '\nendobj\n'); return; } const z = await deflate(stream), d = z || stream; str(i + ' 0 obj\n<<' + body + (z ? '/Filter/FlateDecode' : '') + '/Length ' + d.length + '>>stream\n'); raw(d); str('\nendstream\nendobj\n'); };
  str('%PDF-1.5\n'); raw(new Uint8Array([37, 226, 227, 207, 211, 10]));
  const base = 14; await obj(1, '<</Type/Catalog/Pages 2 0 R/Lang(mr-IN)/ViewerPreferences<</DisplayDocTitle true>>>>');
  await obj(2, '<</Type/Pages/Count ' + pages.length + '/Kids[' + pages.map((_, i) => base + i * 2 + ' 0 R').join(' ') + ']>>');
  await obj(3, '<</Title<feff' + u16(o.title || '') + '>/Producer(B Part Sarthi)>>');
  for (let k = 0; k < 2; k++) {
    const f = R.F[k], b = 4 + k * 5, ids = [...f.used.keys()].sort((p, q) => p - q), nm = 'NotoSansDevanagari-' + (k ? 'Bold' : 'Regular');
    await obj(b, '<</Type/Font/Subtype/Type0/BaseFont/' + nm + '/Encoding/Identity-H/DescendantFonts[' + (b + 1) + ' 0 R]/ToUnicode ' + (b + 4) + ' 0 R>>');
    await obj(b + 1, '<</Type/Font/Subtype/CIDFontType2/BaseFont/' + nm + '/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/CIDToGIDMap/Identity/FontDescriptor ' + (b + 2) + ' 0 R/DW 0/W[' + ids.map(g => g + '[' + num(f.adv(g)) + ']').join('') + ']>>');
    await obj(b + 2, '<</Type/FontDescriptor/FontName/' + nm + '/Flags 4/FontBBox[' + f.bbox.join(' ') + ']/ItalicAngle 0/Ascent ' + num(f.asc) + '/Descent ' + num(f.desc) + '/CapHeight 714/StemV ' + (k ? 140 : 80) + '/FontFile2 ' + (b + 3) + ' 0 R>>');
    await obj(b + 3, '/Length1 ' + f.buf.byteLength, new Uint8Array(f.buf));
    const m = ids.filter(g => f.used.get(g)), ch = []; for (let i = 0; i < m.length; i += 100) ch.push(m.slice(i, i + 100));
    await obj(b + 4, '', enc.encode('/CIDInit/ProcSet findresource begin 12 dict begin begincmap/CIDSystemInfo<</Registry(Adobe)/Ordering(UCS)/Supplement 0>>def/CMapName/A def/CMapType 2 def 1 begincodespacerange<0000><ffff>endcodespacerange\n' + ch.map(c => c.length + ' beginbfchar\n' + c.map(g => '<' + hex4(g) + '><' + u16(f.used.get(g)) + '>').join('\n') + '\nendbfchar\n').join('') + 'endcmap CMapName currentdict/CMap defineresource pop end end'));
  }
  for (let i = 0; i < pages.length; i++) {
    await obj(base + i * 2, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + W + ' ' + H + ']/Resources<</Font<</F1 4 0 R/F2 9 0 R>>>>/Contents ' + (base + i * 2 + 1) + ' 0 R>>');
    await obj(base + i * 2 + 1, '', enc.encode(pages[i].join('\n')));
  }
  const N = base + pages.length * 2, xr = pos;
  str('xref\n0 ' + N + '\n0000000000 65535 f \n' + Array.from({ length: N - 1 }, (_, i) => String(off[i + 1]).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer<</Size ' + N + '/Root 1 0 R/Info 3 0 R>>\nstartxref\n' + xr + '\n%%EOF\n');
  return { blob: new Blob(parts, { type: 'application/pdf' }), pages: pages.length };
}
