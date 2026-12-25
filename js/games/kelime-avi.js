import { KELIME_CATEGORIES } from '../data/games-data.js';
import { sound, burstConfetti } from '../sound.js';
import { escapeHtml, renderGameHeader, renderInlineGuide, bindHeaderActions } from '../ui-helpers.js';

const TURKISH_LETTERS = ['A', 'B', 'C', 'Ç', 'D', 'E', 'F', 'G', 'H', 'İ', 'K', 'L', 'M', 'N', 'O', 'P', 'R', 'S', 'Ş', 'T', 'U', 'V', 'Y', 'Z'];

export function mountKelimeZinciri(container, onExit) {
  let state = {
    phase: 'setup', // setup | playing | over
    category: KELIME_CATEGORIES[0],
    secondsPerTurn: 10,
    maxLives: 3,
    lives: 3,
    currentLetter: 'K',
    timeLeft: 10,
    streak: 0,
    words: [],
    warning: '',
    timerId: null,
  };

  function clearTimer() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function randomLetter() {
    return TURKISH_LETTERS[Math.floor(Math.random() * TURKISH_LETTERS.length)];
  }

  function startTurnTimer() {
    clearTimer();
    state.timeLeft = state.secondsPerTurn;
    state.timerId = setInterval(() => {
      state.timeLeft--;
      if (state.timeLeft <= 3 && state.timeLeft > 0) sound.playTick();
      const el = container.querySelector('#kz-timer');
      if (el) {
        el.textContent = `${state.timeLeft} sn`;
        el.classList.toggle('urgent', state.timeLeft <= 3);
      }
      if (state.timeLeft <= 0) {
        clearTimer();
        state.lives--;
        state.warning = '';
        sound.playTabu();
        if (state.lives <= 0) {
          state.phase = 'over';
          render();
        } else {
          state.currentLetter = randomLetter();
          render();
          startTurnTimer();
        }
      }
    }, 1000);
  }

  function backToMenu() {
    clearTimer();
    state.phase = 'setup';
    state.warning = '';
    render();
  }

  function startGame() {
    state.currentLetter = randomLetter();
    state.streak = 0;
    state.lives = state.maxLives;
    state.words = [];
    state.warning = '';
    state.phase = 'playing';
    sound.playPop();
    render();
    startTurnTimer();
  }

  function render() {
    if (state.phase === 'setup') {
      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('kelime', 'Son Harf Zinciri')}
          ${renderInlineGuide('kelime', false)}

          <div class="board-panel panel-stack">
            <div>
              <span class="field-label">Kategori</span>
              <div class="two-col">
                ${KELIME_CATEGORIES.map(c => `
                  <button type="button" class="seg-btn ${state.category.id === c.id ? 'active' : ''}" data-cat="${c.id}">
                    ${c.name}
                  </button>
                `).join('')}
              </div>
              <p style="margin:8px 0 0; font-size:0.88rem; font-weight:600; color:var(--ink-secondary);">${state.category.desc}</p>
            </div>

            <div>
              <span class="field-label">Tur Süresi</span>
              <div class="segmented-wrap">
                ${[5, 7, 10, 15, 20].map(s => `
                  <button type="button" class="seg-btn ${state.secondsPerTurn === s ? 'active' : ''}" data-sec="${s}">${s} sn</button>
                `).join('')}
              </div>
            </div>

            <div>
              <span class="field-label">Can Hakkı</span>
              <div class="segmented">
                ${[1, 3, 5].map(l => `
                  <button type="button" class="seg-btn ${state.maxLives === l ? 'active' : ''}" data-lives="${l}">${l} Can</button>
                `).join('')}
              </div>
            </div>

            <button id="btn-kz-start" class="btn btn-sage btn-lg btn-block" type="button">
              Başla
            </button>
          </div>
        </div>
      `;

      bindHeaderActions(container, 'kelime', onExit);
      container.querySelectorAll('[data-cat]').forEach(btn => {
        btn.onclick = () => { sound.playPop(); state.category = KELIME_CATEGORIES.find(c => c.id === btn.dataset.cat); render(); };
      });
      container.querySelectorAll('[data-sec]').forEach(btn => {
        btn.onclick = () => { sound.playPop(); state.secondsPerTurn = Number(btn.dataset.sec); render(); };
      });
      container.querySelectorAll('[data-lives]').forEach(btn => {
        btn.onclick = () => { sound.playPop(); state.maxLives = Number(btn.dataset.lives); render(); };
      });
      container.querySelector('#btn-kz-start').onclick = startGame;
      return;
    }

    if (state.phase === 'playing') {
      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('kelime', 'Son Harf Zinciri', { showMenu: true })}
          <div class="letter-stage">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; gap:8px;">
              <span class="player-count">${state.category.name}</span>
              <span class="player-count">Can: ${state.lives}/${state.maxLives}</span>
              <span id="kz-timer" class="timer-badge ${state.timeLeft <= 3 ? 'urgent' : ''}" style="min-width:68px; height:40px; font-size:1.05rem;">${state.timeLeft} sn</span>
            </div>
            <div class="big-letter">${state.currentLetter}</div>
            <p style="margin:0; font-weight:700; color:var(--ink-secondary);">Seri: <strong>${state.streak}</strong></p>

            ${state.words.length ? `
              <div class="chain-history">
                ${state.words.slice(-5).map(w => `<span class="word-pill">${escapeHtml(w)}</span>`).join('')}
              </div>
            ` : ''}
          </div>

          <div class="board-panel panel-stack">
            ${state.warning ? `<div class="validation-banner">${escapeHtml(state.warning)}</div>` : ''}
            <form id="kz-word-form" class="add-player-row">
              <input id="kz-input" class="text-input" placeholder="${state.currentLetter} ile kelime yaz..." autocomplete="off" />
              <button class="btn btn-sage" type="submit">Gönder</button>
            </form>
            <button id="btn-kz-quick" class="btn btn-coral btn-lg btn-block" type="button">
              Söyledim · Yeni Harf Ver
            </button>
          </div>
        </div>
      `;

      bindHeaderActions(container, 'kelime', () => { clearTimer(); onExit(); }, backToMenu);

      const advance = (typedWord = '') => {
        if (typedWord) {
          const upper = typedWord.trim().toLocaleUpperCase('tr-TR');
          if (!upper.startsWith(state.currentLetter)) {
            sound.playTabu();
            state.warning = `Kelime "${state.currentLetter}" harfi ile başlamalı.`;
            render();
            container.querySelector('#kz-input')?.focus();
            return;
          }
          if (state.words.some(w => w.toLocaleUpperCase('tr-TR') === upper)) {
            sound.playTabu();
            state.warning = `"${typedWord}" daha önce söylendi.`;
            render();
            container.querySelector('#kz-input')?.focus();
            return;
          }
          state.words.push(typedWord.trim());
          const lastChar = upper[upper.length - 1];
          state.currentLetter = (lastChar && lastChar !== 'Ğ') ? lastChar : randomLetter();
        } else {
          state.currentLetter = randomLetter();
        }

        state.warning = '';
        sound.playSuccess();
        state.streak++;
        if (state.streak > 0 && state.streak % 10 === 0) burstConfetti();
        render();
        startTurnTimer();
      };

      container.querySelector('#kz-word-form').onsubmit = (e) => {
        e.preventDefault();
        advance(container.querySelector('#kz-input').value.trim());
      };
      container.querySelector('#btn-kz-quick').onclick = () => advance('');
      return;
    }

    if (state.phase === 'over') {
      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('kelime', 'Son Harf Zinciri', { showMenu: true })}
          <div class="board-panel panel-stack" style="text-align:center;">
            <h3 style="margin:0; font-family:var(--font-display); font-size:1.85rem;">Oyun Bitti</h3>
            <p style="margin:0; font-weight:700; color:var(--ink-secondary);">
              Toplam <strong>${state.streak} kelime</strong> zinciri kuruldu.
            </p>
            <div class="two-col">
              <button id="btn-kz-again" class="btn btn-sage btn-lg" type="button">Tekrar Oyna</button>
              <button id="btn-kz-setup" class="btn btn-cream btn-lg" type="button">Ayarlar</button>
            </div>
          </div>
        </div>
      `;
      bindHeaderActions(container, 'kelime', onExit, backToMenu);
      container.querySelector('#btn-kz-again').onclick = startGame;
      container.querySelector('#btn-kz-setup').onclick = backToMenu;
    }
  }

  render();
  return () => clearTimer();
}
