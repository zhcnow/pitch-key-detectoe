(function () {
'use strict';
const M = window.MJ, Game = window.MJGame, LZG = window.LZGame, L = window.LZ, T = window.I18N.T;
const $app = document.getElementById('app');
const VERSION = 'v1.2 · 2027-01-02';
const BOTS = [1, 2, 3];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const AI_NAMES = { zh: ['电脑阿强', '电脑小美', '电脑阿福'], en: ['Bot Max', 'Bot Mia', 'Bot Zoe'], pt: ['Robô Max', 'Robô Mia', 'Robô Zoe'], sr: ['Bot Maks', 'Bot Mila', 'Bot Zoja'], ms: ['Bot Amir', 'Bot Mei', 'Bot Siti'] };
const MODES = ['xz', 'lz'];
const S = { screen: 'home', mode: MODES.indexOf(localStorage.getItem('mj_mode')) >= 0 ? localStorage.getItem('mj_mode') : 'xz', name: localStorage.getItem('gd_name') || '', tut: 0, sel: -1, swapSel: new Set(), menu: false, showRules: false, game: null, logN: 0, fast: false };
const MODE_NAME = { xz: '四川血战到底', lz: '兰州麻将' };
function loadScores(mode) { try { const a = JSON.parse(localStorage.getItem('mj_scores_' + mode)); if (Array.isArray(a) && a.length === 4) return a; } catch (e) { } return [0, 0, 0, 0]; }
function saveScores() { if (!S.game) return; try { localStorage.setItem('mj_scores_' + S.game.mode, JSON.stringify(S.game.scores)); } catch (e) { } }
function getLzOpt() { try { return L.norm(JSON.parse(localStorage.getItem('mj_lzopt') || '{}')); } catch (e) { return L.norm({}); } }
function setLzOpt(k, v) { const o = getLzOpt(); o[k] = v; try { localStorage.setItem('mj_lzopt', JSON.stringify(L.norm(o))); } catch (e) { } }
const isLZ = () => S.game && S.game.mode === 'lz';
function getUnit() { const n = parseFloat(localStorage.getItem('mj_unit')); return isFinite(n) && n > 0 ? n : 0; }
const fmtNum = n => String(Math.round(n * 100) / 100);
const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + fmtNum(Math.abs(n));
let toastT;
function toast(t) {
  let el = document.querySelector('.toast');
  if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); }
  el.textContent = t; el.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => { el.style.display = 'none'; }, 2400);
}
function nameOf(p) { if (p === 0) { const n = (S.name || '').trim().slice(0, 8); return n || T('你'); } return (AI_NAMES[window.I18N.lang] || AI_NAMES.zh)[p - 1]; }
const SUITN = ['万', '条', '筒'];
const LT = ['E', 'S', 'W', 'N', 'R', 'G', ''];
// 一张牌。cls: sm / md / lg / hot / sel …
function tileHTML(t, cls, extra) {
  const s = M.suit(t); let k = 'tl ' + (cls || '');
  if (isLZ() && S.screen === 'game' && S.game.J[t] && !/back/.test(cls || '')) k += ' fei';
  if (s === 3) {
    const i = t - 27; k += ' h' + (i === 4 ? ' red' : i === 5 ? ' grn' : i === 6 ? ' wht' : '');
    const lt = window.I18N.lang !== 'zh' && LT[i] ? `<span class="lt">${LT[i]}</span>` : '';
    return `<div class="${k}" ${extra || ''}><span class="n">${i === 6 ? '' : M.HONOR[i]}</span>${lt}</div>`;
  }
  k += ' ' + ['w', 'b', 'd'][s];
  return `<div class="${k}" ${extra || ''}><span class="n">${M.num(t)}</span><span class="s">${s === 0 ? '万' : ''}</span></div>`;
}
function tilesHTML(ts, cls) { return ts.map(t => tileHTML(t, cls)).join(''); }
// 教程里的牌：'1m 2m 3m 5s 9p E Z F B'（m万 s条 p筒，E S W N 东南西北，Z中 F发 B白）
function parseTiles(str) {
  const H = { E: 27, S: 28, W: 29, N: 30, Z: 31, F: 32, B: 33 };
  return str.split(' ').filter(Boolean).map(x => x in H ? H[x] : (+x[0] - 1) + { m: 0, s: 9, p: 18 }[x[1]]);
}
function suitWord(s) { return T(['万', '条', '筒'][s] + '子'); }
function tileName(t) {
  const s = M.suit(t);
  if (window.I18N.lang === 'zh') return M.name(t);
  if (s === 3) return T(['东风', '南风', '西风', '北风', '红中', '发财', '白板'][t - 27]);
  return M.num(t) + ' ' + suitWord(s);
}
// 番名翻译（"根×2" 这类带数字的拆开翻）
function fanName(n) { const m = /^(.+)×(\d+)$/.exec(n); return m ? T(m[1]) + '×' + m[2] : T(n); }
function langBar() {
  const L = window.I18N.lang;
  return `<div class="langs">${[['zh', '中文'], ['en', 'English'], ['pt', 'Português'], ['sr', 'Srpski'], ['ms', 'Melayu']].map(([k, n]) => `<button data-a="lang" data-l="${k}" class="${k === L ? '' : 'ghost'}">${n}</button>`).join('')}</div>`;
}
function render() {
  document.documentElement.lang = { zh: 'zh-CN', en: 'en', pt: 'pt-BR', sr: 'sr-Latn', ms: 'ms-MY' }[window.I18N.lang];
  document.title = T('麻将 · 好友局');
  if (S.screen === 'tutorial') return renderTutorial();
  if (S.screen === 'game') return renderGame();
  if (S.screen === 'tally') { $app.innerHTML = window.Tally.html(); return; }
  return renderHome();
}
function renderHome() {
  const sc = loadScores(S.mode); const m = S.mode;
  $app.innerHTML = `<div class="home">${window.GameSwitch.html(2, window.I18N.lang, '../')}${langBar()}
   <div class="logo">${T('麻将 · 好友局')}</div><div class="sub">${T('四个人打 · 两种玩法，点一下就换')}</div>
   ${window.Tally.entryHTML('mj')}
   <div class="mode2">
     <button data-a="mode" data-m="xz" class="${m === 'xz' ? '' : 'ghost'}">${T('四川血战到底')}<small>${T('108张 · 换三张 · 定缺 · 胡了接着打')}</small></button>
     <button data-a="mode" data-m="lz" class="${m === 'lz' ? '' : 'ghost'}">${T('兰州麻将')}<small>${T('136张 · 有风牌 · 规则可选')}</small></button>
   </div>
   ${m === 'lz' ? `<div class="note" style="margin:-4px 0 10px">${T('按兰州麻将的常见规则做的。各地玩法不一样，下面的「玩法设置」9项都能改，打之前大家先说好。')}</div>` : `<div class="note" style="margin:-4px 0 10px">${T('按现在手机上最流行的血战到底规则做的。')}</div>`}
   <div class="box"><h3>${T('你的名字')}</h3><input id="nm" type="text" autocomplete="nickname" enterkeyhint="done" placeholder="${esc(T('输入名字'))}" value="${esc(S.name)}"></div>
   <div class="box"><h3>${T('单机练习')} · ${T(MODE_NAME[m])}</h3><button data-a="start" style="width:100%">${T('和三个电脑打')}</button>
     <div class="note">${T('我的积分')}：<b>${sc[0]}</b> ${sc.some(x => x) ? `· <a href="#" data-a="reset" style="color:#e9b44c">${T('清零')}</a>` : ''}</div>
     <div class="note">${T('联网对战和蓝牙对战会在下一版加上。')}</div></div>
   ${m === 'lz' ? optsHTML() : ''}
   <div class="box"><h3>💰 ${T('记分结算')}</h3><div class="row" style="align-items:center"><span style="flex:0 0 auto">${T('每分算多少')}</span><input id="munit" inputmode="decimal" maxlength="7" placeholder="0" value="${getUnit() || ''}"></div>
     <div class="note">${T('只记分，不收钱、不转钱。算分规则在新手教程最后一页。')}</div></div>
   <div class="box"><h3 data-a="rules" style="cursor:pointer">${T('规则说明')} · ${T(MODE_NAME[m])} ${S.showRules ? '▲' : '▼'}</h3>${S.showRules ? rulesHTML() : ''}</div>
   <div class="box hl"><h3>${T('新手教程')} · ${T(MODE_NAME[m])}</h3><div class="note" style="margin:0 0 10px">${T('从零学会，几分钟就能上手')}</div><button data-a="tut" style="width:100%">${T('开始学')}</button></div>
   <div class="note" style="text-align:center">${T('版本')} ${VERSION}</div></div>`;
  const du = document.getElementById('munit');
  if (du) du.onchange = () => { const n = parseFloat(String(du.value).replace(',', '.')); try { localStorage.setItem('mj_unit', isFinite(n) && n > 0 ? String(Math.min(n, 1e6)) : '0'); } catch (e) { } };
  const nm = document.getElementById('nm');
  if (nm) { let comp = false; const cut = () => { const a = Array.from(nm.value); if (a.length > 8) nm.value = a.slice(0, 8).join(''); S.name = nm.value; try { localStorage.setItem('gd_name', S.name); } catch (e) { } };
    nm.addEventListener('compositionstart', () => { comp = true; }); nm.addEventListener('compositionend', () => { comp = false; cut(); });
    nm.oninput = () => { if (comp) S.name = nm.value; else cut(); }; nm.onblur = () => { comp = false; cut(); }; }
}
// 兰州玩法设置：9组，每组点一个
const OPT_UI = [
  ['shuai', '甩牌', [[true, '甩牌'], [false, '不甩牌']]],
  ['baoting', '听牌', [[true, '报听'], [false, '悄悄胡']]],
  ['zfb', '中发白', [[true, '开启'], [false, '关闭']]],
  ['hsf', '黑三风', [[true, '开启'], [false, '关闭']]],
  ['qd', '七对', [[true, '开启'], [false, '关闭']]],
  ['jiang', '将牌', [['none', '无将牌'], ['147h', '一四七硬将'], ['147r', '一四七软将'], ['258h', '二五八硬将'], ['258r', '二五八软将'], ['369h', '三六九硬将'], ['369r', '三六九软将']]],
  ['zui', '嘴子（飞）', [['none', '无嘴子'], ['xj', '小鸡飞'], ['jd', '鸡蛋双飞'], ['sy', '三幺飞'], ['sj', '三九飞']]],
  ['chi', '吃碰', [['two', '两报'], ['three', '三报'], ['mq', '门清']]],
  ['hu', '胡牌', [['one', '胡一次'], ['two', '胡两次'], ['all', '胡到底']]]
];
const OPT_NOTE = { two: '不能吃，能碰、能杠', three: '能吃、能碰、能杠', mq: '不能吃、不能碰、不能杠', one: '有人自摸一次就结束', two_h: '自摸两次就结束', all: '一直打到牌摸完', xj: '幺鸡（一条）当飞', jd: '幺鸡、一筒当飞', sy: '幺鸡、一万、一筒当飞', sj: '九万、九条、九筒当飞', h: '必须用这几张做将，胡了翻番', r: '用这几张做将就翻番' };
function optsHTML() {
  const o = getLzOpt();
  const notes = [];
  const z = o.zui !== 'none' ? T(OPT_NOTE[o.zui]) : ''; if (z) notes.push(z);
  if (o.jiang !== 'none') notes.push(T(OPT_NOTE[o.jiang.slice(-1)]));
  notes.push(T(OPT_NOTE[o.chi]), T(OPT_NOTE[o.hu === 'two' ? 'two_h' : o.hu]));
  return `<div class="box"><h3>${T('玩法设置')}</h3>${OPT_UI.map(([k, lab, ch]) => `<div class="opt"><div class="ol">${T(lab)}</div><div class="seg">${ch.map(([v, n]) => `<button data-a="lzopt" data-k="${k}" data-v="${String(v)}" class="${o[k] === v ? '' : 'ghost'}">${T(n)}</button>`).join('')}</div></div>`).join('')}
   <div class="note">${notes.map(esc).join(' · ')}</div><div class="note">${T('改了下一局生效。')}</div></div>`;
}
function rulesHTML() { const R = window.MJ_RULES[S.mode]; return '<div class="rules">' + (R[window.I18N.lang] || R.en).map(p => '<p>' + p + '</p>').join('') + '</div>'; }
function renderTutorial() {
  const TT = window.MJ_TUT[S.mode]; const pages = TT[window.I18N.lang] || TT.en;
  const i = Math.max(0, Math.min(pages.length - 1, S.tut || 0)); S.tut = i; const pg = pages[i];
  const ex = (pg.ex || []).map(e => `<div class="tex"><div class="mlds" style="justify-content:flex-start;gap:2px">${tilesHTML(parseTiles(e.c), 'md')}</div><div class="note">${esc(e.cap)}</div></div>`).join('');
  $app.innerHTML = `<div class="home">${langBar()}
   <div class="dots">${pages.map((_, k) => `<span class="${k === i ? 'on' : ''}"></span>`).join('')}</div>
   <div class="box tut"><div class="tno">${T(MODE_NAME[S.mode])} · ${i + 1} / ${pages.length}</div><h3>${esc(pg.t)}</h3>${pg.p.map(t => `<p>${esc(t)}</p>`).join('')}${ex}</div>
   <div class="row">${i > 0 ? `<button data-a="tprev" class="ghost">${T('上一步')}</button>` : `<button data-a="tutx" class="ghost">${T('返回')}</button>`}
   ${i === pages.length - 1 ? (S.tutBack ? `<button data-a="tutx">${T('回到牌桌')}</button>` : `<button data-a="start">${T('开始练习')}</button>`) : `<button data-a="tnext">${T('下一步')}</button>`}</div>
   <button data-a="tutx" class="ghost" style="width:100%;margin-top:10px">${T('关闭')}</button></div>`;
}

// ---------- 牌桌 ----------
let botT = null;
function startGame() {
  if (!S.game || S.game.mode !== S.mode) S.game = S.mode === 'lz' ? new LZG({ scores: loadScores('lz'), getOpts: getLzOpt }) : new Game({ mode: S.mode, scores: loadScores(S.mode) });
  else S.game.deal();
  S.sel = -1; S.swapSel = new Set(); S.screen = 'game'; S.menu = false; S.logN = 0; S.fast = false; S.swapShown = false;
  render(); tick();
}
function tick() {
  clearTimeout(botT); const g = S.game; if (!g || S.screen !== 'game' || S.menu) return;
  if (g.phase === 'over') { saveScores(); return; }
  if (g.phase === 'shuai') { if (BOTS.some(p => !g.shuaiDone[p])) botT = setTimeout(() => { g.aiStep(BOTS); after(); }, 300); return; }
  if (g.phase === 'swap' || g.phase === 'que') {
    const pend = g.phase === 'swap' ? BOTS.some(p => !g.swapSel[p]) : BOTS.some(p => g.que[p] == null);
    if (pend) botT = setTimeout(() => { g.aiStep(BOTS); after(); }, 300);
    return;
  }
  const w = g.wait; if (!w) return;
  const botNeed = w.type === 'claim' ? Object.keys(w.opts).some(k => +k !== 0 && !w.ans[k]) : w.p !== 0;
  // 兰州：报听以后手牌不能动，没有胡和杠可选时自动打出摸到的牌
  if (!botNeed && g.mode === 'lz' && w.type === 'discard' && g.ting[0] && g.drawn != null) {
    const o = g.selfOpts(0); if (!o.hu && !o.agang.length && !o.bgang.length) botT = setTimeout(() => { if (g.discard(0, g.drawn)) { S.sel = -1; after(); } }, 650);
    return;
  }
  if (!botNeed) return;
  const meOut = !g.alive(0);
  botT = setTimeout(() => { g.aiStep(BOTS); after(); }, meOut ? 260 : (w.type === 'claim' ? 450 : 700));
}
const ACT = { peng: '碰', mgang: '杠', agang: '暗杠', bgang: '补杠', hu: '胡', chi: '吃', ting: '报听' };
function after() {
  const g = S.game;
  // 别人碰杠胡时提示一下
  const news = g.log.slice(S.logN); S.logN = g.log.length;
  const big = news.filter(x => ACT[x.act]);
  if (big.length) {
    const x = big[big.length - 1];
    if (x.act === 'hu') toast(x.zimo ? T('{0} 自摸胡了！', nameOf(x.p)) : T('{0} 胡了 {1} 打的牌', nameOf(x.p), nameOf(x.from)));
    else toast(nameOf(x.p) + ' · ' + T(ACT[x.act]));
  }
  if (g.phase === 'que' && !S.swapShown && g.got[0]) {
    S.swapShown = true; const off = [1, 3, 2][g.swapDir]; const giver = (4 - off) % 4;
    toast(T('换三张：{0} 给了你 {1}', nameOf(giver), g.got[0].map(tileName).join(window.I18N.and())));
  }
  if (g.phase === 'over') S.sel = -1;
  render(); tick();
}
function oppHTML(p, pos) {
  const g = S.game; const w = g.won[p];
  const turn = g.phase === 'play' && g.wait && (g.wait.type === 'discard' ? g.wait.p === p : g.wait.opts && g.wait.opts[p] && !g.wait.ans[p]);
  const q = g.mode === 'xz' && g.que[p] != null && g.phase !== 'swap' && g.phase !== 'que' ? `<span class="bdg que">${T('缺{0}', T(SUITN[g.que[p]]))}</span>` : '';
  const lz = g.mode === 'lz';
  const won = lz ? (w ? `<span class="bdg won">${T('胡')}×${w}</span>` : '') + (g.ting[p] ? `<span class="bdg ting">${T('已报听')}</span>` : '') : w ? `<span class="bdg won">${T('已胡')}</span>` : '';
  const ld = g.lastDiscard && g.lastDiscard.p === p && g.wait && g.wait.type === 'claim' ? g.discards[p].length - 1 : -1;
  return `<div class="op ${pos}"><div class="who ${turn ? 'turn' : ''}"><div class="av">${w ? '★' : '🙂'}</div><span>${esc(nameOf(p))}</span></div>
    <div class="who">${q}${won}${w && !lz ? '' : `<span class="bdg">${T('{0}张', g.hands[p].length)}</span>`}</div>
    ${meldsHTML(p, 'sm')}${lz ? shuaiHTML(p) : ''}
    ${!lz && w && w.tile != null ? `<div class="who">${T('胡')} ${tileHTML(w.tile, 'sm hot')}</div>` : ''}
    <div class="dis">${g.discards[p].map((t, i) => tileHTML(t, 'sm' + (i === ld ? ' hot' : ''))).join('')}</div></div>`;
}
function shuaiHTML(p) { const s = S.game.shuai[p]; return s.length ? `<div class="shp">${T('甩')}：${tilesHTML(s, 'sm')}</div>` : ''; }
function meldsHTML(p, size) {
  const ms = S.game.melds[p]; if (!ms.length) return '';
  return `<div class="mlds">${ms.map(m => `<div class="mld">${m.t === 'chi' ? tilesHTML(m.tiles, size) : m.t === 'agang' ? tileHTML(m.tile, size + ' back') + tileHTML(m.tile, size) + tileHTML(m.tile, size) + tileHTML(m.tile, size + ' back') : tilesHTML(new Array(m.t === 'peng' ? 3 : 4).fill(m.tile), size)}</div>`).join('')}</div>`;
}
// 我的手牌显示顺序：缺的那门放最后，刚摸的牌单独放右边
function myView() {
  const g = S.game; let h = g.hands[0].slice(); let drawn = null;
  if (g.wait && g.wait.type === 'discard' && g.wait.p === 0 && g.drawn != null && h.indexOf(g.drawn) >= 0 && h.length % 3 === 2) { h.splice(h.indexOf(g.drawn), 1); drawn = g.drawn; }
  const q = g.mode === 'xz' ? g.que[0] : null;
  h.sort((a, b) => ((M.suit(a) === q) - (M.suit(b) === q)) || a - b);
  if (drawn != null) h.push(drawn);
  return { tiles: h, drawnAt: drawn != null ? h.length - 1 : -1 };
}
function myTurn() { const g = S.game; return g.phase === 'play' && g.wait && g.wait.type === 'discard' && g.wait.p === 0; }
function tingHTML(hand) {
  const g = S.game; if (!g.alive(0) || g.phase !== 'play') return '';
  if (hand.length % 3 !== 1 || !g.queOK(0, hand)) return '';
  const ws = g.mode === 'lz' ? L.waits(hand, g.meldN(0), g.O) : M.waits(hand, g.mode, g.melds[0].length, g.mode === 'xz' ? g.que[0] : null);
  return ws.length ? `<div class="ting">${T('听')}：${tilesHTML(ws, 'sm')}</div>` : '';
}
function renderGame() {
  const g = S.game; const v = myView(); const que = g.mode === 'xz' ? g.que[0] : null;
  const W = Math.min(window.innerWidth || 390, 620) - 14; const n = Math.max(v.tiles.length, 1);
  const z = Math.max(0.55, Math.min(1.15, ((W - (v.drawnAt >= 0 ? 10 : 0)) / n - 2) / 34));
  const mustQue = myTurn() && g.mustDiscardQue(0);
  const handH = v.tiles.map((t, i) => {
    let c = '';
    if (g.phase === 'swap') c = S.swapSel.has(i) ? 'sel' : '';
    else if (g.phase === 'shuai') c = S.swapSel.has(i) ? 'sel' : (!g.shuaiDone[0] && L.SHUAI_OK.indexOf(t) < 0 ? 'dim' : '');
    else if (g.mode === 'lz' && g.ting[0] && myTurn() && i !== v.drawnAt) c = 'dim';
    else if (i === S.sel) c = 'sel';
    if (i === v.drawnAt) c += ' drawn';
    if (que != null && M.suit(t) === que && g.phase === 'play') c += ' queT';
    return tileHTML(t, c, `data-i="${i}" style="--z:${z.toFixed(3)}"`);
  }).join('');
  // 中间：剩几张、刚打出的牌
  let last = '';
  if (g.wait && g.wait.type === 'claim') last = `<div class="last">${tileHTML(g.wait.tile, 'lg hot')}<span>${esc(nameOf(g.wait.from))} ${g.wait.rob ? T('补杠') : T('打出')}</span></div>`;
  else if (g.lastDiscard && g.phase === 'play') last = `<div class="last" style="opacity:.7">${tileHTML(g.lastDiscard.t, 'md')}<span>${esc(nameOf(g.lastDiscard.p))}</span></div>`;
  let bar = '', extra = '';
  if (g.phase === 'shuai') {
    if (!g.shuaiDone[0]) {
      const n = S.swapSel.size;
      bar = `<span class="tip">${T('甩牌：可以甩幺九和字牌，张数要是3的倍数')}</span><button data-a="shuaihelp" class="ghost">${T('帮我选')}</button><button data-a="shuainone" class="ghost">${T('不甩')}</button><button data-a="shuaiok" ${n && n % 3 === 0 ? '' : 'disabled'}>${T('甩这{0}张', n)}</button>`;
    } else bar = `<span class="tip">${T('等其他人甩牌…')}</span>`;
  } else if (g.phase === 'swap') {
    if (!g.swapSel[0]) {
      const sel = [...S.swapSel].map(i => v.tiles[i]); const ok = sel.length === 3 && new Set(sel.map(M.suit)).size === 1;
      bar = `<span class="tip">${T('换三张：选同一门的3张牌')}</span><button data-a="swaphelp" class="ghost">${T('帮我选')}</button><button data-a="swapok" ${ok ? '' : 'disabled'}>${T('确定')}</button>`;
    } else bar = `<span class="tip">${T('等其他人选牌…')}</span>`;
  } else if (g.phase === 'que') {
    if (g.que[0] == null) {
      const rec = M.aiQue(g.hands[0]);
      bar = `<span class="tip">${T('定缺：这一门的牌要全部打掉')}</span>` + [0, 1, 2].map(s => `<button data-a="que" data-s="${s}" class="${s === rec ? '' : 'ghost'}">${T('缺{0}', T(SUITN[s]))}</button>`).join('');
    } else bar = `<span class="tip">${T('等其他人定缺…')}</span>`;
  } else if (g.phase === 'play') {
    const w = g.wait;
    if (!g.alive(0)) {
      bar = `<span class="tip">${T('你已经胡了，其他人接着打')}</span><button data-a="fast">${T('直接看结果')}</button>`;
    } else if (myTurn()) {
      const o = g.selfOpts(0);
      const selT = S.sel >= 0 ? v.tiles[S.sel] : null;
      const canTing = g.mode === 'lz' && o.ting && selT != null && o.ting.indexOf(selT) >= 0;
      bar = (o.hu ? `<button data-a="zimo" class="hu">${T('胡')}</button>` : '') +
        o.agang.concat(o.bgang).map(t => `<button data-a="gang" data-t="${t}" class="ghost">${T('杠')} ${esc(tileName(t))}</button>`).join('') +
        (g.mode === 'lz' && g.ting[0] ? `<button data-a="discard" data-drawn="1">${T('打出摸到的牌')}</button>` :
        (canTing ? `<button data-a="ting" class="hu">${T('报听')}</button>` : '') + `<button data-a="hint" class="ghost">${T('提示')}</button><button data-a="discard" class="${canTing ? 'ghost' : ''}" ${S.sel >= 0 ? '' : 'disabled'}>${canTing ? T('不报听，出牌') : T('出牌')}</button>`);
      if (g.mode === 'lz' && o.ting && o.ting.length && !canTing) extra = `<div class="ting" style="color:#7fd47f">${T('能报听了：选一张打出去就听牌')}</div>`;
      if (extra) { }
      else if (mustQue) extra = `<div class="ting" style="color:#c9a6ff">${T('先把缺的{0}打完', T(SUITN[que]))}</div>`;
      else if (S.sel >= 0) { const h2 = g.hands[0].slice(); h2.splice(h2.indexOf(v.tiles[S.sel]), 1); extra = tingHTML(h2).replace('class="ting">', 'class="ting">' + T('打这张') + ' · '); }
    } else if (w && w.type === 'claim' && w.opts[0] && !w.ans[0]) {
      const LB = { hu: ['胡', 'hu'], gang: ['杠', 'ghost'], peng: ['碰', 'ghost'], pass: ['过', 'ghost'] };
      bar = `<span class="ctile">${tileHTML(w.tile, 'md hot')}</span>` + w.opts[0].map(a => a === 'chi' ? w.chi[0].map((two, k) => `<button data-a="claim" data-c="chi" data-k="${k}" class="ghost">${T('吃')} ${M.sortTiles(two.concat([w.tile])).map(x => M.num(x)).join('')}</button>`).join('') : `<button data-a="claim" data-c="${a}" class="${LB[a][1]}">${T(LB[a][0])}</button>`).join('');
    } else bar = `<span class="tip">${w && w.type === 'discard' ? T('等{0}…', esc(nameOf(w.p))) : T('等其他人…')}</span>`;
    if (!extra) extra = tingHTML(g.hands[0]);
  }
  const menu = S.menu ? `<div class="ov" data-a="menux"><div class="dlg" data-stop="1"><h3>${T('菜单')}</h3>
     <button data-a="tutg" class="ghost" style="width:100%;margin:4px 0">${T('新手教程')}</button>
     <button data-a="redeal" class="ghost" style="width:100%;margin:4px 0">${T('重新发牌')}</button>
     <button data-a="home" class="ghost" style="width:100%;margin:4px 0">${T('回首页')}</button>
     <button data-a="menux" style="width:100%;margin:4px 0">${T('继续')}</button></div></div>` : '';
  const myQ = que != null && g.phase !== 'swap' && g.phase !== 'que' ? `<span class="bdg que">${T('缺{0}', T(SUITN[que]))}</span>` : '';
  $app.innerHTML = `<div class="top"><span class="lv">${T(MODE_NAME[g.mode])} · ${T('第{0}局', g.roundNo)}</span><span>${T('我的积分')} <b>${g.scores[0]}</b></span><button data-a="menu" class="ghost">${T('菜单')}</button></div>
   <div class="table mj">
     ${oppHTML(2, 'o2')}${oppHTML(3, 'o3')}${oppHTML(1, 'o1')}
     <div class="ctr"><div class="wallc">${T('剩{0}张', g.wall.length)}</div>${last}</div>
     <div class="medis"><div class="dis">${g.discards[0].map((t, i) => tileHTML(t, 'sm' + (g.wait && g.wait.type === 'claim' && g.wait.from === 0 && i === g.discards[0].length - 1 ? ' hot' : ''))).join('')}</div></div>
   </div>
   <div class="mymld"><div class="who ${myTurn() ? 'turn' : ''}" style="font-size:12px">${esc(nameOf(0))} ${myQ}${g.mode === 'lz' ? (g.won[0] ? `<span class="bdg won">${T('胡')}×${g.won[0]}</span>` : '') + (g.ting[0] ? `<span class="bdg ting">${T('已报听')}</span>` : '') + (g.bath[0] ? `<span class="bdg bath">${T('洗澡')}</span>` : '') : g.won[0] ? `<span class="bdg won">${T('已胡')}</span>` : ''}</div>${meldsHTML(0, 'md')}${g.mode === 'lz' ? shuaiHTML(0) : ''}</div>
   ${extra}
   <div class="mjhand">${handH}</div>
   <div class="bar mjbar">${bar}</div>${g.phase === 'over' ? overHTML() : ''}${menu}`;
}
function overHTML() {
  const g = S.game, r = g.result; const u = getUnit(); const sep = window.I18N.lang === 'zh' ? '、' : ', ';
  const lz = g.mode === 'lz';
  const title = lz ? (r.draw ? T('荒庄：牌摸完了，没人胡') : r.huang ? T('牌摸完了，这局结束') : r.won[0] ? T('你胡牌了！') : T('这局结束了')) : r.won[0] ? T('你胡牌了！') : r.draw ? T('流局：牌摸完了，没人胡') : T('这局结束了');
  const winsH = lz && r.wins.length ? `<div class="wins">${r.wins.map(w => `<div>${esc(nameOf(w.p))} ${tileHTML(w.tile, 'sm')} ${esc(w.zimo ? T('自摸') : T('胡 {0} 的牌', nameOf(w.from)))} · ${esc(w.names.filter(x => x !== '自摸').map(fanName).join(sep))} · ×${w.mult}</div>`).join('')}</div>` : '';
  const rows = [0, 1, 2, 3].map(p => {
    const w = r.won[p];
    let info = '';
    if (lz) info = '';
    else if (w) info = (w.zimo ? T('自摸') : T('胡 {0} 的牌', nameOf(w.from))) + ' · ' + w.names.filter(x => x !== '自摸').map(fanName).join(sep) + ' · ' + (g.mode === 'xz' ? T('{0}番 ×{1}', w.fan, w.mult) : '×' + w.mult);
    else if (r.chk && r.chk.pig.indexOf(p) >= 0) info = T('花猪：缺的那门没打完');
    else if (r.chk && r.chk.ting.indexOf(p) >= 0) info = T('听牌了');
    else if (r.chk) info = T('没听牌');
    const d = r.delta[p];
    return `<div class="r"><span>${esc(nameOf(p))}${info ? `<div class="fn">${esc(info)}</div>` : ''}</span><span style="color:${d >= 0 ? '#7fd47f' : '#ff8a80'}">${sg(d)}${u ? ' (' + sg(d * u) + ')' : ''}</span><span>${sg(g.scores[p])}${u ? ' (' + sg(g.scores[p] * u) + ')' : ''}</span></div>`;
  }).join('');
  // 账单：同一对人、同一个原因合在一起
  const agg = {}; r.ledger.forEach(l => { const k = l.from + '>' + l.to + '>' + l.why; agg[k] = (agg[k] || 0) + l.amt; });
  const lines = Object.keys(agg).map(k => { const [f, t, why] = k.split('>'); return `<div>${esc(nameOf(+f))} → ${esc(nameOf(+t))}：${agg[k]}${u ? ' (' + fmtNum(agg[k] * u) + ')' : ''} · ${esc(T(why))}</div>`; }).join('');
  return `<div class="ov"><div class="dlg res"><h3>${title}</h3>
    ${winsH}<div class="r"><b>${T('玩家')}</b><b>${T('本局得分')}</b><b>${T('总分')}</b></div>${rows}
    ${lines ? `<h4 style="margin:8px 0 0">${T('谁给谁')}</h4><div class="ledg">${lines}</div>` : ''}
    ${u ? `<div class="note">${T('每分算多少')}：${fmtNum(u)} · ${T('只记分，不收钱、不转钱。算分规则在新手教程最后一页。')}</div>` : ''}
    <div class="btns"><button data-a="home" class="ghost">${T('回首页')}</button><button data-a="again">${T('再来一局')}</button></div></div></div>`;
}

// ---------- 点击 ----------
document.addEventListener('click', e => {
  const tEl = e.target.closest('.mjhand .tl');
  if (tEl && S.screen === 'game') { tapTile(+tEl.dataset.i); return; }
  const b = e.target.closest('[data-a]'); if (!b) return;
  if (b.dataset.stop && e.target.closest('[data-a]') === b) return;
  const a = b.dataset.a; const g = S.game;
  if (b.tagName === 'A') e.preventDefault();
  switch (a) {
    case 'lang': window.I18N.set(b.dataset.l); render(); break;
    case 'mode': S.mode = b.dataset.m; try { localStorage.setItem('mj_mode', S.mode); } catch (e2) { } S.showRules = false; render(); break;
    case 'rules': S.showRules = !S.showRules; render(); break;
    case 'tyopen': window.Tally.open(b.dataset.k); S.screen = 'tally'; render(); window.scrollTo(0, 0); break;
    case 'tut': S.tut = 0; S.tutBack = null; S.screen = 'tutorial'; render(); window.scrollTo(0, 0); break;
    case 'tutg': S.tut = 0; S.tutBack = 'game'; S.menu = false; S.screen = 'tutorial'; clearTimeout(botT); render(); break;
    case 'tnext': S.tut++; render(); window.scrollTo(0, 0); break;
    case 'tprev': S.tut--; render(); window.scrollTo(0, 0); break;
    case 'tutx': S.screen = S.tutBack || 'home'; S.tutBack = null; render(); tick(); break;
    case 'start': case 'again': startGame(); break;
    case 'reset': if (confirm(T('把积分清零吗？'))) { try { localStorage.removeItem('mj_scores_' + S.mode); } catch (e2) { } if (S.game && S.game.mode === S.mode) S.game = null; render(); } break;
    case 'home': clearTimeout(botT); S.menu = false; S.screen = 'home'; saveScores(); render(); break;
    case 'menu': S.menu = true; clearTimeout(botT); render(); break;
    case 'menux': if (e.target === b || b.tagName === 'BUTTON') { S.menu = false; render(); tick(); } break;
    case 'redeal': S.menu = false; startGame(); break;
    case 'lzopt': { const k = b.dataset.k; let v = b.dataset.v; if (v === 'true') v = true; else if (v === 'false') v = false; setLzOpt(k, v); render(); break; }
    case 'shuaihelp': { const v = myView(); const pick = L.aiShuai(g.hands[0], g.O); const s = new Set(); pick.forEach(t => { for (let i = 0; i < v.tiles.length; i++) if (v.tiles[i] === t && !s.has(i)) { s.add(i); break; } }); S.swapSel = s; if (!pick.length) toast(T('现在甩牌没好处，建议不甩')); render(); break; }
    case 'shuainone': if (g.doShuai(0, [])) { S.swapSel = new Set(); after(); } break;
    case 'shuaiok': { const v = myView(); if (g.doShuai(0, [...S.swapSel].map(i => v.tiles[i]))) { S.swapSel = new Set(); after(); } else toast(T('甩牌：可以甩幺九和字牌，张数要是3的倍数')); break; }
    case 'ting': { if (!myTurn() || S.sel < 0) break; const t = myView().tiles[S.sel]; if (g.discard(0, t, true)) { S.sel = -1; after(); } break; }
    case 'swaphelp': { const v = myView(); const pick = M.aiSwap(g.hands[0]); const s = new Set(); pick.forEach(t => { for (let i = 0; i < v.tiles.length; i++) if (v.tiles[i] === t && !s.has(i)) { s.add(i); break; } }); S.swapSel = s; render(); break; }
    case 'swapok': { const v = myView(); const ts = [...S.swapSel].map(i => v.tiles[i]); if (g.swap(0, ts)) { S.swapSel = new Set(); after(); } else toast(T('要选同一门的3张牌')); break; }
    case 'que': if (g.setQue(0, +b.dataset.s)) after(); break;
    case 'zimo': if (g.hu(0)) { S.sel = -1; after(); } break;
    case 'gang': if (g.gang(0, +b.dataset.t)) { S.sel = -1; after(); } break;
    case 'hint': { if (!myTurn()) break; if (g.mode === 'lz') { const o = g.selfOpts(0); let t; if (o.ting.length) { let bn = -1; o.ting.forEach(x => { const h = g.hands[0].slice(); h.splice(h.indexOf(x), 1); const n = L.waits(h, g.meldN(0), g.O).length; if (n > bn) { bn = n; t = x; } }); } else t = L.aiDiscard(g.hands[0], g.meldN(0), g.O, g.visible()); S.sel = myView().tiles.lastIndexOf(t); render(); break; }
      const t = M.aiDiscard(g.hands[0], g.melds[0].length, g.mode, g.mode === 'xz' ? g.que[0] : null, g.visible()); const v = myView(); S.sel = v.tiles.lastIndexOf(t); render(); break; }
    case 'discard': if (b.dataset.drawn && g.drawn != null) { if (g.discard(0, g.drawn)) { S.sel = -1; after(); } break; } doDiscard(); break;
    case 'claim': if (g.answer(0, b.dataset.c, +(b.dataset.k || 0))) after(); break;
    case 'fast': { clearTimeout(botT); let k = 0; while (g.phase !== 'over' && k++ < 5000) { if (!g.aiStep(BOTS)) break; } S.logN = g.log.length; after(); break; }
  }
});
function tapTile(i) {
  const g = S.game; if (!g) return;
  if (g.phase === 'shuai' && !g.shuaiDone[0]) {
    const t = myView().tiles[i]; if (L.SHUAI_OK.indexOf(t) < 0) { toast(T('甩牌：可以甩幺九和字牌，张数要是3的倍数')); return; }
    if (S.swapSel.has(i)) S.swapSel.delete(i); else S.swapSel.add(i);
    render(); return;
  }
  if (g.phase === 'swap' && !g.swapSel[0]) {
    if (S.swapSel.has(i)) S.swapSel.delete(i);
    else { if (S.swapSel.size >= 3) S.swapSel.delete([...S.swapSel][0]); S.swapSel.add(i); }
    render(); return;
  }
  if (!myTurn()) return;
  if (g.mode === 'lz' && g.ting[0] && i !== myView().drawnAt) { toast(T('报听以后只能打摸到的牌')); return; }
  if (S.sel === i) return doDiscard();
  S.sel = i; render();
}
function doDiscard() {
  const g = S.game; if (!myTurn() || S.sel < 0) return;
  const t = myView().tiles[S.sel];
  if (g.mustDiscardQue(0) && M.suit(t) !== g.que[0]) { toast(T('先把缺的{0}打完', T(SUITN[g.que[0]]))); return; }
  if (g.discard(0, t)) { S.sel = -1; after(); }
}
window.addEventListener('resize', () => { if (S.screen === 'game') render(); });
window.Tally.mount({ isOpen: () => S.screen === 'tally', render: () => render(), back: () => { S.screen = 'home'; render(); window.scrollTo(0, 0); } });
window.__mj = { S, render, startGame, tick };
render();
})();
