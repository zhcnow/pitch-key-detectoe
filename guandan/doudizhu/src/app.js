(function () {
'use strict';
const D = window.DDZ, Game = window.DDZGame, T = window.I18N.T;
const $app = document.getElementById('app');
const VERSION = 'v1.1 · 2027-01-02';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const AI_NAMES = { zh: ['电脑阿强', '电脑阿福'], en: ['Bot Max', 'Bot Zoe'], pt: ['Robô Max', 'Robô Zoe'], sr: ['Bot Maks', 'Bot Zoja'], ms: ['Bot Amir', 'Bot Siti'] };
const S = { screen: 'home', name: localStorage.getItem('gd_name') || '', tut: 0, sel: new Set(), hintI: -1, menu: false, showRules: false, game: null, msg: '' };
function loadScores() { try { const a = JSON.parse(localStorage.getItem('ddz_scores')); if (Array.isArray(a) && a.length === 3) return a; } catch (e) { } return [0, 0, 0]; }
function getUnit() { const n = parseFloat(localStorage.getItem('ddz_unit')); return isFinite(n) && n > 0 ? n : 0; }
const fmtNum = n => String(Math.round(n * 100) / 100);
function saveScores() { try { localStorage.setItem('ddz_scores', JSON.stringify(S.game ? S.game.scores : [0, 0, 0])); } catch (e) { } }
let toastT;
function toast(t) {
  let el = document.querySelector('.toast');
  if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); }
  el.textContent = t; el.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => { el.style.display = 'none'; }, 2200);
}
function nameOf(p) { if (p === 0) { const n = (S.name || '').trim().slice(0, 8); return n || T('你'); } return (AI_NAMES[window.I18N.lang] || AI_NAMES.zh)[p - 1]; }
const TYPE = { single: '单张', pair: '对子', triple: '三张', triple1: '三带一', triple2: '三带二', straight: '顺子', pairs: '连对', plane: '飞机', plane1: '飞机带单', plane2: '飞机带对', four2: '四带二', four22: '四带两对', bomb: '炸弹', rocket: '王炸' };

function cardHTML(id, cls, style) {
  const c = D.card(id); const zh = window.I18N.lang === 'zh';
  let k = 'card ' + (cls || '');
  if (c.r >= 16) return '<div class="' + k + ' jk' + (c.r === 17 ? ' big' : '') + (zh ? '' : ' jkl') + '" data-id="' + id + '" style="' + (style || '') + '">' + (zh ? (c.r === 17 ? '大王' : '小王') : (c.r === 17 ? 'JK★' : 'JK')) + '</div>';
  if (c.s === 1 || c.s === 3) k += ' red';
  return '<div class="' + k + '" data-id="' + id + '" style="' + (style || '') + '">' + D.rname(c.r) + '<span class="su">' + D.SUIT[c.s] + '</span></div>';
}
function miniCards(ids, big) { return '<div class="mini' + (big ? ' big' : '') + '">' + ids.map(id => cardHTML(id)).join('') + '</div>'; }
// 'S3 H10 SJ sj BJ' → 牌的 id（教程用）
function parseCards(str) {
  const SU = { S: 0, H: 1, C: 2, D: 3 }, RV = { J: 11, Q: 12, K: 13, A: 14, '2': 15 };
  return str.split(' ').map(t => { if (t === 'sj') return 52; if (t === 'BJ') return 53; const r = RV[t.slice(1)] || +t.slice(1); return SU[t[0]] * 13 + r - 3; });
}
function langBar() {
  const L = window.I18N.lang;
  return `<div class="langs">${[['zh', '中文'], ['en', 'English'], ['pt', 'Português'], ['sr', 'Srpski'], ['ms', 'Melayu']].map(([k, n]) => `<button data-a="lang" data-l="${k}" class="${k === L ? '' : 'ghost'}">${n}</button>`).join('')}</div>`;
}
function render() {
  document.documentElement.lang = { zh: 'zh-CN', en: 'en', pt: 'pt-BR', sr: 'sr-Latn', ms: 'ms-MY' }[window.I18N.lang];
  document.title = T('斗地主 · 好友局');
  if (S.screen === 'tutorial') return renderTutorial();
  if (S.screen === 'game') return renderGame();
  if (S.screen === 'tally') { $app.innerHTML = window.Tally.html(); return; }
  return renderHome();
}
function renderHome() {
  const sc = loadScores();
  $app.innerHTML = `<div class="home">${window.GameSwitch.html(1, window.I18N.lang, '../')}${langBar()}
   <div class="logo">${T('斗地主 · 好友局')}</div><div class="sub">${T('三人一副牌 · 一个地主对两个农民')}</div>
   ${window.Tally.entryHTML('ddz')}
   <div class="box"><h3>${T('你的名字')}</h3><input id="nm" type="text" autocomplete="nickname" enterkeyhint="done" placeholder="${esc(T('输入名字'))}" value="${esc(S.name)}"></div>
   <div class="box"><h3>${T('单机练习')}</h3><button data-a="start" style="width:100%">${T('和两个电脑打')}</button>
     <div class="note">${T('我的积分')}：<b>${sc[0]}</b> ${sc.some(x => x) ? `· <a href="#" data-a="reset" style="color:#e9b44c">${T('清零')}</a>` : ''}</div>
     <div class="note">${T('联网对战和蓝牙对战会在下一版加上。')}</div></div>
   <div class="box"><h3>💰 ${T('记分结算')}</h3><div class="row" style="align-items:center"><span style="flex:0 0 auto">${T('每分算多少')}</span><input id="dunit" inputmode="decimal" maxlength="7" placeholder="0" value="${getUnit() || ''}"></div>
     <div class="note">${T('只记分，不收钱、不转钱。算分规则在新手教程最后一页。')}</div></div>
   <div class="box"><h3 data-a="rules" style="cursor:pointer">${T('规则说明')} ${S.showRules ? '▲' : '▼'}</h3>${S.showRules ? rulesHTML() : ''}</div>
   <div class="box hl"><h3>${T('新手教程')}</h3><div class="note" style="margin:0 0 10px">${T('从零学会斗地主，几分钟就能上手')}</div><button data-a="tut" style="width:100%">${T('开始学')}</button></div>
   <div class="note" style="text-align:center">${T('版本')} ${VERSION}</div></div>`;
  const du = document.getElementById('dunit');
  if (du) du.onchange = () => { const n = parseFloat(String(du.value).replace(',', '.')); try { localStorage.setItem('ddz_unit', isFinite(n) && n > 0 ? String(Math.min(n, 1e6)) : '0'); } catch (e) { } };
  const nm = document.getElementById('nm');
  if (nm) { let comp = false; const cut = () => { const a = Array.from(nm.value); if (a.length > 8) nm.value = a.slice(0, 8).join(''); S.name = nm.value; try { localStorage.setItem('gd_name', S.name); } catch (e) { } };
    nm.addEventListener('compositionstart', () => { comp = true; }); nm.addEventListener('compositionend', () => { comp = false; cut(); });
    nm.oninput = () => { if (comp) S.name = nm.value; else cut(); }; nm.onblur = () => { comp = false; cut(); }; }
}
function rulesHTML() { return '<div class="rules">' + (window.DDZ_RULES[window.I18N.lang] || window.DDZ_RULES.en).map(p => '<p>' + p + '</p>').join('') + '</div>'; }
function renderTutorial() {
  const pages = window.DDZ_TUT[window.I18N.lang] || window.DDZ_TUT.en;
  const i = Math.max(0, Math.min(pages.length - 1, S.tut || 0)); S.tut = i; const pg = pages[i];
  const ex = (pg.ex || []).map(e => `<div class="tex">${miniCards(parseCards(e.c), true)}<div class="note">${esc(e.cap)}</div></div>`).join('');
  $app.innerHTML = `<div class="home">${langBar()}
   <div class="dots">${pages.map((_, k) => `<span class="${k === i ? 'on' : ''}"></span>`).join('')}</div>
   <div class="box tut"><div class="tno">${i + 1} / ${pages.length}</div><h3>${esc(pg.t)}</h3>${pg.p.map(t => `<p>${esc(t)}</p>`).join('')}${ex}</div>
   <div class="row">${i > 0 ? `<button data-a="tprev" class="ghost">${T('上一步')}</button>` : `<button data-a="tutx" class="ghost">${T('返回')}</button>`}
   ${i === pages.length - 1 ? (S.tutBack ? `<button data-a="tutx">${T('回到牌桌')}</button>` : `<button data-a="start">${T('开始练习')}</button>`) : `<button data-a="tnext">${T('下一步')}</button>`}</div>
   <button data-a="tutx" class="ghost" style="width:100%;margin-top:10px">${T('关闭')}</button></div>`;
}

// ---------- 牌桌 ----------
let botT = null;
function startGame() {
  if (!S.game) S.game = new Game({ scores: loadScores() });
  else { S.game.deal(); }
  S.sel.clear(); S.hintI = -1; S.screen = 'game'; S.menu = false; S.msg = '';
  render(); tick();
}
function tick() {
  clearTimeout(botT); const g = S.game; if (!g || S.screen !== 'game') return;
  if (g.phase === 'over') { saveScores(); return; }
  if (g.turn !== 0) {
    botT = setTimeout(() => {
      const before = g.roundNo; g.redealt = false; g.aiStep();
      if (g.redealt) { S.msg = T('没人叫地主，重新发牌'); toast(S.msg); }
      afterMove(); 
    }, g.phase === 'bid' ? 800 : 900);
  }
}
function afterMove() {
  const g = S.game;
  if (g.phase === 'play' && g.history.length === 0 && g.lord >= 0 && !S.lordShown) { S.lordShown = true; toast(g.lord === 0 ? T('你是地主，先出牌') : T('{0}当了地主', nameOf(g.lord))); }
  if (g.phase === 'bid') S.lordShown = false;
  if (g.turn === 0) { S.hintI = -1; }
  render(); tick();
}
function seatHTML(p, pos) {
  const g = S.game; const n = g.hands[p].length; const lord = g.lord === p;
  const role = g.lord < 0 ? '' : `<div class="role ${lord ? 'lord' : 'farm'}">${lord ? T('地主') : T('农民')}</div>`;
  return `<div class="pl ${pos} ${g.turn === p && g.phase !== 'over' ? 'turn' : ''}"><div class="av ${lord ? 'lordav' : ''}">${lord ? '♛' : '🙂'}</div><div>${esc(nameOf(p))}</div>${role}${p !== 0 ? `<div class="cnt ${n <= 2 && g.phase === 'play' ? 'warn' : ''}">${T('{0}张', n)}</div>` : ''}</div>`;
}
function playHTML(p, pos) {
  const g = S.game; let inner = '';
  if (g.phase === 'bid') {
    const last = g.bidLog.filter(b => b.p === p).slice(-1)[0];
    if (last) inner = `<span class="bub ${/^no/.test(last.act) ? 'nob' : ''}">${T({ call: '叫地主', nocall: '不叫', rob: '抢地主', norob: '不抢' }[last.act])}</span>`;
  } else {
    const lp = g.lastPlay[p];
    if (lp === 'pass') inner = `<span class="pass">${T('不出')}</span>`;
    else if (lp) inner = `<span class="ct">${T(TYPE[lp.c.type])}</span>${miniCards(lp.ids)}`;
  }
  return `<div class="play ${pos}">${inner}</div>`;
}
function renderGame() {
  const g = S.game; const lang = window.I18N.lang;
  const my = g.hands[0];
  const bottom = g.lord >= 0 || g.phase === 'over' ? miniCards(D.sortHand(g.bottom)) : '<div class="mini">' + '<div class="card back"></div>'.repeat(3) + '</div>';
  // 手牌：一排，按屏幕宽度叠起来
  const W = Math.min(window.innerWidth || 390, 560) - 16; const cw = 48; const n = my.length;
  const step = n > 1 ? Math.min(34, (W - cw) / (n - 1)) : 0;
  const handW = cw + step * (n - 1);
  const handHTML = my.map((id, i) => cardHTML(id, S.sel.has(id) ? 'sel' : '', `left:${i * step}px;z-index:${i}`)).join('');
  let bar = '';
  if (g.phase === 'bid' && g.turn === 0) {
    bar = g.bidStage() === 'call' ? `<button data-a="bid" data-y="1">${T('叫地主')}</button><button data-a="bid" data-y="0" class="ghost">${T('不叫')}</button>`
      : `<button data-a="bid" data-y="1">${T('抢地主')}</button><button data-a="bid" data-y="0" class="ghost">${T('不抢')}</button>`;
  } else if (g.phase === 'play' && g.turn === 0) {
    const leading = !g.cur || g.curBy === 0;
    bar = `<button data-a="pass" class="ghost" ${leading ? 'disabled' : ''}>${T('不出')}</button><button data-a="hint" class="ghost">${T('提示')}</button><button data-a="play">${T('出牌')}</button>`;
  } else if (g.phase !== 'over') bar = `<span class="tip">${T('等{0}…', esc(nameOf(g.turn)))}</span>`;
  const over = g.phase === 'over' ? overHTML() : '';
  const menu = S.menu ? `<div class="ov" data-a="menux"><div class="dlg" data-stop="1"><h3>${T('菜单')}</h3>
     <button data-a="tutg" class="ghost" style="width:100%;margin:4px 0">${T('新手教程')}</button>
     <button data-a="redeal" class="ghost" style="width:100%;margin:4px 0">${T('重新发牌')}</button>
     <button data-a="home" class="ghost" style="width:100%;margin:4px 0">${T('回首页')}</button>
     <button data-a="menux" style="width:100%;margin:4px 0">${T('继续')}</button></div></div>` : '';
  $app.innerHTML = `<div class="top"><span class="lv">${T('第{0}局', g.roundNo)} · ${T('倍数')} <b>×${g.mult}</b></span><span>${T('我的积分')} <b>${g.scores[0]}</b></span><button data-a="menu" class="ghost">${T('菜单')}</button></div>
   <div class="table ddz">
     <div class="bottom3"><div class="note" style="margin:0 0 2px;text-align:center">${T('底牌')}</div>${bottom}</div>
     ${seatHTML(1, 'pos1')}${seatHTML(2, 'pos3')}
     ${playHTML(1, 'pa1')}${playHTML(2, 'pa3')}${playHTML(0, 'pa0')}
     ${g.turn === 0 && g.phase !== 'over' ? `<div class="yourturn">${T('轮到你')}</div>` : ''}
     <div class="me">${seatHTML(0, 'pos0')}</div>
   </div>
   <div class="hand"><div class="row1" style="width:${handW}px;height:${78}px">${handHTML}</div></div>
   <div class="bar">${bar}</div>${over}${menu}`;
}
function overHTML() {
  const g = S.game, r = g.result; const meWin = r.lordWin === (g.lord === 0);
  const u = getUnit(); const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + fmtNum(Math.abs(n));
  const rows = [0, 1, 2].map(p => `<div class="r"><span>${esc(nameOf(p))} · ${g.lord === p ? T('地主') : T('农民')}</span><span style="color:${r.delta[p] >= 0 ? '#7fd47f' : '#ff8a80'}">${sg(r.delta[p])}${u ? ' (' + sg(r.delta[p] * u) + ')' : ''}</span><span>${sg(g.scores[p])}${u ? ' (' + sg(g.scores[p] * u) + ')' : ''}</span></div>`).join('');
  const left = [1, 2].filter(p => g.hands[p].length).map(p => `<div class="note">${esc(nameOf(p))}：</div>${miniCards(g.hands[p])}`).join('');
  return `<div class="ov"><div class="dlg"><h3>${meWin ? T('你赢了！') : T('你输了')}</h3>
    <div class="note" style="margin:0 0 8px">${r.lordWin ? T('地主赢了') : T('农民赢了')}${r.spring ? ' · ' + (r.lordWin ? T('春天！倍数翻倍') : T('反春！倍数翻倍')) : ''} · ${T('倍数')} ×${r.mult}</div>
    <div class="r"><b>${T('玩家')}</b><b>${T('本局得分')}</b><b>${T('总分')}</b></div>${rows}
    ${u ? `<div class="note">${T('每分算多少')}：${fmtNum(u)} · ${T('只记分，不收钱、不转钱。算分规则在新手教程最后一页。')}</div>` : ''}
    ${left ? `<h4>${T('剩下的牌')}</h4>${left}` : ''}
    <div class="btns"><button data-a="home" class="ghost">${T('回首页')}</button><button data-a="again">${T('再来一局')}</button></div></div></div>`;
}

// ---------- 点击 ----------
document.addEventListener('click', e => {
  const cardEl = e.target.closest('.hand .card');
  if (cardEl && S.screen === 'game') { const id = +cardEl.dataset.id; if (S.sel.has(id)) S.sel.delete(id); else S.sel.add(id); S.hintI = -1; render(); return; }
  const b = e.target.closest('[data-a]'); if (!b) return;
  if (b.dataset.stop && e.target.closest('[data-a]') === b) return;
  const a = b.dataset.a; const g = S.game;
  if (b.tagName === 'A') e.preventDefault();
  switch (a) {
    case 'lang': window.I18N.set(b.dataset.l); render(); break;
    case 'rules': S.showRules = !S.showRules; render(); break;
    case 'tyopen': window.Tally.open(b.dataset.k); S.screen = 'tally'; render(); window.scrollTo(0, 0); break;
    case 'tut': S.tut = 0; S.tutBack = null; S.screen = 'tutorial'; render(); break;
    case 'tutg': S.tut = 0; S.tutBack = 'game'; S.menu = false; S.screen = 'tutorial'; clearTimeout(botT); render(); break;
    case 'tnext': S.tut++; render(); window.scrollTo(0, 0); break;
    case 'tprev': S.tut--; render(); window.scrollTo(0, 0); break;
    case 'tutx': S.screen = S.tutBack || 'home'; S.tutBack = null; render(); tick(); break;
    case 'start': startGame(); break;
    case 'again': startGame(); break;
    case 'reset': if (confirm(T('把积分清零吗？'))) { try { localStorage.removeItem('ddz_scores'); } catch (e2) { } S.game = null; render(); } break;
    case 'home': clearTimeout(botT); S.menu = false; S.screen = 'home'; saveScores(); render(); break;
    case 'menu': S.menu = true; render(); break;
    case 'menux': if (e.target === b || b.tagName === 'BUTTON') { S.menu = false; render(); } break;
    case 'redeal': S.menu = false; if (g && g.phase !== 'over') { g.first = (g.first + 1) % 3; } startGame(); break;
    case 'bid': if (g && g.turn === 0) { g.redealt = false; g.bid(0, b.dataset.y === '1'); if (g.redealt) toast(T('没人叫地主，重新发牌')); afterMove(); } break;
    case 'pass': if (g && g.pass(0)) { S.sel.clear(); afterMove(); } break;
    case 'hint': {
      if (!g || g.turn !== 0 || g.phase !== 'play') break;
      const cur = g.curBy === 0 ? null : g.cur; const h = D.hints(g.hands[0], cur);
      if (!h.length) { toast(T('没有能压过的牌，点「不出」')); break; }
      S.hintI = (S.hintI + 1) % h.length; S.sel = new Set(h[S.hintI].ids); render(); break;
    }
    case 'play': {
      if (!g || g.turn !== 0) break;
      const ids = [...S.sel]; if (!ids.length) { toast(T('先点手里的牌选中')); break; }
      const c = D.analyze(ids);
      if (!c) { toast(T('这手牌不能这样出')); break; }
      if (!g.play(0, ids)) { toast(T('压不过上家')); break; }
      S.sel.clear(); afterMove(); break;
    }
  }
});
window.addEventListener('resize', () => { if (S.screen === 'game') render(); });

window.Tally.mount({ isOpen: () => S.screen === 'tally', render: () => render(), back: () => { S.screen = 'home'; render(); window.scrollTo(0, 0); } });
window.__ddz = { S, render, startGame };
render();
})();
