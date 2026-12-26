// MasaOyun — 2 Kişilik Canlı Amiral Battı Motoru (8x8 Mobil Uyumlu Tahta, Sunucu Bazlı Gizli Filo)

export const GRID_SIZE = 8;
export const SHIP_SPECS = [
  { id: 'amiral', name: 'Amiral Gemisi', size: 4 },
  { id: 'kruvazor', name: 'Kruvazör', size: 3 },
  { id: 'muhrip', name: 'Muhrip', size: 2 },
  { id: 'denizalti', name: 'Denizaltı', size: 2 },
];

function makeEmptyGrid() {
  return Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(0));
}

export function canPlaceShip(ships, row, col, size, horizontal, ignoreId = null) {
  const occupied = new Set();
  for (const s of ships) {
    if (s.id === ignoreId) continue;
    for (const [r, c] of s.cells) occupied.add(`${r},${c}`);
  }
  const cells = [];
  for (let i = 0; i < size; i++) {
    const r = horizontal ? row : row + i;
    const c = horizontal ? col + i : col;
    if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) return null;
    if (occupied.has(`${r},${c}`)) return null;
    cells.push([r, c]);
  }
  return cells;
}

export function generateRandomFleet() {
  const ships = [];
  for (const spec of SHIP_SPECS) {
    let placed = null;
    for (let attempt = 0; attempt < 200; attempt++) {
      const horizontal = Math.random() < 0.5;
      const maxR = horizontal ? GRID_SIZE - 1 : GRID_SIZE - spec.size;
      const maxC = horizontal ? GRID_SIZE - spec.size : GRID_SIZE - 1;
      const r = Math.floor(Math.random() * (maxR + 1));
      const c = Math.floor(Math.random() * (maxC + 1));
      const cells = canPlaceShip(ships, r, c, spec.size, horizontal);
      if (cells) {
        placed = { id: spec.id, name: spec.name, size: spec.size, cells, sunk: false };
        break;
      }
    }
    if (placed) ships.push(placed);
  }
  return ships;
}

export function createAmiralMatch({ players, hostId }) {
  const seated = players.slice(0, 2).map((p, idx) => ({
    id: p.id,
    name: p.name,
    seat: idx,
    profileConfig: p.profileConfig || null,
  }));

  const fleets = {};
  const shots = {}; // shots[shooterId] = 8x8 grid (0 unknown, 1 miss, 2 hit, 3 sunk)
  const ready = {};

  for (const p of seated) {
    fleets[p.id] = generateRandomFleet();
    shots[p.id] = makeEmptyGrid();
    ready[p.id] = false;
  }

  return {
    type: 'amiral',
    matchId: `amiral_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    hostId,
    gridSize: GRID_SIZE,
    seated,
    phase: 'setup', // setup | playing | over
    fleets,
    shots,
    ready,
    turnIdx: 0,
    winnerId: null,
    lastEvent: { type: 'setup', text: 'Gemilerini yerleştir ve hazır ol.', at: Date.now() },
  };
}

export function setAmiralFleet(game, playerId, rawShips) {
  if (!game || game.type !== 'amiral' || game.phase !== 'setup') {
    return { ok: false, error: 'Filo şu an değiştirilemez.' };
  }
  if (!game.seated.some(p => p.id === playerId)) {
    return { ok: false, error: 'Bu maçta oyuncu değilsin.' };
  }

  // Validate submitted ships strictly
  if (!Array.isArray(rawShips) || rawShips.length !== SHIP_SPECS.length) {
    return { ok: false, error: 'Tüm gemileri yerleştirmelisin.' };
  }

  const validated = [];
  const usedCells = new Set();
  for (const spec of SHIP_SPECS) {
    const found = rawShips.find(s => s && s.id === spec.id);
    if (!found || !Array.isArray(found.cells) || found.cells.length !== spec.size) {
      return { ok: false, error: `${spec.name} yerleşimi geçersiz.` };
    }
    const cleanCells = [];
    for (const pair of found.cells) {
      const r = Number(pair?.[0]);
      const c = Number(pair?.[1]);
      if (!Number.isInteger(r) || !Number.isInteger(c) || r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) {
        return { ok: false, error: 'Gemi tahta dışına taşmış.' };
      }
      const key = `${r},${c}`;
      if (usedCells.has(key)) return { ok: false, error: 'Gemiler üst üste binemez.' };
      usedCells.add(key);
      cleanCells.push([r, c]);
    }
    validated.push({ id: spec.id, name: spec.name, size: spec.size, cells: cleanCells, sunk: false });
  }

  game.fleets[playerId] = validated;
  game.ready[playerId] = true;

  if (game.seated.every(p => game.ready[p.id])) {
    game.phase = 'playing';
    game.turnIdx = Math.floor(Math.random() * 2);
    game.lastEvent = {
      type: 'start',
      text: `Savaş başladı. İlk atış ${game.seated[game.turnIdx].name} oyuncusunda.`,
      at: Date.now(),
    };
  } else {
    const p = game.seated.find(x => x.id === playerId);
    game.lastEvent = { type: 'ready', text: `${p?.name || 'Oyuncu'} filosunu hazırladı.`, at: Date.now() };
  }
  return { ok: true, game };
}

export function fireAmiralShot(game, playerId, row, col) {
  if (!game || game.type !== 'amiral' || game.phase !== 'playing') {
    return { ok: false, error: 'Atış için uygun aşama değil.' };
  }
  const active = game.seated[game.turnIdx];
  if (!active || active.id !== playerId) {
    return { ok: false, error: 'Sıra henüz sende değil.' };
  }
  const r = Number(row);
  const c = Number(col);
  if (!Number.isInteger(r) || !Number.isInteger(c) || r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) {
    return { ok: false, error: 'Geçersiz koordinat.' };
  }

  const myShots = game.shots[playerId];
  if (myShots[r][c] !== 0) {
    return { ok: false, error: 'Bu kareye zaten atış yapıldı.' };
  }

  const opp = game.seated[1 - game.turnIdx];
  const oppFleet = game.fleets[opp.id] || [];
  let hitShip = null;

  for (const ship of oppFleet) {
    if (ship.cells.some(([sr, sc]) => sr === r && sc === c)) {
      hitShip = ship;
      break;
    }
  }

  if (!hitShip) {
    myShots[r][c] = 1; // miss
    game.turnIdx = 1 - game.turnIdx;
    game.lastEvent = {
      type: 'miss',
      by: active.name,
      byId: active.id,
      row: r,
      col: c,
      text: `${active.name} karavana attı.`,
      at: Date.now(),
    };
    return { ok: true, game };
  }

  // Hit!
  myShots[r][c] = 2;
  const allCellsHit = hitShip.cells.every(([sr, sc]) => myShots[sr][sc] >= 2);
  if (allCellsHit) {
    hitShip.sunk = true;
    for (const [sr, sc] of hitShip.cells) {
      myShots[sr][sc] = 3; // sunk
    }
  }

  const allOppSunk = oppFleet.every(s => s.sunk);
  if (allOppSunk) {
    game.phase = 'over';
    game.winnerId = active.id;
    game.lastEvent = {
      type: 'win',
      by: active.name,
      byId: active.id,
      row: r,
      col: c,
      shipName: hitShip.name,
      text: `${active.name} tüm filoyu batırdı.`,
      at: Date.now(),
    };
  } else {
    // Classic competitive rule: a hit keeps your turn!
    game.lastEvent = {
      type: allCellsHit ? 'sunk' : 'hit',
      by: active.name,
      byId: active.id,
      row: r,
      col: c,
      shipName: hitShip.name,
      text: allCellsHit ? `${active.name} ${hitShip.name} batırdı.` : `${active.name} isabet ettirdi.`,
      at: Date.now(),
    };
  }

  return { ok: true, game };
}

export function serializeAmiralForPlayer(game, viewerPlayerId) {
  if (!game || game.type !== 'amiral') return game;
  const opp = game.seated.find(p => p.id !== viewerPlayerId);
  const myFleet = game.fleets[viewerPlayerId] || [];
  const oppFleet = opp ? (game.fleets[opp.id] || []) : [];

  // Only reveal opponent's sunk ships (or all ships when match is over)
  const visibleOppShips = oppFleet
    .filter(s => s.sunk || game.phase === 'over')
    .map(s => ({ id: s.id, name: s.name, size: s.size, sunk: s.sunk, cells: s.cells }));

  return {
    type: 'amiral',
    matchId: game.matchId,
    hostId: game.hostId,
    gridSize: game.gridSize,
    seated: game.seated,
    phase: game.phase,
    ready: game.ready,
    turnIdx: game.turnIdx,
    activePlayerId: game.seated[game.turnIdx]?.id || null,
    turnDeadlineAt: game.turnDeadlineAt || null,
    winnerId: game.winnerId,
    myFleet,
    myShots: game.shots[viewerPlayerId] || makeEmptyGrid(),
    oppShots: opp ? (game.shots[opp.id] || makeEmptyGrid()) : makeEmptyGrid(),
    oppRemainingShips: oppFleet.filter(s => !s.sunk).length,
    myRemainingShips: myFleet.filter(s => !s.sunk).length,
    visibleOppShips,
    lastEvent: game.lastEvent,
  };
}
