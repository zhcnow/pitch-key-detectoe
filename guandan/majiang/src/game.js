// 一局麻将的流程。mode：'xz' 血战到底（换三张、定缺、一家胡了接着打，直到三家胡或摸完）；'lz' 兰州麻将（有字牌，一家胡就结束）
(function (G) {
'use strict';
const M = G.MJ;
class Game {
  constructor(opts) {
    opts = opts || {};
    this.mode = opts.mode || 'xz'; this.rnd = opts.rnd || Math.random;
    this.scores = opts.scores || [0, 0, 0, 0]; this.roundNo = 0; this.dealer = 0;
    this.deal();
  }
  alive(p) { return !this.won[p]; }
  deal() {
    this.wall = M.makeWall(this.mode, this.rnd);
    this.hands = [0, 1, 2, 3].map(() => []);
    for (let p = 0; p < 4; p++) this.hands[p] = M.sortTiles(this.wall.splice(0, p === this.dealer ? 14 : 13));
    this.melds = [[], [], [], []]; this.discards = [[], [], [], []];
    this.que = [null, null, null, null]; this.won = [null, null, null, null]; this.winN = 0;
    this.swapSel = [null, null, null, null]; this.swapDir = -1; this.got = [null, null, null, null];
    this.delta = [0, 0, 0, 0]; this.ledger = []; this.gangPays = [];
    this.turn = this.dealer; this.wait = null; this.drawn = null; this.afterGang = -1; this.lastDiscard = null;
    this.result = null; this.roundNo++; this.log = []; this.taken = 0;
    this.phase = this.mode === 'xz' ? 'swap' : 'play';
    if (this.phase === 'play') this.wait = { type: 'discard', p: this.dealer };
  }
  pay(from, to, amt, why) { if (!amt) return; this.delta[from] -= amt; this.delta[to] += amt; this.ledger.push({ from, to, amt, why }); }
  others(p) { return [1, 2, 3].map(k => (p + k) % 4).filter(q => this.alive(q)); }
  nextAlive(p) { for (let k = 1; k <= 4; k++) { const q = (p + k) % 4; if (this.alive(q)) return q; } return p; }
  // ---------- 换三张、定缺 ----------
  swap(p, tiles) {
    if (this.phase !== 'swap' || this.swapSel[p]) return false;
    if (!tiles || tiles.length !== 3 || new Set(tiles.map(M.suit)).size !== 1 || M.suit(tiles[0]) > 2) return false;
    const h = this.hands[p].slice(); for (const t of tiles) { const i = h.indexOf(t); if (i < 0) return false; h.splice(i, 1); }
    this.swapSel[p] = tiles.slice(); this.hands[p] = h;
    if (this.swapSel.every(x => x)) {
      this.swapDir = Math.floor(this.rnd() * 3); // 0 给下家 1 给上家 2 给对家
      const off = [1, 3, 2][this.swapDir];
      for (let q = 0; q < 4; q++) { const to = (q + off) % 4; this.hands[to] = M.sortTiles(this.hands[to].concat(this.swapSel[q])); this.got[to] = this.swapSel[q].slice(); }
      this.phase = 'que';
    }
    return true;
  }
  setQue(p, s) {
    if (this.phase !== 'que' || this.que[p] != null || !(s >= 0 && s <= 2)) return false;
    this.que[p] = s;
    if (this.que.every(x => x != null)) { this.phase = 'play'; this.wait = { type: 'discard', p: this.dealer }; this.turn = this.dealer; }
    return true;
  }
  queOK(p, hand) { return this.mode !== 'xz' || !hand.some(t => M.suit(t) === this.que[p]); }
  winFor(p, hand) { if (!this.queOK(p, hand)) return null; return M.winInfo(hand, this.mode, this.melds[p].length); }
  // ---------- 摸牌、自己能做的事 ----------
  startTurn(p) {
    if (!this.wall.length) return this.endWall();
    const t = this.wall.shift(); this.hands[p] = M.sortTiles(this.hands[p].concat([t])); this.drawn = t;
    this.turn = p; this.wait = { type: 'discard', p };
  }
  selfOpts(p) {
    if (!this.wait || this.wait.type !== 'discard' || this.wait.p !== p) return null;
    const h = this.hands[p]; const c = M.counts(h); const o = { hu: !!this.winFor(p, h), agang: [], bgang: [] };
    if (this.wall.length) {
      for (let t = 0; t < 34; t++) if (c[t] === 4 && (this.mode !== 'xz' || M.suit(t) !== this.que[p])) o.agang.push(t);
      this.melds[p].forEach(m => { if (m.t === 'peng' && c[m.tile]) o.bgang.push(m.tile); });
    }
    return o;
  }
  hu(p) {
    const o = this.selfOpts(p); if (!o || !o.hu) return false;
    const info = this.winFor(p, this.hands[p]);
    const ex = ['自摸']; if (this.afterGang === p) ex.push('杠上花'); if (!this.wall.length) ex.push('海底捞月');
    this.award(p, info, ex, true, -1, this.drawn);
    if (this.phase !== 'over') this.startTurn(this.nextAlive(p));
    return true;
  }
  gang(p, t) {
    const o = this.selfOpts(p); if (!o) return false;
    if (o.agang.indexOf(t) >= 0) {
      this.hands[p] = this.hands[p].filter(x => x !== t); this.melds[p].push({ t: 'agang', tile: t });
      if (this.mode === 'xz') this.others(p).forEach(q => { this.pay(q, p, 2, '暗杠'); this.gangPays.push({ from: q, to: p, amt: 2 }); });
      this.log.push({ p, act: 'agang', t }); this.afterGang = p; this.startTurn(p); return true;
    }
    if (o.bgang.indexOf(t) >= 0) {
      // 别人能抢杠胡吗
      const robbers = this.others(p).filter(q => this.winFor(q, this.hands[q].concat([t])));
      this.log.push({ p, act: 'bgang', t });
      if (robbers.length) { const opts = {}; robbers.forEach(q => opts[q] = ['hu', 'pass']); this.wait = { type: 'claim', tile: t, from: p, opts, ans: {}, rob: true }; return true; }
      return this.doBgang(p, t);
    }
    return false;
  }
  doBgang(p, t) {
    const i = this.hands[p].indexOf(t); this.hands[p].splice(i, 1);
    this.melds[p].find(m => m.t === 'peng' && m.tile === t).t = 'bgang';
    if (this.mode === 'xz') this.others(p).forEach(q => { this.pay(q, p, 1, '补杠'); this.gangPays.push({ from: q, to: p, amt: 1 }); });
    this.afterGang = p; this.startTurn(p); return true;
  }
  mustDiscardQue(p) { return this.mode === 'xz' && this.hands[p].some(t => M.suit(t) === this.que[p]); }
  discard(p, t) {
    if (!this.wait || this.wait.type !== 'discard' || this.wait.p !== p) return false;
    const h = this.hands[p]; const i = h.indexOf(t); if (i < 0) return false;
    if (this.mustDiscardQue(p) && M.suit(t) !== this.que[p]) return false;
    h.splice(i, 1); this.discards[p].push(t); this.drawn = null;
    const gangPao = this.afterGang === p; this.afterGang = -1;
    this.lastDiscard = { p, t }; this.log.push({ p, act: 'discard', t });
    const opts = {};
    this.others(p).forEach(q => {
      const a = []; const c = M.counts(this.hands[q]);
      if (this.winFor(q, this.hands[q].concat([t]))) a.push('hu');
      const okSuit = this.mode !== 'xz' || M.suit(t) !== this.que[q];
      if (okSuit && this.wall.length) { if (c[t] >= 2) a.push('peng'); if (c[t] === 3) a.push('gang'); }
      if (a.length) { a.push('pass'); opts[q] = a; }
    });
    if (Object.keys(opts).length) { this.wait = { type: 'claim', tile: t, from: p, opts, ans: {}, gangPao }; return true; }
    this.startTurn(this.nextAlive(p)); return true;
  }
  answer(q, act) {
    const w = this.wait; if (!w || w.type !== 'claim' || !w.opts[q] || w.ans[q] || w.opts[q].indexOf(act) < 0) return false;
    w.ans[q] = act;
    if (Object.keys(w.opts).every(k => w.ans[k])) this.resolve();
    return true;
  }
  resolve() {
    const w = this.wait; const from = w.from, t = w.tile;
    const order = [1, 2, 3].map(k => (from + k) % 4);
    let hus = order.filter(q => w.ans[q] === 'hu');
    if (hus.length) {
      if (this.mode === 'lz') hus = hus.slice(0, 1); // 兰州：一炮只给最近的一家
      if (w.rob) { const i = this.hands[from].indexOf(t); this.hands[from].splice(i, 1); }
      else this.discards[from].pop();
      this.taken++;
      hus.forEach(q => {
        const ex = []; if (w.rob) ex.push('抢杠胡'); if (w.gangPao) ex.push('杠上炮'); if (!this.wall.length) ex.push('海底炮');
        this.award(q, this.winFor(q, this.hands[q].concat([t])), ex, false, from, t);
      });
      if (this.phase === 'over') return;
      // 血战：从最后一个胡牌的人下家接着打
      this.startTurn(this.nextAlive(hus[hus.length - 1])); return;
    }
    if (w.rob) { return this.doBgang(from, t); }
    const g = order.find(q => w.ans[q] === 'gang'), pg = order.find(q => w.ans[q] === 'peng');
    if (g != null) {
      this.discards[from].pop(); this.hands[g] = this.hands[g].filter(x => x !== t); this.melds[g].push({ t: 'mgang', tile: t, from });
      if (this.mode === 'xz') { this.pay(from, g, 2, '直杠'); this.gangPays.push({ from, to: g, amt: 2 }); }
      this.log.push({ p: g, act: 'mgang', t }); this.afterGang = g; this.startTurn(g); return;
    }
    if (pg != null) {
      this.discards[from].pop(); for (let k = 0; k < 2; k++) this.hands[pg].splice(this.hands[pg].indexOf(t), 1);
      this.melds[pg].push({ t: 'peng', tile: t, from }); this.log.push({ p: pg, act: 'peng', t });
      this.turn = pg; this.drawn = null; this.wait = { type: 'discard', p: pg }; return;
    }
    this.startTurn(this.nextAlive(from));
  }
  award(p, info, extra, zimo, from, tile) {
    // 点炮的那张牌不放进手里（一炮多响时几家都用它），只记在 won.tile
    const hand = zimo ? this.hands[p] : this.hands[p].concat([tile]);
    const f = this.mode === 'xz' ? M.fanXZ(hand, this.melds[p], info, extra) : M.fanLZ(hand, this.melds[p], info);
    if (this.mode === 'lz') { if (zimo) f.names.push('自摸'); }
    this.won[p] = { order: ++this.winN, fan: f.fan, mult: f.mult, names: f.names, zimo, from, tile };
    if (this.mode === 'xz') {
      if (zimo) this.others(p).forEach(q => this.pay(q, p, f.mult, '自摸')); else this.pay(from, p, f.mult, '点炮');
    } else {
      if (zimo) [1, 2, 3].forEach(k => this.pay((p + k) % 4, p, 2 * f.mult, '自摸')); else this.pay(from, p, 3 * f.mult, '点炮');
    }
    this.log.push({ p, act: 'hu', t: tile, zimo, from });
    if (this.mode === 'lz' || this.winN >= 3) this.finish(p);
    else { this.wait = null; }
  }
  // 摸完了：血战查花猪、查大叫、退杠钱
  endWall() {
    const extra = [];
    if (this.mode === 'xz') {
      const left = [0, 1, 2, 3].filter(p => this.alive(p));
      if (left.length >= 2) {
        const pig = left.filter(p => this.hands[p].some(t => M.suit(t) === this.que[p]));
        const rest = left.filter(p => pig.indexOf(p) < 0);
        pig.forEach(p => rest.forEach(q => this.pay(p, q, 16, '花猪')));
        const best = {};
        rest.forEach(p => {
          const ws = M.waits(this.hands[p], 'xz', this.melds[p].length, this.que[p]);
          if (ws.length) best[p] = Math.max(...ws.map(t => { const h = this.hands[p].concat([t]); return M.fanXZ(h, this.melds[p], M.winInfo(h, 'xz', this.melds[p].length), []).mult; }));
        });
        const noTing = rest.filter(p => best[p] == null);
        noTing.forEach(p => Object.keys(best).forEach(q => this.pay(p, +q, best[q], '查叫')));
        left.filter(p => best[p] == null).forEach(p => this.gangPays.filter(g => g.to === p).forEach(g => this.pay(p, g.from, g.amt, '退杠钱')));
        extra.push({ pig, ting: Object.keys(best).map(Number) });
      }
    }
    this.finish(-1, extra[0]);
  }
  finish(last, chk) {
    this.phase = 'over'; this.wait = null;
    for (let p = 0; p < 4; p++) this.scores[p] += this.delta[p];
    this.result = { delta: this.delta.slice(), ledger: this.ledger.slice(), won: this.won.slice(), chk: chk || null, draw: this.winN === 0 };
    // 下一局庄家：第一个胡的人；没人胡就轮到下家
    const first = this.won.findIndex(w => w && w.order === 1);
    this.dealer = first >= 0 ? first : (this.dealer + 1) % 4;
  }
  // ---------- 电脑 ----------
  visible() { const c = new Array(34).fill(0); this.discards.forEach(d => d.forEach(t => c[t]++)); this.melds.forEach(ms => ms.forEach(m => c[m.tile] += m.t === 'peng' ? 3 : 4)); return c; }
  humanNeeded(h) {
    if (this.phase === 'swap') return !this.swapSel[h];
    if (this.phase === 'que') return this.que[h] == null;
    const w = this.wait; if (!w) return false;
    if (w.type === 'discard') return w.p === h;
    return !!w.opts[h] && !w.ans[h];
  }
  aiStep(bots) {
    if (this.phase === 'over') return false;
    if (this.phase === 'swap') { let did = false; bots.forEach(p => { if (!this.swapSel[p]) { this.swap(p, M.aiSwap(this.hands[p])); did = true; } }); return did; }
    if (this.phase === 'que') { let did = false; bots.forEach(p => { if (this.que[p] == null) { this.setQue(p, M.aiQue(this.hands[p])); did = true; } }); return did; }
    const w = this.wait; if (!w) return false;
    if (w.type === 'claim') {
      let did = false;
      for (const q of Object.keys(w.opts).map(Number)) {
        if (bots.indexOf(q) < 0 || w.ans[q]) continue;
        const a = w.opts[q]; let act = 'pass';
        if (a.indexOf('hu') >= 0) act = 'hu';
        else if (a.indexOf('gang') >= 0) act = 'gang';
        else if (a.indexOf('peng') >= 0 && this.aiWantsPeng(q, w.tile)) act = 'peng';
        did = true; this.answer(q, act); if (this.wait !== w) break;
      }
      return did;
    }
    const p = w.p; if (bots.indexOf(p) < 0) return false;
    const o = this.selfOpts(p);
    if (o.hu) return this.hu(p);
    if (o.agang.length) return this.gang(p, o.agang[0]);
    if (o.bgang.length) return this.gang(p, o.bgang[0]);
    return this.discard(p, M.aiDiscard(this.hands[p], this.melds[p].length, this.mode, this.mode === 'xz' ? this.que[p] : null, this.visible()));
  }
  aiWantsPeng(q, t) {
    const h = this.hands[q]; const n = this.melds[q].length;
    if (n === 0 && M.counts(h).filter(x => x >= 2).length >= 4) return false; // 在做七对
    const before = M.shanten(M.counts(h), n, this.mode);
    const h2 = h.slice(); h2.splice(h2.indexOf(t), 1); h2.splice(h2.indexOf(t), 1);
    const que = this.mode === 'xz' ? this.que[q] : null;
    const d = M.aiDiscard(h2, n + 1, this.mode, que); h2.splice(h2.indexOf(d), 1);
    return M.shanten(M.counts(h2), n + 1, this.mode) < before;
  }
}
G.MJGame = Game;
})(typeof window !== 'undefined' ? window : global);
