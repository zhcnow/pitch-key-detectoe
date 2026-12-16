const { JSDOM } = require('/home/claude/gd/npm/node_modules/jsdom');
const html = require('fs').readFileSync('/home/claude/gd/mj/out/index.html', 'utf8');
const OPTS = { zh: {}, en: { chi: 'three', zui: 'xj', jiang: '258r' }, pt: { baoting: false, hu: 'all', zui: 'sy' }, sr: { shuai: false, jiang: '147h', hu: 'two' }, ms: { chi: 'mq', zui: 'sj', qd: false } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
 let total = 0, bad = 0;
 for (const mode of ['xz', 'lz']) for (const lang of ['zh', 'en', 'pt', 'sr', 'ms']) {
  const dom = new JSDOM(html, { url: 'https://example.org/guandan/majiang/index.html', runScripts: 'dangerously', pretendToBeVisual: true, beforeParse(w) {
    const st = w.setTimeout.bind(w); w.setTimeout = (f, ms) => st(f, 0); w.confirm = () => true; w.scrollTo = () => {};
    w.localStorage.setItem('gd_name', 'Tony'); w.localStorage.setItem('gd_lang', lang); w.localStorage.setItem('mj_unit', '2'); w.localStorage.setItem('mj_mode', mode); w.localStorage.setItem('mj_lzopt', JSON.stringify(OPTS[lang]));
  }});
  const w = dom.window; const errs = []; w.addEventListener('error', e => errs.push(e.message));
  const q = s => w.document.querySelector(s); const qa = s => [...w.document.querySelectorAll(s)];
  const click = el => { if (typeof el === 'string') el = q(el); if (!el) return false; el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); return true; };
  const leaks = new Set();
  const scan = () => {
    if (lang === 'zh') return;
    const c = w.document.getElementById('app').cloneNode(true); c.querySelectorAll('.tl,.langs').forEach(x => x.remove());
    let t = c.textContent + ' ' + ((q('.toast') || {}).textContent || '');
    (t.match(/[一-鿿]+/g) || []).filter(x => !/^[万条筒东南西北中发白飞]$/.test(x)).forEach(x => leaks.add(x));
  };
  scan();
  const links = qa('a.gsw-b').map(a => a.getAttribute('href'));
  let optN = qa('[data-a=lzopt]').length; if (mode === 'lz') { click(qa('[data-a=lzopt]')[1]); click(qa('[data-a=lzopt]')[0]); scan(); }
  click('[data-a=rules]'); scan(); const rulesN = qa('.rules p').length;
  click('[data-a=tut]'); let pages = 0;
  for (let i = 0; i < 20; i++) { pages++; scan(); if (!click('[data-a=tnext]')) break; }
  const lastTitle = q('.tut h3').textContent;
  click('[data-a=start]');
  const S = w.__mj.S; let games = 0, steps = 0, acts = { shuai: 0, ting: 0, chi: 0, swap: 0, que: 0, disc: 0, hu: 0, peng: 0, gang: 0, fast: 0, pass: 0 };
  while (games < 3 && steps < 30000) {
    steps++; await sleep(0); const g = S.game; scan();
    if (g.phase === 'over') { games++; if (!q('.res')) { bad++; console.log('no result dlg'); } if (games < 3) click('[data-a=again]'); continue; }
    if (q('[data-a=shuaihelp]')) { click('[data-a=shuaihelp]'); const ok = q('[data-a=shuaiok]'); if (ok && !ok.disabled) click(ok); else click('[data-a=shuainone]'); acts.shuai++; continue; }
    if (q('[data-a=discard][data-drawn]')) { if (q('[data-a=zimo]')) { click('[data-a=zimo]'); acts.hu++; continue; } click('[data-a=discard][data-drawn]'); acts.disc++; continue; }
    if (q('[data-a=swaphelp]')) { click('[data-a=swaphelp]'); click('[data-a=swapok]'); acts.swap++; continue; }
    if (q('[data-a=que]')) { click(qa('[data-a=que]').find(b => !b.classList.contains('ghost'))); acts.que++; continue; }
    if (q('[data-a=fast]')) { click('[data-a=fast]'); acts.fast++; continue; }
    if (q('[data-a=zimo]')) { click('[data-a=zimo]'); acts.hu++; continue; }
    if (q('[data-a=gang]')) { click('[data-a=gang]'); acts.gang++; continue; }
    if (q('[data-a=claim]')) {
      const c = qa('[data-a=claim]').map(b => b.dataset.c); const pick = c.includes('hu') ? 'hu' : c.includes('gang') ? 'gang' : c.includes('peng') && steps % 2 ? 'peng' : c.includes('chi') && steps % 3 ? 'chi' : 'pass';
      click(qa('[data-a=claim]').find(b => b.dataset.c === pick)); acts[pick === 'hu' ? 'hu' : pick]++; continue;
    }
    if (q('[data-a=hint]')) { click('[data-a=hint]'); const sel = q('.mjhand .tl.sel'); if (!sel) { bad++; console.log('hint selected nothing'); break; } if (q('[data-a=ting]')) { click('[data-a=ting]'); acts.ting++; } else { click(sel); acts.disc++; } continue; }
  }
  const sum = S.game.scores.reduce((a, b) => a + b, 0); total += sum;
  console.log(mode, lang, '| switch', links.join(','), '| opts', optN, '| rules', rulesN, '| tut', pages, 'last:', lastTitle.slice(0, 40), '| games', games, 'steps', steps, JSON.stringify(acts), '| scores', S.game.scores.join(','), '| leaks', [...leaks].join(' '), '| errs', errs.length, errs[0] || '');
  if (games < 3 || errs.length || leaks.size) bad++;
  w.close();
 }
 console.log('score sum', total, 'bad', bad);
})();
