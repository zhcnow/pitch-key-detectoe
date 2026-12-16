// 斗地主一局的流程：发牌 → 叫地主/抢地主 → 出牌 → 结算
(function (G) {
'use strict';
const D = G.DDZ;
class Game {
  constructor(opts) {
    opts = opts || {};
    this.rnd = opts.rnd || Math.random;
    this.scores = opts.scores || [0, 0, 0];
    this.roundNo = 0; this.first = Math.floor(this.rnd() * 3);
    this.deal();
  }
  deal() {
    const deck = D.shuffle([...Array(54).keys()], this.rnd);
    this.hands = [0, 1, 2].map(i => D.sortHand(deck.slice(i * 17, i * 17 + 17)));
    this.bottom = deck.slice(51);
    this.phase = 'bid'; this.lord = -1; this.mult = 1; this.bombs = 0;
    this.bidLog = []; // {p, act:'call'|'nocall'|'rob'|'norob'}
    this.caller = -1; this.lastRob = -1; this.robAsked = {};
    this.turn = this.first; this.cur = null; this.curBy = -1; this.passes = 0;
    this.played = [0, 0, 0]; this.lastPlay = [null, null, null]; // 每人最近出的牌：{ids,c} 或 'pass'
    this.history = []; this.result = null; this.roundNo++;
    this.redeals = this.redeals || 0;
  }
  // 叫地主阶段：现在该谁、问的是叫还是抢
  bidStage() { return this.caller < 0 ? 'call' : 'rob'; }
  bid(p, yes) {
    if (this.phase !== 'bid' || p !== this.turn) return false;
    const stage = this.bidStage();
    this.bidLog.push({ p, act: stage === 'call' ? (yes ? 'call' : 'nocall') : (yes ? 'rob' : 'norob') });
    if (stage === 'call') {
      if (yes) { this.caller = p; this.lastRob = p; this.robAsked = {}; this.robAsked[p] = 0; }
      const nCalls = this.bidLog.length;
      if (!yes && nCalls >= 3 && this.caller < 0) { // 三人都不叫：重新发牌
        this.first = (this.first + 1) % 3; this.redeals++; this.deal(); this.redealt = true; return true;
      }
      this.turn = (p + 1) % 3;
      if (yes) this.nextRob(p); 
      return true;
    }
    // 抢地主
    this.robAsked[p] = (this.robAsked[p] || 0) + 1;
    if (yes) { this.lastRob = p; this.mult *= 2; }
    this.nextRob(p);
    return true;
  }
  nextRob(p) {
    // 叫过之后，没问过的人按顺序各问一次抢不抢；有人抢过的话，叫地主的人最后还有一次机会
    for (let k = 1; k <= 3; k++) {
      const q = (p + k) % 3;
      if (q === this.caller) {
        if (this.robAsked[q] === 0 && this.lastRob !== this.caller && this.bidLog.some(b => b.act === 'rob')) { this.turn = q; return; }
        continue;
      }
      if (this.robAsked[q] === undefined && !this.bidLog.some(b => b.p === q && b.act === 'nocall')) { this.turn = q; return; }
    }
    this.setLord(this.lastRob);
  }
  setLord(p) {
    this.lord = p; this.hands[p] = D.sortHand(this.hands[p].concat(this.bottom));
    this.phase = 'play'; this.turn = p; this.cur = null; this.curBy = -1; this.passes = 0;
  }
  canPlay(p, ids) {
    if (this.phase !== 'play' || p !== this.turn) return null;
    const h = this.hands[p]; if (!ids.length || !ids.every(id => h.indexOf(id) >= 0)) return null;
    const c = D.analyze(ids); if (!c) return null;
    if (this.cur && this.curBy !== p && !D.beats(c, this.cur)) return null;
    return c;
  }
  play(p, ids) {
    const c = this.canPlay(p, ids); if (!c) return false;
    this.hands[p] = this.hands[p].filter(id => ids.indexOf(id) < 0);
    this.cur = c; this.curBy = p; this.passes = 0; this.played[p]++;
    this.lastPlay[p] = { ids: D.sortHand(ids), c };
    if (D.isBomb(c)) { this.mult *= 2; this.bombs++; }
    this.history.push({ p, ids: ids.slice(), c });
    if (!this.hands[p].length) return this.finish(p), true;
    this.turn = (p + 1) % 3; this.lastPlay[this.turn] = null;
    return true;
  }
  pass(p) {
    if (this.phase !== 'play' || p !== this.turn || !this.cur || this.curBy === p) return false;
    this.lastPlay[p] = 'pass'; this.passes++;
    this.history.push({ p, pass: true });
    this.turn = (p + 1) % 3;
    if (this.turn === this.curBy) { this.cur = null; this.passes = 0; this.lastPlay = [null, null, null]; }
    else this.lastPlay[this.turn] = null;
    return true;
  }
  finish(w) {
    const lordWin = w === this.lord;
    const farmers = [0, 1, 2].filter(p => p !== this.lord);
    let spring = false;
    if (lordWin && farmers.every(p => this.played[p] === 0)) spring = true; // 春天
    if (!lordWin && this.played[this.lord] === 1) spring = true; // 反春
    if (spring) this.mult *= 2;
    const m = this.mult; const delta = [0, 0, 0];
    farmers.forEach(p => { delta[p] = lordWin ? -m : m; });
    delta[this.lord] = lordWin ? 2 * m : -2 * m;
    delta.forEach((d, i) => this.scores[i] += d);
    this.phase = 'over'; this.result = { winner: w, lordWin, spring, mult: m, delta };
    this.first = (this.first + 1) % 3;
  }
  // 电脑走一步
  aiStep() {
    const p = this.turn;
    if (this.phase === 'bid') return this.bid(p, D.aiBid(this.hands[p], this.bidStage()));
    if (this.phase !== 'play') return false;
    const st = { hand: this.hands[p], cur: this.curBy === p ? null : this.cur, curBy: this.curBy, me: p, lord: this.lord, cnt: this.hands.map(h => h.length) };
    const ids = D.aiPlay(st);
    if (ids && this.play(p, ids)) return true;
    if (!st.cur) { const h = D.hints(this.hands[p], null); return this.play(p, h[0].ids); }
    return this.pass(p);
  }
}
G.DDZGame = Game;
})(typeof window !== 'undefined' ? window : global);
