// 麻将规则：牌、胡牌判断、番数、电脑的简单判断。两种玩法：xz 四川血战到底，lz 兰州麻将
(function (G) {
'use strict';
// 牌编号 0-8 万，9-17 条，18-26 筒，27-30 东南西北，31-33 中发白
const suit = t => t < 27 ? Math.floor(t / 9) : 3;
const num = t => t % 9 + 1;
const HONOR = ['东', '南', '西', '北', '中', '发', '白'];
function shuffle(a, rnd) { rnd = rnd || Math.random; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function makeWall(mode, rnd) { const n = mode === 'lz' ? 34 : 27; const w = []; for (let t = 0; t < n; t++) for (let k = 0; k < 4; k++) w.push(t); return shuffle(w, rnd); }
function counts(tiles) { const c = new Array(34).fill(0); tiles.forEach(t => c[t]++); return c; }
function sortTiles(a) { return a.slice().sort((x, y) => x - y); }

// 去掉将以后，剩下的能不能全拆成面子。返回拆法里特殊面子（黑三风/中发白）最多的个数，拆不开返回 -1
function sets(c, mode) {
  let i = 0; while (i < 34 && !c[i]) i++;
  if (i >= 34) return 0;
  let best = -1;
  if (c[i] >= 3) { c[i] -= 3; const r = sets(c, mode); c[i] += 3; if (r > best) best = r; }
  if (i < 27 && i % 9 <= 6 && c[i + 1] && c[i + 2]) { c[i]--; c[i + 1]--; c[i + 2]--; const r = sets(c, mode); c[i]++; c[i + 1]++; c[i + 2]++; if (r > best) best = r; }
  if (mode === 'lz' && i >= 27 && i <= 30) {
    for (let a = i + 1; a <= 30; a++) for (let b = a + 1; b <= 30; b++) if (c[a] && c[b]) {
      c[i]--; c[a]--; c[b]--; const r = sets(c, mode); c[i]++; c[a]++; c[b]++; if (r >= 0 && r + 1 > best) best = r + 1;
    }
  }
  if (mode === 'lz' && i === 31 && c[32] && c[33]) { c[31]--; c[32]--; c[33]--; const r = sets(c, mode); c[31]++; c[32]++; c[33]++; if (r >= 0 && r + 1 > best) best = r + 1; }
  return best;
}
// 手里的牌（不含已碰杠的）能不能胡。返回 null 或 {qidui, special, duidui}
function winInfo(hand, mode, meldN) {
  if ((hand.length + meldN * 3) !== 14) return null;
  const c = counts(hand);
  const qidui = meldN === 0 && c.every(x => x % 2 === 0);
  let std = false, special = 0, duidui = false;
  for (let p = 0; p < 34; p++) if (c[p] >= 2) {
    c[p] -= 2; const s = sets(c, mode);
    if (s >= 0) { std = true; if (s > special) special = s; if (c.every(x => x === 0 || x === 3)) duidui = true; }
    c[p] += 2;
  }
  if (!qidui && !std) return null;
  return { qidui, std, special, duidui };
}
// 听哪些牌
function waits(hand, mode, meldN, que) {
  const out = []; const n = mode === 'lz' ? 34 : 27;
  for (let t = 0; t < n; t++) { if (que != null && suit(t) === que) continue; if (winInfo(hand.concat([t]), mode, meldN)) out.push(t); }
  return out;
}
// 血战到底的番数：平胡1番，对对胡+1，七对+2，清一色+2，每个根+1，杠上花/杠上炮/抢杠/海底/自摸各+1，最多6番
const CAP = 6;
function fanXZ(hand, melds, info, extra) {
  const all = hand.concat(...melds.map(m => m.t === 'peng' ? [m.tile, m.tile, m.tile] : [m.tile, m.tile, m.tile, m.tile]));
  const c = counts(all);
  const base = [];
  if (info.qidui) base.push([3, ['七对']]);
  if (info.duidui) base.push(hand.length === 2 ? [3, ['金钩钓']] : [2, ['对对胡']]);
  if (info.std) base.push([1, ['平胡']]);
  base.sort((x, y) => y[0] - x[0]);
  let f = base[0][0]; const names = base[0][1].slice();
  const suits = new Set(all.map(suit)); if (suits.size === 1) { f += 2; names.push('清一色'); }
  const gen = c.filter(x => x === 4).length; if (gen) { f += gen; names.push(gen > 1 ? '根×' + gen : '根'); }
  (extra || []).forEach(e => { f += 1; names.push(e); });
  const fan = Math.min(f, CAP);
  return { fan, mult: Math.pow(2, fan - 1), names };
}
// 兰州麻将的翻倍：七对、每个黑三风、每个中发白各翻一倍
function fanLZ(hand, melds, info) {
  const q = info.qidui ? 1 : 0, sp = info.std ? info.special : 0;
  const names = [];
  let d;
  if (q >= sp && q) { d = 1; names.push('七对'); }
  else if (sp) { d = sp; names.push(sp > 1 ? '风牌×' + sp : '风牌'); }
  else { d = 0; names.push('平胡'); }
  return { fan: d, mult: Math.pow(2, d), names };
}
// ---------- 电脑：用向听数（离听牌还差几步）挑牌 ----------
function shanten(c, meldN, mode) {
  let best = 8;
  const need = 4 - meldN;
  function rec(i, m, t, pair) {
    while (i < 34 && !c[i]) i++;
    if (i >= 34) {
      const mm = Math.min(m, need), tt = Math.min(t, need - mm);
      const s = 2 * (need - mm) - tt - (pair ? 1 : 0);
      if (s < best) best = s; return;
    }
    if (c[i] >= 3) { c[i] -= 3; rec(i, m + 1, t, pair); c[i] += 3; }
    if (i < 27 && i % 9 <= 6 && c[i + 1] && c[i + 2]) { c[i]--; c[i + 1]--; c[i + 2]--; rec(i, m + 1, t, pair); c[i]++; c[i + 1]++; c[i + 2]++; }
    if (mode === 'lz' && i >= 27 && i <= 30) {
      for (let a = i + 1; a <= 30; a++) for (let b = a + 1; b <= 30; b++) if (c[a] && c[b]) { c[i]--; c[a]--; c[b]--; rec(i, m + 1, t, pair); c[i]++; c[a]++; c[b]++; }
    }
    if (mode === 'lz' && i === 31 && c[32] && c[33]) { c[31]--; c[32]--; c[33]--; rec(i, m + 1, t, pair); c[31]++; c[32]++; c[33]++; }
    if (c[i] >= 2) { c[i] -= 2; if (!pair) rec(i, m, t, true); rec(i, m, t + 1, pair); c[i] += 2; }
    if (i < 27 && i % 9 <= 7 && c[i + 1]) { c[i]--; c[i + 1]--; rec(i, m, t + 1, pair); c[i]++; c[i + 1]++; }
    if (i < 27 && i % 9 <= 6 && c[i + 2]) { c[i]--; c[i + 2]--; rec(i, m, t + 1, pair); c[i]++; c[i + 2]++; }
    if (mode === 'lz' && i >= 27 && i <= 30) { for (let a = i + 1; a <= 30; a++) if (c[a]) { c[i]--; c[a]--; rec(i, m, t + 1, pair); c[i]++; c[a]++; } }
    if (mode === 'lz' && i >= 31 && i <= 32) { for (let a = i + 1; a <= 33; a++) if (c[a]) { c[i]--; c[a]--; rec(i, m, t + 1, pair); c[i]++; c[a]++; } }
    c[i]--; rec(i, m, t, pair); c[i]++;
    }
  rec(0, 0, 0, false);
  if (meldN === 0) { const pairs = c.filter(x => x >= 2).length; const q = 6 - Math.min(pairs, 7); if (q < best) best = q; }
  return best;
}
// 挑一张打出去：定缺的花色先打，其次让向听数最小、留下进张最多的
function aiDiscard(hand, meldN, mode, que, visible) {
  const qs = que != null ? hand.filter(t => suit(t) === que) : [];
  if (qs.length) return qs[qs.length - 1];
  const c = counts(hand); let best = null, bs = 99, bu = -1;
  const seen = visible || new Array(34).fill(0);
  const uniq = [...new Set(hand)];
  for (const t of uniq) {
    c[t]--; const s = shanten(c, meldN, mode);
    let useful = 0;
    if (s <= bs) {
      const n = mode === 'lz' ? 34 : 27;
      for (let u = 0; u < n; u++) { if (que != null && suit(u) === que) continue; if (c[u] >= 4) continue; c[u]++; if (shanten(c, meldN, mode) < s) useful += 4 - c[u] + 1 - (seen[u] || 0); c[u]--; }
    }
    // 同样好的时候，先打字牌和边张
    const edge = t >= 27 ? 2 : (num(t) === 1 || num(t) === 9) ? 1 : 0;
    if (s < bs || (s === bs && (useful > bu || (useful === bu && edge > (best >= 27 ? 2 : best != null && (num(best) === 1 || num(best) === 9) ? 1 : 0))))) { best = t; bs = s; bu = useful; }
    c[t]++;
  }
  return best;
}
// 定缺：选张数最少的花色
function aiQue(hand) { const n = [0, 0, 0]; hand.forEach(t => { if (t < 27) n[suit(t)]++; }); let b = 0; for (let s = 1; s < 3; s++) if (n[s] < n[b]) b = s; return b; }
// 换三张：选张数最少但至少3张的花色里，最没用的3张
function aiSwap(hand) {
  const n = [0, 0, 0]; hand.forEach(t => n[suit(t)]++);
  let b = -1; for (let s = 0; s < 3; s++) if (n[s] >= 3 && (b < 0 || n[s] < n[b])) b = s;
  const ts = hand.filter(t => suit(t) === b);
  // 尽量交出孤张
  const c = counts(hand); const lone = t => (c[t] === 1 ? 2 : 0) + (!c[t - 1] || suit(t - 1) !== b ? 1 : 0) + (!c[t + 1] || suit(t + 1) !== b ? 1 : 0);
  return ts.sort((x, y) => lone(y) - lone(x)).slice(0, 3);
}
function name(t) { if (t >= 27) return HONOR[t - 27]; return num(t) + ['万', '条', '筒'][suit(t)]; }
G.MJ = { suit, num, HONOR, shuffle, makeWall, counts, sortTiles, winInfo, waits, fanXZ, fanLZ, shanten, aiDiscard, aiQue, aiSwap, name, CAP };
})(typeof window !== 'undefined' ? window : global);
