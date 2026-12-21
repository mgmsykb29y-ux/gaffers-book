/* ---------- スタメン発表・GOALポスター・記念ポスター（クラブカラーの画像） ---------- */
const CUSTOM_CARDS = ['xi', 'goal', 'milestone'];
function shade(hex, k) { // 色を暗く(k<1)・明るく(k>1)
  const n = parseInt(hex.replace('#', ''), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`;
}
function clubBack(g, c, v) {
  const gr = g.createLinearGradient(0, 0, 0, 1350);
  gr.addColorStop(0, shade(c.color, v === 2 ? .55 : 1)); gr.addColorStop(.55, shade(c.color, v === 2 ? .3 : .55)); gr.addColorStop(1, '#0a0709');
  g.fillStyle = gr; g.fillRect(0, 0, 1080, 1350);
  g.save(); g.globalAlpha = .07; g.fillStyle = '#fff'; for (let i = -2; i < 8; i++) { g.beginPath(); g.moveTo(520 + i * 170, 0); g.lineTo(600 + i * 170, 0); g.lineTo(100 + i * 170, 1350); g.lineTo(20 + i * 170, 1350); g.fill(); } g.restore();
}
async function badgeImg(c) { return c.emblem ? await loadImage(c.emblem) : null; }
function drawBadge(g, c, img, x, y, r) {
  g.save(); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = '#ffffff22'; g.fill(); g.clip();
  if (img) cover(g, img, x - r, y - r, r * 2, r * 2); else { g.fillStyle = shade(c.color, .8); g.fillRect(x - r, y - r, r * 2, r * 2); text(g, initials(c.club), x, y + r * .32, { size: r * .9, font: F_NUM, weight: 400, color: '#fff', max: r * 1.6 }); }
  g.restore(); g.strokeStyle = '#ffffffaa'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
}
const WH = '#ffffff', SOFT = '#ffffffb8';
const dateLabel = m => m.date ? m.date.replace(/-/g, '.') : seasonLabel(m.ver || '', m.season);
function ordinalLine(c, m) { return [m.date ? m.date.replace(/-/g, '.') : '', m.ha === 'H' ? 'HOME' : m.ha === 'A' ? 'AWAY' : 'NEUTRAL'].filter(Boolean).join(' · '); }
async function drawCustom(c, type, data, cv, g, bg) {
  clubBack(g, c, bg); const bi = await badgeImg(c);
  const left = (s, x, y, o = {}) => text(g, s, x, y, { align: 'left', color: WH, ...o });
  if (type === 'xi') {
    const m = data, lu = m.lineup || [], xi = lu.filter(e => e.st), subs = lu.filter(e => !e.st);
    const star = xi.find(e => e.cap) || xi[0], sp = star && star.pid ? player(c, star.pid) : null, img = sp ? await playerImage(c, sp) : null;
    if (img) { g.save(); g.beginPath(); g.rect(520, 180, 560, 1000); g.clip(); cover(g, img, 520, 180, 560, 1000, sp.posY); const fd = g.createLinearGradient(520, 0, 760, 0); fd.addColorStop(0, shade(c.color, .6)); fd.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = fd; g.fillRect(520, 180, 560, 1000); g.restore(); }
    drawBadge(g, c, bi, 130, 150, 62);
    left(c.club.toUpperCase(), 225, 130, { size: 36, font: F_BODY, space: 4, max: 640 }); left('v ' + m.opp, 225, 176, { size: 34, weight: 500, color: SOFT, max: 640 }); left(ordinalLine(c, m), 225, 218, { size: 26, weight: 500, color: SOFT, space: 3, max: 640 });
    left((m.comp || '').toUpperCase() + (m.round ? '  R' + m.round : ''), 90, 330, { size: 30, color: SOFT, space: 4, max: 560 });
    left('Starting XI', 90, 420, { size: 104, font: F_BODY, weight: 800, max: 620 });
    xi.slice(0, 11).forEach((e, i) => { const y = 520 + i * 54; text(g, String(e.num ?? ''), 150, y, { size: 38, align: 'right', weight: 500, color: SOFT, max: 90 }); left(shortName({ name: e.name }) + (e.cap ? '  ©' : ''), 180, y, { size: 42, max: 420 }); });
    if (!xi.length) left('先発メンバーが未入力です', 90, 560, { size: 34, color: SOFT });
    left('Subs', 90, 1160, { size: 46, weight: 800 }); g.fillStyle = WH; g.fillRect(90, 1174, 90, 4);
    subs.slice(0, 9).forEach((e, i) => left((e.num ?? '') + ' ' + shortName({ name: e.name }), 90 + (i % 3) * 320, 1230 + Math.floor(i / 3) * 44, { size: 30, weight: 500, max: 300 }));
    if (m.form) text(g, m.form, 940, 1300, { size: 30, color: SOFT, font: F_NUM, weight: 400, space: 6 });
  } else if (type === 'goal') {
    const { m, g: goal, p } = data, img = p ? await playerImage(c, p) : null;
    text(g, 'GOAL', 540, 560, { size: 560, font: F_NUM, weight: 400, color: 'rgba(210,232,255,.88)', max: 1000, space: 6 });
    if (img) { g.save(); g.beginPath(); g.rect(190, 300, 700, 900); g.clip(); cover(g, img, 190, 300, 700, 900, p.posY); g.restore(); g.strokeStyle = '#ffffffaa'; g.lineWidth = 3; g.strokeRect(190, 300, 700, 900); }
    else text(g, String(p ? p.num ?? '' : ''), 540, 900, { size: 520, font: F_NUM, weight: 400, color: '#ffffff55' });
    const sc = c.matches.filter(x => x.season === m.season); let us = 0, them = 0; for (const x of [...m.goals].sort((a, b) => timeKey(a.min) - timeKey(b.min))) { us++; if (x === goal) break; }
    text(g, (p ? p.name : goal.name || '').toUpperCase(), 540, 1130, { size: 80, font: F_BODY, weight: 800, max: 900, space: 3 });
    drawBadge(g, c, bi, 100, 110, 52);
    left('GOAL ' + (goal.min ? goal.min + "'" : '') + (goal.kind === 'PK' ? '  (PK)' : ''), 180, 100, { size: 40, space: 4 }); left(`${c.club} ${m.gf}-${m.ga} ${m.opp}`, 180, 148, { size: 30, weight: 500, color: SOFT, max: 800 });
    if (goal.ast) text(g, 'ASSIST  ' + pn(c, goal.ast, goal.astName), 540, 1215, { size: 34, weight: 500, color: SOFT, max: 900 });
  } else {
    const n = data, list = c.matches.slice(0, n), r = record(list), gs = list.reduce((a, x) => a + x.goals.filter(q => q.kind !== 'OG').length, 0);
    drawBadge(g, c, bi, 540, 220, 100);
    text(g, 'MILESTONE', 540, 420, { size: 40, font: F_NUM, weight: 400, color: SOFT, space: 12 });
    text(g, String(n), 540, 760, { size: 420, font: F_NUM, weight: 400, color: WH, max: 960 });
    text(g, '試合を戦ってきた', 540, 850, { size: 56, font: F_HEAD, weight: 800 });
    g.fillStyle = '#ffffff99'; g.fillRect(270, 900, 540, 3);
    statRow(g, [[r.w, '勝'], [r.d, '分'], [r.l, '負'], [gs, '得点']], 1040);
    text(g, (c.manager ? '監督 ' + c.manager + '　' : '') + c.club, 540, 1220, { size: 34, color: SOFT, max: 900 });
  }
  text(g, "Gaffer's Book", 540, 1312, { size: 22, color: SOFT, weight: 400 });
  return cv;
}
function posterItems(c, type) {
  if (type === 'xi') return c.matches.map((m, i) => [m.id, (m.round ? '第' + m.round + '節 ' : '') + m.opp + ' ' + m.gf + '-' + m.ga, m]).filter(x => x[2].lineup && x[2].lineup.some(e => e.st)).reverse();
  if (type === 'goal') return c.matches.flatMap(m => m.goals.map((g, i) => [m.id + ':' + i, (m.round ? '第' + m.round + '節 ' : '') + m.opp + '　' + (g.kind === 'OG' ? 'OG' : g.name || '得点') + (g.min ? ' ' + g.min + '分' : ''), { m, g, p: g.pid ? player(c, g.pid) : null }])).filter(x => x[2].g.kind !== 'OG').reverse();
  return Array.from({ length: Math.floor(c.matches.length / 50) }, (_, i) => (i + 1) * 50).reverse().map(n => [String(n), n + '試合', n]);
}
