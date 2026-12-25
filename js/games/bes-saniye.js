import { FIVE_SECOND_PROMPTS, shuffle } from '../data/games-data.js';
import { sound, burstConfetti } from '../sound.js';
import { escapeHtml, renderGameHeader, renderInlineGuide, bindHeaderActions } from '../ui-helpers.js';

export function mountBesSaniye(container, onExit) {
  let state = {
    phase: 'setup', // setup | ready | running | judge | winner
    players: [],
    warning: '',
    scores: [],
    duration: 5,       // 5, 7, 10
    targetScore: 5,    // 5, 10, 15
    turnIndex: 0,
    deck: shuffle(FIVE_SECOND_PROMPTS),
    cardIndex: 0,
    timeLeft: 5,
    timerId: null,
  };

  function clearTimer() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function backToMenu() {
    clearTimer();
    state.phase = 'setup';
    state.warning = '';
    render();
  }

  function startMatch() {
    if (state.players.length === 0) {
      sound.playTabu();
      state.warning = 'Oyuna başlamak için önce oyuncu adı ekleyin.';
      render();
      return;
    }
    if (state.players.length < 2) {
      sound.playTabu();
      state.warning = 'En az 2 oyuncu adı girmeniz gerekiyor.';
      render();
      return;
    }
    state.warning = '';
    state.scores = state.players.map(() => 0);
    state.turnIndex = 0;
    state.deck = shuffle(FIVE_SECOND_PROMPTS);
    state.cardIndex = 0;
    state.phase = 'ready';
    sound.playPop();
    render();
  }

  function startCountdown() {
    state.phase = 'running';
    state.timeLeft = state.duration;
    sound.playPop();
    render();

    clearTimer();
    state.timerId = setInterval(() => {
      state.timeLeft--;
      if (state.timeLeft > 0) sound.playTick();
      const el = container.querySelector('#fs-big-timer');
      if (el) el.textContent = state.timeLeft;
      if (state.timeLeft <= 0) {
        clearTimer();
        sound.playTabu();
        state.phase = 'judge';
        render();
      }
    }, 1000);
  }

  function nextTurn(wonPoint) {
    if (wonPoint) {
      sound.playSuccess();
      state.scores[state.turnIndex]++;
      if (state.scores[state.turnIndex] >= state.targetScore) {
        state.phase = 'winner';
        sound.playFanfare();
        burstConfetti();
        render();
        return;
      }
    } else {
      sound.playPass();
    }
    state.turnIndex = (state.turnIndex + 1) % state.players.length;
    state.cardIndex = (state.cardIndex + 1) % state.deck.length;
    state.phase = 'ready';
    render();
  }

  function render() {
    if (state.phase === 'setup') {
      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('bes-saniye', '5 Saniye Kuralı')}
          ${renderInlineGuide('bes-saniye', false)}

          <div class="board-panel panel-stack">
            <div>
              <label class="field-label">Oyuncular (${state.players.length} / 10 · En az 2)</label>
              ${state.players.length === 0 ? `
                <p style="margin:0 0 8px; font-size:0.88rem; font-weight:700; color:var(--ink-muted);">
                  Masadaki oyuncuların adını aşağıdan ekleyin.
                </p>
              ` : `
                <div class="player-chips-list">
                  ${state.players.map((p, idx) => `
                    <span class="player-chip">
                      ${escapeHtml(p)}
                      <button type="button" data-del="${idx}" aria-label="${escapeHtml(p)} sil">×</button>
                    </span>
                  `).join('')}
                </div>
              `}
            </div>

            ${state.players.length < 10 ? `
              <form id="fs-add-form" class="add-player-row">
                <input id="fs-name-input" class="text-input" placeholder="Oyuncu adı ekle..." maxlength="16" autocomplete="off" />
                <button class="btn btn-honey" type="submit">Ekle</button>
              </form>
            ` : ''}

            ${state.warning ? `<div class="validation-banner" role="alert">${escapeHtml(state.warning)}</div>` : ''}

            <div>
              <span class="field-label">Cevap Süresi</span>
              <div class="segmented">
                ${[5, 7, 10].map(s => `
                  <button type="button" class="seg-btn ${state.duration === s ? 'active' : ''}" data-dur="${s}">${s} sn</button>
                `).join('')}
              </div>
            </div>

            <div>
              <span class="field-label">Hedef Puan</span>
              <div class="segmented">
                ${[5, 10, 15].map(t => `
                  <button type="button" class="seg-btn ${state.targetScore === t ? 'active' : ''}" data-target="${t}">${t} Puan</button>
                `).join('')}
              </div>
            </div>

            <button id="btn-fs-start" class="btn btn-honey btn-lg btn-block" type="button">
              Başla
            </button>
          </div>
        </div>
      `;

      bindHeaderActions(container, 'bes-saniye', onExit);
      container.querySelectorAll('[data-del]').forEach(b => {
        b.onclick = () => { sound.playPass(); state.players.splice(Number(b.dataset.del), 1); state.warning = ''; render(); };
      });
      const form = container.querySelector('#fs-add-form');
      if (form) {
        form.onsubmit = (e) => {
          e.preventDefault();
          const val = container.querySelector('#fs-name-input').value.trim();
          if (!val) return;
          sound.playPop();
          state.players.push(val);
          state.warning = '';
          render();
          container.querySelector('#fs-name-input')?.focus();
        };
      }
      container.querySelectorAll('[data-dur]').forEach(b => { b.onclick = () => { sound.playPop(); state.duration = Number(b.dataset.dur); render(); }; });
      container.querySelectorAll('[data-target]').forEach(b => { b.onclick = () => { sound.playPop(); state.targetScore = Number(b.dataset.target); render(); }; });
      container.querySelector('#btn-fs-start').onclick = startMatch;
      return;
    }

    if (state.phase === 'winner') {
      const champ = state.players[state.turnIndex];
      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('bes-saniye', '5 Saniye Kuralı', { showMenu: true })}
          <div class="board-panel panel-stack" style="text-align:center;">
            <h3 style="margin:0; font-family:var(--font-display); font-size:2rem; color:var(--coral-lip);">${escapeHtml(champ)} Kazandı</h3>
            <div class="two-col">
              <button id="btn-fs-again" class="btn btn-honey btn-lg" type="button">Tekrar Oyna</button>
              <button id="btn-fs-setup" class="btn btn-cream btn-lg" type="button">Ayarlar</button>
            </div>
          </div>
        </div>
      `;
      bindHeaderActions(container, 'bes-saniye', onExit, backToMenu);
      container.querySelector('#btn-fs-again').onclick = startMatch;
      container.querySelector('#btn-fs-setup').onclick = backToMenu;
      return;
    }

    const currentPlayer = state.players[state.turnIndex];
    const prompt = state.deck[state.cardIndex];

    container.innerHTML = `
      <div class="view-enter">
        ${renderGameHeader('bes-saniye', '5 Saniye Kuralı', { showMenu: true })}

        <div class="player-chips-list" style="margin-bottom:14px; justify-content:center;">
          ${state.players.map((p, i) => `
            <span class="player-chip" style="${i === state.turnIndex ? 'border-color:var(--honey); background:var(--honey-soft);' : ''}">
              ${escapeHtml(p)}: <strong>${state.scores[i]}</strong>/${state.targetScore}
            </span>
          `).join('')}
        </div>

        <div class="cozy-card">
          <span class="cozy-card-type">${escapeHtml(currentPlayer)}</span>
          <p class="cozy-card-text">${escapeHtml(prompt)}</p>
          ${state.phase === 'running' ? `<div id="fs-big-timer" class="big-letter" style="color:var(--coral); margin-top:14px;">${state.timeLeft}</div>` : ''}
        </div>

        ${state.phase === 'ready' ? `
          <button id="btn-fs-go" class="btn btn-coral btn-lg btn-block" type="button">
            Süreyi Başlat (${state.duration} sn)
          </button>
        ` : state.phase === 'running' ? `
          <button id="btn-fs-early-ok" class="btn btn-sage btn-lg btn-block" type="button">
            Başardı (+1)
          </button>
        ` : `
          <div class="two-col">
            <button id="btn-fs-fail" class="btn btn-berry btn-lg" type="button">Yetiştiremedi</button>
            <button id="btn-fs-ok" class="btn btn-sage btn-lg" type="button">Başardı (+1)</button>
          </div>
        `}
      </div>
    `;

    bindHeaderActions(container, 'bes-saniye', () => { clearTimer(); onExit(); }, backToMenu);
    const goBtn = container.querySelector('#btn-fs-go');
    if (goBtn) goBtn.onclick = startCountdown;
    const earlyBtn = container.querySelector('#btn-fs-early-ok');
    if (earlyBtn) earlyBtn.onclick = () => { clearTimer(); nextTurn(true); };
    const okBtn = container.querySelector('#btn-fs-ok');
    if (okBtn) okBtn.onclick = () => nextTurn(true);
    const failBtn = container.querySelector('#btn-fs-fail');
    if (failBtn) failBtn.onclick = () => nextTurn(false);
  }

  render();
  return () => clearTimer();
}
