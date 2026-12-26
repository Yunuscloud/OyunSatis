// MasaOyun — Gerçek 52'lik İskambil Destesi ile Türk Pişti Motoru (2 Kişi & 4 Kişi Eşli + Blöflü Pişti)

const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

function createShuffledDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ id: `${rank}${suit}`, rank, suit });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function createPistiMatch({ players, hostId, targetScore = 151, bluffEnabled = false, teamOrder = null }) {
  const count = players.length >= 4 ? 4 : 2;
  let orderedPlayers = players.slice(0, count);
  if (count === 4 && Array.isArray(teamOrder) && teamOrder.length === 4) {
    const byId = new Map(players.map(p => [p.id, p]));
    const mapped = teamOrder.map(id => byId.get(id)).filter(Boolean);
    if (mapped.length === 4 && new Set(mapped.map(p => p.id)).size === 4) {
      orderedPlayers = mapped;
    }
  }
  const seated = orderedPlayers.map((p, idx) => ({
    id: p.id,
    name: p.name,
    handConfig: p.handConfig || { gender: 'm', skin: 'bugday', sleeve: 'antrasit', accessory: 'none', polish: 'none', nailLength: 'kisa' },
    seat: idx,
    teamIdx: count === 4 ? (idx % 2) : idx, // 4p: 0&2 = Team 0, 1&3 = Team 1
  }));

  const sides = count === 4
    ? [
        { name: `${seated[0].name} & ${seated[2].name}`, score: 0 },
        { name: `${seated[1].name} & ${seated[3].name}`, score: 0 },
      ]
    : [
        { name: seated[0].name, score: 0 },
        { name: seated[1].name, score: 0 },
      ];

  const game = {
    type: 'pisti',
    matchId: `pisti_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    hostId,
    playerCount: count,
    isTeamMode: count === 4,
    targetScore: Number(targetScore) || 151,
    bluffEnabled: Boolean(bluffEnabled),
    teamOrder: count === 4 ? seated.map(p => p.id) : null,
    pistiAnimSeq: 0,
    seated,
    sides,
    handNumber: 0,
    dealId: 0,
    redealId: 0,
    phase: 'playing', // playing | bluffChallenge | handSummary | matchOver
    deck: [],
    hands: {},
    tablePile: [],
    captured: [[], []],
    pistiBonus: [0, 0],
    pistiCount: [0, 0],
    lastCapturerSide: null,
    turnIdx: 0,
    pendingBluff: null, // { declarerId, declarerName, declarerSide, challengerId, challengerName, challengerSide, tableCard, playedCard }
    lastEvent: null,
    handBreakdown: null,
    winnerSide: null,
  };

  dealNewHand(game);
  return game;
}

export function dealNewHand(game) {
  game.handNumber += 1;
  game.dealId = (game.dealId || 0) + 1;
  game.phase = 'playing';
  game.deck = createShuffledDeck();
  game.captured = [[], []];
  game.pistiBonus = [0, 0];
  game.pistiCount = [0, 0];
  game.lastCapturerSide = null;
  game.pendingBluff = null;
  game.handBreakdown = null;

  // 3 kapalı + 1 açık kart yere
  game.tablePile = [
    game.deck.pop(),
    game.deck.pop(),
    game.deck.pop(),
    game.deck.pop(),
  ];

  // Herkese 4'er kart
  game.hands = {};
  for (const p of game.seated) {
    game.hands[p.id] = [
      game.deck.pop(),
      game.deck.pop(),
      game.deck.pop(),
      game.deck.pop(),
    ];
  }

  game.turnIdx = (game.handNumber - 1) % game.seated.length;
  game.lastEvent = {
    type: 'deal',
    text: `${game.handNumber}. el dağıtıldı! Sıra ${game.seated[game.turnIdx].name} oyuncusunda.`,
    at: Date.now(),
  };
  return game;
}

function scoreCapturedCards(cards, pistiBonus, pistiCount, getsCardMajority) {
  let aces = 0;
  let jacks = 0;
  let club2 = 0;
  let diamond10 = 0;
  for (const c of cards) {
    if (c.rank === 'A') aces++;
    if (c.rank === 'J') jacks++;
    if (c.rank === '2' && c.suit === '♣') club2 = 2;
    if (c.rank === '10' && c.suit === '♦') diamond10 = 3;
  }
  const majority = getsCardMajority ? 3 : 0;
  const total = aces + jacks + club2 + diamond10 + majority + pistiBonus;
  return {
    cardCount: cards.length,
    aces,
    jacks,
    club2,
    diamond10,
    majority,
    pistiBonus,
    pistiCount,
    total,
  };
}

function advanceTurnOrDeal(game) {
  game.turnIdx = (game.turnIdx + 1) % game.seated.length;
  const allHandsEmpty = game.seated.every(p => (game.hands[p.id] || []).length === 0);
  if (!allHandsEmpty) return;

  if (game.deck.length >= game.seated.length * 4) {
    game.redealId = (game.redealId || 0) + 1;
    for (const p of game.seated) {
      game.hands[p.id] = [
        game.deck.pop(),
        game.deck.pop(),
        game.deck.pop(),
        game.deck.pop(),
      ];
    }
  } else {
    if (game.tablePile.length > 0 && game.lastCapturerSide !== null) {
      game.captured[game.lastCapturerSide].push(...game.tablePile);
      game.tablePile = [];
    }

    const c0 = game.captured[0].length;
    const c1 = game.captured[1].length;
    const b0 = scoreCapturedCards(game.captured[0], game.pistiBonus[0], game.pistiCount[0], c0 > c1);
    const b1 = scoreCapturedCards(game.captured[1], game.pistiBonus[1], game.pistiCount[1], c1 > c0);

    game.sides[0].score += b0.total;
    game.sides[1].score += b1.total;
    game.handBreakdown = [b0, b1];

    const s0 = game.sides[0].score;
    const s1 = game.sides[1].score;
    if ((s0 >= game.targetScore || s1 >= game.targetScore) && s0 !== s1) {
      game.phase = 'matchOver';
      game.winnerSide = s0 > s1 ? 0 : 1;
    } else {
      game.phase = 'handSummary';
    }
  }
}

export function playPistiCard(game, playerId, cardId, asBluff = false, playStyle = 'hirsli', autoPlayed = false) {
  if (!game || game.type !== 'pisti' || game.phase !== 'playing') {
    return { ok: false, error: 'Oyun şu an kart atmaya uygun değil.' };
  }

  const activePlayer = game.seated[game.turnIdx];
  if (!activePlayer || activePlayer.id !== playerId) {
    return { ok: false, error: 'Henüz senin sıran değil.' };
  }

  const hand = game.hands[playerId] || [];
  const cardIdx = hand.findIndex(c => c.id === cardId);
  if (cardIdx === -1) {
    return { ok: false, error: 'Kart elinde bulunamadı.' };
  }

  // Blöf Pişti: only allowed when bluffEnabled AND exactly 1 card on table
  if (asBluff) {
    if (!game.bluffEnabled) {
      return { ok: false, error: 'Bu masada Blöf seçeneği kapalı.' };
    }
    if (game.tablePile.length !== 1) {
      return { ok: false, error: 'Blöf Pişti sadece yerde tek kart varken yapılabilir.' };
    }

    const [played] = hand.splice(cardIdx, 1);
    const nextIdx = (game.turnIdx + 1) % game.seated.length;
    const challenger = game.seated[nextIdx];

    game.phase = 'bluffChallenge';
    game.pendingBluff = {
      declarerId: activePlayer.id,
      declarerName: activePlayer.name,
      declarerSide: activePlayer.teamIdx,
      challengerId: challenger.id,
      challengerName: challenger.name,
      challengerSide: challenger.teamIdx,
      tableCard: game.tablePile[0],
      playedCard: played,
    };
    game.lastEvent = {
      type: 'bluffDeclared',
      by: activePlayer.name,
      byId: activePlayer.id,
      byHand: activePlayer.handConfig || { gender: 'm', skin: 'bugday', sleeve: 'antrasit', accessory: 'none', polish: 'none', nailLength: 'kisa' },
      style: playStyle,
      text: `${activePlayer.name} kapalı Pişti attı.`,
      at: Date.now(),
    };
    return { ok: true, game };
  }

  // Normal play
  const [played] = hand.splice(cardIdx, 1);
  const sideIdx = activePlayer.teamIdx;
  const topCard = game.tablePile.length > 0 ? game.tablePile[game.tablePile.length - 1] : null;
  const beforeCount = game.tablePile.length;

  let eventType = 'play';
  let eventText = `${activePlayer.name}, ${played.rank}${played.suit} attı.`;
  let capturedCount = 0;
  let pistiAnim = null;
  let partnerMeta = null;

  if (topCard && (played.rank === topCard.rank || played.rank === 'J')) {
    const isSingleOnTable = game.tablePile.length === 1;
    const pileCount = game.tablePile.length + 1;
    capturedCount = pileCount;

    if (isSingleOnTable && played.rank === topCard.rank) {
      const seq = game.pistiAnimSeq || 0;
      game.pistiAnimSeq = seq + 1;
      const pref = activePlayer.handConfig?.pistiAnim || 'auto';
      const TEAM_ONLY = new Set(['partnerRingSlap', 'partnerHighFive']);

      if (game.isTeamMode) {
        const teamAnims = ['partnerRingSlap', 'elOpturme', 'partnerHighFive', 'muhurBasma', 'gelGel'];
        pistiAnim = pref !== 'auto' ? pref : teamAnims[seq % teamAnims.length];
        const partner = game.seated.find(p => p.teamIdx === sideIdx && p.id !== activePlayer.id);
        if (partner) {
          partnerMeta = {
            partnerId: partner.id,
            partnerName: partner.name,
            partnerHand: partner.handConfig || { gender: 'm', skin: 'bugday', sleeve: 'antrasit', accessory: 'none', polish: 'none', nailLength: 'kisa' },
          };
        }
      } else {
        const soloAnims = ['elOpturme', 'muhurBasma', 'gelGel', 'pistiFlip', 'tableKnockSweep', 'twoFingerSalute'];
        pistiAnim = (pref !== 'auto' && !TEAM_ONLY.has(pref)) ? pref : soloAnims[seq % soloAnims.length];
      }

      if (played.rank === 'J') {
        game.pistiBonus[sideIdx] += 20;
        game.pistiCount[sideIdx] += 1;
        eventType = 'doublePisti';
        eventText = `${activePlayer.name} Joker ile Pişti yaptı (+20)`;
      } else {
        game.pistiBonus[sideIdx] += 10;
        game.pistiCount[sideIdx] += 1;
        eventType = 'pisti';
        eventText = `${activePlayer.name} Pişti yaptı (+10)`;
      }
    } else if (played.rank === 'J') {
      eventType = 'jokerSweep';
      eventText = `${activePlayer.name} Joker ile ${pileCount} kartı aldı`;
    } else {
      eventType = 'capture';
      eventText = `${activePlayer.name} ${pileCount} kartı aldı`;
    }

    game.captured[sideIdx].push(...game.tablePile, played);
    game.tablePile = [];
    game.lastCapturerSide = sideIdx;
  } else {
    game.tablePile.push(played);
  }

  game.lastEvent = {
    type: eventType,
    by: activePlayer.name,
    byId: activePlayer.id,
    byHand: activePlayer.handConfig || { gender: 'm', skin: 'bugday', sleeve: 'antrasit', accessory: 'none', polish: 'none', nailLength: 'kisa' },
    ...(partnerMeta || {}),
    pistiAnim,
    autoPlayed: Boolean(autoPlayed),
    sideIdx,
    style: playStyle === 'sakin' ? 'sakin' : 'hirsli',
    card: played,
    prevTopCard: topCard,
    capturedCount,
    beforeCount,
    text: autoPlayed ? `${activePlayer.name} süre doldu, otomatik attı.` : eventText,
    at: Date.now(),
  };

  advanceTurnOrDeal(game);
  return { ok: true, game };
}

export function resolvePistiBluff(game, playerId, decision) {
  if (!game || game.type !== 'pisti' || game.phase !== 'bluffChallenge' || !game.pendingBluff) {
    return { ok: false, error: 'Bekleyen bir blöf yok.' };
  }

  const pb = game.pendingBluff;
  if (playerId !== pb.challengerId) {
    return { ok: false, error: 'Kararı sıradaki rakip oyuncu vermeli.' };
  }

  const isRealMatch = pb.playedCard.rank === pb.tableCard.rank;
  const basePoints = pb.tableCard.rank === 'J' ? 20 : 10;

  if (decision === 'accept') {
    // Challenger believed it! Declarer sweeps the 2 cards and takes Pişti points (card stays hidden!)
    game.pistiBonus[pb.declarerSide] += basePoints;
    game.pistiCount[pb.declarerSide] += 1;
    game.captured[pb.declarerSide].push(pb.tableCard, pb.playedCard);
    game.tablePile = [];
    game.lastCapturerSide = pb.declarerSide;
    game.lastEvent = {
      type: 'pisti',
      by: pb.declarerName,
      text: `${pb.challengerName} inandı, ${pb.declarerName} +${basePoints} puan aldı.`,
      at: Date.now(),
    };
  } else {
    // Challenger opened the card!
    if (isRealMatch) {
      // It WAS a real Pişti! Declarer gets DOUBLE points!
      const doublePts = basePoints * 2;
      game.pistiBonus[pb.declarerSide] += doublePts;
      game.pistiCount[pb.declarerSide] += 1;
      game.captured[pb.declarerSide].push(pb.tableCard, pb.playedCard);
      game.tablePile = [];
      game.lastCapturerSide = pb.declarerSide;
      game.lastEvent = {
        type: 'doublePisti',
        by: pb.declarerName,
        text: `Gerçek Pişti: ${pb.playedCard.rank}${pb.playedCard.suit}. ${pb.declarerName} +${doublePts} puan aldı.`,
        at: Date.now(),
      };
    } else {
      // CAUGHT BLUFFING! Challenger steals cards + wins 20 points!
      const penaltyPts = 20;
      game.pistiBonus[pb.challengerSide] += penaltyPts;
      game.captured[pb.challengerSide].push(pb.tableCard, pb.playedCard);
      game.tablePile = [];
      game.lastCapturerSide = pb.challengerSide;
      game.lastEvent = {
        type: 'bluffCaught',
        by: pb.challengerName,
        text: `Blöf yakalandı: ${pb.playedCard.rank}${pb.playedCard.suit}. ${pb.challengerName} +${penaltyPts} puan aldı.`,
        at: Date.now(),
      };
    }
  }

  game.pendingBluff = null;
  game.phase = 'playing';
  advanceTurnOrDeal(game);
  return { ok: true, game };
}

// Sanitize game state per viewer so NO client ever sees another player's hand or a pending face-down bluff card!
export function serializePistiForPlayer(game, viewerPlayerId) {
  if (!game || game.type !== 'pisti') return game;

  const handCounts = {};
  for (const p of game.seated) {
    handCounts[p.id] = (game.hands[p.id] || []).length;
  }

  const topCard = game.tablePile.length > 0 ? game.tablePile[game.tablePile.length - 1] : null;
  const hiddenUnderCount = Math.max(0, game.tablePile.length - 1);

  const safePendingBluff = game.pendingBluff
    ? {
        declarerId: game.pendingBluff.declarerId,
        declarerName: game.pendingBluff.declarerName,
        challengerId: game.pendingBluff.challengerId,
        challengerName: game.pendingBluff.challengerName,
        tableCard: game.pendingBluff.tableCard,
        // Only the declarer can see their own face-down card until resolved!
        myBluffCard: viewerPlayerId === game.pendingBluff.declarerId ? game.pendingBluff.playedCard : null,
      }
    : null;

  return {
    type: 'pisti',
    hostId: game.hostId,
    playerCount: game.playerCount,
    isTeamMode: game.isTeamMode,
    targetScore: game.targetScore,
    bluffEnabled: game.bluffEnabled,
    seated: game.seated,
    sides: game.sides,
    handNumber: game.handNumber,
    dealId: game.dealId || 0,
    redealId: game.redealId || 0,
    phase: game.phase,
    deckRemaining: game.deck.length,
    myHand: game.hands[viewerPlayerId] || [],
    handCounts,
    topCard,
    tableCount: game.tablePile.length,
    hiddenUnderCount,
    capturedCounts: [game.captured[0].length, game.captured[1].length],
    pistiCount: game.pistiCount,
    turnIdx: game.turnIdx,
    activePlayerId: game.seated[game.turnIdx]?.id || null,
    turnDeadlineAt: game.turnDeadlineAt || null,
    pendingBluff: safePendingBluff,
    lastEvent: game.lastEvent,
    handBreakdown: game.handBreakdown,
    winnerSide: game.winnerSide,
  };
}
