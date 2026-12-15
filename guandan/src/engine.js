// 掼蛋规则引擎 + 电脑玩家。浏览器和 Node 都能用。
(function (G) {
'use strict';

// ---------- 牌 ----------
// id 0..107，两副牌。k = id % 54：0..51 普通牌，52 小王，53 大王
// 花色 s: 0♠ 1♥ 2♣ 3♦ 4王；点数 r: 2..14(A)，16 小王，17 大王
function card(id) {
  const k = id % 54;
  if (k === 52) return { id, s: 4, r: 16 };
  if (k === 53) return { id, s: 4, r: 17 };
  return { id, s: Math.floor(k / 13), r: (k % 13) + 2 };
}
const SUIT = ['♠', '♥', '♣', '♦', ''];
const RNAME = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A', 16: '小王', 17: '大王' };
function rname(r) { return RNAME[r] || String(r); }
function isWild(id, lv) { const c = card(id); return c.s === 1 && c.r === lv; }
function val(r, lv) { return r >= 16 ? r + 4 : (r === lv ? 15 : r); }
function cval(id, lv) { return val(card(id).r, lv); }
function sortHand(ids, lv) {
  return ids.slice().sort((a, b) => {
    const ca = card(a), cb = card(b);
    const va = val(ca.r, lv), vb = val(cb.r, lv);
    if (va !== vb) return va - vb;
    const wa = isWild(a, lv) ? 1 : 0, wb = isWild(b, lv) ? 1 : 0;
    if (wa !== wb) return wa - wb;
    return ca.s - cb.s || a - b;
  });
}
function seqRank(p) { return p === 1 ? 14 : p; } // 顺子里 A 可当 1

const TNAME = {
  single: '单张', pair: '对子', triple: '三张', fullhouse: '三带二', straight: '顺子',
  tube: '三连对', plate: '钢板', bomb: '炸弹', sflush: '同花顺', jokerbomb: '天王炸'
};
function comboName(c) {
  if (!c) return '';
  if (c.type === 'bomb') return c.n + '炸';
  return TNAME[c.type];
}

// ---------- 牌型判断 ----------
// 返回这组牌所有可能的解释 [{type,key,n}]（逢人配可以当任意非王的牌）
function analyze(ids, lv) {
  const n = ids.length, out = [];
  if (!n) return out;
  const cs = ids.map(card);
  let w = 0; const cnt = {}; const suits = new Set(); let hasJoker = false;
  for (const c of cs) {
    if (c.s === 1 && c.r === lv) { w++; continue; }
    cnt[c.r] = (cnt[c.r] || 0) + 1;
    if (c.r >= 16) hasJoker = true; else suits.add(c.s);
  }
  const ranks = Object.keys(cnt).map(Number);
  // 天王炸
  if (n === 4 && w === 0 && cnt[16] === 2 && cnt[17] === 2) out.push({ type: 'jokerbomb', key: 100, n });
  // 同点数
  if (ranks.length <= 1) {
    const r = ranks.length ? ranks[0] : lv;
    if (r >= 16) {
      if (w === 0 && n <= 2) out.push({ type: n === 1 ? 'single' : 'pair', key: val(r, lv), n });
    } else {
      const v = val(r, lv);
      if (n === 1) out.push({ type: 'single', key: v, n });
      else if (n === 2) out.push({ type: 'pair', key: v, n });
      else if (n === 3) out.push({ type: 'triple', key: v, n });
      else if (n <= 10) out.push({ type: 'bomb', key: v, n });
    }
  }
  if (n === 5) {
    // 三带二
    let best = -1;
    for (let T = 2; T <= 14; T++) {
      const cT = cnt[T] || 0; if (cT > 3) continue;
      for (const P of [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 17]) {
        if (P === T) continue;
        const cP = cnt[P] || 0; if (cP > 2) continue;
        if (cT + cP + w !== 5) continue;
        if (ranks.some(r => r !== T && r !== P)) continue;
        if (P >= 16 && cP !== 2) continue;
        if ((3 - cT) + (2 - cP) !== w) continue;
        best = Math.max(best, val(T, lv));
      }
    }
    if (best >= 0) out.push({ type: 'fullhouse', key: best, n });
    // 顺子 / 同花顺
    if (!hasJoker && ranks.every(r => cnt[r] === 1)) {
      let bs = -1, bf = -1;
      for (let s = 1; s <= 10; s++) {
        const set = new Set(); for (let p = s; p < s + 5; p++) set.add(seqRank(p));
        if (ranks.every(r => set.has(r))) {
          bs = s + 4;
          if (suits.size <= 1) bf = s + 4;
        }
      }
      if (bs > 0) out.push({ type: 'straight', key: bs, n });
      if (bf > 0) out.push({ type: 'sflush', key: bf, n });
    }
  }
  if (n === 6 && !hasJoker) {
    for (const [type, per, maxS] of [['tube', 2, 12], ['plate', 3, 13]]) {
      const len = 6 / per; let best = -1;
      for (let s = 1; s <= maxS; s++) {
        const set = new Set(); for (let p = s; p < s + len; p++) set.add(seqRank(p));
        if (ranks.every(r => set.has(r) && cnt[r] <= per)) best = s + len - 1;
      }
      if (best > 0) out.push({ type, key: best, n });
    }
  }
  return out;
}

function isBomb(c) { return c.type === 'bomb' || c.type === 'sflush' || c.type === 'jokerbomb'; }
function power(c) {
  if (c.type === 'jokerbomb') return 10000;
  if (c.type === 'sflush') return 600 + c.key;
  if (c.type === 'bomb') return (c.n <= 5 ? c.n * 100 : (c.n + 1) * 100) + c.key;
  return 0;
}
// a 能不能管住 b（b 为空表示自己领出）
function beats(a, b) {
  if (!b) return true;
  const ab = isBomb(a), bb = isBomb(b);
  if (ab || bb) { if (!ab) return false; if (!bb) return true; return power(a) > power(b); }
  return a.type === b.type && a.n === b.n && a.key > b.key;
}

// ---------- 出牌候选（提示和电脑用）----------
function genAll(hand, lv) {
  const byR = {}; const W = [];
  for (const id of hand) {
    const c = card(id);
    if (c.s === 1 && c.r === lv) { W.push(id); continue; }
    (byR[c.r] = byR[c.r] || []).push(id);
  }
  const res = [];
  const add = (type, key, cards) => res.push({ type, key, n: cards.length, cards });
  const nat = r => byR[r] || [];
  // 同点数
  for (let r = 2; r <= 17; r++) {
    if (r === 15) continue;
    const a = nat(r);
    if (r >= 16) {
      if (a.length >= 1) add('single', val(r, lv), [a[0]]);
      if (a.length >= 2) add('pair', val(r, lv), a.slice(0, 2));
      continue;
    }
    const pool = r === lv ? a.concat(W) : a;
    const extra = r === lv ? 0 : W.length;
    const max = Math.min(10, pool.length + extra);
    for (let k = 1; k <= max; k++) {
      if (a.length === 0 && r !== lv) continue; // 全用逢人配凑别的点数没意义
      const use = pool.slice(0, k);
      const need = k - use.length;
      const cards = use.concat(W.slice(0, need));
      const type = k === 1 ? 'single' : k === 2 ? 'pair' : k === 3 ? 'triple' : 'bomb';
      add(type, val(r, lv), cards);
    }
  }
  // 天王炸
  if (nat(16).length >= 2 && nat(17).length >= 2) add('jokerbomb', 100, nat(16).slice(0, 2).concat(nat(17).slice(0, 2)));
  // 三带二
  for (let T = 2; T <= 14; T++) {
    const aT = nat(T); if (!aT.length && T !== lv) continue;
    const tN = Math.min(3, aT.length); const tw = 3 - tN; if (tw > W.length) continue;
    for (const P of [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 17]) {
      if (P === T) continue;
      const aP = nat(P); if (!aP.length) continue;
      const pN = Math.min(2, aP.length); const pw = 2 - pN;
      if (P >= 16 && pw) continue;
      if (tw + pw > W.length) continue;
      add('fullhouse', val(T, lv), aT.slice(0, tN).concat(aP.slice(0, pN), W.slice(0, tw + pw)));
    }
  }
  // 顺子、三连对、钢板
  const seq = (type, per, len, maxS) => {
    for (let s = 1; s <= maxS; s++) {
      const cards = []; let need = 0;
      for (let p = s; p < s + len; p++) {
        const a = nat(seqRank(p)); const k = Math.min(per, a.length);
        cards.push(...a.slice(0, k)); need += per - k;
      }
      if (need <= W.length && need < per * len) add(type, s + len - 1, cards.concat(W.slice(0, need)));
    }
  };
  seq('straight', 1, 5, 10); seq('tube', 2, 3, 12); seq('plate', 3, 2, 13);
  // 同花顺
  for (let su = 0; su < 4; su++) {
    for (let s = 1; s <= 10; s++) {
      const cards = []; let need = 0;
      for (let p = s; p < s + 5; p++) {
        const r = seqRank(p);
        const f = nat(r).find(id => card(id).s === su);
        if (f !== undefined) cards.push(f); else need++;
      }
      if (need <= W.length && need < 5) add('sflush', s + 4, cards.concat(W.slice(0, need)));
    }
  }
  return res;
}

// ---------- 电脑玩家 ----------
function wildsIn(cards, lv) { let k = 0; for (const id of cards) if (isWild(id, lv)) k++; return k; }
function natCount(hand, lv) {
  const m = {}; for (const id of hand) { if (isWild(id, lv)) continue; const r = card(id).r; m[r] = (m[r] || 0) + 1; } return m;
}
// 打这手牌的代价：越小越好
function cost(c, hand, lv) {
  const cnt = natCount(hand, lv);
  const used = {}; for (const id of c.cards) { if (isWild(id, lv)) continue; const r = card(id).r; used[r] = (used[r] || 0) + 1; }
  let k = 0;
  for (const r in used) {
    const have = cnt[r], u = used[r];
    if (have >= 4 && !isBomb(c)) k += 40;          // 拆炸弹
    else if (u < have) k += (c.type === 'single' ? 6 : 3) * (have - u); // 拆对子/三张
  }
  k += wildsIn(c.cards, lv) * 14;
  return k;
}
function aiTribute(hand, lv) { // 进贡：最大的牌（逢人配除外）
  let best = null;
  for (const id of hand) { if (isWild(id, lv)) continue; if (best === null || cval(id, lv) > cval(best, lv)) best = id; }
  return best;
}
function canReturn(id, lv) { const c = card(id); return c.r <= 10 && !isWild(id, lv); }
function aiReturn(hand, lv) {
  const cnt = natCount(hand, lv);
  const ok = hand.filter(id => canReturn(id, lv));
  const pool = ok.length ? ok : hand.filter(id => !isWild(id, lv));
  pool.sort((a, b) => (cnt[card(a).r] === 1 ? 0 : 1) - (cnt[card(b).r] === 1 ? 0 : 1) || cval(a, lv) - cval(b, lv));
  return pool[0];
}
// ctx: {cur, curSeat, isPartner, seatCards:[...], me, nextOppCards}
function aiPlay(hand, lv, ctx) {
  const all = genAll(hand, lv);
  const cur = ctx.cur;
  // 一手能出完
  const whole = analyze(hand, lv).filter(c => beats(c, cur));
  if (whole.length) { whole.sort((a, b) => power(b) - power(a)); return { cards: hand.slice(), combo: whole[0] }; }
  const myN = hand.length;
  if (!cur) {
    let cands = all.filter(c => !isBomb(c) && wildsIn(c.cards, lv) === 0);
    if (!cands.length) cands = all.filter(c => !isBomb(c));
    if (!cands.length) cands = all.slice();
    const cnt = natCount(hand, lv);
    let best = null, bs = -1e9;
    for (const c of cands) {
      let sc = c.n * 2.2 - c.key * (myN > 10 ? 1.3 : 0.7) - cost(c, hand, lv);
      if (isBomb(c)) sc -= 60;
      // 单张/对子尽量出孤牌
      if (c.type === 'single' && cnt[card(c.cards[0]).r] === 1) sc += 3;
      // 对手快没牌了，不出小单张
      if (ctx.nextOppCards <= 2 && c.n <= ctx.nextOppCards) sc -= 25 - c.key;
      if (sc > bs) { bs = sc; best = c; }
    }
    return { cards: best.cards, combo: best };
  }
  if (ctx.isPartner) {
    // 队友出的：一般不管
    return null;
  }
  const beat = all.filter(c => beats(c, cur));
  if (!beat.length) return null;
  const normal = beat.filter(c => !isBomb(c));
  const oppLeft = ctx.seatCards[ctx.curSeat];
  if (normal.length) {
    normal.sort((a, b) => (a.key + cost(a, hand, lv)) - (b.key + cost(b, hand, lv)));
    const c = normal[0];
    const cc = cost(c, hand, lv);
    const urgent = oppLeft <= 6 || myN <= 6;
    if (cc >= 40 && !urgent) return null;
    if (c.key >= 15 && cur.key <= 10 && myN > 12 && !urgent && Math.random() < 0.6) return null;
    if (wildsIn(c.cards, lv) && !urgent && c.key >= 14) return null;
    return { cards: c.cards, combo: c };
  }
  // 只能炸
  const bombs = beat.filter(isBomb).sort((a, b) => power(a) - power(b) || wildsIn(a.cards, lv) - wildsIn(b.cards, lv));
  const b = bombs[0];
  const urgent = oppLeft <= 8 || myN - b.n <= 6 || (isBomb(cur) && oppLeft <= 12);
  if (urgent) return { cards: b.cards, combo: b };
  return null;
}

// ---------- 一局游戏（主机端运行）----------
function shuffle(a, rnd) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const team = s => s % 2;
const partner = s => (s + 2) % 4;

function Game(opts) {
  opts = opts || {};
  this.rnd = opts.rnd || Math.random;
  this.names = opts.names || ['玩家1', '玩家2', '玩家3', '玩家4'];
  this.levels = [2, 2];
  this.levelTeam = 0;
  this.aFails = [0, 0];
  this.roundNo = 0;
  this.prevOrder = null;
  this.phase = 'idle';
  this.winner = null;
  this.log = [];
}
Game.prototype.lv = function () { return this.levels[this.levelTeam]; };
Game.prototype.say = function (t) { this.log.push(t); if (this.log.length > 30) this.log.shift(); this.msg = t; };
Game.prototype.startRound = function () {
  this.roundNo++;
  const deck = shuffle(Array.from({ length: 108 }, (_, i) => i), this.rnd);
  this.hands = [0, 1, 2, 3].map(s => deck.slice(s * 27, s * 27 + 27));
  this.finished = [];
  this.table = [null, null, null, null];
  this.last = null; this.passed = [];
  this.result = null;
  this.tribute = null;
  const lv = this.lv();
  this.say('第' + this.roundNo + '局开始，打' + rname(lv));
  const f = this.prevOrder;
  if (!f) { this.lead(Math.floor(this.rnd() * 4)); return; }
  // 进贡
  const double = team(f[0]) === team(f[1]);
  const givers = double ? [f[2], f[3]] : [f[3]];
  let bigJ = 0; for (const g of givers) for (const id of this.hands[g]) if (card(id).r === 17) bigJ++;
  if (bigJ >= 2) { this.say('抗贡！' + givers.map(g => this.names[g]).join('、') + '手里有两个大王，不用进贡'); this.lead(f[0]); return; }
  const tr = givers.map(g => ({ from: g, card: aiTribute(this.hands[g], lv) }));
  if (double) {
    const [a, b] = tr; const va = cval(a.card, lv), vb = cval(b.card, lv);
    if (va > vb) { a.to = f[0]; b.to = f[1]; } else { b.to = f[0]; a.to = f[1]; }
  } else tr[0].to = f[0];
  for (const t of tr) {
    this.hands[t.from] = this.hands[t.from].filter(id => id !== t.card);
    this.hands[t.to].push(t.card);
    t.ret = null;
  }
  this.tribute = tr;
  this.phase = 'return';
  this.say(tr.map(t => this.names[t.from] + '进贡' + cardText(t.card) + '给' + this.names[t.to]).join('；') + '，等待还贡');
};
Game.prototype.lead = function (s) {
  this.phase = 'play'; this.turn = s; this.last = null; this.passed = [];
  this.table = [null, null, null, null];
};
Game.prototype.active = function (s) { return this.finished.indexOf(s) < 0; };
Game.prototype.nextActive = function (s) { for (let i = 1; i <= 4; i++) { const t = (s + i) % 4; if (this.active(t)) return t; } return s; };
Game.prototype.needReturn = function (s) { return this.phase === 'return' && this.tribute.some(t => t.to === s && t.ret === null); };

// action: {type:'play', cards:[ids], pick:{type,key}} | {type:'pass'} | {type:'return', card}
Game.prototype.act = function (s, a) {
  const lv = this.lv();
  if (this.phase === 'return') {
    if (a.type !== 'return') return '现在是还贡时间';
    const t = this.tribute.find(t => t.to === s && t.ret === null);
    if (!t) return '你不用还贡';
    if (this.hands[s].indexOf(a.card) < 0) return '没有这张牌';
    const okList = this.hands[s].filter(id => canReturn(id, lv));
    if (okList.length && !canReturn(a.card, lv)) return '还贡要还10或以下的牌';
    this.hands[s] = this.hands[s].filter(id => id !== a.card);
    this.hands[t.from].push(a.card);
    t.ret = a.card;
    if (this.tribute.every(t => t.ret !== null)) {
      const f = this.prevOrder;
      const first = this.tribute.find(t => t.to === f[0]);
      this.say(this.tribute.map(t => this.names[t.to] + '还贡' + cardText(t.ret)).join('；') + '。' + this.names[first.from] + '先出');
      this.lead(first.from);
    }
    return null;
  }
  if (this.phase !== 'play') return '现在不能出牌';
  if (this.turn !== s) return '还没轮到你';
  if (a.type === 'pass') {
    if (!this.last) return '你是领出，必须出牌';
    this.table[s] = 'pass';
    this.passed.push(s);
    this.advance(s);
    return null;
  }
  if (a.type !== 'play') return '无效操作';
  const hand = this.hands[s];
  const cards = a.cards || [];
  if (!cards.length || new Set(cards).size !== cards.length || cards.some(id => hand.indexOf(id) < 0)) return '牌不对';
  const cur = this.last ? this.last.combo : null;
  let opts = analyze(cards, lv).filter(c => beats(c, cur));
  if (!opts.length) return analyze(cards, lv).length ? '管不上' : '不是有效的牌型';
  if (a.pick) { const m = opts.filter(c => c.type === a.pick.type && c.key === a.pick.key); if (m.length) opts = m; }
  opts.sort((x, y) => power(y) - power(x) || y.key - x.key);
  const combo = opts[0];
  this.hands[s] = hand.filter(id => cards.indexOf(id) < 0);
  if (!this.last) this.table = [null, null, null, null];
  this.table[s] = { cards: sortHand(cards, lv), combo };
  this.last = { seat: s, combo, cards };
  this.passed = [];
  if (isBomb(combo)) this.bombs = (this.bombs || 0) + 1;
  if (!this.hands[s].length) {
    this.finished.push(s);
    const place = ['头游', '二游', '三游', '末游'][this.finished.length - 1];
    this.say(this.names[s] + ' 出完了，' + place);
    if (this.checkRoundEnd()) return null;
  }
  this.advance(s);
  return null;
};
Game.prototype.advance = function (s) {
  // 除了最后出牌的人，其他在场的人都不要 → 这一轮结束
  const L = this.last.seat;
  const others = [0, 1, 2, 3].filter(t => t !== L && this.active(t));
  if (others.every(t => this.passed.indexOf(t) >= 0)) {
    let nxt;
    if (this.active(L)) nxt = L;
    else if (this.active(partner(L))) { nxt = partner(L); this.say(this.names[nxt] + ' 接风'); }
    else nxt = this.nextActive(L);
    this.lead(nxt);
    return;
  }
  this.turn = this.nextActive(s);
};
Game.prototype.checkRoundEnd = function () {
  const f = this.finished;
  const done = [0, 1].some(t => f.filter(s => team(s) === t).length === 2);
  if (!done) return false;
  const order = f.slice();
  const rest = [0, 1, 2, 3].filter(s => order.indexOf(s) < 0).sort((a, b) => this.hands[a].length - this.hands[b].length);
  order.push(...rest);
  const W = team(order[0]);
  const pPos = order.indexOf(partner(order[0]));
  const up = pPos === 1 ? 3 : pPos === 2 ? 2 : 1;
  const old = this.levels.slice();
  const wasLevelTeam = this.levelTeam;
  let text;
  let gameOver = false;
  if (wasLevelTeam === W && this.levels[W] === 14) {
    if (up >= 2) { gameOver = true; text = '过A成功！'; }
    else {
      this.aFails[W]++;
      text = '打A没过（队友末游），第' + this.aFails[W] + '次';
      if (this.aFails[W] >= 3) { this.levels[W] = 2; this.aFails[W] = 0; text += '，三次没过，回到2'; }
    }
  } else {
    if (wasLevelTeam !== W && this.levels[wasLevelTeam] === 14) {
      this.aFails[wasLevelTeam]++;
      if (this.aFails[wasLevelTeam] >= 3) { this.levels[wasLevelTeam] = 2; this.aFails[wasLevelTeam] = 0; }
    }
    this.levels[W] = Math.min(14, this.levels[W] + up);
    text = (up === 3 ? '双上' : up === 2 ? '' : '') + '升' + up + '级，打' + rname(this.levels[W]);
  }
  this.levelTeam = W;
  this.prevOrder = order;
  this.result = { order, team: W, up, old, levels: this.levels.slice(), text, gameOver };
  this.phase = gameOver ? 'gameover' : 'roundend';
  if (gameOver) this.winner = W;
  this.say((W === 0 ? this.names[0] + '/' + this.names[2] : this.names[1] + '/' + this.names[3]) + ' 赢了这局，' + text);
  return true;
};
// 给某个座位看的画面数据（只含自己的手牌）
Game.prototype.view = function (s) {
  const lv = this.lv();
  return {
    seat: s, phase: this.phase, lv, levels: this.levels, levelTeam: this.levelTeam, aFails: this.aFails,
    roundNo: this.roundNo, names: this.names,
    hand: this.hands ? sortHand(this.hands[s], lv) : [],
    counts: this.hands ? this.hands.map(h => h.length) : [0, 0, 0, 0],
    turn: this.turn, last: this.last ? { seat: this.last.seat, combo: this.last.combo } : null,
    table: this.table, finished: this.finished || [], result: this.result, msg: this.msg,
    tribute: this.tribute, needReturn: this.hands ? this.needReturn(s) : false, winner: this.winner
  };
};
// 电脑替某个座位行动（不行动返回 null）
Game.prototype.aiAction = function (s) {
  const lv = this.lv();
  if (this.phase === 'return') {
    if (!this.needReturn(s)) return null;
    return { type: 'return', card: aiReturn(this.hands[s], lv) };
  }
  if (this.phase !== 'play' || this.turn !== s) return null;
  const cur = this.last ? this.last.combo : null;
  const curSeat = this.last ? this.last.seat : -1;
  const ctx = {
    cur, curSeat, isPartner: curSeat >= 0 && team(curSeat) === team(s),
    seatCards: this.hands.map(h => h.length),
    nextOppCards: this.hands[this.nextActive(s)].length + (team(this.nextActive(s)) === team(s) ? 99 : 0)
  };
  const p = aiPlay(this.hands[s], lv, ctx);
  if (!p) return cur ? { type: 'pass' } : { type: 'play', cards: [sortHand(this.hands[s], lv)[0]] };
  return { type: 'play', cards: p.cards, pick: { type: p.combo.type, key: p.combo.key } };
};

function cardText(id) { const c = card(id); return c.r >= 16 ? rname(c.r) : SUIT[c.s] + rname(c.r); }

G.GD = {
  card, isWild, val, cval, sortHand, rname, SUIT, analyze, beats, isBomb, power, genAll,
  aiPlay, aiTribute, aiReturn, canReturn, Game, comboName, cardText, team, partner, cost
};
})(typeof window !== 'undefined' ? window : globalThis);
