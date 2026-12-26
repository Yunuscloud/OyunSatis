import { sound, burstConfetti } from '../sound.js';
import { roomClient } from '../room-client.js';
import { escapeHtml, renderGameHeader, renderInlineGuide, bindHeaderActions } from '../ui-helpers.js';

const DORTLU_REACTIONS = ['Gördüm', 'Güzel', 'Şans', 'Belliydi', 'Tebrikler'];

export function mountDortlu(container, onExit, options = {}) {
  const isLiveRoom = Boolean(options.liveRoom);
  let unsubReact = null;
  let reactionTimers = [];
  let reportedMatchKey = '';
  let countdownInterval = null;

  if (isLiveRoom) {
    countdownInterval = setInterval(() => {
      const g = roomClient.roomState?.game;
      const pill = container.querySelector('#dortlu-turn-timer');
      if (!g || g.type !== 'dortlu' || !pill) return;
      if (!g.turnDeadlineAt || g.winner !== 0) {
        pill.classList.add('hidden');
        return;
      }
      const rem = Math.max(0, Math.ceil((g.turnDeadlineAt - Date.now()) / 1000));
      pill.classList.remove('hidden');
      pill.textContent = `${rem}s`;
      pill.classList.toggle('urgent', rem <= 3);
    }, 250);
  }

  let state = {
    phase: isLiveRoom ? 'playing' : 'setup',
    cols: 7,
    rows: 6,
    bestOf: 1, // 1, 3, 5
    p1Name: 'Kırmızı',
    p2Name: 'Sarı',
    p1Id: null,
    p2Id: null,
    score1: 0,
    score2: 0,
    board: [],
    turn: 1,
    winner: 0, // 0 none, 1, 2, 3 draw
    winCells: [],
  };

  let unsub = null;

  function makeEmptyBoard(rows, cols) {
    return Array.from({ length: rows }, () => Array(cols).fill(0));
  }

  function findWinner(board, rows, cols) {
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

  function startLocalMatch() {
    state.board = makeEmptyBoard(state.rows, state.cols);
    state.turn = 1;
    state.winner = 0;
    state.winCells = [];
    state.phase = 'playing';
    sound.playSuccess();
    render();
  }

  function syncFromLive(room) {
    if (!room?.game || room.game.type !== 'dortlu') return;
    const g = room.game;
    const prevWinner = state.winner;
    state.cols = g.cols;
    state.rows = g.rows;
    state.bestOf = g.bestOf;
    state.p1Name = g.p1Name;
    state.p2Name = g.p2Name;
    state.p1Id = g.p1Id;
    state.p2Id = g.p2Id;
    state.score1 = g.score1;
    state.score2 = g.score2;
    state.board = g.board;
    state.turn = g.turn;
    state.winner = g.winner;
    state.winCells = g.winCells || [];
    state.phase = 'playing';
    if (prevWinner === 0 && state.winner > 0 && state.winner < 3) {
      sound.playFanfare();
      burstConfetti();
    }
    render();
  }

  if (isLiveRoom) {
    unsub = roomClient.subscribe((room) => {
      if (!room.game) {
        onExit();
        return;
      }
      syncFromLive(room);
    });
    unsubReact = roomClient.subscribeReactions((reaction) => {
      const slot = container.querySelector('#dortlu-reaction-slot');
      if (!slot) return;
      if (reaction.playerId !== roomClient.playerId) sound.playPop();
      const isMine = reaction.playerId === roomClient.playerId;
      const bubble = document.createElement('div');
      bubble.className = `table-react-bubble light ${isMine ? 'from-me' : 'from-opp'}`;
      bubble.innerHTML = `<span class="react-sender">${escapeHtml(reaction.name)}</span> ${escapeHtml(reaction.text)}`;
      slot.innerHTML = '';
      slot.appendChild(bubble);
      const t = setTimeout(() => {
        if (bubble.parentNode === slot) bubble.remove();
      }, 2400);
      reactionTimers.push(t);
    });
    if (roomClient.roomState?.game?.type === 'dortlu') {
      syncFromLive(roomClient.roomState);
    }
  }

  async function dropInCol(col) {
    if (state.winner !== 0) return;

    if (isLiveRoom) {
      const myPlayerNum = roomClient.playerId === state.p1Id ? 1 : (roomClient.playerId === state.p2Id ? 2 : 0);
      if (myPlayerNum !== state.turn) {
        sound.playPass();
        return;
      }
    }

    let targetRow = -1;
    for (let r = state.rows - 1; r >= 0; r--) {
      if (state.board[r][col] === 0) {
        targetRow = r;
        break;
      }
    }
    if (targetRow === -1) return;

    sound.playPop();
    const nextBoard = state.board.map(row => [...row]);
    nextBoard[targetRow][col] = state.turn;
    const res = findWinner(nextBoard, state.rows, state.cols);

    let score1 = state.score1;
    let score2 = state.score2;
    if (res.winner === 1) score1++;
    if (res.winner === 2) score2++;

    const nextTurn = res.winner === 0 ? (state.turn === 1 ? 2 : 1) : state.turn;

    if (isLiveRoom) {
      const g = roomClient.roomState.game;
      const neededWins = Math.ceil((state.bestOf || 1) / 2);
      const seriesEnded = score1 >= neededWins || score2 >= neededWins;
      await roomClient.pushGameState({
        ...g,
        board: nextBoard,
        turn: nextTurn,
        winner: res.winner,
        winCells: res.cells,
        score1,
        score2,
      });
      if (seriesEnded && g.matchId && reportedMatchKey !== g.matchId) {
        reportedMatchKey = g.matchId;
        const p1Won = score1 >= neededWins;
        await roomClient.reportScore(g.matchId, [
          { id: state.p1Id, name: state.p1Name, won: p1Won, points: score1 * 10 },
          { id: state.p2Id, name: state.p2Name, won: !p1Won, points: score2 * 10 },
        ]);
      }
    } else {
      state.board = nextBoard;
      state.turn = nextTurn;
      state.winner = res.winner;
      state.winCells = res.cells;
      state.score1 = score1;
      state.score2 = score2;
      if (res.winner === 1 || res.winner === 2) {
        sound.playFanfare();
        burstConfetti();
      }
      render();
    }
  }

  async function resetRound() {
    const empty = makeEmptyBoard(state.rows, state.cols);
    sound.playPop();
    if (isLiveRoom) {
      await roomClient.pushGameState({
        ...roomClient.roomState.game,
        board: empty,
        turn: state.turn === 1 ? 2 : 1,
        winner: 0,
        winCells: [],
      });
    } else {
      state.board = empty;
      state.turn = state.turn === 1 ? 2 : 1;
      state.winner = 0;
      state.winCells = [];
      render();
    }
  }

  function render() {
    if (state.phase === 'setup') {
      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('dortlu', 'Dörtlü Sıra')}
          ${renderInlineGuide('dortlu', false)}

          <div class="board-panel panel-stack">
            <div class="two-col">
              <div>
                <label class="field-label" for="c4-p1">1. Oyuncu</label>
                <input id="c4-p1" class="text-input" value="${escapeHtml(state.p1Name)}" maxlength="16" />
              </div>
              <div>
                <label class="field-label" for="c4-p2">2. Oyuncu</label>
                <input id="c4-p2" class="text-input" value="${escapeHtml(state.p2Name)}" maxlength="16" />
              </div>
            </div>

            <div>
              <span class="field-label">Tahta Boyutu</span>
              <div class="two-col">
                <button type="button" class="seg-btn ${state.cols === 7 ? 'active' : ''}" data-size="7x6">7×6</button>
                <button type="button" class="seg-btn ${state.cols === 6 ? 'active' : ''}" data-size="6x5">6×5</button>
              </div>
            </div>

            <div>
              <span class="field-label">Seri Uzunluğu</span>
              <div class="segmented">
                ${[1, 3, 5].map(b => `
                  <button type="button" class="seg-btn ${state.bestOf === b ? 'active' : ''}" data-best="${b}">${b === 1 ? 'Tek Maç' : `${b}’te Biten`}</button>
                `).join('')}
              </div>
            </div>

            <button id="btn-c4-start" class="btn btn-coral btn-lg btn-block" type="button">
              Tek Ekranda Başla
            </button>
          </div>
        </div>
      `;

      bindHeaderActions(container, 'dortlu', onExit);
      container.querySelectorAll('[data-size]').forEach(btn => {
        btn.onclick = () => {
          sound.playPop();
          const [c, r] = btn.dataset.size.split('x').map(Number);
          state.cols = c; state.rows = r;
          render();
        };
      });
      container.querySelectorAll('[data-best]').forEach(btn => {
        btn.onclick = () => { sound.playPop(); state.bestOf = Number(btn.dataset.best); render(); };
      });
      container.querySelector('#btn-c4-start').onclick = () => {
        state.p1Name = container.querySelector('#c4-p1').value.trim() || '1. Oyuncu';
        state.p2Name = container.querySelector('#c4-p2').value.trim() || '2. Oyuncu';
        state.score1 = 0; state.score2 = 0;
        startLocalMatch();
      };
      return;
    }

    const winSet = new Set(state.winCells.map(([r, c]) => `${r},${c}`));
    const turnName = state.turn === 1 ? state.p1Name : state.p2Name;
    const isMyTurn = !isLiveRoom || (state.turn === 1 && roomClient.playerId === state.p1Id) || (state.turn === 2 && roomClient.playerId === state.p2Id);
    const neededWins = Math.ceil(state.bestOf / 2);
    const seriesOver = state.score1 >= neededWins || state.score2 >= neededWins;

    container.innerHTML = `
      <div class="view-enter">
        ${renderGameHeader('dortlu', isLiveRoom ? 'Dörtlü Sıra · Canlı Oda' : 'Dörtlü Sıra', { showMenu: !isLiveRoom })}

        <div class="scoreboard-strip">
          <div class="team-pill ${state.turn === 1 && state.winner === 0 ? 'active-turn' : ''}">
            <span class="team-name"><span class="disc-dot p1"></span>${escapeHtml(state.p1Name)}</span>
            <span class="team-score">${state.score1}</span>
          </div>
          <div class="timer-badge" style="font-size:0.95rem;">${state.bestOf === 1 ? 'VS' : `${neededWins}’te`}</div>
          <div class="team-pill ${state.turn === 2 && state.winner === 0 ? 'active-turn' : ''}">
            <span class="team-name"><span class="disc-dot p2"></span>${escapeHtml(state.p2Name)}</span>
            <span class="team-score">${state.score2}</span>
          </div>
        </div>

        <div class="board-panel" style="position:relative; text-align:center; padding:16px;">
          ${isLiveRoom ? `<div id="dortlu-reaction-slot" class="table-react-slot" aria-live="polite"></div>` : ''}
          ${state.winner === 0 ? `
            <div style="display:flex; align-items:center; justify-content:center; gap:8px; margin-bottom:8px;">
              <p style="margin:0; font-weight:800; color:var(--ink-secondary);">
                ${isLiveRoom ? (isMyTurn ? 'Sıra sende' : `Sıra: ${escapeHtml(turnName)}`) : `Sıra: ${escapeHtml(turnName)}`}
              </p>
              ${isLiveRoom ? `<span id="dortlu-turn-timer" class="turn-countdown-pill light">${roomClient.roomState?.game?.turnDeadlineAt ? `${Math.max(0, Math.ceil((roomClient.roomState.game.turnDeadlineAt - Date.now()) / 1000))}s` : '10s'}</span>` : ''}
            </div>
          ` : state.winner === 3 ? `
            <h3 style="margin:0 0 8px; font-family:var(--font-display); color:var(--cobalt-lip);">Berabere</h3>
          ` : `
            <h3 style="margin:0 0 8px; font-family:var(--font-display); color:var(--coral-lip);">
              ${escapeHtml(state.winner === 1 ? state.p1Name : state.p2Name)} ${seriesOver ? 'Seriyi Kazandı' : 'Turu Kazandı'}
            </h3>
          `}

          <div class="c4-board" style="grid-template-columns: repeat(${state.cols}, 1fr);">
            ${state.board.map((row, r) => row.map((cell, c) => `
              <button
                type="button"
                class="c4-cell ${cell === 1 ? 'p1' : cell === 2 ? 'p2' : ''} ${winSet.has(`${r},${c}`) ? 'win-cell' : ''}"
                data-col="${c}"
                aria-label="Sütun ${c + 1}"
              ></button>
            `).join('')).join('')}
          </div>

          ${isLiveRoom ? `
            <div class="quick-react-bar light-react-bar" role="group" aria-label="Hızlı tepkiler">
              ${DORTLU_REACTIONS.map(txt => `
                <button type="button" class="quick-react-pill light" data-dreact="${escapeHtml(txt)}">${escapeHtml(txt)}</button>
              `).join('')}
            </div>
          ` : ''}

          ${state.winner !== 0 ? `
            <div class="two-col" style="margin-top:10px;">
              <button id="btn-c4-next" class="btn btn-sage btn-lg" type="button">${seriesOver ? 'Yeni Seri' : 'Sonraki Tur'}</button>
              <button id="btn-c4-exit" class="btn btn-cream btn-lg" type="button">${isLiveRoom ? 'Odaya Dön' : 'Ayarlar'}</button>
            </div>
          ` : ''}
        </div>
      </div>
    `;

    bindHeaderActions(container, 'dortlu', onExit, () => { state.phase = 'setup'; render(); });

    container.querySelectorAll('.c4-cell').forEach(btn => {
      btn.onclick = () => dropInCol(Number(btn.dataset.col));
    });

    container.querySelectorAll('[data-dreact]').forEach(btn => {
      btn.onclick = () => {
        sound.playPop();
        roomClient.sendReaction(btn.dataset.dreact);
      };
    });

    const nextBtn = container.querySelector('#btn-c4-next');
    if (nextBtn) {
      nextBtn.onclick = async () => {
        if (seriesOver) {
          if (isLiveRoom) {
            await roomClient.pushGameState({
              ...roomClient.roomState.game,
              matchId: `c4_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              score1: 0, score2: 0,
              board: makeEmptyBoard(state.rows, state.cols),
              winner: 0, winCells: [], turn: 1,
            });
          } else {
            state.score1 = 0; state.score2 = 0;
            startLocalMatch();
          }
        } else {
          resetRound();
        }
      };
    }

    const exitBtn = container.querySelector('#btn-c4-exit');
    if (exitBtn) {
      exitBtn.onclick = async () => {
        sound.playPop();
        if (isLiveRoom) {
          await roomClient.clearGameState();
          onExit();
        } else {
          state.phase = 'setup';
          render();
        }
      };
    }
  }

  render();
  return () => {
    if (countdownInterval) clearInterval(countdownInterval);
    for (const t of reactionTimers) clearTimeout(t);
    if (unsub) unsub();
    if (unsubReact) unsubReact();
  };
}
