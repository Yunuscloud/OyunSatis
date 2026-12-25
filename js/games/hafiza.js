import { MEMORY_THEMES, shuffle } from '../data/games-data.js';
import { sound, burstConfetti } from '../sound.js';
import { escapeHtml, renderGameHeader, renderInlineGuide, bindHeaderActions } from '../ui-helpers.js';

export function mountHafiza(container, onExit) {
  let state = {
    phase: 'setup', // setup | playing | over
    playerCount: 2,
    players: ['1. Oyuncu', '2. Oyuncu'],
    scores: [0, 0],
    turn: 0,
    size: '4x4', // 4x3 (6 pairs) | 4x4 (8 pairs) | 5x4 (10 pairs)
    theme: 'kafe',
    tiles: [],
    flipped: [],
    locked: false,
  };

  let flipTimer = null;

  function clearFlipTimer() {
    if (flipTimer) {
      clearTimeout(flipTimer);
      flipTimer = null;
    }
  }

  function backToMenu() {
    clearFlipTimer();
    state.locked = false;
    state.phase = 'setup';
    render();
  }

  function startMatch() {
    clearFlipTimer();
    const pairCount = state.size === '4x3' ? 6 : state.size === '4x4' ? 8 : 10;
    const icons = MEMORY_THEMES[state.theme].icons.slice(0, pairCount);
    const deck = shuffle([...icons, ...icons]).map((icon, idx) => ({
      id: idx,
      icon,
      open: false,
      matched: false,
    }));
    state.players = Array.from({ length: state.playerCount }, (_, i) => `${i + 1}. Oyuncu`);
    state.scores = state.players.map(() => 0);
    state.turn = 0;
    state.tiles = deck;
    state.flipped = [];
    state.locked = false;
    state.phase = 'playing';
    sound.playPop();
    render();
  }

  function flipTile(idx) {
    if (state.locked) return;
    const tile = state.tiles[idx];
    if (!tile || tile.open || tile.matched) return;

    sound.playFlip();
    tile.open = true;
    state.flipped.push(idx);
    render();

    if (state.flipped.length === 2) {
      state.locked = true;
      const [a, b] = state.flipped;
      clearFlipTimer();
      if (state.tiles[a].icon === state.tiles[b].icon) {
        flipTimer = setTimeout(() => {
          state.tiles[a].matched = true;
          state.tiles[b].matched = true;
          state.scores[state.turn]++;
          state.flipped = [];
          state.locked = false;
          sound.playSuccess();
          if (state.tiles.every(t => t.matched)) {
            state.phase = 'over';
            sound.playFanfare();
            burstConfetti();
          }
          render();
        }, 360);
      } else {
        flipTimer = setTimeout(() => {
          state.tiles[a].open = false;
          state.tiles[b].open = false;
          state.flipped = [];
          state.turn = (state.turn + 1) % state.players.length;
          state.locked = false;
          sound.playPass();
          render();
        }, 700);
      }
    }
  }

  function render() {
    if (state.phase === 'setup') {
      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('hafiza', 'Hafıza Düellosu')}
          ${renderInlineGuide('hafiza', false)}

          <div class="board-panel panel-stack">
            <div>
              <span class="field-label">Oyuncu Sayısı</span>
              <div class="segmented">
                ${[2, 3, 4].map(n => `
                  <button type="button" class="seg-btn ${state.playerCount === n ? 'active' : ''}" data-pc="${n}">${n} Kişi</button>
                `).join('')}
              </div>
            </div>

            <div>
              <span class="field-label">Kart Sayısı</span>
              <div class="segmented">
                <button type="button" class="seg-btn ${state.size === '4x3' ? 'active' : ''}" data-sz="4x3">12 Kart</button>
                <button type="button" class="seg-btn ${state.size === '4x4' ? 'active' : ''}" data-sz="4x4">16 Kart</button>
                <button type="button" class="seg-btn ${state.size === '5x4' ? 'active' : ''}" data-sz="5x4">20 Kart</button>
              </div>
            </div>

            <div>
              <span class="field-label">Tema</span>
              <div class="segmented">
                ${Object.entries(MEMORY_THEMES).map(([k, v]) => `
                  <button type="button" class="seg-btn ${state.theme === k ? 'active' : ''}" data-th="${k}">${v.name}</button>
                `).join('')}
              </div>
            </div>

            <button id="btn-hf-start" class="btn btn-sage btn-lg btn-block" type="button">Başla</button>
          </div>
        </div>
      `;
      bindHeaderActions(container, 'hafiza', onExit);
      container.querySelectorAll('[data-pc]').forEach(b => { b.onclick = () => { sound.playPop(); state.playerCount = Number(b.dataset.pc); render(); }; });
      container.querySelectorAll('[data-sz]').forEach(b => { b.onclick = () => { sound.playPop(); state.size = b.dataset.sz; render(); }; });
      container.querySelectorAll('[data-th]').forEach(b => { b.onclick = () => { sound.playPop(); state.theme = b.dataset.th; render(); }; });
      container.querySelector('#btn-hf-start').onclick = startMatch;
      return;
    }

    if (state.phase === 'playing') {
      const cols = state.size === '5x4' ? 5 : 4;
      container.innerHTML = `
        <div>
          ${renderGameHeader('hafiza', 'Hafıza Düellosu', { showMenu: true })}

          <div class="player-chips-list" style="justify-content:center; margin-bottom:12px;">
            ${state.players.map((p, i) => `
              <span class="player-chip" style="${i === state.turn ? 'border-color:var(--sage); background:var(--sage-soft);' : ''}">
                ${escapeHtml(p)}: <strong>${state.scores[i]}</strong>
              </span>
            `).join('')}
          </div>

          <div class="memory-grid" style="grid-template-columns: repeat(${cols}, 1fr);">
            ${state.tiles.map((t, idx) => `
              <button type="button" class="mem-tile ${t.open ? 'open' : ''} ${t.matched ? 'matched' : ''}" data-tile="${idx}">
                ${t.open || t.matched ? t.icon : ''}
              </button>
            `).join('')}
          </div>
        </div>
      `;
      bindHeaderActions(container, 'hafiza', () => { clearFlipTimer(); onExit(); }, backToMenu);
      container.querySelectorAll('[data-tile]').forEach(btn => {
        btn.onclick = () => flipTile(Number(btn.dataset.tile));
      });
      return;
    }

    if (state.phase === 'over') {
      const maxScore = Math.max(...state.scores);
      const winners = state.players.filter((_, i) => state.scores[i] === maxScore);
      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('hafiza', 'Hafıza Düellosu', { showMenu: true })}
          <div class="board-panel panel-stack" style="text-align:center;">
            <h3 style="margin:0; font-family:var(--font-display); font-size:1.9rem; color:var(--sage-lip);">
              ${winners.length > 1 ? `Berabere (${winners.join(' & ')})` : `${winners[0]} Kazandı`}
            </h3>
            <div class="player-chips-list" style="justify-content:center;">
              ${state.players.map((p, i) => `<span class="player-chip">${escapeHtml(p)}: <strong>${state.scores[i]} Çift</strong></span>`).join('')}
            </div>
            <div class="two-col">
              <button id="btn-hf-again" class="btn btn-sage btn-lg" type="button">Tekrar Oyna</button>
              <button id="btn-hf-setup" class="btn btn-cream btn-lg" type="button">Ayarlar</button>
            </div>
          </div>
        </div>
      `;
      bindHeaderActions(container, 'hafiza', onExit, backToMenu);
      container.querySelector('#btn-hf-again').onclick = startMatch;
      container.querySelector('#btn-hf-setup').onclick = backToMenu;
    }
  }

  render();
  return () => clearFlipTimer();
}
