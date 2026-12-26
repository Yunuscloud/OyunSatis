// MasaOyun — 2–6 Kişilik Gerçek 52'lik Deste ile Blöf (Yalan) Kart Oyunu Motoru

const SUITS = ['♠', '♥', '♦', '♣'];
export const BLOF_RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

function createShuffledDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of BLOF_RANKS) {
      deck.push({ id: `${rank}${suit}`, rank, suit });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function rankOrder(r) {
  return BLOF_RANKS.indexOf(r);
}

function sortHand(cards) {
  return cards.sort((a, b) => rankOrder(a.rank) - rankOrder(b.rank) || a.suit.localeCompare(b.suit));
}

export function createBlofMatch({ players, hostId, freeRank = false }) {
  const seated = players.slice(0, 6).map((p, idx) => ({
    id: p.id,
    name: p.name,
    seat: idx,
    handConfig: p.handConfig || null,
    profileConfig: p.profileConfig || null,
  }));

  const deck = createShuffledDeck();
  const hands = {};
  for (const p of seated) hands[p.id] = [];

  // Deal evenly across 2..6 players (for 2p, cap at 13 cards each so rounds stay crisp & fast!)
  const maxPerPlayer = seated.length === 2 ? 13 : Math.floor(52 / seated.length);
  const totalDeal = Math.min(52, maxPerPlayer * seated.length);
  for (let i = 0; i < totalDeal; i++) {
    const p = seated[i % seated.length];
    hands[p.id].push(deck[i]);
  }
  for (const p of seated) sortHand(hands[p.id]);

  return {
    type: 'blof',
    matchId: `blof_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    hostId,
    freeRank: Boolean(freeRank),
    seated,
    hands,
    pile: [],          // all face-down cards currently on table
    currentRank: null, // declared rank for this round (null = free choice)
    lastPlay: null,    // { playerId, playerName, cards, declaredRank, count }
    turnIdx: 0,
    phase: 'playing',  // playing | reveal | over
    revealInfo: null,  // { challengerName, accusedName, declaredRank, cards, wasLie, loserName, pileCount }
    winnerId: null,
    winnerName: null,
    lastEvent: {
      type: 'start',
      text: `${seated[0].name} ilk kartı atıp değeri belirleyecek.`,
      at: Date.now(),
    },
  };
}

export function playBlofCards(game, playerId, cardIds, declaredRank) {
  if (!game || game.type !== 'blof' || game.phase !== 'playing') {
    return { ok: false, error: 'Şu an kart atılamaz.' };
  }
  const active = game.seated[game.turnIdx];
  if (!active || active.id !== playerId) {
    return { ok: false, error: 'Sıra henüz sende değil.' };
  }

  const ids = Array.isArray(cardIds) ? [...new Set(cardIds)].slice(0, 4) : [];
  if (ids.length === 0) {
    return { ok: false, error: 'En az 1 kart seçmelisin.' };
  }

  const hand = game.hands[playerId] || [];
  const picked = [];
  for (const id of ids) {
    const card = hand.find(c => c.id === id);
    if (!card) return { ok: false, error: 'Seçilen kart elinde değil.' };
    picked.push(card);
  }

  const targetRank = game.freeRank ? declaredRank : (game.currentRank || declaredRank);
  if (!BLOF_RANKS.includes(targetRank)) {
    return { ok: false, error: 'Geçerli bir kart değeri seç.' };
  }

  // Check if previous player had 0 cards left and was NOT challenged -> they won!
  if (game.lastPlay && (game.hands[game.lastPlay.playerId] || []).length === 0) {
    game.phase = 'over';
    game.winnerId = game.lastPlay.playerId;
    game.winnerName = game.lastPlay.playerName;
    game.lastEvent = { type: 'win', text: `${game.winnerName} elini bitirdi.`, at: Date.now() };
    return { ok: true, game };
  }

  // Remove picked cards from hand and put face-down on pile
  game.hands[playerId] = hand.filter(c => !ids.includes(c.id));
  game.pile.push(...picked);
  game.currentRank = targetRank;
  game.lastPlay = {
    playerId: active.id,
    playerName: active.name,
    cards: picked,
    declaredRank: targetRank,
    count: picked.length,
  };
  game.revealInfo = null;

  game.turnIdx = (game.turnIdx + 1) % game.seated.length;
  game.lastEvent = {
    type: 'play',
    by: active.name,
    byId: active.id,
    count: picked.length,
    rank: targetRank,
    text: `${active.name} kapalı ${picked.length} adet ${targetRank === 'J' ? 'Joker' : targetRank} attı.`,
    at: Date.now(),
  };
  return { ok: true, game };
}

export function passBlofTurn(game, playerId) {
  if (!game || game.type !== 'blof' || game.phase !== 'playing') {
    return { ok: false, error: 'Şu an pas geçilemez.' };
  }
  if (!game.lastPlay) {
    return { ok: false, error: 'İlk el pas geçilemez.' };
  }
  const active = game.seated[game.turnIdx];
  if (!active || active.id !== playerId) {
    return { ok: false, error: 'Sıra henüz sende değil.' };
  }

  // If the last player emptied their hand and wasn't challenged, they win!
  if ((game.hands[game.lastPlay.playerId] || []).length === 0) {
    game.phase = 'over';
    game.winnerId = game.lastPlay.playerId;
    game.winnerName = game.lastPlay.playerName;
    game.lastEvent = { type: 'win', text: `${game.winnerName} kazandı.`, at: Date.now() };
    return { ok: true, game };
  }

  game.turnIdx = (game.turnIdx + 1) % game.seated.length;

  // If turn came all the way back to the last player, pile is discarded and they start fresh!
  if (game.seated[game.turnIdx].id === game.lastPlay.playerId) {
    game.pile = [];
    game.currentRank = null;
    game.lastPlay = null;
    game.lastEvent = {
      type: 'clear',
      text: `Ortadaki kartlar kapandı. ${game.seated[game.turnIdx].name} yeni değer seçiyor.`,
      at: Date.now(),
    };
  } else {
    game.lastEvent = {
      type: 'pass',
      by: active.name,
      text: `${active.name} pas geçti.`,
      at: Date.now(),
    };
  }
  return { ok: true, game };
}

export function callBlofLie(game, challengerId) {
  if (!game || game.type !== 'blof' || game.phase !== 'playing' || !game.lastPlay) {
    return { ok: false, error: 'İtiraz edilecek bir hamle yok.' };
  }
  if (challengerId === game.lastPlay.playerId) {
    return { ok: false, error: 'Kendi hamline itiraz edemezsin.' };
  }
  const challenger = game.seated.find(p => p.id === challengerId);
  if (!challenger) return { ok: false, error: 'Oyuncu bulunamadı.' };

  const lp = game.lastPlay;
  const wasLie = lp.cards.some(c => c.rank !== lp.declaredRank);
  const pileCount = game.pile.length;

  const loserId = wasLie ? lp.playerId : challenger.id;
  const loserName = wasLie ? lp.playerName : challenger.name;
  const nextStarterId = wasLie ? challenger.id : lp.playerId;

  // Loser absorbs the entire table pile
  game.hands[loserId] = sortHand([...(game.hands[loserId] || []), ...game.pile]);
  game.pile = [];
  game.currentRank = null;
  game.lastPlay = null;

  game.revealInfo = {
    challengerName: challenger.name,
    accusedName: lp.playerName,
    declaredRank: lp.declaredRank,
    cards: lp.cards,
    wasLie,
    loserName,
    pileCount,
  };

  // If accused was honest AND had 0 cards left -> accused wins immediately!
  if (!wasLie && (game.hands[lp.playerId] || []).length === 0) {
    game.phase = 'over';
    game.winnerId = lp.playerId;
    game.winnerName = lp.playerName;
    game.lastEvent = {
      type: 'win',
      text: `Doğruymuş. ${lp.playerName} elini bitirip kazandı.`,
      at: Date.now(),
    };
    return { ok: true, game };
  }

  game.turnIdx = Math.max(0, game.seated.findIndex(p => p.id === nextStarterId));
  game.phase = 'reveal';
  game.lastEvent = {
    type: wasLie ? 'lieCaught' : 'lieWrong',
    text: wasLie
      ? `Yalan çıktı. ${lp.playerName} yerdeki ${pileCount} kartı aldı.`
      : `Doğruymuş. ${challenger.name} yerdeki ${pileCount} kartı aldı.`,
    at: Date.now(),
  };
  return { ok: true, game };
}

export function continueAfterReveal(game) {
  if (!game || game.type !== 'blof' || game.phase !== 'reveal') {
    return { ok: false, error: 'Devam edilecek ekran yok.' };
  }
  game.phase = 'playing';
  game.revealInfo = null;
  game.lastEvent = {
    type: 'resume',
    text: `Sıra ${game.seated[game.turnIdx].name} oyuncusunda.`,
    at: Date.now(),
  };
  return { ok: true, game };
}

export function serializeBlofForPlayer(game, viewerPlayerId) {
  if (!game || game.type !== 'blof') return game;
  const handCounts = {};
  for (const p of game.seated) {
    handCounts[p.id] = (game.hands[p.id] || []).length;
  }

  return {
    type: 'blof',
    matchId: game.matchId,
    hostId: game.hostId,
    freeRank: Boolean(game.freeRank),
    seated: game.seated,
    myHand: game.hands[viewerPlayerId] || [],
    handCounts,
    pileCount: game.pile.length,
    currentRank: game.currentRank,
    lastPlay: game.lastPlay
      ? {
          playerId: game.lastPlay.playerId,
          playerName: game.lastPlay.playerName,
          declaredRank: game.lastPlay.declaredRank,
          count: game.lastPlay.count,
        }
      : null,
    turnIdx: game.turnIdx,
    activePlayerId: game.seated[game.turnIdx]?.id || null,
    turnDeadlineAt: game.turnDeadlineAt || null,
    phase: game.phase,
    revealInfo: game.revealInfo,
    winnerId: game.winnerId,
    winnerName: game.winnerName,
    lastEvent: game.lastEvent,
  };
}
