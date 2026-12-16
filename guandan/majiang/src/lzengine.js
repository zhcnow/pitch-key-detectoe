// 兰州麻将规则（照 mdgsf.github.io/2017/05/18/vk-lzmj/ 那页写的）：胡牌判断、翻番、听牌、电脑判断。
// 九组设置都能选：甩牌、报听/悄悄胡、中发白、黑三风、七对、将牌、嘴子、吃碰、胡牌次数。
(function (G) {
'use strict';
const M = G.MJ;
const DEF = { shuai: true, baoting: true, zfb: true, hsf: true, qd: true, jiang: 'none', zui: 'none', chi: 'two', hu: 'one' };
const CHOICES = {
  shuai: [true, false], baoting: [true, false], zfb: [true, false], hsf: [true, false], qd: [true, false],
  jiang: ['none', '147h', '147r', '258h', '258r', '369h', '369r'],
  zui: ['none', 'xj', 'jd', 'sy', 'sj'], chi: ['two', 'three', 'mq'], hu: ['one', 'two', 'all']
};
// 嘴子：小鸡飞=幺鸡(1条)；鸡蛋双飞=幺鸡、一饼；三幺飞=幺鸡、一万、一饼；三九飞=九万、九条、九饼
const ZUI = { none: [], xj: [9], jd: [9, 18], sy: [9, 0, 18], sj: [8, 17, 26] };
const JIANG = { '147': [1, 4, 7], '258': [2, 5, 8], '369': [3, 6, 9] };
const SHUAI_OK = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33]; // 幺九和字牌可以甩
function norm(o) {
  const r = {}; o = o || {};
  for (const k in DEF) r[k] = CHOICES[k].indexOf(o[k]) >= 0 ? o[k] : DEF[k];
  return r;
}
function jokers(O) { const j = new Array(34).fill(false); ZUI[O.zui].forEach(t => j[t] = true); return j; }
function jiangSet(O) { return O.jiang === 'none' ? null : JIANG[O.jiang.slice(0, 3)]; }
const isJiang = (t, js) => !!js && t < 27 && js.indexOf(M.num(t)) >= 0;

// 剩下的牌能不能全拆成面子。返回 [黑三风组数, 中发白组数]（取两者加起来最多的拆法），拆不开返回 null
// 嘴子只在组黑三风或中发白时顶替一张字牌，一组里最多一张嘴子，其余两张要是真字牌
function sets(c, O, J) {
  let i = 0; while (i < 34 && !c[i]) i++;
  if (i >= 34) return [0, 0];
  let best = null;
  const keep = (r, h, z) => { if (!r) return; const v = [r[0] + h, r[1] + z]; if (!best || v[0] + v[1] > best[0] + best[1]) best = v; };
  if (c[i] >= 3) { c[i] -= 3; keep(sets(c, O, J), 0, 0); c[i] += 3; }
  if (i < 27 && i % 9 <= 6 && c[i + 1] && c[i + 2]) { c[i]--; c[i + 1]--; c[i + 2]--; keep(sets(c, O, J), 0, 0); c[i]++; c[i + 1]++; c[i + 2]++; }
  if (O.hsf && i >= 27 && i <= 30) {
    for (let a = i + 1; a <= 30; a++) for (let b = a + 1; b <= 30; b++) if (c[a] && c[b]) { c[i]--; c[a]--; c[b]--; keep(sets(c, O, J), 1, 0); c[i]++; c[a]++; c[b]++; }
  }
  if (O.zfb && i === 31 && c[32] && c[33]) { c[31]--; c[32]--; c[33]--; keep(sets(c, O, J), 0, 1); c[31]++; c[32]++; c[33]++; }
  if (J[i]) { // 这张当嘴子用
    c[i]--;
    if (O.hsf) for (let a = 27; a <= 30; a++) for (let b = a + 1; b <= 30; b++) if (c[a] && c[b]) { c[a]--; c[b]--; keep(sets(c, O, J), 1, 0); c[a]++; c[b]++; }
    if (O.zfb) for (let a = 31; a <= 33; a++) for (let b = a + 1; b <= 33; b++) if (c[a] && c[b]) { c[a]--; c[b]--; keep(sets(c, O, J), 0, 1); c[a]++; c[b]++; }
    c[i]++;
  }
  return best;
}
// 手里的牌（不算已碰杠吃、已甩的）能不能胡。meldN = 碰杠吃的组数 + 甩掉的组数。winTile = 胡的那张（硬将时不能单调将）
// 返回 null 或 { d: 翻番次数, mult: 2^d, names }
function evaluate(hand, meldN, O, winTile) {
  if (hand.length + meldN * 3 !== 14) return null;
  const c = M.counts(hand); const J = jokers(O); const js = jiangSet(O); const hard = O.jiang.slice(-1) === 'h';
  let best = null;
  const take = (d, names) => { if (!best || d > best.d) best = { d, names }; };
  for (let p = 0; p < 34; p++) if (c[p] >= 2) {
    const pj = isJiang(p, js);
    if (hard && !pj) continue;
    c[p] -= 2;
    // 硬将不能单调将：胡的那张只能用在将上时不算胡
    const single = hard && winTile != null && p === winTile && c[p] === 0;
    const r = single ? null : sets(c, O, J);
    c[p] += 2;
    if (!r) continue;
    const names = []; let d = 0;
    if (r[0]) { d += r[0]; names.push(r[0] > 1 ? '黑三风×' + r[0] : '黑三风'); }
    if (r[1]) { d += r[1]; names.push(r[1] > 1 ? '中发白×' + r[1] : '中发白'); }
    if (hard || pj) { d += 1; names.push('将牌'); }
    take(d, names.length ? names : ['平胡']);
  }
  if (O.qd && meldN === 0 && c.every(x => x % 2 === 0)) take(1, ['七对']);
  if (!best) return null;
  return { d: best.d, mult: Math.pow(2, best.d), names: best.names };
}
function waits(hand, meldN, O) {
  const c = M.counts(hand); const out = [];
  for (let t = 0; t < 34; t++) { if (c[t] >= 4) continue; if (evaluate(hand.concat([t]), meldN, O, t)) out.push(t); }
  return out;
}
// 14 张时：打哪张能听牌
function tingDiscards(hand, meldN, O) {
  const out = [];
  [...new Set(hand)].forEach(t => { const h = hand.slice(); h.splice(h.indexOf(t), 1); if (waits(h, meldN, O).length) out.push(t); });
  return out;
}
// ---------- 电脑 ----------
function shanten(c, meldN, O) {
  let best = 8; const need = 4 - meldN; const js = jiangSet(O); const hard = O.jiang.slice(-1) === 'h';
  const pairOK = t => !hard || isJiang(t, js);
  function rec(i, m, t, pair) {
    while (i < 34 && !c[i]) i++;
    if (i >= 34) { const mm = Math.min(m, need), tt = Math.min(t, need - mm); const s = 2 * (need - mm) - tt - (pair ? 1 : 0); if (s < best) best = s; return; }
    if (c[i] >= 3) { c[i] -= 3; rec(i, m + 1, t, pair); c[i] += 3; }
    if (i < 27 && i % 9 <= 6 && c[i + 1] && c[i + 2]) { c[i]--; c[i + 1]--; c[i + 2]--; rec(i, m + 1, t, pair); c[i]++; c[i + 1]++; c[i + 2]++; }
    if (O.hsf && i >= 27 && i <= 30) for (let a = i + 1; a <= 30; a++) for (let b = a + 1; b <= 30; b++) if (c[a] && c[b]) { c[i]--; c[a]--; c[b]--; rec(i, m + 1, t, pair); c[i]++; c[a]++; c[b]++; }
    if (O.zfb && i === 31 && c[32] && c[33]) { c[31]--; c[32]--; c[33]--; rec(i, m + 1, t, pair); c[31]++; c[32]++; c[33]++; }
    if (c[i] >= 2) { c[i] -= 2; if (!pair && pairOK(i)) rec(i, m, t, true); rec(i, m, t + 1, pair); c[i] += 2; }
    if (i < 27 && i % 9 <= 7 && c[i + 1]) { c[i]--; c[i + 1]--; rec(i, m, t + 1, pair); c[i]++; c[i + 1]++; }
    if (i < 27 && i % 9 <= 6 && c[i + 2]) { c[i]--; c[i + 2]--; rec(i, m, t + 1, pair); c[i]++; c[i + 2]++; }
    if (O.hsf && i >= 27 && i <= 30) for (let a = i + 1; a <= 30; a++) if (c[a]) { c[i]--; c[a]--; rec(i, m, t + 1, pair); c[i]++; c[a]++; }
    if (O.zfb && i >= 31 && i <= 32) for (let a = i + 1; a <= 33; a++) if (c[a]) { c[i]--; c[a]--; rec(i, m, t + 1, pair); c[i]++; c[a]++; }
    c[i]--; rec(i, m, t, pair); c[i]++;
  }
  rec(0, 0, 0, false);
  if (O.qd && meldN === 0) { const pairs = c.filter(x => x >= 2).length; const q = 6 - Math.min(pairs, 7); if (q < best) best = q; }
  return best;
}
function aiDiscard(hand, meldN, O, visible) {
  const c = M.counts(hand); let best = null, bs = 99, bu = -1, be = -1;
  const seen = visible || new Array(34).fill(0); const J = jokers(O);
  for (const t of [...new Set(hand)]) {
    c[t]--; const s = shanten(c, meldN, O);
    let useful = 0;
    if (s <= bs) for (let u = 0; u < 34; u++) { if (c[u] >= 4) continue; c[u]++; if (shanten(c, meldN, O) < s) useful += 4 - c[u] + 1 - (seen[u] || 0); c[u]--; }
    // 一样好时先打字牌、边张；嘴子尽量留着
    const edge = J[t] ? -1 : t >= 27 ? 2 : (M.num(t) === 1 || M.num(t) === 9) ? 1 : 0;
    if (s < bs || (s === bs && (useful > bu || (useful === bu && edge > be)))) { best = t; bs = s; bu = useful; be = edge; }
    c[t]++;
  }
  return best;
}
// 甩牌：试着甩3张或6张幺九字牌，向听数变小才甩
function aiShuai(hand, O) {
  const cand = hand.filter(t => SHUAI_OK.indexOf(t) >= 0);
  const sh = (h, k) => shanten(M.counts(h), k, O);
  let cur = hand.slice(), k = 0, out = [];
  for (let round = 0; round < 2; round++) {
    const pool = cur.filter(t => SHUAI_OK.indexOf(t) >= 0); if (pool.length < 3) break;
    const base = sh(cur, k); let bestS = base, pick = null;
    for (let a = 0; a < pool.length; a++) for (let b = a + 1; b < pool.length; b++) for (let d = b + 1; d < pool.length; d++) {
      const h = cur.slice(); [pool[a], pool[b], pool[d]].forEach(t => h.splice(h.indexOf(t), 1));
      const s = sh(h, k + 1); if (s < bestS) { bestS = s; pick = [pool[a], pool[b], pool[d]]; }
    }
    if (!pick) break;
    pick.forEach(t => cur.splice(cur.indexOf(t), 1)); out = out.concat(pick); k++;
  }
  return cand.length ? out : [];
}
G.LZ = { DEF, CHOICES, ZUI, SHUAI_OK, norm, jokers, evaluate, waits, tingDiscards, shanten, aiDiscard, aiShuai };
})(typeof window !== 'undefined' ? window : global);
