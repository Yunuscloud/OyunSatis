import { GAMES_CATALOG } from './data/games-data.js';
import { sound } from './sound.js';
import { setMyTurnEdgeGlow } from './ui-helpers.js';
import { roomClient } from './room-client.js';
import {
  getOrCreateTableSession,
  createFreshSession,
  expireCurrentSession,
  getRemainingMinutes,
  isSessionActive,
} from './session.js';
import { mountTabu } from './games/tabu.js';
import { mountImposter } from './games/imposter.js';
import { mountKelimeZinciri } from './games/kelime-avi.js';
import { mountDortlu } from './games/dortlu.js';
import { mountTrivia } from './games/trivia.js';
import { mountBesSaniye } from './games/bes-saniye.js';
import { mountBenKimim } from './games/ben-kimim.js';
import { mountCizBil } from './games/ciz-bil.js';
import { mountVampir } from './games/vampir.js';
import { mountHafiza } from './games/hafiza.js';
import { mountRoomLobby } from './games/room-lobby.js?v=22';
import { mountKimDahaCokLive } from './games/kim-daha-cok.js';
import { mountPisti } from './games/pisti.js?v=25';
import { mountAmiral } from './games/amiral.js';
import { mountBlof } from './games/blof.js';
import { mountAdminPanel } from './games/admin-panel.js';

const mainEl = document.getElementById('app-main');
const tableStatusLabel = document.getElementById('table-status-label');
const sessionTimerText = document.getElementById('session-timer-text');
const btnHome = document.getElementById('btn-home');
const btnFullscreenToggle = document.getElementById('btn-fullscreen-toggle');
const btnSoundToggle = document.getElementById('btn-sound-toggle');
const btnSessionInfo = document.getElementById('btn-session-info');
const sessionModal = document.getElementById('session-modal');
const sessionModalTitle = document.getElementById('session-modal-title');
const sessionModalBody = document.getElementById('session-modal-body');
const btnCloseModal = document.getElementById('btn-close-modal');

const MULTI_ONLY_IDS = new Set(['pisti', 'amiral', 'blof', 'ciz-bil']);
const MULTI_CAPABLE_IDS = new Set(['pisti', 'amiral', 'blof', 'ciz-bil', 'dortlu', 'trivia']);

let session = getOrCreateTableSession();
let activeFilter = 'all'; // all | single | multi | two
let cleanupActiveGame = null;
let inLobby = true;

roomClient.connect(session.tableCode);
roomClient.subscribe(() => {
  if (inLobby) {
    const countBadge = document.getElementById('lobby-room-count');
    if (countBadge) {
      const n = roomClient.roomState.players?.length || 0;
      const leader = roomClient.roomState.leaderboard?.[0];
      const base = n > 0 ? `${n} kişi odada` : 'Oda boş';
      countBadge.textContent = leader ? `${base} · Lider: ${leader.name}` : base;
    }
  }
});

function getGameIcon(id) {
  switch (id) {
    case 'pisti':
      return `<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="4" width="16" height="20" rx="3"/><path d="M14 9c-2 2.4-4 4-4 5.8a2.3 2.3 0 0 0 4 1.5 2.3 2.3 0 0 0 4-1.5c0-1.8-2-3.4-4-5.8Z" fill="currentColor"/><path d="M14 16v3.5"/></svg>`;
    case 'amiral':
      return `<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="14" cy="14" r="8"/><circle cx="14" cy="14" r="3"/><line x1="14" y1="3" x2="14" y2="8"/><line x1="14" y1="20" x2="14" y2="25"/><line x1="3" y1="14" x2="8" y2="14"/><line x1="20" y1="14" x2="25" y2="14"/></svg>`;
    case 'blof':
      return `<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="6" width="13" height="17" rx="2.5"/><rect x="11" y="4" width="13" height="17" rx="2.5" fill="currentColor" fill-opacity="0.16"/><path d="M17.5 9.5L20 12.5L17.5 15.5L15 12.5Z" fill="currentColor"/></svg>`;
    case 'tabu':
      return `<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="18" height="20" rx="4"/><line x1="9" y1="10" x2="19" y2="10"/><line x1="9" y1="15" x2="17" y2="15"/><line x1="9" y1="20" x2="14" y2="20"/></svg>`;
    case 'imposter':
      return `<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="14" cy="11" r="4.5"/><path d="M5 23c1.5-4.5 5-6.5 9-6.5s7.5 2 9 6.5"/><path d="M9 7l5-3 5 3"/></svg>`;
    case 'dortlu':
      return `<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.1"><rect x="4" y="5" width="20" height="18" rx="4"/><circle cx="10" cy="11" r="2" fill="currentColor"/><circle cx="18" cy="11" r="2"/><circle cx="10" cy="17" r="2"/><circle cx="18" cy="17" r="2" fill="currentColor"/></svg>`;
    case 'trivia':
      return `<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="14" cy="14" r="9"/><path d="M11.5 11a2.7 2.7 0 0 1 5.2 1c0 1.8-2.7 2.2-2.7 4"/><circle cx="14" cy="19.5" r="0.8" fill="currentColor"/></svg>`;
    case 'bes-saniye':
      return `<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="14" cy="15" r="8"/><path d="M14 11v4l3 2"/><path d="M10 4h8"/></svg>`;
    case 'ben-kimim':
      return `<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="8" width="20" height="12" rx="4"/><path d="M9 14h10"/></svg>`;
    case 'ciz-bil':
      return `<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 5l5 5L10 23H5v-5L18 5z"/></svg>`;
    case 'vampir':
      return `<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 15.5A7.5 7.5 0 1 1 12.5 8a6 6 0 0 0 7.5 7.5Z"/></svg>`;
    case 'hafiza':
      return `<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="8" height="8" rx="2"/><rect x="16" y="4" width="8" height="8" rx="2"/><rect x="4" y="16" width="8" height="8" rx="2"/><rect x="16" y="16" width="8" height="8" rx="2"/></svg>`;
    case 'kelime':
      return `<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 20L14 6l7 14"/><line x1="9.5" y1="15.5" x2="18.5" y2="15.5"/></svg>`;
    case 'sohbet':
    default:
      return `<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 14a7 7 0 0 1-7 7H7l-2 3v-9a7 7 0 1 1 16-1Z"/><circle cx="11" cy="14" r="1" fill="currentColor"/><circle cx="15" cy="14" r="1" fill="currentColor"/></svg>`;
  }
}

function updateTopbarSession() {
  const active = isSessionActive(session);
  const mins = getRemainingMinutes(session);
  if (active) {
    tableStatusLabel.textContent = session.tableCode;
    tableStatusLabel.style.color = 'var(--sage)';
    sessionTimerText.textContent = `${mins} dk`;
  } else {
    tableStatusLabel.textContent = 'Süre Doldu';
    tableStatusLabel.style.color = 'var(--berry)';
    sessionTimerText.textContent = 'Kapalı';
  }
}

function unmountGame() {
  setMyTurnEdgeGlow(false);
  if (typeof cleanupActiveGame === 'function') {
    cleanupActiveGame();
    cleanupActiveGame = null;
  }
}

function renderExpiredGate() {
  inLobby = false;
  unmountGame();
  mainEl.innerHTML = `
    <div class="board-panel expired-screen view-enter">
      <h2>Masa Oturumu Sona Erdi</h2>
      <p>
        Bu link yalnızca <strong>${session.cafeName}</strong> masalarındaki QR kod okutulduğunda belirli süre boyunca aktiftir.
        Devam etmek için masanızdaki QR kodu yeniden okutun.
      </p>
      <button id="btn-demo-rescan" class="btn btn-coral btn-lg" type="button">
        Yeni Oturum Aç
      </button>
    </div>
  `;
  mainEl.querySelector('#btn-demo-rescan').onclick = () => {
    sound.playPop();
    session = createFreshSession(session.tableCode || 'Masa 04');
    roomClient.connect(session.tableCode);
    updateTopbarSession();
    renderLobby();
  };
}

function renderLobby() {
  unmountGame();
  if (!isSessionActive(session)) {
    renderExpiredGate();
    return;
  }
  inLobby = true;

  const filteredGames = GAMES_CATALOG.filter(g => {
    if (activeFilter === 'single') return !MULTI_ONLY_IDS.has(g.id);
    if (activeFilter === 'multi') return MULTI_CAPABLE_IDS.has(g.id);
    if (activeFilter === 'two') return g.minPlayers <= 2;
    return true;
  });

  const liveCount = roomClient.roomState.players?.length || 0;
  const topLeader = roomClient.roomState.leaderboard?.[0];
  const roomStatusText = `${liveCount > 0 ? `${liveCount} kişi odada` : 'Oda boş'}${topLeader ? ` · Lider: ${topLeader.name}` : ''}`;

  mainEl.innerHTML = `
    <div class="view-enter">
      <!-- Slim, calm Table Room bar -->
      <section class="room-strip" aria-label="Masa Odası">
        <div class="room-strip-info">
          <div class="room-strip-title">${session.tableCode} · Masa Odası</div>
          <span id="lobby-room-count" class="room-live-dot">${roomStatusText}</span>
        </div>
        <div class="room-strip-actions">
          <button id="btn-open-host" class="btn btn-cobalt btn-sm" type="button">Oda Kur</button>
          <button id="btn-open-join" class="btn btn-cream btn-sm" type="button">Katıl</button>
        </div>
      </section>

      <!-- Clean Filter Tabs -->
      <div class="filter-row lobby-filters" role="tablist" aria-label="Oyunları filtrele">
        <button type="button" class="filter-chip ${activeFilter === 'all' ? 'active' : ''}" data-filter="all">Hepsi (${GAMES_CATALOG.length})</button>
        <button type="button" class="filter-chip ${activeFilter === 'multi' ? 'active' : ''}" data-filter="multi">Çoklu Telefon</button>
        <button type="button" class="filter-chip ${activeFilter === 'single' ? 'active' : ''}" data-filter="single">Tek Telefon</button>
        <button type="button" class="filter-chip ${activeFilter === 'two' ? 'active' : ''}" data-filter="two">2 Kişilik</button>
      </div>

      <!-- Immediate Clean Game Grid -->
      <section class="games-grid" aria-label="Oyunlar">
        ${filteredGames.map(game => `
          <button type="button" class="game-card clean-card" data-game="${game.id}">
            <div class="clean-card-head">
              <div class="game-emblem sm ${game.color}" aria-hidden="true">
                ${getGameIcon(game.id)}
              </div>
              <div class="clean-card-titles">
                <h3>${game.name}</h3>
                <span class="clean-card-sub">${game.players} · ${game.mode}</span>
              </div>
            </div>
            <p class="clean-card-desc">${game.shortDesc}</p>
          </button>
        `).join('')}
      </section>
    </div>
  `;

  mainEl.querySelectorAll('[data-filter]').forEach(chip => {
    chip.onclick = () => {
      sound.playPop();
      activeFilter = chip.dataset.filter;
      renderLobby();
    };
  });

  mainEl.querySelector('#btn-open-host').onclick = () => {
    sound.playPop();
    openRoomLobby('host', null, false);
  };
  mainEl.querySelector('#btn-open-join').onclick = () => {
    sound.playPop();
    openRoomLobby('join', null, false);
  };

  mainEl.querySelectorAll('[data-game]').forEach(card => {
    card.onclick = () => {
      sound.playPop();
      openGame(card.dataset.game);
    };
  });
}

function openRoomLobby(mode = 'host', preselectGame = null, suppressAutoJoinGame = false) {
  if (!isSessionActive(session)) {
    renderExpiredGate();
    return;
  }
  inLobby = false;
  unmountGame();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  cleanupActiveGame = mountRoomLobby(
    mainEl,
    renderLobby,
    (liveGameType) => openGame(liveGameType, { liveRoom: true }),
    mode,
    preselectGame,
    suppressAutoJoinGame
  );
}

function openGame(gameId, options = {}) {
  if (!isSessionActive(session)) {
    renderExpiredGate();
    return;
  }
  inLobby = false;
  unmountGame();
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // When exiting a live room game back to Room Lobby, suppress auto-bounce so user isn't trapped!
  const onExit = options.liveRoom ? () => openRoomLobby('join', gameId, true) : renderLobby;

  if (gameId === 'pisti') {
    if (options.liveRoom) cleanupActiveGame = mountPisti(mainEl, onExit);
    else openRoomLobby('host', 'pisti', false);
  }
  else if (gameId === 'amiral') {
    if (options.liveRoom) cleanupActiveGame = mountAmiral(mainEl, onExit);
    else openRoomLobby('host', 'amiral', false);
  }
  else if (gameId === 'blof') {
    if (options.liveRoom) cleanupActiveGame = mountBlof(mainEl, onExit);
    else openRoomLobby('host', 'blof', false);
  }
  else if (gameId === 'tabu') cleanupActiveGame = mountTabu(mainEl, onExit);
  else if (gameId === 'imposter') cleanupActiveGame = mountImposter(mainEl, onExit);
  else if (gameId === 'kelime') cleanupActiveGame = mountKelimeZinciri(mainEl, onExit);
  else if (gameId === 'dortlu') cleanupActiveGame = mountDortlu(mainEl, onExit, options);
  else if (gameId === 'trivia') cleanupActiveGame = mountTrivia(mainEl, onExit, options);
  else if (gameId === 'bes-saniye') cleanupActiveGame = mountBesSaniye(mainEl, onExit);
  else if (gameId === 'ben-kimim') cleanupActiveGame = mountBenKimim(mainEl, onExit);
  else if (gameId === 'ciz-bil') {
    if (options.liveRoom) cleanupActiveGame = mountCizBil(mainEl, onExit, options);
    else openRoomLobby('host', 'ciz-bil', false);
  }
  else if (gameId === 'vampir') cleanupActiveGame = mountVampir(mainEl, onExit);
  else if (gameId === 'hafiza') cleanupActiveGame = mountHafiza(mainEl, onExit);
  else if (gameId === 'kim-daha-cok') cleanupActiveGame = mountKimDahaCokLive(mainEl, onExit);
}

function openSessionModal() {
  sound.playPop();
  const active = isSessionActive(session);
  const mins = getRemainingMinutes(session);

  sessionModalTitle.textContent = 'Masa Oturumu';
  sessionModalBody.innerHTML = `
    <p>
      Her masa QR kodu kendi izole odasını açar; farklı masalar birbirine karışmaz.
    </p>
    <div class="session-code-box">
      Kafe: ${session.cafeName}<br/>
      Masa: ${session.tableCode}<br/>
      Oturum: ${session.token}<br/>
      Durum: ${active ? `Aktif (${mins} dk kaldı)` : 'Süresi doldu'}
    </div>
    <div class="panel-stack" style="gap:10px;">
      <div class="two-col">
        <button id="btn-switch-m4" class="btn btn-cream" type="button">Masa 04</button>
        <button id="btn-switch-m7" class="btn btn-cream" type="button">Masa 07</button>
      </div>
      ${active ? `
        <button id="btn-test-expire" class="btn btn-berry btn-block" type="button">
          Oturumu Sonlandır
        </button>
      ` : `
        <button id="btn-test-renew" class="btn btn-sage btn-block" type="button">
          Yeni Oturum Aç
        </button>
      `}
      <button id="btn-open-admin" class="btn btn-cobalt btn-block" type="button">
        İşletme Paneli & QR Kartları
      </button>
    </div>
  `;

  sessionModal.classList.remove('hidden');

  sessionModalBody.querySelector('#btn-switch-m4').onclick = () => {
    sound.playPop();
    session = createFreshSession('Masa 04');
    roomClient.connect(session.tableCode);
    updateTopbarSession();
    sessionModal.classList.add('hidden');
    renderLobby();
  };
  sessionModalBody.querySelector('#btn-switch-m7').onclick = () => {
    sound.playPop();
    session = createFreshSession('Masa 07');
    roomClient.connect(session.tableCode);
    updateTopbarSession();
    sessionModal.classList.add('hidden');
    renderLobby();
  };

  const expBtn = sessionModalBody.querySelector('#btn-test-expire');
  if (expBtn) {
    expBtn.onclick = () => {
      sound.playTabu();
      session = expireCurrentSession();
      updateTopbarSession();
      sessionModal.classList.add('hidden');
      renderExpiredGate();
    };
  }
  const renBtn = sessionModalBody.querySelector('#btn-test-renew');
  if (renBtn) {
    renBtn.onclick = () => {
      sound.playPop();
      session = createFreshSession(session.tableCode || 'Masa 04');
      roomClient.connect(session.tableCode);
      updateTopbarSession();
      sessionModal.classList.add('hidden');
      renderLobby();
    };
  }
  const admBtn = sessionModalBody.querySelector('#btn-open-admin');
  if (admBtn) {
    admBtn.onclick = () => {
      sound.playPop();
      sessionModal.classList.add('hidden');
      openAdminPanel();
    };
  }
}

function openAdminPanel() {
  inLobby = false;
  unmountGame();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  cleanupActiveGame = mountAdminPanel(mainEl, renderLobby, (cfg) => {
    if (cfg?.cafeName) session.cafeName = cfg.cafeName;
  });
}

btnHome.onclick = () => {
  sound.playPop();
  renderLobby();
};

function isFullscreenActive() {
  return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
}

function syncFullscreenButton() {
  if (!btnFullscreenToggle) return;
  const active = isFullscreenActive();
  btnFullscreenToggle.setAttribute('aria-pressed', String(active));
  btnFullscreenToggle.title = active ? 'Tam ekrandan çık' : 'Tam ekran';
  btnFullscreenToggle.setAttribute('aria-label', active ? 'Tam ekrandan çık' : 'Tam ekran');
  btnFullscreenToggle.querySelector('.icon-fs-enter')?.classList.toggle('hidden', active);
  btnFullscreenToggle.querySelector('.icon-fs-exit')?.classList.toggle('hidden', !active);
}

if (btnFullscreenToggle) {
  btnFullscreenToggle.onclick = async () => {
    sound.playPop();
    const root = document.documentElement;
    try {
      if (isFullscreenActive()) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } else if (root.requestFullscreen) {
        await root.requestFullscreen({ navigationUI: 'hide' }).catch(() => root.requestFullscreen());
      } else if (root.webkitRequestFullscreen) {
        root.webkitRequestFullscreen();
      } else {
        sessionModalTitle.textContent = 'Tam Ekran';
        sessionModalBody.innerHTML = `
          <p>Bu tarayıcı tam ekranı doğrudan desteklemiyor. Paylaş menüsünden <strong>Ana Ekrana Ekle</strong> seçeneğiyle tam ekran açabilirsin.</p>
        `;
        sessionModal.classList.remove('hidden');
      }
    } catch (_) {
      sessionModalTitle.textContent = 'Tam Ekran';
      sessionModalBody.innerHTML = `
        <p>Tam ekran açılamadı. Paylaş menüsünden <strong>Ana Ekrana Ekle</strong> seçeneğiyle tam ekran açabilirsin.</p>
      `;
      sessionModal.classList.remove('hidden');
    }
    syncFullscreenButton();
  };
  document.addEventListener('fullscreenchange', syncFullscreenButton);
  document.addEventListener('webkitfullscreenchange', syncFullscreenButton);
  syncFullscreenButton();
}

btnSoundToggle.onclick = () => {
  const on = sound.toggle();
  btnSoundToggle.setAttribute('aria-pressed', String(on));
  btnSoundToggle.querySelector('.icon-sound-on').classList.toggle('hidden', !on);
  btnSoundToggle.querySelector('.icon-sound-off').classList.toggle('hidden', on);
};

btnSessionInfo.onclick = openSessionModal;
btnCloseModal.onclick = () => {
  sound.playPop();
  sessionModal.classList.add('hidden');
};
sessionModal.onclick = (e) => {
  if (e.target === sessionModal) {
    sessionModal.classList.add('hidden');
  }
};

setInterval(() => {
  updateTopbarSession();
  if (!isSessionActive(session) && !mainEl.querySelector('.expired-screen')) {
    renderExpiredGate();
  }
}, 30000);

roomClient.getCafeConfig().then(res => {
  if (res?.ok && res.config?.cafeName) {
    session.cafeName = res.config.cafeName;
  }
}).catch(() => {});

updateTopbarSession();
if (new URLSearchParams(window.location.search).get('panel') === 'isletme') {
  openAdminPanel();
} else {
  renderLobby();
}
