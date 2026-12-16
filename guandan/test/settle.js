const { JSDOM } = require('/home/claude/gd/npm/node_modules/jsdom');
const fs = require('fs');
const html = fs.readFileSync('/home/claude/gd/out/index.html', 'utf8');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
 for (const lang of ['zh','en','pt','sr','ms']) {
  const dom = new JSDOM(html, { url: 'https://example.org/', runScripts: 'dangerously', pretendToBeVisual: true, beforeParse(w) {
    const st = w.setTimeout.bind(w); w.setTimeout = (f, ms) => st(f, 0); w.confirm = () => true; w.scrollTo = () => {};
    w.localStorage.setItem('gd_name', 'T'); w.localStorage.setItem('gd_lang', lang); w.fetch = () => Promise.reject(0);
  }});
  const w = dom.window; const errs = []; w.addEventListener('error', e => errs.push(e.message));
  const q = s => w.document.querySelector(s); const click = s => { const e = q(s); if (!e) throw new Error('no ' + s); e.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); };
  const sw = w.document.querySelectorAll('.gsw-b'); 
  const home = w.document.body.textContent;
  click('[data-a=local]'); await sleep(5);
  if (!q('.top [data-a=settle]')) throw 'no top settle';
  click('.top [data-a=settle]');
  const u = q('#sunit'); u.value = '5'; u.dispatchEvent(new w.Event('change'));
  click('[data-a=smode][data-m=round]');
  // play: auto
  click('[data-a=settlex]');
  const S = w.__gd.S;
  // turn on auto via menu
  click('[data-a=menu]'); click('[data-a=auto]'); 
  for (let i = 0; i < 20000 && !(S.view && (S.view.phase === 'roundend' || S.view.phase==='gameover')); i++) { await sleep(0); if (S.view && S.view.needReturn) { const id = S.view.hand.find(id => w.GD.canReturn(id, S.view.lv)); S.sel = new Set([id]); click('[data-a=ret]'); } }
  console.log('phase', S.view.phase, S.view.roundNo);
  click('[data-a=settle]');
  const t = q('.dlg').textContent;
  // tutorial last page
  console.log(lang, 'switch tiles', sw.length, '| home has settle box', /💰/.test(home), '| ledger', JSON.stringify(S.view.ledger), '| dlg', t.slice(0, 160).replace(/\s+/g,' '), '| errs', errs);
  w.close();
 }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
