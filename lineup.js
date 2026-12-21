/* ---------- 試合のメンバー（先発・ベンチ・評価・カード） ---------- */
const FORMATIONS = ['4-4-2', '4-3-3', '4-2-3-1', '4-1-4-1', '4-3-2-1', '4-5-1', '3-5-2', '3-4-3', '3-4-2-1', '3-4-1-2', '5-3-2', '5-4-1', '4-1-2-1-2', '4-4-1-1'];
const CARD_LABEL = { Y: '🟨', YY: '🟨🟨', R: '🟥' };
function cleanLineup(list) {
  const int = (v, lo, hi, d = null) => Number.isInteger(v) && v >= lo && v <= hi ? v : d;
  const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  return (Array.isArray(list) ? list : []).slice(0, 40).filter(e => e && str(e.name, 30)).map(e => ({
    pid: /^[a-z0-9]{6,30}$/.test(e.pid) ? e.pid : null, name: str(e.name, 30), num: int(e.num, 1, 99), pos: str(e.pos, 4),
    st: !!e.st, cap: !!e.cap, on: int(e.on, 1, 130), off: int(e.off, 1, 130), min: int(e.min, 0, 130, 0),
    rating: typeof e.rating === 'number' && e.rating >= 0 && e.rating <= 10 ? Math.round(e.rating * 10) / 10 : null,
    card: ['Y', 'YY', 'R'].includes(e.card) ? e.card : ''
  }));
}
/* 出場時間：先発は交代で下がった分まで、ベンチは出た分だけ */
function playedMin(e) {
  if (e.min) return e.min;
  if (e.st) return e.off || 90;
  return e.on ? Math.max(0, 90 - e.on + 1) : 0;
}
const luKey = (e, i) => e.pid ? e.pid : 'x' + i;
function lineupRows(c, f) {
  const lu = f.lineup || [], have = new Set(lu.map(e => e.pid).filter(Boolean));
  return [...lu.map((e, i) => ({ e, i })), ...squad(c).filter(p => !have.has(p.id)).map(p => ({ p }))];
}
function lineupSection(c, f) {
  const lu = f.lineup || [], st = lu.filter(e => e.st).length;
  const row = r => {
    if (!r.e) return `<div class="lurow off"><button class="lust" data-act="lu_cycle" data-v="p${esc(r.p.id)}">―</button><span class="lun"><b>${r.p.num ?? ''}</b> ${esc(r.p.name)}<small>${r.p.pos}</small></span></div>`;
    const e = r.e;
    return `<div class="lurow"><button class="lust ${e.st ? 'on' : 'bn'}" data-act="lu_cycle" data-v="e${r.i}">${e.st ? '先発' : 'ベンチ'}</button><span class="lun"><b>${e.num ?? ''}</b> ${esc(e.name)}${e.pid ? '' : ' <i class="upd">新規</i>'}<small>${esc(e.pos || '')}${e.on ? ' ' + e.on + '分IN' : ''}${e.off ? ' ' + e.off + '分OUT' : ''}</small></span>
      <span class="luc"><button data-act="lu_rate" data-v="${r.i}">${e.rating != null ? e.rating.toFixed(1) : '評価'}</button><button data-act="lu_min" data-v="${r.i}">${playedMin(e)}分</button><button data-act="lu_cap" data-v="${r.i}" aria-pressed="${e.cap}">C</button><button data-act="lu_card" data-v="${r.i}">${CARD_LABEL[e.card] || '🟨'}</button></span></div>`;
  };
  return `${sec('出場メンバー', '先発 ' + st + '/11　入れなくてもOK')}
  <div class="picks"><label class="pick"><span>日付</span><input type="date" data-in="date" value="${esc(f.date || '')}" aria-label="試合の日付"></label>${pickBtn('lu_form', '', 'フォーメーション', f.form || '―')}</div>
  <p class="mu">左のボタンを押すごとに「先発→ベンチ→なし」と切り替わります。</p>
  <div class="lineup">${lineupRows(c, f).map(row).join('') || '<p class="mu">先に「選手」で選手を登録してください。</p>'}</div>`;
}
async function lineupAct(a, v, c) {
  if (!a.startsWith('lu_')) return false;
  const f = MF; if (!f) return true; f.lineup = f.lineup || [];
  const lu = f.lineup, done = () => { mDraft(c); render(true); return true; };
  if (a === 'lu_cycle') {
    if (v[0] === 'p') { const p = c.players.find(x => x.id === v.slice(1)); if (p) lu.push({ pid: p.id, name: p.name, num: p.num, pos: p.pos, st: lu.filter(e => e.st).length < 11, cap: !!p.captain, on: null, off: null, min: 0, rating: null, card: '' }); }
    else { const e = lu[+v.slice(1)]; if (e.st) { e.st = false; e.min = 0; } else lu.splice(+v.slice(1), 1); }
    return done();
  }
  if (a === 'lu_form') { const r = await wheel({ title: 'フォーメーション', value: f.form || null, options: () => [['', '未入力'], ...FORMATIONS.map(x => [x, x])] }); if (r !== undefined) f.form = r || ''; return done(); }
  const e = lu[+v];
  if (a === 'lu_rate') { const r = await wheel({ title: '評価点', value: e.rating, def: 7, options: () => [[null, '未入力'], ...range(4, 10, 0.1).map(x => [x, x.toFixed(1)])] }); if (r !== undefined) e.rating = r; }
  else if (a === 'lu_min') { const r = await wheel({ title: '出場時間（分）', value: playedMin(e), def: 90, options: () => range(0, 120).map(x => [x, x + '分']) }); if (r != null) e.min = r; }
  else if (a === 'lu_cap') { const on = !e.cap; lu.forEach(x => x.cap = false); e.cap = on; }
  else if (a === 'lu_card') e.card = { '': 'Y', Y: 'YY', YY: 'R', R: '' }[e.card];
  return done();
}

/* ---------- 写真・メモからの取り込み（試合の詳細） ---------- */
const personWords = s => s.normalize('NFKC').trim();
function parseEntry(c, raw, st) {
  let t = personWords(raw), cap = false;
  if (/\(\s*C\s*\)|（\s*C\s*）|キャプテン|(?<![A-Za-z])C(?![A-Za-z])$/.test(t)) { cap = true; t = t.replace(/\(\s*C\s*\)|キャプテン|(?<![A-Za-z])C$/g, ' '); }
  const n = t.match(/^\s*(\d{1,2})(?!\d)\s*/); let num = null;
  if (n) { num = +n[1]; t = t.slice(n[0].length); }
  let pos = '';
  t = t.replace(/(?<![A-Za-z])(GK|CB|RB|LB|CDM|CM|CAM|RM|LM|RW|LW|ST)(?![A-Za-z])/g, (_, q) => { pos = pos || q; return ' '; });
  const name = t.replace(/[()（）]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!name && num == null) return null;
  const hit = name ? (findPlayers(name, c.players)[0] || {}).p : null;
  const byNum = !hit && num != null ? c.players.find(p => inSquad(p) && p.num === num) : null;
  const p = hit || (byNum && (!name || byNum.name.toLowerCase().includes(name.toLowerCase().split(' ').pop())) ? byNum : null);
  return { pid: p ? p.id : null, name: p ? p.name : name, num: num ?? (p ? p.num : null), pos: pos || (p ? p.pos : ''), st, cap, on: null, off: null, min: 0, rating: null, card: '' };
}
function findEntry(c, lu, name) {
  const t = personWords(name).toLowerCase(); if (!t) return null;
  const hit = (findPlayers(name, c.players)[0] || {}).p;
  return lu.find(e => hit && e.pid === hit.id) || lu.find(e => e.name.toLowerCase() === t) || lu.find(e => e.name.toLowerCase().split(/\s+/).pop() === t.split(/\s+/).pop()) || null;
}
const listItems = s => s.split(/[,、]|\s\/\s|\n|;|；/).map(x => x.trim()).filter(Boolean);
function parseDetail(c, text) {
  const blocks = []; let cur = null;
  for (const line of text.normalize('NFKC').split('\n')) {
    const l = line.trim(); if (!l) continue;
    if (/^試合/.test(l)) { cur = { head: l.replace(/^試合\s*/, ''), lines: [] }; blocks.push(cur); } else if (cur) cur.lines.push(l);
  }
  const ctx = { comp: divName(c, myDiv(c)), round: null };
  return blocks.map(b => {
    let head = b.head, date = '', form = '';
    head = head.replace(/日付\s*:?\s*(\d{4})[-\/.年](\d{1,2})[-\/.月](\d{1,2})日?/, (_, y, m, d) => { date = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; return ' '; });
    head = head.replace(/形\s*:?\s*(\d(?:-\d){2,4})/, (_, f) => { form = f; return ' '; });
    const m = parseMatchLine(c, head, ctx);
    if (m.none) return { bad: b.head };
    const lu = []; m.date = date; m.form = form; m.lineup = lu;
    const evs = [];
    for (const l of b.lines) {
      const k = l.match(/^(先発|スタメン|ベンチ|控え|サブ|交代|カード|評価)\s*:?\s*(.*)$/); if (!k) continue;
      const body = k[2];
      if (/先発|スタメン/.test(k[1])) listItems(body).forEach(x => { const e = parseEntry(c, x, true); if (e) lu.push(e); });
      else if (/ベンチ|控え|サブ/.test(k[1])) listItems(body).forEach(x => { const e = parseEntry(c, x, false); if (e) lu.push(e); });
      else evs.push([k[1], body]);
    }
    for (const [k, body] of evs) for (const x of listItems(body)) {
      if (k === '交代') { const q = x.match(/(\d{1,3}(?:\+\d)?)\s*(?:分|')?\s*(.+?)\s*(?:→|->|=>|>|から)\s*(.+)/); if (!q) continue; const mm = parseInt(q[1], 10), o = findEntry(c, lu, q[2]), i = findEntry(c, lu, q[3]); if (o) o.off = mm; if (i) i.on = mm; if (!o || !i) m.warn.push('交代 ' + x); }
      else if (k === 'カード') { const q = x.match(/^(.+?)\s+(YY|Y|R|イエロー2枚|イエロー|レッド|黄|赤)\s*(?:(\d{1,3})\s*(?:分|'))?/); if (!q) continue; const e = findEntry(c, lu, q[1]); if (e) e.card = /YY|2枚/.test(q[2]) ? 'YY' : /R|レッド|赤/.test(q[2]) ? 'R' : 'Y'; else m.warn.push('カード ' + x); }
      else if (k === '評価') { const q = x.match(/^(.+?)\s+(\d{1,2}(?:\.\d)?)$/); if (!q) continue; const e = findEntry(c, lu, q[1]); if (e) e.rating = Math.min(10, +q[2]); else m.warn.push('評価 ' + x); }
    }
    lu.forEach(e => { if (!e.st && !e.on) e.min = 0; });
    m.luNew = lu.filter(e => !e.pid).length;
    if (!lu.some(e => e.st)) m.warn.push('先発の行がありません');
    return m;
  });
}
/* 保存のとき：選手が足りなければ登録、キャプテンと評価を反映 */
function applyLineup(c, x) {
  for (const e of x.lineup) {
    if (!e.pid && e.pos) { const p = { id: uid(), name: e.name, nick: '', pos: e.pos, subs: [], num: e.num, age: null, ageSeason: c.season, nat: null, height: null, weight: null, foot: '', ovr: null, fee: null, attrs: [null, null, null, null, null, null], captain: false, legend: false, loan: false, posY: 25, values: {}, stats: {}, left: null, away: false }; c.players.push(p); e.pid = p.id; }
    if (e.min === 0) e.min = 0;
  }
  const cap = x.lineup.find(e => e.cap && e.pid); if (cap) { const p = player(c, cap.pid); if (p) { c.players.forEach(q => q.captain = false); p.captain = true; } }
  const g = x.lineup.filter(e => e.rating != null).sort((a, b) => b.rating - a.rating)[0];
  if (g && !x.mom && g.pid) { x.mom = g.pid; x.momName = g.name; x.momRating = g.rating; }
}

/* 選手の成績：入力があればそれ、なければ試合の記録から */
function pStat(c, p, n) {
  if (p.stats[n]) return p.stats[n];
  let apps = 0, mins = 0, rs = [], goals = 0, assists = 0;
  for (const m of seasonMatches(c, n)) {
    const e = (m.lineup || []).find(x => x.pid === p.id);
    if (e) { const pm = playedMin(e); if (e.st || e.on) { apps++; mins += pm; } if (e.rating != null) rs.push(e.rating); }
    for (const g of m.goals) { if (g.pid === p.id && g.kind !== 'OG') goals++; if (g.ast === p.id) assists++; }
  }
  return { apps, goals, assists, cs: 0, mins: apps ? mins : null, rating: rs.length ? Math.round(rs.reduce((a, b) => a + b, 0) / rs.length * 10) / 10 : null };
}
/* その選手が出た試合 */
function playerMatches(c, p, n, comp) {
  return seasonMatches(c, n).filter(m => comp === 'all' || m.comp === comp).map(m => {
    const e = (m.lineup || []).find(x => x.pid === p.id), ev = [];
    for (const g of m.goals) { if (g.pid === p.id && g.kind !== 'OG') ev.push(['G', g.min]); if (g.ast === p.id) ev.push(['A', g.min]); }
    if (e && e.card) ev.push([e.card === 'R' ? '退場' : '警告', '']);
    if (m.mom === p.id) ev.push(['MOM', '']);
    return e || ev.length ? { m, e, ev } : null;
  }).filter(Boolean).reverse();
}
