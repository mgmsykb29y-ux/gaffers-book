'use strict';
/* 第3段階：試合・移籍・順位表・シーズン終了・昇降格。app.js より先に読み込む（ここでは何も実行しない） */
const CUP_RESULTS = ['不参加', '予選敗退', '1回戦敗退', '2回戦敗退', '3回戦敗退', '4回戦敗退', '5回戦敗退', 'リーグ戦敗退', 'ベスト16', '準々決勝敗退', '準決勝敗退', '準優勝', '優勝'];
const MOVES = { eng: [3, 3, 4], ger: [2, 2], esp: [3] };
const IN_TYPES = ['完全', 'レンタル', 'フリー', 'ユース昇格'];
const OUT_TYPES = ['完全', 'レンタル', 'フリー', '引退'];
const AWARDS = [['mvp', '最優秀選手'], ['top', '得点王'], ['assist', 'アシスト王']];

let MF = null;               // 試合の入力中
let TF = null;               // 移籍の入力中
let TE = null;               // 順位表の行の入力中
let TP = null;               // 順位表の貼り付け
let SE = null;               // シーズン終了の入力中

const copy = o => JSON.parse(JSON.stringify(o));
const inSquad = p => !p.left && !p.away;
const squad = c => c.players.filter(inSquad).sort((a, b) => POS.indexOf(a.pos) - POS.indexOf(b.pos) || (a.num ?? 999) - (b.num ?? 999));
const myDiv = c => divIndex(c, c.club);
const clubOptions = c => {
  const own = c.divisions[myDiv(c)].filter(x => x !== c.club);
  const rest = c.divisions.flat().filter(x => x !== c.club && !own.includes(x));
  const abroad = Object.entries(L.clubs[c.ver]).filter(([k]) => k !== c.country).flatMap(([, d]) => d[0]);
  return [...new Set([...c.extraClubs, ...own, ...rest, ...abroad])];
};
const comps = c => [...new Set([divName(c, myDiv(c)), ...CUPS[c.country], ...(c.country === 'eng' && myDiv(c) >= 2 ? ['EFLトロフィー'] : []), ...EUROPE, '親善試合', ...c.extraComps])];
const isLeague = (c, name) => L.divisionNames[c.country].includes(name);
function listWheel(c, title, key, base, value) {
  c[key] ||= [];
  return wheel({
    title, value, def: value || base[0], options: () => [...new Set([...c[key], ...base])].map(x => [x, x]), list: () => c[key],
    add: v => { if (!c[key].includes(v)) { c[key].push(v); save(); } }, remove: v => { c[key] = c[key].filter(x => x !== v); save(); }
  });
}
function playerWheel(title, list, value, none = '選ばない') {
  return wheel({ title, value: value || null, options: () => [[null, none], ...list.map(p => [p.id, (p.num != null ? p.num + '　' : '') + p.name])] });
}
const minutes = half => {
  const [a, b, at] = half === '1' ? [1, 45, [45]] : half === '2' ? [46, 90, [90]] : [91, 120, [105, 120]];
  const l = [];
  for (let m = a; m <= b; m++) { l.push(String(m)); if (at.includes(m)) for (let i = 1; i <= 10; i++) l.push(m + '+' + i); }
  return [['', '時間なし'], ...l.map(x => [x, x + '分'])];
};
const halfOf = t => { const n = parseInt(t, 10); return !n || n <= 45 ? '1' : n <= 90 ? '2' : 'e'; };
const timeKey = t => { const [a, b] = String(t || '999').split('+'); return +a + (+b || 0) / 100; };
const seasonMatches = (c, n) => c.matches.filter(m => m.season === n);
const resultOf = m => m.gf > m.ga ? ['勝', 'w'] : m.gf < m.ga ? ['負', 'l'] : ['分', 'd'];
const record = list => list.reduce((a, m) => { a[resultOf(m)[1]]++; a.gf += m.gf; a.ga += m.ga; return a; }, { w: 0, d: 0, l: 0, gf: 0, ga: 0 });
function fromMatches(c, p, n) {
  let goals = 0, assists = 0;
  for (const m of seasonMatches(c, n)) for (const g of m.goals) { if (g.pid === p.id && g.kind !== 'OG') goals++; if (g.ast === p.id) assists++; }
  return { goals, assists };
}
const stepper = (act, key, label, value) => `<div class="stepper"><span>${label}</span><button data-act="${act}" data-v="${key}:-1" aria-label="${label}を1減らす">−</button><button class="num" data-act="${act}" data-v="${key}:0" aria-label="${label}">${value}</button><button data-act="${act}" data-v="${key}:1" aria-label="${label}を1増やす">＋</button></div>`;
const pickBtn = (act, v, label, value) => `<button class="pick" data-act="${act}" data-v="${v}"><span>${label}</span><span>${esc(value)}　›</span></button>`;
async function bump(obj, key, delta, title, max) {
  if (delta) obj[key] = Math.min(max, Math.max(0, obj[key] + delta));
  else { const r = await wheel({ title, options: () => range(0, max).map(x => [x, String(x)]), value: obj[key] }); if (r !== undefined) obj[key] = r; }
}

/* ---------- 試合 ---------- */
const matchCard = (c, m) => {
  const [t, k] = resultOf(m), sc = m.goals.filter(g => g.name || g.kind === 'OG').sort((a, b) => timeKey(a.min) - timeKey(b.min)).map(g => (g.kind === 'OG' ? 'OG' : g.name) + (g.min ? ' ' + g.min + "'" : '') + (g.kind === 'PK' ? '(PK)' : ''));
  return `<button class="match ${m.special ? 'special' : ''}" data-act="mx_open" data-v="${esc(m.id)}"><span class="res ${k}">${t}</span><span class="mbody"><span class="mu">${m.special ? '★ ' : ''}${m.round ? '第' + m.round + '節・' : ''}${esc(m.comp)}・${m.ha === 'H' ? 'ホーム' : m.ha === 'A' ? 'アウェイ' : '中立地'}</span><b>${esc(m.opp)}</b>${sc.length ? `<span class="mu">${esc(sc.join('、'))}</span>` : ''}</span><span class="num score">${m.gf}-${m.ga}${m.pks ? `<small>PK ${m.pks[0]}-${m.pks[1]}</small>` : ''}</span></button>`;
};
function vMatches(c) {
  const list = seasonMatches(c, c.season), r = record(list);
  const older = [...new Set(c.matches.map(m => m.season))].filter(n => n !== c.season).sort((a, b) => b - a);
  return `<main>${hero('head-hist', 'MATCHES', '試合')}
  <div class="stats four"><div><div class="num">${r.w}</div><div class="mu">勝</div></div><div><div class="num">${r.d}</div><div class="mu">分</div></div><div><div class="num">${r.l}</div><div class="mu">負</div></div><div><div class="num">${r.gf}-${r.ga}</div><div class="mu">得点-失点</div></div></div>
  <div class="row two"><button class="primary" data-act="qk_open">結果を続けて入力</button><button class="line gold" data-act="im_open" data-v="matches">まとめて入力</button></div>
  <div class="row two"><button class="line" data-act="mx_new">くわしく1試合</button><button class="line" data-act="go" data-v="table">順位表</button></div>
  ${sec(seasonLabel(c.ver, c.season), list.length + '試合')}
  ${[...list].reverse().map(m => matchCard(c, m)).join('') || '<div class="box"><p>記録したい試合だけで大丈夫です。相手とスコアがあれば残せます。</p></div>'}
  ${older.map(n => `${sec(seasonLabel(c.ver, n), seasonMatches(c, n).length + '試合')}${seasonMatches(c, n).reverse().map(m => matchCard(c, m)).join('')}`).join('')}
  </main>`;
}
const newMatch = c => ({ id: uid(), created: Date.now(), round: null, season: c.season, comp: divName(c, myDiv(c)), ha: 'H', opp: '', gf: 0, ga: 0, goals: [], oppGoals: [], date: '', form: '', lineup: [], mom: null, momName: '', momRating: null, red: null, redName: '', special: false, note: '', et: false, pks: null, photo: false, isNew: true });
function sizeGoals() {
  const fit = (a, n, make) => { while (a.length < n) a.push(make()); a.length = n; };
  fit(MF.goals, MF.gf, () => ({ pid: null, name: '', min: '', ast: null, astName: '', kind: '' }));
  fit(MF.oppGoals, MF.ga, () => ({ name: '', min: '', kind: '' }));
}
const kindLabel = k => k === 'PK' ? 'PK' : k === 'OG' ? 'オウンゴール' : '通常';
function vMatchForm(c) {
  const f = MF, cup = !isLeague(c, f.comp), url = f.photoData || PHOTOS[c.id + ':m' + f.id];
  return `<main>${hero('head-hist', 'MATCH REPORT', f.isNew ? '試合を記録' : '試合を編集', 'matches')}
  <div class="picks one">${pickBtn('mx_comp', '', '大会', f.comp)}${pickBtn('mx_round', '', '節', f.round ? '第' + f.round + '節' : '―')}${pickBtn('mx_opp', '', '相手', f.opp || '選んでください')}</div>
  ${seg('mx_ha', [['H', 'ホーム'], ['A', 'アウェイ'], ['N', '中立地']], f.ha)}
  ${stepper('mx_score', 'gf', c.club, f.gf)}${stepper('mx_score', 'ga', f.opp || '相手', f.ga)}
  ${cup ? `<div class="tags"><button data-act="mx_et" aria-pressed="${f.et}">延長戦あり</button><button data-act="mx_pkt" aria-pressed="${!!f.pks}">PK戦あり</button></div>` : ''}
  ${cup && f.pks ? stepper('mx_pks', '0', 'PK 自分', f.pks[0]) + stepper('mx_pks', '1', 'PK 相手', f.pks[1]) : ''}
  ${f.gf ? sec('得点者', '入れなくてもOK') + f.goals.map((g, i) => `<div class="goal"><b class="num">${i + 1}</b><div class="picks">${pickBtn('mx_g', i + ':pid', '得点', g.kind === 'OG' ? 'OG' : g.name || '―')}${pickBtn('mx_g', i + ':min', '時間', g.min ? g.min + '分' : '―')}${pickBtn('mx_g', i + ':ast', 'A', g.astName || '―')}${pickBtn('mx_g', i + ':kind', '種類', kindLabel(g.kind))}</div></div>`).join('') : ''}
  ${f.ga ? sec('相手の得点者', '入れなくてもOK') + f.oppGoals.map((g, i) => `<div class="goal"><b class="num">${i + 1}</b><div class="picks"><input class="field small" data-in="opp${i}" maxlength="30" value="${esc(g.name)}" placeholder="相手の選手名" aria-label="相手の得点者${i + 1}">${pickBtn('mx_o', i + ':min', '時間', g.min ? g.min + '分' : '―')}${pickBtn('mx_o', i + ':kind', '種類', kindLabel(g.kind))}</div></div>`).join('') : ''}
  ${lineupSection(c, f)}
  <div class="picks one">${pickBtn('mx_mom', '', 'MOM', f.momName || '―')}</div>
  <div class="tags"><button data-act="mx_special" aria-pressed="${f.special}">★ 思い出の試合にする</button></div>
  ${f.special ? `<div class="picks">${pickBtn('mx_rating', '', 'MOMの評価', f.momRating != null ? f.momRating.toFixed(1) : '―')}${pickBtn('mx_red', '', '退場', f.redName || 'なし')}</div>
  <textarea class="field" data-in="note" maxlength="600" placeholder="この試合の思い出" aria-label="思い出">${esc(f.note)}</textarea>
  ${url ? `<img class="mphoto" src="${esc(url)}" alt="試合の写真">` : ''}<label class="line">${url ? '写真を変える' : '＋ 試合の写真'}<input type="file" accept="image/*" data-ch="mphoto" hidden></label>` : ''}
  <button class="primary" data-act="mx_save">保存する</button>
  ${f.isNew ? '' : `${(f.lineup || []).some(e => e.st) ? `<button class="line gold" data-act="cd_open" data-v="xi:${esc(f.id)}">スタメン発表を画像にする</button>` : ''}${f.goals.some(g => g.pid) ? `<button class="line gold" data-act="cd_open" data-v="goal:${esc(f.id)}:0">GOALポスターを作る</button>` : ''}<button class="line danger" data-act="mx_del">この試合を消す</button>`}</main>`;
}

/* ---------- 移籍 ---------- */
const transferCard = (c, t) => `<button class="career" data-act="tr_open" data-v="${esc(t.id)}"><span class="res ${t.kind === 'in' ? 'w' : 'l'}">${t.kind === 'in' ? '加入' : '退団'}</span><span style="flex:1;min-width:0"><b>${esc(t.name)}</b><span class="mu">${esc([t.type, t.window ? t.window + 'の移籍' : '', t.club ? (t.kind === 'in' ? t.club + 'から' : t.club + 'へ') : ''].filter(Boolean).join('・'))}</span></span><span class="num fee">${t.fee != null ? money(c, t.fee) : ''}</span></button>`;
const balance = (c, list) => Math.round(list.reduce((a, t) => a + (t.kind === 'out' ? 1 : -1) * (t.fee || 0), 0) * 100) / 100;
function vTransfers(c) {
  const list = c.transfers.filter(t => t.season === c.season), older = [...new Set(c.transfers.map(t => t.season))].filter(n => n !== c.season).sort((a, b) => b - a);
  const sum = k => Math.round(list.filter(t => t.kind === k).reduce((a, t) => a + (t.fee || 0), 0) * 100) / 100, b = balance(c, list);
  return `<main>${hero('head-new', 'TRANSFERS', '移籍')}
  ${seg('go', [['players', '名鑑'], ['transfers', '移籍']], 'transfers')}
  <div class="stats"><div><div class="num">${money(c, sum('in'))}</div><div class="mu">今季の支出</div></div><div><div class="num">${money(c, sum('out'))}</div><div class="mu">今季の収入</div></div><div><div class="num">${b > 0 ? '+' : b < 0 ? '−' : ''}${money(c, Math.abs(b))}</div><div class="mu">収支</div></div></div>
  <div class="row two"><button class="primary" data-act="tr_new" data-v="in">＋ 加入</button><button class="line gold" data-act="tr_new" data-v="out">＋ 退団</button></div>
  <button class="line" data-act="im_open" data-v="transfers">まとめて入力（写真・メモ）</button>
  ${sec(seasonLabel(c.ver, c.season), list.length + '件')}${[...list].reverse().map(t => transferCard(c, t)).join('') || '<p class="mu">今季の移籍はまだありません。</p>'}
  ${older.map(n => `${sec(seasonLabel(c.ver, n))}${c.transfers.filter(t => t.season === n).reverse().map(t => transferCard(c, t)).join('')}`).join('')}
  </main>`;
}
const newTransfer = (c, kind) => ({ id: uid(), season: c.season, kind, type: '完全', window: '夏', pid: null, name: '', pos: '', age: null, ovr: null, club: '', fee: null, wage: null, isNew: true });
function vTransferForm(c) {
  const f = TF, inn = f.kind === 'in';
  return `<main>${hero('head-new', inn ? 'ARRIVAL' : 'DEPARTURE', f.isNew ? (inn ? '加入を記録' : '退団を記録') : '移籍を編集', 'transfers')}
  ${seg('tr_type', (inn ? IN_TYPES : OUT_TYPES).map(x => [x, x]), f.type)}
  ${seg('tr_window', [['夏', '夏の移籍'], ['冬', '冬の移籍']], f.window)}
  ${!f.isNew ? `<div class="box hi"><b>${esc(f.name)}</b></div>`
    : inn ? `<input class="field" data-in="name" maxlength="30" value="${esc(f.name)}" placeholder="選手名" aria-label="選手名" autocomplete="off">
      <p class="mu">前に登録した選手と同じ名前なら、その記録を引き継ぎます。</p>
      <div class="picks">${pickBtn('tr_f', 'pos', 'ポジション', f.pos || '―')}${pickBtn('tr_f', 'age', '年齢', f.age != null ? f.age + '歳' : '―')}${pickBtn('tr_f', 'ovr', 'OVR', f.ovr ?? '―')}</div>`
      : `<div class="picks one">${pickBtn('tr_f', 'pid', '選手', f.name || '選んでください')}</div>`}
  <div class="picks one">${pickBtn('tr_f', 'club', inn ? '前のクラブ' : '移籍先', f.club || '―')}${pickBtn('tr_f', 'fee', '移籍金', money(c, f.fee))}${pickBtn('tr_f', 'wage', '年俸', money(c, f.wage))}</div>
  <button class="primary" data-act="tr_save">保存する</button>
  ${f.isNew ? '' : '<button class="line danger" data-act="tr_del">この移籍を消す</button>'}</main>`;
}
function saveTransfer(c) {
  const f = TF;
  if (!f.isNew) {
    Object.assign(c.transfers.find(t => t.id === f.id), { type: f.type, window: f.window, club: f.club, fee: f.fee, wage: f.wage });
    const p = player(c, f.pid);
    if (p && f.kind === 'in') { p.fee = f.fee; p.loan = f.type === 'レンタル'; }
    if (p && f.kind === 'out' && f.season === c.season) { if (f.type === 'レンタル') { p.away = true; p.left = null; } else { p.away = false; p.left = { season: f.season, type: f.type }; } }
    return true;
  }
  if (f.kind === 'in') {
    const name = f.name.trim();
    if (!name) return toast('選手名を入力してください'), false;
    let p = c.players.find(x => x.name === name);
    if (p && inSquad(p)) return toast('その選手はすでに在籍しています'), false;
    if (!p) {
      if (!f.pos) return toast('ポジションを選んでください'), false;
      p = { id: uid(), name, pos: f.pos, subs: [], num: null, age: f.age, ageSeason: c.season, nat: null, height: null, foot: '', ovr: f.ovr, fee: null, attrs: [null, null, null, null, null, null], captain: false, legend: false, loan: false, posY: 25, values: {}, stats: {}, left: null, away: false };
      c.players.push(p); f.created = true;
    }
    Object.assign(p, { left: null, away: false, fee: f.fee, loan: f.type === 'レンタル' });
    f.pid = p.id; f.name = p.name;
  } else {
    const p = player(c, f.pid);
    if (!p) return toast('選手を選んでください'), false;
    if (f.type === 'レンタル') p.away = true; else { p.left = { season: c.season, type: f.type }; p.captain = false; }
  }
  const { pos, age, ovr, isNew, ...t } = f;
  c.transfers.push({ ...t, created: !!f.created });
  return true;
}
async function removeTransfer(c, id) {
  const t = c.transfers.find(x => x.id === id), p = player(c, t.pid);
  c.transfers = c.transfers.filter(x => x !== t);
  if (!p || t.season !== c.season) return;
  if (t.kind === 'out') { p.left = null; p.away = false; }
  else if (t.created && !Object.keys(p.stats).length && !PHOTOS[phKey(c, p)]) c.players = c.players.filter(x => x !== p);
  else { p.left = { season: c.season, type: '取り消し' }; p.fee = null; p.loan = false; }
}

/* ---------- 順位表 ---------- */
const rowsOf = c => c.table && c.table.division === myDiv(c) ? c.table.rows : {};
function standings(c, clubs = c.divisions[myDiv(c)], rows = rowsOf(c)) {
  return clubs.map(n => { const [w, d, l, gf, ga] = rows[n] || [0, 0, 0, 0, 0]; return { n, w, d, l, gf, ga, p: w + d + l, gd: gf - ga, pts: w * 3 + d }; })
    .sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf || a.n.localeCompare(b.n));
}
const myRank = c => { const t = standings(c), me = t.find(x => x.n === c.club); return me && me.p ? t.indexOf(me) + 1 : 0; };
function setRow(c, club, row) {
  if (!c.table || c.table.division !== myDiv(c)) c.table = { division: myDiv(c), rows: {} };
  if (row.some(x => x)) c.table.rows[club] = row; else delete c.table.rows[club];
}
/* 1行1クラブ。「クラブ名 勝 分 敗 得点 失点」か、ゲームの並び「試 勝 分 敗 得点 失点 差 点」 */
function parseTable(c, text) {
  const clubs = c.divisions[myDiv(c)], out = {};
  for (const line of text.normalize('NFKC').split('\n')) {
    const found = [...findClubs(line, clubs)];
    if (found.length !== 1) continue;
    const name = found[0];
    const rest = line.slice(line.search(/[^\d\s.位]/));           // 先頭の順位を外す
    const nums = (rest.replace(/^(1\. FC|1860)/, '').match(/[+-]?\d+/g) || []).map(Number);
    const full = nums.length >= 6 && nums[0] === nums[1] + nums[2] + nums[3];
    const row = (full ? nums.slice(1, 6) : nums.slice(-5));
    if (nums.length >= 5 && row.every(x => x >= 0 && x <= 300)) out[name] = row;
  }
  return out;
}
function vTable(c) {
  const i = myDiv(c), t = standings(c), n = t.length, mv = MOVES[c.country];
  const down = i < mv.length ? mv[i] : 0, up = i > 0 ? mv[i - 1] - 1 : 0;
  const zone = k => (i === 0 && k < 4) || (i > 0 && k < up) ? 'zup' : k >= n - down ? 'zdown' : '';
  let body;
  if (TE) {
    const lab = ['勝', '分', '敗', '得点', '失点'];
    body = `<div class="box hi"><b>${esc(TE.club)}</b><p class="mu">試合数 ${TE.data[0] + TE.data[1] + TE.data[2]}　勝点 ${TE.data[0] * 3 + TE.data[1]}</p></div>${lab.map((l, k) => stepper('tb_step', String(k), l, TE.data[k])).join('')}
    <button class="primary" data-act="tb_ok">決定</button><button class="line" data-act="tb_cancel">やめる</button>`;
  } else if (TP != null) {
    body = `<p>順位表の文字を貼り付けます。1行に1クラブで「クラブ名 勝 分 敗 得点 失点」の順です。</p>
    <textarea class="field" data-in="table" style="min-height:240px" placeholder="例）&#10;Arsenal 26 7 5 80 30" aria-label="順位表の文字">${esc(TP)}</textarea>
    <button class="primary" data-act="tb_read">読み取る</button><button class="line" data-act="tb_pcancel">やめる</button>`;
  } else {
    body = `<div class="row two"><button class="line gold" data-act="tb_paste">文字を貼り付ける</button><button class="line" data-act="im_open" data-v="table">写真から作る</button></div>
    <div class="table league"><div class="th"><span>#</span><span>クラブ</span><span>試</span><span>勝</span><span>分</span><span>敗</span><span>差</span><span>点</span></div>
    ${t.map((r, k) => `<button class="${zone(k)} ${r.n === c.club ? 'me' : ''}" data-act="tb_row" data-v="${esc(r.n)}"><span>${k + 1}</span><span>${esc(r.n)}</span><span>${r.p}</span><span>${r.w}</span><span>${r.d}</span><span>${r.l}</span><span>${r.gd > 0 ? '+' : ''}${r.gd}</span><span><b>${r.pts}</b></span></button>`).join('')}</div>
    <p class="mu">クラブをタップして数字を直します。順位と勝点は自動です。</p>`;
  }
  return `<main>${hero('head-home', seasonLabel(c.ver, c.season), '順位表', 'matches')}${sec(divName(c, i))}${body}</main>`;
}

/* ---------- シーズン終了 ---------- */
const boundaryCount = (c, i) => MOVES[c.country][i] + (SE.po[i] ? 1 : 0);
/* 昇格できないリザーブチーム */
function blocked(c, name, to) {
  if (c.country === 'ger') return to <= 1 && / II$/.test(name);
  if (c.country === 'esp') return to === 0 && / B$/.test(name);
  return false;
}
function newSeasonEnd(c) {
  const i = myDiv(c), t = standings(c), me = t.find(x => x.n === c.club), played = me && me.p;
  const r = played ? me : record(seasonMatches(c, c.season).filter(m => m.comp === divName(c, i)));
  const n = MOVES[c.country].length, down = Array.from({ length: n }, () => []), up = Array.from({ length: n }, () => []);
  const se = { season: c.season, step: 1, position: played ? t.indexOf(me) + 1 : 0, w: r.w, d: r.d, l: r.l, gf: r.gf, ga: r.ga, cups: {}, extra: [], awards: { mvp: null, top: null, assist: null, manager: false }, note: '', idx: 0, ids: squad(c).map(p => p.id), down, up, po: Array(n).fill(false) };
  SE = se; preselect(c);
  return se;
}
/* 順位表が全クラブ分そろっていれば、下位と上位に印を付けておく */
function preselect(c) {
  const i = myDiv(c), t = standings(c), full = t.every(x => x.p), mv = MOVES[c.country], size = c.divisions[i].length;
  if (i < mv.length) SE.down[i] = full ? t.slice(-mv[i]).map(x => x.n) : SE.position > size - mv[i] ? [c.club] : [];
  if (i > 0) SE.up[i - 1] = full ? t.slice(0, mv[i - 1] - 1).map(x => x.n).filter(x => !blocked(c, x, i - 1)) : SE.position && SE.position < mv[i - 1] && !blocked(c, c.club, i - 1) ? [c.club] : [];
}
const movesOk = c => MOVES[c.country].every((_, i) => SE.down[i].length === boundaryCount(c, i) && SE.up[i].length === boundaryCount(c, i));
function nextDivisions(c) {
  return c.divisions.map((d, i) => {
    const out = [...(SE.down[i] || []), ...(SE.up[i - 1] || [])], inn = [...(SE.up[i] || []), ...(SE.down[i - 1] || [])];
    return [...d.filter(x => !out.includes(x)), ...inn].sort((a, b) => a.localeCompare(b));
  });
}
function seTrophies(c) {
  const t = [];
  if (SE.position === 1) t.push(divName(c, myDiv(c)) + ' 優勝');
  for (const [k, v] of Object.entries(SE.cups)) if (v === '優勝') t.push(k);
  return [...new Set([...t, ...SE.extra])].slice(0, 12);
}
const seCups = c => [...CUPS[c.country], ...(c.country === 'eng' && myDiv(c) >= 2 ? ['EFLトロフィー'] : []), ...EUROPE];
function vSeasonEnd(c) {
  const head = `${hero('head-hist', 'END OF SEASON ' + seasonLabel(c.ver, c.season), ['', '今季の結果', '選手の成績', '昇格と降格', '確認'][SE.step], 'home')}<p class="mu">${SE.step} / 4　途中でやめても入力は残ります。</p>`;
  const nameOf = id => (player(c, id) || {}).name || '―';
  let body;
  if (SE.step === 1) {
    body = `${sec('リーグ戦', divName(c, myDiv(c)))}
    <div class="picks one">${pickBtn('se_pos', '', '最終順位', SE.position ? SE.position + '位' : '―')}</div>
    ${[['w', '勝'], ['d', '分'], ['l', '敗'], ['gf', '得点'], ['ga', '失点']].map(([k, l]) => stepper('se_step', k, l, SE[k])).join('')}
    ${sec('カップ戦と欧州', '出た大会だけ')}<div class="picks one">${seCups(c).map(x => pickBtn('se_cup', x, x, SE.cups[x] || '―')).join('')}</div>
    ${sec('ほかのタイトル')}<div class="tags">${SE.extra.map(x => `<button data-act="se_xdel" data-v="${esc(x)}" aria-pressed="true">${esc(x)}　×</button>`).join('')}<button data-act="se_xadd">＋ 追加</button></div>
    ${sec('個人賞', 'クラブの中で')}<div class="picks one">${AWARDS.map(([k, l]) => pickBtn('se_award', k, l, SE.awards[k] ? nameOf(SE.awards[k]) : '―')).join('')}</div>
    <div class="tags"><button data-act="se_mgr" aria-pressed="${SE.awards.manager}">最優秀監督を受賞</button></div>
    <textarea class="field" data-in="note" maxlength="400" placeholder="このシーズンの思い出（任意）" aria-label="思い出">${esc(SE.note)}</textarea>
    <button class="primary" data-act="se_next">次へ</button>`;
  } else if (SE.step === 2) {
    const p = player(c, SE.ids[SE.idx]);
    if (!p) body = `<p>登録した選手がいないので、次に進みます。</p><button class="primary" data-act="se_next">次へ</button>`;
    else {
      const d = SF.data, m = fromMatches(c, p, c.season);
      const st = (k, l) => `<div class="stepper"><span>${l}</span><button data-act="sdec" data-v="${k}" aria-label="${l}を1減らす">−</button><button class="num" data-act="swheel" data-v="${k}" aria-label="${l}">${d[k]}</button><button data-act="sinc" data-v="${k}" aria-label="${l}を1増やす">＋</button></div>`;
      body = `<div class="box hi row"><span class="row">${face(c, p)}<span><b>${esc(p.name)}</b><br><span class="mu">${p.pos}</span></span></span><span class="mu">${SE.idx + 1} / ${SE.ids.length}人</span></div>
      ${m.goals || m.assists ? `<button class="line" data-act="se_apply">試合の記録：得点${m.goals}・アシスト${m.assists}（タップで反映）</button>` : ''}
      ${st('apps', '出場')}${st('goals', '得点')}${st('assists', 'アシスト')}${p.pos === 'GK' ? st('cs', '無失点') : ''}
      <div class="picks">${pickBtn('swheel', 'rating', '平均評価', d.rating != null ? d.rating.toFixed(1) : '―')}${pickBtn('swheel', 'value', '市場価値', money(c, SF.value))}</div>
      <button class="primary" data-act="se_stat" data-v="1">${SE.idx + 1 < SE.ids.length ? '次の選手' : '次へ'}</button>
      ${SE.idx ? '<button class="line" data-act="se_stat" data-v="-1">前の選手</button>' : ''}
      <button class="line" data-act="se_next">残りは入れずに次へ</button>`;
    }
    body += '<button class="line" data-act="se_back">前の画面へ</button>';
  } else if (SE.step === 3) {
    const names = L.divisionNames[c.country];
    const grid = (list, sel, key) => `<div class="grid">${list.map(x => `<button class="club" data-act="se_move" data-v="${esc(key + '|' + x)}" aria-pressed="${sel.includes(x)}">${esc(x)}</button>`).join('')}</div>`;
    body = `<p>ゲームで昇格・降格したクラブを選びます。数がそろうと次に進めます。</p>
    ${MOVES[c.country].map((_, i) => {
      const k = boundaryCount(c, i);
      return `${sec(names[i] + ' ⇄ ' + names[i + 1])}
      ${c.country === 'ger' ? `<div class="tags"><button data-act="se_po" data-v="${i}" aria-pressed="${SE.po[i]}">${SE.po[i] ? '入れ替え戦：下のクラブが昇格した' : '入れ替え戦：上のクラブが残留した'}</button></div>` : ''}
      <p><b>降格</b>　<span class="mu">${SE.down[i].length} / ${k}</span></p>${grid(c.divisions[i].filter(x => !(SE.up[i - 1] || []).includes(x)), SE.down[i], 'd' + i)}
      <p><b>昇格</b>　<span class="mu">${SE.up[i].length} / ${k}</span></p>${grid(c.divisions[i + 1].filter(x => !(SE.down[i + 1] || []).includes(x) && !blocked(c, x, i)), SE.up[i], 'u' + i)}`;
    }).join('')}
    <button class="primary" data-act="se_next" ${movesOk(c) ? '' : 'disabled'}>${movesOk(c) ? '次へ' : '数がそろっていません'}</button>
    <button class="line" data-act="se_skip">昇降格を入れずに進む</button>
    <button class="line" data-act="se_back">前の画面へ</button>`;
  } else {
    const div = SE.skip ? c.divisions : nextDivisions(c), to = div.findIndex(d => d.includes(c.club)), tr = seTrophies(c);
    const loans = c.players.filter(p => p.loan && !p.left), back = c.players.filter(p => p.away);
    body = `<div class="box hi"><b>${seasonLabel(c.ver, c.season)}　${SE.position ? SE.position + '位' : ''}</b><p class="mu">${SE.w}勝 ${SE.d}分 ${SE.l}敗　${SE.gf}-${SE.ga}</p><p>${tr.length ? esc(tr.join('・')) : 'タイトルなし'}</p></div>
    <div class="box"><b>次は ${seasonLabel(c.ver, c.season + 1)}</b><p>${to === myDiv(c) ? esc(divName(c, to)) + 'で戦います' : esc(divName(c, to)) + 'へ' + (to < myDiv(c) ? '昇格' : '降格')}</p>
    <p class="mu">年齢は1つ増えます。${loans.length ? 'レンタルで来ていた ' + esc(loans.map(p => p.name).join('、')) + ' は退団します。' : ''}${back.length ? 'レンタルで出していた ' + esc(back.map(p => p.name).join('、')) + ' が戻ります。' : ''}</p></div>
    <button class="primary" data-act="se_finish">このシーズンを締めくくる</button><button class="line" data-act="se_back">前の画面へ</button>`;
  }
  return `<main>${head}${body}</main>`;
}
function applyStats(c) {
  const p = SF && player(c, SE.ids[SE.idx]); if (!p) return;
  const d = SF.data;
  if (d.apps || d.goals || d.assists || d.cs || d.rating != null) p.stats[c.season] = { ...d }; else delete p.stats[c.season];
  if (SF.value != null && SF.value !== valueAt(p, c.season - 1)) p.values[c.season] = SF.value;
}
function seStats(c) { const p = player(c, SE.ids[SE.idx]); SF = p ? { ...statsForm(c, p, c.season), value: valueAt(p, c.season) } : null; }
function seDraft(c) { S.drafts['se:' + c.id] = copy(SE); save(false); }
function finishSeason(c) {
  S.undo[c.id] = copy(c);
  const i = myDiv(c), rows = rowsOf(c);
  const entry = { n: c.season, division: i, position: SE.position, trophies: seTrophies(c), note: SE.note, w: SE.w, d: SE.d, l: SE.l, gf: SE.gf, ga: SE.ga, cups: { ...SE.cups }, awards: { manager: SE.awards.manager }, table: Object.keys(rows).length ? standings(c).map(r => [r.n, r.w, r.d, r.l, r.gf, r.ga]) : null };
  for (const [k] of AWARDS) entry.awards[k] = (player(c, SE.awards[k]) || {}).name || '';
  if (!SE.skip) c.divisions = nextDivisions(c);
  for (const p of c.players) {
    if (p.loan && !p.left) { p.left = { season: c.season, type: 'レンタル満了' }; p.captain = false; }
    p.away = false;
  }
  c.past = c.past.filter(x => x.n !== c.season).concat(entry).sort((a, b) => a.n - b.n);
  c.season += 1; c.table = null;
  delete S.drafts['se:' + c.id]; delete S.drafts['m:' + c.id];
}

/* ---------- 読み込んだファイルの確認 ---------- */
function cleanSeason(raw) {
  const int = (v, lo, hi, d = null) => Number.isInteger(v) && v >= lo && v <= hi ? v : d;
  const real = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi ? v : null;
  const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  const id = v => typeof v === 'string' && /^[a-z0-9]{6,30}$/.test(v) ? v : null;
  const arr = (v, n) => Array.isArray(v) ? v.slice(0, n).filter(x => x && typeof x === 'object') : [];
  const min = v => /^\d{1,3}(\+\d{1,2})?$/.test(v) ? v : '';
  const kind = v => ['PK', 'OG'].includes(v) ? v : '';
  const count = v => int(v, 0, 300, 0);
  let table = null;
  if (raw.table && raw.table.rows && typeof raw.table.rows === 'object') {
    table = { division: int(raw.table.division, 0, 3, 0), rows: {} };
    for (const [n, r] of Object.entries(raw.table.rows).slice(0, 30)) if (Array.isArray(r)) table.rows[str(n, 60)] = [0, 1, 2, 3, 4].map(i => count(r[i]));
  }
  return {
    table,
    extraClubs: (Array.isArray(raw.extraClubs) ? raw.extraClubs : []).slice(0, 100).map(x => str(x, 40)).filter(Boolean),
    extraComps: (Array.isArray(raw.extraComps) ? raw.extraComps : []).slice(0, 30).map(x => str(x, 30)).filter(Boolean),
    matches: arr(raw.matches, 3000).map(m => ({
      id: id(m.id) || uid(), round: int(m.round, 1, 60), created: int(m.created, 0, 1e14, 0), season: int(m.season, 1, 60, 1), comp: str(m.comp, 30), ha: ['H', 'A', 'N'].includes(m.ha) ? m.ha : 'H', opp: str(m.opp, 60), gf: int(m.gf, 0, 50, 0), ga: int(m.ga, 0, 50, 0),
      goals: arr(m.goals, 50).map(g => ({ pid: id(g.pid), name: str(g.name, 30), min: min(g.min), ast: id(g.ast), astName: str(g.astName, 30), kind: kind(g.kind) })),
      oppGoals: arr(m.oppGoals, 50).map(g => ({ name: str(g.name, 30), min: min(g.min), kind: kind(g.kind) })),
      mom: id(m.mom), momName: str(m.momName, 30), momRating: real(m.momRating, 0, 10), red: id(m.red), redName: str(m.redName, 30), special: !!m.special, note: str(m.note, 600), et: !!m.et,
      ...(Array.isArray(m.sns) && m.sns.length ? { sns: arr(m.sns, 30).map(p => ({ who: ['official', 'player', 'reporter', 'fan'].includes(p.who) ? p.who : 'fan', name: str(p.name, 30), text: str(p.text, 300), time: str(p.time, 12) })).filter(p => p.text) } : {}), date: /^\d{4}-\d{2}-\d{2}$/.test(m.date) ? m.date : '', form: str(m.form, 12), lineup: cleanLineup(m.lineup), pks: Array.isArray(m.pks) ? [int(m.pks[0], 0, 50, 0), int(m.pks[1], 0, 50, 0)] : null, photo: !!m.photo
    })),
    transfers: arr(raw.transfers, 1000).map(t => ({
      id: id(t.id) || uid(), season: int(t.season, 1, 60, 1), kind: t.kind === 'out' ? 'out' : 'in', type: [...IN_TYPES, ...OUT_TYPES].includes(t.type) ? t.type : '完全', window: t.window === '冬' ? '冬' : '夏',
      pid: id(t.pid), name: str(t.name, 30), club: str(t.club, 60), fee: real(t.fee, 0, 999), wage: real(t.wage, 0, 999), created: !!t.created
    }))
  };
}
function cleanPast(p, divisions) {
  const int = (v, lo, hi, d) => Number.isInteger(v) && v >= lo && v <= hi ? v : d;
  const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  const out = { n: p.n, division: int(p.division, 0, divisions - 1, 0), position: int(p.position, 0, 30, 0), trophies: (Array.isArray(p.trophies) ? p.trophies : []).slice(0, 12).map(t => str(t, 40)), note: str(p.note, 400) };
  for (const k of ['w', 'd', 'l', 'gf', 'ga']) if (Number.isInteger(p[k])) out[k] = int(p[k], 0, 300, 0);
  if (p.cups && typeof p.cups === 'object') { out.cups = {}; for (const [k, v] of Object.entries(p.cups).slice(0, 12)) if (CUP_RESULTS.includes(v)) out.cups[str(k, 30)] = v; }
  if (p.awards && typeof p.awards === 'object') out.awards = { mvp: str(p.awards.mvp, 30), top: str(p.awards.top, 30), assist: str(p.awards.assist, 30), manager: !!p.awards.manager };
  if (Array.isArray(p.table)) out.table = p.table.slice(0, 30).filter(Array.isArray).map(r => [str(r[0], 60), ...[1, 2, 3, 4, 5].map(i => int(r[i], 0, 300, 0))]);
  return out;
}

/* ---------- 操作。扱ったら true ---------- */
const mDraft = c => { if (MF && MF.isNew) { const { photoData, ...d } = MF; S.drafts['m:' + c.id] = copy(d); save(false); } };
async function seasonAct(a, v, c) {
  /* 試合 */
  if (a === 'mx_new') { const d = S.drafts['m:' + c.id]; MF = d && d.season === c.season ? copy(d) : newMatch(c); go('mform'); if (d && d.season === c.season) toast('前回の入力の続きです'); }
  else if (a === 'mx_open') { MF = { ...copy(c.matches.find(m => m.id === v)), isNew: false }; go('mform'); }
  else if (a === 'mx_comp') { const r = await listWheel(c, '大会', 'extraComps', comps(c), MF.comp); if (r) { MF.comp = r; if (isLeague(c, r)) { MF.et = false; MF.pks = null; } mDraft(c); render(true); } }
  else if (a === 'mx_round') { const r = await wheel({ title: '節', options: () => [[null, 'なし'], ...range(1, 60).map(n => [n, '第' + n + '節'])], value: MF.round, def: 1 }); if (r !== undefined) { MF.round = r; mDraft(c); render(true); } }
  else if (a === 'mx_opp') { const r = await listWheel(c, '相手', 'extraClubs', clubOptions(c), MF.opp); if (r) { MF.opp = r; mDraft(c); render(true); } }
  else if (a === 'mx_ha') { MF.ha = v; mDraft(c); render(true); }
  else if (a === 'mx_score') { const [k, d] = v.split(':'); await bump(MF, k, +d, 'スコア', 30); sizeGoals(); mDraft(c); render(true); }
  else if (a === 'mx_et') { MF.et = !MF.et; mDraft(c); render(true); }
  else if (a === 'mx_pkt') { MF.pks = MF.pks ? null : [0, 0]; mDraft(c); render(true); }
  else if (a === 'mx_pks') { const [k, d] = v.split(':'); await bump(MF.pks, k, +d, 'PK', 30); mDraft(c); render(true); }
  else if (a === 'mx_g' || a === 'mx_o') {
    const [i, k] = v.split(':'), g = (a === 'mx_g' ? MF.goals : MF.oppGoals)[+i];
    const list = squad(c);
    if (k === 'pid') { const r = await playerWheel('得点者', list, g.pid); if (r === undefined) return true; g.pid = r; g.name = r ? player(c, r).name : ''; if (g.kind === 'OG') g.kind = ''; }
    else if (k === 'ast') { const r = await playerWheel('アシスト', list.filter(p => p.id !== g.pid), g.ast, 'なし'); if (r === undefined) return true; g.ast = r; g.astName = r ? player(c, r).name : ''; }
    else if (k === 'min') {
      const o = { title: '得点時間', tabs: [['1', '前半'], ['2', '後半'], ...(MF.et ? [['e', '延長']] : [])], tab: halfOf(g.min), value: g.min };
      o.options = () => minutes(o.tab);
      const r = await wheel(o); if (r === undefined) return true; g.min = r;
    } else { const r = await wheel({ title: '種類', options: () => [['', '通常'], ['PK', 'PK'], ['OG', 'オウンゴール']], value: g.kind }); if (r === undefined) return true; g.kind = r; if (r === 'OG' && a === 'mx_g') Object.assign(g, { pid: null, name: '', ast: null, astName: '' }); }
    mDraft(c); render(true);
  }
  else if (a === 'mx_mom' || a === 'mx_red') {
    const k = a === 'mx_mom' ? 'mom' : 'red', r = await playerWheel(k === 'mom' ? 'MOM' : '退場', squad(c), MF[k], 'なし');
    if (r !== undefined) { MF[k] = r; MF[k + 'Name'] = r ? player(c, r).name : ''; mDraft(c); render(true); }
  }
  else if (a === 'mx_rating') { const r = await wheel({ title: 'MOMの評価', options: () => [[null, '未入力'], ...range(5, 10, 0.1).map(x => [x, x.toFixed(1)])], value: MF.momRating, def: 8 }); if (r !== undefined) { MF.momRating = r; mDraft(c); render(true); } }
  else if (a === 'mx_special') { MF.special = !MF.special; mDraft(c); render(true); }
  else if (a === 'mx_save') {
    if (!MF.opp) { toast('相手を選んでください'); return true; }
    sizeGoals();
    const { isNew, photoData, ...m } = MF;
    if (photoData) { const key = c.id + ':m' + m.id; try { await dbSet('photo:' + key, photoData); PHOTOS[key] = photoData; m.photo = true; } catch (_) { toast('写真を保存できませんでした'); } }
    const k = c.matches.findIndex(x => x.id === m.id);
    if (k < 0) c.matches.push(m); else c.matches[k] = m;
    if (isNew) delete S.drafts['m:' + c.id];
    MF = null; save(); go('matches'); toast('保存しました');
  }
  else if (a === 'mx_del') {
    if (await ask('試合を消しますか', 'この試合の記録を消します。', [['yes', '消す', 'line danger'], ['', 'やめる', 'primary']]) !== 'yes') return true;
    const key = c.id + ':m' + MF.id; delete PHOTOS[key]; await dbDel('photo:' + key);
    c.matches = c.matches.filter(x => x.id !== MF.id); MF = null; save(); go('matches'); toast('消しました');
  }
  /* 移籍 */
  else if (a === 'tr_new') { TF = newTransfer(c, v); go('tform'); }
  else if (a === 'tr_open') { TF = { ...copy(c.transfers.find(t => t.id === v)), isNew: false }; go('tform'); }
  else if (a === 'tr_type') { TF.type = v; if (v === 'フリー' || v === 'ユース昇格' || v === '引退') TF.fee = null; render(true); }
  else if (a === 'tr_window') { TF.window = v; render(true); }
  else if (a === 'tr_f') {
    let r;
    if (v === 'pid') { r = await playerWheel('選手', squad(c), TF.pid, '選んでください'); if (r !== undefined) { TF.pid = r; TF.name = r ? player(c, r).name : ''; } }
    else if (v === 'club') { r = await listWheel(c, TF.kind === 'in' ? '前のクラブ' : '移籍先', 'extraClubs', clubOptions(c), TF.club); if (r) TF.club = r; }
    else {
      const o = v === 'pos' ? { title: 'ポジション', options: () => POS.map(x => [x, x]), value: TF.pos, def: 'CM' }
        : v === 'age' ? { title: '年齢', options: () => nums(range(15, 45), '歳'), value: TF.age, def: 22 }
          : v === 'ovr' ? { title: 'OVR', options: () => nums(range(40, 99)), value: TF.ovr, def: 70 }
            : { title: v === 'fee' ? '移籍金' : '年俸', options: () => [[null, 'なし・未入力'], ...MONEY.map(x => [x, money(c, x)])], value: TF[v], def: v === 'fee' ? 10 : 1, manual: c.currency };
      r = await wheel(o); if (r !== undefined) TF[v] = r;
    }
    render(true);
  }
  else if (a === 'tr_save') { if (saveTransfer(c)) { TF = null; save(); go('transfers'); toast('保存しました'); } }
  else if (a === 'tr_del') {
    if (await ask('移籍の記録を消しますか', '今季の記録なら、選手の在籍も元に戻します。', [['yes', '消す', 'line danger'], ['', 'やめる', 'primary']]) !== 'yes') return true;
    await removeTransfer(c, TF.id); TF = null; save(); go('transfers'); toast('消しました');
  }
  /* 順位表 */
  else if (a === 'tb_row') { TE = { club: v, data: [...(rowsOf(c)[v] || [0, 0, 0, 0, 0])] }; render(); }
  else if (a === 'tb_step') { const [k, d] = v.split(':'); await bump(TE.data, k, +d, '順位表', 200); render(true); }
  else if (a === 'tb_ok') { setRow(c, TE.club, TE.data); TE = null; save(); render(); }
  else if (a === 'tb_cancel') { TE = null; render(); }
  else if (a === 'tb_paste') { TP = ''; render(); }
  else if (a === 'tb_pcancel') { TP = null; render(); }
  else if (a === 'tb_read') {
    const rows = parseTable(c, TP), n = Object.keys(rows).length;
    if (!n) { toast('クラブ名と数字が見つかりません'); return true; }
    for (const [club, row] of Object.entries(rows)) setRow(c, club, row);
    TP = null; save(); render(); toast(n + 'クラブを読み取りました');
  }
  /* シーズン終了 */
  else if (a === 'se_start') {
    const d = S.drafts['se:' + c.id];
    if (d && d.season === c.season) { SE = copy(d); SE.ids = SE.ids.filter(id => player(c, id)); if (SE.step === 2) seStats(c); } else newSeasonEnd(c);
    go('send');
  }
  else if (a === 'se_pos') { const r = await wheel({ title: '最終順位', options: () => [[0, '未入力'], ...range(1, c.divisions[myDiv(c)].length).map(x => [x, x + '位'])], value: SE.position, def: 1 }); if (r !== undefined) { SE.position = r; preselect(c); seDraft(c); render(true); } }
  else if (a === 'se_step') { const [k, d] = v.split(':'); await bump(SE, k, +d, '成績', 250); seDraft(c); render(true); }
  else if (a === 'se_cup') { const r = await wheel({ title: v, options: () => [['', '未入力'], ...CUP_RESULTS.map(x => [x, x])], value: SE.cups[v] || '' }); if (r !== undefined) { if (r) SE.cups[v] = r; else delete SE.cups[v]; seDraft(c); render(true); } }
  else if (a === 'se_xadd') { const r = await listWheel(c, 'タイトル', 'extraTitles', ['コミュニティ・シールド', 'DFLスーパーカップ', 'スーペルコパ', 'UEFAスーパーカップ', 'クラブワールドカップ', 'インターコンチネンタルカップ']); if (r && !SE.extra.includes(r)) { SE.extra.push(r.slice(0, 40)); seDraft(c); render(true); } }
  else if (a === 'se_xdel') { SE.extra = SE.extra.filter(x => x !== v); seDraft(c); render(true); }
  else if (a === 'se_award') { const r = await playerWheel(AWARDS.find(x => x[0] === v)[1], squad(c), SE.awards[v], 'なし'); if (r !== undefined) { SE.awards[v] = r; seDraft(c); render(true); } }
  else if (a === 'se_mgr') { SE.awards.manager = !SE.awards.manager; seDraft(c); render(true); }
  else if (a === 'se_next') {
    if (SE.step === 2) applyStats(c);
    if (SE.step === 3) SE.skip = false;
    SE.step++; if (SE.step === 2) seStats(c);
    save(); seDraft(c); render();
  }
  else if (a === 'se_back') { if (SE.step === 2) applyStats(c); SE.step--; if (SE.step === 2) seStats(c); save(); seDraft(c); render(); }
  else if (a === 'se_stat') { applyStats(c); SE.idx += +v; if (SE.idx >= SE.ids.length) { SE.idx = SE.ids.length - 1; SE.step = 3; } else seStats(c); save(); seDraft(c); render(); }
  else if (a === 'se_apply') { Object.assign(SF.data, fromMatches(c, player(c, SE.ids[SE.idx]), c.season)); render(true); }
  else if (a === 'se_po') { const i = +v; SE.po[i] = !SE.po[i]; seDraft(c); render(true); }
  else if (a === 'se_move') {
    const cut = v.indexOf('|'), key = v.slice(0, cut), name = v.slice(cut + 1), i = +key.slice(1), list = key[0] === 'd' ? SE.down[i] : SE.up[i], k = list.indexOf(name);
    if (k >= 0) list.splice(k, 1); else if (list.length < boundaryCount(c, i)) list.push(name); else toast('先に1つ外してください');
    seDraft(c); render(true);
  }
  else if (a === 'se_skip') {
    if (await ask('昇降格を入れずに進みますか', '顔ぶれは今季のままになります。後でホームの「顔ぶれを直す」で合わせられます。', [['yes', '進む', 'line'], ['', 'やめる', 'primary']]) !== 'yes') return true;
    SE.skip = true; SE.step = 4; seDraft(c); render();
  }
  else if (a === 'se_finish') {
    if (await ask('シーズンを締めくくりますか', seasonLabel(c.ver, c.season) + ' を記録して、次のシーズンに進みます。設定から取り消せます。', [['yes', '締めくくる', 'primary'], ['', 'まだ']]) !== 'yes') return true;
    finishSeason(c); SE = null; SF = null; save(); go('home'); toast('お疲れさまでした。新しいシーズンです');
  }
  else return false;
  return true;
}
function seasonInput(t, c) {
  const k = t.dataset.in;
  if (V === 'mform') { if (k.startsWith('opp')) MF.oppGoals[+k.slice(3)].name = t.value; else MF[k] = t.value; mDraft(c); }
  else if (V === 'tform') TF[k] = t.value;
  else if (V === 'table') TP = t.value;
  else if (V === 'send') { SE[k] = t.value; seDraft(c); }
  else return false;
  return true;
}
