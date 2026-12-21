/* ---------- SNS：記録から自動で作る投稿 ---------- */
let SNF = 'all', SNM = null;   // 種類の絞り込み／選んだ試合
const WHO = { official: '公式', player: '選手', reporter: '番記者', fan: 'ファン' };
function rng(seed) { let a = 0; for (const ch of String(seed)) a = (a * 31 + ch.charCodeAt(0)) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const FANS = ['ゴール裏の太郎', 'ブルーライン', 'サポ歴20年', '南スタンド', 'ホームの灯り', '夜勤明けサポ', 'ミッドフィールド', '週末の応援団', '古参のミツオ', 'ゆうき@観戦', 'ゴール裏の母', 'スカーフ職人', 'ナイトゲーム', 'ハーフタイム', '逆サイドの風'];
const REPORTERS = ['番記者・田村', '地元紙・森川', 'クラブ番・佐伯'];
/* 試合の前後の流れから材料を集める */
function matchFacts(c, m) {
  const list = c.matches.filter(x => x.season === m.season), at = list.indexOf(m), upTo = list.slice(0, at + 1);
  const res = resultOf(m)[1], form = upTo.map(x => resultOf(x)[1]);
  let streak = 0, k = form.length - 1; while (k >= 0 && form[k] === res) { streak++; k--; }
  let unbeaten = 0; k = form.length - 1; while (k >= 0 && form[k] !== 'l') { unbeaten++; k--; }
  let winless = 0; k = form.length - 1; while (k >= 0 && form[k] !== 'w') { winless++; k--; }
  const goals = [...m.goals].filter(g => g.kind !== 'OG' || true).sort((a, b) => timeKey(a.min) - timeKey(b.min));
  const before = list.slice(0, at), seasonGoals = {};
  for (const x of before) for (const g of x.goals) if (g.pid && g.kind !== 'OG') seasonGoals[g.pid] = (seasonGoals[g.pid] || 0) + 1;
  const byP = {}; for (const g of m.goals) if (g.pid && g.kind !== 'OG') byP[g.pid] = (byP[g.pid] || 0) + 1;
  const late = m.goals.find(g => timeKey(g.min) >= 85 && res === 'w');
  const total = c.matches.indexOf(m) + 1;
  return { res, streak, unbeaten, winless, goals, seasonGoals, byP, late, total, upTo, cs: m.ga === 0, first: list.length === 1 };
}
const pn = (c, id, fb) => { const p = id && player(c, id); return p ? p.name : fb || ''; };
function autoPosts(c, m) {
  const R = rng(m.id), pick = a => a[Math.floor(R() * a.length)], F = matchFacts(c, m), club = c.club, opp = m.opp;
  const score = `${m.gf}-${m.ga}`, ha = m.ha === 'H' ? 'ホーム' : m.ha === 'A' ? 'アウェイ' : '中立地';
  const likes = (lo, hi) => Math.round(lo + R() * (hi - lo)) * (F.res === 'w' ? 1.3 : F.res === 'l' ? 0.7 : 1) | 0;
  const fan = (text, lo = 12, hi = 260) => ({ who: 'fan', name: pick(FANS), text, likes: Math.round(lo + R() * (hi - lo)) });
  const posts = [];
  const lu = m.lineup || [], xi = lu.filter(e => e.st);
  if (xi.length) posts.push({ who: 'official', name: club + ' 公式', time: '試合前', text: `STARTING XI vs ${opp}（${ha}${m.form ? '・' + m.form : ''}）\n` + xi.map(e => `${e.num ?? ''} ${e.name}${e.cap ? '(C)' : ''}`).join(' / ') + (lu.some(e => !e.st) ? '\nベンチ：' + lu.filter(e => !e.st).map(e => e.name).join('、') : ''), likes: likes(700, 1800), comments: [fan(pick(['今日はこの11人！', 'この並び、楽しみ', '頼む、勝ってくれ！'])), fan(pick(['ベンチの層も厚くなった', 'キャプテンに期待']))] });
  const ours = F.goals.map(g => ({ ...g, ours: true }));
  const theirs = m.oppGoals.map(g => ({ ...g, ours: false })).sort((a, b) => timeKey(a.min) - timeKey(b.min));
  const all = [...ours.map(g => ({ ...g })), ...theirs].sort((a, b) => timeKey(a.min) - timeKey(b.min));
  let us = 0, them = 0;
  for (const g of all) {
    if (g.ours) {
      us++; const who = g.kind === 'OG' ? '相手のオウンゴール' : pn(c, g.pid, g.name), ast = g.ast ? pn(c, g.ast, g.astName) : '';
      const lead = us > them && us - 1 <= them ? (us - 1 === them ? (us === 1 && them === 0 ? 'WE LEAD!' : us === them + 1 ? 'LEAD!' : '') : '') : '';
      const n = (F.seasonGoals[g.pid] || 0) + (all.filter(x => x.ours && x.pid === g.pid && all.indexOf(x) <= all.indexOf(g)).length);
      posts.push({ who: 'official', name: club + ' 公式', time: (g.min ? g.min + '分' : 'GOAL'), text: `GOAL! ${g.kind === 'PK' ? '(PK) ' : ''}${who}${g.min ? ' ' + g.min + "'" : ''}\n${club} ${us}-${them} ${opp}${ast ? '\nアシスト：' + ast : ''}`, likes: likes(900, 2600), comments: [fan(pick(['よっしゃあああ！', `${who}！！！`, 'これだよこれ！'])), fan(pick(['ナイスゴール', ast ? ast + 'のパスが最高' : '美しい流れ']))], goalNo: n });
    } else {
      them++; posts.push({ who: 'official', name: club + ' 公式', time: (g.min ? g.min + '分' : '失点'), text: `${opp} ${them}-${us} ${club}${g.min ? '（' + g.min + "'）" : ''}`, likes: likes(200, 500), comments: [fan(pick(['まだ終わってない', '切り替えよう', '集中！']))] });
    }
  }
  const verb = F.res === 'w' ? pick(['WIN!', '勝利！', 'FULL TIME — 勝ちました']) : F.res === 'd' ? pick(['FULL TIME — 引き分け', 'DRAW']) : pick(['FULL TIME', '悔しい結果']);
  posts.push({ who: 'official', name: club + ' 公式', time: '試合後', text: `${verb}\n${club} ${score} ${opp}（${m.comp}${m.round ? ' 第' + m.round + '節' : ''}・${ha}）`, likes: likes(900, 3000), comments: [fan(F.res === 'w' ? pick(['最高の夜！', '帰り道が軽い', 'ありがとう選手たち']) : F.res === 'd' ? pick(['勝ち点1は悪くない', '惜しかった…']) : pick(['次だ次', '下を向くな'])), fan(F.streak >= 3 && F.res === 'w' ? `${F.streak}連勝！止まらない` : F.streak >= 3 && F.res === 'l' ? `${F.streak}連敗…ここが踏ん張りどころ` : F.cs ? '無失点、守備陣に拍手' : pick(['次も応援に行く', '応援してるぞ']))] });
  if (F.total % 50 === 0) posts.push({ who: 'official', name: club + ' 公式', time: '記念', text: `MILESTONE\n${F.total}試合目を迎えました。ここまで応援ありがとうございます！`, likes: likes(1200, 3400), comments: [fan('おめでとう！これからもついていく')] });
  /* 選手の投稿：得点者かMOM */
  const star = Object.entries(F.byP).sort((a, b) => b[1] - a[1])[0], momId = m.mom;
  const tid = star ? star[0] : momId;
  if (tid) {
    const nm = pn(c, tid), cnt = star ? star[1] : 0;
    const body = cnt >= 3 ? `ハットトリック！みんなのおかげです。最高の夜でした。` : cnt === 2 ? `2ゴールを決められてうれしい。チームの勝利が一番。` : cnt === 1 ? (F.res === 'w' ? `ゴールを決められて勝てた。応援ありがとう！` : `ゴールは決めたけど勝てなかった。次は勝つ。`) : (F.res === 'w' ? '勝てて最高。サポーターのみなさん、ありがとう！' : '悔しい。次に切り替える。');
    posts.push({ who: 'player', name: nm, time: '試合後', text: `${body} #${club.replace(/\s/g, '')}`, likes: likes(500, 1600), comments: [fan(pick([`${nm}さん最高！`, 'ありがとう！！', '次も頼む']))] });
  }
  /* 番記者 */
  const mid = F.late ? `終盤${F.late.min}分の決勝点がすべてでした。` : F.res === 'w' && m.gf - m.ga >= 3 ? '攻守とも相手を圧倒しました。' : F.cs ? '最後まで集中を切らさず、無失点で終えました。' : F.res === 'l' ? '守備の乱れが響いた一戦でした。' : F.res === 'd' ? '互いに譲らないゲームでした。' : '競り合いを制しました。';
  const streakNote = F.streak >= 3 && F.res === 'w' ? `これで${F.streak}連勝。` : F.streak >= 3 && F.res === 'l' ? `これで${F.streak}連敗。` : F.unbeaten >= 5 ? `${F.unbeaten}試合負けなし。` : F.winless >= 5 ? `${F.winless}試合勝ちなし。` : '';
  posts.push({ who: 'reporter', name: pick(REPORTERS), time: '試合後', text: `【${club} ${score} ${opp}】${mid}${streakNote}${m.mom ? 'MOMは' + pn(c, m.mom, m.momName) + '。' : ''}`, likes: likes(60, 400), comments: [] });
  /* ファン（記録から） */
  const fans = [];
  if (F.late) fans.push('ロスタイムの歓声、今も耳に残ってる');
  if (F.streak >= 3 && F.res === 'w') fans.push(`${F.streak}連勝！この勢いで行こう`);
  if (F.streak >= 3 && F.res === 'l') fans.push('このままじゃまずい、監督頼む');
  if (star && star[1] >= 3) fans.push('ハットトリック！今日の主役');
  if (star && (F.seasonGoals[star[0]] || 0) === 0) fans.push(`${pn(c, star[0])}、今季初ゴール！`);
  if (Object.values(F.byP).length && F.cs) fans.push('完封勝ち最高');
  if (F.res === 'w' && m.opp) fans.push(`${opp}に勝ててうれしい`);
  if (F.res === 'l') fans.push('次の試合に切り替えよう');
  if (F.res === 'd') fans.push('勝ち点1、悪くない');
  if (m.special) fans.push('この試合は忘れない');
  fans.slice(0, 4).forEach(t => posts.push(fan(t, 8, 320)));
  posts.forEach((p, i) => { p.id = i; p.comments = p.comments || []; });
  return posts;
}
function snsPosts(c, m) {
  if (m.sns && m.sns.length) { const R = rng(m.id + 'x'); return m.sns.map((p, i) => ({ ...p, id: i, time: p.time || '', likes: p.likes ?? Math.round(20 + R() * 800), comments: p.comments || [] })); }
  return autoPosts(c, m);
}
/* ---------- 画面 ---------- */
function postCard(c, m, p) {
  const who = p.who, tag = WHO[who] || '';
  return `<article class="post ${who}"><div class="ph"><span class="av">${who === 'official' ? badge(c) : `<i>${esc((p.name || '?')[0])}</i>`}</span><span class="pw"><b>${esc(p.name)}</b><small>${tag}${p.time ? '　' + esc(p.time) : ''}</small></span></div>
  <p class="pt">${esc(p.text).replace(/\n/g, '<br>')}</p>
  <div class="pf"><button data-act="sn_like" data-v="${p.id}" aria-pressed="${!!(SNL[m.id + ':' + p.id])}">${SNL[m.id + ':' + p.id] ? '♥' : '♡'} ${p.likes + (SNL[m.id + ':' + p.id] ? 1 : 0)}</button><span>💬 ${p.comments.length}</span></div>
  ${p.comments.length ? `<details class="cm"><summary>コメントを見る</summary>${p.comments.map(x => `<div class="cmt"><b>${esc(x.name)}</b><small>ファン</small><p>${esc(x.text)}</p><small>♡ ${x.likes}</small></div>`).join('')}</details>` : ''}</article>`;
}
let SNL = {};
function vSocial(c) {
  const ms = selMatches(c), cur = ms.find(x => x.id === SNM) || ms[ms.length - 1];
  const head = `<main>${hero('head-new', 'CLUB SOCIAL', 'SNS')}${filterBar(c)}`;
  if (!cur) return head + '<div class="box"><p>試合を記録すると、公式・選手・番記者・ファンの投稿が、記録から自動で並びます。</p></div></main>';
  const posts = snsPosts(c, cur).filter(p => SNF === 'all' || p.who === SNF);
  return `${head}
  <label class="field-row"><span class="mu">試合</span><select class="field" data-ch="sn_match" aria-label="試合を選ぶ">${[...ms].reverse().map(x => `<option value="${esc(x.id)}" ${x.id === cur.id ? 'selected' : ''}>${x.round ? '第' + x.round + '節 ' : ''}${esc(x.opp)}　${x.gf}-${x.ga}</option>`).join('')}</select></label>
  ${seg('sn_filter', [['all', 'すべて'], ['official', '公式'], ['player', '選手'], ['reporter', '番記者'], ['fan', 'ファン']], SNF)}
  <div class="posts">${posts.map(p => postCard(c, cur, p)).join('') || '<p class="mu">この種類の投稿はありません。</p>'}</div>
  <div class="row two"><button class="line gold" data-act="sn_ai">AIで投稿を作り直す</button><button class="line" data-act="sn_paste">貼り付ける</button></div>
  ${cur.sns && cur.sns.length ? '<button class="line" data-act="sn_reset">自動の投稿に戻す</button>' : ''}
  <p class="mu">「AIで作り直す」は、依頼文をコピーしてChatGPTやClaudeに貼り、返ってきた文字を「貼り付ける」で入れます。</p></main>`;
}
function snsPrompt(c, m) {
  const F = matchFacts(c, m), g = m.goals.map(x => `${x.kind === 'OG' ? 'OG' : pn(c, x.pid, x.name)}${x.min ? ' ' + x.min + '分' : ''}${x.kind === 'PK' ? '(PK)' : ''}${x.ast ? ' A:' + pn(c, x.ast, x.astName) : ''}`).join('、') || 'なし';
  const lu = (m.lineup || []).filter(e => e.st).map(e => e.name).join('、');
  return `サッカークラブ「${c.club}」の記録アプリに貼る、SNS投稿を作ってください。試合の事実だけを使い、嘘の事実は足さないでください。\n\n【試合】${m.comp}${m.round ? ' 第' + m.round + '節' : ''} ${c.club} ${m.gf}-${m.ga} ${m.opp}（${m.ha === 'H' ? 'ホーム' : m.ha === 'A' ? 'アウェイ' : '中立地'}）\n得点：${g}\n相手の得点：${m.oppGoals.map(x => (x.name || '') + (x.min ? ' ' + x.min + '分' : '')).join('、') || 'なし'}\n${lu ? '先発：' + lu + '\n' : ''}${m.mom ? 'MOM：' + pn(c, m.mom, m.momName) + '\n' : ''}${m.note ? '思い出：' + m.note + '\n' : ''}${F.streak >= 2 ? (F.res === 'w' ? F.streak + '連勝中' : F.res === 'l' ? F.streak + '連敗中' : '') + '\n' : ''}\n【出力の形】1行に1投稿、全部で8〜12件。試合の流れ（スタメン→得点→試合後）の順。コードブロックの中に本文だけを出す。\n公式: 本文\n選手 選手名: 本文\n番記者 記者名: 本文\nファン ハンドルネーム: 本文\n・ファンの投稿は4件以上。記録にある出来事（連勝、今季初ゴール、終盤の決勝点など）に触れる\n・1行に収める。改行は「／」で書く\n・人の名前は、アプリの選手名と同じ表記を使う`;
}
function parseSns(c, text) {
  const out = [];
  for (const line of text.normalize('NFKC').split('\n')) {
    const x = line.trim().replace(/^[-・*]\s*/, '').match(/^(公式|選手|番記者|記者|ファン)\s*([^:：]*?)\s*[:：]\s*(.+)$/); if (!x) continue;
    const who = x[1] === '公式' ? 'official' : x[1] === '選手' ? 'player' : /記者/.test(x[1]) ? 'reporter' : 'fan';
    out.push({ who, name: x[2].trim() || (who === 'official' ? c.club + ' 公式' : who === 'fan' ? 'サポーター' : '番記者'), text: x[3].trim().replace(/／/g, '\n').slice(0, 300), time: '' });
  }
  return out.slice(0, 30);
}
function snsMatch(c) { const ms = selMatches(c); return ms.find(x => x.id === SNM) || ms[ms.length - 1]; }
async function socialAct(a, v, c) {
  if (!a.startsWith('sn_')) return false;
  const m = snsMatch(c);
  if (a === 'sn_filter') { SNF = v; render(true); }
  else if (a === 'sn_like') { const k = m.id + ':' + v; SNL[k] = !SNL[k]; render(true); }
  else if (a === 'sn_ai' && m) {
    const text = snsPrompt(c, m);
    try { await navigator.clipboard.writeText(text); toast('依頼文をコピーしました。AIに貼って、返ってきた文字を「貼り付ける」で入れてください'); }
    catch (_) { await ask('依頼文', text.slice(0, 1500), [['', '閉じる']]); }
  }
  else if (a === 'sn_paste' && m) {
    const text = await new Promise(ok => {
      const d = document.createElement('dialog');
      d.innerHTML = `<div style="display:flex;flex-direction:column;gap:10px"><h3>AIの文字を貼る</h3><textarea class="field" style="min-height:220px" placeholder="公式: …&#10;選手 名前: …&#10;ファン 名前: …"></textarea><button type="button" class="primary" value="ok">読み取る</button><button type="button" class="line" value="">やめる</button></div>`;
      d.addEventListener('click', e => { const b = e.target.closest('button'); if (b) d.close(b.value); });
      d.addEventListener('close', () => { const t = d.querySelector('textarea').value; d.remove(); ok(d.returnValue === 'ok' ? t : ''); });
      document.body.appendChild(d); d.showModal();
    });
    if (text) { const r = parseSns(c, text); if (r.length < 2) toast('投稿として読み取れませんでした'); else { m.sns = r; save(); render(true); toast(r.length + '件の投稿に差し替えました'); } }
  }
  else if (a === 'sn_reset' && m) { delete m.sns; save(); render(true); toast('自動の投稿に戻しました'); }
  return true;
}
