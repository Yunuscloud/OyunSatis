import { TRIVIA_QUESTIONS, shuffle } from '../data/games-data.js';
import { sound, burstConfetti } from '../sound.js';
import { roomClient } from '../room-client.js';
import {
  escapeHtml,
  renderGameHeader,
  renderInlineGuide,
  bindHeaderActions,
  setMyTurnEdgeGlow,
  mountLiveChatWidget,
} from '../ui-helpers.js';

export function mountTrivia(container, onExit, options = {}) {
  const isLiveRoom = Boolean(options.liveRoom);

  let state = {
    phase: isLiveRoom ? 'playing' : 'setup', // setup | playing | finished
    category: 'all',
    difficulty: 'all', // all | kolay | orta | zor
    questionCount: 8,
    secondsPerQ: 15,
    questions: [],
    qIndex: 0,
    // Local history: array of { qIndex, chosen: number | null }
    localHistory: [],
    // Live room fields
    scores: {},
    answers: {},       // playerId -> chosenOptionIndex for current question
    allAnswers: {},    // qIndex -> { playerId -> chosen }
    hostId: null,
    timeLeft: 15,
    timerId: null,
  };

  let unsub = null;
  let cleanupChat = null;
  let reportedMatchId = '';

  function clearTimer() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function backToMenu() {
    clearTimer();
    if (isLiveRoom) {
      onExit();
    } else {
      state.phase = 'setup';
      render();
    }
  }

  function startLocalTimer() {
    clearTimer();
    state.timeLeft = state.secondsPerQ;
    state.timerId = setInterval(() => {
      state.timeLeft--;
      if (state.timeLeft <= 3 && state.timeLeft > 0) sound.playTick();
      const el = container.querySelector('#tr-timer');
      if (el) {
        el.textContent = `${state.timeLeft} sn`;
        el.classList.toggle('urgent', state.timeLeft <= 4);
      }
      if (state.timeLeft <= 0) {
        // Automatically mark empty (Boş) and advance to next question!
        clearTimer();
        sound.playPass();
        recordLocalAndAdvance(null);
      }
    }, 1000);
  }

  function recordLocalAndAdvance(chosenIdx) {
    state.localHistory.push({ qIndex: state.qIndex, chosen: chosenIdx });
    if (state.qIndex >= state.questions.length - 1) {
      state.phase = 'finished';
      sound.playFanfare();
      burstConfetti();
      render();
    } else {
      state.qIndex++;
      render();
      startLocalTimer();
    }
  }

  function startLocalGame() {
    let pool = TRIVIA_QUESTIONS;
    if (state.category !== 'all') pool = pool.filter(q => q.cat === state.category);
    if (state.difficulty !== 'all') pool = pool.filter(q => q.diff === state.difficulty);
    if (pool.length < 3) pool = TRIVIA_QUESTIONS;

    state.questions = shuffle(pool).slice(0, Math.min(state.questionCount, pool.length));
    state.qIndex = 0;
    state.localHistory = [];
    state.phase = 'playing';
    sound.playSuccess();
    render();
    startLocalTimer();
  }

  function syncFromLive(room) {
    if (!room?.game || room.game.type !== 'trivia') return;
    const g = room.game;
    const prevPhase = state.phase;
    const prevQIndex = state.qIndex;
    state.questions = g.questions || [];
    state.qIndex = g.qIndex || 0;
    state.scores = g.scores || {};
    state.answers = g.answers || {};
    state.allAnswers = g.allAnswers || {};
    state.secondsPerQ = g.secondsPerQ || 15;
    state.hostId = g.hostId;
    state.phase = g.finished ? 'finished' : 'playing';

    if (prevPhase !== 'finished' && state.phase === 'finished') {
      clearTimer();
      sound.playFanfare();
      burstConfetti();
      if (g.matchId && reportedMatchId !== g.matchId && roomClient.playerId === g.hostId) {
        reportedMatchId = g.matchId;
        const players = room.players || [];
        const maxScore = Math.max(0, ...players.map(p => g.scores?.[p.id] || 0));
        const entries = players.map(p => {
          const pts = g.scores?.[p.id] || 0;
          return { id: p.id, name: p.name, won: maxScore > 0 && pts === maxScore, points: pts };
        });
        roomClient.reportScore(g.matchId, entries).catch(() => {});
      }
    } else if (state.phase === 'playing' && (prevQIndex !== state.qIndex || !state.timerId)) {
      startLiveCountdown();
    }
    render();
  }

  function startLiveCountdown() {
    clearTimer();
    state.timeLeft = state.secondsPerQ;
    state.timerId = setInterval(async () => {
      state.timeLeft--;
      const el = container.querySelector('#tr-timer');
      if (el) {
        el.textContent = `${state.timeLeft} sn`;
        el.classList.toggle('urgent', state.timeLeft <= 4);
      }
      if (state.timeLeft <= 0) {
        clearTimer();
        // Host auto-advances when time expires!
        if (roomClient.playerId === state.hostId) {
          await advanceLiveQuestion();
        }
      }
    }, 1000);
  }

  async function advanceLiveQuestion() {
    const g = roomClient.roomState?.game;
    if (!g || g.type !== 'trivia') return;
    const nextAll = { ...(g.allAnswers || {}), [g.qIndex]: g.answers || {} };
    const isLast = g.qIndex >= g.questions.length - 1;
    if (isLast) {
      await roomClient.pushGameState({ ...g, allAnswers: nextAll, finished: true });
    } else {
      await roomClient.pushGameState({ ...g, allAnswers: nextAll, qIndex: g.qIndex + 1, answers: {} });
    }
  }

  if (isLiveRoom) {
    cleanupChat = mountLiveChatWidget(roomClient);
    unsub = roomClient.subscribe((room) => {
      if (!room.game) { onExit(); return; }
      syncFromLive(room);
    });
    if (roomClient.roomState?.game?.type === 'trivia') {
      syncFromLive(roomClient.roomState);
    }
  }

  async function chooseOption(optIdx) {
    const q = state.questions[state.qIndex];
    if (!q) return;

    if (isLiveRoom) {
      if (state.answers[roomClient.playerId] !== undefined) return;
      sound.playPop();
      const nextAnswers = { ...state.answers, [roomClient.playerId]: optIdx };
      const nextScores = { ...state.scores };
      if (optIdx === q.ans) {
        nextScores[roomClient.playerId] = (nextScores[roomClient.playerId] || 0) + 10;
      }
      const totalPlayers = roomClient.roomState.players.length || 1;
      const everyoneAnswered = Object.keys(nextAnswers).length >= totalPlayers;
      if (everyoneAnswered) {
        const g = roomClient.roomState.game;
        const nextAll = { ...(g.allAnswers || {}), [g.qIndex]: nextAnswers };
        const isLast = g.qIndex >= g.questions.length - 1;
        await roomClient.pushGameState({
          ...g,
          scores: nextScores,
          allAnswers: nextAll,
          answers: isLast ? nextAnswers : {},
          qIndex: isLast ? g.qIndex : g.qIndex + 1,
          finished: isLast,
        });
      } else {
        await roomClient.pushGameState({
          ...roomClient.roomState.game,
          answers: nextAnswers,
          scores: nextScores,
        });
      }
    } else {
      clearTimer();
      sound.playPop();
      recordLocalAndAdvance(optIdx);
    }
  }

  function render() {
    if (state.phase === 'setup') {
      const cats = [
        { id: 'all', label: 'Karışık' },
        { id: 'genel', label: 'Genel Kültür' },
        { id: 'sinema', label: 'Sinema & Dizi' },
        { id: 'muzik', label: 'Müzik & Sanat' },
        { id: 'spor', label: 'Spor & Tarih' },
      ];
      const diffs = [
        { id: 'all', label: 'Karışık' },
        { id: 'kolay', label: 'Kolay' },
        { id: 'orta', label: 'Orta' },
        { id: 'zor', label: 'Zor' },
      ];

      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('trivia', 'Kafe Trivia')}
          ${renderInlineGuide('trivia', false)}

          <div class="board-panel panel-stack">
            <div>
              <span class="field-label">Zorluk Derecesi</span>
              <div class="segmented-wrap">
                ${diffs.map(d => `
                  <button type="button" class="seg-btn ${state.difficulty === d.id ? 'active' : ''}" data-diff="${d.id}">${d.label}</button>
                `).join('')}
              </div>
            </div>

            <div>
              <span class="field-label">Kategori</span>
              <div class="segmented-wrap">
                ${cats.map(c => `
                  <button type="button" class="seg-btn ${state.category === c.id ? 'active' : ''}" data-cat="${c.id}">${c.label}</button>
                `).join('')}
              </div>
            </div>

            <div>
              <span class="field-label">Soru Sayısı</span>
              <div class="segmented">
                ${[5, 8, 12].map(n => `
                  <button type="button" class="seg-btn ${state.questionCount === n ? 'active' : ''}" data-count="${n}">${n} Soru</button>
                `).join('')}
              </div>
            </div>

            <div>
              <span class="field-label">Soru Süresi</span>
              <div class="segmented-wrap">
                ${[10, 15, 20, 30].map(s => `
                  <button type="button" class="seg-btn ${state.secondsPerQ === s ? 'active' : ''}" data-sec="${s}">${s} sn</button>
                `).join('')}
              </div>
            </div>

            <button id="btn-tr-start" class="btn btn-cobalt btn-lg btn-block" type="button">
              Yarışmayı Başlat
            </button>
          </div>
        </div>
      `;

      bindHeaderActions(container, 'trivia', onExit);
      container.querySelectorAll('[data-diff]').forEach(b => { b.onclick = () => { sound.playPop(); state.difficulty = b.dataset.diff; render(); }; });
      container.querySelectorAll('[data-cat]').forEach(b => { b.onclick = () => { sound.playPop(); state.category = b.dataset.cat; render(); }; });
      container.querySelectorAll('[data-count]').forEach(b => { b.onclick = () => { sound.playPop(); state.questionCount = Number(b.dataset.count); render(); }; });
      container.querySelectorAll('[data-sec]').forEach(b => { b.onclick = () => { sound.playPop(); state.secondsPerQ = Number(b.dataset.sec); render(); }; });
      container.querySelector('#btn-tr-start').onclick = startLocalGame;
      return;
    }

    if (state.phase === 'playing') {
      const q = state.questions[state.qIndex];
      if (!q) return;
      const myChosen = isLiveRoom ? state.answers[roomClient.playerId] : null;
      setMyTurnEdgeGlow(isLiveRoom && myChosen === undefined);
      const answeredCount = Object.keys(state.answers).length;
      const totalPlayers = roomClient.roomState.players.length || 1;
      const diffLabel = q.diff === 'kolay' ? 'Kolay' : q.diff === 'zor' ? 'Zor' : 'Orta';

      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('trivia', isLiveRoom ? 'Kafe Trivia · Canlı' : 'Kafe Trivia', { showMenu: true })}

          <div class="board-panel panel-stack">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
              <span class="player-count">Soru ${state.qIndex + 1} / ${state.questions.length} · ${diffLabel}</span>
              <span id="tr-timer" class="timer-badge ${state.timeLeft <= 4 ? 'urgent' : ''}" style="min-width:66px; height:38px; font-size:1rem;">${state.timeLeft} sn</span>
              ${isLiveRoom ? `<span class="player-count">Cevaplayan: ${answeredCount}/${totalPlayers}</span>` : ''}
            </div>

            <h3 style="margin:6px 0 0; font-family:var(--font-display); font-size:1.35rem; line-height:1.3;">
              ${escapeHtml(q.q)}
            </h3>

            <div class="trivia-options">
              ${q.opts.map((opt, idx) => `
                <button
                  type="button"
                  class="trivia-opt ${myChosen === idx ? 'selected' : ''}"
                  data-opt="${idx}"
                  ${myChosen !== undefined && myChosen !== null ? 'disabled' : ''}
                >
                  ${String.fromCharCode(65 + idx)}) ${escapeHtml(opt)}
                </button>
              `).join('')}
            </div>

            ${isLiveRoom && myChosen !== undefined ? `
              <p style="margin:0; text-align:center; font-weight:800; color:var(--cobalt-lip);">
                Cevabın kilitlendi! Diğer oyuncular veya süre bekleniyor...
              </p>
            ` : ''}
          </div>
        </div>
      `;

      bindHeaderActions(container, 'trivia', () => { clearTimer(); onExit(); }, backToMenu);
      container.querySelectorAll('[data-opt]').forEach(btn => {
        btn.onclick = () => chooseOption(Number(btn.dataset.opt));
      });
      return;
    }

    if (state.phase === 'finished') {
      setMyTurnEdgeGlow(false);
      const playersList = isLiveRoom
        ? [...roomClient.roomState.players].sort((a, b) => (state.scores[b.id] || 0) - (state.scores[a.id] || 0))
        : [];

      const reviewRows = state.questions.map((q, idx) => {
        const chosen = isLiveRoom
          ? (state.allAnswers[idx]?.[roomClient.playerId] ?? null)
          : (state.localHistory[idx]?.chosen ?? null);
        const isCorrect = chosen === q.ans;
        const isEmpty = chosen === null || chosen === undefined;
        return { q, chosen, isCorrect, isEmpty };
      });

      const localCorrectCount = reviewRows.filter(r => r.isCorrect).length;

      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('trivia', 'Kafe Trivia · Sonuçlar', { showMenu: !isLiveRoom })}
          <div class="board-panel panel-stack" style="text-align:center;">
            <h3 style="margin:0; font-family:var(--font-display); font-size:1.8rem;">Yarışma Bitti</h3>

            ${isLiveRoom ? `
              <div class="panel-stack" style="gap:8px; text-align:left;">
                ${playersList.map((p, idx) => `
                  <div class="team-pill ${idx === 0 ? 'active-turn' : ''}">
                    <span class="team-name">${idx + 1}. ${escapeHtml(p.name)}</span>
                    <span class="team-score">${state.scores[p.id] || 0} Puan</span>
                  </div>
                `).join('')}
              </div>
            ` : `
              <p style="margin:0; font-size:1.15rem; font-weight:800; color:var(--cobalt-lip);">
                Toplam: ${localCorrectCount * 10} Puan (${localCorrectCount} / ${state.questions.length} Doğru)
              </p>
            `}

            <div style="text-align:left;">
              <span class="field-label">Cevap Özeti</span>
              <div class="review-list">
                ${reviewRows.map((r, i) => `
                  <div class="review-item ${r.isEmpty ? 'empty' : r.isCorrect ? 'ok' : 'bad'}">
                    <div style="font-weight:800; margin-bottom:4px;">${i + 1}. ${escapeHtml(r.q.q)}</div>
                    <div>
                      Cevabın: <strong>${r.isEmpty ? 'Boş' : escapeHtml(r.q.opts[r.chosen])}</strong>
                      ${!r.isCorrect ? `<br/>Doğru: <strong>${escapeHtml(r.q.opts[r.q.ans])}</strong>` : ' · Doğru'}
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>

            ${isLiveRoom ? `
              <button id="btn-tr-room-exit" class="btn btn-cobalt btn-lg btn-block" type="button">Masa Odasına Dön</button>
            ` : `
              <div class="two-col">
                <button id="btn-tr-again" class="btn btn-cobalt btn-lg" type="button">Tekrar Oyna</button>
                <button id="btn-tr-setup" class="btn btn-cream btn-lg" type="button">Ayarlar</button>
              </div>
            `}
          </div>
        </div>
      `;

      bindHeaderActions(container, 'trivia', onExit, backToMenu);
      const roomExit = container.querySelector('#btn-tr-room-exit');
      if (roomExit) roomExit.onclick = async () => { sound.playPop(); await roomClient.clearGameState(); onExit(); };
      const againBtn = container.querySelector('#btn-tr-again');
      if (againBtn) againBtn.onclick = startLocalGame;
      const setupBtn = container.querySelector('#btn-tr-setup');
      if (setupBtn) setupBtn.onclick = backToMenu;
    }
  }

  render();
  return () => {
    setMyTurnEdgeGlow(false);
    clearTimer();
    if (unsub) unsub();
    if (cleanupChat) cleanupChat();
  };
}
