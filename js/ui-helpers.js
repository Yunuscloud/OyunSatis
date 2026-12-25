import { GAME_GUIDES } from './data/games-data.js';
import { sound } from './sound.js';

export function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function renderGameHeader(gameId, title, opts = {}) {
  const showMenu = Boolean(opts.showMenu);
  return `
    <div class="game-header">
      <div class="header-left-group">
        <button class="back-btn" id="game-back-btn" type="button">← Oyunlar</button>
        ${showMenu ? `<button class="back-btn" id="game-menu-btn" type="button">Ayarlar</button>` : ''}
      </div>
      <h2 class="game-header-title">${escapeHtml(title)}</h2>
      <button class="rules-pill-btn" id="game-rules-btn" data-guide="${gameId}" type="button">Kurallar</button>
    </div>
  `;
}

export function renderInlineGuide(gameId, expandedByDefault = false) {
  const g = GAME_GUIDES[gameId];
  if (!g) return '';
  return `
    <details class="guide-box" ${expandedByDefault ? 'open' : ''}>
      <summary class="guide-summary">
        <span>Nasıl Oynanır &amp; Kurallar</span>
        <span class="guide-chevron" aria-hidden="true">▾</span>
      </summary>
      <div class="guide-content">
        <div class="guide-section">
          <h4>Oyunun Amacı</h4>
          <p>${escapeHtml(g.goal)}</p>
        </div>
        <div class="guide-section">
          <h4>Adım Adım Nasıl Oynanır?</h4>
          <ol>
            ${g.steps.map(s => `<li>${escapeHtml(s)}</li>`).join('')}
          </ol>
        </div>
        <div class="guide-section">
          <h4>Kurallar &amp; Puanlama</h4>
          <ul>
            ${g.rules.map(r => `<li>${escapeHtml(r)}</li>`).join('')}
          </ul>
        </div>
        <div class="guide-tip">
          <strong>İpucu:</strong> ${escapeHtml(g.tip)}
        </div>
      </div>
    </details>
  `;
}

export function bindHeaderActions(container, gameId, onExit, onMenu = null) {
  const backBtn = container.querySelector('#game-back-btn');
  if (backBtn) {
    backBtn.onclick = () => {
      sound.playPop();
      onExit();
    };
  }
  const menuBtn = container.querySelector('#game-menu-btn');
  if (menuBtn && typeof onMenu === 'function') {
    menuBtn.onclick = () => {
      sound.playPop();
      onMenu();
    };
  }
  const rulesBtn = container.querySelector('#game-rules-btn');
  if (rulesBtn) {
    rulesBtn.onclick = () => {
      sound.playPop();
      openRulesModal(gameId);
    };
  }
}

export function openRulesModal(gameId) {
  const g = GAME_GUIDES[gameId];
  const modal = document.getElementById('session-modal');
  if (!g || !modal) return;

  if (!modal.querySelector('#session-modal-body')) {
    modal.innerHTML = `
      <div class="modal-card">
        <div class="modal-head">
          <h2 id="session-modal-title">Nasıl Oynanır &amp; Kurallar</h2>
          <button id="btn-close-modal" class="icon-btn small" type="button" aria-label="Kapat">✕</button>
        </div>
        <div id="session-modal-body" class="modal-body"></div>
      </div>
    `;
  }

  const titleEl = modal.querySelector('#session-modal-title');
  const bodyEl = modal.querySelector('#session-modal-body');
  const closeBtn = modal.querySelector('#btn-close-modal');
  if (closeBtn) {
    closeBtn.onclick = () => {
      sound.playPop();
      modal.classList.add('hidden');
    };
  }

  if (titleEl) titleEl.textContent = 'Nasıl Oynanır & Kurallar';
  bodyEl.innerHTML = `
    <div class="guide-content modal-guide-scroll">
      <div class="guide-section">
        <h4>Oyunun Amacı</h4>
        <p>${escapeHtml(g.goal)}</p>
      </div>
      <div class="guide-section">
        <h4>Adım Adım Nasıl Oynanır?</h4>
        <ol>
          ${g.steps.map(s => `<li>${escapeHtml(s)}</li>`).join('')}
        </ol>
      </div>
      <div class="guide-section">
        <h4>Kurallar &amp; Puanlama</h4>
        <ul>
          ${g.rules.map(r => `<li>${escapeHtml(r)}</li>`).join('')}
        </ul>
      </div>
      <div class="guide-tip">
        <strong>İpucu:</strong> ${escapeHtml(g.tip)}
      </div>
    </div>
  `;
  modal.classList.remove('hidden');
}
