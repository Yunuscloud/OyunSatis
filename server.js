import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPistiMatch, dealNewHand, playPistiCard, resolvePistiBluff, serializePistiForPlayer } from './pisti-engine.js';
import { createAmiralMatch, setAmiralFleet, fireAmiralShot, serializeAmiralForPlayer } from './amiral-engine.js';
import { createBlofMatch, playBlofCards, passBlofTurn, callBlofLie, continueAfterReveal, serializeBlofForPlayer } from './blof-engine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3456;
const CAFE_CONFIG_PATH = path.join(__dirname, 'cafe-config.json');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

const DEFAULT_HAND = {
  gender: 'm',
  skin: 'bugday',
  sleeve: 'antrasit',
  accessory: 'none',
  polish: 'none',
  nailLength: 'kisa',
};

const DEFAULT_PROFILE = {
  frame: 'klasik',
  badge: 'none',
};

let cafeConfig = {
  cafeName: 'MasaOyun Kafe',
  tableCount: 12,
  tablePrefix: 'MASA',
  sessionMinutes: 120,
};

try {
  if (fs.existsSync(CAFE_CONFIG_PATH)) {
    const saved = JSON.parse(fs.readFileSync(CAFE_CONFIG_PATH, 'utf8'));
    if (saved && typeof saved === 'object') {
      cafeConfig = { ...cafeConfig, ...saved };
    }
  }
} catch (_) {}

function persistCafeConfig() {
  try {
    fs.writeFileSync(CAFE_CONFIG_PATH, JSON.stringify(cafeConfig, null, 2), 'utf8');
  } catch (_) {}
}

// In-memory table-isolated live rooms (zero cost, zero dependencies)
const rooms = new Map();

function normalizeTableId(raw) {
  return String(raw || 'MASA-04')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-_]/g, '-')
    .slice(0, 24) || 'MASA-04';
}

function sanitizeHandConfig(raw) {
  const obj = raw && typeof raw === 'object' ? raw : {};
  const gender = obj.gender === 'f' ? 'f' : 'm';
  return {
    gender,
    skin: String(obj.skin || 'bugday').slice(0, 12),
    sleeve: String(obj.sleeve || (gender === 'f' ? 'bordo' : 'antrasit')).slice(0, 12),
    accessory: String(obj.accessory || 'none').slice(0, 12),
    polish: gender === 'f' ? String(obj.polish || 'none').slice(0, 12) : 'none',
    nailLength: gender === 'f' && obj.nailLength === 'uzun' ? 'uzun' : 'kisa',
    pistiAnim: String(obj.pistiAnim || 'auto').slice(0, 20),
  };
}

function sanitizeProfileConfig(raw) {
  const obj = raw && typeof raw === 'object' ? raw : {};
  return {
    frame: String(obj.frame || 'klasik').slice(0, 14),
    badge: String(obj.badge || 'none').slice(0, 14),
  };
}

function getRoom(tableId) {
  const id = normalizeTableId(tableId);
  if (!rooms.has(id)) {
    rooms.set(id, {
      id,
      players: [], // { id, name, handConfig, profileConfig, joinedAt }
      clients: new Set(), // { res, playerId }
      disconnectTimers: new Map(),
      leaderboard: new Map(),
      recordedMatches: new Set(),
      lastReactByPlayer: new Map(),
      turnTimer: null,
      game: null,
    });
  }
  return rooms.get(id);
}

const TURN_TIMEOUT_MS = 10000;

function clearTurnTimeout(room) {
  if (room.turnTimer) {
    clearTimeout(room.turnTimer);
    room.turnTimer = null;
  }
  if (room.game) {
    room.game.turnDeadlineAt = null;
  }
}

function findDortluWinnerServer(board, rows, cols) {
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const val = board[r][c];
      if (!val) continue;
      for (const [dr, dc] of dirs) {
        const cells = [[r, c]];
        for (let k = 1; k < 4; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && board[nr][nc] === val) {
            cells.push([nr, nc]);
          }
        }
        if (cells.length === 4) return { winner: val, cells };
      }
    }
  }
  const full = board[0].every(v => v !== 0);
  return full ? { winner: 3, cells: [] } : { winner: 0, cells: [] };
}

function scheduleTurnTimeout(room, extraDelayMs = 0) {
  clearTurnTimeout(room);
  const g = room.game;
  if (!g) return;

  let ms = 0;
  let handler = null;

  if (g.type === 'pisti') {
    if (g.phase === 'playing') {
      ms = TURN_TIMEOUT_MS + extraDelayMs;
      handler = () => {
        const active = g.seated[g.turnIdx];
        const hand = active ? (g.hands[active.id] || []) : [];
        if (!active || hand.length === 0) return;
        const card = hand[0];
        const res = playPistiCard(g, active.id, card.id, false, 'sakin', true);
        if (res.ok) {
          maybeRecordPistiVictory(room);
          scheduleTurnTimeout(room);
          broadcastRoom(room);
        }
      };
    } else if (g.phase === 'bluffChallenge' && g.pendingBluff) {
      ms = TURN_TIMEOUT_MS;
      handler = () => {
        const res = resolvePistiBluff(g, g.pendingBluff.challengerId, 'accept');
        if (res.ok) {
          maybeRecordPistiVictory(room);
          scheduleTurnTimeout(room);
          broadcastRoom(room);
        }
      };
    }
  } else if (g.type === 'blof') {
    if (g.phase === 'playing') {
      ms = TURN_TIMEOUT_MS;
      handler = () => {
        const active = g.seated[g.turnIdx];
        const hand = active ? (g.hands[active.id] || []) : [];
        if (!active || hand.length === 0) return;
        const matching = g.currentRank ? hand.find(c => c.rank === g.currentRank) : null;
        const chosen = matching || hand[0];
        const rank = g.freeRank ? chosen.rank : (g.currentRank || chosen.rank);
        const res = playBlofCards(g, active.id, [chosen.id], rank);
        if (res.ok) {
          maybeRecordBlofVictory(room);
          scheduleTurnTimeout(room);
          broadcastRoom(room);
        }
      };
    } else if (g.phase === 'reveal') {
      ms = 8000;
      handler = () => {
        const res = continueAfterReveal(g);
        if (res.ok) {
          scheduleTurnTimeout(room);
          broadcastRoom(room);
        }
      };
    }
  } else if (g.type === 'amiral') {
    if (g.phase === 'setup') {
      ms = 15000;
      handler = () => {
        for (const p of g.seated) {
          if (!g.ready[p.id]) {
            setAmiralFleet(g, p.id, g.fleets[p.id]);
          }
        }
        scheduleTurnTimeout(room);
        broadcastRoom(room);
      };
    } else if (g.phase === 'playing') {
      ms = TURN_TIMEOUT_MS;
      handler = () => {
        const active = g.seated[g.turnIdx];
        if (!active) return;
        const grid = g.shots[active.id] || [];
        const open = [];
        for (let r = 0; r < g.gridSize; r++) {
          for (let c = 0; c < g.gridSize; c++) {
            if (grid[r]?.[c] === 0) open.push([r, c]);
          }
        }
        if (open.length === 0) return;
        const [r, c] = open[Math.floor(Math.random() * open.length)];
        const res = fireAmiralShot(g, active.id, r, c);
        if (res.ok) {
          maybeRecordAmiralVictory(room);
          scheduleTurnTimeout(room);
          broadcastRoom(room);
        }
      };
    }
  } else if (g.type === 'dortlu' && g.winner === 0 && Array.isArray(g.board)) {
    ms = TURN_TIMEOUT_MS;
    handler = () => {
      const cols = g.cols || 7;
      const rows = g.rows || 6;
      const center = Math.floor(cols / 2);
      const colOrder = Array.from({ length: cols }, (_, i) => i).sort((a, b) => Math.abs(a - center) - Math.abs(b - center));
      const validCol = colOrder.find(c => g.board[0]?.[c] === 0);
      if (validCol === undefined) return;
      let targetRow = -1;
      for (let r = rows - 1; r >= 0; r--) {
        if (g.board[r][validCol] === 0) { targetRow = r; break; }
      }
      if (targetRow === -1) return;
      g.board[targetRow][validCol] = g.turn;
      const res = findDortluWinnerServer(g.board, rows, cols);
      if (res.winner === 1) g.score1 = (g.score1 || 0) + 1;
      if (res.winner === 2) g.score2 = (g.score2 || 0) + 1;
      g.winner = res.winner;
      g.winCells = res.cells;
      if (res.winner === 0) g.turn = g.turn === 1 ? 2 : 1;
      g.updatedAt = Date.now();
      const neededWins = Math.ceil((g.bestOf || 1) / 2);
      if ((g.score1 >= neededWins || g.score2 >= neededWins) && g.matchId) {
        const p1Won = g.score1 >= neededWins;
        recordLeaderboardEntries(room, g.matchId, [
          { id: g.p1Id, name: g.p1Name, won: p1Won, points: g.score1 * 10 },
          { id: g.p2Id, name: g.p2Name, won: !p1Won, points: g.score2 * 10 },
        ]);
      }
      scheduleTurnTimeout(room);
      broadcastRoom(room);
    };
  } else if (g.type === 'ciz-bil' && g.stage === 'chooseWord' && Array.isArray(g.wordChoices) && g.wordChoices.length > 0) {
    ms = TURN_TIMEOUT_MS;
    handler = () => {
      const chosen = g.wordChoices[0];
      g.stage = 'drawing';
      g.word = chosen;
      g.actions = [];
      g.guessedIds = [];
      g.roundDeltas = {};
      g.teamRoundDeltas = {};
      g.turnEndsAt = Date.now() + (g.duration || 60) * 1000;
      g.updatedAt = Date.now();
      g.messages = [{ name: 'Masa', text: 'Süre doldu, kelime otomatik seçildi.', hit: false }];
      clearTurnTimeout(room);
      broadcastRoom(room);
    };
  }

  if (ms > 0 && handler) {
    g.turnDeadlineAt = Date.now() + ms;
    room.turnTimer = setTimeout(() => {
      room.turnTimer = null;
      if (room.game !== g) return;
      try { handler(); } catch (_) {}
    }, ms);
  }
}

function recordLeaderboardEntries(room, matchId, entries) {
  const key = String(matchId || '').slice(0, 64);
  if (key && room.recordedMatches.has(key)) return false;
  if (key) room.recordedMatches.add(key);

  for (const e of entries) {
    if (!e || !e.name) continue;
    const pid = String(e.id || e.name).slice(0, 40);
    const cur = room.leaderboard.get(pid) || {
      id: pid,
      name: String(e.name).slice(0, 18),
      wins: 0,
      points: 0,
      games: 0,
    };
    cur.name = String(e.name).slice(0, 18);
    cur.wins += e.won ? 1 : 0;
    cur.points += Math.max(0, Math.round(Number(e.points) || 0));
    cur.games += 1;
    room.leaderboard.set(pid, cur);
  }
  return true;
}

function maybeRecordPistiVictory(room) {
  const g = room.game;
  if (!g || g.type !== 'pisti' || g.phase !== 'matchOver' || g.winnerSide === null) return;
  const entries = g.seated.map(p => ({
    id: p.id,
    name: p.name,
    won: p.teamIdx === g.winnerSide,
    points: g.sides[p.teamIdx]?.score || 0,
  }));
  recordLeaderboardEntries(room, g.matchId, entries);
}

function maybeRecordAmiralVictory(room) {
  const g = room.game;
  if (!g || g.type !== 'amiral' || g.phase !== 'over' || !g.winnerId) return;
  const entries = g.seated.map(p => ({
    id: p.id,
    name: p.name,
    won: p.id === g.winnerId,
    points: p.id === g.winnerId ? 25 : 5,
  }));
  recordLeaderboardEntries(room, g.matchId, entries);
}

function maybeRecordBlofVictory(room) {
  const g = room.game;
  if (!g || g.type !== 'blof' || g.phase !== 'over' || !g.winnerId) return;
  const entries = g.seated.map(p => ({
    id: p.id,
    name: p.name,
    won: p.id === g.winnerId,
    points: p.id === g.winnerId ? 25 : 5,
  }));
  recordLeaderboardEntries(room, g.matchId, entries);
}

function serializeLeaderboard(room) {
  return Array.from(room.leaderboard.values())
    .sort((a, b) => (b.wins - a.wins) || (b.points - a.points) || a.name.localeCompare(b.name, 'tr'))
    .slice(0, 10);
}

function cancelPlayerDisconnect(room, playerId) {
  if (!playerId) return;
  const existing = room.disconnectTimers.get(playerId);
  if (existing) {
    clearTimeout(existing);
    room.disconnectTimers.delete(playerId);
  }
}

function schedulePlayerDisconnect(room, playerId) {
  if (!playerId) return;
  cancelPlayerDisconnect(room, playerId);
  const timer = setTimeout(() => {
    room.disconnectTimers.delete(playerId);
    const stillConnected = Array.from(room.clients).some(c => c.playerId === playerId);
    if (stillConnected) return;
    const before = room.players.length;
    room.players = room.players.filter(p => p.id !== playerId);
    if (room.players.length === 0) {
      clearTurnTimeout(room);
      room.game = null;
    }
    if (room.players.length !== before) {
      broadcastRoom(room);
    }
  }, 15000);
  room.disconnectTimers.set(playerId, timer);
}

function serializeRoom(room, viewerPlayerId = '') {
  let serializedGame = room.game;
  if (room.game?.type === 'pisti') {
    serializedGame = serializePistiForPlayer(room.game, viewerPlayerId);
  } else if (room.game?.type === 'amiral') {
    serializedGame = serializeAmiralForPlayer(room.game, viewerPlayerId);
  } else if (room.game?.type === 'blof') {
    serializedGame = serializeBlofForPlayer(room.game, viewerPlayerId);
  }

  return {
    id: room.id,
    players: room.players.map(p => ({
      id: p.id,
      name: p.name,
      handConfig: p.handConfig || DEFAULT_HAND,
      profileConfig: p.profileConfig || DEFAULT_PROFILE,
    })),
    leaderboard: serializeLeaderboard(room),
    game: serializedGame,
    serverTime: Date.now(),
  };
}

function broadcastRoom(room) {
  for (const client of room.clients) {
    try {
      const payload = `data: ${JSON.stringify(serializeRoom(room, client.playerId))}\n\n`;
      client.res.write(payload);
    } catch (_) {
      room.clients.delete(client);
    }
  }
}

function broadcastReaction(room, reaction) {
  const payload = `event: reaction\ndata: ${JSON.stringify(reaction)}\n\n`;
  for (const client of room.clients) {
    try {
      client.res.write(payload);
    } catch (_) {
      room.clients.delete(client);
    }
  }
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => {
      data += chunk;
      if (data.length > 1024 * 1024) {
        reject(new Error('Body too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, obj) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(obj));
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  const pathname = urlObj.pathname;

  // --- API: Cafe Owner Business Config ---
  if (pathname === '/api/cafe-config') {
    if (req.method === 'GET') {
      const activeTables = Array.from(rooms.values())
        .filter(r => r.players.length > 0)
        .map(r => ({ id: r.id, players: r.players.length, game: r.game?.type || null }));
      return sendJson(res, 200, { ok: true, config: cafeConfig, activeTables });
    }
    if (req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const cafeName = String(body.cafeName || cafeConfig.cafeName).trim().slice(0, 36) || 'MasaOyun Kafe';
        const tableCount = Math.max(1, Math.min(60, Math.round(Number(body.tableCount) || cafeConfig.tableCount)));
        const tablePrefix = String(body.tablePrefix || cafeConfig.tablePrefix)
          .trim()
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '')
          .slice(0, 10) || 'MASA';
        const sessionMinutes = [60, 90, 120, 180, 240].includes(Number(body.sessionMinutes))
          ? Number(body.sessionMinutes)
          : cafeConfig.sessionMinutes;

        cafeConfig = { cafeName, tableCount, tablePrefix, sessionMinutes };
        persistCafeConfig();
        return sendJson(res, 200, { ok: true, config: cafeConfig });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }
  }

  // --- API: Table-Isolated Live Rooms ---
  const roomMatch = pathname.match(/^\/api\/rooms\/([^/]+)\/(stream|join|leave|state|pisti|amiral|blof|score|react)$/);
  if (roomMatch) {
    const tableId = decodeURIComponent(roomMatch[1]);
    const action = roomMatch[2];
    const room = getRoom(tableId);

    if (action === 'stream' && req.method === 'GET') {
      const playerId = urlObj.searchParams.get('playerId') || '';
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      });
      const client = { res, playerId };
      room.clients.add(client);
      cancelPlayerDisconnect(room, playerId);
      res.write(`data: ${JSON.stringify(serializeRoom(room, playerId))}\n\n`);

      const keepAlive = setInterval(() => {
        try {
          res.write(': ping\n\n');
        } catch (_) {
          clearInterval(keepAlive);
          room.clients.delete(client);
          schedulePlayerDisconnect(room, playerId);
        }
      }, 20000);

      req.on('close', () => {
        clearInterval(keepAlive);
        room.clients.delete(client);
        schedulePlayerDisconnect(room, playerId);
      });
      return;
    }

    if (action === 'join' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const playerId = String(body.playerId || '').slice(0, 40) || `p_${Math.random().toString(36).slice(2, 9)}`;
        const name = String(body.name || 'Misafir').trim().slice(0, 18) || 'Misafir';
        const handConfig = sanitizeHandConfig(body.handConfig);
        const profileConfig = sanitizeProfileConfig(body.profileConfig);

        const existing = room.players.find(p => p.id === playerId);
        if (existing) {
          existing.name = name;
          existing.handConfig = handConfig;
          existing.profileConfig = profileConfig;
        } else if (room.players.length < 10) {
          room.players.push({ id: playerId, name, handConfig, profileConfig, joinedAt: Date.now() });
        }
        const lbEntry = room.leaderboard.get(playerId);
        if (lbEntry) lbEntry.name = name;

        broadcastRoom(room);
        return sendJson(res, 200, { ok: true, playerId, room: serializeRoom(room, playerId) });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }

    if (action === 'leave' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        cancelPlayerDisconnect(room, body.playerId);
        room.players = room.players.filter(p => p.id !== body.playerId);
        if (room.players.length === 0) {
          clearTurnTimeout(room);
          room.game = null;
        }
        broadcastRoom(room);
        return sendJson(res, 200, { ok: true, room: serializeRoom(room, body.playerId) });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }

    if (action === 'state' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        if (body.clear) {
          clearTurnTimeout(room);
          room.game = null;
        } else if (body.game) {
          room.game = {
            ...body.game,
            updatedAt: Date.now(),
          };
          scheduleTurnTimeout(room);
        }
        broadcastRoom(room);
        return sendJson(res, 200, { ok: true, room: serializeRoom(room) });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }

    if (action === 'score' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        if (body.reset) {
          room.leaderboard.clear();
          room.recordedMatches.clear();
          broadcastRoom(room);
          return sendJson(res, 200, { ok: true, room: serializeRoom(room, body.playerId) });
        }
        const entries = Array.isArray(body.entries) ? body.entries : [];
        const changed = recordLeaderboardEntries(room, body.matchId, entries);
        if (changed) broadcastRoom(room);
        return sendJson(res, 200, { ok: true, room: serializeRoom(room, body.playerId) });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }

    if (action === 'react' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const playerId = String(body.playerId || '').slice(0, 40);
        const text = String(body.text || '').trim().slice(0, 24);
        if (!playerId || !text) {
          return sendJson(res, 400, { ok: false, error: 'Geçersiz tepki.' });
        }
        const now = Date.now();
        const prev = room.lastReactByPlayer.get(playerId) || 0;
        if (now - prev < 800) {
          return sendJson(res, 200, { ok: true, throttled: true });
        }
        room.lastReactByPlayer.set(playerId, now);
        const player = room.players.find(p => p.id === playerId);
        const reaction = {
          id: `${now}_${Math.random().toString(36).slice(2, 6)}`,
          playerId,
          name: player?.name || String(body.name || 'Oyuncu').slice(0, 18),
          text,
          at: now,
        };
        broadcastReaction(room, reaction);
        return sendJson(res, 200, { ok: true, reaction });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }

    if (action === 'pisti' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const op = body.op;
        const playerId = String(body.playerId || '');

        if (op === 'start') {
          if (room.players.length !== 2 && room.players.length !== 4) {
            return sendJson(res, 400, { ok: false, error: 'Pişti yalnızca 2 veya 4 kişiyle başlatılabilir.' });
          }
          room.game = createPistiMatch({
            players: room.players,
            hostId: playerId,
            targetScore: body.targetScore || 151,
            bluffEnabled: Boolean(body.bluffEnabled),
            teamOrder: Array.isArray(body.teamOrder) ? body.teamOrder : null,
          });
          scheduleTurnTimeout(room, 1800);
          broadcastRoom(room);
          return sendJson(res, 200, { ok: true, room: serializeRoom(room, playerId) });
        }

        if (op === 'play') {
          const result = playPistiCard(room.game, playerId, body.cardId, Boolean(body.asBluff), body.playStyle || 'hirsli');
          if (!result.ok) return sendJson(res, 400, { ok: false, error: result.error });
          maybeRecordPistiVictory(room);
          const extra = room.game.lastEvent?.type === 'pisti' || room.game.lastEvent?.type === 'doublePisti' ? 3000 : 0;
          scheduleTurnTimeout(room, extra);
          broadcastRoom(room);
          return sendJson(res, 200, { ok: true, room: serializeRoom(room, playerId) });
        }

        if (op === 'bluffDecision') {
          const result = resolvePistiBluff(room.game, playerId, body.decision);
          if (!result.ok) return sendJson(res, 400, { ok: false, error: result.error });
          maybeRecordPistiVictory(room);
          scheduleTurnTimeout(room);
          broadcastRoom(room);
          return sendJson(res, 200, { ok: true, room: serializeRoom(room, playerId) });
        }

        if (op === 'nextHand') {
          if (!room.game || room.game.type !== 'pisti') {
            return sendJson(res, 400, { ok: false, error: 'Aktif Pişti oyunu yok.' });
          }
          dealNewHand(room.game);
          scheduleTurnTimeout(room, 1800);
          broadcastRoom(room);
          return sendJson(res, 200, { ok: true, room: serializeRoom(room, playerId) });
        }

        if (op === 'rematch') {
          if (room.players.length !== 2 && room.players.length !== 4) {
            return sendJson(res, 400, { ok: false, error: 'Rövanş için 2 veya 4 oyuncu gerekli.' });
          }
          room.game = createPistiMatch({
            players: room.players,
            hostId: room.game?.hostId || playerId,
            targetScore: room.game?.targetScore || 151,
            bluffEnabled: Boolean(room.game?.bluffEnabled),
            teamOrder: room.game?.teamOrder || null,
          });
          scheduleTurnTimeout(room, 1800);
          broadcastRoom(room);
          return sendJson(res, 200, { ok: true, room: serializeRoom(room, playerId) });
        }

        if (op === 'demoAnim') {
          if (!room.game || room.game.type !== 'pisti') {
            return sendJson(res, 400, { ok: false, error: 'Aktif Pişti oyunu yok.' });
          }
          const g = room.game;
          const actor = g.seated[0];
          const partner = g.seated.find(p => p.teamIdx === actor.teamIdx && p.id !== actor.id) || g.seated[1];
          const isDouble = Boolean(body.isDouble);
          const rank = isDouble ? 'J' : 'K';
          g.lastEvent = {
            type: isDouble ? 'doublePisti' : 'pisti',
            by: actor.name,
            byId: actor.id,
            byHand: actor.handConfig,
            partnerId: partner?.id,
            partnerName: partner?.name,
            partnerHand: partner?.handConfig,
            pistiAnim: String(body.anim || 'partnerRingSlap'),
            sideIdx: actor.teamIdx,
            style: 'hirsli',
            card: { id: `${rank}♥`, rank, suit: '♥' },
            prevTopCard: { id: `${rank}♠`, rank, suit: '♠' },
            capturedCount: 2,
            beforeCount: 1,
            text: isDouble ? `${actor.name} Joker ile Pişti yaptı (+20)` : `${actor.name} Pişti yaptı (+10)`,
            at: Date.now(),
          };
          broadcastRoom(room);
          return sendJson(res, 200, { ok: true });
        }

        return sendJson(res, 400, { ok: false, error: 'Geçersiz Pişti komutu.' });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }

    if (action === 'amiral' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const op = body.op;
        const playerId = String(body.playerId || '');

        if (op === 'start' || op === 'rematch') {
          if (room.players.length < 2) {
            return sendJson(res, 400, { ok: false, error: 'Amiral Battı için 2 oyuncu gerekli.' });
          }
          room.game = createAmiralMatch({ players: room.players, hostId: room.game?.hostId || playerId });
          scheduleTurnTimeout(room);
          broadcastRoom(room);
          return sendJson(res, 200, { ok: true, room: serializeRoom(room, playerId) });
        }

        if (op === 'setFleet') {
          const result = setAmiralFleet(room.game, playerId, body.ships);
          if (!result.ok) return sendJson(res, 400, { ok: false, error: result.error });
          if (room.game.phase === 'playing') scheduleTurnTimeout(room);
          broadcastRoom(room);
          return sendJson(res, 200, { ok: true, room: serializeRoom(room, playerId) });
        }

        if (op === 'fire') {
          const result = fireAmiralShot(room.game, playerId, body.row, body.col);
          if (!result.ok) return sendJson(res, 400, { ok: false, error: result.error });
          maybeRecordAmiralVictory(room);
          scheduleTurnTimeout(room);
          broadcastRoom(room);
          return sendJson(res, 200, { ok: true, room: serializeRoom(room, playerId) });
        }

        return sendJson(res, 400, { ok: false, error: 'Geçersiz Amiral Battı komutu.' });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }

    if (action === 'blof' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const op = body.op;
        const playerId = String(body.playerId || '');

        if (op === 'start' || op === 'rematch') {
          if (room.players.length < 2 || room.players.length > 6) {
            return sendJson(res, 400, { ok: false, error: 'Blöf 2 ile 6 kişi arasında oynanır.' });
          }
          const freeRank = op === 'rematch' ? Boolean(room.game?.freeRank) : Boolean(body.freeRank);
          room.game = createBlofMatch({ players: room.players, hostId: room.game?.hostId || playerId, freeRank });
          scheduleTurnTimeout(room);
          broadcastRoom(room);
          return sendJson(res, 200, { ok: true, room: serializeRoom(room, playerId) });
        }

        if (op === 'play') {
          const result = playBlofCards(room.game, playerId, body.cardIds, body.declaredRank);
          if (!result.ok) return sendJson(res, 400, { ok: false, error: result.error });
          maybeRecordBlofVictory(room);
          scheduleTurnTimeout(room);
          broadcastRoom(room);
          return sendJson(res, 200, { ok: true, room: serializeRoom(room, playerId) });
        }

        if (op === 'pass') {
          const result = passBlofTurn(room.game, playerId);
          if (!result.ok) return sendJson(res, 400, { ok: false, error: result.error });
          maybeRecordBlofVictory(room);
          scheduleTurnTimeout(room);
          broadcastRoom(room);
          return sendJson(res, 200, { ok: true, room: serializeRoom(room, playerId) });
        }

        if (op === 'callLie') {
          const result = callBlofLie(room.game, playerId);
          if (!result.ok) return sendJson(res, 400, { ok: false, error: result.error });
          maybeRecordBlofVictory(room);
          scheduleTurnTimeout(room);
          broadcastRoom(room);
          return sendJson(res, 200, { ok: true, room: serializeRoom(room, playerId) });
        }

        if (op === 'continue') {
          const result = continueAfterReveal(room.game);
          if (!result.ok) return sendJson(res, 400, { ok: false, error: result.error });
          scheduleTurnTimeout(room);
          broadcastRoom(room);
          return sendJson(res, 200, { ok: true, room: serializeRoom(room, playerId) });
        }

        return sendJson(res, 400, { ok: false, error: 'Geçersiz Blöf komutu.' });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }

    if (action === 'state' && req.method === 'GET') {
      return sendJson(res, 200, { ok: true, room: serializeRoom(room) });
    }
  }

  // --- Static File Serving ---
  const filePath = path.join(__dirname, pathname === '/' ? 'index.html' : pathname);
  if (!filePath.startsWith(__dirname)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(data);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`MasaOyun server running at http://127.0.0.1:${PORT}`);
});
