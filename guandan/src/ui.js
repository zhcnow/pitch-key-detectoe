const { JSDOM } = require('/home/claude/gd/npm/node_modules/jsdom');
const fs = require('fs');
const html = fs.readFileSync('/home/claude/gd/out/index.html', 'utf8');
function mk(name, gdbt, lang) {
  const dom = new JSDOM(html, { url: 'https://example.org/'+name, runScripts: 'dangerously', pretendToBeVisual: true, beforeParse(w) {
    const st = w.setTimeout.bind(w); w.setTimeout = (f, ms) => st(f, 0);
    w.confirm = () => true; w.scrollTo = () => {}; w.alert = () => {};
    w.localStorage.setItem('gd_name', name); if (lang) w.localStorage.setItem('gd_lang', lang);
    if (gdbt) w.GDBT = gdbt(w);
  }});
  return dom.window;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
function click(w, sel) { const el = w.document.querySelector(sel); if (!el) return false; el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); return true; }
function txt(w) { return w.document.body.textContent; }
let errors = [];
// bot that plays using the UI
function botStep(w) {
  const S = w.__gd.S; const v = S.view; if (!v) return;
  if (w.document.querySelector('[data-a=pick]')) { click(w, '[data-a=pick]'); return; }
  if (w.document.querySelector('[data-a=next]')) { click(w, '[data-a=next]'); return; }
  if (v.needReturn) { const id = v.hand.find(id => w.GD.canReturn(id, v.lv)); S.sel = new Set([id]); click(w, '[data-a=ret]'); return; }
  if (v.phase === 'play' && v.turn === v.seat && !S.auto) {
    if (v.last && v.last.seat % 2 === v.seat % 2) { click(w, '[data-a=pass]'); return; }
    click(w, '[data-a=hint]');
    if (S.sel.size) click(w, '[data-a=play]'); else click(w, '[data-a=pass]');
  }
}
(async () => {
  // 1) 单机
  const w = mk('测试');
  w.addEventListener('error', e => errors.push(e.message));
  click(w, '[data-a=local]');
  let rounds = 0; let lastRound = 0;
  for (let i = 0; i < 20000; i++) {
    botStep(w); await sleep(0);
    const v = w.__gd.S.view; if (v.roundNo !== lastRound) { lastRound = v.roundNo; rounds++; }
    if (v.phase === 'gameover' || rounds > 6) break;
  }
  console.log('local: rounds', rounds, 'phase', w.__gd.S.view.phase, 'levels', w.__gd.S.view.levels, 'hand cols', w.document.querySelectorAll('.col').length);
  // 2) 蓝牙：A 房主，B 加入
  const A = {}, B = {};
  const bridge = (me, other, myId, otherId) => w => ({
    prepare() { setTimeout(() => w.gdbt_on(JSON.stringify({ e: 'ready' })), 0); },
    host() {}, stop() {},
    scan() { setTimeout(() => w.gdbt_on(JSON.stringify({ e: 'device', name: 'Tony的手机', addr: 'AA:BB', bonded: true })), 0); },
    connect(addr) { setTimeout(() => { other.w.gdbt_on(JSON.stringify({ e: 'conn', id: otherId })); w.gdbt_on(JSON.stringify({ e: 'conn', id: myId })); }, 0); },
    send(id, text) { setTimeout(() => other.w.gdbt_on(JSON.stringify({ e: 'data', id: otherId, text })), 0); },
  });
  A.w = mk('房主', bridge(A, B, 1, 'h'));
  B.w = mk('朋友', bridge(B, A, 'h', 1));
  for (const x of [A.w, B.w]) x.addEventListener('error', e => errors.push(e.message));
  click(A.w, '[data-a=bhost]'); await sleep(60);
  click(B.w, '[data-a=bscan]'); await sleep(60);
  console.log('scan list has device:', txt(B.w).includes('Tony的手机'));
  click(B.w, '[data-a=bjoin]'); await sleep(120);
  console.log('host lobby shows 朋友:', txt(A.w).includes('朋友'), ' client lobby shows 房主:', txt(B.w).includes('房主'));
  // B moves to seat 3 (index 2 = partner of host)
  click(B.w, '[data-a=sit][data-s="2"]'); await sleep(120);
  console.log('B seat after sit:', B.w.__gd.S.me);
  click(A.w, '[data-a=addai][data-s="1"]'); await sleep(60);
  click(A.w, '[data-a=addai][data-s="3"]'); await sleep(60);
  click(A.w, '[data-a=go]'); await sleep(120);
  console.log('B in game:', B.w.__gd.S.screen, 'B hand', B.w.__gd.S.view && B.w.__gd.S.view.hand.length);
  rounds = 0; lastRound = 0;
  for (let i = 0; i < 40000; i++) {
    botStep(A.w); botStep(B.w); await sleep(0);
    const v = A.w.__gd.S.view; if (v.roundNo !== lastRound) { lastRound = v.roundNo; rounds++; }
    if (v.phase === 'gameover' || rounds > 5) break;
  }
  const va = A.w.__gd.S.view, vb = B.w.__gd.S.view;
  console.log('bt: rounds', rounds, 'host levels', va.levels, 'client levels', vb.levels, 'same round', va.roundNo === vb.roundNo);
  // 断线 → 托管 → 重连
  A.w.gdbt_on(JSON.stringify({ e: 'closed', id: 1 })); await sleep(60);
  console.log('seat 2 auto after drop:', A.w.__gd.H.seats[2].auto, A.w.__gd.H.seats[2].off);
  B.w.gdbt_on(JSON.stringify({ e: 'conn', id: 'h' })); A.w.gdbt_on(JSON.stringify({ e: 'conn', id: 1 })); await sleep(120);
  console.log('after rejoin: seat2 off', A.w.__gd.H.seats[2].off, 'B seat', B.w.__gd.S.me);
  // 3) 英文、葡萄牙语：整局界面里不应该有中文
  for (const L of ['en', 'pt']) {
    const x = mk('Tester', null, L); x.addEventListener('error', e => errors.push(e.message));
    const cjk = new Set();
    const grab = () => { const t = x.document.getElementById('app').textContent; for (const ch of t) if (/[\u4e00-\u9fa5]/.test(ch)) cjk.add(ch); };
    grab();
    click(x, '[data-a=tut]'); for (let i = 0; i < 12; i++) { grab(); click(x, '[data-a=tnext]'); }
    grab();
    click(x, '[data-a=local]'); let r = 0, lr = 0;
    for (let i = 0; i < 20000; i++) { botStep(x); await sleep(0); grab(); const v = x.__gd.S.view; if (v.roundNo !== lr) { lr = v.roundNo; r++; } if (r > 3) break; }
    click(x, '[data-a=menu]'); grab(); click(x, '[data-a=rules2]'); grab();
    console.log(L, 'rounds', r, 'chinese chars seen:', [...cjk].join(''), '| sample msg:', x.document.querySelector('.msg') && x.document.querySelector('.msg').textContent);
  }
  // 中文教程页数
  const z = mk('甲'); click(z, '[data-a=tut]'); let pages = 1; while (click(z, '[data-a=tnext]')) pages++; console.log('zh tutorial pages', pages, 'last has practice button', !!z.document.querySelector('[data-a=local]'));
  console.log('errors', errors.length, errors.slice(0, 3));
  process.exit(0);
})();
