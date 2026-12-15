// 测试用驱动：在 jsdom 里打开真实的 out/index.html（和网页版/APK 用的是同一个文件），
// 像玩家一样点按钮、选牌、出牌。testers 用 require('/home/claude/gd/test/harness.js')。
const { JSDOM } = require('/home/claude/gd/npm/node_modules/jsdom');
const fs = require('fs');
const HTML_PATH = process.env.GD_HTML || '/home/claude/gd/out/index.html';

function seeded(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

// ---------- 模拟 PeerJS 联网（同一个 node 进程里的几个窗口互相连） ----------
const NET = { peers: new Map(), n: 0 };
function makeMockPeer(w) {
  const later = f => setTimeout(f, 1);
  class Conn {
    constructor(peer, remoteId) { this.peer = peer; this.remoteId = remoteId; this.h = {}; this.connectionId = 'c' + (++NET.n); this.open = false; }
    on(ev, f) { (this.h[ev] = this.h[ev] || []).push(f); return this; }
    emit(ev, ...a) { (this.h[ev] || []).forEach(f => { try { f(...a); } catch (e) { console.error('conn handler error', e); } }); }
    send(d) { const o = this.other; if (!o || !this.open) return; later(() => o.emit('data', d)); }
    close() { if (!this.open) return; this.open = false; const o = this.other; this.emit('close'); if (o && o.open) { o.open = false; later(() => o.emit('close')); } }
  }
  class Peer {
    constructor(id, opts) {
      if (typeof id !== 'string') id = 'anon' + (++NET.n);
      this.id = id; this.h = {}; this.conns = []; this.destroyed = false;
      later(() => {
        if (NET.peers.has(id)) { this.emit('error', { type: 'unavailable-id' }); return; }
        NET.peers.set(id, this); this.emit('open', id);
      });
    }
    on(ev, f) { (this.h[ev] = this.h[ev] || []).push(f); return this; }
    emit(ev, ...a) { (this.h[ev] || []).forEach(f => { try { f(...a); } catch (e) { console.error('peer handler error', e); } }); }
    connect(remoteId) {
      const c = new Conn(this, remoteId); this.conns.push(c);
      later(() => {
        const r = NET.peers.get(remoteId);
        if (!r || r.destroyed) { this.emit('error', { type: 'peer-unavailable' }); return; }
        const rc = new Conn(r, this.id); r.conns.push(rc); c.other = rc; rc.other = c; c.open = rc.open = true;
        r.emit('connection', rc); later(() => { rc.emit('open'); c.emit('open'); });
      });
      return c;
    }
    destroy() { this.destroyed = true; NET.peers.delete(this.id); this.conns.forEach(c => c.close()); }
    reconnect() { }
  }
  return Peer;
}

// ---------- 模拟热点模式：安卓房主的小服务器 + 苹果浏览器的 WebSocket ----------
const LAN = { host: null, next: 1, socks: new Map(), running: false };
function lanHostMock(w) {
  LAN.host = w;
  return {
    start() { LAN.running = true; return JSON.stringify({ port: 8080, ips: ['192.168.43.1'] }); },
    ips() { return JSON.stringify({ port: LAN.running ? 8080 : 0, ips: ['192.168.43.1'] }); },
    send(id, text) { const ws = LAN.socks.get(id); if (ws && ws.readyState === 1) setTimeout(() => ws.onmessage && ws.onmessage({ data: text }), 1); },
    stop() { LAN.running = false; for (const ws of LAN.socks.values()) ws._srvClose(); LAN.socks.clear(); }
  };
}
class MockWS {
  constructor(url) {
    this.url = url; this.readyState = 0;
    setTimeout(() => {
      if (!LAN.running || !LAN.host) { this.readyState = 3; this.onclose && this.onclose({}); return; }
      this.id = LAN.next++; LAN.socks.set(this.id, this); this.readyState = 1;
      LAN.host.gdlan_on(JSON.stringify({ e: 'conn', id: this.id }));
      this.onopen && this.onopen({});
    }, 2);
  }
  send(t) { if (this.readyState !== 1) return; const id = this.id; setTimeout(() => LAN.host.gdlan_on(JSON.stringify({ e: 'data', id, text: t })), 1); }
  close() { if (this.readyState === 3) return; this.readyState = 3; LAN.socks.delete(this.id); const id = this.id; setTimeout(() => LAN.host.gdlan_on(JSON.stringify({ e: 'closed', id })), 1); this.onclose && this.onclose({}); }
  _srvClose() { if (this.readyState === 3) return; this.readyState = 3; setTimeout(() => this.onclose && this.onclose({}), 1); }
}
const dummyBT = w => ({ prepare() { }, host() { }, stop() { }, scan() { }, connect() { }, send() { }, name() { return 'phone'; } });

// opts: { lang:'zh'|'en'|'pt', seed:number, fast:true, bt: fn(w)->GDBT, android:bool, width, height }
function open(name, opts = {}) {
  const html = fs.readFileSync(HTML_PATH, 'utf8');
  const toasts = [], errors = [];
  const dom = new JSDOM(html, {
    url: (opts.lanClient ? 'http://192.168.43.1:8080/' + (opts.search ? '' : '#' + encodeURIComponent(name)) : 'https://example.org/' + encodeURIComponent(name)) + (opts.search || ''), runScripts: 'dangerously', pretendToBeVisual: true,
    beforeParse(w) {
      if (opts.fast !== false) { const st = w.setTimeout.bind(w); w.setTimeout = (f, ms) => st(f, Math.min(ms || 0, 5)); }
      w.confirm = () => true; w.scrollTo = () => { }; w.alert = () => { };
      if (opts.seed) w.Math.random = seeded(opts.seed);
      if (name) w.localStorage.setItem('gd_name', name);
      if (opts.lang) w.localStorage.setItem('gd_lang', opts.lang);
      if (opts.bt) w.GDBT = opts.bt(w);
      if (opts.lanHost) { if (!w.GDBT) w.GDBT = dummyBT(w); w.GDLAN = lanHostMock(w); }
      if (opts.lanClient) { w.GD_LAN = 1; w.WebSocket = MockWS; }
      if (opts.search) { /* 邀请链接等：jsdom 的 url 里带 ?room= */ }
      Object.defineProperty(w, 'innerWidth', { value: opts.width || 390, configurable: true });
      Object.defineProperty(w, 'innerHeight', { value: opts.height || 844, configurable: true });
      w.addEventListener('error', e => errors.push(String(e.message || e.error)));
    }
  });
  const w = dom.window;
  w.Peer = makeMockPeer(w);
  // 记录所有提示（toast）
  const obs = new w.MutationObserver(() => { const t = w.document.querySelector('.toast'); if (t && t.style.display !== 'none' && toasts[toasts.length - 1] !== t.textContent) toasts.push(t.textContent); });
  obs.observe(w.document.body, { subtree: true, childList: true, characterData: true, attributes: true });
  return wrap(w, toasts, errors);
}

function wrap(w, toasts, errors) {
  const d = w.document;
  const api = {
    w, toasts, errors,
    get S() { return w.__gd.S; }, get H() { return w.__gd.H; }, get view() { return w.__gd.S.view; }, GD: w.GD,
    sleep: ms => new Promise(r => setTimeout(r, ms || 10)),
    // 点 data-a 按钮；extra 可加属性选择器，比如 '[data-s="2"]'
    click(a, extra = '') { const el = d.querySelector('[data-a="' + a + '"]' + extra); if (!el) return false; el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); return true; },
    // 按按钮上的字点（只找 button/[data-a]）
    clickText(t) { const el = [...d.querySelectorAll('[data-a],button')].find(e => e.textContent.trim() === t || e.textContent.includes(t)); if (!el) return false; el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); return true; },
    buttons() { return [...d.querySelectorAll('#app [data-a]')].map(e => e.dataset.a + (e.dataset.s ? '[' + e.dataset.s + ']' : '') + ':' + e.textContent.trim().replace(/\s+/g, ' ').slice(0, 30)); },
    type(id, text) { const el = d.getElementById(id); if (!el) return false; el.value = text; el.dispatchEvent(new w.Event('input', { bubbles: true })); return true; },
    text() { return d.getElementById('app').textContent.replace(/\s+/g, ' ').trim(); },
    html() { return d.getElementById('app').innerHTML; },
    msg() { const m = d.querySelector('.msg'); return m ? m.textContent : ''; },
    // 手牌：[{id, label}]，label 是屏幕上的字（比如 "10♥" "大王" "JK"）
    hand() { return [...d.querySelectorAll('.hand [data-id], .col [data-id]')].map(e => ({ id: +e.dataset.id, label: e.textContent.trim(), sel: e.classList.contains('sel'), wild: e.classList.contains('wild') })); },
    // 点手里的牌（像手指点一下），ids 是牌 id
    tap(ids) { for (const id of [].concat(ids)) { const el = d.querySelector('.hand [data-id="' + id + '"], .col [data-id="' + id + '"]'); if (!el) return false; el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); } return true; },
    selected() { return [...w.__gd.S.sel]; },
    cardName(id) { const c = w.GD.card(id); return c.r >= 16 ? (c.r === 17 ? 'BJ' : 'SJ') : (w.GD.SUIT[c.s] + w.GD.rname(c.r)); },
    // 简单自动出牌：用“提示”按钮出，队友管着就不要
    autoStep() {
      const v = w.__gd.S.view; if (!v) return;
      if (d.querySelector('[data-a=pick]')) { api.click('pick'); return; }
      if (d.querySelector('[data-a=next]')) { api.click('next'); return; }
      if (v.needReturn) { const id = v.hand.find(id => w.GD.canReturn(id, v.lv)); w.__gd.S.sel = new Set([id]); api.click('ret'); return; }
      if (v.phase === 'play' && v.turn === v.seat && !w.__gd.S.auto) {
        if (v.last && v.last.seat % 2 === v.seat % 2) { api.click('pass'); return; }
        api.click('hint');
        if (w.__gd.S.sel.size) api.click('play'); else api.click('pass');
      }
    },
  };
  return api;
}

// 蓝牙模拟：bluetoothPair() 返回两个 GDBT 工厂，第一个当房主
function bluetoothPair(hostName = 'Tony的手机') {
  const ends = {};
  const mkEnd = (me, other, myId, otherId) => w => {
    ends[me] = w;
    return {
      prepare() { setTimeout(() => w.gdbt_on(JSON.stringify({ e: 'ready' })), 0); }, host() { }, stop() { }, name() { return hostName; },
      scan() { setTimeout(() => w.gdbt_on(JSON.stringify({ e: 'device', name: hostName, addr: 'AA:BB', bonded: true })), 0); },
      connect() { setTimeout(() => { ends[other].gdbt_on(JSON.stringify({ e: 'conn', id: otherId })); w.gdbt_on(JSON.stringify({ e: 'conn', id: myId })); }, 0); },
      send(id, text) { setTimeout(() => ends[other].gdbt_on(JSON.stringify({ e: 'data', id: otherId, text })), 0); },
    };
  };
  return { host: mkEnd('h', 'c', 1, 'h'), client: mkEnd('c', 'h', 'h', 1) };
}

module.exports = { open, bluetoothPair, seeded, NET, LAN };
