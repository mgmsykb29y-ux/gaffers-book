'use strict';
/* 第2段階：選手の登録・名鑑・選手ページ・写真。app.js より先に読み込む（ここでは何も実行しない） */
const POS = ['GK', 'CB', 'RB', 'LB', 'CDM', 'CM', 'CAM', 'RM', 'LM', 'RW', 'LW', 'ST'];
const GROUPS = [['GK', 'ゴールキーパー', ['GK']], ['DF', 'ディフェンダー', ['CB', 'RB', 'LB']], ['MF', 'ミッドフィルダー', ['CDM', 'CM', 'CAM', 'RM', 'LM']], ['FW', 'フォワード', ['RW', 'LW', 'ST']]];
const PITCH = [['LW', 'ST', 'RW'], ['LM', 'CAM', 'RM'], ['', 'CM', ''], ['', 'CDM', ''], ['LB', 'CB', 'RB'], ['', 'GK', '']];
const ATTR = ['ペース', 'シュート', 'パス', 'ドリブル', '守備', 'フィジカル'];
const ATTR_GK = ['ダイビング', 'ハンドリング', 'キック', '反射神経', 'スピード', 'ポジショニング'];
const NATIONS = ['イングランド', 'スコットランド', 'ウェールズ', 'アイルランド', 'フランス', 'スペイン', 'ドイツ', 'イタリア', 'ポルトガル', 'オランダ', 'ベルギー', 'デンマーク', 'ノルウェー', 'スウェーデン', 'クロアチア', 'セルビア', 'ポーランド', 'ウクライナ', 'トルコ', 'ブラジル', 'アルゼンチン', 'ウルグアイ', 'コロンビア', 'アメリカ', 'メキシコ', 'モロッコ', 'セネガル', 'ナイジェリア', 'ガーナ', 'コートジボワール', '日本', '韓国'];
const SORTS = [['num', '背番号順'], ['ovr', 'OVRが高い順'], ['age', '年齢が若い順'], ['value', '市場価値が高い順'], ['goals', '得点が多い順'], ['assists', 'アシストが多い順'], ['apps', '出場が多い順'], ['name', '名前順']];

const PHOTOS = {};           // 'キャリアID:選手ID' → dataURL（本体とは別に保存）
let PL = { group: '', pos: '', view: 'stats', sort: 'num', col: 'age' };
let PF = null;               // 選手の入力中
let SF = null;               // シーズン成績の入力中
let BK = null;               // まとめて登録
let PID = null;              // 表示中の選手

const range = (a, b, step = 1) => { const r = []; for (let i = 0; a + i * step <= b + 1e-9; i++) r.push(Math.round((a + i * step) * 100) / 100); return r; };
const MONEY = [...range(0.1, 0.9, 0.1), ...range(1, 9.5, 0.5), ...range(10, 59, 1), ...range(60, 100, 2.5), ...range(105, 250, 5)];
const money = (c, v) => v == null ? '―' : c.currency + v + 'M';
const ageOf = (c, p) => p.age == null ? null : p.age + (c.season - p.ageSeason);
const valueAt = (p, n) => { for (let i = n; i >= 1; i--) if (p.values[i] != null) return p.values[i]; return null; };
const statOf = (p, n) => p.stats[n] || { apps: 0, goals: 0, assists: 0, rating: null, cs: 0 };
const player = (c, id) => c.players.find(p => p.id === id);
const phKey = (c, p) => c.id + ':' + p.id;

/* 6種のマーク。得点王・アシスト王・最高額は記録から自動 */
function marks(c, p) {
  const m = [], top = k => Math.max(0, ...c.players.map(x => statOf(x, c.season)[k]));
  const s = pStat(c, p, c.season);
  if (s.goals > 0 && s.goals === top('goals')) m.push(['👑', 'チーム得点王']);
  if (s.assists > 0 && s.assists === top('assists')) m.push(['🎯', 'チームアシスト王']);
  if (p.fee > 0 && p.fee === Math.max(...c.players.map(x => x.fee || 0))) m.push(['💎', 'クラブ最高額の加入']);
  if (p.captain) m.push(['©️', 'キャプテン']);
  if (p.legend) m.push(['⭐', 'レジェンド']);
  if (p.loan) m.push(['🔄', 'レンタル']);
  return m;
}
const markIcons = (c, p) => marks(c, p).map(([i, t]) => `<span title="${t}" aria-label="${t}">${i}</span>`).join('');
const silhouette = '<svg viewBox="0 0 42 42" aria-hidden="true"><circle cx="21" cy="16" r="8"/><path d="M6 42c1-11 7-16 15-16s14 5 15 16z"/></svg>';
const face = (c, p) => { const u = PHOTOS[phKey(c, p)]; return `<span class="face">${u ? `<img src="${esc(u)}" alt="" style="object-position:50% ${p.posY}%">` : silhouette}</span>`; };

/* ---------- 下から出るドラムロール ---------- */
function wheel(o) {
  return new Promise(done => {
    const d = document.createElement('dialog');
    d.className = 'sheet';
    let manual = false, edit = false, result;
    const opts = () => o.options();
    const startIndex = () => { const l = opts(); let i = l.findIndex(x => x[0] === o.value); if (i < 0) i = l.findIndex(x => x[0] === o.def); return Math.max(0, i); };
    const draw = () => {
      const l = opts();
      d.innerHTML = `<div class="sheet-head"><button type="button" data-w="close">閉じる</button><h3>${esc(o.title)}</h3>${o.list ? `<button type="button" data-w="edit">${edit ? '戻る' : '追加/編集'}</button>` : o.manual ? `<button type="button" data-w="manual">${manual ? 'ドラム' : '手入力'}</button>` : '<span></span>'}</div>
      ${o.tabs ? `<div class="seg">${o.tabs.map(([v, l]) => `<button type="button" data-w="tab" data-v="${v}" aria-pressed="${o.tab === v}">${l}</button>`).join('')}</div>` : ''}
      ${manual ? `<div class="manual"><span>${esc(o.manual)}</span><input class="field" inputmode="decimal" data-w="num" value="${o.value ?? ''}" placeholder="42.75" aria-label="${esc(o.title)}"><span>M</span></div><p class="mu">百万単位。42.75 は 4275万</p>`
        : edit ? `<div class="row"><input class="field" data-w="new" maxlength="20" placeholder="新しい名前" aria-label="追加する名前"><button type="button" class="line" data-w="add">追加</button></div>
        <div class="edit-list">${o.list().map(x => `<div class="row"><span>${esc(x)}</span><button type="button" class="line danger" data-w="del" data-v="${esc(x)}" aria-label="${esc(x)}を削除">×</button></div>`).join('')}</div>`
          : `<div class="wheel"><div class="pad"></div>${l.map((x, i) => `<button type="button" data-w="item" data-i="${i}">${esc(x[1])}</button>`).join('')}<div class="pad"></div></div>`}
      <button type="button" class="primary" data-w="ok" ${edit ? 'hidden' : ''}>決定</button>`;
      const w = d.querySelector('.wheel');
      if (w) requestAnimationFrame(() => { w.scrollTop = startIndex() * 44; });
    };
    d.addEventListener('click', e => {
      const b = e.target.closest('[data-w]'); if (!b) { if (e.target === d) d.close(); return; }
      const k = b.dataset.w;
      if (k === 'close') d.close();
      else if (k === 'item') d.querySelector('.wheel').scrollTo({ top: b.dataset.i * 44, behavior: 'smooth' }), o.value = opts()[b.dataset.i][0];
      else if (k === 'tab') { o.tab = b.dataset.v; draw(); }
      else if (k === 'manual') { manual = !manual; draw(); }
      else if (k === 'edit') { edit = !edit; draw(); }
      else if (k === 'add') { const v = d.querySelector('[data-w=new]').value.trim(); if (v) { o.add(v); o.value = v; edit = false; draw(); } }
      else if (k === 'del') { o.remove(b.dataset.v); draw(); }
      else if (k === 'ok') {
        if (manual) { const n = parseFloat(d.querySelector('[data-w=num]').value.replace(',', '.')); result = isNaN(n) ? null : Math.min(999, Math.max(0, Math.round(n * 100) / 100)); }
        else { const l = opts(), i = Math.min(l.length - 1, Math.max(0, Math.round(d.querySelector('.wheel').scrollTop / 44))); result = l[i][0]; }
        d.close();
      }
    });
    d.addEventListener('close', () => { d.remove(); done(result); });
    document.body.appendChild(d); draw(); d.showModal();
  });
}
const nums = (list, unit = '') => [[null, '未入力'], ...list.map(n => [n, n + unit])];
function fieldWheel(c, key) {
  if (key.startsWith('attr')) { const i = +key.slice(4); return { title: (PF.pos === 'GK' ? ATTR_GK : ATTR)[i], options: () => nums(range(1, 99)), value: PF.attrs[i], def: PF.ovr || 70 }; }
  return {
    num: { title: '背番号', options: () => nums(range(1, 99)), def: 10 },
    age: { title: '年齢', options: () => nums(range(15, 45), '歳'), def: 22 },
    weight: { title: '体重', options: () => nums(range(45, 130), 'kg'), def: 75 },
    height: { title: '身長', options: () => nums(range(150, 210), 'cm'), def: 180 },
    ovr: { title: 'OVR', options: () => nums(range(40, 99)), def: 70 },
    value: { title: '市場価値', options: () => [[null, '未入力'], ...MONEY.map(v => [v, money(c, v)])], def: 10, manual: c.currency },
    fee: { title: '加入時の移籍金', options: () => [[null, 'なし・未入力'], ...MONEY.map(v => [v, money(c, v)])], def: 10, manual: c.currency },
    nat: {
      title: '国籍', options: () => [[null, '未入力'], ...S.nations.map(n => [n, n])], def: null, list: () => S.nations,
      add: v => { if (!S.nations.includes(v)) { S.nations.push(v); save(); } }, remove: v => { S.nations = S.nations.filter(x => x !== v); save(); }
    }
  }[key];
}
const fieldValue = () => ({ num: PF.num, age: PF.age, height: PF.height, weight: PF.weight, ovr: PF.ovr, value: PF.value, fee: PF.fee, nat: PF.nat });

/* ---------- 名鑑（Fotmob型） ---------- */
const ISO = { 'アイルランド': 'IE', 'フランス': 'FR', 'スペイン': 'ES', 'ドイツ': 'DE', 'イタリア': 'IT', 'ポルトガル': 'PT', 'オランダ': 'NL', 'ベルギー': 'BE', 'デンマーク': 'DK', 'ノルウェー': 'NO', 'スウェーデン': 'SE', 'クロアチア': 'HR', 'セルビア': 'RS', 'ポーランド': 'PL', 'ウクライナ': 'UA', 'トルコ': 'TR', 'ブラジル': 'BR', 'アルゼンチン': 'AR', 'ウルグアイ': 'UY', 'コロンビア': 'CO', 'アメリカ': 'US', 'メキシコ': 'MX', 'モロッコ': 'MA', 'セネガル': 'SN', 'ナイジェリア': 'NG', 'ガーナ': 'GH', 'コートジボワール': 'CI', '日本': 'JP', '韓国': 'KR', 'オーストラリア': 'AU', 'カザフスタン': 'KZ', 'マリ': 'ML', 'ガンビア': 'GM', 'スイス': 'CH', 'オーストリア': 'AT', 'チェコ': 'CZ', 'カナダ': 'CA', 'エジプト': 'EG', 'カメルーン': 'CM', 'チリ': 'CL', 'ペルー': 'PE', 'エクアドル': 'EC', 'ベネズエラ': 'VE', 'パラグアイ': 'PY', 'スコットランド': 'GB-SCT', 'ウェールズ': 'GB-WLS', 'イングランド': 'GB-ENG' };
const tagFlag = code => '\u{1F3F4}' + [...code.toLowerCase()].map(ch => String.fromCodePoint(0xE0000 + ch.charCodeAt(0))).join('') + '\u{E007F}';
const flag = n => { const c = ISO[n]; if (!c) return ''; return c.includes('-') ? tagFlag(c.replace('GB-', 'GB').replace('SCT', 'SCT').replace('WLS', 'WLS').replace('ENG', 'ENG')) : String.fromCodePoint(...[...c].map(ch => 0x1F1E6 + ch.charCodeAt(0) - 65)); };
const POSJA = { GK: 'ゴールキーパー', CB: 'センターバック', RB: '右サイドバック', LB: '左サイドバック', CDM: '守備的ミッドフィルダー', CM: 'セントラルミッドフィルダー', CAM: '攻撃的ミッドフィルダー', RM: '右ミッドフィルダー', LM: '左ミッドフィルダー', RW: '右ウイング', LW: '左ウイング', ST: 'ストライカー' };
const PCOLS = [['age', '年齢'], ['ovr', 'OVR'], ['apps', '試合'], ['goals', 'ゴール'], ['assists', 'アシスト'], ['rating', '評価'], ['value', '市場価値']];
const colVal = (c, p, k) => {
  const s = pStat(c, p, c.season);
  return k === 'age' ? (ageOf(c, p) ?? '―') : k === 'ovr' ? (p.ovr ?? '―') : k === 'rating' ? (s.rating != null ? s.rating.toFixed(1) : '―') : k === 'value' ? money(c, valueAt(p, c.season)) : s[k];
};
const squadOrder = c => {
  const key = { num: p => p.num ?? 999, ovr: p => -(p.ovr ?? 0), age: p => ageOf(c, p) ?? 999, value: p => -(valueAt(p, c.season) ?? 0), goals: p => -pStat(c, p, c.season).goals, assists: p => -pStat(c, p, c.season).assists, apps: p => -pStat(c, p, c.season).apps }[PL.sort];
  const cmp = (a, b) => key ? key(a) - key(b) || (a.name.localeCompare(b.name, 'ja')) : a.name.localeCompare(b.name, 'ja');
  return GROUPS.map(([code, label, list]) => ({ code, label, rows: c.players.filter(inSquad).filter(p => list.includes(p.pos)).sort(cmp) }));
};
function vPlayers(c) {
  const all = c.players.filter(inSquad), avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const ages = all.map(p => ageOf(c, p)).filter(x => x != null), ovrs = all.map(p => p.ovr).filter(x => x != null);
  const total = Math.round(all.reduce((a, p) => a + (valueAt(p, c.season) || 0), 0) * 10) / 10;
  const colName = PCOLS.find(x => x[0] === PL.col)[1];
  const row = p => `<button class="prow" data-act="popen" data-v="${esc(p.id)}">${face(c, p)}<span class="pn"><b>${p.num ?? ''} ${esc(p.name)} <small class="mk">${markIcons(c, p)}</small></b><span>${flag(p.nat)} ${esc(p.nat || '')}${p.subs.length ? '　' + p.subs.join(' ') : ''}</span></span><span class="pv num2">${colVal(c, p, PL.col)}</span></button>`;
  const order = squadOrder(c).filter(g => (!PL.group || g.code === PL.group) && g.rows.length && (!PL.pos || g.rows.some(p => p.pos === PL.pos || p.subs.includes(PL.pos))));
  const det = GROUPS.find(g => g[0] === PL.group);
  const lists = order.map(g => { const rows = PL.pos ? g.rows.filter(p => p.pos === PL.pos || p.subs.includes(PL.pos)) : g.rows; return rows.length ? `<section class="plist"><h3>${g.label}<small>${colName}</small></h3>${rows.map(row).join('')}</section>` : ''; }).join('');
  return `<main>${seg('go', [['players', '名鑑'], ['transfers', '移籍']], 'players')}
  ${all.length ? `<div class="stats four"><div><div class="num">${all.length}</div><div class="mu">人数</div></div><div><div class="num">${ages.length ? avg(ages).toFixed(1) : '―'}</div><div class="mu">平均年齢</div></div><div><div class="num">${ovrs.length ? avg(ovrs).toFixed(1) : '―'}</div><div class="mu">平均OVR</div></div><div><div class="num">${money(c, total)}</div><div class="mu">総市場価値</div></div></div>` : ''}
  <div class="row two"><button class="primary" data-act="padd">＋ 選手を追加</button><button class="line gold" data-act="bulk">まとめて登録</button></div>
  ${all.length ? `<div class="row two"><label class="line">写真をまとめて登録<input type="file" accept="image/*" multiple data-ch="pphotos" hidden></label><button class="line" data-act="pprompt">宣材写真の指示文</button></div>` : ''}
  ${all.length ? `${seg('pgroup', [['', '全て'], ...GROUPS.map(g => [g[0], g[0]])], PL.group)}
  ${det && det[2].length > 1 ? seg('ppos', [['', det[0] + '全部'], ...det[2].map(x => [x, x])], PL.pos) + (PL.pos ? '<p class="mu">サブポジションの選手も含みます</p>' : '') : ''}
  <div class="row two"><button class="line row" data-act="psort"><span class="mu">並べ替え</span><span>${SORTS.find(x => x[0] === PL.sort)[1]}　▾</span></button><button class="line row" data-act="pcol"><span class="mu">右の数字</span><span>${colName}　▾</span></button></div>
  ${lists || '<p class="mu">当てはまる選手がいません。</p>'}`
    : '<div class="box"><p>まだ選手がいません。1人ずつ追加するか、「まとめて登録」で1行に1人ずつ書いて一度に登録します。</p></div>'}
  ${c.players.some(p => !inSquad(p)) ? `${sec('クラブを離れた選手', 'レンタル中も含む')}<section class="plist">${c.players.filter(p => !inSquad(p)).map(p => `<button class="prow" data-act="popen" data-v="${esc(p.id)}">${face(c, p)}<span class="pn"><b>${esc(p.name)}</b><span>${p.away ? 'レンタル中' : esc(seasonLabel(c.ver, p.left.season) + ' ' + p.left.type)}</span></span></button>`).join('')}</section>` : ''}
  </main>`;
}

/* ---------- 選手ページ ---------- */
function radar(p) {
  const labels = p.pos === 'GK' ? ATTR_GK : ATTR, cx = 179, cy = 135, R = 92;
  const pt = (i, r) => { const a = Math.PI / 3 * i - Math.PI / 2; return [(cx + Math.cos(a) * r).toFixed(1), (cy + Math.sin(a) * r).toFixed(1)]; };
  const ring = k => `<polygon points="${range(0, 5).map(i => pt(i, R * k).join(',')).join(' ')}" class="ring"/>`;
  const text = range(0, 5).map(i => { const [x, y] = pt(i, R + 22); const an = i === 0 || i === 3 ? 'middle' : i < 3 ? 'start' : 'end'; return `<text x="${x}" y="${y - 3}" text-anchor="${an}" class="l">${labels[i]}</text><text x="${x}" y="${+y + 13}" text-anchor="${an}" class="v">${p.attrs[i] ?? '―'}</text>`; }).join('');
  return `<svg class="radar" viewBox="0 -4 358 280" role="img" aria-label="能力レーダー">${[.25, .5, .75, 1].map(ring).join('')}<polygon points="${range(0, 5).map(i => pt(i, R * (p.attrs[i] || 0) / 99).join(',')).join(' ')}" class="shape"/>${text}</svg>`;
}
function valueChart(c, p) {
  const pts = Object.keys(p.values).map(Number).filter(n => p.values[n] != null).sort((a, b) => a - b).slice(-6);
  if (!pts.length) return '<p class="mu">市場価値を入れると、ここに推移が出ます。</p>';
  const max = Math.max(...pts.map(n => p.values[n])) || 1, x = i => pts.length === 1 ? 179 : 40 + i * (278 / (pts.length - 1)), y = v => 112 - v / max * 82;
  return `<svg class="chart" viewBox="0 0 358 150" role="img" aria-label="市場価値の推移"><path d="M16 128H342" class="ring"/>${pts.length > 1 ? `<polyline points="${pts.map((n, i) => x(i) + ',' + y(p.values[n])).join(' ')}"/>` : ''}${pts.map((n, i) => `<circle cx="${x(i)}" cy="${y(p.values[n])}" r="4.5"/><text x="${x(i)}" y="${y(p.values[n]) - 10}" text-anchor="middle" class="v">${money(c, p.values[n])}</text><text x="${x(i)}" y="145" text-anchor="middle" class="l">${seasonLabel(c.ver, n)}</text>`).join('')}</svg>`;
}
let PT = 'profile', PCV = 'season';
const PMAP = { ST: [50, 9], LW: [17, 14], RW: [83, 14], CAM: [50, 28], LM: [13, 40], RM: [87, 40], CM: [50, 46], CDM: [50, 60], LB: [14, 76], CB: [50, 78], RB: [86, 76], GK: [50, 92] };
const pitchSvg = '<svg viewBox="0 0 100 133" preserveAspectRatio="none" aria-hidden="true"><rect x="3" y="3" width="94" height="127"/><path d="M3 66.5H97"/><circle cx="50" cy="66.5" r="11"/><rect x="26" y="3" width="48" height="20"/><rect x="38" y="3" width="24" height="8"/><rect x="26" y="110" width="48" height="20"/><rect x="38" y="122" width="24" height="8"/></svg>';
const nameOf = x => x.nick || x.name;
function blurb(c, p) {
  if (p.blurb) return p.blurb;
  const n = c.season, s = statOf(p, n), age = ageOf(c, p), m = marks(c, p).map(x => x[1]);
  const out = [`${age != null ? age + '歳の' : ''}${p.nat ? p.nat + '出身の' : ''}${POSJA[p.pos] || '選手'}。`];
  if (s.apps) out.push(`${seasonLabel(c.ver, n)}は${s.apps}試合に出場し、${s.goals}得点${s.assists}アシストを記録している。`);
  if (m.includes('得点王')) out.push('今季はチームの得点王。');
  if (m.includes('アシスト王')) out.push('チームのアシスト王でもある。');
  if (p.captain) out.push('キャプテンとしてチームを引っ張る。');
  if (p.legend) out.push('クラブのレジェンドとして語り継がれている。');
  if (p.loan) out.push('レンタル移籍で加わった。');
  return out.join('');
}
const orderIds = c => squadOrder(c).flatMap(g => g.rows).map(p => p.id);
const loanFromOf = (c, p) => { const t = [...c.transfers].reverse().find(x => x.pid === p.id && x.kind === 'in' && x.type === 'レンタル'); return t ? t.club : ''; };
function seasonRows(c, p) {
  const out = [];
  for (let n = c.season; n >= firstSeason(c); n--) {
    const s = pStat(c, p, n), has = p.stats[n] || s.apps || s.goals || s.assists;
    if (has) out.push({ club: c.club, label: seasonLabel(c.ver, n), n, apps: s.apps || 0, goals: s.goals || 0, assists: s.assists || 0, mins: s.mins, loan: p.loan && n === c.season, from: p.loan && n === c.season ? loanFromOf(c, p) : '', own: true });
  }
  for (const x of p.prior || []) out.push({ club: x.club, label: x.label, apps: x.apps, goals: x.goals, assists: x.assists, mins: x.mins, loan: !!x.from, from: x.from, youth: !!x.youth, own: false });
  return out;
}
const crest = (c, r) => r.own ? badge(c) : `<span class="badge" style="--c:#6b6870">${esc(initials(r.club))}</span>`;
function pTab(c, p) {
  const n = c.season, s = pStat(c, p, n), gk = p.pos === 'GK';
  if (PT === 'matches') {
    const sn = selSeason(c), rows = playerMatches(c, p, sn, SEL.comp || 'all');
    return `${filterBar(c)}
    <section class="plist">${rows.map(({ m, e, ev }) => `<button class="mrow" data-act="mx_open" data-v="${esc(m.id)}"><span class="mu">${m.date ? m.date.replace(/-/g, '.') + '　' : ''}${m.round ? '第' + m.round + '節　' : ''}${esc(m.comp)}</span><span class="tag">${[e ? (e.st ? '先発' : e.on ? '途中出場' : 'ベンチ') : '', e && e.rating != null ? e.rating.toFixed(1) : '', ...ev.map(([k, t]) => k + (t ? ' ' + t + "'" : ''))].filter(Boolean).join('　')}</span><b>${esc(m.opp)}</b><span class="mu"><i class="res ${resultOf(m)[1]}">${resultOf(m)[0]}</i> ${m.gf}–${m.ga}　${esc(venue(m))}${e ? '　' + playedMin(e) + '分' : ''}</span></button>`).join('') || '<p class="mu" style="padding:16px">この条件で出場した試合の記録はありません。試合の「出場メンバー」に入れると並びます。</p>'}</section>`;
  }
  if (PT === 'stats') {
    const bars = (gk ? ATTR_GK : ATTR).map((l, i) => `<div class="attrbar"><span>${l}</span><i><b style="width:${p.attrs[i] || 0}%"></b></i><span>${p.attrs[i] ?? '―'}</span></div>`).join('');
    return `<div class="statcard"><h3>能力<small>OVR ${p.ovr ?? '―'}</small></h3>${p.attrs.some(x => x != null) ? radar(p) + bars : '<p class="mu">メニューの「編集」で能力6項目を入れると、ここに出ます。</p>'}</div>
    <div class="statcard"><h3>成長ログ</h3>${growthLog(c, p)}</div>
    <div class="statcard"><h3>市場価値の推移</h3>${valueChart(c, p)}</div>
    <div class="statcard"><h3>今季の成績<small>${esc(seasonLabel(c.ver, n))}</small></h3><div class="stats ${gk ? 'five' : 'four'}">${[['試合', s.apps], ['ゴール', s.goals], ['アシスト', s.assists], ['評価', s.rating != null ? s.rating.toFixed(1) : '―'], ...(gk ? [['無失点', s.cs]] : [])].map(([l, v]) => `<div><div class="num">${v}</div><div class="mu">${l}</div></div>`).join('')}</div><button class="line gold" data-act="stats" style="width:100%;margin-top:12px">成績を入力する</button></div>`;
  }
  if (PT === 'career') {
    const rows = seasonRows(c, p), pro = rows.filter(r => !r.youth), youth = rows.filter(r => r.youth);
    const byClub = list => { const g = []; for (const r of list) { const last = g[g.length - 1]; if (last && last.club === r.club && !!last.loan === !!r.loan) { last.apps += r.apps; last.goals += r.goals; last.assists += r.assists; last.from2 = r.label; } else g.push({ ...r, from2: r.label }); } return g; };
    const line = (r, lab) => `<div class="crow">${crest(c, r)}<span><b>${esc(r.club)}</b>${r.loan ? '<small>（レンタル移籍）</small>' : ''}<small>${esc(lab)}</small>${r.from ? `<small style="color:var(--gold)">所属元：${esc(r.from)}</small>` : ''}</span><span class="nn">${r.apps}</span><span class="nn">${r.goals}</span><span class="nn">${r.assists}</span></div>`;
    const card = (t, list, club) => list.length ? `<div class="statcard" style="padding:0"><h3 style="padding:16px 16px 0">${t}</h3><div class="cth"><span></span><span>${club ? 'クラブ' : 'クラブ / シーズン'}</span><span>出場</span><span>G</span><span>A</span></div>${club ? byClub(list).map(r => line(r, r.from2 === r.label ? r.label : r.from2 + ' – ' + r.label)).join('') : list.map(r => line(r, r.label)).join('')}</div>` : '';
    return `${seg('pcv', [['season', 'シーズン別'], ['club', 'クラブ別']], PCV)}${card('プロフェッショナルキャリア', pro, PCV === 'club')}${card('ユース・リザーブ', youth, PCV === 'club') || ''}${rows.length ? '' : '<div class="box"><p class="mu">「成績を入力する」で今季の成績を入れると、ここに並びます。</p></div>'}
    ${c.transfers.some(t => t.pid === p.id) ? `${sec('移籍歴')}<div class="list">${c.transfers.filter(t => t.pid === p.id).map(t => `<div><span class="mu">${seasonLabel(c.ver, t.season)}</span><span>${t.kind === 'in' ? '加入' : '退団'}（${esc(t.type)}）${esc(t.club)}</span><b>${t.fee != null ? money(c, t.fee) : ''}</b></div>`).join('')}</div>` : ''}`;
  }
  const url = PHOTOS[phKey(c, p)], age = ageOf(c, p), di = divIndex(c, c.club);
  const subs = p.subs.map(x => POSJA[x]).join('、');
  const dots = [[p.pos, ''], ...p.subs.map(x => [x, 's'])].filter(([x]) => PMAP[x]).map(([x, k]) => `<i class="${k}" style="left:${PMAP[x][0]}%;top:${PMAP[x][1]}%">${x}</i>`).join('');
  return `<div class="infocard">${[[p.height ?? '―', 'cm', '身長'], [age ?? '―', '歳', '年齢'], [null, '', '国籍'], [p.num ?? '―', '', '背番号'], [p.foot || '―', '', '利き足'], [p.weight ?? '―', 'kg', '体重']].map(([v, u, l], i) => i === 2 ? `<div><div style="font-size:16px;font-weight:700">${flag(p.nat)} ${esc(p.nat || '―')}</div><small>国籍</small></div>` : `<div><div class="num">${v}<span style="font-size:15px"> ${v === '―' ? '' : u}</span></div><small>${l}</small></div>`).join('')}</div>
  <p class="mu">OVR：${p.ovr ?? '―'}　市場価値：${money(c, valueAt(p, n))}　移籍金：${money(c, p.fee)}${p.contract ? '　契約：' + p.contract + '年まで' : ''}</p>
  <div class="statcard"><h3>${esc(divName(c, di) || 'リーグ')}<small>${esc(seasonLabel(c.ver, n))}</small></h3><div class="stats ${gk ? 'five' : 'four'}">${[['試合', s.apps], ['ゴール', s.goals], ['アシスト', s.assists], [gk ? '無失点' : '出場時間', gk ? s.cs : (s.mins != null ? s.mins + '<small>分</small>' : '―')]].map(([l, v]) => `<div><div class="num">${v}</div><div class="mu">${l}</div></div>`).join('')}</div></div>
  <div class="statcard"><div class="row"><h3 style="margin:0">ポジション</h3><button class="line" data-act="pedit2">編集</button></div><div class="row" style="align-items:flex-start;margin-top:12px"><div style="flex:1"><p class="mu">● 主要ポジション</p><p><b>${POSJA[p.pos] || '―'}</b></p>${subs ? `<p class="mu" style="margin-top:10px">○ サブポジション</p><p><b>${esc(subs)}</b></p>` : ''}</div><div class="pmap" style="width:46%">${pitchSvg}${dots}</div></div></div>
  <p class="blurb">${esc(blurb(c, p))}</p>
  <button class="line gold" data-act="stats" style="width:100%">成績を入力する</button>
  <div class="row two"><label class="line gold">${url ? '写真を変える' : '＋ この選手の写真'}<input type="file" accept="image/*" data-ch="pphoto" hidden></label>${url ? '<button class="line" data-act="pnophoto">写真を外す</button>' : ''}</div>
  ${url ? `<label class="row"><span class="mu">写真の上下の位置</span><input type="range" min="0" max="100" value="${p.posY}" data-ch="posy" style="flex:1"></label>` : ''}`;
}
function vPlayer(c) {
  const p = player(c, PID); if (!p) return vPlayers(c);
  const url = PHOTOS[phKey(c, p)], ids = orderIds(c), at = ids.indexOf(p.id), prev = at > 0 ? player(c, ids[at - 1]) : null, next = at >= 0 && at < ids.length - 1 ? player(c, ids[at + 1]) : null;
  return `<main><div class="pbar"><button data-act="go" data-v="players">← 一覧へ</button><button data-act="pmenu" aria-label="メニュー">⋮</button></div>
  <div class="pid"><span class="bigface">${url ? `<img src="${esc(url)}" alt="${esc(p.name)}の写真" style="object-position:50% ${p.posY}%">` : silhouette}</span><div><h1>${esc(p.name)}</h1><span class="chip">${badge(c)}${esc(c.club)}</span><div class="mu">#${p.num ?? '―'}　${p.pos}${p.subs.length ? '　' + p.subs.join(' ') : ''}　<small>${markIcons(c, p)}</small></div></div></div>
  ${prev || next ? `<div class="pn2">${prev ? `<button data-act="pnav" data-v="${esc(prev.id)}">‹ ${esc(prev.name)}</button>` : '<span></span>'}${next ? `<button data-act="pnav" data-v="${esc(next.id)}">${esc(next.name)} ›</button>` : '<span></span>'}</div>` : ''}
  <div class="tabs">${[['profile', 'プロフィール'], ['matches', '試合'], ['stats', 'スタッツ'], ['career', '成績']].map(([v, l]) => `<button data-act="ptab" data-v="${v}" aria-pressed="${PT === v}">${l}</button>`).join('')}</div>
  ${pTab(c, p)}</main>`;
}

/* ---------- 選手の追加・編集 ---------- */
const newPlayer = () => ({ id: '', nick: '', name: '', pos: '', subs: [], num: null, age: null, nat: null, height: null, weight: null, foot: '', ovr: null, value: null, fee: null, attrs: [null, null, null, null, null, null], captain: false, legend: false, loan: false, mode: 'main' });
function editForm(c, p) { return { ...newPlayer(), ...JSON.parse(JSON.stringify(p)), age: ageOf(c, p), value: valueAt(p, c.season), mode: 'main' }; }
const pitch = (main, subs, act) => `<div class="pitch">${PITCH.map(r => r.map(x => x ? `<button type="button" data-act="${act}" data-v="${x}" class="${x === main ? 'main' : subs.includes(x) ? 'sub' : ''}" aria-pressed="${x === main || subs.includes(x)}">${x}<small>${x === main ? 'メイン' : subs.includes(x) ? 'サブ' : '　'}</small></button>` : '<span></span>').join('')).join('')}</div>`;
function applyPos(o, mode, x) {
  if (mode === 'main') { o.pos = x; o.subs = o.subs.filter(s => s !== x); }
  else if (x !== o.pos) o.subs = o.subs.includes(x) ? o.subs.filter(s => s !== x) : [...o.subs, x];
}
const canSave = () => !!(PF.name.trim() && PF.pos);
const saveLabel = () => !PF.name.trim() ? '名前を入力してください' : !PF.pos ? 'ポジションを選んでください' : PF.id ? '保存する' : '登録する';
function vPlayerForm(c) {
  const f = PF, pick = (k, l, v) => `<button class="pick" data-act="pfield" data-v="${k}"><span>${l}</span><span>${esc(v)}　›</span></button>`;
  return `<main>${hero('head-new', 'REGISTRATION', f.id ? '選手を編集' : '選手を追加', f.id ? 'player' : 'players')}
  <input class="field" data-in="name" maxlength="30" value="${esc(f.name)}" placeholder="選手名" aria-label="選手名" autocomplete="off">
  <input class="field" data-in="nick" maxlength="15" value="${esc(f.nick || '')}" placeholder="呼び名（任意。メモの読み取り用。例：ピノ）" aria-label="呼び名" autocomplete="off">
  ${sec('ポジション', 'メインは1つ、サブはいくつでも')}
  ${seg('pmode', [['main', 'メインを選ぶ'], ['sub', 'サブを選ぶ']], f.mode)}
  ${pitch(f.pos, f.subs, 'ppick')}
  ${sec('基本の情報', '入れなくてもOK')}
  <div class="picks">${pick('num', '背番号', f.num ?? '―')}${pick('age', '年齢', f.age != null ? f.age + '歳' : '―')}${pick('ovr', 'OVR', f.ovr ?? '―')}${pick('nat', '国籍', f.nat || '―')}${pick('height', '身長', f.height ? f.height + 'cm' : '―')}${pick('weight', '体重', f.weight ? f.weight + 'kg' : '―')}${pick('value', '市場価値', money(c, f.value))}${pick('fee', '移籍金', money(c, f.fee))}</div>
  ${seg('pfoot', [['', '利き足なし'], ['右', '右'], ['左', '左'], ['両', '両']], f.foot)}
  ${sec('能力6項目', '主力だけでもOK')}
  <div class="picks">${(f.pos === 'GK' ? ATTR_GK : ATTR).map((l, i) => pick('attr' + i, l, f.attrs[i] ?? '―')).join('')}</div>
  ${sec('マーク', '👑🎯💎は自動')}
  <div class="tags">${[['captain', '©️ キャプテン'], ['legend', '⭐ レジェンド'], ['loan', '🔄 レンタル']].map(([k, l]) => `<button data-act="pflag" data-v="${k}" aria-pressed="${f[k]}">${l}</button>`).join('')}</div>
  <button class="primary" id="psubmit" data-act="psubmit" ${canSave() ? '' : 'disabled'}>${saveLabel()}</button>
  ${f.id ? '' : '<button class="line" data-act="psubmitnext">登録して続けて次の選手</button><button class="line" data-act="pclear">入力を消す</button>'}
  </main>`;
}
function commitPlayer(c) {
  const f = PF, old = f.id ? player(c, f.id) : null;
  const p = old || { id: uid(), values: {}, stats: {}, posY: 25, left: null, away: false };
  Object.assign(p, { nick: (f.nick || '').trim(), name: f.name.trim(), pos: f.pos, subs: f.subs, num: f.num, age: f.age, ageSeason: c.season, nat: f.nat, height: f.height, weight: f.weight ?? null, foot: f.foot, ovr: f.ovr, fee: f.fee, attrs: f.attrs, captain: f.captain, legend: f.legend, loan: f.loan });
  if (f.ovr != null) { p.ovrs = { ...(p.ovrs || {}), [c.season]: f.ovr }; }
  if (f.value != null) p.values[c.season] = f.value;
  else if (valueAt(p, c.season) != null) delete p.values[c.season];
  if (p.captain) c.players.forEach(x => { if (x !== p) x.captain = false; });
  if (!old) c.players.push(p);
  return p;
}

/* ---------- シーズン成績 ---------- */
const STAT_MAX = { apps: 80, goals: 150, assists: 150, cs: 80 };
function vStats(c) {
  const p = player(c, PID), d = SF.data;
  const step = (k, l) => `<div class="stepper"><span>${l}</span><button data-act="sdec" data-v="${k}" aria-label="${l}を1減らす">−</button><button class="num" data-act="swheel" data-v="${k}" aria-label="${l}">${d[k]}</button><button data-act="sinc" data-v="${k}" aria-label="${l}を1増やす">＋</button></div>`;
  return `<main>${hero('head-hist', 'SEASON STATS', p.name, 'player')}
  <div class="row"><span>シーズン</span><select class="field" style="width:auto" data-ch="sseason" aria-label="シーズン">${range(1, c.season).reverse().map(n => `<option value="${n}" ${n === SF.season ? 'selected' : ''}>${seasonLabel(c.ver, n)}</option>`).join('')}</select></div>
  ${step('apps', '出場')}${step('goals', '得点')}${step('assists', 'アシスト')}${p.pos === 'GK' ? step('cs', '無失点') : ''}
  <button class="pick" data-act="swheel" data-v="rating"><span>平均評価</span><span>${d.rating != null ? d.rating.toFixed(1) : '―'}　›</span></button>
  <button class="pick" data-act="swheel" data-v="value"><span>市場価値（この年）</span><span>${money(c, SF.value)}　›</span></button>
  <button class="primary" data-act="ssave">保存する</button></main>`;
}
function statsForm(c, p, n) { return { season: n, data: { ...statOf(p, n) }, value: p.values[n] ?? null }; }

/* ---------- まとめて登録 ---------- */
const POS_ALIAS = { CF: 'ST', RWB: 'RB', LWB: 'LB' };
const ROLE_WORDS = ['チームの要', '主力選手', 'サブ要員', '今後に期待']; // スカッド画面の「役割」は名前に含めない
const FLAG_WORDS = { キャプテン: 'captain', レジェンド: 'legend', レンタル: 'loan' };
const STAT_WORDS = { 出場: 'apps', 得点: 'goals', アシスト: 'assists', 無失点: 'cs', 評価: 'rating' };
/* 1行1人。名前とポジションのほかは任意。数字だけのものは「背番号 → 年齢 → OVR」の順、
   それ以外は「172cm」「右利き」「価値€42M」のように形や言葉で見分けるので順番は自由 */
function parseLine(line, nations = NATIONS) {
  const tokens = line.normalize('NFKC').replace(/[,、|]/g, ' ').trim().split(/\s+/).filter(Boolean);
  const found = [], ns = [], name = [], x = { stats: {} };
  const amount = (n, unit) => Math.round((unit === 'K' || unit === 'k' ? +n / 1000 : +n) * 100) / 100;
  for (const t of tokens) {
    const ps = t.toUpperCase().split('/').map(q => POS_ALIAS[q] || q);
    let m;
    if (ROLE_WORDS.includes(t)) continue;
    else if (ps.every(q => POS.includes(q))) found.push(...ps);
    else if (/^\d{1,2}$/.test(t)) ns.push(+t);
    else if ((m = t.match(/^(\d{2})歳$/))) x.age = +m[1];
    else if ((m = t.match(/^OVR:?(\d{2})$/i))) x.ovr = +m[1];
    else if ((m = t.match(/^(?:#|No\.?)(\d{1,2})$/i))) x.num = +m[1];
    else if ((m = t.match(/^(\d{3})cm$/i))) x.height = +m[1];
    else if (/^\d{2,3}kg$/i.test(t)) continue;
    else if ((m = t.match(/^(?:利き足:?([右左両])足?|([右左両])利き)$/))) x.foot = m[1] || m[2];
    else if ((m = t.match(/^呼び名:?(.+)$/))) x.nick = m[1].slice(0, 15);
    else if ((m = t.match(/^国籍:?(.+)$/))) x.nat = m[1].slice(0, 20);
    else if (nations.includes(t)) x.nat = t;
    else if ((m = t.match(/^移籍金:?[€£¥]?(\d+(?:\.\d+)?)([MmKk]?)$/))) x.fee = amount(m[1], m[2]);
    else if ((m = t.match(/^(?:市場価値|価値):?[€£¥]?(\d+(?:\.\d+)?)([MmKk]?)$/)) || (m = t.match(/^[€£¥](\d+(?:\.\d+)?)([MmKk]?)$/))) x.value = amount(m[1], m[2]);
    else if ((m = t.match(/^能力:?((?:\d{1,2}\/){5}\d{1,2})$/))) x.attrs = m[1].split('/').map(Number);
    else if ((m = t.match(/^(出場|得点|アシスト|無失点|評価):?(\d+(?:\.\d+)?)$/))) x.stats[STAT_WORDS[m[1]]] = m[1] === '評価' ? Math.min(10, +m[2]) : Math.min(200, Math.round(+m[2]));
    else if (FLAG_WORDS[t]) x[FLAG_WORDS[t]] = true;
    else name.push(t);
  }
  /* 言葉で指定された分は、数字の順番から抜く。数字が2つで後ろが46以上なら、年齢ではなくOVR */
  const slots = ['num', 'age', 'ovr'].filter(k => x[k] == null);
  if (slots.join() === 'num,age,ovr' && ns.length === 2 && ns[1] > 45) slots.splice(1, 1);
  slots.forEach((k, i) => { if (ns[i] != null) x[k] = ns[i]; });
  const uniq = [...new Set(found)];
  const inside = (v, lo, hi) => v >= lo && v <= hi ? v : null;
  return { ...x, name: name.join(' ').slice(0, 30), pos: uniq[0] || '', subs: uniq.slice(1), num: inside(x.num, 1, 99), age: inside(x.age, 15, 45), ovr: inside(x.ovr, 40, 99), height: inside(x.height, 140, 230) };
}
function parseBulk(c, text) {
  const seen = new Set();
  return text.split(/\n/).map(l => parseLine(l, S.nations)).filter(r => r.name).map(r => {
    const old = c.players.find(p => p.name === r.name), dup = seen.has(r.name); seen.add(r.name);
    return { ...r, dup, update: old ? old.id : '' };
  });
}
/* 書いてある項目だけを入れる。登録済みの選手は上書き（書いていない項目はそのまま） */
function commitRow(c, r) {
  const old = r.update && player(c, r.update);
  PF = old ? editForm(c, old) : newPlayer();
  for (const k of ['nick', 'num', 'age', 'ovr', 'height', 'foot', 'nat', 'value', 'fee', 'attrs', 'captain', 'legend', 'loan']) if (r[k] != null) PF[k] = r[k];
  PF.name = r.name;
  if (r.pos) PF.pos = r.pos;
  if (r.subs.length) PF.subs = r.subs;
  PF.subs = PF.subs.filter(q => q !== PF.pos);
  if (r.nat && !S.nations.includes(r.nat)) S.nations.push(r.nat);
  const p = commitPlayer(c);
  if (Object.keys(r.stats).length) p.stats[c.season] = { ...pStat(c, p, c.season), ...r.stats };
  return p;
}
const extras = r => [r.age != null ? r.age + '歳' : '', r.ovr != null ? 'OVR ' + r.ovr : '', r.nat || '', r.height ? r.height + 'cm' : '', r.foot ? r.foot + '利き' : '', r.value != null ? '価値' + r.value + 'M' : '', r.fee != null ? '移籍金' + r.fee + 'M' : '', r.attrs ? '能力' : '', Object.keys(r.stats).length ? '成績' : '', r.captain ? '©️' : '', r.legend ? '⭐' : '', r.loan ? '🔄' : ''].filter(Boolean).join('　');

function vBulk(c) {
  const rows = BK.rows, ok = rows ? rows.filter(r => !r.dup) : [], miss = ok.filter(r => !r.pos && !r.update).length, ups = ok.filter(r => r.update).length;
  let body;
  if (BK.edit != null) {
    const r = rows[BK.edit];
    body = `<div class="box hi"><b>${esc(r.name)}</b> のポジション</div>${seg('bmode', [['main', 'メインを選ぶ'], ['sub', 'サブを選ぶ']], BK.mode)}${pitch(r.pos, r.subs, 'bpick')}<button class="primary" data-act="bclose">完了</button><button class="line danger" data-act="bremove">この行を外す</button>`;
  } else if (rows) {
    body = `${sec(ok.length + '人を読み取りました', 'タップでポジション変更')}
    <div class="list">${rows.map((r, i) => `<button data-act="bedit" data-v="${i}" ${r.dup ? 'disabled' : ''}><span><b>${r.num ?? '―'}</b>　${esc(r.name)}${r.update ? ' <i class="upd">更新</i>' : ''}<br><span class="mu">${esc(extras(r))}</span></span><span class="${r.pos || r.update ? '' : 'warn'}">${r.dup ? '重複' : r.pos ? [r.pos, ...r.subs].join('/') : r.update ? '' : '要選択'}</span></button>`).join('')}</div>
    <button class="primary" data-act="bsave" ${ok.length && !miss ? '' : 'disabled'}>${!ok.length ? '登録する選手がいません' : miss ? 'ポジション未選択が' + miss + '人います' : [ok.length - ups ? (ok.length - ups) + '人を登録' : '', ups ? ups + '人を更新' : ''].filter(Boolean).join('・') + 'する'}</button>
    <button class="line" data-act="bback">文字を直す</button>`;
  } else {
    body = `<p>1行に1人、<b>名前 ポジション 背番号 年齢 OVR</b> の順に書きます。後ろの数字は省略できます。サブは「ST/LW」のように書きます。登録済みの選手は、書いた項目だけ更新します。</p>
    <details class="box"><summary>足せる情報（どれも任意・順番は自由）</summary><p class="mu">172cm／右利き／スペイン（または 国籍:◯◯）／価値€42M／移籍金€30M／能力86/84/72/83/38/70／出場24 得点17 アシスト6 評価7.9 無失点10／キャプテン・レジェンド・レンタル</p></details>
    <textarea class="field" data-in="text" placeholder="例）&#10;林 蓮 ST/LW 9 21 84&#10;佐藤 GK 1 29" aria-label="選手の一覧" style="min-height:220px">${esc(BK.text)}</textarea>
    <p class="mu">写真の文字を長押しでコピーして貼り付けてもOKです。読み取った後に、一覧で確認してから登録します。</p>
    <button class="primary" data-act="bread">読み取る</button>
    <button class="line" data-act="im_open" data-v="players">写真やメモから作る（AIへの依頼文）</button>`;
  }
  return `<main>${hero('head-new', 'REGISTRATION', 'まとめて登録', 'players')}${body}</main>`;
}

/* ---------- 読み込んだファイルの確認 ---------- */
function cleanPlayers(list) {
  const int = (v, lo, hi, d = null) => Number.isInteger(v) && v >= lo && v <= hi ? v : d;
  const real = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi ? v : null;
  const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  const bySeason = (o, f) => { const r = {}; if (o && typeof o === 'object') for (const k of Object.keys(o)) if (int(+k, 1, 60)) { const v = f(o[k]); if (v != null) r[+k] = v; } return r; };
  return (Array.isArray(list) ? list : []).slice(0, 300).filter(p => p && str(p.name, 30) && POS.includes(p.pos)).map(p => ({
    id: /^[a-z0-9]{6,30}$/.test(p.id) ? p.id : uid(), name: str(p.name, 30), nick: str(p.nick, 15), pos: p.pos, subs: (Array.isArray(p.subs) ? p.subs : []).filter(x => POS.includes(x) && x !== p.pos),
    num: int(p.num, 1, 99), age: int(p.age, 14, 60), ageSeason: int(p.ageSeason, 1, 60, 1), nat: str(p.nat, 20) || null, height: int(p.height, 140, 230), weight: int(p.weight, 40, 150), contract: int(p.contract, 1, 70), blurb: str(p.blurb, 400), prior: (Array.isArray(p.prior) ? p.prior : []).slice(0, 30).filter(x => x && str(x.club, 40)).map(x => ({ club: str(x.club, 40), label: str(x.label, 30), apps: int(x.apps, 0, 999, 0), goals: int(x.goals, 0, 999, 0), assists: int(x.assists, 0, 999, 0), mins: int(x.mins, 0, 99999), from: str(x.from, 40), youth: !!x.youth })), foot: ['右', '左', '両'].includes(p.foot) ? p.foot : '',
    ovr: int(p.ovr, 1, 99), fee: real(p.fee, 0, 999), attrs: Array.from({ length: 6 }, (_, i) => int(p.attrs && p.attrs[i], 1, 99)),
    captain: !!p.captain, legend: !!p.legend, loan: !!p.loan, posY: int(p.posY, 0, 100, 25),
    ...(p.ovrs && Object.keys(p.ovrs).length ? { ovrs: bySeason(p.ovrs, v => int(v, 1, 99)) } : {}),
    values: bySeason(p.values, v => real(v, 0, 999)),
    stats: bySeason(p.stats, s => s && typeof s === 'object' ? { apps: int(s.apps, 0, 200, 0), goals: int(s.goals, 0, 200, 0), assists: int(s.assists, 0, 200, 0), cs: int(s.cs, 0, 200, 0), rating: real(s.rating, 0, 10) } : null)
  }));
}

/* ---------- 操作。扱ったら true ---------- */
async function playerAct(a, v, c) {
  if (a === 'popen') { PID = v; PT = 'profile'; go('player'); }
  else if (a === 'pgroup') { PL.group = v; PL.pos = ''; render(true); }
  else if (a === 'ppos') { PL.pos = v; render(true); }
  else if (a === 'pview') { PL.view = v; render(true); }
  else if (a === 'pcol') { const r = await wheel({ title: '右に出す数字', options: () => PCOLS, value: PL.col }); if (r) { PL.col = r; render(true); } }
  else if (a === 'pnav') { PID = v; render(true); scrollTo(0, 0); }
  else if (a === 'ptab') { PT = v; render(true); }
  else if (a === 'pcv') { PCV = v; render(true); }
  else if (a === 'pmenu') {
    const app_cd = async c => { CD.back = 'player'; go('cards'); await buildCard(c); };
    const r = await ask('選手メニュー', player(c, PID).name, [['edit', '編集する'], ['stats', '成績を入力する'], ['cmp', '選手を比べる'], ['img', '画像にする'], ['del', 'この選手を削除', 'line danger'], ['', '閉じる']]);
    if (r === 'edit') { PF = editForm(c, player(c, PID)); go('pform'); }
    else if (r === 'stats') { SF = statsForm(c, player(c, PID), c.season); go('pstats'); }
    else if (r === 'cmp') { PC = { a: PID, b: null, scope: PC.scope }; go('compare'); }
    else if (r === 'img') return app_cd(c);
    else if (r === 'del') return playerAct('pdelete', null, c);
  }
  else if (a === 'pprompt') {
    const rows = squad(c).map(p => `${p.num ?? '―'}番 ${p.name}／${POSJA[p.pos] || p.pos}／${ageOf(c, p) != null ? ageOf(c, p) + '歳' : '年齢おまかせ'}／${p.nat || '国籍おまかせ'}${p.height ? '／身長' + p.height + 'cm' : ''}`).join('\n');
    const text = `サッカークラブ「${c.club}」の架空の選手たちの宣材写真（顔写真）を、1人ずつ画像で作ってください。\n\n【共通の条件】\n・胸から上、正面よりやや斜め、無表情か軽い笑顔\n・背景はクラブカラー（${c.color}）の無地のスタジオ背景\n・服は、ロゴや文字の入っていない無地のトレーニングシャツ\n・実在の人物には似せない。全員、別人に見えるようにする\n・正方形、同じ光・同じ構図でそろえる\n・GKだけ、肩にグローブが見えてもよい\n\n【選手】番号 名前／ポジション／年齢／国籍／身長\n${rows}\n\n【出力】1人ずつ画像にして、ファイル名を「背番号.png」（例：10.png）にしてください。全員分が終わったら、画像を全部まとめて保存します。`;
    try { await navigator.clipboard.writeText(text); toast('指示文をコピーしました。画像が作れるAIに貼ってください'); }
    catch (_) { await ask('指示文', text.slice(0, 1500), [['', '閉じる']]); }
  }
  else if (a === 'psort') { const r = await wheel({ title: '並べ替え', options: () => SORTS, value: PL.sort }); if (r) { PL.sort = r; render(true); } }
  else if (a === 'padd') { PF = S.drafts[c.id] ? { ...newPlayer(), ...S.drafts[c.id] } : newPlayer(); go('pform'); if (S.drafts[c.id]) toast('前回の入力の続きです'); }
  else if (a === 'pedit2') { PF = editForm(c, player(c, PID)); go('pform'); }
  else if (a === 'pmode') { PF.mode = v; render(true); }
  else if (a === 'ppick') { applyPos(PF, PF.mode, v); draft(c); render(true); }
  else if (a === 'pfoot') { PF.foot = v; draft(c); render(true); }
  else if (a === 'pflag') { PF[v] = !PF[v]; draft(c); render(true); }
  else if (a === 'pfield') {
    const o = fieldWheel(c, v); if (!v.startsWith('attr')) o.value = fieldValue()[v];
    const r = await wheel(o); if (r === undefined) { render(true); return true; }
    if (v.startsWith('attr')) PF.attrs[+v.slice(4)] = r; else PF[v] = r;
    draft(c); render(true);
  }
  else if (a === 'pclear') { PF = newPlayer(); delete S.drafts[c.id]; save(false); render(); }
  else if (a === 'psubmit' || a === 'psubmitnext') {
    if (!canSave()) { toast(saveLabel()); return true; }
    const isNew = !PF.id, p = commitPlayer(c); delete S.drafts[c.id]; save();
    if (a === 'psubmitnext') { PF = newPlayer(); render(); toast(p.name + ' を登録しました'); }
    else { PID = p.id; PF = null; go('player'); toast(isNew ? '登録しました' : '保存しました'); }
  }
  else if (a === 'pnophoto') { const p = player(c, PID); delete PHOTOS[phKey(c, p)]; await dbDel('photo:' + phKey(c, p)); save(); render(true); }
  else if (a === 'pdelete') {
    const p = player(c, PID);
    if (await ask('選手を削除しますか', p.name + ' の記録と写真を消します。退団した選手は消さずに「移籍」タブで記録してください。これは登録の間違いを消すためのものです。', [['yes', '削除する', 'line danger'], ['', 'やめる', 'primary']]) !== 'yes') return true;
    c.players = c.players.filter(x => x !== p); delete PHOTOS[phKey(c, p)]; await dbDel('photo:' + phKey(c, p)); save(); go('players'); toast('削除しました');
  }
  else if (a === 'stats') { SF = statsForm(c, player(c, PID), c.season); go('pstats'); }
  else if (a === 'sinc' || a === 'sdec') { SF.data[v] = Math.min(STAT_MAX[v], Math.max(0, SF.data[v] + (a === 'sinc' ? 1 : -1))); render(true); }
  else if (a === 'swheel') {
    const o = v === 'rating' ? { title: '平均評価', options: () => [[null, '未入力'], ...range(4, 10, 0.1).map(x => [x, x.toFixed(1)])], value: SF.data.rating, def: 7 }
      : v === 'value' ? { title: '市場価値', options: () => [[null, '未入力'], ...MONEY.map(x => [x, money(c, x)])], value: SF.value, def: 10, manual: c.currency }
        : { title: { apps: '出場', goals: '得点', assists: 'アシスト', cs: '無失点' }[v], options: () => range(0, STAT_MAX[v]).map(x => [x, String(x)]), value: SF.data[v] };
    const r = await wheel(o); if (r === undefined) return true;
    if (v === 'value') SF.value = r; else SF.data[v] = r;
    render(true);
  }
  else if (a === 'ssave') {
    const p = player(c, PID), d = SF.data;
    if (d.apps || d.goals || d.assists || d.cs || d.rating != null) p.stats[SF.season] = { ...d }; else delete p.stats[SF.season];
    if (SF.value != null) p.values[SF.season] = SF.value; else delete p.values[SF.season];
    save(); go('player'); toast('保存しました');
  }
  else if (a === 'bulk') { BK = { text: '', rows: null, edit: null, mode: 'main' }; go('bulk'); }
  else if (a === 'bread') { const rows = parseBulk(c, BK.text); if (!rows.length) toast('選手の名前が見つかりません'); else { BK.rows = rows; render(); } }
  else if (a === 'bback') { BK.rows = null; render(); }
  else if (a === 'bedit') { BK.edit = +v; BK.mode = 'main'; render(); }
  else if (a === 'bmode') { BK.mode = v; render(true); }
  else if (a === 'bpick') { applyPos(BK.rows[BK.edit], BK.mode, v); render(true); }
  else if (a === 'bclose') { BK.edit = null; render(); }
  else if (a === 'bremove') { BK.rows.splice(BK.edit, 1); BK.edit = null; if (!BK.rows.length) BK.rows = null; render(); }
  else if (a === 'bsave') {
    const done = BK.rows.filter(r => !r.dup && (r.pos || r.update)).map(r => commitRow(c, r));
    PF = null; save(); BK = null; go('players'); toast(done.length + '人を保存しました');
  }
  else return false;
  return true;
}
/* 追加の入力は自動で下書き保存 */
function draft(c) { if (PF && !PF.id) { S.drafts[c.id] = JSON.parse(JSON.stringify(PF)); save(false); } }

/* 写真をまとめて：ファイル名の「背番号」か「名前」で選手に合わせる */
const flat = x => String(x).normalize('NFKC').toLowerCase().replace(/[^a-z0-9ぁ-んァ-ヶ一-龠]/g, '');
async function bulkPhotos(c, files) {
  const list = squad(c), ok = [], miss = [];
  for (const f of files) {
    const base = f.name.replace(/\.[^.]+$/, ''), key = flat(base), num = (base.normalize('NFKC').match(/^\D{0,3}(\d{1,2})(?!\d)/) || [])[1];
    let p = null;
    if (num) p = list.find(x => x.num === +num);
    if (!p) p = list.find(x => [x.name, x.nick, ...x.name.split(/[\s.]+/).filter(w => w.length >= 2)].filter(Boolean).some(n => key.includes(flat(n))));
    if (!p) { miss.push(f.name); continue; }
    try { const u = await shrink(f, 1000); await dbSet('photo:' + phKey(c, p), u); PHOTOS[phKey(c, p)] = u; ok.push(p.name); } catch (_) { miss.push(f.name); }
  }
  save(); render(true);
  toast(ok.length + '人の写真を登録しました' + (miss.length ? '。合わない' + miss.length + '枚：' + miss.slice(0, 3).join('、') : ''));
}
