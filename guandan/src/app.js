(function () {
'use strict';
const GD = window.GD;
const T = window.I18N.T;
const $app = document.getElementById('app');
const PREFIX = 'gdhyj-tz7-';
const VERSION = 'v2 · 2026-12-15';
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
function myName() { const n = (S.name || '').trim().slice(0, 8); return n || T('玩家'); }
// 结构化消息 → 当前语言的文字
function rn(r) { return r >= 16 ? T(r === 16 ? '小王' : '大王') : GD.rname(r); }
function ctext(id) { const c = GD.card(id); return c.r >= 16 ? rn(c.r) : GD.SUIT[c.s] + GD.rname(c.r); }
const PLACES = ['头游', '二游', '三游', '末游'];
function fmtArg(a, v) {
  if (a == null || typeof a !== 'object') return a;
  if ('n' in a) return v.names[a.n];
  if ('ns' in a) return a.ns.map(x => v.names[x]).join(window.I18N.and());
  if ('c' in a) return ctext(a.c);
  if ('r' in a) return rn(a.r);
  if ('p' in a) return T(PLACES[a.p]);
  return '';
}
function fmtMsg(parts, v) {
  if (!parts) return '';
  if (typeof parts === 'string') return T(parts);
  return parts.map(x => T(x.k, ...(x.a || []).map(a => fmtArg(a, v)))).join(window.I18N.sep());
}
function comboName(c) { if (!c) return ''; if (c.type === 'bomb') return T('{0}炸', c.n); return T(GD.comboName(c)); }

// ================= 主机（房主或单机）=================
const H = { game: null, seats: null, links: new Map(), aiT: null };
const AI_NAMES = { zh: ['电脑小王', '电脑老李', '电脑阿强', '电脑大刘'], en: ['Bot Ann', 'Bot Ben', 'Bot Cal', 'Bot Dan'], pt: ['Robô Ana', 'Robô Beto', 'Robô Caio', 'Robô Duda'] };
function hostInit() {
  H.game = null; H.links.clear();
  H.seats = [{ name: myName(), kind: 'me' }, { kind: 'empty' }, { kind: 'empty' }, { kind: 'empty' }];
  S.me = 0;
}
function aiName() { const used = H.seats.map(s => s.name); const L = AI_NAMES[window.I18N.lang] || AI_NAMES.zh; return L.find(n => used.indexOf(n) < 0) || T('电脑'); }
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
  if (H.seats.some(s => s.kind === 'empty')) return toast(T('还有空座位，可以加电脑'));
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
    const nm = String(m.name || T('玩家')).slice(0, 8);
    // 断线重连：名字相同的离线座位
    let s = H.seats.findIndex(x => x.kind === 'remote' && x.off && x.name === nm);
    if (s < 0 && !H.game) s = H.seats.findIndex(x => x.kind === 'empty');
    if (s < 0) { L.send({ t: 'full', why: H.game ? '这桌已经开始了' : '房间满了' }); return; }
    for (const [oid, O] of H.links) if (O.seat === s && oid !== id) O.seat = null;
    H.seats[s] = { name: uniqueName(nm, s), kind: 'remote', link: id };
    L.seat = s;
    if (H.game) { H.game.names[s] = H.seats[s].name; toast(T('{0} 回来了', H.seats[s].name)); pushAll(); }
    else { toast(T('{0} 进来了', nm)); pushLobby(); }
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
  if (H.game) { seat.off = true; seat.auto = true; toast(T('{0} 断线了，电脑先替他打', seat.name)); pushAll(); }
  else { H.seats[s] = { kind: 'empty' }; toast(T('{0} 离开了', seat.name)); pushLobby(); }
}
function hostAddLink(id, sendRaw) {
  H.links.set(id, { seat: null, send: o => { try { sendRaw(JSON.stringify(o)); } catch (e) { } } });
}

// ================= 客户端 =================
const C = { send: null };
function clientOnMsg(m) {
  if (m.t === 'lobby') { S.lobby = m; S.me = m.you; S.code = m.code || S.code; if (S.screen !== 'game' || !S.view) S.screen = 'lobby'; render(); }
  else if (m.t === 'view') { const first = !S.view || S.view.roundNo !== m.v.roundNo; S.view = m.v; S.me = m.v.seat; if (first) S.sel.clear(); S.screen = 'game'; render(); }
  else if (m.t === 'err') toast(T(m.e));
  else if (m.t === 'full') { toast(T(m.why)); leave(); }
}
function act(a) {
  if (S.mode === 'client') { C.send && C.send({ t: 'act', a }); return; }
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
    conn.on('open', () => { ok = true; clearTimeout(to); S.btStatus = ''; C.send = o => conn.send(JSON.stringify(o)); C.send({ t: 'hello', name: myName() }); });
    conn.on('data', d => { try { clientOnMsg(JSON.parse(d)); } catch (e) { } });
    conn.on('close', () => { if (S.mode === 'client') { toast(T('和房主断开了')); S.lost = true; render(); } });
  });
  peer.on('error', e => {
    if (e.type === 'peer-unavailable') { clearTimeout(to); toast(T('找不到房间 {0}', code)); leave(); }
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
    else { S.btStatus = ''; C.send = o => window.GDBT.send(e.id, JSON.stringify(o)); C.send({ t: 'hello', name: myName() }); }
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
  const zh = window.I18N.lang === 'zh';
  if (c.r >= 16) return '<div class="' + k + ' jk' + (c.r === 17 ? ' big' : '') + (zh ? '' : ' jkl') + '" data-id="' + id + '" style="' + (style || '') + '">' + (zh ? (c.r === 17 ? '大王' : '小王') : 'JK') + '</div>';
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
  return `<div class="langs">${[['zh', '中文'], ['en', 'English'], ['pt', 'Português']].map(([k, n]) => `<button data-a="lang" data-l="${k}" class="${k === L ? '' : 'ghost'}">${n}</button>`).join('')}</div>`;
}
function rulesHTML() { return '<div class="rules">' + (window.GD_RULES[window.I18N.lang] || window.GD_RULES.zh).map(p => '<p>' + p + '</p>').join('') + '</div>'; }

function render() {
  document.documentElement.lang = { zh: 'zh-CN', en: 'en', pt: 'pt-BR' }[window.I18N.lang];
  document.title = T('掼蛋 · 好友局');
  if (S.screen === 'home') return renderHome();
  if (S.screen === 'lobby') return renderLobby();
  if (S.screen === 'btscan') return renderScan();
  if (S.screen === 'tutorial') return renderTutorial();
  return renderGame();
}
function renderHome() {
  $app.innerHTML = `<div class="home">${langBar()}
  <div class="logo">${T('掼蛋 · 好友局')}</div><div class="sub">${T('四人两队 · 两副牌 · 打2到A')}</div>
  <div class="box"><h3>${T('你的名字')}</h3><input id="nm" maxlength="8" placeholder="${esc(T('输入名字'))}" value="${esc(S.name)}"></div>
  <div class="box"><h3>${T('单机练习')}</h3><button data-a="local" style="width:100%">${T('和三个电脑打')}</button></div>
  <div class="box"><h3>${T('联网对战（有网时）')}</h3>
    <button data-a="phost" style="width:100%">${T('创建房间')}</button>
    <div class="row" style="margin-top:10px"><input id="code" inputmode="numeric" maxlength="4" placeholder="${esc(T('4位房间号'))}"><button data-a="pjoin" class="ghost" style="flex:0 0 96px">${T('加入')}</button></div>
    <div class="note">${T('安卓 App 和苹果手机的网页版可以在同一个房间里打。')}</div></div>
  <div class="box"><h3>${T('蓝牙对战（没网时）')}</h3>
   ${IN_APP ? `<div class="row"><button data-a="bhost">${T('创建蓝牙房间')}</button><button data-a="bscan" class="ghost">${T('加入蓝牙房间')}</button></div>
    <div class="note">${T('房主点「创建蓝牙房间」，其他人点「加入蓝牙房间」，在列表里选房主的手机。四个人都要用安卓 App。')}</div>`
    : `<div class="note">${T('蓝牙对战要用安卓 App。苹果手机的网页没法用蓝牙，只能联网打。')}</div>
    <a href="guandan.apk" style="color:#e9b44c">${T('下载安卓 App（装好后支持蓝牙）')}</a>`}
  </div>
  <div class="box"><h3 data-a="rules" style="cursor:pointer">${T('规则说明')} ${S.showRules ? '▲' : '▼'}</h3>${S.showRules ? rulesHTML() : ''}</div>
  <div class="box"><h3>${T('新手教程')}</h3><div class="note" style="margin:0 0 10px">${T('从零学会掼蛋，几分钟就能上手')}</div><button data-a="tut" style="width:100%">${T('开始学')}</button></div>
  <div class="note" style="text-align:center">${T('版本')} ${VERSION}${IN_APP ? ' · ' + T('安卓版') : ''}</div>
  </div>`;
  const nm = document.getElementById('nm');
  nm.oninput = () => { S.name = nm.value; };
}
function renderTutorial() {
  const pages = window.GD_TUT[window.I18N.lang] || window.GD_TUT.zh;
  const i = Math.max(0, Math.min(pages.length - 1, S.tut || 0)); S.tut = i;
  const pg = pages[i];
  const ex = (pg.ex || []).map(e => `<div class="tex">${miniCards(parseCards(e.c), e.lv).replace('class="mini"', 'class="mini big"')}<div class="note">${esc(e.cap)}</div></div>`).join('');
  $app.innerHTML = `<div class="home">${langBar()}
   <div class="dots">${pages.map((_, k) => `<span class="${k === i ? 'on' : ''}"></span>`).join('')}</div>
   <div class="box tut"><div class="tno">${i + 1} / ${pages.length}</div><h3>${esc(pg.t)}</h3>${pg.p.map(t => `<p>${esc(t)}</p>`).join('')}${ex}</div>
   <div class="row">${i > 0 ? `<button data-a="tprev" class="ghost">${T('上一步')}</button>` : `<button data-a="home" class="ghost">${T('返回')}</button>`}
   ${pg.last ? `<button data-a="local">${T('开始练习')}</button>` : `<button data-a="tnext">${T('下一步')}</button>`}</div>
   <button data-a="home" class="ghost" style="width:100%;margin-top:10px">${T('关闭')}</button></div>`;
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
      let inner = s.kind === 'empty' ? `<div class="nm" style="opacity:.5">${T('空座位')}</div>` : `<div class="nm">${esc(s.name)}${me ? T('（我）') : ''}</div><div class="tg">${s.kind === 'ai' ? T('电脑') : s.kind === 'me' ? T('房主') : T('玩家')}</div>`;
      if (s.kind === 'empty') inner += `<button data-a="sit" data-s="${i}" class="ghost">${T('坐这里')}</button>` + (isHost ? ` <button data-a="addai" data-s="${i}">${T('加电脑')}</button>` : '');
      if (s.kind === 'ai' && isHost) inner += `<button data-a="rmai" data-s="${i}" class="ghost">${T('移走')}</button>`;
      return `<div class="seat t${i % 2}"><div class="tg">${T('座位{0}', i + 1)} · ${i % 2 ? T('乙队') : T('甲队')}</div>${inner}</div>`;
    });
    const bt = L.transport === 'bt';
    const tip = bt ? T('让朋友在安卓 App 里点「加入蓝牙房间」，选你这台手机。') : T('把房间号告诉朋友：打开掼蛋网页或 App，在「联网对战」输入房间号。');
    body = `<div class="note" style="text-align:center">${bt ? T('蓝牙房间') : T('房间号')}</div>
    <div class="code">${bt ? '🔵' : esc(L.code)}</div>
    <div class="note" style="text-align:center">${tip}</div>
    <div class="seats">${seats[0]}${seats[1]}${seats[3]}${seats[2]}</div>
    <div class="note">${T('座位1和3一队（甲队），座位2和4一队（乙队），队友坐对面。点空座位可以换座。')}</div>
    ${S.btStatus ? `<div class="note">${esc(S.btStatus)}</div>` : ''}
    ${isHost ? `<button data-a="go" style="width:100%;margin-top:10px" ${L.seats.some(s => s.kind === 'empty') ? 'disabled' : ''}>${T('开始游戏')}</button>` : `<div class="note" style="text-align:center">${T('等房主开始…')}</div>`}`;
  }
  $app.innerHTML = `<div class="lobby">${body}<button data-a="home" class="ghost" style="width:100%;margin-top:14px">${T('退出房间')}</button>${S.lost ? `<button data-a="rejoin" style="width:100%;margin-top:10px">${T('重新连接')}</button>` : ''}</div>`;
}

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
  const place = s => { const i = v.finished.indexOf(s); return i < 0 ? '' : T(PLACES[i]); };
  const seatTag = s => { const x = v.seats && v.seats[s]; if (!x) return ''; return x.off ? T('（离线）') : x.auto ? T('（托管）') : ''; };
  let pls = '';
  for (let s = 0; s < 4; s++) {
    const r = rel(s); if (r === 0) continue;
    const n = v.counts[s];
    pls += `<div class="pl pos${r} t${s % 2} ${v.phase === 'play' && v.turn === s ? 'turn' : ''}"><div class="av">${esc((v.names[s] || '?').slice(0, 1))}</div>
     <div>${esc(v.names[s])}${seatTag(s)}${r === 2 ? ' · ' + T('队友') : ''}</div><div class="cnt ${n > 0 && n <= 10 ? 'warn' : ''}">${T('{0}张', n)}</div><div class="bd">${place(s)}</div></div>`;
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
  else if (v.phase === 'play') bar = `<span class="tip">${T('等 {0} 出牌…', esc(v.names[v.turn]))}</span>`;
  else if (v.phase === 'return') bar = `<span class="tip">${T('等待还贡…')}</span>`;
  const myLv = v.levels[team(me)], opLv = v.levels[1 - team(me)];
  $app.innerHTML = `<div class="top"><div class="lv">${T('第{0}局', v.roundNo)} ${T('打')} <b>${rn(lv)}</b>（${v.levelTeam === team(me) ? T('我方级') : T('对方级')}）</div>
   <div>${T('我方')} <b style="color:#4cb3e9">${rn(myLv)}</b> · ${T('对方')} <b style="color:#e9734c">${rn(opLv)}</b></div>
   <button data-a="menu" class="ghost">${T('菜单')}</button></div>
  <div class="table">${pls}${plays}<div class="msg">${esc(fmtMsg(v.msg, v))}</div>
   <div class="pl" style="left:8px;bottom:6px;flex-direction:row;gap:6px"><div class="bd">${place(me)}</div>${myTurn ? `<span style="color:#e9b44c;font-weight:700">${T('轮到你')}</span>` : ''}</div></div>
  <div class="hand"><div class="cols">${cols}</div></div>
  <div class="bar">${bar}</div>
  ${overlay(v)}`;
}
function overlay(v) {
  if (S.choose) {
    return `<div class="ov"><div class="dlg"><h3>${T('这几张牌当什么出？')}</h3>${S.choose.map((c, i) => `<button data-a="pick" data-i="${i}" class="ghost" style="width:100%;margin:5px 0">${comboName(c)}（${keyText(c)}）</button>`).join('')}<div class="btns"><button data-a="pickx" class="ghost">${T('取消')}</button></div></div></div>`;
  }
  if (S.menu) {
    const bt = S.transport === 'bt';
    return `<div class="ov"><div class="dlg"><h3>${T('菜单')}</h3>
     ${S.code && S.mode !== 'local' ? `<div class="r"><span>${bt ? T('蓝牙房间') : T('房间号')}</span><b>${bt ? '🔵' : esc(S.code)}</b></div>` : ''}
     <div class="r"><span>${T('甲队（座位1、3）')}</span><b>${rn(v.levels[0])}</b></div><div class="r"><span>${T('乙队（座位2、4）')}</span><b>${rn(v.levels[1])}</b></div>
     <div class="r"><span>${T('语言')}</span></div>${langBar()}
     <div class="btns"><button data-a="auto" class="ghost">${S.auto ? T('取消托管') : T('托管（电脑替我打）')}</button></div>
     <div class="btns"><button data-a="rules2" class="ghost">${T('规则')}</button><button data-a="quit" class="red">${T('退出')}</button></div>
     <div class="btns"><button data-a="menux">${T('继续打牌')}</button></div>
     ${S.showRules ? rulesHTML() : ''}</div></div>`;
  }
  if (v.phase === 'roundend' || v.phase === 'gameover') {
    const r = v.result; const me = v.seat;
    const win = r.team === team(me);
    const rows = r.order.map((s, i) => `<div class="r"><span>${T(PLACES[i])}</span><span>${esc(v.names[s])}${s === me ? T('（我）') : ''} · ${s % 2 ? T('乙队') : T('甲队')}</span></div>`).join('');
    const isHost = S.mode !== 'client';
    return `<div class="ov"><div class="dlg"><h3>${v.phase === 'gameover' ? (win ? T('🎉 我方过A，赢了整场！') : T('对方过A，赢了整场')) : (win ? T('我方赢了这局') : T('对方赢了这局'))}</h3>${rows}
     <div class="note">${esc(fmtMsg(r.text, v))}</div>
     <div class="r"><span>${T('甲队级数')}</span><b>${rn(r.old[0])} → ${rn(r.levels[0])}</b></div><div class="r"><span>${T('乙队级数')}</span><b>${rn(r.old[1])} → ${rn(r.levels[1])}</b></div>
     <div class="btns">${isHost ? `<button data-a="next">${v.phase === 'gameover' ? T('再来一场') : T('下一局')}</button>` : `<span class="note">${T('等房主开始下一局…')}</span>`}</div>
     <div class="btns"><button data-a="quit" class="ghost">${T('退出')}</button></div></div></div>`;
  }
  if (S.lost) return `<div class="ov"><div class="dlg"><h3>${T('连接断了')}</h3><div class="note">${T('重新连上后，你的座位和手牌都还在。')}</div><div class="btns"><button data-a="rejoin">${T('重新连接')}</button><button data-a="quit" class="ghost">${T('退出')}</button></div></div></div>`;
  return '';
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
  if (!all.length) return toast(T('不是有效的牌型'));
  if (!ok.length) return toast(T('管不上'));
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
  if (!c.length) { toast(T('没有能管上的牌')); return; }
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
    case 'lang': window.I18N.set(b.dataset.l); render(); break;
    case 'tut': S.screen = 'tutorial'; S.tut = 0; render(); break;
    case 'tnext': S.tut++; render(); window.scrollTo(0, 0); break;
    case 'tprev': S.tut--; render(); break;
    case 'local': start('local'); break;
    case 'phost': start('host', 'peer'); break;
    case 'pjoin': { const c = (document.getElementById('code').value || '').replace(/\D/g, ''); if (c.length !== 4) { toast(T('房间号是4位数字')); break; } start('client', 'peer', c); break; }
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
    case 'ret': { const ids = Array.from(S.sel); if (ids.length !== 1) { toast(T('选一张牌')); break; } S.sel.clear(); act({ type: 'return', card: ids[0] }); render(); break; }
    case 'pick': { const c = S.choose[+b.dataset.i]; const cards = S.chooseCards; S.choose = null; sendPlay(cards, c); break; }
    case 'pickx': S.choose = null; render(); break;
    case 'menu': S.menu = true; render(); break;
    case 'menux': S.menu = false; S.showRules = false; render(); break;
    case 'auto':
      S.auto = !S.auto; S.menu = false;
      if (S.mode === 'client') C.send && C.send({ t: 'auto', on: S.auto }); else pushAll();
      render(); break;
    case 'quit': if (confirm(T('确定退出这桌吗？'))) leave(); break;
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
window.gd_back = function () {
  if (S.choose) { S.choose = null; render(); return true; }
  if (S.menu) { S.menu = false; render(); return true; }
  if (S.screen === 'tutorial') { if (S.tut > 0) S.tut--; else S.screen = 'home'; render(); return true; }
  if (S.screen !== 'home') { if (confirm(T('退出这桌吗？'))) leave(); return true; }
  return false;
};
window.__gd = { S, H, start, act, render }; // 测试用
render();
})();
