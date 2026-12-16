// 斗地主规则引擎 + 电脑出牌
(function (G) {
'use strict';
// 牌：0..51 普通牌，s=花色(0♠1♥2♣3♦)，r=3..15（15 是 2）；52 小王(r16)，53 大王(r17)
const SUIT = ['♠', '♥', '♣', '♦'];
function card(id) { if (id === 52) return { r: 16, s: -1 }; if (id === 53) return { r: 17, s: -1 }; return { s: Math.floor(id / 13), r: id % 13 + 3 }; }
const rk = id => card(id).r;
function rname(r) { return r <= 10 ? String(r) : ({ 11: 'J', 12: 'Q', 13: 'K', 14: 'A', 15: '2', 16: 'jk', 17: 'JK' })[r]; }
function sortHand(ids) { return ids.slice().sort((a, b) => rk(b) - rk(a) || card(a).s - card(b).s); }
function counts(ids) { const c = {}; ids.forEach(id => { const r = rk(id); c[r] = (c[r] || 0) + 1; }); return c; }
function shuffle(a, rnd) { rnd = rnd || Math.random; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// 牌型：type, key(主牌点数), len(连的长度), n(张数)
// single pair triple triple1 triple2 straight pairs plane plane1 plane2 four2 four22 bomb rocket
function analyze(ids) {
  const n = ids.length; if (!n) return null;
  const c = counts(ids); const rs = Object.keys(c).map(Number).sort((a, b) => a - b);
  const byCnt = k => rs.filter(r => c[r] === k);
  const R = (type, key, len) => ({ type, key, len: len || 1, n });
  if (n === 2 && c[16] === 1 && c[17] === 1) return R('rocket', 99);
  if (rs.length === 1) {
    if (n === 1) return R('single', rs[0]);
    if (n === 2) return R('pair', rs[0]);
    if (n === 3) return R('triple', rs[0]);
    if (n === 4) return R('bomb', rs[0]);
    return null;
  }
  const consec = arr => arr.length > 0 && arr.every((r, i) => i === 0 || r === arr[i - 1] + 1) && arr[arr.length - 1] <= 14;
  // 顺子
  if (n >= 5 && rs.length === n && consec(rs)) return R('straight', rs[n - 1], n);
  // 连对
  if (n >= 6 && n % 2 === 0 && rs.length === n / 2 && rs.every(r => c[r] === 2) && consec(rs)) return R('pairs', rs[rs.length - 1], n / 2);
  // 三带一、三带二
  if (n === 4) { const t = byCnt(3); if (t.length === 1) return R('triple1', t[0]); }
  if (n === 5) { const t = byCnt(3), p = byCnt(2); if (t.length === 1 && p.length === 1) return R('triple2', t[0]); }
  // 四带二
  if (n === 6) { const f = byCnt(4); if (f.length === 1 && !(c[16] && c[17])) return R('four2', f[0]); }
  if (n === 8) { const f = byCnt(4); const p = byCnt(2); if (f.length === 1 && p.length === 2) return R('four22', f[0]); if (f.length === 2) return R('four22', Math.max(...f)); }
  // 飞机：找最长的连续三张（4 张的也能拆出 3 张）
  const trip = rs.filter(r => c[r] >= 3 && r <= 14);
  for (let len = Math.floor(n / 3); len >= 2; len--) {
    for (let i = trip.length - len; i >= 0; i--) {
      const seq = trip.slice(i, i + len); if (!consec(seq)) continue;
      const rest = n - len * 3;
      if (rest === 0 && seq.every(r => c[r] === 3) && rs.length === len) return R('plane', seq[len - 1], len);
      if (rest === len) { // 带单张（翅膀不能是两个王一起）
        const left = Object.assign({}, c); seq.forEach(r => left[r] -= 3);
        if (!(left[16] && left[17])) return R('plane1', seq[len - 1], len);
      }
      if (rest === len * 2) { // 带对子
        const left = Object.assign({}, c); seq.forEach(r => left[r] -= 3);
        const ok = Object.keys(left).every(r => left[r] % 2 === 0 && +r < 16);
        if (ok) return R('plane2', seq[len - 1], len);
      }
    }
  }
  return null;
}
function beats(a, b) {
  if (!a) return false; if (!b) return true;
  if (a.type === 'rocket') return true;
  if (b.type === 'rocket') return false;
  if (a.type === 'bomb' && b.type !== 'bomb') return true;
  if (a.type !== b.type || a.n !== b.n || a.len !== b.len) return false;
  return a.key > b.key;
}

// ---------- 找出手里所有能出的牌（提示、电脑用） ----------
function groups(hand) { const g = {}; hand.forEach(id => { const r = rk(id); (g[r] = g[r] || []).push(id); }); return g; }
function allMoves(hand, cur) {
  const g = groups(hand); const rs = Object.keys(g).map(Number).sort((a, b) => a - b);
  const out = []; const add = ids => { const c = analyze(ids); if (c && (!cur || beats(c, cur))) out.push({ ids, c }); };
  const take = (r, k) => g[r].slice(0, k);
  const want = cur ? cur.type : null;
  const kinds = want ? [want, 'bomb', 'rocket'] : ['single', 'pair', 'triple', 'triple1', 'triple2', 'straight', 'pairs', 'plane', 'plane1', 'plane2', 'bomb', 'rocket'];
  const has = t => kinds.indexOf(t) >= 0;
  if (has('single')) rs.forEach(r => add(take(r, 1)));
  if (has('pair')) rs.forEach(r => g[r].length >= 2 && add(take(r, 2)));
  if (has('triple')) rs.forEach(r => g[r].length >= 3 && add(take(r, 3)));
  const smallest = (excl, k, need) => { // 最小的 need 组 k 张（带的牌），不拆炸弹、不用主牌
    const pick = []; for (const r of rs) { if (excl.indexOf(r) >= 0) continue; if (pick.length >= need) break; if (g[r].length >= k && (g[r].length < 4 || k === 1 && rs.length < 4) && !(k === 1 && r >= 16 && g[16] && g[17])) pick.push(take(r, k)); }
    if (pick.length < need) { for (const r of rs) { if (excl.indexOf(r) >= 0 || pick.some(p => rk(p[0]) === r)) continue; if (pick.length >= need) break; if (g[r].length >= k) pick.push(take(r, k)); } }
    return pick.length >= need ? pick.slice(0, need) : null;
  };
  if (has('triple1') || has('triple2')) rs.forEach(r => {
    if (g[r].length < 3) return;
    if (has('triple1')) { const w = smallest([r], 1, 1); if (w) add(take(r, 3).concat(...w)); }
    if (has('triple2')) { const w = smallest([r], 2, 1); if (w) add(take(r, 3).concat(...w)); }
  });
  const runs = (k, minLen) => { // 连着的点数（k 张一组）
    const res = [];
    for (let i = 0; i < rs.length; i++) {
      for (let len = minLen; ; len++) {
        const seq = []; let ok = true;
        for (let j = 0; j < len; j++) { const r = rs[i] + j; if (r > 14 || !g[r] || g[r].length < k) { ok = false; break; } seq.push(r); }
        if (!ok) break; res.push(seq);
      }
    }
    return res;
  };
  if (has('straight')) runs(1, cur && cur.type === 'straight' ? cur.len : 5).forEach(seq => { if (!cur || seq.length === cur.len) add([].concat(...seq.map(r => take(r, 1)))); });
  if (has('pairs')) runs(2, cur && cur.type === 'pairs' ? cur.len : 3).forEach(seq => { if (!cur || seq.length === cur.len) add([].concat(...seq.map(r => take(r, 2)))); });
  if (has('plane') || has('plane1') || has('plane2')) runs(3, cur ? cur.len : 2).forEach(seq => {
    if (cur && seq.length !== cur.len) return;
    const body = [].concat(...seq.map(r => take(r, 3)));
    if (has('plane')) add(body);
    if (has('plane1')) { const w = smallest(seq, 1, seq.length); if (w) add(body.concat(...w)); }
    if (has('plane2')) { const w = smallest(seq, 2, seq.length); if (w) add(body.concat(...w)); }
  });
  if (has('four2') || has('four22')) rs.forEach(r => {
    if (g[r].length < 4) return;
    if (has('four2')) { const w = smallest([r], 1, 2); if (w) add(g[r].concat(...w)); }
    if (has('four22')) { const w = smallest([r], 2, 2); if (w) add(g[r].concat(...w)); }
  });
  if (has('bomb')) rs.forEach(r => g[r].length === 4 && add(g[r].slice()));
  if (has('rocket') && g[16] && g[17]) add([g[16][0], g[17][0]]);
  // 去重
  const seen = {}; return out.filter(m => { const k = m.ids.slice().sort((a, b) => a - b).join(','); if (seen[k]) return false; seen[k] = 1; return true; });
}
const isBomb = c => c && (c.type === 'bomb' || c.type === 'rocket');
// 提示的排序：先不拆炸弹、点数小的
function hints(hand, cur) {
  const g = groups(hand);
  const cost = m => {
    let s = (isBomb(m.c) ? 1000 : 0) + m.c.key;
    const g2 = groups(m.ids); for (const r in g2) if (g[r].length === 4 && !isBomb(m.c)) s += 300; // 拆了炸弹
    for (const r in g2) if (g[r].length > g2[r].length && g[r].length >= 2 && !isBomb(m.c)) s += 20; // 拆对子三张
    return s;
  };
  return allMoves(hand, cur).sort((a, b) => cost(a) - cost(b));
}

// ---------- 电脑 ----------
// 把手牌拆成尽量少的几手，算一手牌还要几次能出完
function plan(hand) {
  let g = groups(hand); const moves = [];
  const takeR = (r, k) => { const x = g[r].splice(0, k); if (!g[r].length) delete g[r]; return x; };
  const rsNow = () => Object.keys(g).map(Number).sort((a, b) => a - b);
  if (g[16] && g[17]) moves.push([takeR(16, 1)[0], takeR(17, 1)[0]]);
  rsNow().forEach(r => { if (g[r] && g[r].length === 4) moves.push(takeR(r, 4)); });
  // 飞机
  for (let found = true; found;) { found = false; const rs = rsNow().filter(r => g[r].length === 3 && r <= 14); for (let i = 0; i < rs.length - 1; i++) { if (rs[i + 1] === rs[i] + 1) { let j = i + 1; while (j + 1 < rs.length && rs[j + 1] === rs[j] + 1) j++; moves.push([].concat(...rs.slice(i, j + 1).map(r => takeR(r, 3)))); found = true; break; } } }
  // 顺子：从最小的开始，取最长
  for (let found = true; found;) {
    found = false; const rs = rsNow().filter(r => r <= 14);
    for (let i = 0; i < rs.length; i++) { let j = i; while (j + 1 < rs.length && rs[j + 1] === rs[j] + 1) j++; if (j - i + 1 >= 5) { const seq = rs.slice(i, j + 1); // 不拆三张、对子太多的顺子
        const brk = seq.filter(r => g[r].length >= 2).length; if (brk > 2 && seq.length - brk < 3) { i = j; continue; }
        moves.push(seq.map(r => takeR(r, 1)[0])); found = true; break; } i = j; }
  }
  // 连对
  for (let found = true; found;) { found = false; const rs = rsNow().filter(r => g[r].length === 2 && r <= 14); for (let i = 0; i < rs.length; i++) { let j = i; while (j + 1 < rs.length && rs[j + 1] === rs[j] + 1) j++; if (j - i + 1 >= 3) { moves.push([].concat(...rs.slice(i, j + 1).map(r => takeR(r, 2)))); found = true; break; } i = j; } }
  rsNow().forEach(r => { if (g[r]) moves.push(takeR(r, g[r].length)); });
  // 三张带上最小的单张或对子
  const trips = moves.filter(m => analyze(m).type === 'triple' || analyze(m).type === 'plane');
  trips.forEach(t => {
    const need = analyze(t).len;
    const singles = moves.filter(m => m.length === 1 && rk(m[0]) < 15).sort((a, b) => rk(a[0]) - rk(b[0]));
    const pairs = moves.filter(m => m.length === 2 && analyze(m).type === 'pair' && rk(m[0]) < 14).sort((a, b) => rk(a[0]) - rk(b[0]));
    let w = null; if (singles.length >= need) w = singles.slice(0, need); else if (pairs.length >= need) w = pairs.slice(0, need);
    if (w) { w.forEach(x => moves.splice(moves.indexOf(x), 1)); t.push(...[].concat(...w)); }
  });
  return moves.map(ids => ({ ids, c: analyze(ids) })).filter(m => m.c);
}
function bidScore(hand) {
  const c = counts(hand); let s = 0;
  if (c[17]) s += 4; if (c[16]) s += 3; s += (c[15] || 0) * 2; s += (c[14] || 0) * 0.6;
  for (const r in c) if (c[r] === 4) s += 4;
  s -= plan(hand).length * 0.35;
  return s;
}
// 电脑出牌。st: { hand, cur, curBy, me, lord, counts:[3], partnerIsCur }
function aiPlay(st) {
  const { hand, cur, curBy, me, lord, cnt } = st;
  const friendly = who => who !== me && (me !== lord && who !== lord);
  const enemies = [0, 1, 2].filter(p => p !== me && !friendly(p));
  const enemyMin = Math.min(...enemies.map(p => cnt[p]));
  const whole = analyze(hand);
  if (whole && (!cur || beats(whole, cur))) return hand.slice();
  const p = plan(hand);
  if (!cur) {
    // 先出：出拆牌方案里最小的一手；敌人快没牌时，别出单张
    const order = p.slice().sort((a, b) => (isBomb(a.c) ? 1 : 0) - (isBomb(b.c) ? 1 : 0) || (b.ids.length >= 5 ? 1 : 0) - (a.ids.length >= 5 ? 1 : 0) || a.c.key - b.c.key);
    const partner = [0, 1, 2].find(q => q !== me && friendly(q));
    if (partner !== undefined && cnt[partner] <= 2 && enemyMin > 1) {
      const want = cnt[partner] === 1 ? 'single' : 'pair';
      const sm = hints(hand, null).filter(m => m.c.type === want && !isBomb(m.c));
      if (sm.length) return sm[0].ids;
    }
    if (enemyMin <= 2) {
      const bad = enemyMin === 1 ? 'single' : 'pair';
      const alt = order.filter(m => !isBomb(m.c) && m.c.type !== bad);
      if (alt.length) return alt[0].ids;
      const same = order.filter(m => m.c.type === bad);
      if (same.length) return same.sort((x, y) => y.c.key - x.c.key)[0].ids;
    }
    return order[0].ids;
  }
  // 跟牌
  if (friendly(curBy)) {
    // 队友的牌：一般不压，除非能一手出完或队友出的很小而自己出完后只剩一手
    const h = hints(hand, cur).filter(m => !isBomb(m.c));
    if (h.length && p.length <= 2 && cur.key < 12 && analyze(hand.filter(x => h[0].ids.indexOf(x) < 0))) return h[0].ids;
    return null;
  }
  const h = hints(hand, cur);
  if (!h.length) return null;
  const nonBomb = h.filter(m => !isBomb(m.c));
  // 从拆牌方案里出（不拆好牌）
  const fromPlan = nonBomb.filter(m => p.some(pm => pm.c.type === m.c.type && pm.c.key === m.c.key && pm.ids.length === m.ids.length));
  if (fromPlan.length) return fromPlan[0].ids;
  const urgent = cnt[curBy] <= 4 || enemyMin <= 2;
  if (nonBomb.length) {
    const m = nonBomb[0];
    // 不急的时候，别用 2 和王去压小牌
    if (!urgent && m.c.key >= 15 && cur.key < 10 && hand.length > 8 && m.ids.length === 1 && curBy !== lord) return null;
    return m.ids;
  }
  // 只剩炸弹
  if (urgent || p.length <= 2 || hand.length <= 6) return h[0].ids;
  return null;
}
function aiBid(hand, stage) { const s = bidScore(hand); return stage === 'call' ? s >= 2.8 : s >= 5.5; }

G.DDZ = { SUIT, card, rk, rname, sortHand, counts, shuffle, analyze, beats, allMoves, hints, plan, aiPlay, aiBid, bidScore, isBomb };
})(typeof window !== 'undefined' ? window : global);
