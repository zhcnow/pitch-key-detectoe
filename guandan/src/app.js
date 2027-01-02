(function () {
'use strict';
const GD = window.GD;
const T = window.I18N.T;
const $app = document.getElementById('app');
const PREFIX = 'gdhyj-tz7-';
const VERSION = 'v3.7 · 2027-01-02';
const IN_APP = !!window.GDBT;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const team = s => s % 2;
// 网址：邀请链接和分享图上用
const SITE = (/github\.io$/.test(location.hostname) ? location.origin + location.pathname : 'https://zhcnow.github.io/pitch-key-detectoe/guandan/').replace(/index\.html$/, '');
const IS_LAN_PAGE = !!window.GD_LAN;          // 通过房主热点打开的网页
const HAS_LAN = IN_APP && !!window.GDLAN;     // 安卓 App 能开热点房间
// 玩家人数统计（Supabase）：填好项目地址和公开的 anon key 才会发送；空着时什么都不发，首页也不显示。
// 只发匿名的手机随机编号；排行榜的名字只有玩家勾选后才发。
const STATS = { url: 'https://yfiglrmgxttthuaslqeq.supabase.co', key: 'sb_publishable_qnM7YAKUokN5qXQxg4RVPg_Ba5YQwnk' };
const STATS_URL = STATS.url && STATS.key ? STATS.url.replace(/\/+$/, '') : '';
function sbFetch(path, body) {
  return fetch(STATS_URL + path, { method: 'POST', keepalive: true, headers: Object.assign({ apikey: STATS.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, /^sb_/.test(STATS.key) ? {} : { Authorization: 'Bearer ' + STATS.key }), body: JSON.stringify(body || {}) });
}
const INVITE = (() => { const m = /[?&]room=(\d{4})(?!\d)/.exec(location.search || ''); return m ? m[1] : null; })();

const S = {
  screen: 'home', name: localStorage.getItem('gd_name') || '', mode: null, transport: null, code: '',
  me: 0, view: null, lobby: null, sel: new Set(), hint: -1, choose: null, devices: [], btStatus: '', joinAddr: null,
  showRules: false, menu: false, auto: false, busy: false,
  invite: IS_LAN_PAGE ? null : INVITE, lanInfo: null, settleOpen: false, shareImg: null, stats: null,
  board: localStorage.getItem('gd_board') !== '0'
};
// 每台手机一个固定编号，断线或刷新后用它回到原来的座位
let CID = localStorage.getItem('gd_cid');
if (!CID) { CID = Math.random().toString(36).slice(2, 10); try { localStorage.setItem('gd_cid', CID); } catch (e) { } }
let toastT;
function toast(t) {
  let el = document.querySelector('.toast');
  if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); }
  el.textContent = t; el.style.display = 'block';
  clearTimeout(toastT); toastT = setTimeout(() => { el.style.display = 'none'; }, 2200);
}
function myName() { const n = (S.name || '').replace(/^#+/, '').trim().slice(0, 8); return n || T('玩家'); }
// 电脑的名字按每台手机自己的语言显示
function dispName(n) { const m = /^#ai(\d)$/.exec(n || ''); if (!m) return n || ''; const L = AI_NAMES[window.I18N.lang] || AI_NAMES.zh; return L[+m[1]] || T('电脑'); }
const isAI = n => /^#ai\d$/.test(n || '');
// 结构化消息 → 当前语言的文字
function rn(r) { return r >= 16 ? T(r === 16 ? '小王' : '大王') : GD.rname(r); }
function ctext(id) { const c = GD.card(id); return c.r >= 16 ? rn(c.r) : GD.rname(c.r) + GD.SUIT[c.s]; }
const PLACES = ['头游', '二游', '三游', '末游'];
function fmtArg(a, v) {
  if (a == null || typeof a !== 'object') return a;
  if ('n' in a) return dispName(v.names[a.n]);
  if ('ns' in a) return a.ns.map(x => dispName(v.names[x])).join(window.I18N.and());
  if ('c' in a) return ctext(a.c);
  if ('r' in a) return rn(a.r);
  if ('p' in a) return T(PLACES[a.p]);
  return '';
}
function fmtMsg(parts, v) {
  if (!parts) return '';
  if (typeof parts === 'string') return T(parts);
  const cap = t => window.I18N.lang === 'zh' ? t : t.charAt(0).toUpperCase() + t.slice(1);
  return parts.map(x => cap(T(x.k, ...(x.a || []).map(a => fmtArg(a, v))))).join(window.I18N.sep());
}
function comboName(c) { if (!c) return ''; if (c.type === 'bomb') return T('{0}炸', c.n); return T(GD.comboName(c)); }

// ================= 主机（房主或单机）=================
const H = { game: null, seats: null, links: new Map(), aiT: null, settle: { unit: 0, mode: 'round', aBonus: 0 }, ledger: null, matchNo: 0 };
function newLedger() { return { lv: [0, 0, 0, 0], rounds: 0, done: {} }; }
// 记分：每局结束记一次（只在房间里，不存、不上传）
function hostRecord() {
  const g = H.game; if (!g || !g.result) return;
  const key = H.matchNo + '-' + g.roundNo; const L = H.ledger;
  if (L.done[key]) return; L.done[key] = 1;
  const r = g.result, W = r.team, st = H.settle;
  let d = 0;
  if (st.mode === 'round') d = r.up + (r.gameOver ? (st.aBonus | 0) : 0);
  else if (r.gameOver) d = Math.max(0, r.levels[W] - r.levels[1 - W]) + (st.aBonus | 0);
  if (d) for (let s = 0; s < 4; s++) L.lv[s] += team(s) === W ? d : -d;
  L.rounds++;
}
function ledgerInfo() { return { lv: H.ledger.lv.slice(), rounds: H.ledger.rounds, unit: H.settle.unit, mode: H.settle.mode, aBonus: H.settle.aBonus }; }
const AI_NAMES = { zh: ['电脑阿福', '电脑老李', '电脑阿强', '电脑大刘'], en: ['Bot Max', 'Bot Leo', 'Bot Zoe', 'Bot Rex'], sr: ['Bot Marko', 'Bot Ana', 'Bot Luka', 'Bot Mila'], ms: ['Bot Ali', 'Bot Siti', 'Bot Ahmad', 'Bot Mei'], pt: ['Robô Ana', 'Robô Beto', 'Robô Caio', 'Robô Duda'] };
function hostInit() {
  H.game = null; H.links.clear(); H.ledger = newLedger(); H.matchNo = 0;
  H.seats = [{ name: myName(), kind: 'me' }, { kind: 'empty' }, { kind: 'empty' }, { kind: 'empty' }];
  S.me = 0;
}
function aiName() { const used = H.seats.map(s => s.name); for (let i = 0; i < 4; i++) if (used.indexOf('#ai' + i) < 0) return '#ai' + i; return '#ai0'; }
function seatInfo() { return H.seats.map(s => ({ name: s.name || '', kind: s.kind, off: !!s.off, auto: !!s.auto })); }
function lobbyMsg(seat) { return { t: 'lobby', seats: seatInfo(), you: seat, code: S.code, transport: S.transport, settle: Object.assign({}, H.settle) }; }
function pushLobby() {
  for (const [id, L] of H.links) if (L.seat != null) L.send({ t: 'lobby', ...lobbyMsg(L.seat) });
  S.lobby = lobbyMsg(S.me); render();
}
function viewFor(s) { const v = H.game.view(s); v.seats = seatInfo(); v.code = S.code; v.host = s === S.me; v.ledger = ledgerInfo(); return v; }
function pushAll() {
  if (!H.game) return pushLobby();
  if (H.game.result && (H.game.phase === 'roundend' || H.game.phase === 'gameover')) hostRecord();
  for (const [id, L] of H.links) if (L.seat != null) L.send({ t: 'view', v: viewFor(L.seat) });
  S.view = viewFor(S.me);
  if (H.game.phase === 'gameover' && H.resSent !== H.matchNo) { H.resSent = H.matchNo; statsResult(S.view); }
  render();
  scheduleAI();
}
function needsAI(s) { const k = H.seats[s]; return k.kind === 'ai' || k.auto || (k.kind === 'me' && S.auto); }
function scheduleAI() {
  clearTimeout(H.aiT);
  const g = H.game; if (!g) return;
  if (g.phase !== 'play' && g.phase !== 'return') return;
  for (let s = 0; s < 4; s++) {
    if (!needsAI(s)) continue;
    const a = g.aiAction(s);
    if (!a) continue;
    H.aiT = setTimeout(() => {
      const a2 = g.aiAction(s); if (!a2) return pushAll();
      const e = g.act(s, a2); if (e) g.act(s, { type: 'pass' });
      pushAll();
    }, g.phase === 'return' ? 600 : (a.type === 'pass' ? 650 : 900));
    return;
  }
}
function hostAct(seat, a) {
  if (!H.game) return '还没开始';
  const e = H.game.act(seat, a);
  if (!e) pushAll();
  return e;
}
function hostStart() {
  if (H.seats.some(s => s.kind === 'empty')) return toast(T('还有空座位，可以加电脑'));
  H.game = new GD.Game({ names: H.seats.map(s => s.name) }); H.matchNo++;
  H.game.startRound(); statsSend('round');
  S.screen = 'game'; S.sel.clear();
  pushAll();
}
function hostNext() {
  if (!H.game) return;
  if (H.game.phase === 'gameover') { H.game = new GD.Game({ names: H.seats.map(s => s.name) }); H.matchNo++; }
  H.game.names = H.seats.map(s => s.name);
  H.game.startRound(); statsSend('round'); S.sel.clear(); pushAll();
}
function hostOnMsg(id, m) {
  const L = H.links.get(id); if (!L) return;
  L.seen = Date.now();
  if (m.t === 'ping') { L.pinged = true; return; }
  if (m.t === 'hello') {
    const nm = String(m.name || T('玩家')).replace(/^#+/, '').slice(0, 8);
    const cid = String(m.cid || '');
    // 断线重连 / 刷新：先按手机编号找原来的座位，再按名字找离线的座位
    let s = cid ? H.seats.findIndex(x => x.kind === 'remote' && x.cid === cid) : -1;
    if (s < 0) s = H.seats.findIndex(x => x.kind === 'remote' && x.off && (!x.cid || !cid) && (x.name === nm || x.base === nm));
    const back = s >= 0;
    if (s < 0 && !H.game) s = H.seats.findIndex(x => x.kind === 'empty');
    if (s < 0) { L.send({ t: 'full', why: H.game ? '这桌已经开始了' : '房间满了' }); return; }
    for (const [oid, O] of H.links) if (O.seat === s && oid !== id) O.seat = null;
    const old = H.seats[s];
    H.seats[s] = back ? { name: old.name, base: old.base, cid: cid || old.cid, kind: 'remote', link: id } : { name: uniqueName(nm, s), base: nm, cid, kind: 'remote', link: id };
    L.seat = s;
    if (H.game) { H.game.names[s] = H.seats[s].name; toast(T('{0} 回来了', H.seats[s].name)); pushAll(); }
    else { if (!back) toast(T('{0} 进来了', nm)); pushLobby(); }
    return;
  }
  if (L.seat == null) return;
  if (m.t === 'seat' && !H.game) {
    const to = m.seat | 0;
    if (to >= 0 && to < 4 && H.seats[to].kind === 'empty') { H.seats[to] = H.seats[L.seat]; H.seats[L.seat] = { kind: 'empty' }; L.seat = to; pushLobby(); }
    return;
  }
  if (m.t === 'act') { const e = hostAct(L.seat, m.a); if (e) L.send({ t: 'err', e }); return; }
  if (m.t === 'auto') { H.seats[L.seat].auto = !!m.on; pushAll(); }
}
function uniqueName(nm, s) { let n = nm, k = 2; while (H.seats.some((x, i) => i !== s && x.name === n)) n = nm + k++; return n; }
function hostOnClose(id) {
  if (S.mode !== 'host') return;
  const L = H.links.get(id); H.links.delete(id);
  if (!L || L.seat == null) return;
  const s = L.seat; const seat = H.seats[s];
  if (!seat || seat.link !== id) return;
  if (H.game) { seat.off = true; seat.auto = true; toast(T('{0} 断线了，电脑先代打', seat.name)); pushAll(); }
  else { H.seats[s] = { kind: 'empty' }; toast(T('{0} 离开了', seat.name)); pushLobby(); }
}
function hostAddLink(id, sendRaw) {
  H.links.set(id, { seat: null, seen: Date.now(), send: o => { try { sendRaw(JSON.stringify(o)); } catch (e) { } } });
}
// 心跳：手机锁屏或掉线时连接可能半开着，40秒没消息就当断线，由电脑代打
setInterval(() => {
  const now = Date.now();
  if (S.mode === 'host') for (const [id, L] of Array.from(H.links)) {
    if (L.pinged && now - L.seen > 40000) { hostOnClose(id); continue; }
    L.send({ t: 'ping' });
  }
  if (S.mode === 'client' && C.send && !S.lost) {
    C.send({ t: 'ping' });
    if (C.pinged && C.rx && now - C.rx > 40000) clientStale();
  }
}, 10000);
function clientStale() {
  if (S.mode !== 'client' || S.lost) return;
  S.lost = true; render();
  const b = document.querySelector('[data-a="rejoin"]'); if (b) b.click();
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && S.mode === 'client' && C.pinged && C.rx && Date.now() - C.rx > 25000) clientStale();
});

// ================= 客户端 =================
const C = { send: null, rx: 0 };
function clientOnMsg(m) {
  if (S.mode !== 'client') return;
  C.rx = Date.now();
  if (m.t === 'lobby') { S.lobby = m; S.me = m.you; S.code = m.code || S.code; if ((S.screen !== 'game' || !S.view) && S.screen !== 'tutorial') S.screen = 'lobby'; render(); }
  else if (m.t === 'view') { const first = !S.view || S.view.roundNo !== m.v.roundNo; if (first && m.v.phase !== 'roundend' && m.v.phase !== 'gameover') statsSend('round'); if (m.v.phase === 'gameover' && S.view && S.view.phase !== 'gameover') statsResult(m.v); S.view = m.v; S.me = m.v.seat; S.busy = false; const ms = m.v.seats && m.v.seats[m.v.seat]; S.auto = !!(ms && ms.auto); if (first) S.sel.clear(); if (S.screen !== 'tutorial') S.screen = 'game'; render(); }
  else if (m.t === 'err') { S.busy = false; toast(T(m.e)); }
  else if (m.t === 'full') { forgetRoom(); leave(); toast(T(m.why)); }
  else if (m.t === 'ping') { C.pinged = true; }
  else if (m.t === 'bye') { forgetRoom(); leave(); toast(T('房主退出了房间')); }
}
function act(a) {
  if (S.mode === 'client') { if (C.send) { S.busy = true; C.send({ t: 'act', a }); } return; }
  const e = hostAct(S.me, a); if (e) toast(T(e));
}

// ================= 联网（PeerJS / WebRTC）=================
const P = { peer: null, conn: null };
function peerHost() {
  if (!window.Peer) return toast(T('联网组件没加载'));
  const code = String(1000 + Math.floor(Math.random() * 9000));
  S.code = code; S.btStatus = T('正在创建房间…'); render();
  const peer = new Peer(PREFIX + code, { debug: 0 });
  P.peer = peer;
  peer.on('open', () => { S.btStatus = ''; pushLobby(); });
  peer.on('error', e => {
    if (e.type === 'unavailable-id') { peer.destroy(); peerHost(); return; }
    if (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error') toast(T('连不上联网服务器，检查一下网络'));
    else if (e.type !== 'peer-unavailable') toast(T('联网出错：{0}', e.type));
  });
  peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) { } });
  peer.on('connection', conn => {
    conn.on('open', () => { hostAddLink(conn.connectionId, t => conn.send(t)); });
    conn.on('data', d => { try { hostOnMsg(conn.connectionId, JSON.parse(d)); } catch (e) { } });
    conn.on('close', () => hostOnClose(conn.connectionId));
    conn.on('error', () => hostOnClose(conn.connectionId));
  });
}
function peerJoin(code) {
  if (!window.Peer) return toast(T('联网组件没加载'));
  S.code = code; S.btStatus = T('正在连接房间 {0}…', code); render();
  const peer = new Peer({ debug: 0 }); P.peer = peer;
  let ok = false;
  const to = setTimeout(() => { if (!ok) { toast(T('连不上房间 {0}，确认房间号对不对', code)); leave(); } }, 20000);
  peer.on('open', () => {
    const conn = peer.connect(PREFIX + code, { reliable: true }); P.conn = conn;
    conn.on('open', () => { ok = true; clearTimeout(to); S.btStatus = ''; rememberRoom(code); C.send = o => conn.send(JSON.stringify(o)); C.send({ t: 'hello', name: myName(), cid: CID }); });
    conn.on('data', d => { try { clientOnMsg(JSON.parse(d)); } catch (e) { } });
    conn.on('close', () => { if (S.mode === 'client' && P.conn === conn) { toast(T('和房主断开了')); S.lost = true; render(); } });
  });
  peer.on('error', e => {
    if (e.type === 'peer-unavailable') { clearTimeout(to); forgetRoom(); toast(T('找不到房间 {0}', code)); leave(); }
    else if (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error') { clearTimeout(to); toast(T('连不上联网服务器，检查一下网络')); leave(); }
  });
}

// ================= 蓝牙（只有安卓 App 里有）=================
const BT = { onReady: null };
window.gdbt_on = function (json) {
  let e; try { e = typeof json === 'string' ? JSON.parse(json) : json; } catch (x) { return; }
  if (e.e === 'ready') { const f = BT.onReady; BT.onReady = null; f && f(); }
  else if (e.e === 'error') { const t = btText(e); toast(t); S.btStatus = t; render(); }
  else if (e.e === 'status') { S.btStatus = btText(e); render(); }
  else if (e.e === 'device') { if (!S.devices.some(d => d.addr === e.addr)) S.devices.push(e); else S.devices = S.devices.map(d => d.addr === e.addr ? e : d); render(); }
  else if (e.e === 'conn') {
    if (S.mode === 'host') hostAddLink('bt' + e.id, t => window.GDBT.send(e.id, t));
    else { S.btStatus = ''; C.send = o => window.GDBT.send(e.id, JSON.stringify(o)); C.send({ t: 'hello', name: myName(), cid: CID }); }
  }
  else if (e.e === 'data') {
    let m; try { m = JSON.parse(e.text); } catch (x) { return; }
    if (S.mode === 'host') hostOnMsg('bt' + e.id, m); else clientOnMsg(m);
  }
  else if (e.e === 'closed') {
    if (S.mode === 'host') hostOnClose('bt' + e.id);
    else if (S.mode === 'client') { toast(T('蓝牙断开了')); S.lost = true; render(); }
  }
};
function btPrepare(f) { BT.onReady = f; window.GDBT.prepare(); }
function btHost() { btPrepare(() => { S.code = '蓝牙'; window.GDBT.host(); pushLobby(); }); }
function btScan() { S.devices = []; btPrepare(() => { window.GDBT.scan(); }); render(); }
function btJoin(addr) { S.joinAddr = addr; S.btStatus = T('正在连接…'); render(); window.GDBT.connect(addr); }

// ================= 热点（安卓 App 当房主，别的手机用浏览器连进来）=================
window.gdlan_on = function (json) {
  let e; try { e = typeof json === 'string' ? JSON.parse(json) : json; } catch (x) { return; }
  if (S.mode !== 'host' || S.transport !== 'lan') return;
  if (e.e === 'conn') hostAddLink('lan' + e.id, t => window.GDLAN.send(e.id, t));
  else if (e.e === 'data') { let m; try { m = JSON.parse(e.text); } catch (x) { return; } hostOnMsg('lan' + e.id, m); }
  else if (e.e === 'closed') hostOnClose('lan' + e.id);
};
function lanHost() {
  let r = {}; try { r = JSON.parse(window.GDLAN.start()); } catch (e) { }
  if (!r.port) { leave(); toast(T('热点房间开不了：{0}', r.error || '')); return; }
  S.lanInfo = r; S.code = 'lan'; pushLobby();
}
function lanRefresh() { try { const r = JSON.parse(window.GDLAN.ips()); if (r.port) S.lanInfo = r; } catch (e) { } render(); }
function lanUrl() { const r = S.lanInfo; if (!r || !r.ips || !r.ips.length) return ''; return 'http://' + r.ips[0] + ':' + r.port; }
const WSK = { ws: null };
function lanJoin() {
  S.btStatus = T('正在连接…'); render();
  let ws; try { ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws'); } catch (e) { toast(T('连不上房主的手机，确认连的是房主的热点')); leave(); return; }
  WSK.ws = ws; let ok = false;
  ws.onopen = () => { ok = true; S.btStatus = ''; C.send = o => { try { ws.send(JSON.stringify(o)); } catch (e) { } }; C.send({ t: 'hello', name: myName(), cid: CID }); };
  ws.onmessage = ev => { try { clientOnMsg(JSON.parse(ev.data)); } catch (e) { } };
  ws.onclose = () => {
    if (WSK.ws !== ws || S.mode !== 'client') return;
    if (!ok) { leave(); toast(T('连不上房主的手机。房主可能已经退出，或者你没连在房主的热点上。')); return; }
    toast(T('和房主断开了')); S.lost = true; render();
  };
}
function qrSVG(text) {
  if (!window.qrcode || !text) return '';
  try { const q = window.qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag(5, 8); } catch (e) { return ''; }
}

// ================= 邀请链接 =================
function inviteUrl(code) { return SITE + '?room=' + code; }
function doInvite() {
  const url = inviteUrl(S.code);
  const text = T('来和我打掼蛋！点链接直接进房间 {0}：', S.code) + ' ' + url;
  if (window.GDAPP && window.GDAPP.shareText) { window.GDAPP.shareText(text); return; }
  if (navigator.share) { navigator.share({ title: T('掼蛋 · 好友局'), text: T('来和我打掼蛋！点链接直接进房间 {0}：', S.code), url }).catch(() => { }); return; }
  copyText(text, T('邀请链接已复制，发给朋友就行'));
}
function copyText(t, okMsg) {
  const fb = () => { S.copyBox = t; render(); };
  try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(() => toast(okMsg), fb); return; } } catch (e) { }
  fb();
}

// ================= 战绩分享图（只写级数，不写钱）=================
function teamNames(v, t) { return [t, t + 2].map(s => dispName(v.names[s])).join(window.I18N.and()); }
function shareLines(v) {
  const lines = [];
  const lv = v.levels; const d = lv[0] - lv[1];
  if (v.phase === 'gameover' && v.result) lines.push(T('{0} 过A，赢了整场', teamNames(v, v.result.team)));
  else if (d) lines.push(T('{0} 领先 {1} 级', teamNames(v, d > 0 ? 0 : 1), Math.abs(d)));
  else lines.push(T('两队级数一样'));
  const L = v.ledger;
  if (L && L.rounds && L.mode === 'round') { const x = L.lv[0]; if (x) lines.push(T('累计记分：{0} 领先 {1} 级', teamNames(v, x > 0 ? 0 : 1), Math.abs(x))); }
  return lines;
}
function makeShareImage(v) {
  const c = document.createElement('canvas'); c.width = 720; c.height = 960;
  const x = c.getContext && c.getContext('2d'); if (!x) return null;
  const g = x.createLinearGradient(0, 0, 0, 960); g.addColorStop(0, '#0f2a2e'); g.addColorStop(1, '#1d4f4a');
  x.fillStyle = g; x.fillRect(0, 0, 720, 960);
  x.textAlign = 'center'; x.fillStyle = '#e9b44c'; x.font = 'bold 64px sans-serif'; x.fillText(T('掼蛋 · 好友局'), 360, 120);
  x.fillStyle = '#cfe3df'; x.font = '28px sans-serif'; x.fillText(new Date().toLocaleDateString(), 360, 170);
  x.fillStyle = '#ffffff'; x.font = 'bold 44px sans-serif';
  let y = 270; for (const ln of shareLines(v)) { wrapText(x, ln, 360, y, 640, 54); y += 120; }
  y = Math.max(y, 470);
  for (const t of [0, 1]) {
    x.fillStyle = t ? 'rgba(233,115,76,.25)' : 'rgba(76,179,233,.25)'; roundRect(x, 60, y, 600, 130, 24); x.fill();
    x.fillStyle = '#fff'; x.font = 'bold 34px sans-serif'; x.fillText(teamNames(v, t), 360, y + 55);
    x.font = '30px sans-serif'; x.fillStyle = '#e9b44c'; x.fillText(T('打到 {0}', rn(v.levels[t])), 360, y + 102);
    y += 160;
  }
  x.fillStyle = '#cfe3df'; x.font = '28px sans-serif'; x.fillText(T('一共打了 {0} 局', v.roundNo), 360, y + 20);
  x.fillStyle = '#e9b44c'; x.font = 'bold 30px sans-serif'; x.fillText(T('一起来打'), 360, 880);
  x.fillStyle = '#cfe3df'; x.font = '22px sans-serif'; x.fillText(SITE.replace(/^https:\/\//, ''), 360, 920);
  return c;
}
function wrapText(x, t, cx, y, w, lh) {
  if (x.measureText(t).width <= w) { x.fillText(t, cx, y); return; }
  const parts = window.I18N.lang === 'zh' ? t.split('') : t.split(' '); let line = '', yy = y;
  for (const p of parts) { const tryL = line ? line + (window.I18N.lang === 'zh' ? '' : ' ') + p : p; if (x.measureText(tryL).width > w && line) { x.fillText(line, cx, yy); yy += lh; line = p; } else line = tryL; }
  x.fillText(line, cx, yy);
}
function roundRect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
function doShare() {
  const v = S.view; if (!v) return;
  const zh = window.I18N.lang === 'zh';
  const text = shareLines(v).join(zh ? '。' : '. ') + (zh ? '。' : '. ') + T('一起来打') + (zh ? '：' : ': ') + SITE;
  const c = makeShareImage(v);
  if (!c) { copyText(text, T('战绩文字已复制，发给朋友就行')); return; }
  const url = c.toDataURL('image/png');
  if (window.GDAPP && window.GDAPP.shareImage) { if (window.GDAPP.shareImage(url.split(',')[1], text)) return; }
  if (c.toBlob && navigator.canShare) {
    c.toBlob(b => {
      try { const f = new File([b], 'guandan.png', { type: 'image/png' }); if (navigator.canShare({ files: [f] })) { navigator.share({ files: [f], text }).catch(() => { }); return; } } catch (e) { }
      S.shareImg = url; S.menu = false; S.settleOpen = false; render();
    });
    return;
  }
  S.shareImg = url; S.menu = false; S.settleOpen = false; render();
}

// ================= 玩家人数统计（匿名，没设服务地址就不发）=================
// 国家由服务器从请求头判断，只存国家代码，不存 IP；网页只多带一个手机时区名（比如 Asia/Shanghai）
const TZ = (() => { try { const z = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; return /^[A-Za-z_]+(\/[A-Za-z0-9_+\-]+){0,2}$/.test(z) && z.length <= 64 ? z : ''; } catch (e) { return ''; } })();
function statsSend(ev, extra) {
  if (!STATS_URL || IS_LAN_PAGE) return;
  const body = Object.assign({ ev, cid: CID }, extra || {});
  const plain = () => sbFetch('/rest/v1/gd_events', body).catch(() => { });
  try {
    if (!TZ) return plain();
    sbFetch('/rest/v1/gd_events', Object.assign({ tz: TZ }, body)).then(r => { if (r.status === 400) plain(); }).catch(() => { });
  } catch (e) { }
}
// 教程：打开一次记 tut，翻到最后一页记 tutdone，每次打开网页各最多记一次
const TUT_SENT = {};
function tutStat(ev) { if (TUT_SENT[ev]) return; TUT_SENT[ev] = 1; statsSend(ev); }
function statsLoad() {
  if (!STATS_URL || IS_LAN_PAGE) return;
  try { sbFetch('/rest/v1/rpc/gd_summary', {}).then(r => r.ok ? r.json() : null).then(j => { if (!j || typeof j.players !== 'number') return; S.stats = j; if (S.screen !== 'home') return; const box = document.getElementById('statsbox'); if (box) box.innerHTML = statsHTML(); else render(); }).catch(() => { }); } catch (e) { }
}
function statsResult(v) {
  if (!S.board || !v.result || S.mode === 'local') return;
  const mt = team(v.seat);
  statsSend('result', { name: myName(), won: v.result.team === mt, lead: Math.max(-13, Math.min(13, v.levels[mt] - v.levels[1 - mt])) });
}

// ================= 记分结算（只算，不付款）=================
function fmtNum(n) { return String(Math.round(n * 100) / 100); }
function settleRows(v) {
  const L = v.ledger; const names = v.names.map(dispName);
  const rows = [0, 1, 2, 3].map(s => ({ s, name: names[s], lv: L.lv[s], amt: L.lv[s] * L.unit }));
  const tr = [];
  if (L.unit > 0) {
    const pos = rows.filter(r => r.amt > 0).map(r => ({ ...r })), neg = rows.filter(r => r.amt < 0).map(r => ({ ...r, amt: -r.amt }));
    let i = 0, j = 0;
    while (i < neg.length && j < pos.length) {
      const m = Math.min(neg[i].amt, pos[j].amt);
      tr.push({ from: neg[i].name, to: pos[j].name, amt: m });
      neg[i].amt -= m; pos[j].amt -= m;
      if (neg[i].amt < 1e-9) i++; if (pos[j].amt < 1e-9) j++;
    }
  }
  return { rows, tr };
}
function settleText(st) {
  const how = st.mode === 'match' ? T('整场按级差算') : T('每局按升级算');
  let t = st.unit > 0 ? T('每级 {0}，{1}', fmtNum(st.unit), how) : T('只记级数，{0}', how);
  if (st.aBonus > 0) t += window.I18N.sep() + T('过A另加{0}级', st.aBonus);
  return window.I18N.lang === 'zh' ? t : t.charAt(0).toUpperCase() + t.slice(1);
}
function settleDlg(v) {
  const L = v.ledger; if (!L) return '';
  const { rows, tr } = settleRows(v);
  const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + fmtNum(Math.abs(n));
  const body = rows.map(r => `<div class="r"><span>${esc(r.name)}${r.s === v.seat ? T('（我）') : ''} · ${team(r.s) === team(v.seat) ? T('我方') : T('对方')}</span><b>${T('{0}级', sg(r.lv))}${L.unit > 0 ? ' · ' + sg(r.amt) : ''}</b></div>`).join('');
  const trs = tr.length ? `<h4>${T('谁该给谁')}</h4>` + tr.map(t => `<div class="r"><span>${esc(t.from)} → ${esc(t.to)}</span><b>${fmtNum(t.amt)}</b></div>`).join('') : '';
  const matchNote = L.mode === 'match' && v.phase !== 'gameover' ? `<div class="note">${T('整场打完（有一队过A）才记分。现在两队差 {0} 级。', Math.abs(v.levels[0] - v.levels[1]))}</div>` : '';
  return `<div class="ov"><div class="dlg"><h3>${T('记分结算')}</h3>
    <div class="note">${esc(settleText(L))} · ${T('已记 {0} 局', L.rounds)}</div>${body}${trs}${matchNote}
    ${S.mode !== 'client' ? settleBox(null, true, true) : ''}
    <div class="note">${T('这里只算账，App 不收钱、不转钱，也不保存。分享出去的战绩图只写级数。')}</div>
    <div class="btns"><button data-a="share" class="ghost">${T('分享战绩')}</button>${S.mode !== 'client' ? `<button data-a="sreset" class="ghost">${T('清零')}</button>` : ''}</div>
    <div class="btns"><button data-a="settlex">${T('关闭')}</button></div></div></div>`;
}
function settleBox(L, isHost, inGame) {
  const st = (L && L.settle) || H.settle;
  if (!isHost) return `<div class="box"><h3>${T('记分结算')}</h3><div class="note" style="margin:0">${esc(settleText(st))}</div></div>`;
  return `<div class="box"><h3>${inGame ? T('改记分规则') : T('记分结算（可选）')}</h3>
   <div class="row" style="align-items:center"><span style="flex:0 0 auto">${T('每级算多少')}</span><input id="sunit" inputmode="decimal" maxlength="7" placeholder="0" value="${st.unit ? esc(st.unit) : ''}"></div>
   <div class="row" style="margin-top:8px"><button data-a="smode" data-m="round" class="${st.mode === 'round' ? '' : 'ghost'}">${T('按局算')}</button><button data-a="smode" data-m="match" class="${st.mode === 'match' ? '' : 'ghost'}">${T('按整场算')}</button></div>
   <div class="row" style="align-items:center;margin-top:8px"><span style="flex:0 0 auto">${T('过A另加几级')}</span><input id="sabon" inputmode="numeric" maxlength="2" placeholder="0" value="${st.aBonus ? esc(st.aBonus) : ''}"></div>
   <div class="note">${T('每局按升级算：每局赢的一队每人加升的级数，输的一队每人减同样的级数。整场按级差算：有一队过A时，按两队级数差算一次。')}</div>
   ${inGame ? `<div class="note">${T('改了以后，从下一局开始按新规则记；每级的数改了马上重算。')}</div>` : `<div class="note">${T('不填或填0就只记级数。App 只算账，不收钱、不转钱。')}</div>`}</div>`;
}

// ================= 进出房间 =================
function start(mode, transport, arg) {
  localStorage.setItem('gd_name', myName());
  leave(true);
  S.mode = mode; S.transport = transport; S.view = null; S.lobby = null; S.sel.clear(); S.lost = false; S.auto = false;
  if (mode === 'local') {
    hostInit(); S.code = '';
    for (let i = 1; i < 4; i++) H.seats[i] = { name: aiName(), kind: 'ai' };
    hostStart(); return;
  }
  if (mode === 'host') {
    hostInit(); S.screen = 'lobby';
    if (transport === 'peer') peerHost(); else if (transport === 'lan') lanHost(); else btHost();
    pushLobby(); return;
  }
  S.screen = 'lobby'; render();
  if (transport === 'peer') peerJoin(arg); else if (transport === 'lan') lanJoin(); else btJoin(arg);
}
function rememberRoom(code) { try { localStorage.setItem('gd_last', JSON.stringify({ code, at: Date.now() })); } catch (e) { } }
function forgetRoom() { try { localStorage.removeItem('gd_last'); } catch (e) { } }
function lastRoom() { try { const o = JSON.parse(localStorage.getItem('gd_last') || 'null'); if (o && Date.now() - o.at < 3 * 3600e3) return o.code; } catch (e) { } return null; }
function leave(quiet) {
  clearTimeout(H.aiT);
  if (S.mode === 'host') for (const [id, L] of H.links) L.send({ t: 'bye' });
  S.mode = null; S.busy = false;
  try { P.conn && P.conn.close(); } catch (e) { }
  try { P.peer && P.peer.destroy(); } catch (e) { }
  P.peer = P.conn = null; C.send = null; C.rx = 0; C.pinged = false;
  const ws = WSK.ws; WSK.ws = null; try { ws && ws.close(); } catch (e) { }
  if (HAS_LAN) try { window.GDLAN.stop(); } catch (e) { }
  S.lanInfo = null; S.settleOpen = false; S.shareImg = null; S.copyBox = null;
  if (IN_APP) try { window.GDBT.stop(); } catch (e) { }
  H.game = null; H.links.clear();
  S.mode = null; S.view = null; S.lobby = null; S.btStatus = ''; S.menu = false;
  if (!quiet) { S.screen = 'home'; render(); }
}

// ================= 画面 =================
function cardHTML(id, lv, cls, style) {
  const c = GD.card(id);
  let k = 'card ' + (cls || '');
  const zh = window.I18N.lang === 'zh';
  if (c.r >= 16) return '<div class="' + k + ' jk' + (c.r === 17 ? ' big' : '') + (zh ? '' : ' jkl') + '" data-id="' + id + '" style="' + (style || '') + '">' + (zh ? (c.r === 17 ? '大王' : '小王') : (c.r === 17 ? 'JK★' : 'JK')) + '</div>';
  if (c.s === 1 || c.s === 3) k += ' red';
  if (c.r === lv) k += ' lv';
  const w = GD.isWild(id, lv);
  if (w) k += ' wild';
  return '<div class="' + k + '" data-id="' + id + '"' + (w ? ' data-w="' + esc(T('配')) + '"' : '') + ' style="' + (style || '') + '">' + GD.rname(c.r) + '<span class="su">' + GD.SUIT[c.s] + '</span></div>';
}
function miniCards(ids, lv) { return '<div class="mini">' + ids.map(id => cardHTML(id, lv)).join('') + '</div>'; }
// 'S3 H10 SJ BJ' → 牌的 id（教程用）
function parseCards(str) {
  const used = {}; const SU = { S: 0, H: 1, C: 2, D: 3 }, RV = { J: 11, Q: 12, K: 13, A: 14 };
  return str.split(' ').map(t => {
    let k;
    if (t === 'SJ') k = 52; else if (t === 'BJ') k = 53;
    else k = SU[t[0]] * 13 + (RV[t.slice(1)] || +t.slice(1)) - 2;
    const d = used[k] || 0; used[k] = d + 1; return (d % 2) * 54 + k;
  });
}
function langBar() {
  const L = window.I18N.lang;
  return `<div class="langs">${[['zh', '中文'], ['en', 'English'], ['pt', 'Português'], ['sr', 'Srpski'], ['ms', 'Melayu']].map(([k, n]) => `<button data-a="lang" data-l="${k}" class="${k === L ? '' : 'ghost'}">${n}</button>`).join('')}</div>`;
}
function rulesHTML() { return '<div class="rules">' + (window.GD_RULES[window.I18N.lang] || window.GD_RULES.en).map(p => '<p>' + p + '</p>').join('') + '</div>'; }

function render() {
  document.documentElement.lang = { zh: 'zh-CN', en: 'en', pt: 'pt-BR', sr: 'sr-Latn', ms: 'ms-MY' }[window.I18N.lang];
  document.title = T('掼蛋 · 好友局');
  if (S.screen === 'home') return renderHome();
  if (S.screen === 'lobby') return renderLobby();
  if (S.screen === 'btscan') return renderScan();
  if (S.screen === 'tutorial') return renderTutorial();
  if (S.screen === 'tally') { $app.innerHTML = window.Tally.html(); return; }
  return renderGame();
}
function statsHTML() {
  const st = S.stats; if (!st) return '';
  const top = (st.top || []).slice(0, 10);
  return `<div class="stats"><div class="big">${T('已经有 {0} 人玩过', `<b>${esc(st.players || 0)}</b>`)}</div>
   <div>${T('累计 {0} 人次', `<b>${esc(st.plays || 0)}</b>`)} · ${T('今天 {0} 人在玩', `<b>${esc(st.today || 0)}</b>`)}${st.learners ? ` · ${T('{0} 人学过教程', `<b>${esc(st.learners)}</b>`)}` : ''}</div>
   ${top.length ? `<div class="board"><h4>${T('今日战绩榜')}</h4>${top.map((x, i) => `<div class="r"><span>${i + 1}. ${esc(String(x.name || '').slice(0, 8))}</span><span>${T('赢 {0} 场', esc(x.wins || 0))} · ${T('最多领先 {0} 级', esc(x.best || 0))}</span></div>`).join('')}</div>` : ''}</div>`;
}
function renderHome() {
  const ae = document.activeElement, keep = ae && ae.id === 'nm' ? [ae.selectionStart, ae.selectionEnd] : null;
  renderHome0();
  if (keep) { const n = document.getElementById('nm'); if (n) { try { n.focus({ preventScroll: true }); n.setSelectionRange(keep[0], keep[1]); } catch (e) { } } }
}
function renderHome0() {
  const nameBox = `<div class="box"><h3>${T('你的名字')}</h3><input id="nm" type="text" autocomplete="nickname" enterkeyhint="done" placeholder="${esc(T('输入名字'))}" value="${esc(S.name)}">
   ${STATS_URL ? `<label class="chk"><input type="checkbox" id="board" ${S.board ? 'checked' : ''}> ${T('打完一场后，把我的名字和级数放上首页的战绩榜')}</label>` : ''}</div>`;
  if (IS_LAN_PAGE) {
    $app.innerHTML = `<div class="home">${langBar()}
    <div class="logo">${T('掼蛋 · 好友局')}</div>
    ${nameBox}
    <div class="box hl"><h3>${T('加入这台手机的牌桌')}</h3><div class="note" style="margin:0 0 10px">${T('你已经连上房主手机的热点。填好名字，点下面的按钮。')}</div><button data-a="ljoin" style="width:100%">${T('加入牌桌')}</button></div>
    <div class="box"><h3>${T('单机练习')}</h3><button data-a="local" style="width:100%">${T('和三个电脑打')}</button></div>
    <div class="box"><h3 data-a="rules" style="cursor:pointer">${T('规则说明')} ${S.showRules ? '▲' : '▼'}</h3>${S.showRules ? rulesHTML() : ''}</div>
    <div class="box"><h3>${T('新手教程')}</h3><div class="note" style="margin:0 0 10px">${T('从零学会掼蛋，几分钟就能上手')}</div><button data-a="tut" style="width:100%">${T('开始学')}</button></div>
    <div class="note" style="text-align:center">${T('版本')} ${VERSION} · ${T('热点')}</div></div>`;
    bindHome(); return;
  }
  $app.innerHTML = `<div class="home">${window.GameSwitch ? window.GameSwitch.html(0, window.I18N.lang, '') : ''}${langBar()}
  <div class="logo">${T('掼蛋 · 好友局')}</div><div class="sub">${T('四人两队 · 两副牌 · 打2到A')}</div>
  ${S.invite ? '' : `<button data-a="local" class="bigplay"><span>▶ ${T('和电脑练一局')}</span><small>${T('不用等朋友，点一下马上开打')}</small></button><button data-a="tut" class="tutbtn"><span>📖 ${T('新手教程')}</span><small>${T('从零学会掼蛋，几分钟就能上手')}</small></button>${window.Tally.entryHTML('gd')}`}
  <div id="statsbox" style="display:contents">${statsHTML()}</div>
  ${nameBox}
  ${S.invite ? `<div class="box hl"><h3>${T('朋友邀请你进房间 {0}', esc(S.invite))}</h3><div class="note" style="margin:0 0 10px">${T('填好名字，点下面的按钮就进去了。')}</div><button data-a="ijoin" style="width:100%">${T('进房间 {0}', esc(S.invite))}</button></div>` : ''}
  ${S.invite ? `<button data-a="local" class="bigplay"><span>▶ ${T('和电脑练一局')}</span><small>${T('不用等朋友，点一下马上开打')}</small></button><button data-a="tut" class="tutbtn"><span>📖 ${T('新手教程')}</span><small>${T('从零学会掼蛋，几分钟就能上手')}</small></button>${window.Tally.entryHTML('gd')}` : ''}
  <div class="box"><h3>💰 ${T('记分结算')}</h3><div class="note" style="margin:0">${T('单机、联网、蓝牙、热点都能记分：打牌时点右上角「💰 记分」，填每级算多少，App 会算出谁该给谁多少。只算账，不收钱、不转钱。规则在新手教程最后一页。')}</div></div>
  <div class="box"><h3>${T('联网对战（有网时）')}</h3>
    <button data-a="phost" style="width:100%">${T('创建房间')}</button>
    <div class="row" style="margin-top:10px"><input id="code" inputmode="numeric" maxlength="4" placeholder="${esc(T('4位房间号'))}"><button data-a="pjoin" class="ghost" style="flex:0 0 96px">${T('加入')}</button></div>
    ${lastRoom() ? `<button data-a="lastroom" class="ghost" style="width:100%;margin-top:10px">${T('回到房间 {0}', esc(lastRoom()))}</button>` : ''}
    <div class="note">${T('安卓 App 和苹果手机的网页版可以在同一个房间里打。')}</div></div>
  <div class="box"><h3>${T('蓝牙对战（没网时）')}</h3>
   ${IN_APP ? `<div class="row"><button data-a="bhost">${T('创建蓝牙房间')}</button><button data-a="bscan" class="ghost">${T('加入蓝牙房间')}</button></div>
    <div class="note">${T('房主点「创建蓝牙房间」，其他人点「加入蓝牙房间」，在列表里选房主的手机。四个人都要用安卓 App。')}</div>`
    : `<div class="note">${T('蓝牙对战要用安卓 App。苹果手机的网页没法用蓝牙，只能联网打。')}</div>
    <a href="guandan.apk" style="color:#e9b44c">${T('下载安卓 App（装好后支持蓝牙）')}</a>`}
  </div>
  <div class="box"><h3>${T('热点对战（没网时，苹果也能加入）')}</h3>
   ${HAS_LAN ? `<button data-a="lhost" style="width:100%">${T('开热点房间')}</button>
    <div class="note">${T('房主先在手机设置里打开「个人热点」，再点这里。其他人连上热点后，用浏览器打开房主屏幕上的地址就能加入，苹果安卓都行。')}</div>`
    : `<div class="note">${T('房主要用安卓 App 开热点房间。其他人（苹果也行）连上房主的热点，用浏览器打开房主屏幕上的地址就能加入。')}</div>`}
  </div>
  <div class="box"><h3 data-a="rules" style="cursor:pointer">${T('规则说明')} ${S.showRules ? '▲' : '▼'}</h3>${S.showRules ? rulesHTML() : ''}</div>
  <div class="note" style="text-align:center">${T('版本')} ${VERSION}${IN_APP ? ' · ' + T('安卓版') : ''}</div>
  </div>`;
  bindHome();
}
function bindHome() {
  const nm = document.getElementById('nm');
  if (nm) {
    // 不用 maxlength：拼音输入时还没选字的字母也算长度，会把输入堵住
    let comp = false;
    const cut = () => { const a = Array.from(nm.value); if (a.length > 8) { nm.value = a.slice(0, 8).join(''); } S.name = nm.value; };
    nm.addEventListener('compositionstart', () => { comp = true; });
    nm.addEventListener('compositionend', () => { comp = false; cut(); });
    nm.oninput = () => { if (comp) S.name = nm.value; else cut(); };
    nm.onblur = () => { comp = false; cut(); };
  }
  const bd = document.getElementById('board');
  if (bd) bd.onchange = () => { S.board = bd.checked; try { localStorage.setItem('gd_board', bd.checked ? '1' : '0'); } catch (e) { } };
}
function renderTutorial() {
  const pages = window.GD_TUT[window.I18N.lang] || window.GD_TUT.en;
  const i = Math.max(0, Math.min(pages.length - 1, S.tut || 0)); S.tut = i;
  const pg = pages[i];
  const ex = (pg.ex || []).map(e => `<div class="tex">${miniCards(parseCards(e.c), e.lv).replace('class="mini"', 'class="mini big"')}<div class="note">${esc(e.cap)}</div></div>`).join('');
  $app.innerHTML = `<div class="home">${langBar()}
   <div class="dots">${pages.map((_, k) => `<span class="${k === i ? 'on' : ''}"></span>`).join('')}</div>
   <div class="box tut"><div class="tno">${i + 1} / ${pages.length}</div><h3>${esc(pg.t)}</h3>${pg.p.map(t => `<p>${esc(t)}</p>`).join('')}${ex}</div>
   <div class="row">${i > 0 ? `<button data-a="tprev" class="ghost">${T('上一步')}</button>` : `<button data-a="${S.tutBack ? 'tutx' : 'home'}" class="ghost">${T('返回')}</button>`}
   ${pg.last ? (S.tutBack ? `<button data-a="tutx">${T('回到牌桌')}</button>` : `<button data-a="local">${T('开始练习')}</button>`) : `<button data-a="tnext">${T('下一步')}</button>`}</div>
   <button data-a="${S.tutBack ? 'tutx' : 'home'}" class="ghost" style="width:100%;margin-top:10px">${T('关闭')}</button></div>`;
}

function renderScan() {
  $app.innerHTML = `<div class="lobby"><h3>${T('加入蓝牙房间')}</h3>
  <div class="note">${T('让房主先点「创建蓝牙房间」，然后在下面选房主的手机。没看到的话点「重新搜索」。已配对过的手机也会列出来。')}</div>
  <div class="box">${S.devices.length ? S.devices.map(d => `<div class="dev"><div>${esc(d.name || T('未命名设备'))}<div class="note" style="margin:0">${d.bonded ? T('已配对') : T('附近')} · ${esc(d.addr)}</div></div><button data-a="bjoin" data-addr="${esc(d.addr)}">${T('连接')}</button></div>`).join('') : `<div class="note">${T('正在搜索附近的手机…')}</div>`}</div>
  <div class="note">${esc(S.btStatus)}</div>
  <div class="row"><button data-a="bscan" class="ghost">${T('重新搜索')}</button><button data-a="home" class="ghost">${T('返回')}</button></div></div>`;
}

function renderLobby() {
  const L = S.lobby;
  const isHost = S.mode === 'host';
  let body;
  if (!L) body = `<div class="note" style="text-align:center;margin-top:40px">${esc(S.btStatus || T('正在连接…'))}</div>`;
  else {
    const seats = L.seats.map((s, i) => {
      const me = i === L.you;
      let inner = s.kind === 'empty' ? `<div class="nm" style="opacity:.5">${T('空座位')}</div>` : `<div class="nm">${esc(dispName(s.name))}${me ? T('（我）') : ''}</div><div class="tg">${s.kind === 'ai' ? T('电脑') : s.kind === 'me' ? T('房主') : T('玩家')}</div>`;
      if (s.kind === 'empty') inner += `<button data-a="sit" data-s="${i}" class="ghost">${T('坐这里')}</button>` + (isHost ? ` <button data-a="addai" data-s="${i}">${T('加电脑')}</button>` : '');
      if (s.kind === 'ai' && isHost) inner += `<button data-a="rmai" data-s="${i}" class="ghost">${T('移走')}</button>`;
      return `<div class="seat t${i % 2}"><div class="tg">${T('座位{0}', i + 1)} · ${i % 2 ? T('乙队') : T('甲队')}</div>${inner}</div>`;
    });
    const bt = L.transport === 'bt', lan = L.transport === 'lan';
    const tip = bt ? T('让朋友在安卓 App 里点「加入蓝牙房间」，选你这台手机。') : T('把房间号告诉朋友：打开掼蛋网页或 App，在「联网对战」输入房间号。');
    body = `<div class="note" style="text-align:center">${bt ? T('蓝牙房间') : lan ? T('热点房间') : T('房间号')}</div>
    <div class="code">${bt ? '🔵' : lan ? '📶' : esc(L.code)}</div>
    ${isHost && lan ? lanBox() : isHost ? `<div class="note" style="text-align:center">${tip}</div>` : ''}
    ${!bt && !lan ? `<button data-a="invite" class="ghost" style="width:100%;margin:6px 0">${T('邀请朋友（发链接）')}</button><div class="note" style="text-align:center;word-break:break-all">${esc(inviteUrl(L.code))}</div>` : ''}
    <div class="seats">${seats[0]}${seats[1]}${seats[3]}${seats[2]}</div>
    <div class="note">${T('座位1和3一队（甲队），座位2和4一队（乙队），队友坐对面。点空座位可以换座。')}</div>
    ${S.btStatus ? `<div class="note">${esc(S.btStatus)}</div>` : ''}
    ${isHost ? `<button data-a="go" style="width:100%;margin-top:10px" ${L.seats.some(s => s.kind === 'empty') ? 'disabled' : ''}>${T('开始游戏')}</button>` : `<div class="note" style="text-align:center">${T('等房主开始…')}</div>`}
    ${settleBox(L, isHost)}`;
  }
  $app.innerHTML = `<div class="lobby">${S.lost ? `<button data-a="rejoin" style="width:100%;margin:0 0 10px">${T('重新连接')}</button>` : ''}${body}<button data-a="home" class="ghost" style="width:100%;margin-top:14px">${T('退出房间')}</button>${S.copyBox ? copyBoxHTML() : ''}</div>`;
  bindSettle();
}
function bindSettle() {
  if (S.mode === 'client') return;
  const su = document.getElementById('sunit');
  if (su) su.onchange = () => { const n = parseFloat(String(su.value).replace(',', '.')); H.settle.unit = isFinite(n) && n > 0 ? Math.min(n, 1e6) : 0; pushAll(); };
  const sa = document.getElementById('sabon');
  if (sa) sa.onchange = () => { const n = parseInt(sa.value, 10); H.settle.aBonus = isFinite(n) && n > 0 ? Math.min(n, 13) : 0; pushAll(); };
}
function lanBox() {
  const url = lanUrl();
  const steps = [T('1. 其他人先连上你这台手机的热点 WiFi。'), T('2. 用手机浏览器（苹果用 Safari）打开下面的地址，或者用相机扫二维码。'), T('3. 苹果手机如果提示「此网络没有互联网连接」，选「继续使用」或「保持连接」。'), T('4. 打牌时这个 App 要一直开着，别锁屏太久。')];
  return `<div class="box lanbox">${url ? `<div class="lanurl">${esc(url)}</div><div class="qr">${qrSVG(url)}</div>` : `<div class="note">${T('还没找到热点地址。先在手机设置里打开「个人热点」，再点「刷新地址」。')}</div>`}
   ${steps.map(t => `<div class="note" style="margin:4px 0">${t}</div>`).join('')}
   <button data-a="lref" class="ghost" style="width:100%;margin-top:8px">${T('刷新地址')}</button></div>`;
}
function copyBoxHTML() { return `<div class="ov"><div class="dlg"><h3>${T('复制下面的文字发给朋友')}</h3><textarea readonly style="width:100%;height:110px">${esc(S.copyBox)}</textarea><div class="btns"><button data-a="copyx">${T('关闭')}</button></div></div></div>`; }

function handLayout(hand, lv) {
  const groups = [];
  for (const id of hand) {
    const k = GD.isWild(id, lv) ? 99 : GD.cval(id, lv);
    let g = groups.find(x => x.k === k); if (!g) { g = { k, ids: [] }; groups.push(g); }
    g.ids.push(id);
  }
  groups.sort((a, b) => b.k - a.k);
  return groups;
}
function renderGame() {
  const v = S.view; if (!v) { $app.innerHTML = `<div class="note" style="padding:40px;text-align:center">${T('加载中…')}</div>`; return; }
  const me = v.seat, lv = v.lv;
  const W = Math.min(window.innerWidth, 900);
  const groups = handLayout(v.hand, lv);
  const colW = Math.max(18, Math.min(48, Math.floor((W - 16) / Math.max(1, groups.length))));
  const cw = Math.max(34, Math.min(52, colW + 6)), ch = Math.round(cw * 1.42);
  const maxN = groups.reduce((m, g) => Math.max(m, g.ids.length), 1);
  const step = Math.max(12, Math.min(Math.round(ch * 0.36), Math.floor((window.innerHeight * 0.34 - ch) / Math.max(1, maxN - 1))));
  const colH = ch + step * (maxN - 1) + 12;
  for (const id of Array.from(S.sel)) if (v.hand.indexOf(id) < 0) S.sel.delete(id);
  const cols = groups.map(g => `<div class="col" style="width:${colW}px;height:${colH}px">` + g.ids.map((id, i) =>
    cardHTML(id, lv, S.sel.has(id) ? 'sel' : '', `width:${cw}px;height:${ch}px;bottom:${(g.ids.length - 1 - i) * step}px;font-size:${Math.round(cw * 0.36)}px`)).join('') + '</div>').join('');
  const rel = s => (s - me + 4) % 4;
  const names = v.names.map(dispName);
  if (!(v.phase === 'play' && v.turn === me)) S.hint = -1;
  const place = s => { const i = v.finished.indexOf(s); return i < 0 ? '' : T(PLACES[i]); };
  const seatTag = s => { const x = v.seats && v.seats[s]; if (!x) return ''; return x.off ? T('（离线）') : x.auto ? T('（托管）') : ''; };
  let pls = '';
  for (let s = 0; s < 4; s++) {
    const r = rel(s); if (r === 0) continue;
    const n = v.counts[s];
    pls += `<div class="pl pos${r} t${s % 2} ${v.phase === 'play' && v.turn === s ? 'turn' : ''}"><div class="av">${isAI(v.names[s]) ? '🤖' : esc((names[s] || '?').slice(0, 1))}</div>
     <div>${esc(names[s])}${seatTag(s)}${r === 2 ? ' · ' + T('队友') : ''}</div><div class="cnt ${n > 0 && n <= 10 ? 'warn' : ''}">${n === 1 ? T('1张') : T('{0}张', n)}</div><div class="bd">${place(s)}</div></div>`;
  }
  let plays = '';
  for (let s = 0; s < 4; s++) {
    const t = v.table[s]; if (!t) continue;
    plays += `<div class="play pa${rel(s)}">` + (t === 'pass' ? `<span class="pass">${T('不出')}</span>` : `<span class="ct">${comboName(t.combo)}</span>` + miniCards(t.cards, lv)) + '</div>';
  }
  const myTurn = v.phase === 'play' && v.turn === me && v.finished.indexOf(me) < 0;
  let bar = '';
  if (S.auto) bar = `<span class="tip">${T('托管中')}</span><button data-a="auto" class="ghost">${T('取消托管')}</button>`;
  else if (v.needReturn) bar = `<span class="tip">${T('选一张10或以下的牌还贡')}</span><button data-a="ret">${T('还贡')}</button>`;
  else if (myTurn) bar = `<button data-a="pass" class="ghost" ${v.last ? '' : 'disabled'}>${T('不出')}</button><button data-a="hint" class="ghost">${T('提示')}</button><button data-a="play">${T('出牌')}</button>`;
  else if (v.phase === 'play' && v.finished.indexOf(me) >= 0) bar = `<span class="tip">${T('你已经{0}，看队友的', place(me))}</span>`;
  else if (v.phase === 'play') bar = `<span class="tip">${T('等 {0} 出牌…', esc(names[v.turn]))}</span>`;
  else if (v.phase === 'return') bar = `<span class="tip">${T('等待还贡…')}</span>`;
  const myLv = v.levels[team(me)], opLv = v.levels[1 - team(me)];
  const aTry = lv === 14 && v.aFails ? ' · ' + T('打A第{0}次', (v.aFails[v.levelTeam] || 0) + 1) : '';
  $app.innerHTML = `<div class="top"><div class="lv">${T('第{0}局', v.roundNo)} ${T('打')} <b>${rn(lv)}</b>${T('（{0}）', v.levelTeam === team(me) ? T('我方级') : T('对方级'))}${aTry}</div>
   <div>${T('我方')} <b style="color:#4cb3e9">${rn(myLv)}</b> · ${T('对方')} <b style="color:#e9734c">${rn(opLv)}</b></div>
   <div style="display:flex;gap:6px"><button data-a="settle" class="ghost">💰 ${T('记分')}</button><button data-a="menu" class="ghost">${T('菜单')}</button></div></div>
  <div class="table">${pls}${plays}<div class="msg">${esc(fmtMsg(v.msg, v))}${tribNote(v, names)}</div>
   <div class="pl" style="left:8px;bottom:6px;flex-direction:row;gap:6px"><div class="bd">${place(me)}</div>${myTurn ? `<span style="color:#e9b44c;font-weight:700">${T('轮到你')}</span>` : ''}</div></div>
  <div class="hand"><div class="cols">${cols}</div></div>
  <div class="bar">${bar}</div>
  ${overlay(v)}`;
  if (S.settleOpen) bindSettle();
}
function overlay(v) {
  if (S.choose) {
    return `<div class="ov"><div class="dlg"><h3>${T('这几张牌当什么出？')}</h3>${S.choose.map((c, i) => `<button data-a="pick" data-i="${i}" class="ghost" style="width:100%;margin:5px 0">${comboName(c)}${T('（{0}）', keyText(c))}${GD.isBomb(c) && c.type !== 'bomb' ? T('（炸弹）') : ''}</button>`).join('')}<div class="btns"><button data-a="pickx" class="ghost">${T('取消')}</button></div></div></div>`;
  }
  if (S.copyBox) return copyBoxHTML();
  if (S.shareImg) return `<div class="ov"><div class="dlg"><h3>${T('战绩图')}</h3><img src="${S.shareImg}" style="width:100%;border-radius:10px"><div class="note">${T('长按图片保存或直接发给朋友')}</div><div class="btns"><button data-a="sharex">${T('关闭')}</button></div></div></div>`;
  if (S.settleOpen) return settleDlg(v);
  if (S.menu) {
    const bt = S.transport === 'bt';
    return `<div class="ov"><div class="dlg"><h3>${T('菜单')}</h3>
     ${S.code && S.mode !== 'local' ? `<div class="r"><span>${bt ? T('蓝牙房间') : S.transport === 'lan' ? T('热点房间') : T('房间号')}</span><b>${bt ? '🔵' : S.transport === 'lan' ? '📶' : esc(S.code)}</b></div>` : ''}
     <div class="r"><span>${T('我方级数')}</span><b>${rn(v.levels[team(v.seat)])}</b></div><div class="r"><span>${T('对方级数')}</span><b>${rn(v.levels[1 - team(v.seat)])}</b></div>
     <div class="r"><span>${T('语言')}</span></div>${langBar()}
     <div class="btns"><button data-a="auto" class="ghost">${S.auto ? T('取消托管') : T('托管（电脑替我打）')}</button></div>
     <div class="btns"><button data-a="settle" class="ghost">${T('记分结算')}</button><button data-a="share" class="ghost">${T('分享战绩')}</button></div>
     <div class="btns"><button data-a="tutg" class="ghost">${T('新手教程')}</button></div>
     <div class="btns"><button data-a="rules2" class="ghost">${T('规则')}</button><button data-a="quit" class="red">${T('退出')}</button></div>
     <div class="btns"><button data-a="menux">${T('继续打牌')}</button></div>
     ${S.showRules ? rulesHTML() : ''}</div></div>`;
  }
  if (S.lost) return lostDlg();
  if (v.phase === 'roundend' || v.phase === 'gameover') {
    const r = v.result; const me = v.seat; const names = v.names.map(dispName); const mt = team(me);
    const win = r.team === team(me);
    const rows = r.order.map((s, i) => `<div class="r"><span>${T(PLACES[i])}</span><span>${esc(names[s])}${s === me ? T('（我）') : ''} · ${team(s) === mt ? T('我方') : T('对方')}</span></div>`).join('');
    const isHost = S.mode !== 'client';
    return `<div class="ov"><div class="dlg"><h3>${v.phase === 'gameover' ? (win ? T('🎉 我方过A，赢了整场！') : T('对方过A，赢了整场')) : (win ? T('我方赢了这局') : T('对方赢了这局'))}</h3>${rows}
     <div class="note">${esc(fmtMsg(r.text, v))}</div>
     <div class="r"><span>${T('我方级数')}</span><b>${rn(r.old[mt])} → ${rn(r.levels[mt])}</b></div><div class="r"><span>${T('对方级数')}</span><b>${rn(r.old[1 - mt])} → ${rn(r.levels[1 - mt])}</b></div>
     <div class="btns">${isHost ? `<button data-a="next">${v.phase === 'gameover' ? T('再来一场') : T('下一局')}</button>` : `<span class="note">${T('等房主开始下一局…')}</span>`}</div>
     <div class="btns"><button data-a="settle" class="ghost">${T('记分结算')}</button><button data-a="share" class="ghost">${T('分享战绩')}</button></div>
     <div class="btns"><button data-a="quit" class="ghost">${T('退出')}</button></div></div></div>`;
  }
  return '';
}
function lostDlg() { return `<div class="ov"><div class="dlg"><h3>${T('连接断了')}</h3><div class="note">${T('重新连上后，你的座位和手牌都还在。')}</div><div class="btns"><button data-a="rejoin">${T('重新连接')}</button><button data-a="quit" class="ghost">${T('退出')}</button></div></div></div>`; }
// 自己这局的进贡/还贡，留在牌桌上，免得一闪而过
function tribNote(v, names) {
  if (!v.tribute || v.phase === 'roundend' || v.phase === 'gameover') return '';
  const me = v.seat; const out = [];
  for (const t of v.tribute) {
    if (t.from === me) out.push(t.ret != null ? T('你进贡了{0}，收回{1}', ctext(t.card), ctext(t.ret)) : T('你进贡了{0}，等{1}还贡', ctext(t.card), names[t.to]));
    if (t.to === me) out.push(t.ret != null ? T('你收到{0}的进贡{1}，还了{2}', names[t.from], ctext(t.card), ctext(t.ret)) : T('你收到{0}的进贡{1}', names[t.from], ctext(t.card)));
    if (t.from !== me && t.to !== me && t.ret != null && v.phase === 'play' && v.table.some(x => x)) out.push(T('{0}进贡{1}，{2}还{3}', names[t.from], ctext(t.card), names[t.to], ctext(t.ret)));
  }
  return out.length ? `<div class="trib">${esc(out.join(window.I18N.sep()))}</div>` : '';
}
function keyText(c) {
  if (c.type === 'jokerbomb') return T('四个王');
  if (['straight', 'sflush', 'tube', 'plate'].indexOf(c.type) >= 0) return T('到{0}', GD.rname(c.key));
  return c.key === 15 ? T('级牌') : c.key === 20 ? T('小王') : c.key === 21 ? T('大王') : GD.rname(c.key);
}
function btText(e) {
  const M = {
    nobt: '这台手机没有蓝牙', noperm: '没有蓝牙权限，蓝牙对战用不了。可以在系统设置里给这个 App 打开「附近的设备」权限',
    btoff: '蓝牙没打开', turnon: '请先在系统设置里打开蓝牙', hosting: '蓝牙房间已开，手机名：{0}。让朋友在列表里选这台手机。',
    hosterr: '蓝牙房间出错：{0}', scandone: '搜索结束。没看到房主的话，让房主重新创建房间，再点「重新搜索」。',
    scanning: '正在搜索附近的手机…', scanfail: '搜索失败：{0}', badaddr: '设备地址不对', connfail: '连不上这台手机。确认它已经点了「创建蓝牙房间」，再试一次。'
  };
  return M[e.code] ? T(M[e.code], e.arg || '') : (e.msg || '');
}

// ================= 操作 =================
function doPlay() {
  const v = S.view; const cards = Array.from(S.sel);
  if (!cards.length) return toast(T('先选牌'));
  const cur = v.last ? v.last.combo : null;
  const all = GD.analyze(cards, v.lv);
  let ok = all.filter(c => GD.beats(c, cur));
  if (!all.length) return toast(whyInvalid(cards, v.lv));
  if (!ok.length) return toast(cur.type === 'jokerbomb' ? T('天王炸最大，谁都管不了，点「不出」') : GD.isBomb(cur) ? T('管不上：要出更大的炸弹') : T('管不上：要出比上家大的{0}，或者炸弹', lc(comboName(cur))));
  const best = {}; for (const c of ok) if (!best[c.type] || best[c.type].key < c.key) best[c.type] = c;
  ok = Object.values(best);
  if (ok.length > 1) { S.choose = ok; S.chooseCards = cards; render(); return; }
  sendPlay(cards, ok[0]);
}
const lc = t => window.I18N.lang === 'zh' ? t : t.toLowerCase();
function whyInvalid(cards, lv) {
  const n = cards.length; const cnt = {}; let w = 0;
  for (const id of cards) { if (GD.isWild(id, lv)) { w++; continue; } const r = GD.card(id).r; cnt[r] = (cnt[r] || 0) + 1; }
  const vals = Object.values(cnt).sort((a, b) => b - a);
  const jk = (cnt[16] || 0) + (cnt[17] || 0);
  if (jk && w) return T('逢人配不能当王');
  if (jk === n && n >= 2 && n < 4) return T('要4个王才是天王炸');
  const rs = Object.keys(cnt).map(Number).sort((a, b) => a - b);
  if (n === 9 && vals.every(x => x === 3)) return T('钢板只能是2个连着的三张');
  if (n === 5 && vals.every(x => x === 1) && rs.indexOf(14) >= 0 && rs.indexOf(2) >= 0 && rs.indexOf(13) >= 0) return T('顺子不能绕（A后面不能接2）');
  if (n === 4 && vals[0] + w >= 3) return T('掼蛋没有三带一，三张可以带一对（三带二）');
  if (n === 2) return T('两张牌要一样才是对子');
  if (n >= 3 && vals.every(x => x === 1) && n !== 5) return T('顺子要正好5张连着的牌');
  if ((n === 4 || n === 8 || n === 10) && vals.every(x => x === 2)) return T('连对要正好3对连着（如334455）');
  if (n === 5 && vals.every(x => x === 1)) return T('顺子要正好5张连着的牌');
  return T('不是有效的牌型，可以看菜单里的「规则」');
}
function sendPlay(cards, c) { S.sel.clear(); S.hint = -1; act({ type: 'play', cards, pick: { type: c.type, key: c.key } }); render(); }
function doHint() {
  const v = S.view; const cur = v.last ? v.last.combo : null;
  // 队友出的牌：先提醒一般不用管（除非一手能出完）
  if (cur && v.last && team(v.last.seat) === team(v.seat) && S.hint === -1 && !GD.analyze(v.hand, v.lv).some(x => GD.beats(x, cur))) { S.hint = -2; toast(T('这是队友出的牌，一般点「不出」让他继续')); return; }
  if (S.hint === -2) S.hint = -1;
  let c = GD.genAll(v.hand, v.lv).filter(x => GD.beats(x, cur));
  const cheap = c.filter(x => !GD.isBomb(x) && GD.cost(x, v.hand, v.lv) < 40); // 不拆炸弹的普通牌
  const fromPartner = cur && v.last && team(v.last.seat) === team(v.seat);
  const bombs = fromPartner ? [] : c.filter(GD.isBomb);
  if (!cur) c = cheap.length ? cheap : (bombs.length ? bombs : c);
  else c = cheap.length ? cheap.concat(bombs) : (bombs.length ? bombs : c);
  if (!c.length) { toast(cur && cur.type === 'jokerbomb' ? T('天王炸最大，谁都管不了，点「不出」') : T('没有能管上的牌，点「不出」')); return; }
  c.sort((a, b) => (GD.isBomb(a) - GD.isBomb(b)) || (GD.power(a) - GD.power(b)) || (a.key + GD.cost(a, v.hand, v.lv)) - (b.key + GD.cost(b, v.hand, v.lv)));
  // 一手能出完的放最前面
  const whole = GD.analyze(v.hand, v.lv).filter(x => GD.beats(x, cur));
  if (whole.length) c.unshift(Object.assign({}, whole[0], { cards: v.hand.slice() }));
  if (S.hint < -1) S.hint = -1;
  S.hint = (S.hint + 1) % c.length;
  S.sel = new Set(c[S.hint].cards); render();
  const oppNear = [0, 1, 2, 3].some(s => team(s) !== team(v.seat) && v.counts[s] > 0 && v.counts[s] <= 6);
  if (GD.isBomb(c[S.hint]) && c[S.hint].cards.length !== v.hand.length && !oppNear) toast(T('这是炸弹，留着可能更有用'));
}
document.addEventListener('click', ev => {
  const cardEl = ev.target.closest('.hand .card');
  if (cardEl) { const id = +cardEl.dataset.id; if (S.sel.has(id)) S.sel.delete(id); else S.sel.add(id); S.hint = -1; render(); return; }
  const b = ev.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a;
  const nmEl = document.getElementById('nm'); if (nmEl) S.name = nmEl.value;
  switch (a) {
    case 'lang': window.I18N.set(b.dataset.l); render(); break;
    case 'tyopen': window.Tally.open(b.dataset.k); S.screen = 'tally'; render(); window.scrollTo(0, 0); break;
    case 'tut': tutStat('tut'); S.screen = 'tutorial'; S.tut = 0; S.tutBack = null; render(); break;
    case 'tutg': tutStat('tut'); S.tutBack = S.screen; S.menu = false; S.screen = 'tutorial'; S.tut = 0; render(); window.scrollTo(0, 0); break;
    case 'tutx': S.screen = S.tutBack || 'home'; S.tutBack = null; render(); break;
    case 'tnext': S.tut++; render(); window.scrollTo(0, 0); { const P = window.GD_TUT[window.I18N.lang] || window.GD_TUT.en; if (S.tut >= P.length - 1) tutStat('tutdone'); } break;
    case 'tprev': S.tut--; render(); break;
    case 'local': start('local'); break;
    case 'phost': start('host', 'peer'); break;
    case 'pjoin': { const c = (document.getElementById('code').value || '').replace(/\D/g, ''); if (c.length !== 4) { toast(T('房间号是4位数字')); break; } start('client', 'peer', c); break; }
    case 'bhost': start('host', 'bt'); break;
    case 'bscan': localStorage.setItem('gd_name', myName()); S.screen = 'btscan'; btScan(); break;
    case 'bjoin': start('client', 'bt', b.dataset.addr); break;
    case 'rules': S.showRules = !S.showRules; render(); break;
    case 'rules2': S.showRules = !S.showRules; render(); break;
    case 'home': if (S.mode === 'client' && !S.lost) forgetRoom(); leave(); break;
    case 'sit': {
      const s = +b.dataset.s;
      if (S.mode === 'host') { if (H.seats[s].kind === 'empty') { H.seats[s] = H.seats[S.me]; H.seats[S.me] = { kind: 'empty' }; S.me = s; pushLobby(); } }
      else C.send && C.send({ t: 'seat', seat: s });
      break;
    }
    case 'addai': { const s = +b.dataset.s; H.seats[s] = { name: aiName(), kind: 'ai' }; pushLobby(); break; }
    case 'rmai': { const s = +b.dataset.s; H.seats[s] = { kind: 'empty' }; pushLobby(); break; }
    case 'go': hostStart(); break;
    case 'next': hostNext(); break;
    case 'play': if (!S.busy) doPlay(); break;
    case 'pass': if (S.busy) break; S.sel.clear(); act({ type: 'pass' }); render(); break;
    case 'ijoin': { const c = S.invite; S.invite = null; try { history.replaceState(null, '', location.pathname); } catch (e) { } start('client', 'peer', c); break; }
    case 'lhost': start('host', 'lan'); break;
    case 'ljoin': start('client', 'lan'); break;
    case 'lref': lanRefresh(); break;
    case 'invite': doInvite(); break;
    case 'share': doShare(); break;
    case 'sharex': S.shareImg = null; render(); break;
    case 'copyx': S.copyBox = null; render(); break;
    case 'settle': S.settleOpen = true; S.menu = false; render(); break;
    case 'settlex': S.settleOpen = false; render(); break;
    case 'sreset': if (S.mode !== 'client' && confirm(T('记分清零吗？'))) { H.ledger = newLedger(); if (H.game && H.game.result) H.ledger.done[H.matchNo + '-' + H.game.roundNo] = 1; pushAll(); } break;
    case 'smode': if (S.mode !== 'client') { H.settle.mode = b.dataset.m === 'match' ? 'match' : 'round'; pushAll(); } break;
    case 'lastroom': { const c = lastRoom(); if (c) start('client', 'peer', c); break; }
    case 'hint': doHint(); break;
    case 'ret': { if (S.busy) break; const ids = Array.from(S.sel); if (ids.length !== 1) { toast(T('选一张牌')); break; } S.sel.clear(); act({ type: 'return', card: ids[0] }); render(); break; }
    case 'pick': { const c = S.choose[+b.dataset.i]; const cards = S.chooseCards; S.choose = null; sendPlay(cards, c); break; }
    case 'pickx': S.choose = null; render(); break;
    case 'menu': S.menu = true; render(); break;
    case 'menux': S.menu = false; S.showRules = false; render(); break;
    case 'auto':
      S.auto = !S.auto; S.menu = false;
      if (S.mode === 'client') C.send && C.send({ t: 'auto', on: S.auto }); else pushAll();
      render(); break;
    case 'quit': if (confirm(T('确定退出这桌吗？'))) { if (S.mode === 'client') forgetRoom(); leave(); } break;
    case 'rejoin': {
      const tr = S.transport, code = S.code, addr = S.joinAddr;
      leave(true); S.mode = 'client'; S.transport = tr; S.lost = false; S.auto = false; S.screen = 'lobby'; render();
      if (tr === 'peer') peerJoin(code); else if (tr === 'lan') lanJoin(); else btJoin(addr);
      break;
    }
  }
});
window.addEventListener('resize', () => render());
// 安卓返回键
window.gd_back = function () {
  if (S.copyBox) { S.copyBox = null; render(); return true; }
  if (S.shareImg) { S.shareImg = null; render(); return true; }
  if (S.settleOpen) { S.settleOpen = false; render(); return true; }
  if (S.choose) { S.choose = null; render(); return true; }
  if (S.menu) { S.menu = false; render(); return true; }
  if (S.screen === 'tally') { S.screen = 'home'; render(); return true; }
  if (S.screen === 'tutorial') { if (S.tut > 0) S.tut--; else { S.screen = S.tutBack || 'home'; S.tutBack = null; } render(); return true; }
  if (S.screen !== 'home') { if (confirm(T('退出这桌吗？'))) leave(); return true; }
  return false;
};

window.Tally.mount({ isOpen: () => S.screen === 'tally', render: () => render(), back: () => { S.screen = 'home'; render(); window.scrollTo(0, 0); } });
window.__gd = { S, H, start, act, render, makeShareImage, settleRows, shareLines }; // 测试用
render();
statsSend('visit'); statsLoad();
})();
