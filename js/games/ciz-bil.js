import { DRAW_WORDS, shuffle } from '../data/games-data.js';
import {
  DRAW_PALETTE,
  BRUSH_SIZES,
  renderDrawActions,
  pointerToCanvasCoords,
} from '../canvas-engine.js';
import { sound, burstConfetti } from '../sound.js';
import { roomClient } from '../room-client.js';
import { escapeHtml, renderGameHeader, bindHeaderActions } from '../ui-helpers.js';

function normalizeTr(str) {
  return String(str || '')
    .trim()
    .toLocaleLowerCase('tr-TR')
    .replaceAll('ı', 'i')
    .replaceAll('ğ', 'g')
    .replaceAll('ü', 'u')
    .replaceAll('ş', 's')
    .replaceAll('ö', 'o')
    .replaceAll('ç', 'c')
    .replace(/[^a-z0-9]/g, '');
}

function editDistance(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, (_, i) => [i]);
  for (let j = 1; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

function buildMaskedWord(word, revealCount = 0) {
  const chars = [...word];
  const letterPositions = chars
    .map((ch, idx) => (ch !== ' ' ? idx : -1))
    .filter(idx => idx !== -1);
  const revealed = new Set();
  for (let i = 0; i < Math.min(revealCount, Math.max(0, letterPositions.length - 1)); i++) {
    revealed.add(letterPositions[(i * 3) % letterPositions.length]);
  }
  return chars.map((ch, idx) => {
    if (ch === ' ') return '   ';
    return revealed.has(idx) ? ch : '_';
  }).join(' ');
}

function renderDrawingToolbar(tool, color, brushSize) {
  return `
    <div class="draw-tools-row">
      <div class="tool-group">
        <button type="button" class="tool-btn ${tool === 'brush' ? 'active' : ''}" data-tool="brush" title="Kalem">Kalem</button>
        <button type="button" class="tool-btn ${tool === 'bucket' ? 'active' : ''}" data-tool="bucket" title="Boya Kovası">Kova</button>
        <button type="button" class="tool-btn ${tool === 'eraser' ? 'active' : ''}" data-tool="eraser" title="Silgi">Silgi</button>
      </div>
      <div class="tool-group">
        ${BRUSH_SIZES.map(b => `
          <button type="button" class="brush-dot-btn ${brushSize === b.size ? 'active' : ''}" data-bsize="${b.size}" title="${b.label}">
            <span style="width:${Math.min(18, b.size + 4)}px; height:${Math.min(18, b.size + 4)}px;"></span>
          </button>
        `).join('')}
        <button type="button" class="tool-btn" id="btn-draw-undo" title="Geri Al">Geri Al</button>
        <button type="button" class="tool-btn" id="btn-draw-clear" title="Temizle">Temizle</button>
      </div>
    </div>

    <div class="palette-grid" aria-label="Renk Paleti">
      ${DRAW_PALETTE.map(hex => `
        <button
          type="button"
          class="palette-swatch ${color === hex && tool !== 'eraser' ? 'active' : ''}"
          data-dcolor="${hex}"
          style="background:${hex};"
          aria-label="Renk ${hex}"
        ></button>
      `).join('')}
    </div>
  `;
}

function renderRankingRows(entries) {
  return `
    <div class="ranking-list">
      ${entries.map((e, idx) => `
        <div class="ranking-row ${idx < 3 ? `rank-${idx + 1}` : ''}">
          <span>
            ${idx + 1}. ${escapeHtml(e.name)}
            ${e.delta > 0 ? `<span class="ranking-delta">+${e.delta}</span>` : ''}
          </span>
          <span style="font-family:var(--font-display); font-size:1.15rem;">${e.score} Puan</span>
        </div>
      `).join('')}
    </div>
  `;
}

// Çiz ve Bil — Exclusively Multi-Phone Live Drawing & Guessing
export function mountCizBil(container, onExit) {
  let state = {
    tool: 'brush', // brush | bucket | eraser
    color: DRAW_PALETTE[0],
    brushSize: BRUSH_SIZES[1].size,
    closeHint: '',
  };

  let unsub = null;
  let liveTimerId = null;
  let mountedLiveKey = '';
  let reportedMatchId = '';

  function clearTimers() {
    if (liveTimerId) {
      clearInterval(liveTimerId);
      liveTimerId = null;
    }
  }

  function getTeamIndexForPlayer(players, playerId, teamCount) {
    const idx = players.findIndex(p => p.id === playerId);
    return idx >= 0 ? idx % teamCount : 0;
  }

  function bindCanvasInteractions(canvas, getActions, commitActions) {
    let drawing = false;
    let currentStroke = null;
    canvas.classList.toggle('bucket-cursor', state.tool === 'bucket');

    canvas.onpointerdown = async (e) => {
      e.preventDefault();
      const [x, y] = pointerToCanvasCoords(canvas, e);

      if (state.tool === 'bucket') {
        sound.playPop();
        const next = [...getActions(), { t: 'f', c: state.color, x, y }].slice(-120);
        renderDrawActions(canvas, next);
        await commitActions(next);
        return;
      }

      drawing = true;
      const strokeColor = state.tool === 'eraser' ? '#FFFFFF' : state.color;
      const strokeW = state.tool === 'eraser' ? state.brushSize * 2.2 : state.brushSize;
      currentStroke = { t: 's', c: strokeColor, w: strokeW, p: [[x, y]] };
      renderDrawActions(canvas, [...getActions(), currentStroke]);
    };

    canvas.onpointermove = (e) => {
      if (!drawing || !currentStroke) return;
      e.preventDefault();
      const [x, y] = pointerToCanvasCoords(canvas, e);
      const last = currentStroke.p[currentStroke.p.length - 1];
      if (!last || Math.hypot(x - last[0], y - last[1]) >= 3) {
        currentStroke.p.push([x, y]);
        renderDrawActions(canvas, [...getActions(), currentStroke]);
      }
    };

    const finish = async () => {
      if (!drawing || !currentStroke) return;
      drawing = false;
      const committed = currentStroke;
      currentStroke = null;
      const next = [...getActions(), committed].slice(-120);
      await commitActions(next);
    };

    canvas.onpointerup = finish;
    canvas.onpointercancel = finish;
    canvas.onpointerleave = finish;
  }

  function bindToolbarButtons(root, getActions, commitActions, canvas) {
    root.querySelectorAll('[data-tool]').forEach(btn => {
      btn.onclick = () => {
        sound.playPop();
        state.tool = btn.dataset.tool;
        canvas.classList.toggle('bucket-cursor', state.tool === 'bucket');
        root.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('active', b.dataset.tool === state.tool));
        root.querySelectorAll('[data-dcolor]').forEach(b => b.classList.toggle('active', b.dataset.dcolor === state.color && state.tool !== 'eraser'));
      };
    });

    root.querySelectorAll('[data-bsize]').forEach(btn => {
      btn.onclick = () => {
        sound.playPop();
        state.brushSize = Number(btn.dataset.bsize);
        root.querySelectorAll('[data-bsize]').forEach(b => b.classList.toggle('active', Number(b.dataset.bsize) === state.brushSize));
      };
    });

    root.querySelectorAll('[data-dcolor]').forEach(btn => {
      btn.onclick = () => {
        sound.playPop();
        state.color = btn.dataset.dcolor;
        if (state.tool === 'eraser') state.tool = 'brush';
        canvas.classList.toggle('bucket-cursor', state.tool === 'bucket');
        root.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('active', b.dataset.tool === state.tool));
        root.querySelectorAll('[data-dcolor]').forEach(b => b.classList.toggle('active', b.dataset.dcolor === state.color));
      };
    });

    const undoBtn = root.querySelector('#btn-draw-undo');
    if (undoBtn) {
      undoBtn.onclick = async () => {
        const cur = getActions();
        if (!cur.length) return;
        sound.playPass();
        const next = cur.slice(0, -1);
        renderDrawActions(canvas, next);
        await commitActions(next);
      };
    }

    const clearBtn = root.querySelector('#btn-draw-clear');
    if (clearBtn) {
      clearBtn.onclick = async () => {
        sound.playPass();
        renderDrawActions(canvas, []);
        await commitActions([]);
      };
    }
  }

  function startLiveClockSync() {
    if (liveTimerId) clearInterval(liveTimerId);
    liveTimerId = setInterval(async () => {
      const g = roomClient.roomState?.game;
      if (!g || g.type !== 'ciz-bil' || g.stage !== 'drawing') return;
      const rem = Math.max(0, Math.ceil(((g.turnEndsAt || 0) - Date.now()) / 1000));
      const el = container.querySelector('#live-cb-timer');
      if (el) {
        el.textContent = `${rem} sn`;
        el.classList.toggle('urgent', rem <= 10);
      }
      if (rem <= 0 && roomClient.playerId === g.hostId) {
        await finishLiveTurn();
      }
    }, 500);
  }

  async function finishLiveTurn() {
    const g = roomClient.roomState?.game;
    if (!g || g.type !== 'ciz-bil' || g.stage === 'roundRank') return;
    sound.playFanfare();
    await roomClient.pushGameState({ ...g, stage: 'roundRank' });
  }

  async function startNextLiveTurn() {
    const g = roomClient.roomState?.game;
    const players = roomClient.roomState?.players || [];
    if (!g || g.type !== 'ciz-bil' || !players.length) return;

    const totalTurns = (g.totalRounds || 2) * players.length;
    const nextTurnNum = (g.turnNum || 0) + 1;
    if (nextTurnNum >= totalTurns) {
      sound.playFanfare();
      burstConfetti();
      await roomClient.pushGameState({ ...g, stage: 'finalRank' });
      if (g.matchId && reportedMatchId !== g.matchId) {
        reportedMatchId = g.matchId;
        const maxScore = Math.max(0, ...players.map(p => g.scores?.[p.id] || 0));
        const entries = players.map(p => {
          const pts = g.scores?.[p.id] || 0;
          return { id: p.id, name: p.name, won: maxScore > 0 && pts === maxScore, points: pts };
        });
        await roomClient.reportScore(g.matchId, entries);
      }
      return;
    }

    const nextDrawerIdx = nextTurnNum % players.length;
    const choices = shuffle(DRAW_WORDS).slice(0, 2);
    sound.playPop();
    await roomClient.pushGameState({
      ...g,
      stage: 'chooseWord',
      turnNum: nextTurnNum,
      drawerIdx: nextDrawerIdx,
      wordChoices: choices,
      word: choices[0],
      actions: [],
      guessedIds: [],
      roundDeltas: {},
      teamRoundDeltas: {},
      messages: [{ name: 'Masa', text: `${players[nextDrawerIdx].name} kelime seçiyor...`, hit: false }],
    });
  }

  function renderLiveGame() {
    const g = roomClient.roomState?.game;
    if (!g || g.type !== 'ciz-bil') { onExit(); return; }

    const players = roomClient.roomState.players || [];
    const drawer = players[(g.drawerIdx || 0) % Math.max(1, players.length)] || players[0];
    const isDrawer = drawer && drawer.id === roomClient.playerId;
    const isHost = roomClient.playerId === g.hostId;
    const teamCount = g.playMode === 'teams3' ? 3 : g.playMode === 'teams2' ? 2 : 0;

    const buildRankEntries = () => {
      if (teamCount > 0) {
        const names = g.teamNames || ['1. Takım', '2. Takım', '3. Takım'];
        return Array.from({ length: teamCount }, (_, i) => ({
          name: names[i] || `${i + 1}. Takım`,
          score: g.teamScores?.[i] || 0,
          delta: g.teamRoundDeltas?.[i] || 0,
        })).sort((a, b) => b.score - a.score);
      }
      return players.map(p => ({
        name: p.name,
        score: g.scores?.[p.id] || 0,
        delta: g.roundDeltas?.[p.id] || 0,
      })).sort((a, b) => b.score - a.score);
    };

    if (g.stage === 'chooseWord') {
      mountedLiveKey = 'chooseWord';
      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('ciz-bil', 'Çiz ve Bil', { showMenu: true })}
          <div class="board-panel panel-stack" style="text-align:center;">
            <span class="player-count" style="margin:0 auto;">Tur ${(g.turnNum || 0) + 1} / ${(g.totalRounds || 2) * players.length}</span>
            ${isDrawer ? `
              <h3 style="margin:0; font-family:var(--font-display); font-size:1.65rem;">Çizme Sırası Sende</h3>
              <p style="margin:0; color:var(--ink-secondary); font-weight:600;">2 kelimeden birini seç:</p>
              <div class="two-col" style="gap:10px;">
                ${(g.wordChoices || []).map(w => `
                  <button type="button" class="btn btn-coral btn-lg btn-block" data-pickword="${escapeHtml(w)}">${escapeHtml(w)}</button>
                `).join('')}
              </div>
            ` : `
              <h3 style="margin:0; font-family:var(--font-display); font-size:1.55rem;">${escapeHtml(drawer?.name || 'Çizer')} kelime seçiyor</h3>
              <p style="margin:0; color:var(--ink-secondary); font-weight:600;">Seçtiğinde çizim tahtası canlı olarak açılacak.</p>
            `}
          </div>
        </div>
      `;
      bindHeaderActions(container, 'ciz-bil', onExit, onExit);
      container.querySelectorAll('[data-pickword]').forEach(btn => {
        btn.onclick = async () => {
          sound.playPop();
          const chosen = btn.dataset.pickword;
          await roomClient.pushGameState({
            ...roomClient.roomState.game,
            stage: 'drawing',
            word: chosen,
            actions: [],
            guessedIds: [],
            roundDeltas: {},
            teamRoundDeltas: {},
            turnEndsAt: Date.now() + (g.duration || 60) * 1000,
            messages: [{ name: 'Masa', text: `${drawer.name} çizmeye başladı.`, hit: false }],
          });
        };
      });
      return;
    }

    if (g.stage === 'roundRank' || g.stage === 'finalRank') {
      mountedLiveKey = g.stage;
      const isFinal = g.stage === 'finalRank';
      const entries = buildRankEntries();
      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('ciz-bil', isFinal ? 'Çiz ve Bil · Final' : 'Tur Sıralaması', { showMenu: true })}
          <div class="board-panel panel-stack" style="text-align:center;">
            <h3 style="margin:0; font-family:var(--font-display); font-size:1.75rem;">
              ${isFinal ? `${escapeHtml(entries[0]?.name || '')} Kazandı` : 'Tur Tamamlandı'}
            </h3>
            ${!isFinal ? `
              <div class="draw-word-pill" style="margin:0 auto;">
                Kelime: <strong>${escapeHtml(g.word)}</strong>
              </div>
            ` : ''}

            ${renderRankingRows(entries)}

            ${isFinal ? `
              <button id="btn-live-cb-done" class="btn btn-cobalt btn-lg btn-block" type="button">Odaya Dön</button>
            ` : isHost || isDrawer ? `
              <button id="btn-live-cb-nextturn" class="btn btn-sage btn-lg btn-block" type="button">Sıradaki Tura Geç</button>
            ` : `
              <p style="margin:0; font-weight:700; color:var(--ink-muted);">Sıradaki tur başlatılıyor...</p>
            `}
          </div>
        </div>
      `;
      bindHeaderActions(container, 'ciz-bil', onExit, onExit);
      const nextBtn = container.querySelector('#btn-live-cb-nextturn');
      if (nextBtn) nextBtn.onclick = startNextLiveTurn;
      const doneBtn = container.querySelector('#btn-live-cb-done');
      if (doneBtn) doneBtn.onclick = async () => { sound.playPop(); await roomClient.clearGameState(); onExit(); };
      return;
    }

    const rem = Math.max(0, Math.ceil(((g.turnEndsAt || Date.now()) - Date.now()) / 1000));
    const revealCount = rem < (g.duration || 60) * 0.45 ? 1 : 0;
    const alreadyGuessed = (g.guessedIds || []).includes(roomClient.playerId);
    const curLiveKey = `drawing-${g.turnNum}-${isDrawer}-${alreadyGuessed}`;
    const existingCanvas = container.querySelector('#live-cb-canvas');

    if (mountedLiveKey === curLiveKey && existingCanvas) {
      renderDrawActions(existingCanvas, g.actions || []);
      const feedEl = container.querySelector('#live-guess-feed');
      if (feedEl) {
        feedEl.innerHTML = (g.messages || []).slice(-6).map(m => `
          <div class="guess-msg ${m.hit ? 'correct-hit' : ''}">
            <strong>${escapeHtml(m.name)}:</strong> ${escapeHtml(m.text)}
          </div>
        `).join('');
        feedEl.scrollTop = feedEl.scrollHeight;
      }
      const wordPill = container.querySelector('#live-word-pill');
      if (wordPill && !isDrawer) {
        wordPill.textContent = `${buildMaskedWord(g.word, revealCount)} (${g.word.length})`;
      }
      const closeBox = container.querySelector('#live-close-hint');
      if (closeBox) {
        closeBox.textContent = state.closeHint || '';
        closeBox.classList.toggle('hidden', !state.closeHint);
      }
      return;
    }
    mountedLiveKey = curLiveKey;

    container.innerHTML = `
      <div>
        ${renderGameHeader('ciz-bil', 'Çiz ve Bil', { showMenu: true })}

        <div class="draw-studio-board">
          <div class="draw-hud">
            <span class="player-count">${escapeHtml(drawer?.name || '-')}</span>
            <div class="draw-word-pill" id="live-word-pill">
              ${isDrawer ? escapeHtml(g.word) : `${buildMaskedWord(g.word, revealCount)} (${g.word.length})`}
            </div>
            <span id="live-cb-timer" class="timer-badge ${rem <= 10 ? 'urgent' : ''}" style="min-width:64px; height:38px; font-size:1rem;">${rem} sn</span>
          </div>

          <div class="draw-canvas-box">
            <canvas id="live-cb-canvas" class="draw-canvas-pro"></canvas>
          </div>

          ${isDrawer ? `
            ${renderDrawingToolbar(state.tool, state.color, state.brushSize)}
            <button id="btn-live-end-turn" class="btn btn-honey btn-block" style="padding:10px;" type="button">
              Turu Bitir
            </button>
          ` : `
            <div id="live-close-hint" class="close-guess-toast ${state.closeHint ? '' : 'hidden'}">${escapeHtml(state.closeHint)}</div>
            <form id="live-guess-form" class="add-player-row">
              <input id="live-guess-input" class="text-input" placeholder="${alreadyGuessed ? 'Doğru bildin, diğerleri bekleniyor...' : 'Tahminini yaz...'}" ${alreadyGuessed ? 'disabled' : ''} autocomplete="off" />
              <button class="btn btn-coral" type="submit" ${alreadyGuessed ? 'disabled' : ''}>Gönder</button>
            </form>
          `}

          <div class="guess-feed" id="live-guess-feed">
            ${(g.messages || []).slice(-6).map(m => `
              <div class="guess-msg ${m.hit ? 'correct-hit' : ''}">
                <strong>${escapeHtml(m.name)}:</strong> ${escapeHtml(m.text)}
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    bindHeaderActions(container, 'ciz-bil', onExit, onExit);
    const canvas = container.querySelector('#live-cb-canvas');
    renderDrawActions(canvas, g.actions || []);

    if (isDrawer) {
      const getActs = () => roomClient.roomState?.game?.actions || [];
      const commitActs = async (nextActions) => {
        const cur = roomClient.roomState?.game;
        if (!cur || cur.type !== 'ciz-bil') return;
        await roomClient.pushGameState({ ...cur, actions: nextActions });
      };
      bindCanvasInteractions(canvas, getActs, commitActs);
      bindToolbarButtons(container, getActs, commitActs, canvas);
      container.querySelector('#btn-live-end-turn').onclick = finishLiveTurn;
    } else {
      const form = container.querySelector('#live-guess-form');
      if (form) {
        form.onsubmit = async (e) => {
          e.preventDefault();
          const input = container.querySelector('#live-guess-input');
          const raw = input.value.trim();
          if (!raw) return;
          const cur = roomClient.roomState?.game;
          if (!cur || cur.stage !== 'drawing') return;

          input.value = '';
          const normGuess = normalizeTr(raw);
          const normWord = normalizeTr(cur.word);
          const isExact = normGuess === normWord;
          const isClose = !isExact && normWord.length >= 4 && editDistance(normGuess, normWord) <= 2;

          if (isClose) {
            sound.playPass();
            state.closeHint = `"${raw}" çok yakın, bir daha dene.`;
            renderLiveGame();
            container.querySelector('#live-guess-input')?.focus();
            return;
          }

          state.closeHint = '';
          const nextScores = { ...(cur.scores || {}) };
          const nextDeltas = { ...(cur.roundDeltas || {}) };
          const nextTeamScores = { ...(cur.teamScores || {}) };
          const nextTeamDeltas = { ...(cur.teamRoundDeltas || {}) };
          const nextGuessed = [...(cur.guessedIds || [])];
          const nextMsgs = [...(cur.messages || [])];

          if (isExact && !nextGuessed.includes(roomClient.playerId)) {
            sound.playSuccess();
            burstConfetti();
            const orderBonus = [10, 8, 6][nextGuessed.length] || 5;
            nextGuessed.push(roomClient.playerId);
            nextScores[roomClient.playerId] = (nextScores[roomClient.playerId] || 0) + orderBonus;
            nextDeltas[roomClient.playerId] = (nextDeltas[roomClient.playerId] || 0) + orderBonus;
            if (drawer) {
              nextScores[drawer.id] = (nextScores[drawer.id] || 0) + 4;
              nextDeltas[drawer.id] = (nextDeltas[drawer.id] || 0) + 4;
            }
            if (teamCount > 0) {
              const gt = getTeamIndexForPlayer(players, roomClient.playerId, teamCount);
              nextTeamScores[gt] = (nextTeamScores[gt] || 0) + orderBonus;
              nextTeamDeltas[gt] = (nextTeamDeltas[gt] || 0) + orderBonus;
            }
            nextMsgs.push({ name: roomClient.playerName || 'Oyuncu', text: `Doğru bildi (+${orderBonus} Puan)`, hit: true });
          } else {
            sound.playPop();
            nextMsgs.push({ name: roomClient.playerName || 'Oyuncu', text: raw, hit: false });
          }

          const guesserCount = Math.max(1, players.length - 1);
          const allGuessed = nextGuessed.length >= guesserCount;

          await roomClient.pushGameState({
            ...cur,
            scores: nextScores,
            roundDeltas: nextDeltas,
            teamScores: nextTeamScores,
            teamRoundDeltas: nextTeamDeltas,
            guessedIds: nextGuessed,
            messages: nextMsgs.slice(-16),
            stage: allGuessed ? 'roundRank' : 'drawing',
          });
        };
      }
    }
  }

  startLiveClockSync();
  unsub = roomClient.subscribe((room) => {
    if (!room.game || room.game.type !== 'ciz-bil') { onExit(); return; }
    renderLiveGame();
  });
  renderLiveGame();

  return () => {
    clearTimers();
    if (unsub) unsub();
  };
}
