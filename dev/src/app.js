'use strict';
/* Gaffer's Book  キャリア・保存・バックアップ（選手は players.js、記録は season.js） */
const VERSION = '2.2.0';
const L = window.LEAGUES;
const COUNTRIES = { eng: 'イングランド', ger: 'ドイツ', esp: 'スペイン' };
const CUPS = { eng: ['FAカップ', 'EFLカップ'], ger: ['DFBポカール'], esp: ['コパ・デル・レイ'] };
const EUROPE = ['チャンピオンズリーグ', 'ヨーロッパリーグ', 'カンファレンスリーグ'];
const COLORS = [['赤', '#c8202f'], ['青', '#1f5fbf'], ['緑', '#177a4b'], ['紫', '#6b3fa0'], ['橙', '#c2621a'], ['黒', '#3a3f4a']];
const CURRENCIES = ['€', '£', '¥'];
/* ゲームや順位表の表記ゆれ */
const ALIAS = {
  'Manchester United': ['Man Utd', 'Man United'], 'Manchester City': ['Man City'], 'Tottenham Hotspur': ['Spurs', 'Tottenham'],
  'Wolverhampton Wanderers': ['Wolves'], 'Nottingham Forest': ["Nott'm Forest", 'Nottm Forest'], 'Brighton & Hove Albion': ['Brighton'],
  'Newcastle United': ['Newcastle'], 'West Ham United': ['West Ham'], 'West Bromwich Albion': ['West Brom'], 'Queens Park Rangers': ['QPR'],
  'Sheffield United': ['Sheff Utd'], 'Sheffield Wednesday': ['Sheff Wed'], 'Preston North End': ['Preston'], 'Milton Keynes Dons': ['MK Dons'],
  'Bayern München': ['Bayern Munich', 'FC Bayern'], 'Borussia Mönchengladbach': ["M'gladbach", 'Gladbach'], 'Borussia Dortmund': ['Dortmund', 'BVB'],
  'Bayer Leverkusen': ['Leverkusen'], 'Eintracht Frankfurt': ['Frankfurt'], 'Atlético de Madrid': ['Atletico Madrid', 'Atlético Madrid'],
  'Athletic Club': ['Athletic Bilbao'], 'Deportivo La Coruña': ['Deportivo'], 'Real Betis': ['Betis']
};

/* ---------- storage ---------- */
const KEY = 'state';
let memOnly = false;
function idb() {
  return new Promise((ok, ng) => {
    const r = indexedDB.open('gaffers-book', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ng(r.error);
  });
}
async function dbGet(k) {
  try {
    const d = await idb();
    return await new Promise((ok, ng) => { const r = d.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => ok(r.result); r.onerror = () => ng(r.error); });
  } catch (e) {
    try { const s = localStorage.getItem('gb-' + k); return s ? JSON.parse(s) : undefined; } catch (_) { memOnly = true; return undefined; }
  }
}
async function dbSet(k, v) {
  try {
    const d = await idb();
    await new Promise((ok, ng) => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = ok; t.onerror = t.onabort = () => ng(t.error); });
  } catch (e) { localStorage.setItem('gb-' + k, JSON.stringify(v)); }
}
async function dbDel(k) {
  try {
    const d = await idb();
    await new Promise((ok, ng) => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').delete(k); t.oncomplete = ok; t.onerror = t.onabort = () => ng(t.error); });
  } catch (e) { try { localStorage.removeItem('gb-' + k); } catch (_) { } }
}
const blank = () => ({ app: 'gaffers-book', schema: 3, undo: {}, drafts: {}, nations: [...NATIONS], careers: [], activeId: null, theme: 'auto', lastBackup: 0, changedAt: 0 });
let S = blank();
let writing = Promise.resolve();
function save(changed = true) {
  if (changed) S.changedAt = Date.now();
  const snap = JSON.parse(JSON.stringify(S));
  writing = writing.then(() => dbSet(KEY, snap)).catch(() => toast('保存できませんでした。バックアップを書き出してください'));
  if (changed) ghSchedule();
  return writing;
}

/* ---------- helpers ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = s => document.querySelector(s);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const startYear = ver => ver === 'FC27' ? 2026 : 2025;
const seasonLabel = (ver, n) => { const y = startYear(ver) + n - 1; return y + '-' + String((y + 1) % 100).padStart(2, '0'); };
const active = () => S.careers.find(c => c.id === S.activeId) || null;
const divIndex = (c, name) => c.divisions.findIndex(d => d.includes(name));
const divName = (c, i) => L.divisionNames[c.country][i] || '';
const initials = n => (n.match(/[A-Za-zÀ-ÿ]+/g) || [n]).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const badge = c => `<span class="badge" style="--c:${esc(c.color)}">${c.emblem ? `<img src="${esc(c.emblem)}" alt="">` : esc(initials(c.club))}</span>`;
let toastTimer;
function toast(msg) { const t = $('#toast'); t.textContent = msg; clearTimeout(toastTimer); toastTimer = setTimeout(() => t.textContent = '', 3200); }
/* choices: [[value,label,class]] */
function ask(title, body, choices) {
  return new Promise(ok => {
    const d = document.createElement('dialog');
    d.innerHTML = `<div style="display:flex;flex-direction:column;gap:10px"><h3>${esc(title)}</h3><p>${esc(body)}</p>${choices.map(([v, l, cls]) => `<button type="button" class="${cls || 'line'}" value="${esc(v)}">${esc(l)}</button>`).join('')}</div>`;
    d.addEventListener('click', e => { const b = e.target.closest('button'); if (b) d.close(b.value); });
    d.addEventListener('close', () => { d.remove(); ok(d.returnValue); });
    document.body.appendChild(d); d.showModal();
  });
}
const seg = (act, list, cur) => `<div class="seg">${list.map(([v, l]) => `<button type="button" data-act="${act}" data-v="${esc(v)}" aria-pressed="${String(v) === String(cur)}">${esc(l)}</button>`).join('')}</div>`;
const sec = (t, r = '') => `<div class="sec"><h2>${esc(t)}</h2><span class="mu">${esc(r)}</span></div>`;
const hero = (img, en, ja, back) => `<header class="pagehead">${back ? `<button class="back" data-act="go" data-v="${back}">‹ 戻る</button>` : ''}<div><div class="eyebrow">${en}</div><h1>${esc(ja)}</h1></div></header>`;
function shrink(file, size) {
  return new Promise((ok, ng) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const k = Math.min(1, size / Math.max(im.width, im.height)), cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(im.width * k)); cv.height = Math.max(1, Math.round(im.height * k));
      cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url); ok(cv.toDataURL('image/jpeg', .85));
    };
    im.onerror = () => { URL.revokeObjectURL(url); ng(new Error('image')); };
    im.src = url;
  });
}

/* ---------- view state ---------- */
let V = 'list';
let F = null;   // new career form
let E = null;   // members editor
let P = null;   // past season form

const newForm = () => ({ ver: 'FC26', mode: 'real', country: 'eng', join: 0, club: null, name: '', manager: '', color: '#c8202f', currency: '€', emblem: '', from: 'start', season: 2 });

/* ---------- screens ---------- */
function vList() {
  const cs = S.careers;
  return `<main>${hero('head-list', "GAFFER'S BOOK", 'キャリア')}
  ${cs.length ? cs.map(c => `<button class="career" data-act="open" data-v="${esc(c.id)}">${badge(c)}<span><b>${esc(c.club)}</b><span class="mu">${esc(c.ver)}　${seasonLabel(c.ver, c.season)}　${esc(divName(c, divIndex(c, c.club)))}</span></span></button>`).join('')
    : `<p>監督キャリアの記録帳です。まずはキャリアを1つ作ります。</p>`}
  <button class="primary" data-act="new">＋ 新しいキャリア</button>
  ${cs.length ? `<button class="line" data-act="go" data-v="settings">${window.TRIAL ? '設定' : 'バックアップと設定'}</button>` : window.TRIAL ? '' : '<label class="line">バックアップから読み込む<input type="file" accept=".json,application/json" data-ch="import" hidden></label>'}
  ${installHint()}
  </main>`;
}
function installHint() {
  if (window.TRIAL) return `<div class="box hi"><b>これは試し版です。</b><p class="mu">本番の記録は入れないでください。保存が消えることがあります。</p></div>`;
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  return standalone ? '' : `<div class="box"><b>ホーム画面に追加して使います</b><p class="mu">Safariの共有ボタン →「ホーム画面に追加」。Safariとホーム画面のアプリは保存場所が別なので、記録は追加した後のアプリで始めてください。</p></div>`;
}

function vNew() {
  const f = F, names = L.divisionNames[f.country], base = f.move ? moveBase(active(), f.country) : L.clubs[f.ver][f.country], own = f.mode === 'own';
  const list = base[f.join].filter(x => !f.move || x !== active().club);
  const nm = f.name.trim();
  const taken = own && base.flat().some(x => x.toLowerCase() === nm.toLowerCase());
  const ready = !!f.club && (!own || (!!nm && !taken));
  const why = !f.club ? (own ? '入れ替えるクラブを選んでください' : 'クラブを選んでください') : !nm ? 'クラブ名を入力してください' : '同じ名前のクラブがあります';
  return `<main>${f.move ? hero('head-new', 'NEW CHALLENGE', '別のクラブへ移る', 'home') : hero('head-new', 'NEW CAREER', '新しいキャリア', 'list')}
  ${f.move ? `<div class="box"><p class="mu">${esc(active().club)}の記録はそのまま残り、同じキャリアの続きになります。</p></div>` : seg('ver', [['FC26', 'FC26（2025-26〜）'], ['FC27', 'FC27（2026-27〜）']], f.ver)}
  ${seg('mode', [['real', '実在のクラブ'], ['own', '架空のクラブ']], f.mode)}
  ${seg('country', Object.entries(COUNTRIES), f.country)}
  ${sec(own ? '① 加入ディビジョン' : 'ディビジョン')}
  ${seg('join', names.map((n, i) => [i, n.replace('LALIGA ', '').replace('EA SPORTS', '1部').replace('HYPERMOTION', '2部')]), f.join)}
  ${sec(own ? '② 入れ替えるクラブ' : 'クラブを選ぶ', names[f.join] + '　' + list.length + 'クラブ')}
  ${own && f.club ? `<div class="box hi row"><b>${esc(f.club)}</b><button class="line" data-act="unpick">選び直す</button></div>`
    : `<div class="grid">${list.map(n => `<button class="club" data-act="club" data-v="${esc(n)}" aria-pressed="${n === f.club}">${esc(n)}</button>`).join('')}</div>`}
  ${own && f.club ? `${sec('③ クラブ名')}<input class="field" data-in="name" maxlength="40" value="${esc(f.name)}" placeholder="新しいクラブの名前" aria-label="クラブ名"><p class="mu" style="color:var(--warn)">「${esc(f.club)}」は所属選手ごとこのキャリアから消えます。</p>` : ''}
  ${f.club ? `${sec(f.move ? '見た目' : '監督と見た目')}
    ${f.move ? '' : `<input class="field" data-in="manager" maxlength="30" value="${esc(f.manager)}" placeholder="監督名（あとで入力も可）" aria-label="監督名">`}
    <div class="sw">${COLORS.map(([n, v]) => `<button data-act="color" data-v="${v}" style="--c:${v}" aria-label="${n}" aria-pressed="${f.color === v}"></button>`).join('')}</div>
    ${f.move ? '' : seg('currency', CURRENCIES.map(x => [x, x]), f.currency)}
    <label class="line">${f.emblem ? 'エンブレムを変える' : 'エンブレムの写真を選ぶ（任意）'}<input type="file" accept="image/*" data-ch="emblem" hidden></label>
    ${f.move ? '' : `${sec('いつから記録する？')}
    ${seg('from', [['start', '最初から'], ['mid', '途中から']], f.from)}`}
    ${f.from === 'mid' ? `<div class="row"><span>今は何シーズン目？</span><select class="field" style="width:auto" data-ch="season" aria-label="何シーズン目">${Array.from({ length: 20 }, (_, i) => i + 1).map(n => `<option value="${n}" ${n === f.season ? 'selected' : ''}>${n}シーズン目（${seasonLabel(f.ver, n)}）</option>`).join('')}</select></div>
    <p class="mu">次の画面で、今の各ディビジョンの顔ぶれを合わせます。過去の成績は「クラブ史」から後で足せます。</p>` : ''}` : ''}
  <button class="primary" id="create" data-act="create" ${ready ? '' : 'disabled'}>${ready ? (f.move ? 'このクラブへ移る' : 'このクラブで始める') : why}</button>
  </main>`;
}

function vMembers(c) {
  const i = E.div, names = L.divisionNames[c.country], size = c.divisions[i].length;
  let body;
  if (E.paste) {
    const n = E.picked.size;
    body = `<p>順位表の写真を開き、文字を長押しして全部コピー →下に貼り付けます。見つかったクラブに印が付くので、足りない所はタップします。</p>
    <textarea class="field" data-in="text" placeholder="ここに貼り付け" aria-label="順位表の文字">${esc(E.text)}</textarea>
    <button class="line gold" data-act="scan">クラブを探す</button>
    ${sec(names[i] + 'に入るクラブ', n + ' / ' + size)}
    <div class="grid">${c.divisions.flat().sort((a, b) => (E.picked.has(b) - E.picked.has(a)) || a.localeCompare(b)).map(x => `<button class="club" data-act="pick" data-v="${esc(x)}" aria-pressed="${E.picked.has(x)}">${esc(x)}<br><span class="mu">今は${esc(names[divIndex(c, x)])}</span></button>`).join('')}</div>
    <button class="primary" data-act="apply" ${n === size ? '' : 'disabled'}>${n === size ? 'この顔ぶれにする' : size + 'クラブちょうどにしてください'}</button>
    <button class="line" data-act="paste">やめる</button>`;
  } else if (E.a) {
    body = `<div class="box hi"><b>${esc(E.a)}</b> と入れ替えるクラブを選んでください。</div>
    ${names.map((nm, k) => k === i ? '' : `${sec(nm)}<div class="grid">${c.divisions[k].map(x => `<button class="club" data-act="swapb" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>`).join('')}
    <button class="line" data-act="swapa" data-v="">やめる</button>`;
  } else {
    body = `<p>ゲームと違うクラブをタップすると、別のディビジョンのクラブと入れ替えられます。数はずれません。</p>
    <button class="line gold" data-act="paste">順位表の文字を貼り付けて合わせる</button>
    <div class="grid">${c.divisions[i].map(x => `<button class="club" data-act="swapa" data-v="${esc(x)}" aria-pressed="${x === c.club}">${esc(x)}</button>`).join('')}</div>
    <button class="primary" data-act="go" data-v="home">この内容でよい</button>`;
  }
  return `<main>${hero('head-home', seasonLabel(c.ver, c.season), '今の顔ぶれ', 'home')}
  ${E.a || E.paste ? '' : seg('ediv', names.map((n, k) => [k, n.replace('LALIGA ', '').replace('EA SPORTS', '1部').replace('HYPERMOTION', '2部')]), i)}
  ${body}</main>`;
}

function vSettings(c) {
  const last = S.lastBackup ? new Date(S.lastBackup).toLocaleString('ja-JP') : 'まだありません';
  return `<main>${hero('head-list', 'SETTINGS', '設定', c ? 'home' : 'list')}
  ${window.TRIAL ? '<div class="box">バックアップは本番版で使えます。</div>' : `${sec('バックアップ', '前回：' + last)}
  <button class="primary" data-act="export">ファイルに書き出す</button>
  <label class="line">ファイルから読み込む<input type="file" accept=".json,application/json" data-ch="import" hidden></label>`}
  ${ghSection()}
  ${sec('見た目')}${seg('theme', [['auto', '端末に合わせる'], ['dark', 'ダーク'], ['light', 'ライト']], S.theme)}
  ${c ? `${sec('このキャリア', c.club)}
    <input class="field" data-cin="manager" maxlength="30" value="${esc(c.manager)}" placeholder="監督名" aria-label="監督名">
    <div class="sw">${COLORS.map(([n, v]) => `<button data-act="ccolor" data-v="${v}" style="--c:${v}" aria-label="${n}" aria-pressed="${c.color === v}"></button>`).join('')}</div>
    ${seg('ccurrency', CURRENCIES.map(x => [x, x]), c.currency)}
    <label class="line">エンブレムの写真を選ぶ<input type="file" accept="image/*" data-ch="cemblem" hidden></label>
    ${canUndoMove(c) ? '<button class="line" data-act="mv_undo">直前のクラブ移籍を取り消す</button>' : ''}
    ${S.undo[c.id] && S.undo[c.id].season === c.season - 1 ? '<button class="line" data-act="unseason">直前のシーズン終了を取り消す</button>' : ''}
    <button class="line danger" data-act="delete">このキャリアを削除</button>` : ''}
  <p class="mu">Gaffer's Book ${VERSION}${memOnly ? '　この環境では保存できません' : ''}</p></main>`;
}

const SV = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON = {
  home: SV('<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),
  cal: SV('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  ppl: SV('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14c3 0 4.5 2 5 5"/>'),
  cup: SV('<path d="M8 4h8v6a4 4 0 01-8 0z"/><path d="M8 6H4v2a4 4 0 004 4M16 6h4v2a4 4 0 01-4 4M12 14v4M8 20h8"/>'),
  news: SV('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/>'),
  chat: SV('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 10h8M8 13h5"/>'),
  gear: SV('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>')
};
const TABS = [['home', 'ホーム', 'home'], ['matches', '試合', 'cal'], ['players', '選手', 'ppl'], ['history', '成績', 'cup'], ['news', 'ニュース', 'news'], ['social', 'SNS', 'chat']];
const lum = h => { const n = parseInt(h.slice(1), 16), f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(n >> 16) + .7152 * f(n >> 8 & 255) + .0722 * f(n & 255); };
function render(keep) {
  const c = active(), y = window.scrollY, root = document.documentElement;
  root.dataset.theme = S.theme === 'auto' ? (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : S.theme;
  const col = c && /^#[0-9a-f]{6}$/i.test(c.color) ? c.color : '#7a1a33', dark = lum(col) < .45;
  root.style.setProperty('--club', col);
  root.style.setProperty('--onclub', dark ? '#fff' : '#161616');
  root.style.setProperty('--btnink', dark ? '#fff' : '#161616');
  if (!c && !['list', 'new', 'settings'].includes(V)) V = 'list';
  const html = V === 'new' ? vNew() : V === 'home' ? vHome(c) : V === 'members' ? vMembers(c) : V === 'history' ? vHistory(c)
    : V === 'settings' ? vSettings(c) : V === 'players' ? vPlayers(c) : VIEWS[V] ? VIEWS[V](c)
    : V === 'matches' ? vMatches(c) : V === 'transfers' ? vTransfers(c) : vList();
  const on = c && !['list', 'new'].includes(V);
  const top = on ? `<header class="top"><div><button class="brand" data-act="go" data-v="home">${badge(c)}<span>${esc(c.club)}</span></button><button class="gear" data-act="go" data-v="settings" aria-label="設定">${ICON.gear}</button></div></header>` : '';
  const nav = on ? `<nav>${TABS.map(([v, l, ic]) => `<button data-act="go" data-v="${v}" ${V === v || TAB_OF[V] === v ? 'aria-current="page"' : ''}>${ICON[ic]}<span>${l}</span></button>`).join('')}</nav>` : '';
  $('#app').innerHTML = top + html + nav;
  window.scrollTo(0, keep ? y : 0);
}
function go(v) {
  if (V === 'send' && v !== 'send' && SE && SE.step === 2 && active()) { applyStats(active()); save(); } // 途中の選手の成績も残す
  V = v; if (v !== 'history') { P = null; HC = null; } if (v !== 'table') { TE = null; TP = null; } render(); }
const VIEWS = { player: vPlayer, pform: vPlayerForm, pstats: vStats, bulk: vBulk, mform: vMatchForm, tform: vTransferForm, table: vTable, send: vSeasonEnd, import: vImport, quick: vQuick, news: vNews, article: vArticle, diary: vDiary, cards: vCards, best: vBest, compare: vCompare, national: vNational, nform: vNationalForm, social: vSocial };
const TAB_OF = { player: 'players', pform: 'players', pstats: 'players', bulk: 'players', transfers: 'players', tform: 'players', mform: 'matches', quick: 'matches', table: 'history', send: 'home', import: 'home', members: 'home', article: 'news', diary: 'news', cards: 'history', best: 'history', compare: 'history', national: 'history', nform: 'history', settings: 'home' };

/* ---------- career ---------- */
function createCareer() {
  if (F.move) return moveClub();
  const f = F, own = f.mode === 'own', club = own ? f.name.trim() : f.club;
  const divisions = JSON.parse(JSON.stringify(L.clubs[f.ver][f.country]));
  if (own) divisions[f.join] = divisions[f.join].map(n => n === f.club ? club : n);
  const c = { id: uid(), ver: f.ver, mode: f.mode, country: f.country, club, replaced: own ? f.club : '', manager: f.manager.trim(), color: f.color, currency: f.currency, emblem: f.emblem, season: f.from === 'mid' ? f.season : 1, joinDivision: f.join, divisions, past: [], players: [], matches: [], transfers: [], table: null, extraClubs: [], extraComps: [], extraTitles: [], createdAt: Date.now() };
  S.careers.push(c); S.activeId = c.id; save();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if (f.from === 'mid') { E = { div: f.join, a: null, paste: false, text: '', picked: new Set() }; go('members'); toast('今の顔ぶれに合わせてください'); }
  else { go('home'); toast('作成しました'); }
}
const norm = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/* 貼り付けた文字からクラブ名を探す。長い名前から先に取り、同じ所を二重に数えない */
function findClubs(text, clubs) {
  const ja = takeJa(text, clubs);
  let hay = ' ' + norm(ja.rest) + ' ';
  const keys = clubs.flatMap(n => [n, ...(ALIAS[n] || []), n.replace(/^(1\. FC|FC|SC|SV|TSG|TSV|VfB|VfL|SSV) /, '')].map(a => [norm(a), n]))
    .filter(k => k[0]).sort((a, b) => b[0].length - a[0].length);
  const found = ja.found;
  for (const [k, n] of keys) {
    const needle = ' ' + k + ' ';
    if (hay.includes(needle)) { found.add(n); hay = hay.split(needle).join(' | '); }
  }
  return found;
}
function applyMembers(c, i, picked) {
  const out = c.divisions[i].filter(x => !picked.has(x)), inn = [...picked].filter(x => !c.divisions[i].includes(x));
  inn.forEach((x, k) => swapClubs(c, out[k], x));
}
function swapClubs(c, a, b) {
  const i = divIndex(c, a), j = divIndex(c, b);
  if (i < 0 || j < 0 || i === j) return;
  c.divisions[i][c.divisions[i].indexOf(a)] = b;
  c.divisions[j][c.divisions[j].indexOf(b)] = a;
  c.divisions[i].sort((x, y) => x.localeCompare(y)); c.divisions[j].sort((x, y) => x.localeCompare(y));
}

/* ---------- backup ---------- */
async function exportBackup() {
  await writing;
  const now = new Date(), p = n => String(n).padStart(2, '0');
  const name = `gaffers-book-${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}.json`;
  const blob = new Blob([JSON.stringify({ ...S, drafts: {}, undo: {}, photos: PHOTOS, lastBackup: Date.now() })], { type: 'application/json' });
  const file = new File([blob], name, { type: 'application/json' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file] });
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  } catch (e) { if (e.name !== 'AbortError') toast('書き出せませんでした'); return; }
  S.lastBackup = Date.now(); S.changedAt = Math.min(S.changedAt, S.lastBackup); save(false); render(true); toast('バックアップを書き出しました');
}
/* 読み込んだファイルは信用せず、形を確かめて作り直す */
function clean(c) {
  if (!c || !L.clubs[c.ver] || !L.clubs[c.ver][c.country] || typeof c.club !== 'string') return null;
  const base = L.clubs[c.ver][c.country];
  const okDiv = Array.isArray(c.divisions) && c.divisions.length === base.length && c.divisions.every((d, i) => Array.isArray(d) && d.length === base[i].length && d.every(x => typeof x === 'string'));
  if (!okDiv || !c.divisions.flat().includes(c.club)) return null;
  const int = (v, lo, hi, d) => Number.isInteger(v) && v >= lo && v <= hi ? v : d;
  const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  const season = int(c.season, 1, 60, 1);
  return {
    id: /^[a-z0-9]{6,30}$/.test(c.id) ? c.id : uid(), ver: c.ver, mode: c.mode === 'own' ? 'own' : 'real', country: c.country, club: str(c.club, 40), replaced: str(c.replaced, 60),
    manager: str(c.manager, 30), color: COLORS.some(x => x[1] === c.color) ? c.color : '#c8202f', currency: CURRENCIES.includes(c.currency) ? c.currency : '€',
    emblem: typeof c.emblem === 'string' && /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(c.emblem) ? c.emblem : '',
    season, joinDivision: int(c.joinDivision, 0, base.length - 1, 0), divisions: c.divisions.map(d => d.map(x => x.slice(0, 60))),
    past: (Array.isArray(c.past) ? c.past : []).filter(p => p && int(p.n, 1, 60, 0)).map(p => cleanPast(p, base.length)),
    ...cleanSeason(c), ...cleanStory(c), ...cleanFinish(c), extraTitles: (Array.isArray(c.extraTitles) ? c.extraTitles : []).slice(0, 30).map(x => str(x, 40)).filter(Boolean),
    players: cleanPlayers(c.players),
    since: int(c.since, 1, 60, 1), midway: !!c.midway,
    former: (Array.isArray(c.former) ? c.former : []).slice(0, 30).map(f => {
      if (!f || typeof f !== 'object') return null;
      const x = clean({ ...c, table: null, best: {}, diary: [], newsEdit: {}, ...f, former: [], national: [] });
      return x && { ...pickStint(x), since: int(f.since, 1, 60, 1), resume: int(f.resume, 1, 60, 1) };
    }).filter(Boolean),
    createdAt: int(c.createdAt, 0, 1e14, Date.now())
  };
}
async function importBackup(file) {
  let data;
  try { if (file.size > 200e6) throw 0; data = JSON.parse(await file.text()); if (data.app !== 'gaffers-book' || !Array.isArray(data.careers)) throw 0; }
  catch (e) { toast('Gaffer\'s Book のバックアップではありません'); return; }
  const list = data.careers.map(clean).filter(Boolean);
  if (!list.length) { toast('読み込めるキャリアがありません'); return; }
  const same = list.filter(c => S.careers.some(x => x.id === c.id));
  let how = 'add';
  if (same.length) {
    how = await ask('同じキャリアがあります', same.map(c => c.club).join('、') + ' はこの端末にもあります。', [['over', 'ファイルの内容で上書き', 'line danger'], ['copy', '別のキャリアとして追加'], ['', 'やめる']]);
    if (!how) return;
  }
  await dbSet('before-import', JSON.parse(JSON.stringify(S))).catch(() => {});
  const photos = data.photos && typeof data.photos === 'object' ? data.photos : {};
  if (Array.isArray(data.nations)) S.nations = [...new Set([...S.nations, ...data.nations.filter(x => typeof x === 'string').map(x => x.slice(0, 20))])].slice(0, 200);
  let first = '';
  for (const c of list) {
    const from = c.id, k = S.careers.findIndex(x => x.id === c.id);
    if (k < 0) S.careers.push(c);
    else if (how === 'over') { await dropPhotos(S.careers[k]); S.careers[k] = c; }
    else { c.id = uid(); S.careers.push(c); }
    first = first || c.id;
    for (const id of photoIds(c)) {
      const u = photos[from + ':' + id], key = c.id + ':' + id;
      if (typeof u === 'string' && /^data:image\/(jpeg|png);base64,[A-Za-z0-9+\/=]+$/.test(u)) { PHOTOS[key] = u; await dbSet('photo:' + key, u).catch(() => toast('写真の一部を保存できませんでした')); }
    }
    delete S.undo[c.id];
  }
  S.activeId = first; await save(); V = 'list'; render(); toast(list.length + '件のキャリアを読み込みました');
}

const photoIds = c => [c, ...(c.former || [])].flatMap(idsOf);
async function dropPhotos(c) {
  for (const id of photoIds(c)) { delete PHOTOS[c.id + ':' + id]; await dbDel('photo:' + c.id + ':' + id); }
}

/* ---------- events ---------- */
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, v = b.dataset.v, c = active();
  if (a === 'go') return go(v);
  if (a === 'new') { F = newForm(); return go('new'); }
  if (a === 'open') { S.activeId = v; save(false); return go('home'); }
  if (a === 'export') return exportBackup();
  if (a === 'theme') { S.theme = v; save(false); return render(true); }
  if (V === 'new') {
    if (a === 'create') return createCareer();
    if (a === 'ver') Object.assign(F, { ver: v, club: null });
    else if (a === 'mode') Object.assign(F, { mode: v, club: null });
    else if (a === 'country') Object.assign(F, { country: v, join: 0, club: null });
    else if (a === 'join') Object.assign(F, { join: +v, club: null });
    else if (a === 'club') F.club = v;
    else if (a === 'unpick') F.club = null;
    else F[a] = v;
    return render(true);
  }
  if (c && await playerAct(a, v, c)) return;
  if (c && await lineupAct(a, v, c)) return;
  if (c && await socialAct(a, v, c)) return;
  if (c && await seasonAct(a, v, c)) return;
  if (c && await toolAct(a, v, c)) return;
  if (c && await historyAct(a, v, c)) return;
  if (c && await finishAct(a, v, c)) return;
  if (c && await moveAct(a, v, c)) return;
  if (await syncAct(a)) return;
  if (a === 'unseason') {
    if (await ask('シーズン終了を取り消しますか', 'シーズンを終える前の状態に戻します。その後に入れた記録は消えます。', [['yes', '取り消す', 'line danger'], ['', 'やめる', 'primary']]) !== 'yes') return;
    S.careers[S.careers.findIndex(x => x.id === c.id)] = S.undo[c.id]; delete S.undo[c.id]; save(); go('home'); return toast('戻しました');
  }
  if (a === 'members') { E = { div: divIndex(c, c.club), a: null, paste: false, text: '', picked: new Set() }; return go('members'); }
  if (a === 'ediv') { E.div = +v; return render(true); }
  if (a === 'swapa') { E.a = v || null; return render(); }
  if (a === 'swapb') { swapClubs(c, E.a, v); toast(E.a + ' と ' + v + ' を入れ替えました'); E.a = null; save(); return render(); }
  if (a === 'paste') { E.paste = !E.paste; E.text = ''; E.picked = new Set(); return render(); }
  if (a === 'scan') { E.picked = findClubs(E.text, c.divisions.flat()); render(true); return toast(E.picked.size ? E.picked.size + 'クラブ見つかりました' : 'クラブ名が見つかりません'); }
  if (a === 'pick') { E.picked.has(v) ? E.picked.delete(v) : E.picked.add(v); return render(true); }
  if (a === 'apply') { applyMembers(c, E.div, E.picked); E.paste = false; save(); render(); return toast('顔ぶれを直しました'); }
  if (a === 'pedit') { const n = +v, p = c.past.find(x => x.n === n); P = p ? JSON.parse(JSON.stringify(p)) : { n, division: n === 1 ? c.joinDivision : divIndex(c, c.club), position: 0, trophies: [], note: '' }; return render(); }
  if (a === 'pdiv') { P.division = +v; P.position = 0; P.trophies = P.trophies.filter(t => trophyChoices(c, P.division).includes(t)); return render(true); }
  if (a === 'trophy') { const k = P.trophies.indexOf(v); k < 0 ? P.trophies.push(v) : P.trophies.splice(k, 1); return render(true); }
  if (a === 'psave') { c.past = c.past.filter(x => x.n !== P.n).concat(P).sort((x, y) => x.n - y.n); P = null; save(); render(); return toast('保存しました'); }
  if (a === 'pcancel') { P = null; return render(); }
  if (a === 'pdel') { if (await ask('記録を消しますか', seasonLabel(c.ver, P.n) + ' の成績を消します。', [['yes', '消す', 'line danger'], ['', 'やめる']]) !== 'yes') return; c.past = c.past.filter(x => x.n !== P.n); P = null; save(); return render(); }
  if (a === 'ccolor') { c.color = v; save(); return render(true); }
  if (a === 'ccurrency') { c.currency = v; save(); return render(true); }
  if (a === 'delete') {
    if (await ask('キャリアを削除しますか', c.club + ' の記録をこの端末から消します。元に戻せません。残したい場合は先にバックアップを書き出してください。', [['yes', '削除する', 'line danger'], ['', 'やめる', 'primary']]) !== 'yes') return;
    await dropPhotos(c); delete S.drafts[c.id]; delete S.drafts['m:' + c.id]; delete S.drafts['se:' + c.id]; delete S.undo[c.id];
    S.careers = S.careers.filter(x => x.id !== c.id); S.activeId = null; save(); V = 'list'; render(); return toast('削除しました');
  }
});
document.addEventListener('input', e => {
  const t = e.target, c = active();
  if (t.dataset.cin) { c[t.dataset.cin] = t.value; save(); return; }
  const k = t.dataset.in; if (!k) return;
  if (V === 'import') { IM[k] = t.value; return; }
  if (V === 'diary') { DF[k] = t.value; return; }
  if (V === 'nform') { NT[k] = t.value; return; }
  if (seasonInput(t, c)) return;
  if (V === 'bulk') BK[k] = t.value;
  else if (V === 'pform') {
    PF[k] = t.value; draft(c);
    const o = $('#psubmit'); o.disabled = !canSave(); o.textContent = saveLabel();
  }
  else if (V === 'members') E[k] = t.value;
  else if (V === 'history') P[k] = t.value;
  else {
    F[k] = t.value;
    if (k === 'name') { /* 入力中は画面を作り直さず、ボタンだけ直す */
      const tmp = document.createElement('div'); tmp.innerHTML = vNew(); const n = tmp.querySelector('#create'), o = $('#create'); o.disabled = n.disabled; o.textContent = n.textContent;
    }
  }
});
document.addEventListener('change', async e => {
  const t = e.target, k = t.dataset.ch; if (!k) return;
  const c = active();
  if (k === 'season') { F.season = +t.value; return render(true); }
  if (k === 'fs_season') { SEL.season = +t.value; SEL.comp = 'all'; return render(true); }
  if (k === 'sn_match') { SNM = t.value; return render(true); }
  if (k === 'fs_comp') { SEL.comp = t.value; return render(true); }
  if (k === 'pos') { P.position = +t.value; return; }
  if (k === 'sseason') { SF = statsForm(c, player(c, PID), +t.value); return render(true); }
  if (k === 'posy') { player(c, PID).posY = +t.value; save(); return render(true); }
  if (k === 'pphotos') { const c = active(); await bulkPhotos(c, [...t.files]); t.value = ''; return; }
  const file = t.files && t.files[0]; if (!file) return;
  if (k === 'import') { await importBackup(file); t.value = ''; return; }
  try {
    if (k === 'dphoto') { DF.photoData = await shrink(file, 1200); return render(true); }
    if (k === 'mphoto') { MF.photoData = await shrink(file, 1200); return render(true); }
    if (k === 'pphoto') {
      const p = player(c, PID), u = await shrink(file, 1000);
      try { await dbSet('photo:' + phKey(c, p), u); } catch (_) { toast('写真を保存できませんでした'); return; }
      PHOTOS[phKey(c, p)] = u; p.posY = 25; save(); return render(true);
    }
    const url = await shrink(file, 256);
    if (k === 'emblem') F.emblem = url; else { c.emblem = url; save(); }
    render(true);
  } catch (_) { toast('この写真は読み込めませんでした'); }
});

(async function start() {
  const saved = await dbGet(KEY);
  if (saved && saved.app === 'gaffers-book') S = Object.assign(blank(), saved);
  for (const c of S.careers) {
    c.players = c.players || [];
    for (const k of ['matches', 'transfers', 'extraClubs', 'extraComps', 'extraTitles']) c[k] = c[k] || [];
    for (const id of photoIds(c)) { const u = await dbGet('photo:' + c.id + ':' + id); if (u) PHOTOS[c.id + ':' + id] = u; }
  }
  V = active() ? 'home' : 'list';
  render();
  await ghStart();
  if (!window.TRIAL && 'serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
