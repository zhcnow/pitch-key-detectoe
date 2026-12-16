// 三个游戏之间的大切换（掼蛋 / 斗地主 / 麻将）。点一下整页换成另一个游戏。
(function (G) {
'use strict';
const L = {
  zh: [['掼蛋', '4人 · 两副牌'], ['斗地主', '3人 · 一副牌'], ['麻将', '4人 · 多种玩法'], '选游戏'],
  en: [['Guandan', '4 players · 2 decks'], ['Dou Dizhu', '3 players · 1 deck'], ['Mahjong', '4 players · several modes'], 'Pick a game'],
  pt: [['Guandan', '4 jogadores · 2 baralhos'], ['Dou Dizhu', '3 jogadores · 1 baralho'], ['Mahjong', '4 jogadores · vários modos'], 'Escolha o jogo'],
  sr: [['Guandan', '4 igrača · 2 špila'], ['Dou Dizhu', '3 igrača · 1 špil'], ['Mahjong', '4 igrača · više načina'], 'Izaberi igru'],
  ms: [['Guandan', '4 pemain · 2 dek'], ['Dou Dizhu', '3 pemain · 1 dek'], ['Mahjong', '4 pemain · beberapa mod'], 'Pilih permainan']
};
const ICON = ['♠', '♛', '🀄'];
// cur: 0 掼蛋 1 斗地主 2 麻将；root: 从当前页面到掼蛋目录的相对路径（'' 或 '../'）
function html(cur, lang, root) {
  const t = L[lang] || L.zh;
  const href = [root + 'index.html', root + 'doudizhu/index.html', root + 'majiang/index.html'];
  return '<div class="gsw"><div class="gsw-h">' + t[3] + '</div><div class="gsw-r">' + t.slice(0, 3).map((x, i) =>
    (i === cur ? '<div class="gsw-b on">' : '<a class="gsw-b" href="' + href[i] + '">') +
    '<span class="gsw-i">' + ICON[i] + '</span><span class="gsw-n">' + x[0] + '</span><span class="gsw-s">' + x[1] + '</span>' +
    (i === cur ? '</div>' : '</a>')).join('') + '</div></div>';
}
const CSS = '.gsw{margin:0 0 12px}.gsw-h{font-size:12px;opacity:.6;text-align:center;margin-bottom:6px}' +
  '.gsw-r{display:flex;gap:8px}.gsw-b{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:10px 4px;border-radius:14px;background:rgba(255,255,255,.08);border:2px solid rgba(255,255,255,.15);color:#f4efe6;text-decoration:none;min-height:78px;text-align:center}' +
  '.gsw-b.on{background:#e9b44c;border-color:#e9b44c;color:#2a1d05}.gsw-i{font-size:22px;line-height:1}.gsw-n{font-weight:800;font-size:16px}.gsw-s{font-size:11px;opacity:.75}';
G.GameSwitch = { html, CSS };
if (typeof document !== 'undefined' && document.head) { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); }
})(window);
