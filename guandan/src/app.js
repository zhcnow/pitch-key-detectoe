(function () {
'use strict';
const GD = window.GD;
const $app = document.getElementById('app');
const PREFIX = 'gdhyj-tz7-';
const VERSION = 'v1 · 12月15日';
const IN_APP = !!window.GDBT;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const team = s => s % 2;

const S = {
  screen: 'home', name: localStorage.getItem('gd_name') || '', mode: null, transport: null, code: '',
  me: 0, view: null, lobby: null, sel: new Set(), hint: -1, choose: null, devices: [], btStatus: '', joinAddr: null,
  showRules: false, menu: false, auto: false
};
let toastT;
function toast(t) {
  let el = document.querySelector('.toast');
  if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); }
  el.textContent = t; el.style.display = 'block';
  clearTimeout(toastT); toastT = setTimeout(() => { el.style.display = 'none'; }, 2200);
}
function myName() { const n = (S.name || '').trim().slice(0, 8); return n || '玩家'; }

// ================= 主机（房主或单机）=================
const H = { game: null, seats: null, links: new Map(), aiT: null, aiNames: ['小王', '老李', '阿强', '大刘'] };
function hostInit() {
  H.game = null; H.links.clear();
  H.seats = [{ name: myName(), kind: 'me' }, { kind: 'empty' }, { kind: 'empty' }, { kind: 'empty' }];
  S.me = 0;
}
function aiName() { const used = H.seats.map(s => s.name); return H.aiNames.find(n => used.indexOf('电脑' + n) < 0) ? '电脑' + H.aiNames.find(n => used.indexOf('电脑' + n) < 0) : '电脑'; }
function seatInfo() { return H.seats.map(s => ({ name: s.name || '', kind: s.kind, off: !!s.off, auto: !!s.auto })); }
function lobbyMsg(seat) { return { t: 'lobby', seats: seatInfo(), you: seat, code: S.code, transport: S.transport }; }
function pushLobby() {
  for (const [id, L] of H.links) if (L.seat != null) L.send({ t: 'lobby', ...lobbyMsg(L.seat) });
  S.lobby = lobbyMsg(S.me); render();
}
function viewFor(s) { const v = H.game.view(s); v.seats = seatInfo(); v.code = S.code; v.host = s === S.me; return v; }
function pushAll() {
  if (!H.game) return pushLobby();
  for (const [id, L] of H.links) if (L.seat != null) L.send({ t: 'view', v: viewFor(L.seat) });
  S.view = viewFor(S.me); render();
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
  if (H.seats.some(s => s.kind === 'empty')) return toast('还有空座位，可以加电脑');
  H.game = new GD.Game({ names: H.seats.map(s => s.name) });
  H.game.startRound();
  S.screen = 'game'; S.sel.clear();
  pushAll();
}
function hostNext() {
  if (!H.game) return;
  if (H.game.phase === 'gameover') { H.game = new GD.Game({ names: H.seats.map(s => s.name) }); }
  H.game.names = H.seats.map(s => s.name);
  H.game.startRound(); S.sel.clear(); pushAll();
}
function hostOnMsg(id, m) {
  const L = H.links.get(id); if (!L) return;
  if (m.t === 'hello') {
    const nm = String(m.name || '玩家').slice(0, 8);
    // 断线重连：名字相同的离线座位
    let s = H.seats.findIndex(x => x.kind === 'remote' && x.off && x.name === nm);
    if (s < 0 && !H.game) s = H.seats.findIndex(x => x.kind === 'empty');
    if (s < 0) { L.send({ t: 'full', why: H.game ? '这桌已经开始了' : '房间满了' }); return; }
    for (const [oid, O] of H.links) if (O.seat === s && oid !== id) O.seat = null;
    H.seats[s] = { name: uniqueName(nm, s), kind: 'remote', link: id };
    L.seat = s;
    if (H.game) { H.game.names[s] = H.seats[s].name; toast(H.seats[s].name + ' 回来了'); pushAll(); }
    else { toast(nm + ' 进来了'); pushLobby(); }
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
  const L = H.links.get(id); H.links.delete(id);
  if (!L || L.seat == null) return;
  const s = L.seat; const seat = H.seats[s];
  if (!seat || seat.link !== id) return;
  if (H.game) { seat.off = true; seat.auto = true; toast(seat.name + ' 断线了，电脑先替他打'); pushAll(); }
  else { H.seats[s] = { kind: 'empty' }; toast(seat.name + ' 离开了'); pushLobby(); }
}
function hostAddLink(id, sendRaw) {
  H.links.set(id, { seat: null, send: o => { try { sendRaw(JSON.stringify(o)); } catch (e) { } } });
}

// ================= 客户端 =================
const C = { send: null };
function clientOnMsg(m) {
  if (m.t === 'lobby') { S.lobby = m; S.me = m.you; S.code = m.code || S.code; if (S.screen !== 'game' || !S.view) S.screen = 'lobby'; render(); }
  else if (m.t === 'view') { const first = !S.view || S.view.roundNo !== m.v.roundNo; S.view = m.v; S.me = m.v.seat; if (first) S.sel.clear(); S.screen = 'game'; render(); }
  else if (m.t === 'err') toast(m.e);
  else if (m.t === 'full') { toast(m.why); leave(); }
}
function act(a) {
  if (S.mode === 'client') { C.send && C.send({ t: 'act', a }); return; }
  const e = hostAct(S.me, a); if (e) toast(e);
}

// ================= 联网（PeerJS / WebRTC）=================
const P = { peer: null, conn: null };
function peerHost() {
  if (!window.Peer) return toast('联网组件没加载');
  const code = String(1000 + Math.floor(Math.random() * 9000));
  S.code = code; S.btStatus = '正在创建房间…'; render();
  const peer = new Peer(PREFIX + code, { debug: 0 });
  P.peer = peer;
  peer.on('open', () => { S.btStatus = ''; pushLobby(); });
  peer.on('error', e => {
    if (e.type === 'unavailable-id') { peer.destroy(); peerHost(); return; }
    if (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error') toast('连不上联网服务器，检查一下网络');
    else if (e.type !== 'peer-unavailable') toast('联网出错：' + e.type);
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
  if (!window.Peer) return toast('联网组件没加载');
  S.code = code; S.btStatus = '正在连接房间 ' + code + '…'; render();
  const peer = new Peer({ debug: 0 }); P.peer = peer;
  let ok = false;
  const to = setTimeout(() => { if (!ok) { toast('连不上房间 ' + code + '，确认房间号对不对'); leave(); } }, 20000);
  peer.on('open', () => {
    const conn = peer.connect(PREFIX + code, { reliable: true }); P.conn = conn;
    conn.on('open', () => { ok = true; clearTimeout(to); S.btStatus = ''; C.send = o => conn.send(JSON.stringify(o)); C.send({ t: 'hello', name: myName() }); });
    conn.on('data', d => { try { clientOnMsg(JSON.parse(d)); } catch (e) { } });
    conn.on('close', () => { if (S.mode === 'client') { toast('和房主断开了'); S.lost = true; render(); } });
  });
  peer.on('error', e => {
    if (e.type === 'peer-unavailable') { clearTimeout(to); toast('找不到房间 ' + code); leave(); }
    else if (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error') { clearTimeout(to); toast('连不上联网服务器，检查一下网络'); leave(); }
  });
}

// ================= 蓝牙（只有安卓 App 里有）=================
const BT = { onReady: null };
window.gdbt_on = function (json) {
  let e; try { e = typeof json === 'string' ? JSON.parse(json) : json; } catch (x) { return; }
  if (e.e === 'ready') { const f = BT.onReady; BT.onReady = null; f && f(); }
  else if (e.e === 'error') { toast(e.msg); S.btStatus = e.msg; render(); }
  else if (e.e === 'status') { S.btStatus = e.msg; render(); }
  else if (e.e === 'device') { if (!S.devices.some(d => d.addr === e.addr)) S.devices.push(e); else S.devices = S.devices.map(d => d.addr === e.addr ? e : d); render(); }
  else if (e.e === 'conn') {
    if (S.mode === 'host') hostAddLink('bt' + e.id, t => window.GDBT.send(e.id, t));
    else { S.btStatus = ''; C.send = o => window.GDBT.send(e.id, JSON.stringify(o)); C.send({ t: 'hello', name: myName() }); }
  }
  else if (e.e === 'data') {
    let m; try { m = JSON.parse(e.text); } catch (x) { return; }
    if (S.mode === 'host') hostOnMsg('bt' + e.id, m); else clientOnMsg(m);
  }
  else if (e.e === 'closed') {
    if (S.mode === 'host') hostOnClose('bt' + e.id);
    else if (S.mode === 'client') { toast('蓝牙断开了'); S.lost = true; render(); }
  }
};
function btPrepare(f) { BT.onReady = f; window.GDBT.prepare(); }
function btHost() { btPrepare(() => { S.code = '蓝牙'; window.GDBT.host(); pushLobby(); }); }
function btScan() { S.devices = []; btPrepare(() => { window.GDBT.scan(); }); render(); }
function btJoin(addr) { S.joinAddr = addr; S.btStatus = '正在连接…'; render(); window.GDBT.connect(addr); }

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
    if (transport === 'peer') peerHost(); else btHost();
    pushLobby(); return;
  }
  S.screen = 'lobby'; render();
  if (transport === 'peer') peerJoin(arg); else btJoin(arg);
}
function leave(quiet) {
  clearTimeout(H.aiT);
  try { P.conn && P.conn.close(); } catch (e) { }
  try { P.peer && P.peer.destroy(); } catch (e) { }
  P.peer = P.conn = null; C.send = null;
  if (IN_APP) try { window.GDBT.stop(); } catch (e) { }
  H.game = null; H.links.clear();
  S.mode = null; S.view = null; S.lobby = null; S.btStatus = ''; S.menu = false;
  if (!quiet) { S.screen = 'home'; render(); }
}

// ================= 画面 =================
function cardHTML(id, lv, cls, style) {
  const c = GD.card(id);
  let k = 'card ' + (cls || '');
  if (c.r >= 16) return '<div class="' + k + ' jk' + (c.r === 17 ? ' big' : '') + '" data-id="' + id + '" style="' + (style || '') + '">' + (c.r === 17 ? '大王' : '小王') + '</div>';
  if (c.s === 1 || c.s === 3) k += ' red';
  if (c.r === lv) k += ' lv';
  if (GD.isWild(id, lv)) k += ' wild';
  return '<div class="' + k + '" data-id="' + id + '" style="' + (style || '') + '">' + GD.rname(c.r) + '<span class="su">' + GD.SUIT[c.s] + '</span></div>';
}
function miniCards(ids, lv) { return '<div class="mini">' + ids.map(id => cardHTML(id, lv)).join('') + '</div>'; }

function render() {
  if (S.screen === 'home') return renderHome();
  if (S.screen === 'lobby') return renderLobby();
  if (S.screen === 'btscan') return renderScan();
  return renderGame();
}
function renderHome() {
  $app.innerHTML = `<div class="home">
  <div class="logo">掼蛋 · 好友局</div><div class="sub">四人两队 · 两副牌 · 打2到A</div>
  <div class="box"><h3>你的名字</h3><input id="nm" maxlength="8" placeholder="输入名字" value="${esc(S.name)}"></div>
  <div class="box"><h3>单机练习</h3><button data-a="local" style="width:100%">和三个电脑打</button></div>
  <div class="box"><h3>联网对战（有网时）</h3>
    <button data-a="phost" style="width:100%">创建房间</button>
    <div class="row" style="margin-top:10px"><input id="code" inputmode="numeric" maxlength="4" placeholder="4位房间号"><button data-a="pjoin" class="ghost" style="flex:0 0 96px">加入</button></div>
    <div class="note">安卓 App 和苹果手机的网页版可以在同一个房间里打。</div></div>
  <div class="box"><h3>蓝牙对战（没网时）</h3>
   ${IN_APP ? `<div class="row"><button data-a="bhost">创建蓝牙房间</button><button data-a="bscan" class="ghost">加入蓝牙房间</button></div>
    <div class="note">房主点「创建蓝牙房间」，其他人点「加入蓝牙房间」，在列表里选房主的手机。四个人都要用安卓 App。</div>`
    : `<div class="note">蓝牙对战要用安卓 App。苹果手机的网页没法用蓝牙，只能联网打。</div>
    <a href="guandan.apk" style="color:#e9b44c">下载安卓 App（装好后支持蓝牙）</a>`}
  </div>
  <div class="box"><h3 data-a="rules" style="cursor:pointer">规则说明 ${S.showRules ? '▲' : '▼'}</h3>${S.showRules ? RULES : ''}</div>
  <div class="note" style="text-align:center">版本 ${VERSION}${IN_APP ? ' · 安卓版' : ''}</div>
  </div>`;
  const nm = document.getElementById('nm');
  nm.oninput = () => { S.name = nm.value; };
}
const RULES = `<div class="rules">
<p><b>人和牌：</b>4人，对家是队友（座位1和3一队，2和4一队）。两副牌108张，每人27张。</p>
<p><b>级牌：</b>从2打起。本局打几，几就是级牌，比A大、比王小。<b>红桃级牌</b>叫逢人配，能当除大小王以外的任何牌用。</p>
<p><b>牌型：</b>单张、对子、三张、三带二、顺子（正好5张，A可做1或A，不能绕过）、三连对（如334455）、钢板（两个连着的三张，如333444）。</p>
<p><b>炸弹：</b>4张以上同点数。大小顺序：4炸 &lt; 5炸 &lt; 同花顺 &lt; 6炸 &lt; 7炸 &lt; 8炸… &lt; 天王炸（4个王）。炸弹能管任何非炸弹牌型。</p>
<p><b>出牌：</b>按逆时针轮流，跟同牌型同张数更大的牌，或者出炸弹，不要可以「不出」。一个人出完牌后，如果其他人都不要，由他的队友接着出（接风）。</p>
<p><b>升级：</b>先出完的叫头游。头游的队友是二游升3级、三游升2级、末游升1级。</p>
<p><b>进贡：</b>下一局末游把最大的一张牌（逢人配除外）给头游，头游还一张10或以下的牌。如果上局对方双下，两个人都要进贡。进贡方手里有两个大王可以抗贡。进贡的人先出牌。</p>
<p><b>过A：</b>打A时要拿头游并且队友不是末游才算赢；三次没过回到2。</p></div>`;

function renderScan() {
  $app.innerHTML = `<div class="lobby"><h3>加入蓝牙房间</h3>
  <div class="note">让房主先点「创建蓝牙房间」，然后在下面选房主的手机。没看到的话点「重新搜索」。已配对过的手机也会列出来。</div>
  <div class="box">${S.devices.length ? S.devices.map(d => `<div class="dev"><div>${esc(d.name || '未命名设备')}<div class="note" style="margin:0">${d.bonded ? '已配对' : '附近'} · ${esc(d.addr)}</div></div><button data-a="bjoin" data-addr="${esc(d.addr)}">连接</button></div>`).join('') : '<div class="note">正在搜索附近的手机…</div>'}</div>
  <div class="note">${esc(S.btStatus)}</div>
  <div class="row"><button data-a="bscan" class="ghost">重新搜索</button><button data-a="home" class="ghost">返回</button></div></div>`;
}

function renderLobby() {
  const L = S.lobby;
  const isHost = S.mode === 'host';
  let body;
  if (!L) body = `<div class="note" style="text-align:center;margin-top:40px">${esc(S.btStatus || '正在连接…')}</div>`;
  else {
    const seats = L.seats.map((s, i) => {
      const me = i === L.you;
      let inner = s.kind === 'empty' ? '<div class="nm" style="opacity:.5">空座位</div>' : `<div class="nm">${esc(s.name)}${me ? '（我）' : ''}</div><div class="tg">${s.kind === 'ai' ? '电脑' : s.kind === 'me' ? '房主' : '玩家'}</div>`;
      if (s.kind === 'empty') inner += `<button data-a="sit" data-s="${i}" class="ghost">坐这里</button>` + (isHost ? ` <button data-a="addai" data-s="${i}">加电脑</button>` : '');
      if (s.kind === 'ai' && isHost) inner += `<button data-a="rmai" data-s="${i}" class="ghost">移走</button>`;
      return `<div class="seat t${i % 2}"><div class="tg">座位${i + 1} · ${i % 2 ? '乙队' : '甲队'}</div>${inner}</div>`;
    });
    const tip = L.transport === 'bt'
      ? '让朋友在安卓 App 里点「加入蓝牙房间」，选你这台手机。'
      : '把房间号告诉朋友：打开掼蛋网页或 App，在「联网对战」输入房间号。';
    body = `<div class="note" style="text-align:center">${L.transport === 'bt' ? '蓝牙房间' : '房间号'}</div>
    <div class="code">${esc(L.transport === 'bt' ? '蓝牙' : L.code)}</div>
    <div class="note" style="text-align:center">${tip}</div>
    <div class="seats">${seats[0]}${seats[1]}${seats[3]}${seats[2]}</div>
    <div class="note">座位1和3一队（甲队），座位2和4一队（乙队），队友坐对面。点空座位可以换座。</div>
    ${S.btStatus ? `<div class="note">${esc(S.btStatus)}</div>` : ''}
    ${isHost ? `<button data-a="go" style="width:100%;margin-top:10px" ${L.seats.some(s => s.kind === 'empty') ? 'disabled' : ''}>开始游戏</button>` : '<div class="note" style="text-align:center">等房主开始…</div>'}`;
  }
  $app.innerHTML = `<div class="lobby">${body}<button data-a="home" class="ghost" style="width:100%;margin-top:14px">退出房间</button>${S.lost ? '<button data-a="rejoin" style="width:100%;margin-top:10px">重新连接</button>' : ''}</div>`;
}

function handLayout(hand, lv) {
  // 按大小分列，大的在左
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
  const v = S.view; if (!v) { $app.innerHTML = '<div class="note" style="padding:40px;text-align:center">加载中…</div>'; return; }
  const me = v.seat, lv = v.lv;
  const W = Math.min(window.innerWidth, 900);
  const groups = handLayout(v.hand, lv);
  const colW = Math.max(18, Math.min(48, Math.floor((W - 16) / Math.max(1, groups.length))));
  const cw = Math.max(34, Math.min(52, colW + 6)), ch = Math.round(cw * 1.42);
  const maxN = groups.reduce((m, g) => Math.max(m, g.ids.length), 1);
  const step = Math.max(12, Math.min(Math.round(ch * 0.36), Math.floor((window.innerHeight * 0.34 - ch) / Math.max(1, maxN - 1))));
  const colH = ch + step * (maxN - 1) + 12;
  // 手里已经没有的牌不能再选
  for (const id of Array.from(S.sel)) if (v.hand.indexOf(id) < 0) S.sel.delete(id);
  const cols = groups.map(g => `<div class="col" style="width:${colW}px;height:${colH}px">` + g.ids.map((id, i) =>
    cardHTML(id, lv, S.sel.has(id) ? 'sel' : '', `width:${cw}px;height:${ch}px;bottom:${(g.ids.length - 1 - i) * step}px;font-size:${Math.round(cw * 0.36)}px`)).join('') + '</div>').join('');
  const rel = s => (s - me + 4) % 4;
  const place = s => { const i = v.finished.indexOf(s); return i < 0 ? '' : ['头游', '二游', '三游', '末游'][i]; };
  const seatTag = s => { const x = v.seats && v.seats[s]; if (!x) return ''; return x.off ? '（离线）' : x.auto ? '（托管）' : ''; };
  let pls = '';
  for (let s = 0; s < 4; s++) {
    const r = rel(s); if (r === 0) continue;
    const n = v.counts[s];
    pls += `<div class="pl pos${r} t${s % 2} ${v.phase === 'play' && v.turn === s ? 'turn' : ''}"><div class="av">${esc((v.names[s] || '?').slice(0, 1))}</div>
     <div>${esc(v.names[s])}${seatTag(s)}${r === 2 ? ' · 队友' : ''}</div><div class="cnt ${n > 0 && n <= 10 ? 'warn' : ''}">${n}张</div><div class="bd">${place(s)}</div></div>`;
  }
  let plays = '';
  for (let s = 0; s < 4; s++) {
    const t = v.table[s]; if (!t) continue;
    plays += `<div class="play pa${rel(s)}">` + (t === 'pass' ? '<span class="pass">不出</span>' : `<span class="ct">${GD.comboName(t.combo)}</span>` + miniCards(t.cards, lv)) + '</div>';
  }
  const myTurn = v.phase === 'play' && v.turn === me && v.finished.indexOf(me) < 0;
  let bar = '';
  if (S.auto) bar = `<span class="tip">托管中</span><button data-a="auto" class="ghost">取消托管</button>`;
  else if (v.needReturn) bar = `<span class="tip">选一张10或以下的牌还贡</span><button data-a="ret">还贡</button>`;
  else if (myTurn) bar = `<button data-a="pass" class="ghost" ${v.last ? '' : 'disabled'}>不出</button><button data-a="hint" class="ghost">提示</button><button data-a="play">出牌</button>`;
  else if (v.phase === 'play' && v.finished.indexOf(me) >= 0) bar = `<span class="tip">你已经${place(me)}，看队友的</span>`;
  else if (v.phase === 'play') bar = `<span class="tip">等 ${esc(v.names[v.turn])} 出牌…</span>`;
  else if (v.phase === 'return') bar = '<span class="tip">等待还贡…</span>';
  const myLv = v.levels[team(me)], opLv = v.levels[1 - team(me)];
  $app.innerHTML = `<div class="top"><div class="lv">第${v.roundNo}局 打<b>${GD.rname(lv)}</b>（${v.levelTeam === team(me) ? '我方' : '对方'}级）</div>
   <div>我方 <b style="color:#4cb3e9">${GD.rname(myLv)}</b> · 对方 <b style="color:#e9734c">${GD.rname(opLv)}</b></div>
   <button data-a="menu" class="ghost">菜单</button></div>
  <div class="table">${pls}${plays}<div class="msg">${esc(v.msg || '')}</div>
   <div class="pl" style="left:8px;bottom:6px;flex-direction:row;gap:6px"><div class="bd">${place(me)}</div>${myTurn ? '<span style="color:#e9b44c;font-weight:700">轮到你</span>' : ''}</div></div>
  <div class="hand"><div class="cols">${cols}</div></div>
  <div class="bar">${bar}</div>
  ${overlay(v)}`;
}
function overlay(v) {
  if (S.choose) {
    return `<div class="ov"><div class="dlg"><h3>这几张牌当什么出？</h3>${S.choose.map((c, i) => `<button data-a="pick" data-i="${i}" class="ghost" style="width:100%;margin:5px 0">${GD.comboName(c)}（${keyText(c)}）</button>`).join('')}<div class="btns"><button data-a="pickx" class="ghost">取消</button></div></div></div>`;
  }
  if (S.menu) {
    return `<div class="ov"><div class="dlg"><h3>菜单</h3>
     ${S.code && S.mode !== 'local' ? `<div class="r"><span>${S.transport === 'bt' ? '蓝牙房间' : '房间号'}</span><b>${esc(S.transport === 'bt' ? '蓝牙' : S.code)}</b></div>` : ''}
     <div class="r"><span>甲队（座位1、3）</span><b>${GD.rname(v.levels[0])}</b></div><div class="r"><span>乙队（座位2、4）</span><b>${GD.rname(v.levels[1])}</b></div>
     <div class="btns"><button data-a="auto" class="ghost">${S.auto ? '取消托管' : '托管（电脑替我打）'}</button></div>
     <div class="btns"><button data-a="rules2" class="ghost">规则</button><button data-a="quit" class="red">退出</button></div>
     <div class="btns"><button data-a="menux">继续打牌</button></div>
     ${S.showRules ? RULES : ''}</div></div>`;
  }
  if (v.phase === 'roundend' || v.phase === 'gameover') {
    const r = v.result; const me = v.seat;
    const win = r.team === team(me);
    const rows = r.order.map((s, i) => `<div class="r"><span>${['头游', '二游', '三游', '末游'][i]}</span><span>${esc(v.names[s])}${s === me ? '（我）' : ''} · ${s % 2 ? '乙队' : '甲队'}</span></div>`).join('');
    const isHost = S.mode !== 'client';
    return `<div class="ov"><div class="dlg"><h3>${v.phase === 'gameover' ? (win ? '🎉 我方过A，赢了整场！' : '对方过A，赢了整场') : (win ? '我方赢了这局' : '对方赢了这局')}</h3>${rows}
     <div class="note">${esc(r.text)}</div>
     <div class="r"><span>甲队级数</span><b>${GD.rname(r.old[0])} → ${GD.rname(r.levels[0])}</b></div><div class="r"><span>乙队级数</span><b>${GD.rname(r.old[1])} → ${GD.rname(r.levels[1])}</b></div>
     <div class="btns">${isHost ? `<button data-a="next">${v.phase === 'gameover' ? '再来一场' : '下一局'}</button>` : '<span class="note">等房主开始下一局…</span>'}</div>
     <div class="btns"><button data-a="quit" class="ghost">退出</button></div></div></div>`;
  }
  if (S.lost) return `<div class="ov"><div class="dlg"><h3>连接断了</h3><div class="note">重新连上后，你的座位和手牌都还在。</div><div class="btns"><button data-a="rejoin">重新连接</button><button data-a="quit" class="ghost">退出</button></div></div></div>`;
  return '';
}
function keyText(c) {
  if (c.type === 'jokerbomb') return '四个王';
  if (['straight', 'sflush', 'tube', 'plate'].indexOf(c.type) >= 0) return '到' + GD.rname(c.key);
  return c.key === 15 ? '级牌' : c.key === 20 ? '小王' : c.key === 21 ? '大王' : GD.rname(c.key);
}

// ================= 操作 =================
function doPlay() {
  const v = S.view; const cards = Array.from(S.sel);
  if (!cards.length) return toast('先选牌');
  const cur = v.last ? v.last.combo : null;
  const all = GD.analyze(cards, v.lv);
  let ok = all.filter(c => GD.beats(c, cur));
  if (!all.length) return toast('不是有效的牌型');
  if (!ok.length) return toast('管不上');
  // 同类型只留最大的解释
  const best = {}; for (const c of ok) if (!best[c.type] || best[c.type].key < c.key) best[c.type] = c;
  ok = Object.values(best);
  if (ok.length > 1) { S.choose = ok; S.chooseCards = cards; render(); return; }
  sendPlay(cards, ok[0]);
}
function sendPlay(cards, c) { S.sel.clear(); S.hint = -1; act({ type: 'play', cards, pick: { type: c.type, key: c.key } }); render(); }
function doHint() {
  const v = S.view; const cur = v.last ? v.last.combo : null;
  let c = GD.genAll(v.hand, v.lv).filter(x => GD.beats(x, cur));
  if (!cur && c.some(x => !GD.isBomb(x))) c = c.filter(x => !GD.isBomb(x));
  if (!c.length) { toast('没有能管上的牌'); return; }
  c.sort((a, b) => (GD.isBomb(a) - GD.isBomb(b)) || (GD.power(a) - GD.power(b)) || (a.key + GD.cost(a, v.hand, v.lv)) - (b.key + GD.cost(b, v.hand, v.lv)));
  S.hint = (S.hint + 1) % c.length;
  S.sel = new Set(c[S.hint].cards); render();
}
document.addEventListener('click', ev => {
  const cardEl = ev.target.closest('.hand .card');
  if (cardEl) { const id = +cardEl.dataset.id; if (S.sel.has(id)) S.sel.delete(id); else S.sel.add(id); S.hint = -1; render(); return; }
  const b = ev.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a;
  const nmEl = document.getElementById('nm'); if (nmEl) S.name = nmEl.value;
  switch (a) {
    case 'local': start('local'); break;
    case 'phost': start('host', 'peer'); break;
    case 'pjoin': { const c = (document.getElementById('code').value || '').replace(/\D/g, ''); if (c.length !== 4) { toast('房间号是4位数字'); break; } start('client', 'peer', c); break; }
    case 'bhost': start('host', 'bt'); break;
    case 'bscan': localStorage.setItem('gd_name', myName()); S.screen = 'btscan'; btScan(); break;
    case 'bjoin': start('client', 'bt', b.dataset.addr); break;
    case 'rules': S.showRules = !S.showRules; render(); break;
    case 'rules2': S.showRules = !S.showRules; render(); break;
    case 'home': leave(); break;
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
    case 'play': doPlay(); break;
    case 'pass': S.sel.clear(); act({ type: 'pass' }); render(); break;
    case 'hint': doHint(); break;
    case 'ret': { const ids = Array.from(S.sel); if (ids.length !== 1) { toast('选一张牌'); break; } S.sel.clear(); act({ type: 'return', card: ids[0] }); render(); break; }
    case 'pick': { const c = S.choose[+b.dataset.i]; const cards = S.chooseCards; S.choose = null; sendPlay(cards, c); break; }
    case 'pickx': S.choose = null; render(); break;
    case 'menu': S.menu = true; render(); break;
    case 'menux': S.menu = false; S.showRules = false; render(); break;
    case 'auto':
      S.auto = !S.auto; S.menu = false;
      if (S.mode === 'client') C.send && C.send({ t: 'auto', on: S.auto }); else pushAll();
      render(); break;
    case 'quit': if (confirm('确定退出这桌吗？')) leave(); break;
    case 'rejoin': {
      const tr = S.transport, code = S.code, addr = S.joinAddr;
      leave(true); S.mode = 'client'; S.transport = tr; S.lost = false; S.screen = 'lobby'; render();
      if (tr === 'peer') peerJoin(code); else btJoin(addr);
      break;
    }
  }
});
window.addEventListener('resize', () => render());
// 安卓返回键
window.gd_back = function () { if (S.choose) { S.choose = null; render(); return true; } if (S.menu) { S.menu = false; render(); return true; } if (S.screen !== 'home') { if (confirm('退出这桌吗？')) leave(); return true; } return false; };
window.__gd = { S, H, start, act, render }; // 测试用
render();
})();
