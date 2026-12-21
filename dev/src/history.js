'use strict';
/* 第4段階：ニュースと監督日記、ホーム、クラブ史（物語／トロフィー室／データ）。app.js より先に読み込む */
let NF = 'all';        // ニュースの絞り込み
let NK = null;         // 開いている記事
let DF = null;         // 日記・記事の書き直し
let HT = 'story';      // クラブ史のタブ
let NS = 0;            // ニュースをシーズンで絞る（0=すべて）

const art = path => 'art/' + path + '.jpg';
const NEWS_ART = { national: 2, join: 4, loan: 3, leave: 2, retire: 2, youth: 2, manager: 2, opening: 2, win: 2, bigwin: 2, draw: 2, loss: 2, streak: 2, derby: 2, record: 2, champion: 2, promote: 2, relegate: 2, season_end: 2 };
const hash = s => [...String(s)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
const pickOf = (list, key) => list[hash(key) % list.length];
const sceneArt = (scene, key) => art('news/' + scene + '_' + (hash(key + scene) % NEWS_ART[scene] + 1));

const RIVALS = [['Arsenal', 'Tottenham Hotspur'], ['Liverpool', 'Everton'], ['Manchester City', 'Manchester United'], ['Liverpool', 'Manchester United'], ['Crystal Palace', 'Brighton & Hove Albion'], ['Newcastle United', 'Sunderland'], ['Aston Villa', 'Birmingham City'], ['West Ham United', 'Tottenham Hotspur'], ['Chelsea', 'Fulham'], ['Sheffield United', 'Sheffield Wednesday'], ['Norwich City', 'Ipswich Town'], ['Portsmouth', 'Southampton'], ['Cardiff City', 'Swansea City'], ['Bristol City', 'Bristol Rovers'], ['Wolverhampton Wanderers', 'West Bromwich Albion'],
  ['Borussia Dortmund', 'Schalke 04'], ['Hamburger SV', 'FC St. Pauli'], ['Hamburger SV', 'Werder Bremen'], ['Bayern München', 'Borussia Dortmund'], ['1. FC Köln', 'Borussia Mönchengladbach'], ['Real Madrid', 'Barcelona'], ['Real Madrid', 'Atlético de Madrid'], ['Barcelona', 'Espanyol'], ['Sevilla', 'Real Betis'], ['Athletic Club', 'Real Sociedad'], ['Valencia', 'Levante']];
const isDerby = (a, b) => RIVALS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

const HEAD = {
  win: ['{club}、{opp}を{score}で下す', '{opp}戦に勝利　勝点を積み上げる', '接戦を制す　{club}が{score}の白星', '{club}に歓喜　{opp}を退ける'],
  bigwin: ['{club}が圧倒　{opp}に{score}の快勝', 'ゴールラッシュ！{opp}を{score}で粉砕', '止まらない{club}　{score}の大勝'],
  draw: ['{opp}と{score}　勝点1を分け合う', '{club}、{opp}と痛み分け', 'あと一歩届かず　{opp}戦は{score}'],
  loss: ['{club}、{opp}に{score}で敗れる', '悔しい黒星　{opp}戦は{score}', '下を向く暇はない　{opp}に敗戦'],
  pkwin: ['PK戦を制す！{club}が{opp}を破る', '運命のPK戦　{club}が勝ち抜く'],
  pkloss: ['PK戦に泣く　{opp}に敗退', 'あと一本届かず　{club}がPK戦で敗れる'],
  derby: ['ダービー制覇！{club}が{opp}を撃破', '街は{club}のもの　{opp}とのダービーに勝利'],
  derbydraw: ['意地のぶつかり合い　ダービーは{score}'],
  derbyloss: ['ダービーに敗れる　{opp}に{score}'],
  streak: ['{n}連勝！{club}の勢いが止まらない', '破竹の{n}連勝　{opp}も飲み込む'],
  hat: ['{name}がハットトリック！{opp}戦で大暴れ', '主役は{name}　圧巻の3ゴール'],
  bigrecord: ['クラブ記録！{opp}に{score}の歴史的大勝'],
  goals: ['{name}、今季{n}ゴールに到達', 'ゴールを量産　{name}が{n}点目'],
  join: ['{name}が{club}に加入', '{club}、{name}を獲得', '新戦力{name}　{club}の一員に'],
  loan: ['{name}がレンタルで加入', '{club}、{name}をレンタルで獲得'],
  loanout: ['{name}、レンタルで武者修行へ'],
  youth: ['ユースから昇格　{name}がトップチームへ', '生え抜きの新星{name}がトップ昇格'],
  leave: ['{name}が{club}を退団', 'ありがとう{name}　新天地へ', '{club}、{name}と別れ'],
  retire: ['{name}が現役引退　{club}に残した足跡', 'ありがとう{name}　スパイクを脱ぐ'],
  opening: ['{season}シーズン開幕！{club}の挑戦が始まる', '新しい季節へ　{club}が始動'],
  manager: ['{manager}が{club}の監督に就任', '{club}の新指揮官は{manager}'],
  champion: ['{club}が{title}！歓喜の瞬間', '{title}！{club}が頂点に立つ'],
  promote: ['昇格決定！{club}が{div}へ', '夢の扉が開く　{club}、{div}へ昇格'],
  relegate: ['無念の降格　{club}は{div}で再起へ'],
  natmgr: ['{manager}が{nation}代表の監督に就任', '{nation}代表の新指揮官は{manager}'],
  natwin: ['{nation}が{cup}制覇！国中が歓喜', '{nation}、{cup}の頂点へ'],
  natend: ['{nation}の{cup}は{result}', '{cup}を終えて　{nation}は{result}'],
  season_end: ['{season}シーズン終幕　{club}は{pos}', '{club}の{season}が閉幕　最終順位は{pos}']
};
const headline = (kind, key, vars) => pickOf(HEAD[kind], key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
const venue = m => m.ha === 'H' ? 'ホーム' : m.ha === 'A' ? 'アウェイ' : '中立地';
function scorersText(m) {
  const list = m.goals.filter(g => g.name || g.kind === 'OG').sort((a, b) => timeKey(a.min) - timeKey(b.min));
  return list.map(g => (g.kind === 'OG' ? 'オウンゴール' : g.name) + (g.min ? '（' + g.min + '分' + (g.kind === 'PK' ? '・PK' : '') + '）' : g.kind === 'PK' ? '（PK）' : '')).join('、');
}

function matchNews(c) {
  const out = [], goals = {}; // 選手ごとの今季ゴール
  let streak = 0, best = 0, season = 0, count = 0;
  c.matches.map((m, i) => [m, i]).sort((a, b) => a[0].season - b[0].season || (a[0].created || 0) - (b[0].created || 0) || a[1] - b[1]).forEach(([m, i]) => {
    if (m.season !== season) { season = m.season; streak = 0; Object.keys(goals).forEach(k => delete goals[k]); }
    const key = 'm:' + m.id, pk = m.pks && m.gf === m.ga;
    const win = m.gf > m.ga || (pk && m.pks[0] > m.pks[1]), loss = m.gf < m.ga || (pk && m.pks[0] < m.pks[1]), margin = m.gf - m.ga;
    streak = win ? streak + 1 : 0;
    const vars = { club: c.club, opp: m.opp, score: m.gf + '-' + m.ga, n: streak };
    const tally = {}, facts = [];
    for (const g of m.goals) if (g.pid && g.kind !== 'OG') tally[g.pid] = (tally[g.pid] || 0) + 1;
    let record = null, special = m.special;
    for (const [pid, n] of Object.entries(tally)) {
      const name = m.goals.find(g => g.pid === pid).name, before = goals[pid] || 0, after = before + n;
      goals[pid] = after;
      const mile = [10, 20, 30, 40, 50].find(x => before < x && after >= x);
      if (n >= 3) { record = ['hat', { ...vars, name }]; facts.push(name + 'がハットトリックを達成した。'); }
      else if (mile) { record = record || ['goals', { ...vars, name, n: mile }]; facts.push(name + 'は今季' + mile + 'ゴールに到達した。'); }
    }
    if (win && margin > best && margin >= 4 && count >= 5) { record = record || ['bigrecord', vars]; facts.push('このキャリアで最も点差の大きい勝利となった。'); }
    best = Math.max(best, margin); count++;
    const derby = isDerby(c.club, m.opp);
    let scene, kind;
    if (record) { scene = 'record'; kind = record[0]; special = true; }
    else if ([3, 5, 7, 10, 15, 20].includes(streak)) { scene = 'streak'; kind = 'streak'; }
    else if (derby) { scene = 'derby'; kind = win ? 'derby' : loss ? 'derbyloss' : 'derbydraw'; }
    else if (pk) { scene = win ? 'win' : 'loss'; kind = win ? 'pkwin' : 'pkloss'; }
    else { scene = win ? (margin >= 3 ? 'bigwin' : 'win') : loss ? 'loss' : 'draw'; kind = scene; }
    if (streak >= 3) facts.push('これで' + streak + '連勝。');
    const sc = scorersText(m);
    const body = [
      `${m.comp}${m.round ? '第' + m.round + '節' : ''}、${venue(m)}で${m.opp}と対戦し、${m.gf}-${m.ga}${m.et ? '（延長）' : ''}${pk ? '、PK戦は' + m.pks[0] + '-' + m.pks[1] : ''}で${win ? '勝利した' : loss ? '敗れた' : '引き分けた'}。`,
      sc ? `得点は${sc}。` : '', m.momName ? `マン・オブ・ザ・マッチは${m.momName}。` : '', m.redName ? `${m.redName}は退場となった。` : '', ...facts
    ].filter(Boolean).join('\n');
    out.push({ key, season: m.season, phase: 1, at: m.created || i, cat: 'match', scene, special, kicker: m.comp + (m.round ? '　第' + m.round + '節' : ''), title: headline(kind, key, record ? record[1] : vars), body, note: m.note, photo: m.photo ? c.id + ':m' + m.id : '', ref: ['match', m.id], score: m.gf + '-' + m.ga });
  });
  return out;
}

function transferNews(c) {
  return c.transfers.map((t, i) => {
    const key = 't:' + t.id, kind = t.kind === 'in' ? (t.type === 'レンタル' ? 'loan' : t.type === 'ユース昇格' ? 'youth' : 'join') : (t.type === '引退' ? 'retire' : t.type === 'レンタル' ? 'loanout' : 'leave');
    const scene = kind === 'loanout' ? 'loan' : kind;
    const top = t.fee && t.kind === 'in' && c.transfers.every(x => x === t || x.kind !== 'in' || (x.fee || 0) < t.fee) && c.transfers.filter(x => x.kind === 'in' && x.fee).length > 1;
    const body = [
      t.kind === 'in' ? `${c.club}は${t.window}の移籍市場で${t.name}を${t.type === '完全' ? '完全移籍で獲得した' : t.type === 'フリー' ? 'フリーで獲得した' : t.type === 'ユース昇格' ? 'ユースから昇格させた' : 'レンタルで獲得した'}。`
        : t.type === '引退' ? `${t.name}が現役を引退した。` : `${t.name}が${t.window}の移籍市場で${t.type === 'レンタル' ? 'レンタル移籍した' : 'クラブを離れた'}。`,
      t.club ? (t.kind === 'in' ? `前の所属は${t.club}。` : `新天地は${t.club}。`) : '', t.fee != null && t.fee > 0 ? `移籍金は${money(c, t.fee)}。` : '', top ? 'このキャリアで最高額の加入となる。' : ''
    ].filter(Boolean).join('\n');
    return { key, season: t.season, phase: 1, at: t.created || i, cat: 'transfer', scene, special: !!top, kicker: t.window + 'の移籍', title: headline(kind, key, { name: t.name, club: c.club }), body, player: t.pid, ref: ['transfer', t.id] };
  });
}

/* 次のシーズンにいるディビジョン（わからなければ null） */
function nextDivision(c, p) {
  const next = c.past.find(x => x.n === p.n + 1);
  return next ? next.division : p.n === c.season - 1 || (c.ended && p.n === c.season) ? divIndex(c, c.club) : null;
}
function seasonNews(c) {
  const out = [], add = (season, phase, o) => out.push({ season, phase, at: 0, cat: 'season', special: false, ...o });
  const first = c.since || Math.min(c.season, ...c.past.map(p => p.n), ...c.matches.map(m => m.season), ...c.transfers.map(t => t.season));
  add(first, 0, { key: 'mg', scene: 'manager', kicker: '監督就任', title: headline('manager', c.id, { manager: c.manager || '新監督', club: c.club }), body: `${c.manager || '新しい監督'}が${c.club}の指揮を執る。${seasonLabel(c.ver, first)}シーズン${c.midway ? 'の途中' : ''}から、ここに歴史を刻んでいく。` });
  for (let n = firstSeason(c); n <= c.season; n++) {
    if (!seasonMatches(c, n).length && (n !== c.season || c.ended)) continue;
    if (c.midway && n === c.since) continue; // 途中就任の年に開幕の記事は出さない
    const key = 'op:' + n, p = c.past.find(x => x.n === n), div = p ? p.division : divIndex(c, c.club);
    add(n, 0.5, { key, scene: 'opening', kicker: '開幕', title: headline('opening', key, { club: c.club, season: seasonLabel(c.ver, n) }), body: `${c.club}の${seasonLabel(c.ver, n)}シーズンが始まる。戦いの舞台は${divName(c, div)}。` });
  }
  for (const p of c.past) {
    const played = p.position || p.w != null || p.trophies.length;
    if (!played) continue;
    const season = seasonLabel(c.ver, p.n), pos = p.position ? p.position + '位' : '全日程を終了';
    const key = 'se:' + p.n;
    const a = p.awards || {};
    add(p.n, 2, { key, scene: 'season_end', kicker: 'シーズン総括', title: headline('season_end', key, { season, club: c.club, pos }), body: [`${divName(c, p.division)}を${p.position ? p.position + '位で' : ''}終えた。`, p.w != null ? `成績は${p.w}勝${p.d}分${p.l}敗、得点${p.gf}・失点${p.ga}。` : '', a.mvp ? `最優秀選手は${a.mvp}。` : '', a.top ? `得点王は${a.top}。` : '', a.assist ? `アシスト王は${a.assist}。` : ''].filter(Boolean).join('\n'), note: p.note });
    const to = nextDivision(c, p);
    if (to != null && to !== p.division) {
      const up = to < p.division, k = 'mv:' + p.n;
      add(p.n, 2.1, { key: k, scene: up ? 'promote' : 'relegate', special: up, kicker: up ? '昇格' : '降格', title: headline(up ? 'promote' : 'relegate', k, { club: c.club, div: divName(c, to) }), body: up ? `${c.club}の${divName(c, to)}昇格が決まった。` : `${c.club}は来季、${divName(c, to)}で戦う。` });
    }
    p.trophies.forEach((t, i) => {
      const k = 'tr:' + p.n + ':' + i;
      add(p.n, 2.2, { key: k, scene: 'champion', special: true, kicker: season + '　タイトル獲得', title: headline('champion', k, { club: c.club, title: t }), body: `${c.club}が${season}シーズンの「${t}」を手にした。`, trophy: t });
    });
  }
  return out;
}

const diaryNews = c => (c.diary || []).map(d => ({ key: 'd:' + d.id, season: d.season, phase: 1, at: d.created, cat: 'diary', scene: '', special: false, kicker: '監督日記', title: d.title || '監督日記', body: d.text, photo: d.photo ? c.id + ':d' + d.id : '', ref: ['diary', d.id] }));

/* 新しい順。hidden も含める場合は all=true */
function newsList(c, all) {
  const apply = edits => n => { const e = edits[n.key]; return e ? { ...n, title: e.title || n.title, body: e.body || n.body, hidden: !!e.hide, edited: !!(e.title || e.body) } : n; };
  const itemsOf = x => [...seasonNews(x), ...nationalNews(x), ...transferNews(x), ...matchNews(x), ...diaryNews(x)];
  const old = (c.former || []).flatMap((_, i) => { const x = stintView(c, i); return itemsOf(x).map(apply(x.newsEdit)).map(n => ({ ...n, stint: i, former: true, artKey: n.key, key: 'f' + i + ':' + n.key, kicker: x.club + '　' + n.kicker, ref: null, trophy: null })); });
  const now = itemsOf(c).map(n => ({ ...n, stint: (c.former || []).length }));
  return [...old, ...now].map(apply(c.newsEdit || {})).filter(n => all || !n.hidden)
    .sort((a, b) => b.season - a.season || b.stint - a.stint || b.phase - a.phase || b.at - a.at);
}
function newsImage(c, n) {
  if (n.photo && PHOTOS[n.photo]) return PHOTOS[n.photo];
  if (n.player && PHOTOS[c.id + ':' + n.player]) return PHOTOS[c.id + ':' + n.player];
  return n.scene ? sceneArt(n.scene, n.artKey || n.key) : '';
}
const newsLead = (c, n) => `<button class="lead ${n.special ? 'gala' : ''}" data-act="nw_open" data-v="${esc(n.key)}">${newsImage(c, n) ? `<img src="${esc(newsImage(c, n))}" alt="" loading="lazy">` : ''}<span class="kick">${esc(seasonLabel(c.ver, n.season))}　${esc(n.kicker)}</span><span class="headline">${esc(n.title)}</span></button>`;
const newsRow = (c, n) => `<button class="nrow ${n.special ? 'gala' : ''}" data-act="nw_open" data-v="${esc(n.key)}">${newsImage(c, n) ? `<img src="${esc(newsImage(c, n))}" alt="" loading="lazy">` : '<span class="pen">日記</span>'}<span><span class="kick">${esc(n.kicker)}</span><span class="headline">${esc(n.title)}</span></span></button>`;

function vNews(c) {
  const list = newsList(c).filter(n => (NF === 'all' || n.cat === NF) && (!NS || n.season === NS));
  const hidden = newsList(c, true).filter(n => n.hidden).length;
  let last = 0;
  const rows = list.map((n, i) => { const h = n.season !== last ? sec(seasonLabel(c.ver, n.season), n.season + 'シーズン目') : ''; last = n.season; return h + (i === 0 ? newsLead(c, n) : newsRow(c, n)); }).join('');
  return `<main>${hero('head-new', 'CLUB NEWS', 'ニュースと日記', NS ? 'history' : '')}
  ${seg('nw_filter', [['all', 'すべて'], ['match', '試合'], ['transfer', '移籍'], ['season', 'シーズン'], ['diary', '日記']], NF)}
  <button class="primary" data-act="nw_diary">監督日記を書く</button>
  ${rows || '<div class="box"><p>この分類の記事はまだありません。</p></div>'}
  ${hidden ? `<button class="line" data-act="nw_restore">隠した記事を戻す（${hidden}件）</button>` : ''}</main>`;
}

function vArticle(c) {
  const n = newsList(c, true).find(x => x.key === NK);
  if (!n) return vNews(c);
  const img = newsImage(c, n);
  return `<main>${img ? `<div class="artimg"><button class="back" data-act="go" data-v="news">‹ 戻る</button><img src="${esc(img)}" alt=""></div>` : `<div class="noimg"><button class="line" data-act="go" data-v="news">‹ 戻る</button></div>`}
  <article class="${n.special ? 'gala' : ''}"><span class="kick">${esc(seasonLabel(c.ver, n.season))}　${esc(n.kicker)}</span><h1 class="headline">${esc(n.title)}</h1>
  ${n.score ? `<div class="num artscore">${esc(n.score)}</div>` : ''}
  <p class="artbody">${esc(n.body)}</p>
  ${n.note ? `<blockquote><small>監督のメモ</small>${esc(n.note)}</blockquote>` : ''}</article>
  ${n.ref && n.ref[0] === 'match' ? `<button class="primary" data-act="cd_open" data-v="match:${esc(n.ref[1])}">この試合を画像にする</button>` : n.ref && n.ref[0] === 'transfer' ? `<button class="primary" data-act="cd_open" data-v="transfer:${esc(n.ref[1])}">移籍発表の画像にする</button>` : n.trophy ? `<button class="primary" data-act="cd_open" data-v="trophy:${esc(n.key.slice(3))}">トロフィーの画像にする</button>` : ''}
  ${n.ref && n.ref[0] === 'match' ? `<button class="line gold" data-act="mx_open" data-v="${esc(n.ref[1])}">この試合の記録を開く</button>` : ''}
  ${n.cat === 'diary' && !n.former ? `<button class="line gold" data-act="nw_dedit" data-v="${esc(n.ref[1])}">日記を直す</button>`
    : `<button class="line gold" data-act="nw_ai">AIで書き直す依頼文をコピー</button><div class="row two"><button class="line" data-act="nw_edit">記事を書き直す</button><button class="line" data-act="nw_hide">この記事を隠す</button></div>${n.edited ? '<button class="line" data-act="nw_reset">自動の文章に戻す</button>' : ''}`}</main>`;
}

const PHRASES = ['手応えのある内容だった。', '選手たちを誇りに思う。', '課題が残る試合だった。', '次は必ず勝つ。', 'サポーターの声援に救われた。', '若い選手が成長している。', '補強の効果が出てきた。', '怪我人が心配だ。', '優勝が見えてきた。', '一戦ずつ戦うだけだ。'];
function vDiary(c) {
  const f = DF, rewrite = !!f.key, url = f.photoData || PHOTOS[c.id + ':d' + f.id];
  return `<main>${hero('head-new', rewrite ? 'EDIT ARTICLE' : 'MANAGER’S DIARY', rewrite ? '記事を書き直す' : '監督日記', rewrite ? 'article' : 'news')}
  <input class="field" data-in="title" maxlength="60" value="${esc(f.title)}" placeholder="見出し（任意）" aria-label="見出し" autocomplete="off">
  <textarea class="field" data-in="text" maxlength="2000" style="min-height:200px" placeholder="今日の出来事、選手への思いなど" aria-label="本文">${esc(f.text)}</textarea>
  ${rewrite ? '' : `<div class="tags">${PHRASES.map((p, i) => `<button data-act="nw_phrase" data-v="${i}">${esc(p)}</button>`).join('')}</div>
  <label class="line">${url ? '写真を変える' : '写真を添える（任意）'}<input type="file" accept="image/*" data-ch="dphoto" hidden></label>
  ${url ? `<img class="mphoto" src="${esc(url)}" alt="">` : ''}`}
  <button class="primary" data-act="nw_save">保存する</button>
  ${!rewrite && !f.isNew ? '<button class="line danger" data-act="nw_ddel">この日記を消す</button>' : ''}</main>`;
}

/* ---------- ホーム ---------- */
function formDots(list) {
  return list.length ? `<div class="form">${list.slice(-5).map(m => `<i class="res ${resultOf(m)[1]}">${resultOf(m)[0]}</i>`).join('')}</div>` : '';
}
/* シーズンと大会の絞り込み（ホームなどの上に出す） */
let SEL = { season: null, comp: 'all' };
const selSeason = c => (SEL.season && SEL.season >= firstSeason(c) && SEL.season <= c.season) ? SEL.season : c.season;
const selMatches = c => { const n = selSeason(c); return seasonMatches(c, n).filter(m => SEL.comp === 'all' || m.comp === SEL.comp); };
function filterBar(c) {
  const n = selSeason(c), seasons = allSeasons(c).map(x => x.n).reverse(), comps = [...new Set(seasonMatches(c, n).map(m => m.comp))];
  const comp = comps.includes(SEL.comp) ? SEL.comp : 'all';
  return `<div class="filters"><label>シーズン<select class="field" data-ch="fs_season" aria-label="シーズン">${seasons.map(x => `<option value="${x}" ${x === n ? 'selected' : ''}>${esc(seasonLabel(c.ver, x))}</option>`).join('')}</select></label><label>大会<select class="field" data-ch="fs_comp" aria-label="大会"><option value="all">全大会</option>${comps.map(x => `<option ${x === comp ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label></div>`;
}
const resWord = m => m.gf > m.ga ? '勝利' : m.gf < m.ga ? '敗戦' : '引き分け';
function latestCard(c, m) {
  const news = newsList(c).find(n => n.ref && n.ref[0] === 'match' && n.ref[1] === m.id), img = news ? newsImage(c, news) : '';
  const home = m.ha !== 'A', left = home ? c.club : m.opp, right = home ? m.opp : c.club, sc = home ? [m.gf, m.ga] : [m.ga, m.gf];
  return `<section class="latest"><div class="lt">${img ? `<img src="${esc(img)}" alt="">` : '<span></span>'}<div class="lx"><small>LATEST MATCH</small><span>${m.round ? '第' + m.round + '節　' : ''}${esc(m.comp)}　${esc(venue(m))}</span><b>${esc(news ? news.title : m.gf + '–' + m.ga + '、' + resWord(m))}</b></div></div>
  <div class="vs3"><span>${esc(left)}</span><span class="num">${sc[0]}<small>–</small>${sc[1]}</span><span>${esc(right)}</span></div>
  <div class="lb"><button data-act="mx_open" data-v="${esc(m.id)}">試合詳細</button><button data-act="cd_open" data-v="match:${esc(m.id)}">画像にする</button>${news ? `<button data-act="nw_open" data-v="${esc(news.key)}">ニュース</button>` : '<button data-act="nw_all">ニュース一覧</button>'}</div></section>`;
}
function vHome(c) {
  const i = divIndex(c, c.club), stale = S.changedAt > S.lastBackup, n = selSeason(c), info = seasonInfo(c, n);
  const list = selMatches(c), last = list[list.length - 1], r = record(list), games = info.w + info.d + info.l;
  const titles = [c, ...(c.former || [])].reduce((a, x) => a + x.past.reduce((b, p) => b + p.trophies.length, 0), 0);
  const news = newsList(c).filter(x => x.season === n);
  let pts = info.w * 3 + info.d; if (n === c.season && !c.ended) { const me = standings(c).find(x => x.n === c.club); if (me && me.p) pts = me.pts; }
  const rounds = seasonMatches(c, n).reduce((a, m) => Math.max(a, m.round || 0), 0), gd = info.gf - info.ga;
  const form5 = list.slice(-5);
  return `<main>${filterBar(c)}
  <p class="mu">${esc(c.manager || '監督名は未入力')}　${esc(COUNTRIES[c.country])}　${esc(divName(c, i))}</p>
  ${last ? latestCard(c, last) : `<div class="box"><p>${n === c.season ? '今季の試合はまだ記録していません。' : 'この条件の試合はありません。'}</p></div>`}
  <div class="row two"><button class="primary" data-act="qk_open">＋ 結果を入力</button><button class="line gold" data-act="im_open">写真・メモから</button></div>
  <section class="sumcard"><div><small>${esc((info.division != null ? divName(c, info.division) : '').toUpperCase())} · ${esc(seasonLabel(c.ver, n))}</small><div class="big">${info.position ? info.position + '位' : '―'}</div><p>${rounds ? '第' + rounds + '節' : games + '試合'}時点</p></div>
  <div class="pts"><b class="num">${pts}</b> 勝点<p>${games}試合 · ${info.w}勝 ${info.d}分 ${info.l}敗</p><p>得失点差 ${gd > 0 ? '+' : ''}${gd}</p></div></section>
  <button class="line row" data-act="go" data-v="table"><span>順位表を見る</span><span>›</span></button>
  ${insightBlock(c)}
  ${form5.length ? `<section class="formbox"><div class="row"><h2>直近${form5.length}試合の調子</h2><span class="mu">${SEL.comp === 'all' ? '全大会' : esc(SEL.comp)}</span></div>
  <div class="formrow">${form5.map(m => { const [t, k] = resultOf(m); return `<button data-act="mx_open" data-v="${esc(m.id)}" aria-label="${esc(m.opp)} ${m.gf}対${m.ga} ${t}"><i class="res ${k}">${t}</i><b>${m.gf}–${m.ga}</b><span>${esc(m.opp)}</span><span>${m.round ? '第' + m.round + '節' : esc(m.comp)}</span></button>`; }).join('')}</div>
  <div class="row"><b>${form5.filter(m => m.gf > m.ga).length}勝 ${form5.filter(m => m.gf === m.ga).length}分 ${form5.filter(m => m.gf < m.ga).length}敗</b><span class="mu">${form5.reduce((a, m) => a + m.gf, 0)}得点 / ${form5.reduce((a, m) => a + m.ga, 0)}失点</span></div></section>` : ''}
  <button class="entry" data-act="go" data-v="history"><span><small>SEASON REVIEW · ${esc(seasonLabel(c.ver, n))}</small><b>シーズンを振り返る</b><span class="mu" style="display:block;font-size:12px">物語・トロフィー室・データ</span></span><span>›</span></button>
  ${sec('クラブニュース', '')}
  ${news.length ? newsLead(c, news[0]) + news.slice(1, 3).map(x => newsRow(c, x)).join('') : '<p class="mu">記録を入れると、ニュースが自動で作られます。</p>'}
  <div class="row two"><button class="line gold" data-act="nw_all">ニュース一覧</button><button class="line" data-act="nw_diary">監督日記を書く</button></div>
  <button class="entry" data-act="go" data-v="players"><span><small>THE SQUAD</small><b>選手名鑑を見る</b></span><span class="mu">${c.players.filter(inSquad).length}人　›</span></button>
  ${sec('記録と管理', '通算タイトル ' + titles)}
  <button class="line row" data-act="go" data-v="list"><span>キャリア一覧・切り替え</span><span>›</span></button>
  <button class="line row" data-act="members"><span>ディビジョンの顔ぶれ</span><span>${c.divisions[i].length}クラブ　›</span></button>
  <button class="line row" data-act="cd_open"><span>画像にして友達に見せる</span><span>›</span></button>
  <button class="line row" data-act="mv_start"><span>監督の移籍（別のクラブへ）</span><span>›</span></button>
  <button class="line row gold" data-act="se_start"><span>シーズンを終える</span><span>${S.drafts['se:' + c.id] ? '入力の続き　›' : '›'}</span></button>
  ${stale && !window.TRIAL ? `<div class="box hi"><b>${S.lastBackup ? '前回のバックアップの後に変更があります' : 'まだバックアップがありません'}</b><p class="mu">ファイルに書き出しておくと、消えても戻せます。</p><button class="primary" data-act="export">バックアップを書き出す</button></div>` : ''}
  </main>`;
}
/* ---------- クラブ史の集計 ---------- */
/* シーズンごとの成績。入力した通算を正とし、なければ試合の記録から数える */
function seasonInfo(c, n) {
  const p = c.past.find(x => x.n === n), list = seasonMatches(c, n), r = record(list), cur = n === c.season && !c.ended;
  const manual = p && p.w != null;
  return { n, p, cur, list, division: p ? p.division : cur ? divIndex(c, c.club) : null, position: p ? p.position : cur ? myRank(c) : 0, trophies: p ? p.trophies : [], w: manual ? p.w : r.w, d: manual ? p.d : r.d, l: manual ? p.l : r.l, gf: manual ? p.gf : r.gf, ga: manual ? p.ga : r.ga };
}
const allSeasons = c => Array.from({ length: c.season - firstSeason(c) + 1 }, (_, i) => seasonInfo(c, firstSeason(c) + i));
function playerSeason(c, p, n) {
  const s = p.stats[n];
  if (s) return s;
  return { apps: 0, ...fromMatches(c, p, n) };
}
function playerTotals(c) {
  return c.players.map(p => {
    const t = { p, goals: 0, assists: 0, apps: 0, best: 0, bestN: 0 };
    for (let n = 1; n <= c.season; n++) {
      const s = playerSeason(c, p, n);
      t.goals += s.goals || 0; t.assists += s.assists || 0; t.apps += s.apps || 0;
      if ((s.goals || 0) > t.best) { t.best = s.goals; t.bestN = n; }
    }
    return t;
  });
}
const topScorer = (c, n) => c.players.map(p => [p, playerSeason(c, p, n).goals || 0]).filter(x => x[1]).sort((a, b) => b[1] - a[1])[0];
function trophyArt(name) {
  if (/チャンピオンズ/.test(name)) return 'euro_1';
  if (/カンファレンス/.test(name)) return 'euro_3';
  if (/^ヨーロッパリーグ/.test(name)) return 'euro_2';
  if (/ワールドカップ/.test(name)) return 'world';
  if (/インターコンチネンタル/.test(name)) return 'continent';
  if (/シールド|スーパー|スーペル/.test(name)) return 'super';
  if (/EFLカップ|EFLトロフィー/.test(name)) return 'league_cup';
  if (/FAカップ|ポカール|コパ/.test(name)) return 'cup';
  return /優勝$/.test(name) ? 'league' : 'cup';
}
const TROPHY_LABEL = [['league', 'リーグ優勝'], ['cup', '国内カップ'], ['league_cup', 'リーグカップ'], ['super', 'スーパーカップ'], ['euro_1', 'チャンピオンズリーグ'], ['euro_2', 'ヨーロッパリーグ'], ['euro_3', 'カンファレンスリーグ'], ['world', '世界大会'], ['continent', '大陸大会']];
const AWARD_ART = [['mvp', '最優秀選手', 'mvp'], ['top', '得点王', 'scorer'], ['assist', 'アシスト王', 'assist']];

function chapterTitle(c, s) {
  if (s.cur) return '今、書いている章';
  if (c.ended && !s.p) return 'ここで別れた章';
  if (!s.p || !(s.position || s.trophies.length || s.p.w != null)) return 'まだ書かれていない章';
  const to = nextDivision(c, s.p);
  if (s.trophies.length >= 2) return s.trophies.length + '冠の輝き';
  if (s.trophies.length) return /優勝$/.test(s.trophies[0]) && s.trophies[0].startsWith(divName(c, s.division)) ? divName(c, s.division) + '制覇の年' : s.trophies[0] + 'を掲げた年';
  if (to != null && to < s.division) return '昇格を勝ち取った年';
  if (to != null && to > s.division) return '降格に泣いた年';
  return s.position ? s.position + '位で駆け抜けた年' : '戦い抜いた年';
}
function chapterArt(c, s) {
  const to = s.p ? nextDivision(c, s.p) : null;
  const scene = s.cur ? 'opening' : s.trophies.length ? 'champion' : to != null && to < s.division ? 'promote' : to != null && to > s.division ? 'relegate' : 'season_end';
  return sceneArt(scene, c.id + ':' + s.n);
}
function storyTab(c) {
  return allSeasons(c).reverse().map(s => {
    const known = s.cur || (s.p && (s.position || s.trophies.length || s.p.w != null)) || s.list.length;
    if (!known) return `<button class="career" data-act="pedit" data-v="${s.n}"><span class="num" style="font-size:30px;color:var(--gold);width:52px;flex-shrink:0">${s.n}</span><span><b>${seasonLabel(c.ver, s.n)}</b><span class="mu">タップして成績を足す</span></span></button>`;
    const top = topScorer(c, s.n), note = s.p && s.p.note;
    return `<section class="chapter"><div class="cimg"><img src="${esc(chapterArt(c, s))}" alt="" loading="lazy"><div><span class="eyebrow">SEASON ${s.n}　${seasonLabel(c.ver, s.n)}</span><h2>${esc(chapterTitle(c, s))}</h2></div></div>
    <div class="stats"><div><div class="num">${s.position ? s.position + '<small>位</small>' : '―'}</div><div class="mu">${esc(s.division != null ? divName(c, s.division) : '')}</div></div><div><div class="num">${s.w}-${s.d}-${s.l}</div><div class="mu">勝-分-負</div></div><div><div class="num">${s.gf}-${s.ga}</div><div class="mu">得点-失点</div></div></div>
    ${top ? `<div class="row"><span class="mu">チーム得点王</span><b>${esc(top[0].name)}　<span class="num" style="font-size:22px;color:var(--gold)">${top[1]}</span></b></div>` : ''}
    ${s.trophies.length ? `<div class="won">${s.trophies.map(t => `<figure><img src="${art('trophy/trophy_' + trophyArt(t))}" alt=""><figcaption>${esc(t)}</figcaption></figure>`).join('')}</div>` : ''}
    ${note ? `<blockquote>${esc(note)}</blockquote>` : ''}
    <div class="row two"><button class="line" data-act="nw_season" data-v="${s.n}">この年の記事</button>${s.cur ? '<button class="line" data-act="go" data-v="matches">今季の試合</button>' : `<button class="line" data-act="pedit" data-v="${s.n}">成績を直す</button>`}</div></section>`;
  }).join('');
}

function trophyTab(c) {
  const won = {};
  for (const p of c.past) for (const t of p.trophies) (won[trophyArt(t)] ||= []).push([p.n, t]);
  for (const [n, name] of ntWins(c)) (won[/ワールドカップ/.test(name) ? 'world' : 'continent'] ||= []).push([n, name]);
  const got = TROPHY_LABEL.filter(([k]) => won[k]), rest = TROPHY_LABEL.filter(([k]) => !won[k]);
  const total = Object.values(won).reduce((a, x) => a + x.length, 0);
  const awards = AWARD_ART.flatMap(([k, label, file]) => c.past.filter(p => p.awards && p.awards[k]).map(p => ({ label, file, name: p.awards[k], n: p.n })))
    .concat(c.past.filter(p => p.awards && p.awards.manager).map(p => ({ label: '最優秀監督', file: 'manager', name: c.manager || '監督', n: p.n }))).sort((a, b) => b.n - a.n);
  const legends = c.players.filter(p => p.legend), totals = legends.length ? playerTotals(c) : [];
  const scenes = c.matches.filter(m => m.special).sort((a, b) => b.season - a.season);
  return `${sec('獲得したトロフィー', total + '個')}
  ${got.length ? `<div class="cabinet">${got.map(([k, l]) => `<figure><img src="${art('trophy/trophy_' + k)}" alt="" loading="lazy"><b class="num">×${won[k].length}</b><figcaption>${l}<small>${won[k].map(x => seasonLabel(c.ver, x[0])).join('、')}</small></figcaption></figure>`).join('')}</div>` : '<p class="mu">最初のトロフィーを待っています。</p>'}
  ${rest.length ? `<div class="cabinet dim">${rest.map(([k, l]) => `<figure><img src="${art('trophy/trophy_' + k)}" alt="" loading="lazy"><figcaption>${l}</figcaption></figure>`).join('')}</div>` : ''}
  ${sec('個人賞', awards.length + '件')}
  ${awards.length ? `<div class="awards">${awards.map(a => `<figure><img src="${art('trophy/award_' + a.file)}" alt="" loading="lazy"><figcaption><small>${seasonLabel(c.ver, a.n)}　${a.label}</small><b>${esc(a.name)}</b></figcaption></figure>`).join('')}</div>` : '<p class="mu">シーズンを終える時に選ぶと、ここに並びます。</p>'}
  ${sec('殿堂', 'レジェンド ' + legends.length + '人')}
  ${legends.length ? `<div class="hall">${legends.map(p => { const t = totals.find(x => x.p === p), u = PHOTOS[phKey(c, p)]; return `<button data-act="popen" data-v="${esc(p.id)}">${u ? `<img src="${esc(u)}" alt="">` : `<span class="num">${p.num ?? ''}</span>`}<b>${esc(p.name)}</b><small>${esc(p.pos)}　${t.apps}試合 ${t.goals}得点</small></button>`; }).join('')}</div>` : '<p class="mu">選手の編集で「レジェンド」を付けると、ここに飾られます。</p>'}
  ${sec('名場面', scenes.length + '試合')}
  ${scenes.map(m => `<div class="moment">${m.photo && PHOTOS[c.id + ':m' + m.id] ? `<img src="${esc(PHOTOS[c.id + ':m' + m.id])}" alt="">` : ''}<span class="mu">${seasonLabel(c.ver, m.season)}</span>${matchCard(c, m)}${m.note ? `<blockquote>${esc(m.note)}</blockquote>` : ''}</div>`).join('') || '<p class="mu">試合の記録で「思い出の試合」にすると、ここに残ります。</p>'}`;
}

/* 順位の推移：上のディビジョンから順に数えた位置で描く */
function rankChart(c, seasons) {
  const sizes = L.clubs[c.ver][c.country].map(d => d.length), total = sizes.reduce((a, b) => a + b, 0);
  const pts = seasons.filter(s => s.position && s.division != null).map(s => ({ n: s.n, cur: s.cur, label: s.position + '位', div: s.division, v: sizes.slice(0, s.division).reduce((a, b) => a + b, 0) + s.position }));
  if (!pts.length) return '<p class="mu">順位が入ると、グラフになります。</p>';
  const lo = Math.max(1, Math.min(...pts.map(p => p.v)) - 3), hi = Math.min(total, Math.max(...pts.map(p => p.v)) + 3);
  const W = 340, H = 180, x = i => pts.length === 1 ? W / 2 : 26 + i * (W - 52) / (pts.length - 1), y = v => 26 + (v - lo) / Math.max(1, hi - lo) * (H - 62);
  let border = 0;
  const lines = sizes.slice(0, -1).map((n, i) => { border += n; return border >= lo && border < hi ? `<line class="ring" x1="0" x2="${W}" y1="${y(border + .5)}" y2="${y(border + .5)}" stroke-dasharray="4 4"/><text class="l" x="${W}" y="${y(border + .5) - 3}" text-anchor="end">${esc(divName(c, i))}</text>` : ''; }).join('');
  const every = Math.ceil(pts.length / 6);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="順位の推移">${lines}<polyline points="${pts.map((p, i) => x(i) + ',' + y(p.v)).join(' ')}"/>${pts.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.v)}" r="4"${p.cur ? ' style="fill:var(--bg);stroke:var(--gold);stroke-width:2"' : ''}/>${i % every === 0 || i === pts.length - 1 ? `<text class="v" x="${x(i)}" y="${y(p.v) - 10}" text-anchor="middle">${p.label}</text><text class="l" x="${x(i)}" y="${H - 8}" text-anchor="middle">${seasonLabel(c.ver, p.n)}</text>` : ''}`).join('')}</svg>`;
}
function ranking(c, title, rows, unit) {
  const top = rows.filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return top.length ? `${sec(title)}<div class="list">${top.map(([p, v], i) => `<button data-act="popen" data-v="${esc(p.id)}"><span><span class="num rankn">${i + 1}</span>${esc(p.name)}</span><span class="num" style="font-size:22px;color:var(--gold)">${v}<small> ${unit}</small></span></button>`).join('')}</div>` : '';
}
function clubRecords(c) {
  const out = [], label = m => `${m.gf}-${m.ga} ${m.opp}（${seasonLabel(c.ver, m.season)}）`;
  const wins = c.matches.filter(m => m.gf > m.ga).sort((a, b) => (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf);
  const losses = c.matches.filter(m => m.gf < m.ga).sort((a, b) => (b.ga - b.gf) - (a.ga - a.gf));
  if (wins[0]) out.push(['最大の勝利', label(wins[0])]);
  if (losses[0]) out.push(['最大の敗戦', label(losses[0])]);
  let run = 0, best = 0, unbeaten = 0, bu = 0, season = 0;
  for (const m of [...c.matches].sort((a, b) => a.season - b.season)) {
    if (m.season !== season) { season = m.season; run = 0; unbeaten = 0; }
    run = m.gf > m.ga ? run + 1 : 0; unbeaten = m.gf >= m.ga ? unbeaten + 1 : 0; best = Math.max(best, run); bu = Math.max(bu, unbeaten);
  }
  if (best) out.push(['最長の連勝', best + '試合'], ['最長の無敗', bu + '試合']);
  const fee = kind => c.transfers.filter(t => t.kind === kind && t.fee).sort((a, b) => b.fee - a.fee)[0];
  const inMax = fee('in'), outMax = fee('out');
  if (inMax) out.push(['最高額の加入', money(c, inMax.fee) + ' ' + inMax.name]);
  if (outMax) out.push(['最高額の放出', money(c, outMax.fee) + ' ' + outMax.name]);
  const season1 = playerTotals(c).filter(t => t.best).sort((a, b) => b.best - a.best)[0];
  if (season1) out.push(['1シーズン最多得点', season1.best + '点 ' + season1.p.name + '（' + seasonLabel(c.ver, season1.bestN) + '）']);
  return out;
}
function autoTotals(seasons) { return seasons.reduce((a, s) => { for (const k of ['w', 'd', 'l', 'gf', 'ga']) a[k] += s[k] || 0; return a; }, { w: 0, d: 0, l: 0, gf: 0, ga: 0 }); }
function dataTab(c) {
  const seasons = allSeasons(c), a = autoTotals(careerStints(c).flatMap(allSeasons)), adj = c.mgrAdj || { w: 0, d: 0, l: 0 };
  const w = Math.max(0, a.w + adj.w), d = Math.max(0, a.d + adj.d), l = Math.max(0, a.l + adj.l), games = w + d + l;
  const totals = playerTotals(c), records = clubRecords(c);
  const spent = c.transfers.filter(t => t.kind === 'in').reduce((x, t) => x + (t.fee || 0), 0), sold = c.transfers.filter(t => t.kind === 'out').reduce((x, t) => x + (t.fee || 0), 0);
  return `${sec(c.ended ? 'このクラブでの通算' : '監督通算', c.manager || '')}
  <div class="stats four"><div><div class="num">${games}</div><div class="mu">試合</div></div><div><div class="num">${w}</div><div class="mu">勝</div></div><div><div class="num">${d}</div><div class="mu">分</div></div><div><div class="num">${l}</div><div class="mu">負</div></div></div>
  <div class="stats"><div><div class="num">${games ? Math.round(w / games * 100) : 0}<small>%</small></div><div class="mu">勝率</div></div><div><div class="num">${a.gf}</div><div class="mu">得点</div></div><div><div class="num">${a.ga}</div><div class="mu">失点</div></div></div>
  <button class="line" data-act="hs_totals">通算の勝敗を手で直す</button>
  ${careerList(c)}
  ${sec('順位の推移')}${rankChart(c, seasons)}
  ${sec('シーズン一覧')}
  <div class="table seasons"><div class="th"><span>シーズン</span><span>順位</span><span>勝</span><span>分</span><span>負</span></div>${[...seasons].reverse().map(s => `<div><span>${seasonLabel(c.ver, s.n)}<small>${esc(s.division != null ? divName(c, s.division) : '')}</small></span><span>${s.position || '―'}</span><span>${s.w}</span><span>${s.d}</span><span>${s.l}</span></div>`).join('')}</div>
  ${ranking(c, '通算得点', totals.map(t => [t.p, t.goals]), '点')}
  ${ranking(c, '通算アシスト', totals.map(t => [t.p, t.assists]), '')}
  ${ranking(c, '通算出場', totals.map(t => [t.p, t.apps]), '試合')}
  ${records.length ? sec('クラブ記録') + `<div class="list">${records.map(([k, v]) => `<div><span class="mu">${k}</span><b>${esc(v)}</b></div>`).join('')}</div>` : ''}
  ${sec('移籍収支')}
  <div class="stats"><div><div class="num">${money(c, spent) || '0'}</div><div class="mu">獲得</div></div><div><div class="num">${money(c, sold) || '0'}</div><div class="mu">放出</div></div><div><div class="num">${(sold - spent >= 0 ? '+' : '−') + (money(c, Math.abs(Math.round((sold - spent) * 100) / 100)) || '0')}</div><div class="mu">収支</div></div></div>`;
}

function trophyChoices(c, div) { return [divName(c, div) + ' 優勝', ...CUPS[c.country], ...(c.country === 'eng' && div >= 2 ? ['EFLトロフィー'] : []), ...EUROPE]; }
function vPast(c) {
  const size = L.clubs[c.ver][c.country][P.division].length;
  return `${sec(P.n + 'シーズン目', seasonLabel(c.ver, P.n))}
    ${seg('pdiv', L.divisionNames[c.country].map((n, k) => [k, n.replace('LALIGA ', '').replace('EA SPORTS', '1部').replace('HYPERMOTION', '2部')]), P.division)}
    <div class="row"><span>最終順位</span><select class="field" style="width:auto" data-ch="pos" aria-label="最終順位"><option value="0">わからない</option>${Array.from({ length: size }, (_, k) => k + 1).map(n => `<option value="${n}" ${n === P.position ? 'selected' : ''}>${n}位</option>`).join('')}</select></div>
    <p>獲ったタイトル</p><div class="tags">${[...new Set([...trophyChoices(c, P.division), ...P.trophies])].map(t => `<button data-act="trophy" data-v="${esc(t)}" aria-pressed="${P.trophies.includes(t)}">${esc(t)}</button>`).join('')}</div>
    <textarea class="field" data-in="note" maxlength="400" placeholder="思い出（任意）" aria-label="思い出">${esc(P.note)}</textarea>
    <button class="primary" data-act="psave">保存する</button>
    ${c.past.some(x => x.n === P.n) ? '<button class="line danger" data-act="pdel">この年の記録を消す</button>' : ''}
    <button class="line" data-act="pcancel">やめる</button>`;
}
function vHistory(c) {
  const old = HC != null && c.former && c.former[HC] ? stintView(c, HC) : null, x = old || c;
  const tabs = () => `${seg('hs_tab', [['story', '物語'], ['trophy', 'トロフィー室'], ['data', 'データ']], HT)}${HT === 'story' ? storyTab(x) : HT === 'trophy' ? trophyTab(x) : dataTab(x)}`;
  const picker = c.former && c.former.length ? `<div class="picks one">${pickBtn('hs_club', '', 'クラブ', x.club + (old ? '' : '（今）'))}</div>` : '';
  const body = P ? vPast(c) : old ? `${picker}<div class="readonly">${tabs()}</div>`
    : `<div class="more"><button class="line gold" data-act="cd_open">画像にする</button><button class="line" data-act="bx_open">ベスト11</button><button class="line" data-act="pc_open">選手の比較</button><button class="line" data-act="go" data-v="national">代表監督</button></div>${picker}${tabs()}`;
  return `<main>${hero('head-hist', 'CLUB HISTORY', 'クラブ史')}${body}</main>`;
}

/* ---------- 操作。扱ったら true ---------- */
async function historyAct(a, v, c) {
  if (a === 'nw_open') { NK = v; go('article'); }
  else if (a === 'nw_ai') {
    const n = newsList(c, true).find(x => x.key === NK); if (!n) return true;
    const text = `サッカークラブ「${c.club}」の記録アプリに載せる、記事を書き直してください。下の事実だけを使い、嘘の事実は足さないでください。雑誌のコラムのように、見出し1行と本文（3〜5文）にしてください。コードブロックの中に本文だけを出し、1行目を見出しにしてください。\n\n【今の記事】\n${n.title}\n${n.body}${n.score ? '\nスコア：' + n.score : ''}${n.note ? '\n監督のメモ：' + n.note : ''}`;
    try { await navigator.clipboard.writeText(text); toast('依頼文をコピーしました。返ってきた文は「記事を書き直す」に貼ってください'); } catch (_) { await ask('依頼文', text.slice(0, 1500), [['', '閉じる']]); }
  }
  else if (a === 'nw_all') { NF = 'all'; NS = 0; go('news'); }
  else if (a === 'nw_season') { NF = 'all'; NS = +v; go('news'); }
  else if (a === 'nw_filter') { NF = v; render(true); }
  else if (a === 'nw_diary') { DF = { isNew: true, id: uid(), title: '', text: '', season: c.season }; go('diary'); }
  else if (a === 'nw_dedit') { const d = c.diary.find(x => x.id === v); if (d) { DF = { ...d }; go('diary'); } }
  else if (a === 'nw_phrase') { DF.text = (DF.text && !DF.text.endsWith('\n') ? DF.text + '\n' : DF.text) + PHRASES[+v]; render(true); }
  else if (a === 'nw_edit') { const n = newsList(c, true).find(x => x.key === NK); DF = { key: NK, title: n.title, text: n.body }; go('diary'); }
  else if (a === 'nw_reset') { delete c.newsEdit[NK]; save(); render(true); toast('自動の文章に戻しました'); }
  else if (a === 'nw_hide') { (c.newsEdit ||= {})[NK] = { ...c.newsEdit[NK], hide: true }; save(); go('news'); toast('記事を隠しました'); }
  else if (a === 'nw_restore') { for (const k of Object.keys(c.newsEdit || {})) delete c.newsEdit[k].hide; save(); render(true); }
  else if (a === 'nw_save') {
    const title = DF.title.trim(), text = DF.text.trim();
    if (DF.key) { (c.newsEdit ||= {})[DF.key] = { ...c.newsEdit[DF.key], title, body: text }; save(); go('article'); toast('保存しました'); return true; }
    if (!title && !text && !DF.photoData) { toast('本文を書いてください'); return true; }
    const d = { id: DF.id, season: DF.season, title, text, photo: !!DF.photo, created: DF.created || Date.now() };
    if (DF.photoData) { const key = c.id + ':d' + d.id; try { await dbSet('photo:' + key, DF.photoData); PHOTOS[key] = DF.photoData; d.photo = true; } catch (_) { toast('写真を保存できませんでした'); } }
    c.diary ||= []; const i = c.diary.findIndex(x => x.id === d.id); if (i < 0) c.diary.push(d); else c.diary[i] = d;
    DF = null; save(); NK = 'd:' + d.id; go('article'); toast('日記を保存しました');
  }
  else if (a === 'nw_ddel') {
    if (await ask('日記を消しますか', '元に戻せません。', [['yes', '消す', 'line danger'], ['', 'やめる', 'primary']]) !== 'yes') return true;
    c.diary = c.diary.filter(x => x.id !== DF.id); delete c.newsEdit?.['d:' + DF.id]; const key = c.id + ':d' + DF.id; delete PHOTOS[key]; await dbDel('photo:' + key); DF = null; save(); go('news');
  }
  else if (a === 'hs_tab') { HT = v; render(true); }
  else if (a === 'hs_totals') {
    const auto = autoTotals(careerStints(c).flatMap(allSeasons)), adj = { w: 0, d: 0, l: 0, ...c.mgrAdj };
    for (const [k, label] of [['w', '通算の勝ち'], ['d', '通算の引き分け'], ['l', '通算の負け']]) {
      const r = await wheel({ title: label + '（自動 ' + auto[k] + '）', options: () => range(0, 2000).map(x => [x, String(x)]), value: Math.max(0, auto[k] + adj[k]) });
      if (r === undefined) break;
      adj[k] = r - auto[k];
    }
    c.mgrAdj = adj; save(); render(true);
  }
  else return false;
  return true;
}

/* 読み込んだファイルの確認 */
function cleanStory(raw) {
  const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  const int = (v, lo, hi, d) => Number.isInteger(v) && v >= lo && v <= hi ? v : d;
  const diary = (Array.isArray(raw.diary) ? raw.diary : []).slice(0, 2000).filter(d => d && /^[a-z0-9]{6,30}$/.test(d.id)).map(d => ({ id: d.id, season: int(d.season, 1, 60, 1), title: str(d.title, 60), text: str(d.text, 2000), photo: !!d.photo, created: int(d.created, 0, 1e14, 0) }));
  const newsEdit = {};
  if (raw.newsEdit && typeof raw.newsEdit === 'object') for (const [k, e] of Object.entries(raw.newsEdit).slice(0, 3000)) {
    if (!/^[a-z0-9:]{2,40}$/.test(k) || !e || typeof e !== 'object') continue;
    newsEdit[k] = { ...(e.hide ? { hide: true } : {}), ...(e.title ? { title: str(e.title, 60) } : {}), ...(e.body ? { body: str(e.body, 2000) } : {}) };
  }
  const m = raw.mgrAdj;
  return { diary, newsEdit, mgrAdj: m ? { w: int(m.w, -3000, 3000, 0), d: int(m.d, -3000, 3000, 0), l: int(m.l, -3000, 3000, 0) } : null };
}
