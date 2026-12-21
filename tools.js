'use strict';
/* かんたん入力：日本語のクラブ名、雑なメモの読み取り、AIへの依頼文、タップでの連続入力。app.js より先に読み込む */
const JA_LIST = `Arsenal:アーセナル,アーセ|Aston Villa:アストンビラ,アストンヴィラ,ビラ,ヴィラ|Bournemouth:ボーンマス|Brentford:ブレントフォード|Brighton & Hove Albion:ブライトン|Burnley:バーンリー|Chelsea:チェルシー|Crystal Palace:クリスタルパレス,パレス|Everton:エバートン,エヴァートン|Fulham:フラム|Leeds United:リーズ|Liverpool:リバプール,リヴァプール|Manchester City:マンチェスターシティ,マンシティ,マンC|Manchester United:マンチェスターユナイテッド,マンU,マンユー,マンユナイテッド|Newcastle United:ニューカッスル|Nottingham Forest:ノッティンガムフォレスト,ノッティンガム,フォレスト|Sunderland:サンダーランド|Tottenham Hotspur:トッテナム,スパーズ|West Ham United:ウェストハム,ウエストハム|Wolverhampton Wanderers:ウルヴァーハンプトン,ウルブス,ウルヴス|Leicester City:レスター|Ipswich Town:イプスウィッチ|Southampton:サウサンプトン|Birmingham City:バーミンガム|Blackburn Rovers:ブラックバーン|Bristol City:ブリストルシティ|Charlton Athletic:チャールトン|Coventry City:コベントリー,コヴェントリー|Derby County:ダービーカウンティ,ダービー|Hull City:ハルシティ,ハル|Middlesbrough:ミドルズブラ,ボロ|Millwall:ミルウォール|Norwich City:ノリッジ|Oxford United:オックスフォード|Portsmouth:ポーツマス|Preston North End:プレストン|Queens Park Rangers:クイーンズパーク,QPR|Sheffield United:シェフィールドユナイテッド,シェフU|Sheffield Wednesday:シェフィールドウェンズデイ,シェフW,ウェンズデイ|Stoke City:ストーク|Swansea City:スウォンジー|Watford:ワトフォード|West Bromwich Albion:ウェストブロム,ウエストブロム,WBA|Wrexham:レクサム|AFC Wimbledon:ウィンブルドン|Barnsley:バーンズリー|Blackpool:ブラックプール|Bolton Wanderers:ボルトン|Bradford City:ブラッドフォード|Burton Albion:バートン|Cardiff City:カーディフ|Doncaster Rovers:ドンカスター|Exeter City:エクセター|Huddersfield Town:ハダースフィールド|Leyton Orient:レイトンオリエント|Lincoln City:リンカーン|Luton Town:ルートン|Mansfield Town:マンスフィールド|Northampton Town:ノーサンプトン|Peterborough United:ピーターバラ|Plymouth Argyle:プリマス|Port Vale:ポートベール|Reading:レディング|Rotherham United:ロザラム|Stevenage:スティーブニッジ|Stockport County:ストックポート|Wigan Athletic:ウィガン|Wycombe Wanderers:ウィコム|Accrington Stanley:アクリントン|Barnet:バーネット|Barrow:バロー|Bristol Rovers:ブリストルローバーズ|Bromley:ブロムリー|Cambridge United:ケンブリッジ|Cheltenham Town:チェルトナム|Chesterfield:チェスターフィールド|Colchester United:コルチェスター|Crawley Town:クローリー|Crewe Alexandra:クルー|Fleetwood Town:フリートウッド|Gillingham:ジリンガム|Grimsby Town:グリムズビー|Harrogate Town:ハロゲート|Milton Keynes Dons:ミルトンキーンズ,MKドンズ|Newport County:ニューポート|Notts County:ノッツカウンティ|Oldham Athletic:オールダム|Salford City:サルフォード|Shrewsbury Town:シュルーズベリー|Swindon Town:スウィンドン|Tranmere Rovers:トランメア|Walsall:ウォルソール|York City:ヨーク|Rochdale:ロッチデール|Bayern München:バイエルン|Borussia Dortmund:ドルトムント,ドルト|Bayer Leverkusen:レバークーゼン,レヴァークーゼン|RB Leipzig:ライプツィヒ,ライプチヒ|Eintracht Frankfurt:フランクフルト|VfB Stuttgart:シュツットガルト|VfL Wolfsburg:ヴォルフスブルク,ボルフスブルク|Borussia Mönchengladbach:ボルシアMG,メンヘングラートバッハ,グラードバッハ,ボルシアメンヘングラートバッハ|SC Freiburg:フライブルク|TSG Hoffenheim:ホッフェンハイム|Mainz 05:マインツ|Augsburg:アウクスブルク|Werder Bremen:ブレーメン|Union Berlin:ウニオン|1. FC Heidenheim:ハイデンハイム|FC St. Pauli:ザンクトパウリ,パウリ|1. FC Köln:ケルン|Hamburger SV:ハンブルク,HSV|VfL Bochum:ボーフム|Holstein Kiel:キール|Fortuna Düsseldorf:デュッセルドルフ|Hannover 96:ハノーファー|Hertha BSC:ヘルタ|Schalke 04:シャルケ|1. FC Nürnberg:ニュルンベルク|1. FC Kaiserslautern:カイザースラウテルン|SC Paderborn:パーダーボルン|Karlsruher SC:カールスルーエ|SV Elversberg:エルフェアスベルク|1. FC Magdeburg:マクデブルク|Darmstadt 98:ダルムシュタット|Greuther Fürth:フュルト|Eintracht Braunschweig:ブラウンシュヴァイク|Preußen Münster:ミュンスター|Dynamo Dresden:ドレスデン|Arminia Bielefeld:ビーレフェルト|TSV 1860 München:1860ミュンヘン|Hansa Rostock:ロストック|Real Madrid:レアルマドリード,レアルマドリー,レアル|Barcelona:バルセロナ,バルサ|Atlético de Madrid:アトレティコマドリード,アトレティコ,アトレチコ|Athletic Club:ビルバオ,アスレティック|Real Sociedad:ソシエダ,レアルソシエダ|Real Betis:ベティス|Villarreal:ビジャレアル,ビリャレアル|Valencia:バレンシア|Sevilla:セビージャ,セビリア|Celta Vigo:セルタ|Osasuna:オサスナ|Getafe:ヘタフェ|Girona:ジローナ|Rayo Vallecano:ラージョ|Mallorca:マジョルカ|Alavés:アラベス|Espanyol:エスパニョール|Elche:エルチェ|Levante:レバンテ|Oviedo:オビエド|Las Palmas:ラスパルマス|Leganés:レガネス|Valladolid:バリャドリード|Almería:アルメリア|Granada:グラナダ|Cádiz:カディス|Málaga:マラガ|Zaragoza:サラゴサ|Deportivo La Coruña:デポルティボ|Sporting Gijón:スポルティングヒホン,ヒホン|Eibar:エイバル|Huesca:ウエスカ|Racing Santander:ラシン|Córdoba:コルドバ`;
const JA_KEYS = JA_LIST.split('|').flatMap(x => { const [n, a] = x.split(':'); return a.split(',').map(j => [j, n]); }).sort((a, b) => b[0].length - a[0].length);
/* 日本語の呼び名を探す。カタカナが前後に続く所（選手名の一部など）は拾わない */
function takeJa(text, clubs) {
  let t = text.normalize('NFKC').replace(/[・=]/g, '');
  const found = new Set();
  for (const [j, n] of JA_KEYS) {
    if (!clubs.includes(n)) continue;
    const re = new RegExp('(?<![ァ-ヶー])' + j + '(?![ァ-ヶー])', 'g');
    if (re.test(t)) { found.add(n); t = t.replace(re, ' | '); }
  }
  return { found, rest: t };
}
/* 1行から相手クラブを1つ抜き出す */
function takeClub(line, clubs) {
  const ja = takeJa(line, clubs);
  if (ja.found.size) return { club: [...ja.found][0], rest: ja.rest };
  const keys = clubs.flatMap(n => [n, ...(ALIAS[n] || []), n.replace(/^(1\. FC|FC|SC|SV|TSG|TSV|VfB|VfL|SSV) /, '')].map(a => [a, n])).sort((a, b) => b[0].length - a[0].length);
  for (const [k, n] of keys) {
    const re = new RegExp('(?<![A-Za-zÀ-ÿ])' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-zÀ-ÿ])', 'i');
    const m = line.match(re);
    if (m) return { club: n, rest: line.slice(0, m.index) + ' | ' + line.slice(m.index + m[0].length) };
  }
  return { club: '', rest: line };
}

/* ---------- 選手の呼び名 ---------- */
function playerKeys(list) {
  const keys = [];
  for (const p of list) {
    const set = new Set([p.name, p.nick].filter(Boolean));
    if (/[ぁ-んァ-ヶ一-龠]/.test(p.name)) p.name.split(/[\s・]+/).filter(Boolean).forEach((x, i) => { if (i === 0 || x.length >= 2) set.add(x); }); // 日本の名字は1文字もある
    else { const parts = p.name.split(/[\s.]+/).filter(x => x.length >= 2); if (parts.length) set.add(parts[parts.length - 1]); }
    set.forEach(k => keys.push([k, p]));
  }
  return keys.sort((a, b) => b[0].length - a[0].length);
}
/* 文中の選手名を前から順に。[{p, index, end}] */
function findPlayers(text, list) {
  let hay = text;
  const hits = [];
  for (const [k, p] of playerKeys(list)) {
    const re = new RegExp((/^[A-Za-z]/.test(k) ? '(?<![A-Za-z])' : '') + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + (/[A-Za-z]$/.test(k) ? '(?![A-Za-z])' : ''), 'gi');
    let m;
    while ((m = re.exec(hay))) { hits.push({ p, index: m.index, end: m.index + m[0].length }); hay = hay.slice(0, m.index) + '\u0000'.repeat(m[0].length) + hay.slice(m.index + m[0].length); }
  }
  return hits.sort((a, b) => a.index - b.index);
}

/* ---------- 試合のメモ ---------- */
const COMP_WORDS = [[/FAカップ|FA杯/i, 'FAカップ'], [/EFLカップ|カラバオ(カップ|杯)?|リーグカップ|リーグ杯/i, 'EFLカップ'], [/EFLトロフィー/i, 'EFLトロフィー'], [/DFBポカール|ポカール|DFB/i, 'DFBポカール'], [/コパ(・?デル・?レイ)?|国王杯/, 'コパ・デル・レイ'],
  [/カンファレンス(リーグ)?|ECL/i, 'カンファレンスリーグ'], [/チャンピオンズ(リーグ)?|(?<![A-Za-z])U?CL(?![A-Za-z])/, 'チャンピオンズリーグ'], [/ヨーロッパリーグ|(?<![A-Za-z])U?EL(?![A-Za-z])/, 'ヨーロッパリーグ'], [/親善(試合)?|プレシーズン/, '親善試合']];
const TIME_RE = /(\d{1,3}(?:\+\d{1,2})?)\s*(?:分|')/;
/* 名前の後ろに続く「2」「×2」「12分 45分」「PK」を読む */
function goalsAfter(seg, max) {
  const times = [...seg.matchAll(new RegExp(TIME_RE, 'g'))].map(m => m[1]);
  let rest = seg.replace(new RegExp(TIME_RE, 'g'), ' ');
  let count = 0;
  const x = rest.match(/^\s*(?:[x×*]\s*(\d)|(\d)\s*(?:点|ゴール|G)|(\d{1,3})(?![\d+]))/i);
  if (x) { const n = +(x[1] || x[2] || x[3]); if (x[3] && (n > 6 || n > max)) times.push(String(n)); else count = n; rest = rest.slice(x[0].length); }
  else if (/ハット/.test(rest)) count = 3;
  const kind = /PK/i.test(rest) ? 'PK' : '';
  return { n: Math.max(count, times.length, 1), times, kind, rest: rest.replace(/ハット(トリック)?|PK|\(\s*\)/gi, ' ') };
}
function parseMatchLine(c, raw, ctx) {
  let t = raw.normalize('NFKC').replace(/(\d)\s*(?:[ー―‐−–—~]|対)\s*(\d)/g, '$1-$2').trim();
  const m = { comp: ctx.comp, round: ctx.round, ha: '', opp: '', gf: null, ga: null, goals: [], oppGoals: [], mom: null, momName: '', red: null, redName: '', note: '', special: false, et: false, pks: null, warn: [] };
  const cut = (re, f) => { const x = t.match(re); if (x) { f(x); t = t.slice(0, x.index) + ' ' + t.slice(x.index + x[0].length); } return !!x; };
  cut(/(?:メモ|思い出)\s*:\s*(.*)$/, x => { m.note = x[1].trim().slice(0, 600); m.special = true; });
  if (/★|思い出の試合/.test(t)) { m.special = true; t = t.replace(/★|思い出の試合/g, ' '); }
  cut(/第?\s*(\d{1,2})\s*節|(?<![A-Za-z])(?:MD|GW)\s*(\d{1,2})/i, x => m.round = +(x[1] || x[2]));
  cut(/PK戦?\s*:?\s*\(?\s*(\d{1,2})-(\d{1,2})\s*\)?/i, x => m.pks = [+x[1], +x[2]]);
  cut(/延長(戦)?/, () => m.et = true);
  for (const [re, name] of COMP_WORDS) if (cut(re, () => m.comp = name)) break;
  /* 相手の得点者 */
  let oppText = '';
  cut(/(?:失点|相手の?得点者?)\s*:?\s*(.*?)(?=(?:MOM|得点|アシスト|退場)|$)/i, x => oppText = x[1]);
  const list = c.players, one = s => (findPlayers(s, list)[0] || {}).p;
  cut(/MOM\s*:?\s*([^\s,、\/]+(?:\s[A-Za-zÀ-ÿ'’-]+)?)/i, x => { const p = one(x[1]); if (p) { m.mom = p.id; m.momName = p.name; } else m.warn.push('MOM ' + x[1]); });
  cut(/(?:退場|レッド)\s*:?\s*([^\s,、\/]+(?:\s[A-Za-zÀ-ÿ'’-]+)?)/, x => { const p = one(x[1]); if (p) { m.red = p.id; m.redName = p.name; m.special = true; } else m.warn.push('退場 ' + x[1]); });
  /* 自分のクラブ名が書いてあれば、並びでホーム／アウェイを決める */
  const mine = takeJa(t, [c.club]).found.size ? takeJa(t, [c.club]).rest : (() => { const i = t.toLowerCase().indexOf(c.club.toLowerCase()); return i < 0 ? null : t.slice(0, i) + ' || ' + t.slice(i + c.club.length); })();
  let selfPos = -1;
  if (mine != null) { t = mine.replace(' | ', ' || '); selfPos = t.indexOf(' || '); }
  const got = takeClub(t, clubOptions(c));
  if (got.club) { m.opp = got.club; t = got.rest; }
  const oppPos = got.club ? t.indexOf(' | ') : -1;
  cut(/(?<![ァ-ヶA-Za-z])(アウェイ|アウェー|敵地|\(A\)|A(?![:.A-Za-z]))(?![ァ-ヶ])/, () => m.ha = 'A');
  cut(/(?<![ァ-ヶA-Za-z])(ホーム|\(H\)|H(?![:.A-Za-z]))(?![ァ-ヶ])/, () => m.ha = m.ha || 'H');
  cut(/中立地?|(?<![A-Za-z])N(?![.A-Za-z])/, () => m.ha = 'N');
  let mark = '';
  cut(/[○◯〇]|勝ち?(?![一-龠ァ-ヶ])|(?<![A-Za-z])W(?![.A-Za-z])/, () => mark = 'w');
  if (!mark) cut(/[●×✕]|負け?(?![一-龠])|敗れ?(?![一-龠])/, () => mark = 'l');
  cut(/△|引き?分け?|ドロー/, () => mark = mark || 'd');
  const sc = t.match(/(\d{1,2})-(\d{1,2})/);
  if (sc) {
    let a = +sc[1], b = +sc[2];
    const self = t.indexOf(' || '), opp = t.indexOf(' | ');
    if (self >= 0 && opp >= 0) { // 両方のクラブ名がある：左がホーム
      const home = self < opp;
      if (!m.ha) m.ha = home ? 'H' : 'A';
      if (!home) [a, b] = [b, a];
    }
    if ((mark === 'w' && a < b) || (mark === 'l' && a > b)) [a, b] = [b, a];
    m.gf = a; m.ga = b;
    t = t.slice(0, sc.index) + ' ' + t.slice(sc.index + sc[0].length);
  }
  t = t.replace(/\|\|?/g, ' ').replace(/(?<![A-Za-z])vs\.?(?![A-Za-z])/gi, ' ');
  if (m.gf == null) return { ...m, none: true, leftover: t.trim(), selfPos, oppPos };
  if (!m.ha) { m.ha = 'H'; m.haGuess = true; }
  /* アシスト（「A:名前」「アシスト 名前」） */
  const assists = [];
  const AST = /(?:アシスト|(?<![A-Za-z])A(?=\s*:))\s*:?\s*/;
  for (let x = t.match(AST); x; x = t.match(AST)) {
    let rest = t.slice(x.index + x[0].length);
    for (let h = findPlayers(rest, list)[0]; h && /^[\s,、\/]*$/.test(rest.slice(0, h.index)); h = findPlayers(rest, list)[0]) { assists.push(h.p); rest = rest.slice(h.end); }
    t = t.slice(0, x.index) + ' ' + rest; // 名前だけを抜き、後ろの文字は残す
  }
  /* 得点者 */
  t = t.replace(/得点者?\s*:?/g, ' ');
  const hits = findPlayers(t, list);
  let used = '', last = 0;
  for (let i = 0; i < hits.length; i++) {
    const h = hits[i], seg = t.slice(h.end, i + 1 < hits.length ? hits[i + 1].index : t.length), g = goalsAfter(seg, m.gf - m.goals.length);
    for (let k = 0; k < g.n; k++) m.goals.push({ pid: h.p.id, name: h.p.name, min: g.times[k] || '', ast: null, astName: '', kind: g.kind });
    used += t.slice(last, h.index) + ' ' + g.rest; last = i + 1 < hits.length ? hits[i + 1].index : t.length;
  }
  used += t.slice(last);
  used = used.replace(/(?:オウンゴール|(?<![A-Za-z])OG(?![A-Za-z]))\s*(\d{1,3}(?:\+\d{1,2})?)?\s*(?:分|')?/gi, (_, min) => { m.goals.push({ pid: null, name: '', min: min || '', ast: null, astName: '', kind: 'OG' }); return ' '; });
  if (m.goals.length > m.gf) { m.warn.push('得点者がスコアより多い'); m.goals.length = m.gf; }
  assists.forEach(p => { const g = m.goals.find(g => !g.ast && g.pid && g.pid !== p.id); if (g) { g.ast = p.id; g.astName = p.name; } });
  /* 相手の得点者 */
  for (const part of oppText.split(/[,、\/]/)) {
    const time = part.match(TIME_RE), name = part.replace(TIME_RE, '').replace(/PK|OG/gi, '').replace(/[()]/g, '').trim();
    if ((name || time) && m.oppGoals.length < m.ga) m.oppGoals.push({ name: name.slice(0, 30), min: time ? time[1] : '', kind: /PK/i.test(part) ? 'PK' : /OG/i.test(part) ? 'OG' : '' });
  }
  m.leftover = used.replace(/[\s,、\/:()・。.\-]+/g, ' ').trim().split(' ').filter(w => !/^(戦|で|の|は|に|と|が|も)$/.test(w)).join(' ');
  return m;
}
function parseMatches(c, text) {
  const ctx = { comp: divName(c, myDiv(c)), round: null }, out = [];
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    const m = parseMatchLine(c, line, ctx);
    if (m.none) { // 見出しの行：節や大会を次の行に引き継ぐ
      if (!m.opp) { if (m.comp !== ctx.comp) ctx.comp = m.comp; if (m.round !== ctx.round) ctx.round = m.round; else if (m.leftover) out.push({ bad: line.trim() }); } else out.push({ bad: line.trim() });
      continue;
    }
    out.push(m);
  }
  return out;
}
const sameMatch = (c, m) => m.opp && c.matches.find(x => x.season === c.season && x.comp === m.comp && x.opp === m.opp && x.ha === m.ha && (!m.round || !x.round || x.round === m.round));
function commitMatch(c, m) {
  const old = sameMatch(c, m);
  const base = old || { ...newMatch(c), season: c.season };
  const x = { ...base, created: old ? old.created : Date.now(), comp: m.comp, round: m.round ?? base.round ?? null, ha: m.ha, opp: m.opp, gf: m.gf, ga: m.ga };
  for (const k of ['goals', 'oppGoals']) if (m[k].length) x[k] = m[k];
  for (const k of ['date', 'form']) if (m[k]) x[k] = m[k];
  if (m.lineup && m.lineup.length) { x.lineup = m.lineup; applyLineup(c, x); }
  for (const k of ['mom', 'momName', 'red', 'redName', 'note', 'special', 'pks']) if (m[k]) x[k] = m[k];
  if (m.et || m.pks) x.et = m.et || x.et;
  const fit = (a, n, make) => { while (a.length < n) a.push(make()); a.length = n; };
  fit(x.goals, x.gf, () => ({ pid: null, name: '', min: '', ast: null, astName: '', kind: '' }));
  fit(x.oppGoals, x.ga, () => ({ name: '', min: '', kind: '' }));
  delete x.isNew;
  if (old) c.matches[c.matches.indexOf(old)] = x; else c.matches.push(x);
}

/* ---------- 移籍のメモ ---------- */
function parseTransfers(c, text) {
  return text.normalize('NFKC').split('\n').filter(x => x.trim()).map(line => {
    let t = line.trim();
    const r = { kind: '', type: '完全', window: '夏', name: '', pos: '', age: null, ovr: null, club: '', fee: null, wage: null, pid: null };
    const cut = (re, f) => { const x = t.match(re); if (x) { f(x); t = t.slice(0, x.index) + ' ' + t.slice(x.index + x[0].length); } return !!x; };
    const amount = x => Math.round((/k/i.test(x[2]) ? +x[1] / 1000 : +x[1]) * 100) / 100;
    cut(/加入|獲得|(?<![A-Za-z])IN(?![A-Za-z])/i, () => r.kind = 'in');
    if (!r.kind) cut(/退団|放出|売却|(?<![A-Za-z])OUT(?![A-Za-z])/i, () => r.kind = 'out');
    cut(/レンタル/, () => r.type = 'レンタル'); cut(/フリー(トランスファー)?/, () => r.type = 'フリー');
    cut(/ユース(昇格)?/, () => { r.type = 'ユース昇格'; r.kind = r.kind || 'in'; }); cut(/引退/, () => { r.type = '引退'; r.kind = r.kind || 'out'; });
    cut(/完全(移籍)?/, () => { }); cut(/冬(の移籍)?/, () => r.window = '冬'); cut(/夏(の移籍)?/, () => r.window = '夏');
    cut(/年俸\s*:?\s*[€£¥]?(\d+(?:\.\d+)?)\s*([MK]?)/i, x => r.wage = amount(x));
    cut(/(?:移籍金\s*:?\s*[€£¥]?|[€£¥])(\d+(?:\.\d+)?)\s*([MK]?)/i, x => r.fee = amount(x));
    if (r.fee == null) cut(/(?<![\d.])(\d+(?:\.\d+)?)(M)(?![A-Za-z])/i, x => r.fee = amount(x));
    cut(/(\d{2})歳/, x => r.age = +x[1]); cut(/OVR\s*:?\s*(\d{2})/i, x => r.ovr = +x[1]);
    cut(new RegExp('(?<![A-Za-z])(' + [...POS, 'CF', 'RWB', 'LWB'].join('|') + ')(?![A-Za-z])'), x => r.pos = POS_ALIAS[x[1]] || x[1]);
    const got = takeClub(t, clubOptions(c)); if (got.club) { r.club = got.club; t = got.rest; }
    cut(/(?:移籍先|移籍元|前所属)\s*:?\s*([^\s|]+)/, x => r.club = x[1].slice(0, 60));
    r.name = t.replace(/\|/g, ' ').replace(/(から|へ)(?=\s|$)/g, ' ').replace(/[,、:]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 30);
    const p = (findPlayers(r.name, c.players)[0] || {}).p;
    if (!r.kind) r.kind = p && inSquad(p) ? 'out' : 'in';
    if (r.kind === 'out') { if (p) { r.pid = p.id; r.name = p.name; } if (r.type === 'ユース昇格') r.type = '完全'; r.error = !p || !inSquad(p) ? '在籍していない選手' : ''; }
    else {
      const old = c.players.find(x => x.name === r.name);
      if (old) r.pid = old.id;
      r.error = !r.name ? '名前がありません' : old && inSquad(old) ? 'すでに在籍' : !old && !r.pos ? 'ポジションが必要' : '';
    }
    return r;
  });
}

/* ---------- AIへの依頼文 ---------- */
function aiPrompt(c, type) {
  const names = squad(c).map(p => p.name + (p.nick ? '（' + p.nick + '）' : '')).join('、') || 'まだ登録なし';
  const head = `FCシリーズの監督キャリアの記録アプリ「Gaffer's Book」に貼り付ける文字を作ってください。\n一緒に送る写真やメモを読み取り、下の形式で、コードブロックの中に本文だけを出してください。\n写真やメモにない値は、推測せずに省いてください。読めない所があれば、コードブロックの外で教えてください。\n自分のクラブ：${c.club}（${seasonLabel(c.ver, c.season)}、${divName(c, myDiv(c))}）\n\n`;
  return head + {
    players: `【選手】1行に1人。\n名前 ポジション 背番号 年齢歳 OVR\nポジションは ${POS.join(' ')}。サブは「ST/LW」のように書く。\n分かる項目だけ後ろに足せる：172cm 右利き 国籍:スペイン 価値€12M 移籍金€5M 能力80/70/60/85/50/75（ペース/シュート/パス/ドリブル/守備/フィジカル。GKはダイビング/ハンドリング/キック/反射神経/スピード/ポジショニング） 出場10 得点3 アシスト2 評価7.2 無失点4 呼び名:（日本語の短い呼び方）\n例）\nY. Pino CAM/LW 10 23歳 85 172cm 右利き 国籍:スペイン 呼び名:ピノ\n\n登録済みの選手（同じ表記にする）：${names}`,
    matches: `【試合】1行に1試合。スコアは必ず「自分-相手」の順。\n第1節 相手クラブ名 H 2-1 得点:選手名 12分, 選手名(PK) A:選手名 MOM:選手名 失点:相手の選手名 45分\nH=ホーム、A=アウェイ、N=中立地。リーグ以外は大会名（FAカップ、EFLカップ、チャンピオンズリーグなど）を行に入れる。PK戦は「PK4-3」。思い出は行の最後に「メモ:◯◯」。\n\n自分のクラブの選手（この表記を使う）：${names}\nクラブ名の表記：${c.divisions[myDiv(c)].filter(x => x !== c.club).join('、')}（ほかは英語の正式名）`,
    detail: `【試合の詳細】写真は試合後の画面（スタメン・ベンチ・交代・評価など）。1試合ごとに「試合」で始まる行を置き、その下に行を足す。スコアは必ず「自分-相手」の順。\n試合 第15節 相手クラブ名 A 0-1 日付:2027-12-08 形:3-4-2-1 得点:選手名 23分 A:アシストの選手 失点:相手の選手名 80分\n先発 1 姓 GK, 3 姓 LB, 7 姓 CF(C)  ← 背番号 姓 ポジション。キャプテンは(C)。11人\nベンチ 22 姓, 21 姓\n交代 60分 下がる選手→入る選手, 70分 …\nカード 選手名 Y 35分（Y=警告 YY=2枚目 R=退場）\n評価 選手名 8.2, 選手名 7.1\nポジションは ${POS.join(' ')}。自分のクラブの選手だけ書く。選手名は次の表記を使う：${squad(c).map(p => p.name).join('、') || 'まだ登録なし'}\n画面にない行は省く。\n\n`,
    table: `【順位表】1行に1クラブ。\nクラブ名 勝 分 敗 得点 失点\nクラブ名は次の表記を使う：${c.divisions[myDiv(c)].join('、')}`,
    transfers: `【移籍】1行に1件。\n加入 名前 ポジション 年齢歳 OVR80 完全 €20M 前のクラブ名 夏\n退団 名前 完全 €35M 移籍先クラブ名 冬\n種類は 完全／レンタル／フリー／ユース昇格／引退。\n\n在籍中の選手（退団はこの表記を使う）：${names}`
  }[type];
}
async function copyPrompt(c, type) {
  const text = aiPrompt(c, type);
  try { await navigator.clipboard.writeText(text); toast('依頼文をコピーしました。写真やメモと一緒にAIに送ってください'); }
  catch (_) {
    const d = document.createElement('dialog');
    d.innerHTML = `<p>長押しして全部コピーしてください。</p><textarea class="field" readonly style="min-height:260px">${esc(text)}</textarea><button type="button" class="primary">閉じる</button>`;
    d.addEventListener('click', e => { if (e.target.closest('button')) d.close(); }); d.addEventListener('close', () => d.remove());
    document.body.appendChild(d); d.showModal();
  }
}

/* ---------- かんたん取り込み ---------- */
let IM = { type: 'matches', text: '', rows: null };
const IM_TYPES = [['matches', '試合'], ['detail', '試合の詳細'], ['players', '選手'], ['transfers', '移籍'], ['table', '順位表']];
const IM_HINT = {
  matches: ['第3節 アーセナル H 2-1 ピノ2 MOM ピノ\n第4節 チェルシー A 0-0\nFAカップ リーズ 1-1 PK4-3', '1行に1試合。メモのままで大丈夫です。スコアは「自分-相手」の順で書きます（○●を付ければ逆でも直します）。'],
  detail: ['試合 第15節 ノーリッジ A 0-1 日付:2027-12-08 形:3-4-2-1 得点:Adams 23分\n先発 1 Jaouen GK, 3 Leonard LB, 7 Adams CF(C)\nベンチ 22 Bertrand, 21 Lemos\n交代 60分 Murphy→Blake\nカード Wells Y 35分\n評価 Adams 8.2', '試合の後の画面（先発・ベンチ・交代・評価の写真）から、AIに作らせた文字を貼ります。1試合ごとに「試合」で始まる行を置きます。'],
  players: ['Y. Pino CAM/LW 10 23歳 85', '1行に1人。名前とポジションがあれば登録できます。'],
  transfers: ['加入 佐藤 ST 21歳 €20M アーセナル\n退団 Y. Pino €35M 冬', '1行に1件。加入・退団の言葉を入れます。'],
  table: ['アーセナル 26 7 5 80 30', '1行に1クラブ。「クラブ名 勝 分 敗 得点 失点」の順です。']
};
const matchRow = (c, m, i) => m.bad ? `<div><span class="warn">読めない行：${esc(m.bad)}</span></div>`
  : `<button data-act="im_row" data-v="${i}"><span><span class="mu">${m.round ? '第' + m.round + '節・' : ''}${esc(m.comp)}・${m.ha === 'H' ? 'ホーム' : m.ha === 'A' ? 'アウェイ' : '中立地'}${m.haGuess ? '（指定なし）' : ''}</span>${sameMatch(c, m) ? ' <i class="upd">更新</i>' : ''}<br><b class="${m.opp ? '' : 'warn'}">${esc(m.opp || '相手を選んでください')}</b><br><span class="mu">${esc([m.goals.map(g => (g.kind === 'OG' ? 'OG' : g.name) + (g.min ? ' ' + g.min + "'" : '')).join('、'), m.momName ? 'MOM ' + m.momName : ''].filter(Boolean).join('　'))}</span>${m.lineup && m.lineup.length ? `<br><span class="mu">先発${m.lineup.filter(e => e.st).length}・ベンチ${m.lineup.filter(e => !e.st).length}${m.luNew ? '・名簿にない' + m.luNew + '人' : ''}${m.form ? '・' + m.form : ''}${m.date ? '・' + m.date : ''}</span>` : ''}${m.warn.length || m.leftover ? `<br><span class="warn">未読：${esc([...m.warn, m.leftover].filter(Boolean).join(' '))}</span>` : ''}</span><span class="num score">${m.gf}-${m.ga}${m.pks ? `<small>PK ${m.pks[0]}-${m.pks[1]}</small>` : ''}</span></button>`;
const trRow = (c, r, i) => `<button data-act="im_row" data-v="${i}"><span><span class="res ${r.kind === 'in' ? 'w' : 'l'}">${r.kind === 'in' ? '加入' : '退団'}</span>　<b>${esc(r.name || '―')}</b><br><span class="mu">${esc([r.type, r.pos, r.club, r.window].filter(Boolean).join('・'))}</span>${r.error ? `<br><span class="warn">${r.error}</span>` : ''}</span><span class="num fee">${r.fee != null ? money(c, r.fee) : ''}</span></button>`;
const isM = () => IM.type === 'matches' || IM.type === 'detail';
function vImport(c) {
  const rows = IM.rows;
  let body;
  if (rows) {
    const good = rows.filter(r => !r.bad && (isM() ? r.opp : !r.error)), stuck = rows.filter(r => !r.bad && !(isM() ? r.opp : !r.error)).length;
    body = `${sec(rows.length + '行を読み取りました', 'タップで直す・外す')}
    <div class="list">${rows.map((r, i) => isM() ? matchRow(c, r, i) : trRow(c, r, i)).join('')}</div>
    <button class="primary" data-act="im_save" ${good.length && !stuck ? '' : 'disabled'}>${stuck ? '直す行が' + stuck + '件あります' : good.length + '件を保存する'}</button>
    <button class="line" data-act="im_back">文字を直す</button>`;
  } else {
    const [ex, hint] = IM_HINT[IM.type];
    body = `<p>${hint}</p>
    <textarea class="field" data-in="text" style="min-height:200px" placeholder="例）&#10;${esc(ex).replace(/\n/g, '&#10;')}" aria-label="貼り付ける文字">${esc(IM.text)}</textarea>
    <button class="primary" data-act="im_read">読み取る</button>
    ${sec('写真や長いメモから作る')}
    <div class="box"><p class="mu">① 下のボタンで依頼文をコピー<br>② Claudeなどの AI に、依頼文と写真（またはメモ）を送る<br>③ 返ってきた文字をコピーして、上の欄に貼る</p></div>
    <button class="line gold" data-act="im_copy">AIへの依頼文をコピー（${IM_TYPES.find(x => x[0] === IM.type)[1]}）</button>`;
  }
  return `<main>${hero('head-new', 'QUICK ENTRY', 'かんたん取り込み', 'home')}${rows ? '' : seg('im_type', IM_TYPES, IM.type)}${body}</main>`;
}

/* ---------- タップで連続入力（節ごと） ---------- */
let QK = null;
function newQuick(c, prev) {
  const comp = prev ? prev.comp : divName(c, myDiv(c));
  const last = Math.max(0, ...seasonMatches(c, c.season).filter(m => m.comp === comp).map(m => m.round || 0));
  return { comp, round: isLeague(c, comp) ? Math.min(60, last + 1) : null, ha: prev ? (prev.ha === 'H' ? 'A' : 'H') : 'H', opp: '', gf: 0, ga: 0, goals: {} };
}
function vQuick(c) {
  const q = QK, total = Object.values(q.goals).reduce((a, b) => a + b, 0), done = seasonMatches(c, c.season).length;
  const nums07 = (k, label) => `<div class="scorepick"><span>${esc(label)}</span><div>${range(0, 6).map(n => `<button data-act="qk_score" data-v="${k}:${n}" aria-pressed="${q[k] === n}">${n}</button>`).join('')}<button data-act="qk_more" data-v="${k}" aria-pressed="${q[k] > 6}">${q[k] > 6 ? q[k] : '7+'}</button></div></div>`;
  const order = squad(c).sort((a, b) => POS.indexOf(b.pos) - POS.indexOf(a.pos));
  return `<main>${hero('head-hist', 'QUICK RESULT', '結果を続けて入力', 'matches')}
  <div class="picks">${pickBtn('qk_comp', '', '大会', q.comp)}${pickBtn('qk_round', '', '節', q.round ? '第' + q.round + '節' : '―')}</div>
  <div class="picks one">${pickBtn('qk_opp', '', '相手', q.opp || '選んでください')}</div>
  ${seg('qk_ha', [['H', 'ホーム'], ['A', 'アウェイ'], ['N', '中立地']], q.ha)}
  ${nums07('gf', c.club)}${nums07('ga', q.opp || '相手')}
  ${q.gf && order.length ? `${sec('得点者をタップ（任意）', total + ' / ' + q.gf)}<div class="tags">${order.map(p => `<button data-act="qk_goal" data-v="${esc(p.id)}" aria-pressed="${!!q.goals[p.id]}">${esc(p.name)}${q.goals[p.id] > 1 ? ' ×' + q.goals[p.id] : ''}</button>`).join('')}</div>${total ? '<button class="line" data-act="qk_clear">得点者を選び直す</button>' : ''}` : ''}
  <button class="primary" data-act="qk_save">保存して次の試合へ</button>
  <p class="mu">今季の記録：${done}試合。時間やアシストは、試合の一覧から後で足せます。</p></main>`;
}

/* ---------- 操作。扱ったら true ---------- */
async function toolAct(a, v, c) {
  if (a === 'im_open') { IM = { type: v || IM.type, text: '', rows: null }; go('import'); }
  else if (a === 'im_type') { IM.type = v; IM.text = ''; render(true); }
  else if (a === 'im_copy') await copyPrompt(c, IM.type);
  else if (a === 'im_back') { IM.rows = null; render(); }
  else if (a === 'im_read') {
    if (!IM.text.trim()) { toast('文字を貼り付けてください'); return true; }
    if (IM.type === 'players') { BK = { text: IM.text, rows: parseBulk(c, IM.text), edit: null, mode: 'main' }; if (!BK.rows.length) { BK.rows = null; toast('選手の名前が見つかりません'); } go('bulk'); }
    else if (IM.type === 'table') {
      const rows = parseTable(c, IM.text), n = Object.keys(rows).length;
      if (!n) { toast('クラブ名と数字が見つかりません'); return true; }
      for (const [club, row] of Object.entries(rows)) setRow(c, club, row);
      save(); IM.text = ''; go('table'); toast(n + 'クラブを読み取りました');
    } else { const rows = IM.type === 'detail' ? parseDetail(c, IM.text) : isM() ? parseMatches(c, IM.text) : parseTransfers(c, IM.text); if (!rows.length) toast('読み取れる行がありません'); else { IM.rows = rows; render(); } }
  }
  else if (a === 'im_row') {
    const i = +v, r = IM.rows[i], m = isM();
    const how = await ask(m ? (r.opp || '相手が未選択') + '　' + r.gf + '-' + r.ga : r.name || 'この行', '直す所を選んでください。', [...(m ? [['opp', '相手を選ぶ'], ['ha', 'ホーム／アウェイを切り替え'], ['swap', 'スコアを入れ替え']] : [['kind', '加入／退団を切り替え'], ...(r.kind === 'in' ? [['pos', 'ポジションを選ぶ']] : [['pid', '選手を選ぶ']])]), ['del', 'この行を外す', 'line danger'], ['', '閉じる', 'primary']]);
    if (how === 'del') { IM.rows.splice(i, 1); if (!IM.rows.length) IM.rows = null; }
    else if (how === 'ha') { r.ha = r.ha === 'H' ? 'A' : r.ha === 'A' ? 'N' : 'H'; r.haGuess = false; }
    else if (how === 'swap') { [r.gf, r.ga] = [r.ga, r.gf]; r.goals = []; r.oppGoals = []; }
    else if (how === 'opp') { const x = await listWheel(c, '相手', 'extraClubs', clubOptions(c), r.opp); if (x) r.opp = x; }
    else if (how === 'kind') { r.kind = r.kind === 'in' ? 'out' : 'in'; recheck(c, r); }
    else if (how === 'pos') { const x = await wheel({ title: 'ポジション', options: () => POS.map(q => [q, q]), value: r.pos, def: 'CM' }); if (x) r.pos = x; recheck(c, r); }
    else if (how === 'pid') { const x = await playerWheel('選手', squad(c), r.pid); if (x) { r.pid = x; r.name = player(c, x).name; } recheck(c, r); }
    render(true);
  }
  else if (a === 'im_save') {
    let n = 0;
    if (isM()) for (const m of IM.rows.filter(r => !r.bad && r.opp).sort((x, y) => (x.round || 0) - (y.round || 0))) { commitMatch(c, m); n++; }
    else for (const r of IM.rows.filter(r => !r.error)) { TF = { ...newTransfer(c, r.kind), ...r, id: uid() }; delete TF.error; if (saveTransfer(c)) n++; }
    TF = null; IM.rows = null; IM.text = ''; save(); go(isM() ? 'matches' : 'transfers'); toast(n + '件を保存しました');
  }
  else if (a === 'qk_open') { QK = newQuick(c); go('quick'); }
  else if (a === 'qk_comp') { const r = await listWheel(c, '大会', 'extraComps', comps(c), QK.comp); if (r) { QK = { ...QK, comp: r, round: newQuick(c, { comp: r, ha: 'A' }).round }; render(true); } }
  else if (a === 'qk_round') { const r = await wheel({ title: '節', options: () => [[null, 'なし'], ...range(1, 60).map(n => [n, '第' + n + '節'])], value: QK.round, def: 1 }); if (r !== undefined) { QK.round = r; render(true); } }
  else if (a === 'qk_opp') { const r = await listWheel(c, '相手', 'extraClubs', clubOptions(c), QK.opp); if (r) { QK.opp = r; render(true); } }
  else if (a === 'qk_ha') { QK.ha = v; render(true); }
  else if (a === 'qk_score') { const [k, n] = v.split(':'); QK[k] = +n; if (k === 'gf') QK.goals = {}; render(true); }
  else if (a === 'qk_more') { const r = await wheel({ title: 'スコア', options: () => range(7, 30).map(x => [x, String(x)]), value: QK[v] }); if (r !== undefined) { QK[v] = r; if (v === 'gf') QK.goals = {}; render(true); } }
  else if (a === 'qk_goal') { if (Object.values(QK.goals).reduce((x, y) => x + y, 0) >= QK.gf) toast('スコアの数まで選びました'); else { QK.goals[v] = (QK.goals[v] || 0) + 1; render(true); } }
  else if (a === 'qk_clear') { QK.goals = {}; render(true); }
  else if (a === 'qk_save') {
    if (!QK.opp) { toast('相手を選んでください'); return true; }
    const goals = Object.entries(QK.goals).flatMap(([id, n]) => Array.from({ length: n }, () => ({ pid: id, name: player(c, id).name, min: '', ast: null, astName: '', kind: '' })));
    commitMatch(c, { ...QK, goals, oppGoals: [] });
    save(); const msg = (QK.round ? '第' + QK.round + '節 ' : '') + QK.opp + ' ' + QK.gf + '-' + QK.ga; QK = newQuick(c, QK); render(); toast('保存しました：' + msg);
  }
  else return false;
  return true;
}
function recheck(c, r) {
  if (r.kind === 'out') { const p = r.pid && player(c, r.pid) || c.players.find(x => x.name === r.name); r.pid = p ? p.id : null; r.error = !p || !inSquad(p) ? '在籍していない選手' : ''; }
  else { const old = c.players.find(x => x.name === r.name); r.pid = old ? old.id : null; r.error = !r.name ? '名前がありません' : old && inSquad(old) ? 'すでに在籍' : !old && !r.pos ? 'ポジションが必要' : ''; }
}
