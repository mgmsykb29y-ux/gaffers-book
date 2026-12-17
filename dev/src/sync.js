'use strict';
/* GitHubの非公開リポジトリへの自動保存。トークンはこの端末だけに置き、記録・バックアップ・GitHubには含めない。app.js より先に読み込む */
let GH = null;            // { repo, token, sha, savedAt, savedChange, photos:{key:hash}, conflict, error }
let ghTimer = null, ghBusy = false;

const ghStore = () => dbSet('gh', GH);
async function ghFetch(path, opts = {}) {
  const res = await fetch('https://api.github.com' + path, { ...opts, cache: 'no-store', headers: { Authorization: 'Bearer ' + GH.token, Accept: opts.accept || 'application/vnd.github+json', ...(opts.body ? { 'Content-Type': 'application/json' } : {}) } });
  if (res.status === 404 && !opts.body) return null;
  if (!res.ok) throw new Error(res.status === 401 ? 'トークンが無効か、期限が切れています' : res.status === 403 ? 'トークンに書き込みの権限がありません' : res.status === 409 || res.status === 422 ? 'GitHub側が更新されました。もう一度保存してください' : 'GitHubに接続できません（' + res.status + '）');
  return opts.accept ? res : res.json();
}
const filePath = p => '/repos/' + GH.repo + '/contents/' + p;
function b64(bytes) { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); }
const quickHash = s => { let h = 5381; for (let i = 0; i < s.length; i += 7) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return s.length + '-' + h.toString(36); };
const photoFile = key => 'photos/' + key.replace(/:/g, '_') + '.img';
async function putFile(path, content, sha) {
  return ghFetch(filePath(path), { method: 'PUT', body: JSON.stringify({ message: "Gaffer's Book の自動保存", content, ...(sha ? { sha } : {}) }) });
}

/* 変更があれば保存する。GitHub側が自分の知らない内容なら、上書きせずに止まる */
async function ghPush(force) {
  if (!GH || ghBusy) return false;
  if (!S.careers.length) return false;                        // 空の端末で、GitHubの記録を消さない
  if (!force && (GH.conflict || GH.savedChange === S.changedAt)) return false;
  ghBusy = true;
  try {
    await writing;
    const meta = await ghFetch(filePath('data.json'));
    if (!force && meta && meta.sha !== GH.sha) { GH.conflict = true; GH.error = 'GitHubに、この端末と違う記録があります'; await ghStore(); toast(GH.error + '。設定を開いてください'); return false; }
    const change = S.changedAt, keys = {};
    GH.photos ||= {};
    for (const c of S.careers) for (const id of photoIds(c)) {
      const key = c.id + ':' + id, u = PHOTOS[key];
      if (!u) continue;
      keys[key] = quickHash(u);
      if (GH.photos[key] === keys[key]) continue;
      const old = await ghFetch(filePath(photoFile(key)));
      await putFile(photoFile(key), u.slice(u.indexOf(',') + 1), old && old.sha);
      GH.photos[key] = keys[key]; await ghStore();
    }
    const body = JSON.stringify({ ...S, drafts: {}, undo: {}, photoKeys: Object.keys(keys) });
    const out = await putFile('data.json', b64(new TextEncoder().encode(body)), meta && meta.sha);
    Object.assign(GH, { sha: out.content.sha, savedAt: Date.now(), savedChange: change, conflict: false, error: '' });
    await ghStore();
    return true;
  } catch (e) { GH.error = e.message || '保存できませんでした'; await ghStore(); return false; }
  finally { ghBusy = false; if (V === 'settings') ghRedraw(); if (GH && !GH.error && GH.savedChange !== S.changedAt) ghSchedule(); }
}
function ghSchedule() {
  if (!GH || window.TRIAL) return;
  clearTimeout(ghTimer); ghTimer = setTimeout(() => ghPush(), window.GH_DELAY ?? 20000);
}
async function ghPull() {
  const res = await ghFetch(filePath('data.json'), { accept: 'application/vnd.github.raw+json' });
  if (!res) return toast('GitHubにはまだ記録がありません');
  const meta = await ghFetch(filePath('data.json'));
  const data = await res.json(), photos = {};
  for (const key of Array.isArray(data.photoKeys) ? data.photoKeys.slice(0, 3000) : []) {
    if (!/^[a-z0-9]+:[a-z0-9]+$/.test(key)) continue;
    const f = await ghFetch(filePath(photoFile(key)), { accept: 'application/vnd.github.raw+json' });
    if (!f) continue;
    const bytes = new Uint8Array(await f.arrayBuffer());
    photos[key] = 'data:image/' + (bytes[0] === 0x89 ? 'png' : 'jpeg') + ';base64,' + b64(bytes);
  }
  const before = JSON.stringify(S.careers);
  await importBackup(new File([JSON.stringify({ ...data, photos })], 'github.json'));
  if (JSON.stringify(S.careers) === before) return;           // 読み込みをやめた
  Object.assign(GH, { sha: meta.sha, savedChange: S.changedAt, savedAt: Date.now(), conflict: false, error: '', photos: {} });
  await ghStore();
}

function ghSection() {
  if (window.TRIAL) return '';
  if (!GH) return `${sec('GitHubに自動保存', '任意')}
  <div class="box"><p class="mu">自分の非公開（Private）リポジトリに、記録を自動で保存します。</p>
  <details><summary>準備のしかた</summary><p class="mu">1. <a href="https://github.com/new" target="_blank" rel="noopener">新しいリポジトリ</a>を Private で作る（例：gaffers-book-data。README を追加）<br>2. <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Fine-grained トークン</a>を作る。Repository access はそのリポジトリだけ、Permissions の Contents を Read and write<br>3. 下の欄に入れる。トークンは他の人に見せず、チャットにも貼らないでください</p></details></div>
  <input class="field" id="ghrepo" placeholder="ユーザー名/gaffers-book-data" aria-label="リポジトリ名" autocapitalize="off" autocorrect="off" autocomplete="off">
  <input class="field" id="ghtoken" type="password" placeholder="トークン" aria-label="トークン" autocomplete="off">
  <button class="line gold" data-act="gh_connect">接続する</button>`;
  return `${sec('GitHubに自動保存', GH.repo)}
  <div class="box ${GH.error ? 'hi' : ''}"><p>${GH.savedAt ? '最後の保存：' + new Date(GH.savedAt).toLocaleString('ja-JP') : 'まだ保存していません'}</p>${GH.error ? `<p class="warn">${esc(GH.error)}</p>` : '<p class="mu">変更すると、少しして自動で保存します。</p>'}</div>
  <div class="row two"><button class="primary" data-act="gh_save">今すぐ保存</button><button class="line" data-act="gh_pull">GitHubから復元</button></div>
  <button class="line danger" data-act="gh_off">接続を解除（トークンをこの端末から消す）</button>`;
}
const ghRedraw = () => { if (!document.querySelector('dialog[open]')) render(true); };

async function ghConnect() {
  const repo = $('#ghrepo').value.trim().replace(/^https:\/\/github\.com\//, '').replace(/\/$/, ''), token = $('#ghtoken').value.trim();
  if (!/^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/.test(repo)) return toast('「ユーザー名/リポジトリ名」の形で入れてください');
  if (!token) return toast('トークンを入れてください');
  GH = { repo, token, photos: {} };
  try {
    const info = await ghFetch('/repos/' + repo);
    if (!info) throw new Error('リポジトリが見つかりません。名前とトークンの対象を確認してください');
    if (!info.private) throw new Error('公開（Public）のリポジトリには保存しません。Private にしてください');
    const meta = await ghFetch(filePath('data.json'));
    await ghStore();
    if (meta) {
      const how = await ask('GitHubに記録があります', 'どちらを使いますか。', [['pull', 'GitHubの記録を読み込む', 'primary'], ...(S.careers.length ? [['push', 'この端末の内容で上書きする', 'line danger']] : []), ['', 'あとで決める']]);
      if (how === 'pull') await ghPull();
      else if (how === 'push') await ghPush(true);
      else { GH.conflict = true; GH.error = 'GitHubに、この端末と違う記録があります'; await ghStore(); }
    } else await ghPush(true);
    render(true);
    toast(GH.error || '接続しました');
  } catch (e) { GH = null; await dbDel('gh'); toast(e.message || '接続できませんでした'); }
}
async function syncAct(a) {
  if (a === 'gh_connect') await ghConnect();
  else if (a === 'gh_save') {
    if (GH.conflict && await ask('GitHubの記録を上書きしますか', 'GitHub側には、この端末と違う記録があります。', [['yes', 'この端末の内容で上書き', 'line danger'], ['', 'やめる', 'primary']]) !== 'yes') return true;
    toast('保存しています…'); if (await ghPush(true)) toast('GitHubに保存しました'); render(true);
  } else if (a === 'gh_pull') { try { await ghPull(); } catch (e) { toast(e.message || '読み込めませんでした'); } }
  else if (a === 'gh_off') { GH = null; clearTimeout(ghTimer); await dbDel('gh'); render(true); toast('接続を解除しました'); }
  else return false;
  return true;
}
async function ghStart() {
  if (window.TRIAL) return;
  GH = (await dbGet('gh')) || null;
  if (GH) ghSchedule();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && GH) { clearTimeout(ghTimer); ghPush(); } });
}
