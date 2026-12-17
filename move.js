'use strict';
/* 監督のクラブ移籍。今のクラブの記録は c.former にしまい、同じキャリアのまま新しいクラブで続ける。app.js より先に読み込む */
const STINT = ['mode', 'country', 'club', 'replaced', 'color', 'emblem', 'joinDivision', 'divisions', 'past', 'players', 'matches', 'transfers', 'table', 'best', 'diary', 'newsEdit', 'since', 'season', 'midway', 'resume'];
let HC = null; // クラブ史で見ている過去のクラブ（null は今のクラブ）

const pickStint = x => JSON.parse(JSON.stringify(Object.fromEntries(STINT.filter(k => x[k] !== undefined).map(k => [k, x[k]]))));
/* 過去のクラブを、今のキャリアと同じ形にして見せる */
const stintView = (c, i) => ({ ...c, table: null, best: {}, diary: [], newsEdit: {}, midway: false, ...c.former[i], former: [], national: [], mgrAdj: null, ended: true });
const firstSeason = c => c.since || 1;

/* 移る先の国の顔ぶれ。今の国なら今のまま、前にいた国ならその時のまま */
function moveBase(c, country) {
  if (country === c.country) return c.divisions;
  const old = [...(c.former || [])].reverse().find(x => x.country === country);
  return old ? old.divisions : L.clubs[c.ver][country];
}
function startMove(c) {
  F = { ...newForm(), move: true, ver: c.ver, country: c.country, join: Math.max(0, divIndex(c, c.club)), color: c.color, currency: c.currency, manager: c.manager };
  go('new');
}
function moveClub() {
  const c = active(), f = F, own = f.mode === 'own', club = own ? f.name.trim() : f.club;
  const n = c.season, since = firstSeason(c), here = x => x.season === n;
  const played = c.matches.some(here) || c.transfers.some(here) || (c.diary || []).some(here) || c.players.some(p => p.stats[n]) || (n === since && c.players.length > 0);
  const until = played ? n : n - 1, midway = c.matches.some(here), same = f.country === c.country;
  if (until >= since) (c.former ||= []).push(pickStint({ ...c, since, season: until, resume: n }));
  let divisions = JSON.parse(JSON.stringify(moveBase(c, f.country)));
  if (own) divisions = divisions.map(d => d.map(x => x === f.club ? club : x));
  Object.assign(c, { mode: f.mode, country: f.country, club, replaced: own ? f.club : '', color: f.color, emblem: f.emblem, joinDivision: f.join, divisions, past: [], players: [], matches: [], transfers: [], table: same ? c.table : null, best: {}, diary: [], newsEdit: {}, since: n, midway });
  delete S.undo[c.id]; delete S.drafts['se:' + c.id]; delete S.drafts['m:' + c.id];
  save(); HC = null;
  if (same) { go('home'); toast(club + 'の監督になりました'); }
  else { E = { div: f.join, a: null, paste: false, text: '', picked: new Set() }; go('members'); toast('今の顔ぶれに合わせてください'); }
}
const canUndoMove = c => !!(c.former && c.former.length && c.season === c.since && c.former[c.former.length - 1].resume === c.since);
async function undoMove(c) {
  if (await ask('クラブ移籍を取り消しますか', '前のクラブに戻します。' + c.club + 'で入れた記録は消えます。', [['yes', '取り消す', 'line danger'], ['', 'やめる', 'primary']]) !== 'yes') return;
  for (const id of idsOf(c)) { delete PHOTOS[c.id + ':' + id]; await dbDel('photo:' + c.id + ':' + id); }
  const last = c.former.pop();
  delete c.since; delete c.midway;
  Object.assign(c, { best: {}, diary: [], newsEdit: {}, table: null }, last, { season: last.resume }); delete c.resume;
  delete S.drafts['se:' + c.id]; delete S.drafts['m:' + c.id];
  save(); go('home'); toast('戻しました');
}
const idsOf = x => [...(x.players || []).map(p => p.id), ...(x.matches || []).filter(m => m.photo).map(m => 'm' + m.id), ...(x.diary || []).filter(d => d.photo).map(d => 'd' + d.id)];

/* 監督の経歴（クラブごとの通算） */
function careerStints(c) { return [...(c.former || []).map((_, i) => stintView(c, i)), c]; }
function careerList(c) {
  if (!c.former || !c.former.length) return '';
  return `${sec('監督の経歴', c.former.length + 1 + 'クラブ')}<div class="list">${careerStints(c).reverse().map(x => {
    const t = autoTotals(allSeasons(x)), won = x.past.reduce((a, p) => a + p.trophies.length, 0), to = x.ended ? seasonLabel(c.ver, x.season) : '現在';
    return `<div><span><b>${esc(x.club)}</b><br><span class="mu">${seasonLabel(c.ver, firstSeason(x))} 〜 ${to}${won ? '　タイトル' + won : ''}</span></span><span class="num" style="font-size:20px;color:var(--gold)">${t.w}-${t.d}-${t.l}</span></div>`;
  }).join('')}</div>`;
}
async function moveAct(a, v, c) {
  if (a === 'mv_start') startMove(c);
  else if (a === 'mv_undo') await undoMove(c);
  else if (a === 'hs_club') {
    const list = careerStints(c), now = list.length - 1;
    const r = await wheel({ title: 'クラブ', options: () => list.map((x, i) => [i, x.club + (i === now ? '（今）' : '')]).reverse(), value: HC == null ? now : HC });
    if (r !== undefined) { HC = r === now ? null : r; render(); }
  }
  else return false;
  return true;
}
