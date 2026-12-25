import { TABU_CARDS, pickNextTabuTeams, shuffle } from '../data/games-data.js';
import { sound, burstConfetti } from '../sound.js';
import { escapeHtml, renderGameHeader, renderInlineGuide, bindHeaderActions } from '../ui-helpers.js';

export function mountTabu(container, onExit) {
  const [initialTeamA, initialTeamB] = pickNextTabuTeams();
  let state = {
    phase: 'setup', // setup | ready | playing | summary | winner
    teamA: initialTeamA,
    teamB: initialTeamB,
    scoreA: 0,
    scoreB: 0,
    duration: 60,        // Exact options: 30, 45, 60, 90, 120
    passLimit: 5,        // Options: 0, 1, 2, 3, 5 (max 5 passes)
    targetScore: 25,     // 15, 25, 35, 0 (Sınırsız)
    tabuPenalty: 1,      // 1 (-1 puan) or 0 (cezasız)
    category: 'all',     // all | yemek | gunluk | kultur
    activeTeam: 'A',
    deck: shuffle(TABU_CARDS),
    cardIndex: 0,
    timeLeft: 60,
    paused: false,
    passesLeft: 5,
    roundCorrect: 0,
    roundTabu: 0,
    roundPass: 0,
    timerId: null,
  };

  function clearTimer() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function buildDeck() {
    const pool = state.category === 'all'
      ? TABU_CARDS
      : TABU_CARDS.filter(c => c.cat === state.category);
    state.deck = shuffle(pool.length ? pool : TABU_CARDS);
    state.cardIndex = 0;
  }

  function nextCard() {
    state.cardIndex++;
    if (state.cardIndex >= state.deck.length) {
      buildDeck();
    }
  }

  function checkWinner() {
    if (state.targetScore > 0 && (state.scoreA >= state.targetScore || state.scoreB >= state.targetScore)) {
      clearTimer();
      state.phase = 'winner';
      sound.playFanfare();
      burstConfetti();
      render();
      return true;
    }
    return false;
  }

  function backToMenu() {
    clearTimer();
    state.paused = false;
    state.phase = 'setup';
    render();
  }

  function runCountdownTick() {
    clearTimer();
    state.timerId = setInterval(() => {
      if (state.paused) return;
      state.timeLeft--;
      if (state.timeLeft <= 5 && state.timeLeft > 0) {
        sound.playTick();
      }
      const badge = container.querySelector('#tabu-timer');
      if (badge) {
        badge.textContent = state.timeLeft;
        badge.classList.toggle('urgent', state.timeLeft <= 10);
      }
      if (state.timeLeft <= 0) {
        clearTimer();
        state.phase = 'summary';
        sound.playFanfare();
        if (state.roundCorrect >= 4) burstConfetti();
        render();
      }
    }, 1000);
  }

  function startRound() {
    state.phase = 'playing';
    state.timeLeft = state.duration;
    state.paused = false;
    state.passesLeft = state.passLimit;
    state.roundCorrect = 0;
    state.roundTabu = 0;
    state.roundPass = 0;
    sound.playPop();
    render();
    runCountdownTick();
  }

  function renderScoreboard(showTimer = false) {
    return `
      <div class="scoreboard-strip">
        <div class="team-pill ${state.activeTeam === 'A' ? 'active-turn' : ''}">
          <span class="team-name">${escapeHtml(state.teamA)}</span>
          <span class="team-score">${state.scoreA}</span>
        </div>
        ${showTimer
          ? `<div id="tabu-timer" class="timer-badge ${state.timeLeft <= 10 ? 'urgent' : ''}">${state.timeLeft}</div>`
          : `<div class="timer-badge">${state.duration}s</div>`
        }
        <div class="team-pill ${state.activeTeam === 'B' ? 'active-turn' : ''}">
          <span class="team-name">${escapeHtml(state.teamB)}</span>
          <span class="team-score">${state.scoreB}</span>
        </div>
      </div>
    `;
  }

  function render() {
    if (state.phase === 'setup') {
      const cats = [
        { id: 'all', label: 'Tüm Kartlar' },
        { id: 'yemek', label: 'Yemek & Kafe' },
        { id: 'gunluk', label: 'Günlük Hayat' },
        { id: 'kultur', label: 'Kültür & Eğlence' },
      ];

      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('tabu', 'Tabu Masası')}
          ${renderInlineGuide('tabu', false)}

          <div class="board-panel panel-stack">
            <div class="two-col">
              <div>
                <label class="field-label" for="team-a-input">1. Takım</label>
                <input id="team-a-input" class="text-input" value="${escapeHtml(state.teamA)}" maxlength="22" />
              </div>
              <div>
                <label class="field-label" for="team-b-input">2. Takım</label>
                <input id="team-b-input" class="text-input" value="${escapeHtml(state.teamB)}" maxlength="22" />
              </div>
            </div>

            <div>
              <span class="field-label">Tur Süresi</span>
              <div class="segmented-wrap">
                ${[30, 45, 60, 90, 120].map(sec => `
                  <button type="button" class="seg-btn ${state.duration === sec ? 'active' : ''}" data-dur="${sec}">${sec} sn</button>
                `).join('')}
              </div>
            </div>

            <div>
              <span class="field-label">Pas Hakkı</span>
              <div class="segmented-wrap">
                ${[0, 1, 2, 3, 5].map(p => `
                  <button type="button" class="seg-btn ${state.passLimit === p ? 'active' : ''}" data-pass="${p}">${p === 0 ? 'Pas Yok' : `${p} Pas`}</button>
                `).join('')}
              </div>
            </div>

            <div>
              <span class="field-label">Hedef Puan</span>
              <div class="segmented-wrap">
                ${[15, 25, 35, 0].map(t => `
                  <button type="button" class="seg-btn ${state.targetScore === t ? 'active' : ''}" data-target="${t}">${t === 0 ? 'Sınırsız' : `${t} Puan`}</button>
                `).join('')}
              </div>
            </div>

            <div>
              <span class="field-label">Tabu Cezası</span>
              <div class="two-col">
                <button type="button" class="seg-btn ${state.tabuPenalty === 1 ? 'active' : ''}" data-pen="1">Klasik (-1)</button>
                <button type="button" class="seg-btn ${state.tabuPenalty === 0 ? 'active' : ''}" data-pen="0">Cezasız (0)</button>
              </div>
            </div>

            <div>
              <span class="field-label">Kelime Paketi</span>
              <div class="two-col">
                ${cats.map(c => `
                  <button type="button" class="seg-btn ${state.category === c.id ? 'active' : ''}" data-cat="${c.id}">${c.label}</button>
                `).join('')}
              </div>
            </div>

            <button id="btn-tabu-start" class="btn btn-coral btn-lg btn-block" type="button">
              Başla
            </button>
          </div>
        </div>
      `;

      bindHeaderActions(container, 'tabu', onExit);
      container.querySelectorAll('[data-dur]').forEach(btn => {
        btn.onclick = () => { sound.playPop(); state.duration = Number(btn.dataset.dur); render(); };
      });
      container.querySelectorAll('[data-pass]').forEach(btn => {
        btn.onclick = () => { sound.playPop(); state.passLimit = Number(btn.dataset.pass); render(); };
      });
      container.querySelectorAll('[data-target]').forEach(btn => {
        btn.onclick = () => { sound.playPop(); state.targetScore = Number(btn.dataset.target); render(); };
      });
      container.querySelectorAll('[data-pen]').forEach(btn => {
        btn.onclick = () => { sound.playPop(); state.tabuPenalty = Number(btn.dataset.pen); render(); };
      });
      container.querySelectorAll('[data-cat]').forEach(btn => {
        btn.onclick = () => { sound.playPop(); state.category = btn.dataset.cat; render(); };
      });
      container.querySelector('#btn-tabu-start').onclick = () => {
        state.teamA = container.querySelector('#team-a-input').value.trim() || initialTeamA;
        state.teamB = container.querySelector('#team-b-input').value.trim() || initialTeamB;
        state.scoreA = 0;
        state.scoreB = 0;
        state.activeTeam = 'A';
        buildDeck();
        state.phase = 'ready';
        sound.playPop();
        render();
      };
      return;
    }

    if (state.phase === 'ready') {
      const currentName = state.activeTeam === 'A' ? state.teamA : state.teamB;
      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('tabu', 'Tabu Masası', { showMenu: true })}
          ${renderScoreboard(false)}
          <div class="board-panel panel-stack" style="text-align:center; padding: 28px 20px;">
            <p style="margin:0; font-weight:800; color:var(--ink-muted);">Sıradaki Takım ${state.targetScore > 0 ? `· Hedef ${state.targetScore}` : ''}</p>
            <h3 style="margin:0; font-family:var(--font-display); font-size:1.95rem; color:var(--coral-lip);">${escapeHtml(currentName)}</h3>
            <p style="margin:0 auto; max-width:34ch; color:var(--ink-secondary); font-weight:600;">
              Anlatıcı telefonu alsın, rakip takımdan biri yasaklı kelimeleri kontrol etsin.
            </p>
            <button id="btn-go-round" class="btn btn-sage btn-lg btn-block" type="button">
              Turu Başlat (${state.duration} sn)
            </button>
          </div>
        </div>
      `;
      bindHeaderActions(container, 'tabu', onExit, backToMenu);
      container.querySelector('#btn-go-round').onclick = startRound;
      return;
    }

    if (state.phase === 'playing') {
      const card = state.deck[state.cardIndex];
      container.innerHTML = `
        <div>
          ${renderGameHeader('tabu', 'Tabu Masası', { showMenu: true })}
          ${renderScoreboard(true)}

          ${state.paused ? `
            <div class="board-panel panel-stack" style="text-align:center; padding:36px 20px; margin-bottom:16px;">
              <h3 style="margin:0; font-family:var(--font-display); font-size:1.7rem;">Tur Duraklatıldı</h3>
              <p style="margin:0; color:var(--ink-secondary); font-weight:600;">Kart gizlendi, kalan süre ${state.timeLeft} sn.</p>
              <button id="btn-tabu-resume" class="btn btn-sage btn-lg" type="button">Devam Et</button>
            </div>
          ` : `
            <div class="tabu-card" key="${state.cardIndex}">
              <div class="tabu-card-head">
                <h3 class="tabu-main-word">${escapeHtml(card.word)}</h3>
              </div>
              <ul class="tabu-forbidden-list">
                ${card.forbidden.map(w => `<li>${escapeHtml(w)}</li>`).join('')}
              </ul>
            </div>

            <div class="tabu-controls">
              <button id="btn-tabu-fail" class="btn btn-berry" type="button">Tabu (${state.tabuPenalty ? '-1' : '0'})</button>
              <button id="btn-tabu-pass" class="btn btn-honey" type="button" ${state.passesLeft <= 0 ? 'disabled' : ''}>
                Pas (${state.passesLeft})
              </button>
              <button id="btn-tabu-ok" class="btn btn-sage" type="button">Doğru (+1)</button>
            </div>

            <div style="text-align:center; margin-top:12px;">
              <button id="btn-tabu-pause" class="subtle-link-btn" type="button">Süreyi Duraklat</button>
            </div>
          `}
        </div>
      `;

      bindHeaderActions(container, 'tabu', () => { clearTimer(); onExit(); }, backToMenu);

      if (state.paused) {
        container.querySelector('#btn-tabu-resume').onclick = () => {
          sound.playPop();
          state.paused = false;
          render();
        };
        return;
      }

      container.querySelector('#btn-tabu-pause').onclick = () => {
        sound.playPass();
        state.paused = true;
        render();
      };
      container.querySelector('#btn-tabu-ok').onclick = () => {
        sound.playSuccess();
        if (state.activeTeam === 'A') state.scoreA++; else state.scoreB++;
        state.roundCorrect++;
        if (checkWinner()) return;
        nextCard();
        render();
      };
      container.querySelector('#btn-tabu-fail').onclick = () => {
        sound.playTabu();
        if (state.tabuPenalty) {
          if (state.activeTeam === 'A') state.scoreA = Math.max(0, state.scoreA - 1);
          else state.scoreB = Math.max(0, state.scoreB - 1);
        }
        state.roundTabu++;
        nextCard();
        render();
      };
      container.querySelector('#btn-tabu-pass').onclick = () => {
        if (state.passesLeft <= 0) return;
        sound.playPass();
        state.passesLeft--;
        state.roundPass++;
        nextCard();
        render();
      };
      return;
    }

    if (state.phase === 'summary') {
      const currentName = state.activeTeam === 'A' ? state.teamA : state.teamB;
      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('tabu', 'Tabu Masası', { showMenu: true })}
          ${renderScoreboard(false)}
          <div class="board-panel panel-stack" style="text-align:center;">
            <h3 style="margin:0; font-family:var(--font-display); font-size:1.75rem;">Süre Doldu</h3>
            <p style="margin:0; font-weight:700; color:var(--ink-secondary);">${escapeHtml(currentName)} tur özeti</p>
            <div class="segmented">
              <div class="board-panel" style="padding:12px; box-shadow:none; background:var(--sage-soft); border-color:var(--sage);">
                <div style="font-size:1.5rem; font-family:var(--font-display); font-weight:700; color:var(--sage-lip);">${state.roundCorrect}</div>
                <div style="font-size:0.82rem; font-weight:800;">Doğru</div>
              </div>
              <div class="board-panel" style="padding:12px; box-shadow:none; background:var(--honey-soft); border-color:var(--honey);">
                <div style="font-size:1.5rem; font-family:var(--font-display); font-weight:700; color:#7D5405;">${state.roundPass}</div>
                <div style="font-size:0.82rem; font-weight:800;">Pas</div>
              </div>
              <div class="board-panel" style="padding:12px; box-shadow:none; background:var(--berry-soft); border-color:var(--berry);">
                <div style="font-size:1.5rem; font-family:var(--font-display); font-weight:700; color:var(--berry-lip);">${state.roundTabu}</div>
                <div style="font-size:0.82rem; font-weight:800;">Tabu</div>
              </div>
            </div>
            <button id="btn-next-turn" class="btn btn-coral btn-lg btn-block" type="button">
              Diğer Takıma Geç
            </button>
          </div>
        </div>
      `;
      bindHeaderActions(container, 'tabu', onExit, backToMenu);
      container.querySelector('#btn-next-turn').onclick = () => {
        sound.playPop();
        state.activeTeam = state.activeTeam === 'A' ? 'B' : 'A';
        nextCard();
        state.phase = 'ready';
        render();
      };
      return;
    }

    if (state.phase === 'winner') {
      const winName = state.scoreA >= state.scoreB ? state.teamA : state.teamB;
      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('tabu', 'Tabu Masası', { showMenu: true })}
          ${renderScoreboard(false)}
          <div class="board-panel panel-stack" style="text-align:center;">
            <h3 style="margin:0; font-family:var(--font-display); font-size:1.95rem; color:var(--coral-lip);">${escapeHtml(winName)} Kazandı</h3>
            <p style="margin:0; font-weight:700; color:var(--ink-secondary);">
              ${escapeHtml(state.teamA)} ${state.scoreA} – ${state.scoreB} ${escapeHtml(state.teamB)}
            </p>
            <div class="two-col">
              <button id="btn-tabu-rematch" class="btn btn-coral btn-lg" type="button">Rövanş</button>
              <button id="btn-tabu-settings" class="btn btn-cream btn-lg" type="button">Ayarlar</button>
            </div>
          </div>
        </div>
      `;
      bindHeaderActions(container, 'tabu', onExit, backToMenu);
      container.querySelector('#btn-tabu-rematch').onclick = () => {
        sound.playPop();
        state.scoreA = 0; state.scoreB = 0; state.activeTeam = 'A';
        buildDeck();
        state.phase = 'ready';
        render();
      };
      container.querySelector('#btn-tabu-settings').onclick = backToMenu;
    }
  }

  render();
  return () => clearTimer();
}
