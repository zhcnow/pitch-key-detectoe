// 新手教程和规则说明（中文、English、Português）
(function (G) {
'use strict';
const TUT = {
 "zh": [
  {
   "t": "掼蛋是什么",
   "p": [
    "掼蛋是4个人玩的牌。坐对面的两个人是队友，一起对付另外两个人。",
    "用两副牌（带大小王），每人27张。谁先把手里的牌出完，谁就是「头游」。",
    "你的目标：让自己这队的人先出完牌。赢一局就「升级」，从2开始升，谁先打过A，谁赢整场。"
   ]
  },
  {
   "t": "牌的大小",
   "p": [
    "从小到大：2、3、4…10、J、Q、K、A，然后是级牌，再是小王、大王。",
    "级牌：这一局打几，几就是级牌。比如打5，所有的5都比A大。屏幕左上角会写这一局打几。",
    "花色不分大小，只有同花顺才看花色。"
   ],
   "ex": [
    {
     "c": "S3 S9 SK SA C5 SJ BJ",
     "lv": 5,
     "cap": "打5时：3 < 9 < K < A < 5（级牌）< 小王 < 大王"
    }
   ]
  },
  {
   "t": "基本牌型",
   "p": [
    "单张、对子、三张、三带二（三张一样的带一对）。三带二只比三张那部分的大小。"
   ],
   "ex": [
    {
     "c": "S9",
     "lv": 2,
     "cap": "单张"
    },
    {
     "c": "S9 D9",
     "lv": 2,
     "cap": "对子"
    },
    {
     "c": "S9 D9 C9",
     "lv": 2,
     "cap": "三张"
    },
    {
     "c": "S9 D9 C9 S4 H4",
     "lv": 2,
     "cap": "三带二"
    }
   ]
  },
  {
   "t": "连着的牌",
   "p": [
    "顺子：正好5张连着的牌。A可以当最小（A2345），也可以当最大（10JQKA），但不能绕过去（如KA234不行）。",
    "三连对：3个连着的对子。钢板：2个连着的三张。",
    "在连牌里，级牌按它本来的位置算。"
   ],
   "ex": [
    {
     "c": "S3 D4 C5 S6 H7",
     "lv": 2,
     "cap": "顺子 34567"
    },
    {
     "c": "S3 D3 C4 S4 D5 C5",
     "lv": 2,
     "cap": "三连对 334455"
    },
    {
     "c": "S7 D7 C7 S8 D8 C8",
     "lv": 2,
     "cap": "钢板 777888"
    }
   ]
  },
  {
   "t": "炸弹",
   "p": [
    "4张或更多一样的牌就是炸弹，能管任何普通牌型。",
    "炸弹之间：张数多的大，张数一样比点数。",
    "顺序：4张炸 < 5张炸 < 同花顺 < 6张炸 < 7张炸 < 8张炸… < 天王炸（4个王，最大）。"
   ],
   "ex": [
    {
     "c": "S8 D8 C8 H8",
     "lv": 2,
     "cap": "4张炸"
    },
    {
     "c": "S6 S7 S8 S9 S10",
     "lv": 2,
     "cap": "同花顺（同一花色的顺子），也算炸弹"
    },
    {
     "c": "SJ SJ BJ BJ",
     "lv": 2,
     "cap": "天王炸，谁都管不了"
    }
   ]
  },
  {
   "t": "逢人配（万能牌）",
   "p": [
    "红桃的级牌叫「逢人配」，牌的左下角有个「配」字，底色是浅红色。",
    "它能当大小王以外的任何一张牌，帮你凑对子、顺子、炸弹。每局一共有2张。"
   ],
   "ex": [
    {
     "c": "H5 D8",
     "lv": 5,
     "cap": "打5时：红桃5 + 8 = 一对8"
    },
    {
     "c": "S7 C7 D7 H5",
     "lv": 5,
     "cap": "三张7 + 红桃5 = 4张7的炸弹"
    }
   ]
  },
  {
   "t": "怎么出牌",
   "p": [
    "一轮开始，先出的人随便出一种牌型。",
    "下一个人（逆时针，也就是你右手边的人）要出同样牌型、同样张数、更大的牌，或者出炸弹。不想出或出不了，就点「不出」。",
    "其他人都不出时，最后出牌的人重新随便出。",
    "有人出完牌后，如果其他人都不要，由他的队友接着出，这叫「接风」。"
   ],
   "ex": [
    {
     "c": "S9 D9",
     "lv": 2,
     "cap": "别人出一对9"
    },
    {
     "c": "CJ DJ",
     "lv": 2,
     "cap": "你可以出一对J管上；单张、三张都不行"
    }
   ]
  },
  {
   "t": "一局怎么算",
   "p": [
    "第一个出完的叫头游，然后是二游、三游、末游。",
    "头游那队赢这一局。队友是二游升3级（叫「双上」），三游升2级，末游升1级。",
    "两队各记各的级数，屏幕顶上写着「我方」和「对方」各是几。下一局打赢的那一队的级数，比如从2升3级，下一局就打5。",
    "打到A时，要拿头游并且队友不是末游，才算赢整场。",
    "打A时，如果对方拿了头游，也算一次没过。连续三次没过，回到2重新打。"
   ]
  },
  {
   "t": "进贡和还贡",
   "p": [
    "新一局发完牌后，上一局的末游要把最大的一张牌（逢人配除外）送给头游，叫「进贡」。",
    "头游再还他一张10或以下的牌，叫「还贡」。",
    "上一局输的两个人是三游和末游时（对方双上），两个人都要进贡：大的那张给头游，小的给二游；一样大时，坐在头游下家（紧接着头游出牌的人）的那位给头游。进贡的人手里有两个大王，可以「抗贡」，不用进贡。",
    "软件会自动进贡（屏幕上会写你给了哪张、收回哪张）。你是头游时，选一张牌，再点「还贡」。",
    "还贡后，给头游进贡的人先出牌。"
   ]
  },
  {
   "t": "在软件里怎么点",
   "p": [
    "点手里的牌选中（变蓝、往上抬），再点一次取消。",
    "点「出牌」打出去，点「不出」跳过。",
    "不知道出什么？点「提示」，软件帮你选好能出的牌，多点几次换一种。",
    "每个人名字下面是他剩几张牌，变红表示只剩10张或更少，要小心他快出完了。",
    "菜单里有「托管」，可以让电脑先替你打。"
   ]
  },
  {
   "t": "新手小窍门",
   "p": [
    "先把小的、零散的单张和对子出掉。",
    "炸弹先留着，对手快出完时再用。",
    "队友出的牌一般不要管，帮他先出完。",
    "先熟悉，再求赢。点下面的按钮，和三个电脑练一局吧！"
   ],
   "last": true
  }
 ],
 "en": [
  {
   "t": "What is Guandan?",
   "p": [
    "Guandan is a card game for 4 players. The two people sitting opposite each other are partners and play against the other two.",
    "It uses two decks with jokers, 27 cards per player. Whoever plays all their cards first finishes \"1st\".",
    "Your goal: get your team out first. Winning a round moves your team up levels, starting at 2. The first team to pass A wins the match."
   ]
  },
  {
   "t": "Card order",
   "p": [
    "From low to high: 2, 3, 4 … 10, J, Q, K, A, then the level card, then the Small Joker and the Big Joker.",
    "Level card: the rank being played this round. If the level is 5, every 5 beats an A. The top left of the screen shows the level.",
    "Suits don't matter, except for straight flushes.",
    "Jokers show as JK: the black one is the Small Joker, the red one with a star (JK★) is the Big Joker."
   ],
   "ex": [
    {
     "c": "S3 S9 SK SA C5 SJ BJ",
     "lv": 5,
     "cap": "At level 5: 3 < 9 < K < A < 5 (level card) < Small Joker < Big Joker"
    }
   ]
  },
  {
   "t": "Basic combinations",
   "p": [
    "Single, pair, triple, and full house (a triple plus a pair). A full house is ranked by its triple."
   ],
   "ex": [
    {
     "c": "S9",
     "lv": 2,
     "cap": "Single"
    },
    {
     "c": "S9 D9",
     "lv": 2,
     "cap": "Pair"
    },
    {
     "c": "S9 D9 C9",
     "lv": 2,
     "cap": "Triple"
    },
    {
     "c": "S9 D9 C9 S4 H4",
     "lv": 2,
     "cap": "Full house"
    }
   ]
  },
  {
   "t": "Runs",
   "p": [
    "Straight: exactly 5 cards in a row. A can be low (A2345) or high (10JQKA), but runs can't wrap around (KA234 isn't allowed).",
    "Three pairs in a row, like 334455. Two triples in a row, like 777888.",
    "In runs, the level card counts at its normal place."
   ],
   "ex": [
    {
     "c": "S3 D4 C5 S6 H7",
     "lv": 2,
     "cap": "Straight 34567"
    },
    {
     "c": "S3 D3 C4 S4 D5 C5",
     "lv": 2,
     "cap": "Three pairs 334455"
    },
    {
     "c": "S7 D7 C7 S8 D8 C8",
     "lv": 2,
     "cap": "Two triples 777888"
    }
   ]
  },
  {
   "t": "Bombs",
   "p": [
    "4 or more cards of the same rank make a bomb. A bomb beats any normal combination.",
    "Between bombs, more cards win. Same number of cards: higher rank wins.",
    "Order: 4-card bomb < 5-card bomb < straight flush < 6-card bomb < 7 < 8 … < joker bomb (all 4 jokers, the highest)."
   ],
   "ex": [
    {
     "c": "S8 D8 C8 H8",
     "lv": 2,
     "cap": "4-card bomb"
    },
    {
     "c": "S6 S7 S8 S9 S10",
     "lv": 2,
     "cap": "Straight flush (a straight in one suit), also a bomb"
    },
    {
     "c": "SJ SJ BJ BJ",
     "lv": 2,
     "cap": "Joker bomb: nothing beats it"
    }
   ]
  },
  {
   "t": "The wild card",
   "p": [
    "The level card in hearts is wild. It has a small \"W\" in the bottom-left corner and a pink background.",
    "It can stand for any card except a joker, to help you make pairs, straights and bombs. There are 2 in each round."
   ],
   "ex": [
    {
     "c": "H5 D8",
     "lv": 5,
     "cap": "At level 5: heart 5 + an 8 = a pair of 8s"
    },
    {
     "c": "S7 C7 D7 H5",
     "lv": 5,
     "cap": "Three 7s + heart 5 = a bomb of four 7s"
    }
   ]
  },
  {
   "t": "How to play",
   "p": [
    "At the start of a trick, the leader plays any combination.",
    "The next player (counter-clockwise, the person on your right) must play the same type, the same number of cards and higher, or a bomb. Otherwise tap \"Pass\".",
    "When everyone else passes, the last player to play leads again with anything.",
    "When a player runs out of cards and everyone passes, their partner leads next."
   ],
   "ex": [
    {
     "c": "S9 D9",
     "lv": 2,
     "cap": "Someone plays a pair of 9s"
    },
    {
     "c": "CJ DJ",
     "lv": 2,
     "cap": "You can beat it with a pair of Js. A single or a triple won't do."
    }
   ]
  },
  {
   "t": "Scoring a round",
   "p": [
    "The first player out is 1st, then 2nd, 3rd and last.",
    "The 1st player's team wins the round. If their partner is 2nd (both partners out first), the team goes up 3 levels; 3rd, up 2; last, up 1.",
    "The next round is played at the winning team's level. For example, from 2 up 3 levels means the next round is level 5.",
    "At level A, you must finish 1st with your partner not last to win the match.",
    "At level A, if the other team finishes 1st, that also counts as a miss. After 3 misses, your team goes back to 2."
   ]
  },
  {
   "t": "Tribute",
   "p": [
    "After dealing a new round, last round's last player gives their highest card (not the wild card) to the 1st player. This is the tribute.",
    "The 1st player gives back any card of 10 or lower.",
    "If the losing team finished 3rd and last, both pay tribute: the higher card goes to 1st, the lower to 2nd. If they are equal, the player right after the 1st player gives to 1st. If the payers hold both Big Jokers, there's no tribute.",
    "The app pays tribute automatically and shows what you gave and got back. If you finished 1st, pick a card and tap \"Return\".",
    "After the return, the player who paid tribute to 1st leads."
   ]
  },
  {
   "t": "Using the app",
   "p": [
    "Tap a card to select it (it turns blue and moves up). Tap again to unselect.",
    "Tap \"Play\" to play it, or \"Pass\" to skip.",
    "Not sure? Tap \"Hint\" and the app selects a play for you. Tap again for another option.",
    "The number under each name is how many cards they have left. Red means 10 or fewer, so watch out.",
    "The menu has \"Auto-play\" if you want the computer to play for you for a while."
   ]
  },
  {
   "t": "Tips for beginners",
   "p": [
    "Get rid of small, loose singles and pairs first.",
    "Save your bombs until an opponent is close to finishing.",
    "Don't beat your partner's cards. Help them go out first.",
    "Learn first, win later. Tap the button below to practice with 3 computer players!"
   ],
   "last": true
  }
 ],
 "pt": [
  {
   "t": "O que é Guandan?",
   "p": [
    "Guandan é um jogo de cartas para 4 pessoas. Quem senta de frente é parceiro e joga contra os outros dois.",
    "Usa dois baralhos com coringas, 27 cartas para cada um. Quem jogar todas as cartas primeiro fica em \"1º\".",
    "Seu objetivo: fazer seu time sair primeiro. Ganhar uma rodada faz o time subir de nível, começando no 2. O primeiro time a passar do Ás ganha a partida."
   ]
  },
  {
   "t": "Ordem das cartas",
   "p": [
    "Da menor para a maior: 2, 3, 4 … 10, J, Q, K, A, depois a carta de nível, depois o Coringa menor e o Coringa maior.",
    "Carta de nível: o valor jogado nesta rodada. Se o nível é 5, todo 5 ganha de um Ás. O canto de cima da tela mostra o nível.",
    "Os naipes não importam, só na sequência do mesmo naipe.",
    "Os coringas aparecem como JK: o preto é o Coringa menor, o vermelho com estrela (JK★) é o Coringa maior."
   ],
   "ex": [
    {
     "c": "S3 S9 SK SA C5 SJ BJ",
     "lv": 5,
     "cap": "No nível 5: 3 < 9 < K < A < 5 (nível) < Coringa menor < Coringa maior"
    }
   ]
  },
  {
   "t": "Combinações básicas",
   "p": [
    "Carta única, par, trinca e full house (uma trinca mais um par). O full house vale pela trinca."
   ],
   "ex": [
    {
     "c": "S9",
     "lv": 2,
     "cap": "Carta única"
    },
    {
     "c": "S9 D9",
     "lv": 2,
     "cap": "Par"
    },
    {
     "c": "S9 D9 C9",
     "lv": 2,
     "cap": "Trinca"
    },
    {
     "c": "S9 D9 C9 S4 H4",
     "lv": 2,
     "cap": "Full house"
    }
   ]
  },
  {
   "t": "Sequências",
   "p": [
    "Sequência: exatamente 5 cartas seguidas. O Ás pode ser baixo (A2345) ou alto (10JQKA), mas não dá a volta (KA234 não vale).",
    "Três pares seguidos, como 334455. Duas trincas seguidas, como 777888.",
    "Nas sequências, a carta de nível vale na posição normal."
   ],
   "ex": [
    {
     "c": "S3 D4 C5 S6 H7",
     "lv": 2,
     "cap": "Sequência 34567"
    },
    {
     "c": "S3 D3 C4 S4 D5 C5",
     "lv": 2,
     "cap": "Três pares 334455"
    },
    {
     "c": "S7 D7 C7 S8 D8 C8",
     "lv": 2,
     "cap": "Duas trincas 777888"
    }
   ]
  },
  {
   "t": "Bombas",
   "p": [
    "4 ou mais cartas do mesmo valor formam uma bomba. A bomba ganha de qualquer combinação normal.",
    "Entre bombas, mais cartas ganham. Com o mesmo número de cartas, vale o maior valor.",
    "Ordem: bomba (4 cartas) < bomba (5 cartas) < sequência do mesmo naipe < bomba (6 cartas) < 7 < 8 … < bomba de coringas (os 4 coringas, a maior)."
   ],
   "ex": [
    {
     "c": "S8 D8 C8 H8",
     "lv": 2,
     "cap": "Bomba (4 cartas)"
    },
    {
     "c": "S6 S7 S8 S9 S10",
     "lv": 2,
     "cap": "Sequência do mesmo naipe, também é bomba"
    },
    {
     "c": "SJ SJ BJ BJ",
     "lv": 2,
     "cap": "Bomba de coringas: nada ganha dela"
    }
   ]
  },
  {
   "t": "O vale-tudo",
   "p": [
    "A carta de nível de copas é o vale-tudo. Ele tem um \"V\" pequeno no canto de baixo à esquerda, com fundo rosado.",
    "Ele vale qualquer carta, menos coringa, para completar pares, sequências e bombas. São 2 por rodada."
   ],
   "ex": [
    {
     "c": "H5 D8",
     "lv": 5,
     "cap": "No nível 5: 5 de copas + um 8 = par de 8"
    },
    {
     "c": "S7 C7 D7 H5",
     "lv": 5,
     "cap": "Três 7 + 5 de copas = bomba de quatro 7"
    }
   ]
  },
  {
   "t": "Como jogar",
   "p": [
    "No começo de cada vaza, quem começa joga qualquer combinação.",
    "O próximo (sentido anti-horário, quem está à sua direita) joga o mesmo tipo, com o mesmo número de cartas e maior, ou uma bomba. Se não quiser ou não puder, toque em \"Passo\".",
    "Quando todos passam, quem jogou por último começa de novo com qualquer coisa.",
    "Quando alguém fica sem cartas e todos passam, o parceiro dele começa."
   ],
   "ex": [
    {
     "c": "S9 D9",
     "lv": 2,
     "cap": "Alguém joga um par de 9"
    },
    {
     "c": "CJ DJ",
     "lv": 2,
     "cap": "Você ganha com um par de J. Carta única ou trinca não valem."
    }
   ]
  },
  {
   "t": "Contagem da rodada",
   "p": [
    "Quem sai primeiro fica em 1º, depois 2º, 3º e último.",
    "O time do 1º ganha a rodada. Se o parceiro sai em 2º (a dobradinha), o time sobe 3 níveis; em 3º, sobe 2; em último, sobe 1.",
    "A próxima rodada é jogada no nível do time vencedor. Por exemplo, do 2 subindo 3 níveis, a próxima é nível 5.",
    "No nível Ás, é preciso sair em 1º com o parceiro fora do último lugar para ganhar a partida.",
    "No nível Ás, se o outro time sair em 1º, também conta como falha. Depois de 3 falhas, o time volta ao 2."
   ]
  },
  {
   "t": "Tributo",
   "p": [
    "Depois de dar as cartas de uma nova rodada, quem ficou em último dá sua maior carta (não o vale-tudo) para quem ficou em 1º. Isso é o tributo.",
    "Quem ficou em 1º devolve uma carta de 10 ou menos.",
    "Se o time perdedor ficou em 3º e último, os dois pagam: a carta maior vai para o 1º, a menor para o 2º. Se forem iguais, quem senta logo depois do 1º paga para ele. Se quem paga tiver os dois Coringas maiores, não há tributo.",
    "O app paga o tributo sozinho e mostra o que você deu e recebeu. Se você ficou em 1º, escolha uma carta e toque em \"Devolver\".",
    "Depois da devolução, quem pagou tributo ao 1º começa."
   ]
  },
  {
   "t": "Como usar o app",
   "p": [
    "Toque numa carta para escolher (ela fica azul e sobe). Toque de novo para soltar.",
    "Toque em \"Jogar\" para jogar, ou \"Passo\" para passar.",
    "Na dúvida? Toque em \"Dica\" e o app escolhe uma jogada. Toque de novo para outra opção.",
    "O número embaixo de cada nome é quantas cartas restam. Vermelho quer dizer 10 ou menos, cuidado.",
    "O menu tem \"Automático\" se quiser que o robô jogue por você um tempo."
   ]
  },
  {
   "t": "Dicas para iniciantes",
   "p": [
    "Jogue primeiro as cartas baixas e soltas, únicas e pares.",
    "Guarde as bombas para quando um adversário estiver quase saindo.",
    "Não ganhe das cartas do parceiro. Ajude ele a sair primeiro.",
    "Primeiro aprenda, depois ganhe. Toque no botão abaixo para treinar com 3 robôs!"
   ],
   "last": true
  }
 ]
};
const RULES = {
 "zh": [
  "<b>人和牌：</b>4人，对家是队友（座位1和3一队，2和4一队）。两副牌108张，每人27张。",
  "<b>级牌：</b>从2打起。本局打几，几就是级牌，比A大、比王小。<b>红桃级牌</b>叫逢人配，能当除大小王以外的任何牌用。",
  "<b>牌型：</b>单张、对子、三张、三带二、顺子（正好5张，A可做1或A，不能绕过）、三连对（如334455）、钢板（两个连着的三张，如333444）。",
  "<b>炸弹：</b>4张以上同点数。大小顺序：4炸 &lt; 5炸 &lt; 同花顺 &lt; 6炸 &lt; 7炸 &lt; 8炸… &lt; 天王炸（4个王）。炸弹能管任何非炸弹牌型。",
  "<b>出牌：</b>按逆时针轮流，跟同牌型同张数更大的牌，或者出炸弹，不要可以「不出」。一个人出完牌后，如果其他人都不要，由他的队友接着出（接风）。",
  "<b>升级：</b>先出完的叫头游。头游的队友是二游升3级、三游升2级、末游升1级。",
  "<b>进贡：</b>下一局末游把最大的一张牌（逢人配除外）给头游，头游还一张10或以下的牌。如果上局对方双上，两个人都要进贡：大的给头游，小的给二游，一样大时头游的下家给头游。进贡方手里有两个大王可以抗贡。给头游进贡的人先出牌。",
  "<b>过A：</b>打A时要拿头游并且队友不是末游才算赢；对方拿了头游也算一次没过；三次没过回到2。"
 ],
 "en": [
  "<b>Players and cards:</b> 4 players; partners sit opposite (seats 1 and 3 vs 2 and 4). Two decks, 108 cards, 27 each.",
  "<b>Level card:</b> start at 2. The rank being played is the level card, above A and below the jokers. The <b>level card in hearts</b> is wild and can stand for any card except a joker.",
  "<b>Combinations:</b> single, pair, triple, full house, straight (exactly 5 cards; A low or high, no wrap), three pairs in a row (334455), two triples in a row (333444).",
  "<b>Bombs:</b> 4+ cards of one rank. Order: 4-card &lt; 5-card &lt; straight flush &lt; 6-card &lt; 7 &lt; 8 … &lt; joker bomb (4 jokers). Bombs beat any non-bomb.",
  "<b>Play:</b> counter-clockwise. Follow with the same type and number of cards, higher, or bomb, or pass. If a player goes out and everyone passes, their partner leads.",
  "<b>Levels:</b> first out is 1st. Partner 2nd: up 3 levels; 3rd: up 2; last: up 1.",
  "<b>Tribute:</b> next round the last player gives their highest card (not the wild card) to the 1st player, who returns a card of 10 or lower. If both losers finished 3rd and last, both pay: the higher card to 1st, the lower to 2nd; if equal, the player right after 1st pays 1st. Holding both Big Jokers cancels the tribute. Whoever paid the 1st player leads.",
  "<b>Passing A:</b> at level A you must finish 1st with your partner not last. If the other team finishes 1st, that counts as a miss too. After 3 misses you go back to 2."
 ],
 "pt": [
  "<b>Jogadores e cartas:</b> 4 jogadores; parceiros de frente (lugares 1 e 3 contra 2 e 4). Dois baralhos, 108 cartas, 27 para cada.",
  "<b>Carta de nível:</b> começa no 2. O valor jogado é a carta de nível, acima do Ás e abaixo dos coringas. A <b>carta de nível de copas</b> é o vale-tudo e vale qualquer carta, menos coringa.",
  "<b>Combinações:</b> carta única, par, trinca, full house, sequência (exatamente 5; Ás baixo ou alto, sem dar a volta), três pares seguidos (334455), duas trincas seguidas (333444).",
  "<b>Bombas:</b> 4+ cartas do mesmo valor. Ordem: 4 cartas &lt; 5 cartas &lt; sequência do mesmo naipe &lt; 6 cartas &lt; 7 &lt; 8 … &lt; bomba de coringas (4 coringas). Bombas ganham de qualquer outra jogada.",
  "<b>Jogo:</b> sentido anti-horário. Responda com o mesmo tipo e número de cartas, maior, ou bomba, ou passe. Se alguém sai e todos passam, o parceiro começa.",
  "<b>Níveis:</b> quem sai primeiro é o 1º. Parceiro em 2º: sobe 3; em 3º: sobe 2; em último: sobe 1.",
  "<b>Tributo:</b> na rodada seguinte o último dá sua maior carta (não o vale-tudo) ao 1º, que devolve uma de 10 ou menos. Se os perdedores ficaram em 3º e último, os dois pagam: a maior para o 1º, a menor para o 2º; se forem iguais, quem senta logo depois do 1º paga para ele. Ter os dois Coringas maiores cancela o tributo. Quem pagou ao 1º começa.",
  "<b>Passar do Ás:</b> no nível Ás é preciso sair em 1º com o parceiro fora do último lugar. Se o outro time sair em 1º, também conta como falha. Depois de 3 falhas, volta ao 2."
 ]
};
G.GD_TUT = TUT; G.GD_RULES = RULES;
})(typeof window !== 'undefined' ? window : globalThis);
