'use strict';
/* 第5段階：画像として保存、ベスト11、選手の比較、代表監督。app.js より先に読み込む */

/* ================= ベスト11 ================= */
const FORMS = {
  '4-3-3': [['GK', 50, 90], ['LB', 13, 70], ['CB', 37, 74], ['CB', 63, 74], ['RB', 87, 70], ['CM', 25, 48], ['CDM', 50, 56], ['CM', 75, 48], ['LW', 17, 22], ['ST', 50, 14], ['RW', 83, 22]],
  '4-2-3-1': [['GK', 50, 90], ['LB', 13, 70], ['CB', 37, 74], ['CB', 63, 74], ['RB', 87, 70], ['CDM', 34, 55], ['CDM', 66, 55], ['LM', 17, 33], ['CAM', 50, 35], ['RM', 83, 33], ['ST', 50, 13]],
  '4-4-2': [['GK', 50, 90], ['LB', 13, 70], ['CB', 37, 74], ['CB', 63, 74], ['RB', 87, 70], ['LM', 14, 43], ['CM', 37, 49], ['CM', 63, 49], ['RM', 86, 43], ['ST', 34, 17], ['ST', 66, 17]]
};
let BX = null; // 表示中のシーズン
const groupOf = pos => (GROUPS.find(g => g[2].includes(pos)) || [''])[0];
function bestPool(c, n) {
  const played = c.players.filter(p => (p.stats[n] && p.stats[n].apps > 0) || seasonMatches(c, n).some(m => m.goals.some(g => g.pid === p.id || g.ast === p.id)));
  if (played.length >= 11 || n !== c.season) return played;
  return [...new Set([...played, ...squad(c)])];
}
function bestScore(c, p, n) {
  const s = playerSeason(c, p, n);
  return (s.apps || 0) + (s.goals || 0) * 1.5 + (s.assists || 0) + (s.rating ? (s.rating - 6) * 10 : 0) + (p.ovr || 60) / 10;
}
function autoBest(c, n, form) {
  const pool = bestPool(c, n).sort((a, b) => bestScore(c, b, n) - bestScore(c, a, n)), ids = Array(11).fill(null), used = new Set();
  for (const fit of [(p, pos) => p.pos === pos, (p, pos) => p.subs.includes(pos), (p, pos) => groupOf(p.pos) === groupOf(pos), (p, pos) => pos !== 'GK' && p.pos !== 'GK']) {
    FORMS[form].forEach(([pos], i) => {
      if (ids[i]) return;
      const p = pool.find(x => !used.has(x.id) && fit(x, pos));
      if (p) { ids[i] = p.id; used.add(p.id); }
    });
  }
  return ids;
}
function bestOf(c, n) {
  const saved = (c.best || {})[n], form = saved && FORMS[saved.form] ? saved.form : '4-3-3';
  const ids = saved && saved.ids ? saved.ids.map(id => id && player(c, id) ? id : null) : autoBest(c, n, form);
  const past = c.past.find(x => x.n === n), named = past && past.awards && c.players.find(p => p.name === past.awards.mvp);
  const top = ids.map(id => id && player(c, id)).filter(Boolean).sort((a, b) => bestScore(c, b, n) - bestScore(c, a, n))[0];
  return { form, ids, manual: !!(saved && saved.ids), mvp: (saved && saved.mvp && player(c, saved.mvp)) || named || top || null };
}
const shortName = p => p.nick || p.name.split(' ').slice(-1)[0];
function vBest(c) {
  const n = BX || c.season, b = bestOf(c, n), u = b.mvp && PHOTOS[phKey(c, b.mvp)];
  return `<main>${hero('head-list', 'BEST XI', 'ベスト11とMVP', 'history')}
  <div class="picks">${pickBtn('bx_season', '', 'シーズン', seasonLabel(c.ver, n))}${pickBtn('bx_mvp', '', 'MVP', b.mvp ? shortName(b.mvp) : '―')}</div>
  ${seg('bx_form', Object.keys(FORMS).map(f => [f, f]), b.form)}
  <div class="field11">${FORMS[b.form].map(([pos, x, y], i) => { const p = b.ids[i] && player(c, b.ids[i]), url = p && PHOTOS[phKey(c, p)]; return `<button data-act="bx_slot" data-v="${i}" style="left:${x}%;top:${y}%" class="${p && b.mvp === p ? 'mvp' : ''}"><i>${url ? `<img src="${esc(url)}" alt="">` : p ? p.num ?? pos : '＋'}</i><b>${esc(p ? shortName(p) : pos)}</b></button>`; }).join('')}</div>
  ${b.mvp ? `<div class="box hi row"><span><span class="kick" style="margin:0">MVP　${seasonLabel(c.ver, n)}</span><b style="font-size:18px">${esc(b.mvp.name)}</b><br><span class="mu">${(s => `${s.apps || 0}試合 ${s.goals || 0}得点 ${s.assists || 0}アシスト`)(playerSeason(c, b.mvp, n))}</span></span>${u ? `<img class="mvpface" src="${esc(u)}" alt="">` : ''}</div>` : '<div class="box"><p>選手を登録すると、自動で並びます。</p></div>'}
  <p class="mu">成績とポジションから自動で並べています。選手の丸をタップすると入れ替えられます。</p>
  ${b.manual ? '<button class="line" data-act="bx_auto">自動の並びに戻す</button>' : ''}
  <button class="primary" data-act="cd_open" data-v="best:${n}">画像にする</button></main>`;
}

/* ================= 選手の比較 ================= */
let PC = { a: null, b: null, scope: 'season' };
function statsFor(c, p, scope) {
  if (scope === 'season') return playerSeason(c, p, c.season);
  const t = { apps: 0, goals: 0, assists: 0, rating: null }; let r = 0, rn = 0;
  for (let n = 1; n <= c.season; n++) { const s = playerSeason(c, p, n); t.apps += s.apps || 0; t.goals += s.goals || 0; t.assists += s.assists || 0; if (s.rating != null && s.apps) { r += s.rating * s.apps; rn += s.apps; } }
  if (rn) t.rating = r / rn;
  return t;
}
function twoRadar(a, b) {
  const gk = a.pos === 'GK' && b.pos === 'GK', labels = gk ? ATTR_GK : ATTR, cx = 179, cy = 135, R = 92;
  const pt = (i, r) => { const t = Math.PI / 3 * i - Math.PI / 2; return [(cx + Math.cos(t) * r).toFixed(1), (cy + Math.sin(t) * r).toFixed(1)]; };
  const poly = (p, cls) => `<polygon points="${range(0, 5).map(i => pt(i, R * (p.attrs[i] || 0) / 99).join(',')).join(' ')}" class="${cls}"/>`;
  return `<svg class="radar" viewBox="0 -4 358 280" role="img" aria-label="能力の比較">${[.25, .5, .75, 1].map(k => `<polygon points="${range(0, 5).map(i => pt(i, R * k).join(',')).join(' ')}" class="ring"/>`).join('')}${poly(a, 'shape')}${poly(b, 'shape2')}${range(0, 5).map(i => { const [x, y] = pt(i, R + 22); return `<text x="${x}" y="${+y + 4}" text-anchor="${i === 0 || i === 3 ? 'middle' : i < 3 ? 'start' : 'end'}" class="l">${labels[i]}</text>`; }).join('')}</svg>`;
}
function vCompare(c) {
  const a = PC.a && player(c, PC.a), b = PC.b && player(c, PC.b);
  let body = '<div class="box"><p>比べたい2人を選んでください。</p></div>';
  if (a && b) {
    const sa = statsFor(c, a, PC.scope), sb = statsFor(c, b, PC.scope), num = v => v == null ? '―' : v;
    const rows = [['OVR', a.ovr, b.ovr], ['年齢', ageOf(c, a), ageOf(c, b), 'low'], ['市場価値', valueAt(a, c.season), valueAt(b, c.season), 'money'], ['出場', sa.apps, sb.apps], ['得点', sa.goals, sb.goals], ['アシスト', sa.assists, sb.assists], ['平均評価', sa.rating != null ? +sa.rating.toFixed(1) : null, sb.rating != null ? +sb.rating.toFixed(1) : null],
      ...(a.pos === b.pos || (a.pos !== 'GK' && b.pos !== 'GK') ? (a.pos === 'GK' ? ATTR_GK : ATTR).map((l, i) => [l, a.attrs[i], b.attrs[i]]) : [])];
    const cell = (v, o, kind) => `<b class="${v != null && o != null && v !== o && (kind === 'low' ? v < o : v > o) ? 'hi' : ''}">${kind === 'money' ? money(c, v) || '―' : num(v)}</b>`;
    body = `${seg('pc_scope', [['season', '今季'], ['all', '通算']], PC.scope)}
    ${a.attrs.some(x => x != null) || b.attrs.some(x => x != null) ? `<div class="box">${twoRadar(a, b)}<div class="legend"><span class="la">${esc(a.name)}</span><span class="lb">${esc(b.name)}</span></div></div>` : ''}
    <div class="vs">${rows.map(([l, x, y, k]) => `<div>${cell(x, y, k)}<span>${l}</span>${cell(y, x, k)}</div>`).join('')}</div>`;
  }
  return `<main>${hero('head-list', 'HEAD TO HEAD', '選手の比較', 'history')}
  <div class="picks">${pickBtn('pc_pick', 'a', 'A', a ? shortName(a) : '選ぶ')}${pickBtn('pc_pick', 'b', 'B', b ? shortName(b) : '選ぶ')}</div>${body}</main>`;
}

/* ================= 代表監督 ================= */
const TOURNAMENTS = ['ワールドカップ', 'ワールドカップ予選', 'EURO', 'コパ・アメリカ', 'アジアカップ', 'アフリカネーションズカップ', 'ゴールドカップ', 'ネーションズリーグ', '親善試合'];
const NT_RESULTS = ['大会中', '予選敗退', 'グループ敗退', 'ベスト32', 'ベスト16', '準々決勝敗退', '準決勝敗退', '4位', '3位', '準優勝', '優勝'];
let NT = null;
const ntWins = c => (c.national || []).filter(x => x.result === '優勝').map(x => [x.season, x.nation + ' ' + x.tournament + ' 優勝', x]);
function nationalNews(c) {
  const seen = new Set(), out = [];
  [...(c.national || [])].sort((a, b) => a.season - b.season || a.created - b.created).forEach(x => {
    if (!seen.has(x.nation)) { seen.add(x.nation); const k = 'na:' + x.id; out.push({ key: k, season: x.season, phase: 1.8, at: 0, cat: 'season', scene: 'national', special: false, kicker: '代表監督就任', title: headline('natmgr', k, { manager: c.manager || '新監督', nation: x.nation }), body: `${c.manager || '監督'}が${x.nation}代表の指揮も執ることになった。` }); }
    const k = 'nt:' + x.id, win = x.result === '優勝';
    if (x.result !== '大会中') out.push({ key: k, season: x.season, phase: 1.9, at: x.created, cat: 'season', scene: win ? 'champion' : 'national', special: win, kicker: x.nation + '代表　' + x.tournament, title: headline(win ? 'natwin' : 'natend', k, { nation: x.nation, cup: x.tournament, result: x.result }), body: [`${x.nation}代表は${x.tournament}を「${x.result}」で終えた。`, x.w + x.d + x.l ? `戦績は${x.w}勝${x.d}分${x.l}敗。` : ''].filter(Boolean).join('\n'), note: x.note });
  });
  return out;
}
function vNational(c) {
  const list = [...(c.national || [])].sort((a, b) => b.season - a.season || b.created - a.created);
  const t = list.reduce((a, x) => { a.w += x.w; a.d += x.d; a.l += x.l; return a; }, { w: 0, d: 0, l: 0 });
  return `<main>${hero('head-hist', 'NATIONAL TEAM', '代表監督', 'history')}
  ${list.length ? `<div class="stats four"><div><div class="num">${t.w}</div><div class="mu">勝</div></div><div><div class="num">${t.d}</div><div class="mu">分</div></div><div><div class="num">${t.l}</div><div class="mu">負</div></div><div><div class="num">${ntWins(c).length}</div><div class="mu">優勝</div></div></div>` : '<div class="box"><p>代表を率いた大会を残せます。結果と招集メンバーを記録します。</p></div>'}
  <button class="primary" data-act="nt_new">＋ 大会を記録</button>
  ${list.map(x => `<button class="career" data-act="nt_open" data-v="${esc(x.id)}"><span class="num" style="font-size:26px;color:var(--gold);width:52px;flex-shrink:0">${x.result === '優勝' ? '1<small>位</small>' : x.result === '準優勝' ? '2<small>位</small>' : '―'}</span><span><b>${esc(x.nation)}　${esc(x.tournament)}</b><span class="mu">${seasonLabel(c.ver, x.season)}・${esc(x.result)}・${x.w}勝${x.d}分${x.l}敗${x.squad ? '・招集' + x.squad.split('\n').filter(s => s.trim()).length + '人' : ''}</span></span></button>`).join('')}</main>`;
}
function vNationalForm(c) {
  const f = NT;
  return `<main>${hero('head-hist', 'TOURNAMENT', '大会の記録', 'national')}
  <div class="picks">${pickBtn('nt_nation', '', '代表', f.nation || '選ぶ')}${pickBtn('nt_cup', '', '大会', f.tournament)}${pickBtn('nt_season', '', 'シーズン', seasonLabel(c.ver, f.season))}${pickBtn('nt_result', '', '結果', f.result)}</div>
  ${stepper('nt_n', 'w', '勝ち', f.w)}${stepper('nt_n', 'd', '引き分け', f.d)}${stepper('nt_n', 'l', '負け', f.l)}
  <textarea class="field" data-in="squad" maxlength="2000" placeholder="招集メンバー（任意）。1行に1人" aria-label="招集メンバー">${esc(f.squad)}</textarea>
  <textarea class="field" data-in="note" maxlength="600" style="min-height:90px" placeholder="思い出（任意）" aria-label="思い出">${esc(f.note)}</textarea>
  <button class="primary" data-act="nt_save">保存する</button>
  ${f.isNew ? '' : '<button class="line danger" data-act="nt_del">この記録を消す</button>'}</main>`;
}

/* ================= 画像として保存 ================= */
const CARD_TYPES = [['season', 'シーズン'], ['trophy', 'トロフィー'], ['player', '選手'], ['transfer', '移籍'], ['match', '試合'], ['best', 'ベスト11'], ['xi', 'スタメン発表'], ['goal', 'GOAL'], ['milestone', '記念']];
const CARD_BG = { season: 'season', trophy: 'trophy', player: 'player', transfer: 'transfer', match: 'match', best: 'season' };
let CD = { type: 'season', id: null, bg: 1, url: '', blob: null, back: 'history', seq: 0 };

/* 種類ごとに選べるもの [id, 表示名, データ] */
function cardItems(c, type) {
  if (CUSTOM_CARDS.includes(type)) return posterItems(c, type);
  if (type === 'season') return allSeasons(c).filter(s => s.cur || s.p).reverse().map(s => [String(s.n), seasonLabel(c.ver, s.n) + 'シーズン', s]);
  if (type === 'trophy') return [...c.past.flatMap(p => p.trophies.map((t, i) => [p.n + ':' + i, seasonLabel(c.ver, p.n) + '　' + t, { n: p.n, name: t }])), ...ntWins(c).map(([n, name, x]) => ['n:' + x.id, seasonLabel(c.ver, n) + '　' + name, { n, name }])].reverse();
  if (type === 'player') return [...c.players].sort((a, b) => inSquad(b) - inSquad(a) || (a.num ?? 999) - (b.num ?? 999)).map(p => [p.id, p.name, p]);
  if (type === 'transfer') return [...c.transfers].reverse().map(t => [t.id, seasonLabel(c.ver, t.season) + '　' + t.name + (t.kind === 'in' ? '　加入' : '　退団'), t]);
  if (type === 'match') return [...c.matches].reverse().sort((a, b) => b.season - a.season).map(m => [m.id, (m.round ? '第' + m.round + '節 ' : '') + m.opp + ' ' + m.gf + '-' + m.ga, m]);
  return Array.from({ length: c.season }, (_, i) => c.season - i).filter(n => bestPool(c, n).length).map(n => [String(n), seasonLabel(c.ver, n) + 'のベスト11', n]);
}
const imageCache = new Map();
function loadImage(src) {
  if (!imageCache.has(src)) imageCache.set(src, new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { imageCache.delete(src); ok(null); }; i.src = src; }));
  return imageCache.get(src);
}
const F_HEAD = "'Shippori Mincho B1','Noto Serif JP','Hiragino Mincho ProN',serif", F_NUM = "'Bebas Neue','Oswald',sans-serif", F_BODY = "'Noto Sans JP','Hiragino Sans',sans-serif";
const GOLD = '#e8cd92', INK = '#f4efe4', MUTE = '#c3bfb6';
function text(g, s, x, y, { size = 40, font = F_BODY, weight = 700, color = INK, align = 'center', max = 900, space = 0 } = {}) {
  let z = size;
  const set = () => { g.font = `${weight} ${z}px ${font}`; if ('letterSpacing' in g) g.letterSpacing = space + 'px'; };
  set();
  while (z > 14 && g.measureText(s).width > max) { z -= 2; set(); }
  g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic';
  g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = 14; g.fillText(s, x, y); g.shadowBlur = 0;
}
function cover(g, img, x, y, w, h, posY = 50) {
  const k = Math.max(w / img.width, h / img.height), sw = w / k, sh = h / k;
  g.drawImage(img, (img.width - sw) / 2, (img.height - sh) * posY / 100, sw, sh, x, y, w, h);
}
const rule = (g, y, w = 420) => { const gr = g.createLinearGradient(540 - w, 0, 540 + w, 0); gr.addColorStop(0, 'rgba(216,184,120,0)'); gr.addColorStop(.5, 'rgba(232,205,146,.95)'); gr.addColorStop(1, 'rgba(216,184,120,0)'); g.fillStyle = gr; g.fillRect(540 - w, y, w * 2, 2); };
function statRow(g, list, y) {
  const w = 900 / list.length;
  list.forEach(([v, l], i) => { const x = 90 + w * i + w / 2; text(g, String(v), x, y, { size: 96, font: F_NUM, weight: 400, color: GOLD, max: w - 20 }); text(g, l, x, y + 44, { size: 28, color: MUTE, max: w - 20 }); });
}
const playerImage = (c, p) => p && PHOTOS[phKey(c, p)] ? loadImage(PHOTOS[phKey(c, p)]) : Promise.resolve(null);
async function framed(g, img, x, y, w, h, posY) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); cover(g, img, x, y, w, h, posY); g.restore();
  g.strokeStyle = '#d8b878'; g.lineWidth = 3; g.strokeRect(x, y, w, h); g.lineWidth = 1; g.strokeRect(x - 10, y - 10, w + 20, h + 20);
}

async function drawCard(c, type, data, bg) {
  const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350;
  const g = cv.getContext('2d');
  if (CUSTOM_CARDS.includes(type)) return drawCustom(c, type, data, cv, g, bg);
  const back = await loadImage(art('card/' + CARD_BG[type] + '_' + bg));
  g.fillStyle = '#08080b'; g.fillRect(0, 0, 1080, 1350);
  if (back) cover(g, back, 0, 0, 1080, 1350);
  const shade = g.createLinearGradient(0, 0, 0, 1350);
  [[0, .72], [.3, .3], [.55, .55], [1, .92]].forEach(([at, a]) => shade.addColorStop(at, `rgba(6,6,10,${type === 'best' ? Math.max(a, .7) : a})`));
  g.fillStyle = shade; g.fillRect(0, 0, 1080, 1350);
  g.strokeStyle = '#d8b878'; g.lineWidth = 5; g.strokeRect(30, 30, 1020, 1290); g.lineWidth = 2; g.strokeRect(46, 46, 988, 1258);
  const head = (en, sub) => { text(g, en, 540, 120, { size: 40, font: F_NUM, weight: 400, color: GOLD, space: 12 }); text(g, c.club, 540, 200, { size: 66, font: F_HEAD, weight: 800 }); if (sub) text(g, sub, 540, 248, { size: 28, color: MUTE }); };

  if (type === 'season') {
    const s = data, top = topScorer(c, s.n);
    head('SEASON REVIEW', seasonLabel(c.ver, s.n) + (s.division != null ? '　' + divName(c, s.division) : ''));
    text(g, s.cur ? 'ここまでの戦い' : chapterTitle(c, s), 540, 410, { size: 64, font: F_HEAD, weight: 800 });
    if (s.position) { text(g, String(s.position), 540, 700, { size: 290, font: F_NUM, weight: 400, color: GOLD }); text(g, s.cur ? '現在の順位' : '最終順位', 540, 755, { size: 30, color: MUTE }); }
    rule(g, 800);
    statRow(g, [[s.w, '勝'], [s.d, '分'], [s.l, '負'], [s.gf, '得点'], [s.ga, '失点']], 920);
    if (top) { text(g, 'チーム得点王', 540, 1050, { size: 28, color: MUTE }); text(g, top[0].name + '　' + top[1] + '点', 540, 1105, { size: 48 }); }
    if (s.trophies.length) text(g, s.trophies.join('　／　'), 540, 1185, { size: 36, color: GOLD, font: F_HEAD, weight: 800 });
  } else if (type === 'trophy') {
    const img = await loadImage(art('trophy/trophy_' + (data.name.includes(' ') && ntWins(c).some(x => x[1] === data.name) ? (/ワールドカップ/.test(data.name) ? 'world' : 'continent') : trophyArt(data.name))));
    head('CHAMPIONS', seasonLabel(c.ver, data.n));
    if (img) { g.save(); g.beginPath(); g.arc(540, 640, 310, 0, Math.PI * 2); g.clip(); cover(g, img, 230, 330, 620, 620); g.restore(); g.strokeStyle = '#d8b878'; g.lineWidth = 4; g.beginPath(); g.arc(540, 640, 314, 0, Math.PI * 2); g.stroke(); }
    text(g, data.name.replace(/ 優勝$/, ''), 540, 1085, { size: 62, font: F_HEAD, weight: 800 });
    text(g, '優勝', 540, 1190, { size: 92, font: F_HEAD, weight: 800, color: GOLD, space: 24 });
  } else if (type === 'player') {
    const p = data, url = await playerImage(c, p), t = statsFor(c, p, 'all'), age = ageOf(c, p);
    head('PLAYER', null);
    if (url) await framed(g, url, 250, 270, 580, 560, p.posY);
    else text(g, String(p.num ?? p.pos), 540, 700, { size: 420, font: F_NUM, weight: 400, color: 'rgba(232,205,146,.85)' });
    if (p.ovr) { text(g, String(p.ovr), 140, 390, { size: 110, font: F_NUM, weight: 400, color: GOLD, max: 170 }); text(g, 'OVR', 140, 430, { size: 26, color: MUTE }); }
    if (url && p.num != null) text(g, String(p.num), 940, 390, { size: 110, font: F_NUM, weight: 400, max: 170 });
    text(g, p.name, 540, 940, { size: 78, font: F_HEAD, weight: 800 });
    text(g, [p.pos, p.nat, age != null ? age + '歳' : ''].filter(Boolean).join('　'), 540, 995, { size: 30, color: MUTE });
    rule(g, 1035);
    statRow(g, [[t.apps, '出場'], [t.goals, '得点'], [t.assists, 'アシスト'], [t.rating != null ? t.rating.toFixed(1) : '―', '評価']], 1160);
  } else if (type === 'transfer') {
    const t = data, p = t.pid && player(c, t.pid), url = await playerImage(c, p), inn = t.kind === 'in';
    head(inn ? 'WELCOME' : 'THANK YOU', seasonLabel(c.ver, t.season) + '　' + t.window + 'の移籍');
    if (url) await framed(g, url, 260, 300, 560, 560, p.posY);
    else text(g, inn ? 'NEW SIGNING' : 'FAREWELL', 540, 640, { size: 170, font: F_NUM, weight: 400, color: 'rgba(232,205,146,.85)' });
    text(g, t.name, 540, 990, { size: 84, font: F_HEAD, weight: 800 });
    text(g, inn ? (t.type === 'レンタル' ? 'レンタルで加入' : t.type === 'ユース昇格' ? 'ユースから昇格' : '加入') : t.type === '引退' ? '現役引退' : t.type === 'レンタル' ? 'レンタル移籍' : '退団', 540, 1065, { size: 44, color: GOLD, space: 6 });
    rule(g, 1110);
    if (t.club) text(g, (inn ? '前の所属　' : '新天地　') + t.club, 540, 1175, { size: 34 });
    if (t.fee) text(g, money(c, t.fee), 540, 1250, { size: 70, font: F_NUM, weight: 400, color: GOLD });
  } else if (type === 'match') {
    const m = data, [, k] = resultOf(m);
    head(k === 'w' ? 'VICTORY' : k === 'd' ? 'FULL TIME' : 'RESULT', seasonLabel(c.ver, m.season) + '　' + m.comp + (m.round ? '　第' + m.round + '節' : '') + '　' + venue(m));
    text(g, m.gf + ' - ' + m.ga, 540, 640, { size: 320, font: F_NUM, weight: 400, color: GOLD });
    if (m.pks) text(g, 'PK ' + m.pks[0] + ' - ' + m.pks[1], 540, 705, { size: 48, font: F_NUM, weight: 400 });
    text(g, 'vs ' + m.opp, 540, 800, { size: 58, font: F_HEAD, weight: 800 });
    rule(g, 845);
    const lines = m.goals.filter(x => x.name || x.kind === 'OG').sort((a, b) => timeKey(a.min) - timeKey(b.min)).map(x => (x.kind === 'OG' ? 'オウンゴール' : x.name) + (x.min ? '　' + x.min + "'" : '') + (x.kind === 'PK' ? '（PK）' : ''));
    lines.slice(0, 7).forEach((s, i) => text(g, s, 540, 915 + i * 48, { size: 34 }));
    if (lines.length > 7) text(g, 'ほか' + (lines.length - 7) + '得点', 540, 915 + 7 * 48, { size: 28, color: MUTE });
    if (m.momName) text(g, 'MAN OF THE MATCH　' + m.momName, 540, 1240, { size: 30, color: GOLD });
  } else {
    const n = data, b = bestOf(c, n);
    head('BEST XI', seasonLabel(c.ver, n) + '　' + b.form);
    g.strokeStyle = 'rgba(232,205,146,.35)'; g.lineWidth = 2; g.strokeRect(100, 290, 880, 900);
    g.beginPath(); g.moveTo(100, 740); g.lineTo(980, 740); g.stroke(); g.beginPath(); g.arc(540, 740, 100, 0, Math.PI * 2); g.stroke();
    for (const [i, [pos, x, y]] of FORMS[b.form].entries()) {
      const p = b.ids[i] && player(c, b.ids[i]), url = await playerImage(c, p), px = 100 + 880 * x / 100, py = 270 + 900 * y / 100, mvp = p && b.mvp === p;
      g.save(); g.beginPath(); g.arc(px, py, 58, 0, Math.PI * 2); g.fillStyle = '#12131a'; g.fill(); g.clip(); if (url) cover(g, url, px - 58, py - 58, 116, 116, p.posY); g.restore();
      g.strokeStyle = mvp ? '#fff3cf' : '#d8b878'; g.lineWidth = mvp ? 8 : 3; g.beginPath(); g.arc(px, py, 58, 0, Math.PI * 2); g.stroke();
      if (!url) text(g, String(p ? p.num ?? pos : pos), px, py + 20, { size: 56, font: F_NUM, weight: 400, color: GOLD, max: 100 });
      if (p) text(g, shortName(p), px, py + 96, { size: 30, max: 190 });
    }
    if (b.mvp) text(g, 'MVP　' + b.mvp.name, 540, 1250, { size: 40, color: GOLD, font: F_HEAD, weight: 800 });
  }
  text(g, "Gaffer's Book" + (c.manager ? '　｜　監督 ' + c.manager : ''), 540, 1292, { size: 22, color: MUTE, weight: 400 });
  return cv;
}

/* 画面に出す画像を作り直す。共有はタップの直後でないと開けないので、先に作っておく */
async function buildCard(c) {
  const seq = ++CD.seq, items = cardItems(c, CD.type);
  if (CD.url) URL.revokeObjectURL(CD.url);
  CD.url = ''; CD.blob = null;
  if (items.length && !items.some(x => x[0] === CD.id)) CD.id = items[0][0];
  if (V === 'cards') render(true); // 作り直している間の表示
  if (!items.length) return;
  const data = items.find(x => x[0] === CD.id)[2], type = CD.type;
  const sample = c.club + c.manager + JSON.stringify(data) + '優勝勝分負得点失点順位出場評価加入退団';
  try { await Promise.race([Promise.all([`800 40px 'Shippori Mincho B1'`, `700 40px 'Noto Sans JP'`, `400 40px 'Bebas Neue'`].map(f => document.fonts.load(f, sample))), new Promise(ok => setTimeout(ok, 2500))]); } catch (_) { }
  const cv = await drawCard(c, type, data, CD.bg);
  const blob = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', .92));
  if (seq !== CD.seq || !blob) return;
  CD.blob = blob; CD.url = URL.createObjectURL(blob);
  if (V === 'cards') render(true);
}
function vCards(c) {
  const items = cardItems(c, CD.type), cur = items.find(x => x[0] === CD.id) || items[0];
  return `<main>${hero('head-list', 'SHARE CARD', '画像として保存', CD.back)}
  <div class="tags">${CARD_TYPES.map(([v, l]) => `<button data-act="cd_type" data-v="${v}" aria-pressed="${CD.type === v}">${l}</button>`).join('')}</div>
  ${cur ? `<div class="picks one">${pickBtn('cd_item', '', '内容', cur[1])}</div>
  <div class="thumbs">${CUSTOM_CARDS.includes(CD.type) ? [1, 2].map(i => `<button data-act="cd_bg" data-v="${i}" aria-pressed="${CD.bg === i}" aria-label="色${i}" style="background:${i === 2 ? shade(c.color, .5) : c.color};min-height:46px"></button>`).join('') : [1, 2, 3].map(i => `<button data-act="cd_bg" data-v="${i}" aria-pressed="${CD.bg === i}" aria-label="背景${i}"><img src="${art('card/' + CARD_BG[CD.type] + '_' + i)}" alt=""></button>`).join('')}</div>
  ${CD.url ? `<img class="preview" src="${CD.url}" alt="保存する画像"><button class="primary" data-act="cd_save">この画像を保存・共有</button><p class="mu">開いた画面で「画像を保存」を選ぶと、写真に入ります。画像の長押しでも保存できます。</p>` : '<div class="preview wait">画像を作っています…</div>'}`
    : '<div class="box"><p>この種類は、まだ作れる内容がありません。</p></div>'}</main>`;
}
async function shareCard(c) {
  if (!CD.blob) return;
  const file = new File([CD.blob], `gaffers-book-${CD.type}-${Date.now()}.jpg`, { type: 'image/jpeg' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file] });
    else { const a = document.createElement('a'); a.href = CD.url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); }
  } catch (e) { if (e.name !== 'AbortError') toast('共有できませんでした。画像を長押しして保存してください'); }
}

/* ---------- 操作。扱ったら true ---------- */
async function finishAct(a, v, c) {
  if (a === 'cd_open') {
    const [type, ...id] = (v || '').split(':');
    CD.back = ['home', 'history', 'player', 'article', 'best', 'mform'].includes(V) ? V : 'history';
    if (type) { CD.type = type; CD.id = id.join(':') || null; }
    go('cards'); await buildCard(c);
  }
  else if (a === 'cd_type') { CD.type = v; CD.id = null; await buildCard(c); }
  else if (a === 'cd_bg') { CD.bg = +v; await buildCard(c); }
  else if (a === 'cd_item') { const items = cardItems(c, CD.type); const r = await wheel({ title: '内容', options: () => items.map(x => [x[0], x[1]]), value: CD.id }); if (r !== undefined) { CD.id = r; await buildCard(c); } }
  else if (a === 'cd_save') await shareCard(c);
  else if (a === 'bx_open') { BX = c.season; go('best'); }
  else if (a === 'bx_season') { const r = await wheel({ title: 'シーズン', options: () => range(firstSeason(c), c.season).map(n => [n, seasonLabel(c.ver, n)]), value: BX }); if (r !== undefined) { BX = r; render(true); } }
  else if (a === 'bx_form') { c.best ||= {}; const old = c.best[BX] || {}; c.best[BX] = { form: v, mvp: old.mvp || null }; save(); render(true); }
  else if (a === 'bx_auto') { delete c.best[BX].ids; save(); render(true); }
  else if (a === 'bx_mvp') { const b = bestOf(c, BX), r = await playerWheel('MVP', bestPool(c, BX), b.mvp && b.mvp.id, '自動'); if (r !== undefined) { c.best ||= {}; c.best[BX] = { ...c.best[BX], form: b.form, mvp: r }; save(); render(true); } }
  else if (a === 'bx_slot') {
    const b = bestOf(c, BX), i = +v, list = [...new Set([...bestPool(c, BX), ...squad(c)])];
    const r = await playerWheel(FORMS[b.form][i][0] + ' の選手', list, b.ids[i], 'なし');
    if (r !== undefined) { const ids = [...b.ids], j = r ? ids.indexOf(r) : -1; if (j >= 0) ids[j] = ids[i]; ids[i] = r; c.best ||= {}; c.best[BX] = { ...c.best[BX], form: b.form, ids }; save(); render(true); }
  }
  else if (a === 'pc_open') { PC = { a: v || PC.a, b: v && PC.b === v ? null : PC.b, scope: PC.scope }; go('compare'); }
  else if (a === 'pc_pick') { const r = await playerWheel('選手 ' + v.toUpperCase(), [...c.players].sort((x, y) => inSquad(y) - inSquad(x) || (x.num ?? 999) - (y.num ?? 999)), PC[v]); if (r !== undefined) { PC[v] = r; render(true); } }
  else if (a === 'pc_scope') { PC.scope = v; render(true); }
  else if (a === 'nt_new') { const last = (c.national || []).slice(-1)[0]; NT = { isNew: true, id: uid(), nation: last ? last.nation : '', tournament: 'ワールドカップ', season: c.season, result: '大会中', w: 0, d: 0, l: 0, squad: last ? last.squad : '', note: '' }; go('nform'); }
  else if (a === 'nt_open') { NT = { ...c.national.find(x => x.id === v) }; go('nform'); }
  else if (a === 'nt_nation') { const r = await listWheel(c, '代表', 'extraNations', S.nations, NT.nation); if (r) { NT.nation = r; render(true); } }
  else if (a === 'nt_cup') { const r = await listWheel(c, '大会', 'extraCups', TOURNAMENTS, NT.tournament); if (r) { NT.tournament = r; render(true); } }
  else if (a === 'nt_season') { const r = await wheel({ title: 'シーズン', options: () => range(1, c.season).map(n => [n, seasonLabel(c.ver, n)]), value: NT.season }); if (r !== undefined) { NT.season = r; render(true); } }
  else if (a === 'nt_result') { const r = await wheel({ title: '結果', options: () => NT_RESULTS.map(x => [x, x]), value: NT.result }); if (r !== undefined) { NT.result = r; render(true); } }
  else if (a === 'nt_n') { const [k, d] = v.split(':'); await bump(NT, k, +d, { w: '勝ち', d: '引き分け', l: '負け' }[k], 99); render(true); }
  else if (a === 'nt_save') {
    if (!NT.nation) { toast('代表を選んでください'); return true; }
    const x = { ...NT, created: NT.created || Date.now() }; delete x.isNew;
    c.national ||= []; const i = c.national.findIndex(y => y.id === x.id); if (i < 0) c.national.push(x); else c.national[i] = x;
    NT = null; save(); go('national'); toast('保存しました');
  }
  else if (a === 'nt_del') { if (await ask('記録を消しますか', NT.nation + ' ' + NT.tournament, [['yes', '消す', 'line danger'], ['', 'やめる', 'primary']]) !== 'yes') return true; c.national = c.national.filter(y => y.id !== NT.id); NT = null; save(); go('national'); }
  else return false;
  return true;
}

/* 読み込んだファイルの確認 */
function cleanFinish(raw) {
  const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  const int = (v, lo, hi, d) => Number.isInteger(v) && v >= lo && v <= hi ? v : d;
  const id = v => typeof v === 'string' && /^[a-z0-9]{6,30}$/.test(v) ? v : null;
  const list = (v, n) => (Array.isArray(v) ? v : []).slice(0, n).map(x => str(x, 40)).filter(Boolean);
  const best = {};
  if (raw.best && typeof raw.best === 'object') for (const [k, b] of Object.entries(raw.best).slice(0, 60)) {
    if (!/^\d{1,2}$/.test(k) || !b || !FORMS[b.form]) continue;
    best[k] = { form: b.form, mvp: id(b.mvp), ...(Array.isArray(b.ids) ? { ids: Array.from({ length: 11 }, (_, i) => id(b.ids[i])) } : {}) };
  }
  const national = (Array.isArray(raw.national) ? raw.national : []).slice(0, 500).filter(x => x && id(x.id)).map(x => ({ id: x.id, nation: str(x.nation, 40), tournament: str(x.tournament, 40), season: int(x.season, 1, 60, 1), result: NT_RESULTS.includes(x.result) ? x.result : '大会中', w: int(x.w, 0, 99, 0), d: int(x.d, 0, 99, 0), l: int(x.l, 0, 99, 0), squad: str(x.squad, 2000), note: str(x.note, 600), created: int(x.created, 0, 1e14, 0) }));
  return { best, national, extraNations: list(raw.extraNations, 100), extraCups: list(raw.extraCups, 50) };
}
