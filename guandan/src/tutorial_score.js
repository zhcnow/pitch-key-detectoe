// 教程最后一页：记分算钱；另加几条界面文字
(function (G) {
'use strict';
const PAGE = {
  zh: { t: '最后一步：怎么记分算钱', p: [
    '朋友之间打掼蛋，常按级数算输赢。打牌时点右上角「💰 记分」，App 帮你算。单机、联网、蓝牙、热点都能用。',
    '按局算：每局赢的一队，每人加上这局升的级数；输的一队，每人减同样的级数。比如双上升3级：赢方每人 +3，输方每人 −3。',
    '按整场算：有一队过A时才算一次，按两队级数差算。比如过A时对方在8，差6级：赢方每人 +6，输方每人 −6。',
    '过A另加：可以约定过A的一队再多算几级，比如另加2级。',
    '每级算多少：填一个数，App 就把级数换算成钱，再算出「谁该给谁」多少。不填就只记级数。',
    'App 只算账，不收钱、不转钱。分享出去的战绩图只写级数，不写钱。'] },
  en: { t: 'Last step: keeping score', p: [
    'Friends often keep score by levels. During a game, tap "💰 Score" at the top right and the app does the math. It works in practice, online, Bluetooth and hotspot games.',
    'By round: after each round, every player on the winning team gets + the levels their team went up, and every player on the losing team gets the same number as −. For example, both partners finish first (up 3): winners +3 each, losers −3 each.',
    'By match: counted once, when a team passes A, using the gap between the two teams\' levels. For example, the other team is on 8 when you pass A, a gap of 6: winners +6 each, losers −6 each.',
    'Bonus for passing A: you can agree that the team that passes A gets a few extra levels, say 2.',
    'Value per level: enter a number and the app turns levels into an amount and shows who owes whom. Leave it empty to count levels only.',
    'The app only does the math. It takes no money and moves no money. The shared result picture shows levels only, never amounts.'] },
  pt: { t: 'Último passo: o placar', p: [
    'Entre amigos é comum contar o placar por níveis. Durante o jogo, toque em "💰 Placar" no canto superior direito e o app faz a conta. Funciona no treino, online, Bluetooth e hotspot.',
    'Por rodada: a cada rodada, cada jogador do time vencedor ganha + os níveis que o time subiu, e cada jogador do time perdedor fica com o mesmo número em −. Exemplo: os dois parceiros saem primeiro (sobe 3): vencedores +3 cada, perdedores −3 cada.',
    'Por partida: conta uma vez só, quando um time passa do Ás, pela diferença de níveis entre os times. Exemplo: o outro time está no 8 quando vocês passam do Ás, diferença de 6: vencedores +6 cada, perdedores −6 cada.',
    'Bônus por passar do Ás: vocês podem combinar que quem passa do Ás ganha alguns níveis a mais, por exemplo 2.',
    'Valor por nível: digite um número e o app converte níveis em valor e mostra quem deve a quem. Deixe vazio para contar só os níveis.',
    'O app só faz a conta. Não cobra nem transfere dinheiro. A imagem compartilhada mostra só os níveis, nunca valores.'] },
  sr: { t: 'Poslednji korak: bodovanje', p: [
    'Prijatelji često broje bodove po nivoima. Tokom igre dodirni „💰 Bodovi“ gore desno i aplikacija sve izračuna. Radi u vežbi, onlajn, preko Bluetooth-a i hotspota.',
    'Po rundi: posle svake runde, svaki igrač pobedničkog tima dobija + onoliko nivoa koliko je tim napredovao, a svaki igrač tima koji je izgubio isto toliko sa −. Primer: oba partnera završe prva (napredak 3): pobednici po +3, ostali po −3.',
    'Po meču: računa se jednom, kad neki tim pređe A, po razlici nivoa između timova. Primer: drugi tim je na 8 kad vi pređete A, razlika je 6: pobednici po +6, ostali po −6.',
    'Bonus za prelazak A: možete da se dogovorite da tim koji pređe A dobije još nekoliko nivoa, npr. 2.',
    'Vrednost po nivou: upiši broj i aplikacija pretvori nivoe u iznos i pokaže ko kome duguje. Ostavi prazno da se broje samo nivoi.',
    'Aplikacija samo računa. Ne naplaćuje i ne prenosi novac. Slika rezultata za deljenje pokazuje samo nivoe, nikad iznose.'] },
  ms: { t: 'Langkah terakhir: kira mata', p: [
    'Kawan-kawan selalu kira mata ikut tahap. Semasa bermain, tekan "💰 Mata" di atas kanan dan aplikasi akan mengira. Boleh dalam mod latihan, dalam talian, Bluetooth dan hotspot.',
    'Ikut pusingan: selepas setiap pusingan, setiap pemain pasukan menang dapat + tahap yang pasukan naik, dan setiap pemain pasukan kalah dapat nombor yang sama dalam −. Contoh: kedua-dua rakan tamat dahulu (naik 3): pemenang +3 seorang, yang kalah −3 seorang.',
    'Ikut perlawanan: dikira sekali sahaja, apabila satu pasukan melepasi A, ikut beza tahap dua pasukan. Contoh: pasukan lawan di 8 ketika anda melepasi A, beza 6: pemenang +6 seorang, yang kalah −6 seorang.',
    'Bonus melepasi A: anda boleh setuju pasukan yang melepasi A dapat beberapa tahap tambahan, contohnya 2.',
    'Nilai setiap tahap: isi satu nombor dan aplikasi tukar tahap kepada jumlah serta tunjuk siapa perlu bayar siapa. Biarkan kosong untuk kira tahap sahaja.',
    'Aplikasi hanya mengira. Ia tidak ambil atau pindah wang. Gambar keputusan yang dikongsi hanya tunjuk tahap, bukan jumlah.'] }
};
for (const l in PAGE) {
  const a = G.GD_TUT && G.GD_TUT[l]; if (!a) continue;
  a.forEach(p => { delete p.last; });
  a.push(Object.assign({ last: true }, PAGE[l]));
}
const W = {
  '记分': ['Score', 'Placar', 'Bodovi', 'Mata'],
  '改记分规则': ['Change scoring rules', 'Mudar regras do placar', 'Promeni pravila bodovanja', 'Tukar peraturan mata'],
  '改了以后，从下一局开始按新规则记；每级的数改了马上重算。': ['A new rule counts from the next round. A new value per level applies right away.', 'A regra nova vale a partir da próxima rodada. Um novo valor por nível vale na hora.', 'Novo pravilo važi od sledeće runde. Nova vrednost po nivou važi odmah.', 'Peraturan baru dikira mulai pusingan seterusnya. Nilai baru setiap tahap terus digunakan.'],
  '单机、联网、蓝牙、热点都能记分：打牌时点右上角「💰 记分」，填每级算多少，App 会算出谁该给谁多少。只算账，不收钱、不转钱。规则在新手教程最后一页。': [
    'Works in every mode: practice, online, Bluetooth and hotspot. During a game, tap "💰 Score" at the top right and enter a value per level. The app works out who owes whom. It only does the math: no money is taken or moved. The rules are on the last page of the tutorial.',
    'Funciona em todos os modos: treino, online, Bluetooth e hotspot. Durante o jogo, toque em "💰 Placar" no canto superior direito e digite o valor por nível. O app calcula quem deve a quem. Só faz a conta: não cobra nem transfere dinheiro. As regras estão na última página do tutorial.',
    'Radi u svim načinima: vežba, onlajn, Bluetooth i hotspot. Tokom igre dodirni „💰 Bodovi“ gore desno i upiši vrednost po nivou. Aplikacija izračuna ko kome duguje. Samo računa: ne naplaćuje i ne prenosi novac. Pravila su na poslednjoj strani uputstva.',
    'Boleh dalam semua mod: latihan, dalam talian, Bluetooth dan hotspot. Semasa bermain, tekan "💰 Mata" di atas kanan dan isi nilai setiap tahap. Aplikasi kira siapa perlu bayar siapa. Ia hanya mengira: tiada wang diambil atau dipindah. Peraturannya di halaman terakhir tutorial.']
};
for (const k in W) {
  G.I18N.D[k] = [W[k][0], W[k][1]];
  if (G.I18N_X) { G.I18N_X.sr[k] = W[k][2]; G.I18N_X.ms[k] = W[k][3]; }
}
})(window);
