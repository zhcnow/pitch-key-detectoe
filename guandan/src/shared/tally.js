// 线下打牌记分器（掼蛋 / 斗地主 / 麻将）：和朋友真人打牌时，每局点几下，自动算分。
// 只存在这台手机上（localStorage），不联网、不收钱、不转钱。
(function (G) {
'use strict';
const W = {
  '记分器': ['Scorekeeper', 'Placar', 'Beleženje poena', 'Pencatat mata'],
  '线下打牌记分器': ['Scorekeeper for real games', 'Placar para jogo ao vivo', 'Poeni za igru uživo', 'Pencatat mata untuk main sebenar'],
  '和朋友真人打牌时用，每局点几下，自动算分': ['For real card games with friends: a few taps per round, scores added up for you', 'Para jogar com amigos de verdade: alguns toques por rodada e o placar é calculado', 'Za pravu igru sa prijateljima: par dodira po rundi, poeni se sami računaju', 'Untuk main kad sebenar dengan kawan: tekan sedikit setiap pusingan, mata dikira sendiri'],
  '掼蛋记分器': ['Guandan scorekeeper', 'Placar de Guandan', 'Guandan poeni', 'Pencatat mata Guandan'],
  '斗地主记分器': ['Dou Dizhu scorekeeper', 'Placar de Dou Dizhu', 'Dou Dizhu poeni', 'Pencatat mata Dou Dizhu'],
  '麻将记分器': ['Mahjong scorekeeper', 'Placar de Mahjong', 'Mahjong poeni', 'Pencatat mata Mahjong'],
  '玩家{0}': ['Player {0}', 'Jogador {0}', 'Igrač {0}', 'Pemain {0}'],
  '玩家': ['Players', 'Jogadores', 'Igrači', 'Pemain'],
  '两队': ['Teams', 'Times', 'Timovi', 'Pasukan'],
  '已记 {0} 局': ['Rounds recorded: {0}', 'Rodadas anotadas: {0}', 'Upisano rundi: {0}', 'Pusingan dicatat: {0}'],
  '记第{0}局': ['Round {0}', 'Rodada {0}', 'Runda {0}', 'Pusingan {0}'],
  '修改第{0}局': ['Edit round {0}', 'Editar rodada {0}', 'Izmeni rundu {0}', 'Ubah pusingan {0}'],
  '第{0}局': ['Round {0}', 'Rodada {0}', 'Runda {0}', 'Pusingan {0}'],
  '记下这一局': ['Save this round', 'Salvar rodada', 'Sačuvaj rundu', 'Simpan pusingan'],
  '保存修改': ['Save changes', 'Salvar alterações', 'Sačuvaj izmene', 'Simpan perubahan'],
  '每局记录': ['Round history', 'Histórico', 'Istorija rundi', 'Sejarah pusingan'],
  '撤销上一局': ['Undo last round', 'Desfazer última', 'Poništi poslednju', 'Batal pusingan terakhir'],
  '修改': ['Edit', 'Editar', 'Izmeni', 'Ubah'],
  '删除': ['Delete', 'Apagar', 'Obriši', 'Padam'],
  '撤销第{0}局吗？': ['Undo round {0}?', 'Desfazer a rodada {0}?', 'Poništiti rundu {0}?', 'Batal pusingan {0}?'],
  '删除第{0}局吗？': ['Delete round {0}?', 'Apagar a rodada {0}?', 'Obrisati rundu {0}?', 'Padam pusingan {0}?'],
  '全部清零吗？每局记录都会删掉。': ['Reset everything? All rounds will be deleted.', 'Zerar tudo? Todas as rodadas serão apagadas.', 'Sve poništiti? Sve runde će biti obrisane.', 'Set semula semua? Semua pusingan akan dipadam.'],
  '全部清零，重新开始': ['Reset and start over', 'Zerar e recomeçar', 'Poništi i počni ispočetka', 'Set semula dan mula semula'],
  '每分算多少（可不填）': ['Value per point (optional)', 'Valor por ponto (opcional)', 'Vrednost po poenu (opciono)', 'Nilai setiap mata (pilihan)'],
  '每级算多少（可不填）': ['Value per level (optional)', 'Valor por nível (opcional)', 'Vrednost po nivou (opciono)', 'Nilai setiap tahap (pilihan)'],
  '只算账，不收钱、不转钱。记录只存在这台手机上。': ['It only does the math: no money is taken or moved. Records stay on this phone.', 'Só faz a conta: não cobra nem transfere dinheiro. Os registros ficam neste celular.', 'Samo računa: ne uzima i ne prebacuje novac. Podaci ostaju na ovom telefonu.', 'Hanya mengira: tiada wang diambil atau dipindah. Rekod kekal di telefon ini.'],
  '折合': ['Amount', 'Valor', 'Iznos', 'Jumlah'],
  '其他': ['Other', 'Outro', 'Drugo', 'Lain'],
  '谁是地主': ['Who is the landlord?', 'Quem é o senhor?', 'Ko je gazda?', 'Siapa tuan tanah?'],
  '底分': ['Base', 'Base', 'Osnova', 'Asas'],
  '炸弹和王炸一共几个（每个翻一倍）': ['Bombs + rockets played (each doubles)', 'Bombas + foguetes (cada um dobra)', 'Bombe + rakete (svaka duplira)', 'Bom + roket (setiap satu gandakan)'],
  '春天或反春（再翻一倍）': ['Spring or reverse spring (doubles again)', 'Primavera ou primavera reversa (dobra de novo)', 'Proleće ili obrnuto proleće (opet duplo)', 'Musim bunga atau terbalik (gandakan lagi)'],
  '谁赢了': ['Who won?', 'Quem ganhou?', 'Ko je pobedio?', 'Siapa menang?'],
  '地主赢': ['Landlord won', 'Senhor ganhou', 'Gazda pobedio', 'Tuan tanah menang'],
  '农民赢': ['Farmers won', 'Camponeses ganharam', 'Seljaci pobedili', 'Petani menang'],
  '地主': ['Landlord', 'Senhor', 'Gazda', 'Tuan tanah'],
  '炸弹': ['Bombs', 'Bombas', 'Bombe', 'Bom'],
  '春天': ['Spring', 'Primavera', 'Proleće', 'Musim bunga'],
  '这局 {0} 倍': ['×{0} this round', '×{0} nesta rodada', '×{0} u ovoj rundi', '×{0} pusingan ini'],
  '选好了这里会算出这局的分': ['Pick the options and this round\'s score shows here', 'Escolha as opções e a pontuação aparece aqui', 'Izaberi opcije i poeni runde se pojave ovde', 'Pilih pilihan dan mata pusingan ini muncul di sini'],
  '斗地主算法：地主赢，两个农民各输「底分×倍数」，地主赢两份；地主输就反过来。': ['Dou Dizhu: if the landlord wins, each farmer loses base × multiplier and the landlord gets both; if the landlord loses, it is the other way round.', 'Dou Dizhu: se o senhor ganha, cada camponês perde base × multiplicador e o senhor recebe as duas partes; se perde, é o contrário.', 'Dou Dizhu: ako gazda pobedi, svaki seljak gubi osnova × množilac, a gazda dobija oba dela; ako izgubi, obrnuto.', 'Dou Dizhu: jika tuan tanah menang, setiap petani kalah asas × gandaan dan tuan tanah dapat kedua-duanya; jika kalah, sebaliknya.'],
  '谁胡了': ['Who won the hand?', 'Quem bateu?', 'Ko je završio?', 'Siapa menang?'],
  '流局（没人胡）': ['Draw (nobody won)', 'Empate (ninguém bateu)', 'Nerešeno (niko)', 'Seri (tiada)'],
  '怎么胡的': ['How?', 'Como?', 'Kako?', 'Bagaimana?'],
  '自摸': ['Self-drawn', 'Própria compra', 'Sam izvukao', 'Tarik sendiri'],
  '点炮': ['On a discard', 'No descarte', 'Na odbačenu', 'Dari buangan'],
  '谁点的炮': ['Who discarded it?', 'Quem descartou?', 'Ko je odbacio?', 'Siapa buang?'],
  '胡牌分': ['Points for the win', 'Pontos da vitória', 'Poeni za pobedu', 'Mata kemenangan'],
  '流局': ['Draw', 'Empate', 'Nerešeno', 'Seri'],
  '胡': ['won', 'bateu', 'završio', 'menang'],
  '一把有几个人胡，就分开记几次。': ['If several players win in one hand, record each win separately.', 'Se várias pessoas batem na mesma mão, anote cada uma separadamente.', 'Ako više igrača završi u istoj ruci, upiši svakog posebno.', 'Jika beberapa pemain menang dalam satu pusingan, catat setiap satu berasingan.'],
  '麻将算法：自摸，另外三家各付胡牌分；点炮，只有点炮的人付。': ['Mahjong: on a self-drawn win the other three each pay the points; on a discard win only the discarder pays.', 'Mahjong: na própria compra os outros três pagam os pontos; no descarte só quem descartou paga.', 'Mahjong: kad sam izvuče, ostala trojica plaćaju poene; na odbačenu plaća samo onaj ko je odbacio.', 'Mahjong: tarik sendiri, tiga yang lain bayar mata; dari buangan, hanya yang buang bayar.'],
  '甲队': ['Team A', 'Time A', 'Tim A', 'Pasukan A'],
  '乙队': ['Team B', 'Time B', 'Tim B', 'Pasukan B'],
  '队名': ['Team name', 'Nome do time', 'Ime tima', 'Nama pasukan'],
  '打{0}': ['Level {0}', 'Nível {0}', 'Nivo {0}', 'Tahap {0}'],
  '赢了 {0} 场': ['Matches won: {0}', 'Partidas ganhas: {0}', 'Dobijeno mečeva: {0}', 'Perlawanan dimenangi: {0}'],
  '哪队赢了这局': ['Which team won?', 'Qual time ganhou?', 'Koji tim je pobedio?', 'Pasukan mana menang?'],
  '怎么赢的': ['How?', 'Como?', 'Kako?', 'Bagaimana?'],
  '双上（升3级）': ['1st & 2nd (+3)', '1º e 2º (+3)', '1. i 2. (+3)', 'Pertama & kedua (+3)'],
  '头游和三游（升2级）': ['1st & 3rd (+2)', '1º e 3º (+2)', '1. i 3. (+2)', 'Pertama & ketiga (+2)'],
  '头游和末游（升1级）': ['1st & last (+1)', '1º e último (+1)', '1. i poslednji (+1)', 'Pertama & terakhir (+1)'],
  '升{0}级': ['+{0} levels', '+{0} níveis', '+{0} niv.', '+{0} tahap'],
  '过A，赢了这一场！': ['Passed A and won the match!', 'Passou o Ás e ganhou a partida!', 'Prešli A i dobili meč!', 'Lepas A dan menang perlawanan!'],
  '打A没过，第{0}次': ['A not passed, try {0} of 3', 'Ás não passou, tentativa {0} de 3', 'A nije pređen, pokušaj {0} od 3', 'A tidak lepas, cubaan {0} daripada 3'],
  '三次没过，回到2': ['3 misses, back to 2', '3 falhas, volta ao 2', '3 promašaja, nazad na 2', '3 kali gagal, kembali ke 2'],
  '新的一场，两队从2打起': ['New match: both teams start at 2', 'Nova partida: os dois times começam no 2', 'Novi meč: oba tima kreću od 2', 'Perlawanan baru: kedua-dua pasukan mula di 2'],
  '掼蛋算法：赢的队按名次升级；打A时要头游且队友不是末游才算过A，三次没过回到2。按级算账时，每局赢的队每人加升的级数，输的队每人减同样的级数。': ['Guandan: the winning team moves up by finishing places. At A, the team passes only if one of them finishes first and the partner is not last; 3 misses send it back to 2. With a value per level, each winner gains the levels moved up that round and each loser loses the same.', 'Guandan: o time vencedor sobe conforme as posições. No Ás, só passa se um terminar em 1º e o parceiro não for o último; 3 falhas voltam ao 2. Com valor por nível, cada vencedor ganha os níveis subidos na rodada e cada perdedor perde o mesmo.', 'Guandan: pobednički tim napreduje po mestima. Na A, prelazi samo ako je jedan prvi a partner nije poslednji; 3 promašaja vraćaju na 2. Sa vrednošću po nivou, svaki pobednik dobija nivoe runde, a svaki gubitnik gubi isto.', 'Guandan: pasukan yang menang naik ikut kedudukan. Di A, hanya lepas jika seorang tamat pertama dan rakannya bukan terakhir; 3 kali gagal kembali ke 2. Dengan nilai setiap tahap, setiap pemenang dapat tahap yang naik dan setiap yang kalah hilang sama.']
};
function reg() { const I = G.I18N; if (!I || !I.D) return; for (const k in W) { I.D[k] = [W[k][0], W[k][1]]; if (G.I18N_X) { G.I18N_X.sr = G.I18N_X.sr || {}; G.I18N_X.ms = G.I18N_X.ms || {}; G.I18N_X.sr[k] = W[k][2]; G.I18N_X.ms[k] = W[k][3]; } } }
reg();
const T = (...a) => G.I18N.T(...a);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => String(Math.round(n * 100) / 100);
const sgn = n => (n > 0 ? '+' : '') + fmt(n);
const cls = n => n > 0 ? 'up' : n < 0 ? 'dn' : '';
const LV = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

// ---------- 三种游戏的规则 ----------
const K = {
  ddz: {
    n: 3, title: '斗地主记分器', unitLabel: '每分算多少（可不填）', rule: '斗地主算法：地主赢，两个农民各输「底分×倍数」，地主赢两份；地主输就反过来。',
    blank: () => ({ lord: -1, base: 1, bombs: 0, spring: false, win: '' }),
    ok: r => r && r.lord >= 0 && r.lord <= 2 && (r.win === 'lord' || r.win === 'farm') && +r.base > 0,
    mult: r => Math.pow(2, Math.min(20, r.bombs | 0)) * (r.spring ? 2 : 1),
    deltas(r) { const x = (+r.base) * this.mult(r), o = [0, 0, 0]; for (let i = 0; i < 3; i++) o[i] = i === r.lord ? (r.win === 'lord' ? 2 * x : -2 * x) : (r.win === 'lord' ? -x : x); return o; },
    desc: (r, pn) => `${T('地主')} ${esc(pn(r.lord))} · ${T('底分')} ${fmt(+r.base)}${r.bombs ? ` · ${T('炸弹')}×${r.bombs}` : ''}${r.spring ? ` · ${T('春天')}` : ''} · ${r.win === 'lord' ? T('地主赢') : T('农民赢')}`
  },
  mj: {
    n: 4, title: '麻将记分器', unitLabel: '每分算多少（可不填）', rule: '麻将算法：自摸，另外三家各付胡牌分；点炮，只有点炮的人付。',
    blank: () => ({ win: -2, how: 'zimo', from: -1, pts: 1 }),
    ok: r => r && (r.win === -1 || (r.win >= 0 && r.win <= 3 && +r.pts > 0 && (r.how === 'zimo' || (r.how === 'pao' && r.from >= 0 && r.from <= 3 && r.from !== r.win)))),
    deltas(r) { const o = [0, 0, 0, 0]; if (r.win < 0) return o; const x = +r.pts; if (r.how === 'zimo') { for (let i = 0; i < 4; i++) o[i] = i === r.win ? 3 * x : -x; } else { o[r.win] = x; o[r.from] = -x; } return o; },
    desc: (r, pn) => r.win < 0 ? T('流局') : `${esc(pn(r.win))} ${T('胡')} · ${r.how === 'zimo' ? T('自摸') : T('点炮') + ' ' + esc(pn(r.from))} · ${fmt(+r.pts)}`
  },
  gd: {
    n: 2, title: '掼蛋记分器', unitLabel: '每级算多少（可不填）', rule: '掼蛋算法：赢的队按名次升级；打A时要头游且队友不是末游才算过A，三次没过回到2。按级算账时，每局赢的队每人加升的级数，输的队每人减同样的级数。',
    blank: () => ({ win: -1, up: 0 }),
    ok: r => r && (r.win === 0 || r.win === 1) && [1, 2, 3].includes(r.up),
    // 按顺序重放每一局，算出两队现在打几、赢了几场、每局发生了什么
    replay(rounds) {
      const s = { lv: [0, 0], cur: -1, tries: [0, 0], matches: [0, 0], notes: [], net: [0, 0] };
      rounds.forEach(r => {
        const w = r.win, l = 1 - w; let note = T('升{0}级', r.up);
        s.net[w] += r.up; s.net[l] -= r.up;
        // 这局打的是上一局赢家的级
        const playA = s.cur >= 0 && s.lv[s.cur] === 12;
        if (playA && s.cur === w && r.up >= 2) { s.matches[w]++; note = T('过A，赢了这一场！') + ' ' + T('新的一场，两队从2打起'); s.lv = [0, 0]; s.tries = [0, 0]; s.cur = -1; s.notes.push(note); return; }
        if (playA) { const a = s.cur; s.tries[a]++; if (s.tries[a] >= 3) { s.lv[a] = 0; s.tries[a] = 0; note += ' · ' + T('三次没过，回到2'); } else note += ' · ' + T('打A没过，第{0}次', s.tries[a]); }
        if (!(playA && s.cur === w)) s.lv[w] = Math.min(12, s.lv[w] + r.up);
        s.cur = w; s.notes.push(note);
      });
      return s;
    },
    deltas: r => r.win === 0 ? [r.up, -r.up] : [-r.up, r.up],
    desc: (r, pn) => `${esc(pn(r.win))} · ${r.up === 3 ? T('双上（升3级）') : r.up === 2 ? T('头游和三游（升2级）') : T('头游和末游（升1级）')}`
  }
};
const st = { kind: 'ddz', d: null, f: null, edit: -1 };
const key = () => 'tally_' + st.kind;
function load() {
  const k = K[st.kind]; let d = null; try { d = JSON.parse(localStorage.getItem(key())); } catch (e) { }
  if (!d || !Array.isArray(d.names) || d.names.length !== k.n || !Array.isArray(d.rounds)) d = { names: Array(k.n).fill(''), rounds: [], unit: 0 };
  d.rounds = d.rounds.filter(k.ok); return d;
}
function save() { try { localStorage.setItem(key(), JSON.stringify(st.d)); } catch (e) { } }
function open(kind) { st.kind = K[kind] ? kind : 'ddz'; st.d = load(); st.f = K[st.kind].blank(); st.edit = -1; }
function pn(i) { const n = (st.d.names[i] || '').trim(); if (n) return n; return st.kind === 'gd' ? T(i ? '乙队' : '甲队') : T('玩家{0}', i + 1); }
function totals() { const k = K[st.kind], t = Array(k.n).fill(0); st.d.rounds.forEach(r => k.deltas(r).forEach((v, i) => { t[i] += v; })); return t; }
const seg = (a, v, on, label, extra) => `<button data-a="${a}" data-v="${v}" class="${on ? '' : 'ghost'}" ${extra || ''}>${label}</button>`;

function formHTML() {
  const f = st.f, k = K[st.kind], n = k.n, ix = [...Array(n).keys()];
  if (st.kind === 'ddz') return `
    <div class="tyl">${T('谁是地主')}</div><div class="row">${ix.map(i => seg('tyf', 'lord:' + i, f.lord === i, esc(pn(i)))).join('')}</div>
    <div class="tyl">${T('底分')}</div><div class="row">${[1, 2, 3].map(v => seg('tyf', 'base:' + v, +f.base === v, v)).join('')}<input data-ty="base" inputmode="decimal" maxlength="5" placeholder="${esc(T('其他'))}" value="${[1, 2, 3].includes(+f.base) ? '' : esc(f.base)}" style="flex:0 0 74px"></div>
    <div class="tyl">${T('炸弹和王炸一共几个（每个翻一倍）')}</div>
    <div class="row" style="align-items:center"><button data-a="tyf" data-v="bombs:-1" class="ghost" style="flex:0 0 56px">−</button><div class="tyb">${f.bombs | 0}</div><button data-a="tyf" data-v="bombs:+1" class="ghost" style="flex:0 0 56px">＋</button></div>
    <label class="chk"><input type="checkbox" data-ty="spring" ${f.spring ? 'checked' : ''}> ${T('春天或反春（再翻一倍）')}</label>
    <div class="tyl">${T('谁赢了')}</div><div class="row">${seg('tyf', 'win:lord', f.win === 'lord', T('地主赢'))}${seg('tyf', 'win:farm', f.win === 'farm', T('农民赢'))}</div>`;
  if (st.kind === 'mj') return `
    <div class="tyl">${T('谁胡了')}</div><div class="row tywrap">${ix.map(i => seg('tyf', 'win:' + i, f.win === i, esc(pn(i)))).join('')}</div>
    <div class="row" style="margin-top:8px">${seg('tyf', 'win:-1', f.win === -1, T('流局（没人胡）'))}</div>
    ${f.win >= 0 ? `<div class="tyl">${T('怎么胡的')}</div><div class="row">${seg('tyf', 'how:zimo', f.how === 'zimo', T('自摸'))}${seg('tyf', 'how:pao', f.how === 'pao', T('点炮'))}</div>
    ${f.how === 'pao' ? `<div class="tyl">${T('谁点的炮')}</div><div class="row tywrap">${ix.filter(i => i !== f.win).map(i => seg('tyf', 'from:' + i, f.from === i, esc(pn(i)))).join('')}</div>` : ''}
    <div class="tyl">${T('胡牌分')}</div><div class="row">${[1, 2, 4, 8].map(v => seg('tyf', 'pts:' + v, +f.pts === v, v)).join('')}<input data-ty="pts" inputmode="decimal" maxlength="5" placeholder="${esc(T('其他'))}" value="${[1, 2, 4, 8].includes(+f.pts) ? '' : esc(f.pts)}" style="flex:0 0 74px"></div>` : ''}
    <div class="note">${T('一把有几个人胡，就分开记几次。')}</div>`;
  return `
    <div class="tyl">${T('哪队赢了这局')}</div><div class="row">${[0, 1].map(i => seg('tyf', 'win:' + i, f.win === i, esc(pn(i)))).join('')}</div>
    <div class="tyl">${T('怎么赢的')}</div><div class="tycol">${[3, 2, 1].map(v => seg('tyf', 'up:' + v, f.up === v, T(v === 3 ? '双上（升3级）' : v === 2 ? '头游和三游（升2级）' : '头游和末游（升1级）'))).join('')}</div>`;
}
function html() {
  const d = st.d, f = st.f, k = K[st.kind], t = totals(), unit = +d.unit || 0, ix = [...Array(k.n).keys()];
  const prev = k.ok(f) ? k.deltas(f) : null;
  const gs = st.kind === 'gd' ? k.replay(d.rounds) : null;
  const top = ix.map(i => `<div class="typ1"><input data-ty="name" data-i="${i}" maxlength="8" placeholder="${esc(st.kind === 'gd' ? T(i ? '乙队' : '甲队') : T('玩家{0}', i + 1))}" value="${esc(d.names[i])}">
     ${gs ? `<div class="tylv">${T('打{0}', LV[gs.lv[i]])}</div><div class="tym">${T('赢了 {0} 场', gs.matches[i])}</div>` : ''}
     <div class="tyt ${cls(t[i])}">${sgn(t[i])}</div>${unit ? `<div class="tym">${T('折合')} ${sgn(t[i] * unit)}</div>` : ''}</div>`).join('');
  const rounds = d.rounds.map((r, i) => ({ r, i })).reverse();
  const preview = prev ? `${st.kind === 'ddz' ? T('这局 {0} 倍', k.mult(f)) + '：' : ''}${ix.map(i => `${esc(pn(i))} <b class="${cls(prev[i])}">${sgn(prev[i])}</b>`).join(' · ')}` : T('选好了这里会算出这局的分');
  return `<div class="home tally">
   <div class="row" style="margin-bottom:6px"><button data-a="tyback" class="ghost" style="flex:0 0 auto">← ${T('返回')}</button></div>
   <div class="logo" style="font-size:28px;letter-spacing:2px">${T(k.title)}</div><div class="sub">${T('和朋友真人打牌时用，每局点几下，自动算分')}</div>
   <div class="box"><h3>${T(st.kind === 'gd' ? '两队' : '玩家')}</h3><div class="typ n${k.n}">${top}</div><div class="note">${T('已记 {0} 局', d.rounds.length)}</div></div>
   <div class="box hl"><h3>${st.edit >= 0 ? T('修改第{0}局', st.edit + 1) : T('记第{0}局', d.rounds.length + 1)}</h3>${formHTML()}
    <div class="typrev">${preview}</div>
    <div class="row" style="margin-top:10px">${st.edit >= 0 ? `<button data-a="tycancel" class="ghost">${T('取消')}</button>` : ''}<button data-a="tyadd" ${prev ? '' : 'disabled'}>${st.edit >= 0 ? T('保存修改') : T('记下这一局')}</button></div></div>
   ${rounds.length ? `<div class="box"><h3>${T('每局记录')}</h3>
    <div class="row" style="margin-bottom:8px"><button data-a="tyundo" class="ghost">${T('撤销上一局')}</button></div>
    ${rounds.map(({ r, i }) => { const dl = k.deltas(r); return `<div class="tyr"><div><b>${T('第{0}局', i + 1)}</b> · ${k.desc(r, pn)}</div>
      ${gs ? `<div class="tym">${esc(gs.notes[i])}</div>` : `<div>${ix.map(j => `${esc(pn(j))} <b class="${cls(dl[j])}">${sgn(dl[j])}</b>`).join(' · ')}</div>`}
      <div class="tyr3"><a href="#" data-a="tyedit" data-v="${i}">${T('修改')}</a><a href="#" data-a="tydel" data-v="${i}">${T('删除')}</a></div></div>`; }).join('')}</div>` : ''}
   <div class="box"><h3>💰 ${T(k.unitLabel)}</h3><input data-ty="unit" inputmode="decimal" maxlength="7" placeholder="0" value="${unit || ''}">
    <div class="note">${T('只算账，不收钱、不转钱。记录只存在这台手机上。')}</div><div class="note">${T(k.rule)}</div>
    ${d.rounds.length ? `<button data-a="tyreset" class="red" style="width:100%;margin-top:10px">${T('全部清零，重新开始')}</button>` : ''}</div>
  </div>`;
}
function num(v, max) { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) && n > 0 ? Math.min(n, max) : 0; }
// 点击：返回 true 要重画
function click(a, v) {
  const d = st.d, k = K[st.kind];
  switch (a) {
    case 'tyf': {
      const [f, x] = String(v).split(':'), F = st.f;
      if (f === 'bombs') F.bombs = Math.max(0, Math.min(20, (F.bombs | 0) + +x));
      else if (f === 'win' || f === 'how') { F[f] = /^-?\d+$/.test(x) ? +x : x; if (st.kind === 'mj' && F.from === F.win) F.from = -1; }
      else F[f] = +x;
      return true;
    }
    case 'tyadd': {
      if (!k.ok(st.f)) return false;
      const r = JSON.parse(JSON.stringify(st.f));
      if (st.kind === 'mj' && r.how === 'zimo') r.from = -1;
      if (st.edit >= 0 && st.edit < d.rounds.length) d.rounds[st.edit] = r; else d.rounds.push(r);
      const keep = st.kind === 'ddz' ? { base: r.base } : st.kind === 'mj' ? { pts: r.pts } : {};
      st.edit = -1; st.f = Object.assign(k.blank(), keep); save(); return true;
    }
    case 'tycancel': st.edit = -1; st.f = k.blank(); return true;
    case 'tyundo': if (d.rounds.length && confirm(T('撤销第{0}局吗？', d.rounds.length))) { d.rounds.pop(); if (st.edit >= d.rounds.length) { st.edit = -1; st.f = k.blank(); } save(); } return true;
    case 'tyedit': { const i = +v; if (!d.rounds[i]) return false; st.edit = i; st.f = JSON.parse(JSON.stringify(d.rounds[i])); try { G.scrollTo(0, 0); } catch (e) { } return true; }
    case 'tydel': { const i = +v; if (d.rounds[i] && confirm(T('删除第{0}局吗？', i + 1))) { d.rounds.splice(i, 1); if (st.edit === i) { st.edit = -1; st.f = k.blank(); } else if (st.edit > i) st.edit--; save(); } return true; }
    case 'tyreset': if (confirm(T('全部清零吗？每局记录都会删掉。'))) { d.rounds = []; st.edit = -1; st.f = k.blank(); save(); } return true;
  }
  return false;
}
function input(el) {
  const d = st.d, f = st.f, t = el.dataset.ty;
  if (t === 'name') { d.names[+el.dataset.i] = Array.from(el.value).slice(0, 8).join(''); save(); return 'soft'; }
  if (t === 'base' || t === 'pts') { const n = num(el.value, 1e4); if (n) f[t] = n; return 'soft'; }
  if (t === 'spring') { f.spring = el.checked; return 'full'; }
  if (t === 'unit') { d.unit = num(el.value, 1e6); save(); return 'full'; }
  return '';
}
// 挂到页面上：host.isOpen() 说明现在显示的是记分器；host.render() 重画；host.back() 回首页
let host = null;
function mount(h) {
  host = h;
  document.addEventListener('click', e => {
    if (!host || !host.isOpen()) return;
    const b = e.target.closest('[data-a]'); if (!b || !/^ty/.test(b.dataset.a)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (b.dataset.a === 'tyback') { host.back(); return; }
    if (click(b.dataset.a, b.dataset.v)) host.render();
  }, true);
  const onIn = full => e => {
    if (!host || !host.isOpen()) return;
    const el = e.target; if (!el || !el.dataset || !el.dataset.ty) return;
    const r = input(el);
    // 打字时不重画（会丢光标），改完离开输入框再重画
    if (r === 'full' || (full && r === 'soft')) host.render();
    else if (r === 'soft') { const box = document.querySelector('.typrev'); if (box) { const k = K[st.kind]; const p = k.ok(st.f) ? k.deltas(st.f) : null; if (p) box.innerHTML = [...Array(k.n).keys()].map(i => `${esc(pn(i))} <b class="${cls(p[i])}">${sgn(p[i])}</b>`).join(' · '); } }
  };
  document.addEventListener('input', onIn(false), true);
  document.addEventListener('change', onIn(true), true);
}
// 首页上的入口按钮
function entryHTML(kind) { return `<button data-a="tyopen" data-k="${kind}" class="tybtn"><span>📝 ${T(K[kind].title)}</span><small>${T('和朋友真人打牌时用，每局点几下，自动算分')}</small></button>`; }
G.Tally = { open, html, mount, entryHTML, K, st, click, input, _pn: pn };
})(window);
