// 斗地主的界面文字（中文为键 → [English, Português, Srpski, Melayu]）
(function (G) {
'use strict';
const W = {
  '{0}当了地主': ['{0} is the landlord', '{0} é o senhor', '{0} je gazda', '{0} jadi tuan tanah'],
  '三人一副牌 · 一个地主对两个农民': ['3 players · 1 deck · 1 landlord vs 2 farmers', '3 jogadores · 1 baralho · 1 senhor contra 2 camponeses', '3 igrača · 1 špil · 1 gazda protiv 2 seljaka', '3 pemain · 1 dek · 1 tuan tanah lawan 2 petani'],
  '三带一': ['Trio + 1', 'Trinca + 1', 'Triling + 1', 'Tiga + 1'],
  '三带二': ['Trio + pair', 'Trinca + par', 'Triling + par', 'Tiga + pasangan'],
  '不叫': ['No bid', 'Não pedir', 'Ne licitiram', 'Tidak bida'],
  '不抢': ['Don\'t rob', 'Não roubar', 'Ne otimam', 'Tidak rampas'],
  '叫地主': ['Bid landlord', 'Pedir senhor', 'Licitiraj', 'Bida tuan tanah'],
  '抢地主': ['Rob landlord', 'Roubar', 'Otmi gazdu', 'Rampas'],
  '从零学会斗地主，几分钟就能上手': ['Learn Dou Dizhu from zero in a few minutes', 'Aprenda Dou Dizhu do zero em poucos minutos', 'Nauči Dou Dizhu od nule za par minuta', 'Belajar Dou Dizhu dari kosong dalam beberapa minit'],
  '你': ['You', 'Você', 'Ti', 'Anda'],
  '你是地主，先出牌': ['You are the landlord. You play first.', 'Você é o senhor. Você começa.', 'Ti si gazda. Igraš prvi.', 'Anda tuan tanah. Anda main dahulu.'],
  '你赢了！': ['You won!', 'Você ganhou!', 'Pobedio si!', 'Anda menang!'],
  '你输了': ['You lost', 'Você perdeu', 'Izgubio si', 'Anda kalah'],
  '倍数': ['Multiplier', 'Multiplicador', 'Množilac', 'Gandaan'],
  '先点手里的牌选中': ['Tap cards in your hand to select them first', 'Toque nas cartas da mão para escolher', 'Prvo dodirni karte u ruci', 'Tekan kad di tangan untuk pilih dahulu'],
  '再来一局': ['Play again', 'Jogar de novo', 'Igraj ponovo', 'Main lagi'],
  '农民': ['Farmer', 'Camponês', 'Seljak', 'Petani'],
  '农民赢了': ['The farmers win', 'Os camponeses ganharam', 'Seljaci su pobedili', 'Petani menang'],
  '剩下的牌': ['Cards left', 'Cartas que sobraram', 'Preostale karte', 'Baki kad'],
  '压不过上家': ['That doesn\'t beat the last play', 'Não ganha da última jogada', 'To ne pobeđuje poslednje bacanje', 'Itu tidak mengalahkan main terakhir'],
  '反春！倍数翻倍': ['Reverse spring! Multiplier doubled', 'Primavera reversa! Multiplicador em dobro', 'Obrnuto proleće! Množilac duplo', 'Musim bunga terbalik! Gandaan digandakan'],
  '和两个电脑打': ['Play with 2 computer players', 'Jogar com 2 robôs', 'Igraj sa 2 bota', 'Main dengan 2 bot'],
  '四带两对': ['Four + 2 pairs', 'Quadra + 2 pares', 'Četiri + 2 para', 'Empat + 2 pasangan'],
  '四带二': ['Four + 2', 'Quadra + 2', 'Četiri + 2', 'Empat + 2'],
  '回首页': ['Home', 'Início', 'Početna', 'Laman utama'],
  '地主': ['Landlord', 'Senhor', 'Gazda', 'Tuan tanah'],
  '地主赢了': ['The landlord wins', 'O senhor ganhou', 'Gazda je pobedio', 'Tuan tanah menang'],
  '底牌': ['Kitty (3 cards)', 'Monte (3 cartas)', 'Talon (3 karte)', 'Kad bawah (3 kad)'],
  '总分': ['Total', 'Total', 'Ukupno', 'Jumlah'],
  '我的积分': ['My points', 'Meus pontos', 'Moji poeni', 'Mata saya'],
  '把积分清零吗？': ['Reset the points?', 'Zerar os pontos?', 'Poništi poene?', 'Set semula mata?'],
  '斗地主 · 好友局': ['Dou Dizhu · Friends', 'Dou Dizhu · Amigos', 'Dou Dizhu · Prijatelji', 'Dou Dizhu · Kawan'],
  '春天！倍数翻倍': ['Spring! Multiplier doubled', 'Primavera! Multiplicador em dobro', 'Proleće! Množilac duplo', 'Musim bunga! Gandaan digandakan'],
  '本局得分': ['This game', 'Nesta partida', 'Ova partija', 'Permainan ini'],
  '没人叫地主，重新发牌': ['Nobody bid. Dealing again.', 'Ninguém pediu. Dando de novo.', 'Niko nije licitirao. Novo deljenje.', 'Tiada siapa bida. Bahagi semula.'],
  '没有能压过的牌，点「不出」': ['Nothing in your hand beats it. Tap "Pass".', 'Nada na sua mão ganha. Toque em "Passo".', 'Ništa u ruci to ne pobeđuje. Dodirni „Dalje“.', 'Tiada kad yang boleh kalahkan. Tekan "Pas".'],
  '王炸': ['Rocket (2 jokers)', 'Foguete (2 curingas)', 'Raketa (2 džokera)', 'Roket (2 joker)'],
  '等{0}…': ['Waiting for {0}…', 'Esperando {0}…', 'Čeka se {0}…', 'Menunggu {0}…'],
  '继续': ['Continue', 'Continuar', 'Nastavi', 'Teruskan'],
  '联网对战和蓝牙对战会在下一版加上。': ['Online and Bluetooth play will come in a later version.', 'Jogo online e por Bluetooth virão numa próxima versão.', 'Onlajn i Bluetooth igra stižu u sledećoj verziji.', 'Main dalam talian dan Bluetooth akan datang dalam versi seterusnya.'],
  '这手牌不能这样出': ['These cards don\'t make a valid play', 'Essas cartas não formam uma jogada válida', 'Ove karte nisu ispravna kombinacija', 'Kad ini bukan kombinasi yang sah'],
  '连对': ['Pairs in a row', 'Pares seguidos', 'Parovi u nizu', 'Pasangan berturut'],
  '重新发牌': ['Deal again', 'Dar de novo', 'Podeli ponovo', 'Bahagi semula'],
  '飞机': ['Airplane', 'Avião', 'Avion', 'Kapal terbang'],
  '飞机带单': ['Airplane + singles', 'Avião + avulsas', 'Avion + pojedinačne', 'Kapal terbang + tunggal'],
  '飞机带对': ['Airplane + pairs', 'Avião + pares', 'Avion + parovi', 'Kapal terbang + pasangan'],
  '每分算多少': ['Value per point', 'Valor por ponto', 'Vrednost po poenu', 'Nilai setiap mata'],
  '只记分，不收钱、不转钱。算分规则在新手教程最后一页。': ['Scores only: no money is taken or moved. The scoring rules are on the last page of the tutorial.', 'Só marca pontos: não cobra nem transfere dinheiro. As regras do placar estão na última página do tutorial.', 'Samo poeni: ne naplaćuje i ne prenosi novac. Pravila bodovanja su na poslednjoj strani uputstva.', 'Mata sahaja: tiada wang diambil atau dipindah. Peraturan mata di halaman terakhir tutorial.'],
  '折合': ['Amount', 'Valor', 'Iznos', 'Jumlah wang']
};
for (const k in W) {
  G.I18N.D[k] = [W[k][0], W[k][1]];
  if (G.I18N_X) { G.I18N_X.sr[k] = W[k][2]; G.I18N_X.ms[k] = W[k][3]; }
}
})(window);
