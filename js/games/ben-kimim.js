import { BEN_KIMIM_DECK, shuffle } from '../data/games-data.js';
import { sound, burstConfetti } from '../sound.js';
import { escapeHtml, renderGameHeader, renderInlineGuide, bindHeaderActions } from '../ui-helpers.js';

export function mountBenKimim(container, onExit) {
  let state = {
    phase: 'setup', // setup | countdown | playing | summary
    category: 'all',
    duration: 60, // 30, 45, 60, 90, 120
    deck: [],
    index: 0,
    prepCount: 3,
    timeLeft: 60,
    correctList: [],
    passList: [],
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
    render();
  }

  // 3-2-1 prep countdown so player has time to lift phone to forehead without seeing 1st word!
  function startPrepCountdown() {
    clearTimer();
    const pool = state.category === 'all'
      ? BEN_KIMIM_DECK
      : BEN_KIMIM_DECK.filter(c => c.cat === state.category);
    state.deck = shuffle(pool.length ? pool : BEN_KIMIM_DECK);
    state.index = 0;
    state.correctList = [];
    state.passList = [];
    state.prepCount = 3;
    state.phase = 'countdown';
    sound.playTick();
    render();

    state.timerId = setInterval(() => {
      state.prepCount--;
      if (state.prepCount > 0) {
        sound.playTick();
        render();
      } else {
        clearTimer();
        beginActiveRound();
      }
    }, 900);
  }

  function beginActiveRound() {
    state.timeLeft = state.duration;
    state.phase = 'playing';
    sound.playPop();
    render();

    clearTimer();
    state.timerId = setInterval(() => {
      state.timeLeft--;
      if (state.timeLeft <= 5 && state.timeLeft > 0) sound.playTick();
      const el = container.querySelector('#bk-timer');
      if (el) {
        el.textContent = `${state.timeLeft} sn`;
        el.classList.toggle('urgent', state.timeLeft <= 10);
      }
      if (state.timeLeft <= 0) {
        clearTimer();
        state.phase = 'summary';
        sound.playFanfare();
        if (state.correctList.length >= 3) burstConfetti();
        render();
      }
    }, 1000);
  }

  function nextWord(isCorrect) {
    const item = state.deck[state.index];
    if (isCorrect) {
      sound.playSuccess();
      state.correctList.push(item.word);
    } else {
      sound.playPass();
      state.passList.push(item.word);
    }
    state.index++;
    if (state.index >= state.deck.length) {
      state.deck = shuffle(state.deck);
      state.index = 0;
    }
    render();
  }

  function render() {
    if (state.phase === 'setup') {
      const cats = [
        { id: 'all', label: 'Karışık' },
        { id: 'unlu', label: 'Ünlüler' },
        { id: 'yemek', label: 'Yemek' },
        { id: 'esya', label: 'Eşya' },
        { id: 'hayvan', label: 'Hayvan' },
      ];

      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('ben-kimim', 'Ben Kimim?')}
          ${renderInlineGuide('ben-kimim', false)}

          <div class="board-panel panel-stack">
            <div>
              <span class="field-label">Kategori</span>
              <div class="segmented-wrap">
                ${cats.map(c => `
                  <button type="button" class="seg-btn ${state.category === c.id ? 'active' : ''}" data-cat="${c.id}">${c.label}</button>
                `).join('')}
              </div>
            </div>

            <div>
              <span class="field-label">Tur Süresi</span>
              <div class="segmented-wrap">
                ${[30, 45, 60, 90, 120].map(s => `
                  <button type="button" class="seg-btn ${state.duration === s ? 'active' : ''}" data-dur="${s}">${s} sn</button>
                `).join('')}
              </div>
            </div>

            <button id="btn-bk-start" class="btn btn-sage btn-lg btn-block" type="button">
              Başla (3 sn Hazırlık)
            </button>
          </div>
        </div>
      `;

      bindHeaderActions(container, 'ben-kimim', onExit);
      container.querySelectorAll('[data-cat]').forEach(b => { b.onclick = () => { sound.playPop(); state.category = b.dataset.cat; render(); }; });
      container.querySelectorAll('[data-dur]').forEach(b => { b.onclick = () => { sound.playPop(); state.duration = Number(b.dataset.dur); render(); }; });
      container.querySelector('#btn-bk-start').onclick = startPrepCountdown;
      return;
    }

    if (state.phase === 'countdown') {
      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('ben-kimim', 'Ben Kimim?', { showMenu: true })}
          <div class="forehead-stage" style="background:var(--cobalt); border-color:var(--cobalt-lip); box-shadow:0 10px 0 var(--cobalt-lip);">
            <p style="margin:0 0 10px; opacity:0.9; font-weight:800;">Telefonu alnına kaldır</p>
            <div class="forehead-word" style="font-size:4.2rem;">${state.prepCount}</div>
          </div>
        </div>
      `;
      bindHeaderActions(container, 'ben-kimim', () => { clearTimer(); onExit(); }, backToMenu);
      return;
    }

    if (state.phase === 'playing') {
      const card = state.deck[state.index];
      container.innerHTML = `
        <div>
          ${renderGameHeader('ben-kimim', 'Ben Kimim?', { showMenu: true })}
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
            <span class="player-count">Doğru: ${state.correctList.length}</span>
            <span id="bk-timer" class="timer-badge ${state.timeLeft <= 10 ? 'urgent' : ''}" style="height:42px; font-size:1.1rem;">${state.timeLeft} sn</span>
            <span class="player-count">Pas: ${state.passList.length}</span>
          </div>

          <div class="forehead-stage">
            <h3 class="forehead-word">${escapeHtml(card.word)}</h3>
          </div>

          <div class="two-col">
            <button id="btn-bk-pass" class="btn btn-honey btn-lg" type="button">Pas</button>
            <button id="btn-bk-ok" class="btn btn-sage btn-lg" type="button">Bildim (+1)</button>
          </div>
        </div>
      `;

      bindHeaderActions(container, 'ben-kimim', () => { clearTimer(); onExit(); }, backToMenu);
      container.querySelector('#btn-bk-pass').onclick = () => nextWord(false);
      container.querySelector('#btn-bk-ok').onclick = () => nextWord(true);
      return;
    }

    if (state.phase === 'summary') {
      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('ben-kimim', 'Ben Kimim?', { showMenu: true })}
          <div class="board-panel panel-stack" style="text-align:center;">
            <h3 style="margin:0; font-family:var(--font-display); font-size:1.85rem;">Süre Doldu</h3>
            <p style="margin:0; font-size:1.15rem; font-weight:800; color:var(--sage-lip);">
              ${state.correctList.length} doğru · ${state.passList.length} pas
            </p>
            ${state.correctList.length ? `
              <div class="chain-history">
                ${state.correctList.map(w => `<span class="word-pill" style="background:var(--sage-soft); border-color:var(--sage);">${escapeHtml(w)}</span>`).join('')}
              </div>
            ` : ''}
            <div class="two-col">
              <button id="btn-bk-again" class="btn btn-sage btn-lg" type="button">Yeni Tur</button>
              <button id="btn-bk-setup" class="btn btn-cream btn-lg" type="button">Ayarlar</button>
            </div>
          </div>
        </div>
      `;
      bindHeaderActions(container, 'ben-kimim', onExit, backToMenu);
      container.querySelector('#btn-bk-again').onclick = startPrepCountdown;
      container.querySelector('#btn-bk-setup').onclick = backToMenu;
    }
  }

  render();
  return () => clearTimer();
}
