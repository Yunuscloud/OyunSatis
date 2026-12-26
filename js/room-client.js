// MasaOyun — Table-Isolated Live Room Client (SSE + JSON POST)
// Connects players at the same cafe table (e.g. MASA-04) in real time with zero external dependencies.

const PLAYER_ID_KEY = 'masaoyun_player_id_v1';
const PLAYER_NAME_KEY = 'masaoyun_player_name_v1';

class TableRoomClient {
  constructor() {
    this.tableId = 'MASA-04';
    this.playerId = this._getOrCreatePlayerId();
    this.playerName = localStorage.getItem(PLAYER_NAME_KEY) || '';
    this.roomState = { id: this.tableId, players: [], leaderboard: [], game: null };
    this.eventSource = null;
    this.listeners = new Set();
    this.reactionListeners = new Set();
    this.connected = false;
  }

  _getOrCreatePlayerId() {
    let id = sessionStorage.getItem(PLAYER_ID_KEY);
    if (!id) {
      id = `oyuncu_${Math.random().toString(36).slice(2, 9)}`;
      sessionStorage.setItem(PLAYER_ID_KEY, id);
    }
    return id;
  }

  normalizeTableId(raw) {
    return String(raw || 'MASA-04')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9-_]/g, '-')
      .slice(0, 24) || 'MASA-04';
  }

  connect(tableCode) {
    const nextId = this.normalizeTableId(tableCode);
    if (this.eventSource && this.tableId === nextId) return;

    this.disconnect();
    this.tableId = nextId;

    try {
      const url = `/api/rooms/${encodeURIComponent(this.tableId)}/stream?playerId=${encodeURIComponent(this.playerId)}`;
      this.eventSource = new EventSource(url);
      this.eventSource.onopen = () => {
        this.connected = true;
        this._emit();
      };
      this.eventSource.onmessage = (ev) => {
        try {
          this.roomState = JSON.parse(ev.data);
          this.connected = true;
          this._emit();
        } catch (_) {}
      };
      this.eventSource.addEventListener('reaction', (ev) => {
        try {
          const reaction = JSON.parse(ev.data);
          for (const fn of this.reactionListeners) {
            try { fn(reaction); } catch (_) {}
          }
        } catch (_) {}
      });
      this.eventSource.onerror = () => {
        this.connected = false;
        this._emit();
      };
    } catch (_) {
      this.connected = false;
    }
  }

  disconnect() {
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
    this.connected = false;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  subscribeReactions(fn) {
    this.reactionListeners.add(fn);
    return () => this.reactionListeners.delete(fn);
  }

  _emit() {
    for (const fn of this.listeners) {
      try {
        fn(this.roomState, this.connected);
      } catch (_) {}
    }
  }

  isJoined() {
    return this.roomState.players.some(p => p.id === this.playerId);
  }

  async join(name, handConfig = null, profileConfig = null) {
    const cleanName = String(name || '').trim().slice(0, 18);
    if (!cleanName) return false;
    this.playerName = cleanName;
    localStorage.setItem(PLAYER_NAME_KEY, cleanName);
    const res = await fetch(`/api/rooms/${encodeURIComponent(this.tableId)}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerId: this.playerId, name: cleanName, handConfig, profileConfig }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.room) {
        this.roomState = data.room;
        this._emit();
      }
      return true;
    }
    return false;
  }

  async leave() {
    const res = await fetch(`/api/rooms/${encodeURIComponent(this.tableId)}/leave`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerId: this.playerId }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.room) {
        this.roomState = data.room;
        this._emit();
      }
    }
  }

  async pushGameState(gameObj) {
    const res = await fetch(`/api/rooms/${encodeURIComponent(this.tableId)}/state`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ game: gameObj }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.room) {
        this.roomState = data.room;
        this._emit();
      }
    }
  }

  async clearGameState() {
    await fetch(`/api/rooms/${encodeURIComponent(this.tableId)}/state`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clear: true }),
    });
  }

  async reportScore(matchId, entries) {
    const res = await fetch(`/api/rooms/${encodeURIComponent(this.tableId)}/score`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerId: this.playerId, matchId, entries }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.room) {
        this.roomState = data.room;
        this._emit();
      }
    }
  }

  async resetLeaderboard() {
    const res = await fetch(`/api/rooms/${encodeURIComponent(this.tableId)}/score`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerId: this.playerId, reset: true }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.room) {
        this.roomState = data.room;
        this._emit();
      }
    }
  }

  async sendReaction(text) {
    await fetch(`/api/rooms/${encodeURIComponent(this.tableId)}/react`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerId: this.playerId, name: this.playerName, text }),
    }).catch(() => {});
  }

  async pistiAction(payload) {
    const res = await fetch(`/api/rooms/${encodeURIComponent(this.tableId)}/pisti`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, playerId: this.playerId }),
    });
    const data = await res.json().catch(() => ({ ok: false, error: 'Sunucu hatası' }));
    if (res.ok && data.room) {
      this.roomState = data.room;
      this._emit();
    }
    return data;
  }

  async amiralAction(payload) {
    const res = await fetch(`/api/rooms/${encodeURIComponent(this.tableId)}/amiral`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, playerId: this.playerId }),
    });
    const data = await res.json().catch(() => ({ ok: false, error: 'Sunucu hatası' }));
    if (res.ok && data.room) {
      this.roomState = data.room;
      this._emit();
    }
    return data;
  }

  async blofAction(payload) {
    const res = await fetch(`/api/rooms/${encodeURIComponent(this.tableId)}/blof`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, playerId: this.playerId }),
    });
    const data = await res.json().catch(() => ({ ok: false, error: 'Sunucu hatası' }));
    if (res.ok && data.room) {
      this.roomState = data.room;
      this._emit();
    }
    return data;
  }

  async getCafeConfig() {
    const res = await fetch('/api/cafe-config');
    return res.json().catch(() => ({ ok: false }));
  }

  async saveCafeConfig(config) {
    const res = await fetch('/api/cafe-config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config),
    });
    return res.json().catch(() => ({ ok: false }));
  }
}

export const roomClient = new TableRoomClient();
