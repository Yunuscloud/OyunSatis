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

// ============================================================================
// Shared Turn Edge Glow & Clear Turn Banner (All Turn-Based Multiplayer Games)
// ============================================================================

let _turnGlowActive = false;

export function setMyTurnEdgeGlow(active) {
  if (typeof document === 'undefined') return;
  const next = Boolean(active);
  let el = document.getElementById('turn-edge-glow');
  if (!el && next) {
    el = document.createElement('div');
    el.id = 'turn-edge-glow';
    el.className = 'turn-edge-glow';
    el.setAttribute('aria-hidden', 'true');
    document.body.appendChild(el);
  }
  if (el) {
    el.classList.toggle('active', next);
  }
  if (next && !_turnGlowActive) {
    sound.playTick();
    sound.vibrate(14);
  }
  _turnGlowActive = next;
}

export function renderTurnBanner({ isMyTurn, label, timerId = '', remSec = null, theme = 'dark' }) {
  const modeCls = isMyTurn ? 'is-my-turn' : 'is-opp-turn';
  const themeCls = theme === 'light' ? 'light' : 'dark';
  const showTimer = Boolean(timerId);
  const timerHidden = remSec === null ? 'hidden' : '';
  const urgentCls = remSec !== null && remSec <= 3 ? 'urgent' : '';
  return `
    <div class="turn-banner ${modeCls} ${themeCls}" role="status" aria-live="polite">
      <span class="turn-banner-dot" aria-hidden="true"></span>
      <span class="turn-banner-text">${escapeHtml(label)}</span>
      ${showTimer ? `
        <span id="${escapeHtml(timerId)}" class="turn-countdown-pill ${theme === 'light' ? 'light' : ''} ${urgentCls} ${timerHidden}">
          ${remSec !== null ? `${remSec}s` : '10s'}
        </span>
      ` : ''}
    </div>
  `;
}

// ============================================================================
// Shared Compact Live Chat Box (All Multiplayer Room Games)
// ============================================================================

export const SHARED_CHAT_PHRASES = [
  'Ağlama oyna',
  'Kağıt mı sayıyorsun',
  'Kolaydı',
  'Çaylar senden',
  'Boşuna uğraşma',
  'Uyuma oyna',
  'Yandın bittin',
  'Böyle mi oynanır',
  'Sıradaki gelsin',
];

export const SHARED_CHAT_EMOJIS = ['😏', '🔥', '☕', '😎', '🫣', '👏', '😂', '💀'];

export function mountLiveChatWidget(roomClient) {
  if (typeof document === 'undefined') return () => {};

  const existing = document.getElementById('live-chat-portal');
  if (existing) existing.remove();
  const existingToast = document.getElementById('live-chat-toast-portal');
  if (existingToast) existingToast.remove();

  let chatOpen = false;
  let toastTimers = [];

  const toastPortal = document.createElement('div');
  toastPortal.id = 'live-chat-toast-portal';
  toastPortal.className = 'live-chat-toast-portal';
  toastPortal.setAttribute('aria-live', 'polite');
  document.body.appendChild(toastPortal);

  const portal = document.createElement('div');
  portal.id = 'live-chat-portal';
  portal.className = 'live-chat-portal';
  document.body.appendChild(portal);

  function renderWidget() {
    portal.innerHTML = `
      ${chatOpen ? `
        <div class="pisti-chat-popover" role="dialog" aria-label="Hızlı sohbet ve ifadeler">
          <div class="pisti-chat-popover-head">
            <span>Hızlı Tepkiler</span>
            <button type="button" id="btn-shared-chat-close" class="pisti-chat-close" aria-label="Kapat">×</button>
          </div>
          <div class="pisti-emoji-row" role="group" aria-label="Hareketli emojiler">
            ${SHARED_CHAT_EMOJIS.map((em, idx) => `
              <button type="button" class="pisti-emoji-btn" style="--emo-idx:${idx}" data-shared-react="${escapeHtml(em)}" aria-label="${escapeHtml(em)}">${em}</button>
            `).join('')}
          </div>
          <div class="pisti-phrase-grid" role="group" aria-label="Sohbet ifadeleri">
            ${SHARED_CHAT_PHRASES.map(txt => `
              <button type="button" class="quick-react-pill" data-shared-react="${escapeHtml(txt)}">${escapeHtml(txt)}</button>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <button type="button" id="btn-shared-chat-toggle" class="pisti-chat-trigger ${chatOpen ? 'open' : ''}" aria-expanded="${chatOpen}">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M21 12a8 8 0 0 1-8 8H6l-3 2.5V12a8 8 0 1 1 18 0Z"/>
        </svg>
        <span>Sohbet</span>
      </button>
    `;

    const toggleBtn = portal.querySelector('#btn-shared-chat-toggle');
    if (toggleBtn) {
      toggleBtn.onclick = (e) => {
        e.stopPropagation();
        sound.playPop();
        chatOpen = !chatOpen;
        renderWidget();
      };
    }

    const closeBtn = portal.querySelector('#btn-shared-chat-close');
    if (closeBtn) {
      closeBtn.onclick = (e) => {
        e.stopPropagation();
        sound.playPop();
        chatOpen = false;
        renderWidget();
      };
    }

    portal.querySelectorAll('[data-shared-react]').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        sound.playPop();
        roomClient.sendReaction(btn.dataset.sharedReact);
        chatOpen = false;
        renderWidget();
      };
    });
  }

  const onDocClick = (e) => {
    if (chatOpen && !portal.contains(e.target)) {
      chatOpen = false;
      renderWidget();
    }
  };
  document.addEventListener('click', onDocClick);

  const unsubReact = roomClient.subscribeReactions((reaction) => {
    if (reaction.playerId !== roomClient.playerId) sound.playPop();
    const isMine = reaction.playerId === roomClient.playerId;
    const isEmoji = SHARED_CHAT_EMOJIS.includes(reaction.text);
    const bubble = document.createElement('div');
    bubble.className = `table-react-bubble ${isMine ? 'from-me' : 'from-opp'} ${isEmoji ? 'is-emoji-react' : ''}`;
    bubble.innerHTML = isEmoji
      ? `<span class="react-sender">${escapeHtml(reaction.name)}</span> <span class="react-emoji-anim">${escapeHtml(reaction.text)}</span>`
      : `<span class="react-sender">${escapeHtml(reaction.name)}</span> ${escapeHtml(reaction.text)}`;
    toastPortal.innerHTML = '';
    toastPortal.appendChild(bubble);
    const t = setTimeout(() => {
      if (bubble.parentNode === toastPortal) bubble.remove();
    }, 2400);
    toastTimers.push(t);
  });

  renderWidget();

  return () => {
    document.removeEventListener('click', onDocClick);
    for (const t of toastTimers) clearTimeout(t);
    unsubReact();
    if (portal.parentNode) portal.remove();
    if (toastPortal.parentNode) toastPortal.remove();
  };
}
