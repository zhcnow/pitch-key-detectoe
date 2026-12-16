// 兰州麻将一局的流程（照 mdgsf 那页的规则；杠分按 Tony 说的：暗杠三家各付2分，明杠放杠的人付1分）：甩牌 → 庄家摸牌出牌 → 报听/洗澡/吃碰杠/截胡 → 按「胡一次/胡两次/胡到底」结束
(function (G) {
'use strict';
const M = G.MJ, L = G.LZ;
class LZGame {
  constructor(opts) {
    opts = opts || {};
    this.mode = 'lz'; this.rnd = opts.rnd || Math.random; this.getOpts = opts.getOpts || (() => opts.lz || {});
    this.scores = opts.scores || [0, 0, 0, 0]; this.roundNo = 0;
    this.dealer = Math.floor(this.rnd() * 4); // 第一局庄家随机
    this.deal();
  }
  alive() { return true; }
  meldN(p) { return this.melds[p].length + this.shuai[p].length / 3; }
  deal() {
    const O = this.O = L.norm(this.getOpts());
    this.J = L.jokers(O);
    this.wall = M.makeWall('lz', this.rnd);
    this.hands = [0, 1, 2, 3].map(() => M.sortTiles(this.wall.splice(0, 13)));
    this.melds = [[], [], [], []]; this.discards = [[], [], [], []]; this.shuai = [[], [], [], []];
    this.shuaiDone = [!O.shuai, !O.shuai, !O.shuai, !O.shuai];
    this.ting = [false, false, false, false]; this.bath = [false, false, false, false]; this.block = [null, null, null, null];
    this.que = [null, null, null, null]; this.won = [0, 0, 0, 0]; this.wins = []; this.zimoN = 0;
    this.delta = [0, 0, 0, 0]; this.ledger = [];
    this.turn = this.dealer; this.wait = null; this.drawn = null; this.lastDiscard = null;
    this.result = null; this.roundNo++; this.log = []; this.taken = 0; this.endBy = null;
    this.phase = O.shuai ? 'shuai' : 'play';
    if (this.phase === 'play') this.startTurn(this.dealer);
  }
  pay(from, to, amt, why) { if (!amt) return; this.delta[from] -= amt; this.delta[to] += amt; this.ledger.push({ from, to, amt, why }); }
  nextAlive(p) { return (p + 1) % 4; }
  queOK() { return true; }
  mustDiscardQue() { return false; }
  // ---------- 甩牌 ----------
  doShuai(p, tiles) {
    if (this.phase !== 'shuai' || this.shuaiDone[p]) return false;
    tiles = tiles || [];
    if (tiles.length % 3 || tiles.some(t => L.SHUAI_OK.indexOf(t) < 0)) return false;
    const h = this.hands[p].slice(); for (const t of tiles) { const i = h.indexOf(t); if (i < 0) return false; h.splice(i, 1); }
    this.hands[p] = h; this.shuai[p] = M.sortTiles(tiles); this.shuaiDone[p] = true;
    if (tiles.length) this.log.push({ p, act: 'shuai', n: tiles.length });
    if (this.shuaiDone.every(x => x)) { this.phase = 'play'; this.startTurn(this.dealer); }
    return true;
  }
  // 能不能胡：报听玩法要先报听
  canWin(p, hand, winTile) {
    if (this.O.baoting && !this.ting[p]) return null;
    return L.evaluate(hand, this.meldN(p), this.O, winTile);
  }
  startTurn(p) {
    if (!this.wall.length) return this.endWall();
    const t = this.wall.shift(); this.hands[p] = M.sortTiles(this.hands[p].concat([t])); this.drawn = t;
    this.turn = p; this.block[p] = null; this.wait = { type: 'discard', p };
  }
  canGang() { return this.O.chi !== 'mq' && this.wall.length > 0; }
  // 报听以后暗杠、续杠不能改变听的牌
  gangKeepsTing(p, hand, t, n) {
    const before = this.hands[p].slice(); before.splice(before.indexOf(this.drawn), 1);
    const w0 = L.waits(before, this.meldN(p), this.O).join(',');
    const after = hand.slice(); for (let k = 0; k < n; k++) after.splice(after.indexOf(t), 1);
    return L.waits(after, this.meldN(p) + (n === 4 ? 1 : 0), this.O).join(',') === w0 && w0 !== '';
  }
  selfOpts(p) {
    if (!this.wait || this.wait.type !== 'discard' || this.wait.p !== p) return null;
    const h = this.hands[p]; const c = M.counts(h);
    const o = { hu: this.drawn != null && !!this.canWin(p, h, this.drawn), agang: [], bgang: [], ting: [], locked: this.ting[p] };
    if (this.canGang()) {
      for (let t = 0; t < 34; t++) if (c[t] === 4 && (!this.ting[p] || (t === this.drawn && this.gangKeepsTing(p, h, t, 4)))) o.agang.push(t);
      this.melds[p].forEach(m => { if (m.t === 'peng' && c[m.tile] && (!this.ting[p] || (m.tile === this.drawn && this.gangKeepsTing(p, h, m.tile, 1)))) o.bgang.push(m.tile); });
    }
    if (this.O.baoting && !this.ting[p]) {
      o.ting = L.tingDiscards(h, this.meldN(p), this.O);
      // 洗澡：刚摸到的那张不能拿来报听
      if (this.bath[p] && this.drawn != null) o.ting = o.ting.filter(t => t !== this.drawn);
    }
    return o;
  }
  hu(p) {
    const o = this.selfOpts(p); if (!o || !o.hu) return false;
    const ev = this.canWin(p, this.hands[p], this.drawn);
    const t = this.drawn; this.hands[p].splice(this.hands[p].indexOf(t), 1); this.taken++; this.drawn = null;
    this.award(p, ev, true, -1, t);
    if (this.phase !== 'over') this.startTurn(this.nextAlive(p));
    return true;
  }
  gang(p, t) {
    const o = this.selfOpts(p); if (!o) return false;
    if (o.agang.indexOf(t) >= 0) {
      this.hands[p] = this.hands[p].filter(x => x !== t); this.melds[p].push({ t: 'agang', tile: t });
      [1, 2, 3].forEach(k => this.pay((p + k) % 4, p, 2, '暗杠')); // 暗杠：另外三家各付2分
    } else if (o.bgang.indexOf(t) >= 0) {
      this.hands[p].splice(this.hands[p].indexOf(t), 1); const m = this.melds[p].find(x => x.t === 'peng' && x.tile === t); m.t = 'bgang';
      this.pay(m.from, p, 1, '明杠'); // 续杠也是明杠：当初打出这张给你碰的人付1分
    } else return false;
    this.bath[p] = false; this.log.push({ p, act: o.agang.indexOf(t) >= 0 ? 'agang' : 'bgang', t });
    this.startTurn(p); return true;
  }
  // declare = true：打这张同时报听
  discard(p, t, declare) {
    if (!this.wait || this.wait.type !== 'discard' || this.wait.p !== p) return false;
    const h = this.hands[p]; const i = h.indexOf(t); if (i < 0) return false;
    if (this.ting[p] && this.drawn != null && t !== this.drawn) return false; // 报听以后只能打摸到的牌
    let firstAfterTing = false;
    if (declare) {
      const o = this.selfOpts(p); if (!o || o.ting.indexOf(t) < 0) return false;
      this.ting[p] = true; this.bath[p] = false; firstAfterTing = true;
    } else if (this.O.baoting && !this.ting[p]) {
      const could = L.tingDiscards(h, this.meldN(p), this.O);
      if (this.bath[p] && t !== this.drawn) this.bath[p] = false;
      if (!this.bath[p] && could.indexOf(t) >= 0) this.bath[p] = true; // 能报听却不报，打的又是能听的牌：洗澡
    }
    h.splice(i, 1); this.discards[p].push(t); this.drawn = null;
    this.lastDiscard = { p, t }; this.log.push({ p, act: declare ? 'ting' : 'discard', t });
    if (this.ting[p]) this.block[p] = t;
    // 报听的人打的牌别人不能胡，报听时打的那一张除外
    const paoOK = !this.ting[p] || firstAfterTing;
    const opts = {}, chi = {};
    for (let k = 1; k <= 3; k++) {
      const q = (p + k) % 4; const a = []; const c = M.counts(this.hands[q]);
      if (paoOK && this.block[q] !== t && this.canWin(q, this.hands[q].concat([t]), t)) a.push('hu');
      if (!this.ting[q] && this.wall.length && this.O.chi !== 'mq') {
        if (c[t] >= 2) a.push('peng'); if (c[t] === 3) a.push('gang');
        if (this.O.chi === 'three' && k === 1 && t < 27) {
          const n = M.num(t); const ch = [];
          [[-2, -1], [-1, 1], [1, 2]].forEach(([x, y]) => { if (n + x >= 1 && n + y <= 9 && c[t + x] && c[t + y]) ch.push([t + x, t + y]); });
          if (ch.length) { a.push('chi'); chi[q] = ch; }
        }
      }
      if (a.length) { a.push('pass'); opts[q] = a; }
    }
    if (Object.keys(opts).length) { this.wait = { type: 'claim', tile: t, from: p, opts, chi, ans: {}, arg: {} }; return true; }
    this.startTurn(this.nextAlive(p)); return true;
  }
  answer(q, act, arg) {
    const w = this.wait; if (!w || w.type !== 'claim' || !w.opts[q] || w.ans[q] || w.opts[q].indexOf(act) < 0) return false;
    if (act === 'chi') { const k = arg | 0; if (!w.chi[q] || !w.chi[q][k]) return false; w.arg[q] = k; }
    w.ans[q] = act;
    // 截胡：离打牌的人最近、选了胡的那家先定下来就不用再等后面的人
    if (Object.keys(w.opts).every(k => w.ans[k])) this.resolve();
    return true;
  }
  resolve() {
    const w = this.wait; const from = w.from, t = w.tile;
    const order = [1, 2, 3].map(k => (from + k) % 4);
    const h = order.find(q => w.ans[q] === 'hu');
    if (h != null) {
      this.discards[from].pop(); this.taken++;
      this.award(h, this.canWin(h, this.hands[h].concat([t]), t), false, from, t);
      if (this.phase === 'over') return;
      this.startTurn(this.nextAlive(from)); return; // 胡了以后，放炮的下家接着摸牌
    }
    const g = order.find(q => w.ans[q] === 'gang'), pg = order.find(q => w.ans[q] === 'peng'), ch = order.find(q => w.ans[q] === 'chi');
    if (g != null) {
      this.discards[from].pop(); this.hands[g] = this.hands[g].filter(x => x !== t); this.melds[g].push({ t: 'mgang', tile: t, from });
      this.pay(from, g, 1, '明杠'); // 明杠：放杠的人付1分
      this.bath[g] = false; this.log.push({ p: g, act: 'mgang', t }); this.startTurn(g); return;
    }
    if (pg != null) {
      this.discards[from].pop(); for (let k = 0; k < 2; k++) this.hands[pg].splice(this.hands[pg].indexOf(t), 1);
      this.melds[pg].push({ t: 'peng', tile: t, from }); this.bath[pg] = false; this.log.push({ p: pg, act: 'peng', t });
      this.turn = pg; this.drawn = null; this.wait = { type: 'discard', p: pg }; return;
    }
    if (ch != null) {
      const two = w.chi[ch][w.arg[ch] || 0];
      this.discards[from].pop(); two.forEach(x => this.hands[ch].splice(this.hands[ch].indexOf(x), 1));
      this.melds[ch].push({ t: 'chi', tiles: M.sortTiles(two.concat([t])), tile: t, from }); this.bath[ch] = false; this.log.push({ p: ch, act: 'chi', t });
      this.turn = ch; this.drawn = null; this.wait = { type: 'discard', p: ch }; return;
    }
    this.startTurn(this.nextAlive(from));
  }
  award(p, ev, zimo, from, tile) {
    const names = ev.names.slice(); if (zimo) names.push('自摸');
    const win = { p, zimo, from, tile, d: ev.d, mult: ev.mult, names, n: this.wins.length + 1 };
    this.wins.push(win); this.won[p]++;
    if (zimo) { this.zimoN++; [1, 2, 3].forEach(k => this.pay((p + k) % 4, p, 2 * ev.mult, '自摸')); }
    else this.pay(from, p, 3 * ev.mult, '点炮');
    this.log.push({ p, act: 'hu', t: tile, zimo, from });
    const need = this.O.hu === 'one' ? 1 : this.O.hu === 'two' ? 2 : Infinity;
    if (zimo && this.zimoN >= need) { this.endBy = p; this.finish(); }
  }
  endWall() { this.endBy = -1; this.finish(); } // 荒庄
  finish() {
    this.phase = 'over'; this.wait = null;
    for (let p = 0; p < 4; p++) this.scores[p] += this.delta[p];
    this.result = { delta: this.delta.slice(), ledger: this.ledger.slice(), wins: this.wins.slice(), won: this.won.slice(), draw: this.wins.length === 0, huang: this.endBy === -1, chk: null };
    // 庄家：胡两次/胡到底每局轮换；胡一次时庄家自摸或荒庄就连庄，否则下家当庄
    if (this.O.hu !== 'one') this.dealer = (this.dealer + 1) % 4;
    else if (!(this.endBy === -1 || this.endBy === this.dealer)) this.dealer = (this.dealer + 1) % 4;
  }
  // ---------- 电脑 ----------
  visible() {
    const c = new Array(34).fill(0); this.discards.forEach(d => d.forEach(t => c[t]++)); this.shuai.forEach(d => d.forEach(t => c[t]++));
    this.melds.forEach(ms => ms.forEach(m => { if (m.t === 'chi') m.tiles.forEach(t => c[t]++); else c[m.tile] += m.t === 'peng' ? 3 : 4; })); return c;
  }
  humanNeeded(h) {
    if (this.phase === 'shuai') return !this.shuaiDone[h];
    const w = this.wait; if (!w) return false;
    if (w.type === 'discard') return w.p === h;
    return !!w.opts[h] && !w.ans[h];
  }
  aiStep(bots) {
    if (this.phase === 'over') return false;
    if (this.phase === 'shuai') { let did = false; bots.forEach(p => { if (!this.shuaiDone[p]) { this.doShuai(p, L.aiShuai(this.hands[p], this.O)); did = true; } }); return did; }
    const w = this.wait; if (!w) return false;
    if (w.type === 'claim') {
      let did = false;
      for (const q of Object.keys(w.opts).map(Number)) {
        if (bots.indexOf(q) < 0 || w.ans[q]) continue;
        const a = w.opts[q]; let act = 'pass', arg = 0;
        if (a.indexOf('hu') >= 0) act = 'hu';
        else if (a.indexOf('gang') >= 0) act = 'gang';
        else if (a.indexOf('peng') >= 0 && this.aiWants(q, [w.tile, w.tile])) act = 'peng';
        else if (a.indexOf('chi') >= 0) { const k = w.chi[q].findIndex(two => this.aiWants(q, two)); if (k >= 0) { act = 'chi'; arg = k; } }
        did = true; this.answer(q, act, arg); if (this.wait !== w) break;
      }
      return did;
    }
    const p = w.p; if (bots.indexOf(p) < 0) return false;
    const o = this.selfOpts(p);
    if (o.hu) return this.hu(p);
    if (o.agang.length) return this.gang(p, o.agang[0]);
    if (o.bgang.length) return this.gang(p, o.bgang[0]);
    if (this.ting[p] && this.drawn != null) return this.discard(p, this.drawn);
    if (o.ting.length) { // 报听：挑听的牌最多的打法
      let best = o.ting[0], bn = -1;
      o.ting.forEach(t => { const h = this.hands[p].slice(); h.splice(h.indexOf(t), 1); const n = L.waits(h, this.meldN(p), this.O).length; if (n > bn) { bn = n; best = t; } });
      return this.discard(p, best, true);
    }
    return this.discard(p, L.aiDiscard(this.hands[p], this.meldN(p), this.O, this.visible()));
  }
  // 碰或吃之后向听数能变小才要（two = 从手里拿出去的两张）
  aiWants(q, two) {
    const h = this.hands[q]; const n = this.meldN(q);
    if (n === 0 && this.O.qd && M.counts(h).filter(x => x >= 2).length >= 4) return false;
    const before = L.shanten(M.counts(h), n, this.O);
    const h2 = h.slice(); two.forEach(x => h2.splice(h2.indexOf(x), 1));
    const d = L.aiDiscard(h2, n + 1, this.O); h2.splice(h2.indexOf(d), 1);
    return L.shanten(M.counts(h2), n + 1, this.O) < before;
  }
}
G.LZGame = LZGame;
})(typeof window !== 'undefined' ? window : global);
