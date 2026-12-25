import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPistiMatch, dealNewHand, playPistiCard, resolvePistiBluff, serializePistiForPlayer } from './pisti-engine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3456;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

// In-memory table-isolated live rooms (zero cost, zero dependencies)
// Keyed by normalized tableId (e.g. "MASA-04")
const rooms = new Map();

function normalizeTableId(raw) {
  return String(raw || 'MASA-04')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-_]/g, '-')
    .slice(0, 24) || 'MASA-04';
}

function getRoom(tableId) {
  const id = normalizeTableId(tableId);
  if (!rooms.has(id)) {
    rooms.set(id, {
      id,
      players: [], // { id, name, handConfig, joinedAt }
      clients: new Set(), // { res, playerId }
      disconnectTimers: new Map(), // playerId -> timeoutId
      game: null,
    });
  }
  return rooms.get(id);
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
      room.game = null;
    }
    if (room.players.length !== before) {
      broadcastRoom(room);
    }
  }, 15000);
  room.disconnectTimers.set(playerId, timer);
}

function serializeRoom(room, viewerPlayerId = '') {
  const serializedGame = room.game?.type === 'pisti'
    ? serializePistiForPlayer(room.game, viewerPlayerId)
    : room.game;
  return {
    id: room.id,
    players: room.players.map(p => ({ id: p.id, name: p.name, handConfig: p.handConfig || { gender: 'm', skin: 'bugday', polish: 'none' } })),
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

  // --- API: Table-Isolated Live Rooms ---
  const roomMatch = pathname.match(/^\/api\/rooms\/([^/]+)\/(stream|join|leave|state|pisti)$/);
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
        const rawHand = body.handConfig && typeof body.handConfig === 'object' ? body.handConfig : {};
        const handConfig = {
          gender: rawHand.gender === 'f' ? 'f' : 'm',
          skin: String(rawHand.skin || 'bugday').slice(0, 12),
          polish: String(rawHand.polish || 'none').slice(0, 12),
        };

        const existing = room.players.find(p => p.id === playerId);
        if (existing) {
          existing.name = name;
          existing.handConfig = handConfig;
        } else if (room.players.length < 10) {
          room.players.push({ id: playerId, name, handConfig, joinedAt: Date.now() });
        }
        broadcastRoom(room);
        return sendJson(res, 200, { ok: true, playerId, room: serializeRoom(room) });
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
          room.game = null;
        } else if (body.game) {
          room.game = {
            ...body.game,
            updatedAt: Date.now(),
          };
        }
        broadcastRoom(room);
        return sendJson(res, 200, { ok: true, room: serializeRoom(room) });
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
            return sendJson(res, 400, { ok: false, error: 'Pişti yalnızca tam 2 veya tam 4 kişiyle başlatılabilir.' });
          }
          room.game = createPistiMatch({
            players: room.players,
            hostId: playerId,
            targetScore: body.targetScore || 151,
            bluffEnabled: Boolean(body.bluffEnabled),
          });
          broadcastRoom(room);
          return sendJson(res, 200, { ok: true, room: serializeRoom(room, playerId) });
        }

        if (op === 'play') {
          const result = playPistiCard(room.game, playerId, body.cardId, Boolean(body.asBluff), body.playStyle || 'hirsli');
          if (!result.ok) {
            return sendJson(res, 400, { ok: false, error: result.error });
          }
          broadcastRoom(room);
          return sendJson(res, 200, { ok: true, room: serializeRoom(room, playerId) });
        }

        if (op === 'bluffDecision') {
          const result = resolvePistiBluff(room.game, playerId, body.decision);
          if (!result.ok) {
            return sendJson(res, 400, { ok: false, error: result.error });
          }
          broadcastRoom(room);
          return sendJson(res, 200, { ok: true, room: serializeRoom(room, playerId) });
        }

        if (op === 'nextHand') {
          if (!room.game || room.game.type !== 'pisti') {
            return sendJson(res, 400, { ok: false, error: 'Aktif Pişti oyunu yok.' });
          }
          dealNewHand(room.game);
          broadcastRoom(room);
          return sendJson(res, 200, { ok: true, room: serializeRoom(room, playerId) });
        }

        if (op === 'rematch') {
          if (room.players.length !== 2 && room.players.length !== 4) {
            return sendJson(res, 400, { ok: false, error: 'Rövanş için tam 2 veya tam 4 oyuncu gerekli.' });
          }
          room.game = createPistiMatch({
            players: room.players,
            hostId: room.game?.hostId || playerId,
            targetScore: room.game?.targetScore || 151,
            bluffEnabled: Boolean(room.game?.bluffEnabled),
          });
          broadcastRoom(room);
          return sendJson(res, 200, { ok: true, room: serializeRoom(room, playerId) });
        }

        return sendJson(res, 400, { ok: false, error: 'Geçersiz Pişti komutu.' });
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
