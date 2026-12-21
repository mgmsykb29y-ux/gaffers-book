/* ---------- 記録から読み取る：順位予想・転機の試合・1年前の今日・成長ログ ---------- */
function forecast(c) {
  const n = c.season, div = myDiv(c), clubs = c.divisions[div];
  if (!clubs || selSeason(c) !== n) return null;
  const mine = seasonMatches(c, n).filter(m => isLeague(c, m.comp)), played = mine.length, total = 2 * (clubs.length - 1);
  if (played < 3 || played >= total) return null;
  const r = record(mine), pts = r.w * 3 + r.d, proj = Math.round(pts / played * total);
  const rows = rowsOf(c), others = standings(c).filter(x => x.n !== c.club && x.p >= 3).map(x => Math.round(x.pts / x.p * total));
  const rank = others.length >= Math.floor(clubs.length / 2) ? 1 + others.filter(v => v > proj).length : null;
  return { played, total, pts, proj, rank, left: total - played };
}
function turningPoints(c, n) {
  const list = seasonMatches(c, n); if (list.length < 5) return [];
  const out = [];
  list.forEach((m, i) => {
    const res = resultOf(m)[1], prev = list.slice(0, i).map(x => resultOf(x)[1]); let why = '', score = 0;
    const tailNoWin = (() => { let k = 0; for (let j = prev.length - 1; j >= 0 && prev[j] !== 'w'; j--) k++; return k; })();
    const tailUnb = (() => { let k = 0; for (let j = prev.length - 1; j >= 0 && prev[j] !== 'l'; j--) k++; return k; })();
    if (res === 'w' && tailNoWin >= 3) { why = tailNoWin + '試合勝てなかったあとの勝利'; score = 3 + tailNoWin; }
    if (res === 'l' && tailUnb >= 4) { why = tailUnb + '試合続いた負けなしが止まった'; score = 3 + tailUnb; }
    const late = m.goals.find(g => timeKey(g.min) >= 85 && res === 'w' && m.gf - m.ga === 1);
    if (late && score < 4) { why = '終盤' + late.min + '分の決勝点'; score = 4; }
    if (res === 'w' && m.gf - m.ga >= 4) { why = why || '大勝'; score = Math.max(score, 3); }
    if (res === 'l' && m.ga - m.gf >= 4) { why = why || '大敗'; score = Math.max(score, 3); }
    if (m.special) score += 1;
    if (score >= 3) out.push({ m, why: why || '思い出の試合', score });
  });
  return out.sort((a, b) => b.score - a.score).slice(0, 2);
}
const dayNum = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
function yearAgo(c) {
  const dated = c.matches.filter(m => m.date); if (!dated.length) return null;
  const now = Math.max(...dated.map(m => dayNum(m.date))), want = now - 365;
  const hit = dated.filter(m => Math.abs(dayNum(m.date) - want) <= 7).sort((a, b) => Math.abs(dayNum(a.date) - want) - Math.abs(dayNum(b.date) - want));
  return hit.length ? hit.slice(0, 2) : null;
}
function insightBlock(c) {
  const f = forecast(c), tp = turningPoints(c, selSeason(c)), ya = yearAgo(c);
  const card = (m, tag) => `<button class="entry" data-act="mx_open" data-v="${esc(m.id)}"><span class="kick">${esc(tag)}</span><b>${m.round ? '第' + m.round + '節 ' : ''}${esc(m.opp)}　${m.gf}-${m.ga}</b><span class="mu">${esc(m.comp)}${m.date ? '　' + m.date.replace(/-/g, '.') : ''}</span></button>`;
  return `${f ? `<section class="sumcard forecast"><div><small>このペースなら</small><div class="big">勝点 ${f.proj}</div><p>残り${f.left}試合・最終${f.total}試合の見込み${f.rank ? '（' + f.rank + '位ぐらい）' : ''}</p></div></section>` : ''}
  ${tp.length ? `<h2 class="subh">転機の試合</h2>${tp.map(x => card(x.m, x.why)).join('')}` : ''}
  ${ya ? `<h2 class="subh">1年前の今日</h2>${ya.map(m => card(m, '1年前')).join('')}` : ''}`;
}
/* 成長ログ：シーズンごとのOVR・市場価値・年齢 */
function growthLog(c, p) {
  const seasons = [...new Set([...Object.keys(p.ovrs || {}), ...Object.keys(p.values)].map(Number))].sort((a, b) => b - a);
  if (!seasons.length) return '<p class="mu">OVRや市場価値を入れると、シーズンごとの成長がここに残ります。</p>';
  const ov = n => (p.ovrs || {})[n] ?? (n === c.season ? p.ovr : null), diff = (a, b) => a == null || b == null ? '' : (a - b > 0 ? ' ▲' : a - b < 0 ? ' ▼' : ' ＝') + (a - b ? Math.abs(Math.round((a - b) * 100) / 100) : '');
  return `<div class="growth"><div class="cth"><span>シーズン</span><span>OVR</span><span>市場価値</span><span>年齢</span></div>${seasons.map((n, i) => {
    const o = ov(n), po = ov(seasons[i + 1]), v = p.values[n] ?? null, pv = p.values[seasons[i + 1]] ?? null, s = pStat(c, p, n);
    const age = p.age != null ? p.age + (n - (p.ageSeason || c.season)) : null;
    return `<div class="grow"><span>${esc(seasonLabel(c.ver, n))}<small>${s.apps ? s.apps + '試合 ' + s.goals + 'G ' + s.assists + 'A' : ''}</small></span><span><b>${o ?? '―'}</b><small>${diff(o, po)}</small></span><span><b>${v != null ? money(c, v) : '―'}</b><small>${diff(v, pv)}</small></span><span>${age != null ? age + '歳' : '―'}</span></div>`;
  }).join('')}</div>`;
}
