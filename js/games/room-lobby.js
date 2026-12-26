import { TRIVIA_QUESTIONS, KIM_DAHA_COK_LIVE_PROMPTS, pickDrawWordChoices, pickNextDrawTeams, shuffle } from '../data/games-data.js';
import { sound } from '../sound.js';
import { roomClient } from '../room-client.js';
import { escapeHtml, renderGameHeader, bindHeaderActions } from '../ui-helpers.js';
import {
  getSavedHandConfig,
  saveHandConfig,
  renderHandCustomizerHtml,
  getSavedProfileConfig,
  saveProfileConfig,
  renderProfileCustomizerHtml,
  renderPlayerChipHtml,
} from '../characters.js?v=21';

const GAMES_WITH_HANDS = new Set(['pisti']);

// Multi-Device Table Room Host & Join Screen
export function mountRoomLobby(container, onExit, onLaunchLiveGame, initialMode = 'host', initialGame = null, suppressAutoJoinGame = false) {
  const [defTeamA, defTeamB] = pickNextDrawTeams();
  let state = {
    mode: initialMode,
    entryGame: initialGame,
    selectedGame: initialGame || 'pisti',
    handConfig: getSavedHandConfig(),
    profileConfig: getSavedProfileConfig(),
    editingHand: false,
    roomError: '',
    // Pişti settings
    pistiTarget: 151,
    pistiBluff: false,
    pistiPartnerId: null,
    // Blöf settings
    blofFreeRank: false,
    // Çiz ve Bil settings
    cbMode: 'solo',
    cbDuration: 60,
    cbRounds: 2,
    // Dörtlü Sıra settings
    c4Size: '7x6',
    c4BestOf: 3,
    // Trivia settings
    trCategory: 'all',
    trDiff: 'all',
    trCount: 8,
    trSec: 15,
  };

  let lastSeenGameAt = suppressAutoJoinGame ? (roomClient.roomState?.game?.updatedAt || Date.now()) : 0;

  let unsub = roomClient.subscribe((room) => {
    const g = room.game;
    if (g && g.type && roomClient.isJoined()) {
      const gameStamp = g.updatedAt || g.dealId || 1;
      if (!suppressAutoJoinGame || gameStamp !== lastSeenGameAt) {
        onLaunchLiveGame(g.type);
        return;
      }
    }
    if (!roomClient.isJoined() && container.querySelector('#room-join-form')) {
      const dot = container.querySelector('.room-live-dot');
      if (dot) dot.textContent = roomClient.connected ? 'Bağlı' : 'Bağlanıyor...';
      const cnt = container.querySelector('#room-player-count-badge');
      if (cnt) cnt.textContent = `${(room.players || []).length} Kişi`;
      return;
    }
    render();
  });

  function makeEmptyBoard(rows, cols) {
    return Array.from({ length: rows }, () => Array(cols).fill(0));
  }

  function makeMatchId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  }

  async function launchSelectedGame() {
    const players = roomClient.roomState.players;
    state.roomError = '';

    if (state.selectedGame === 'pisti') {
      if (players.length !== 2 && players.length !== 4) {
        sound.playTabu();
        state.roomError = `Pişti 2 veya 4 kişiyle oynanır. Şu an ${players.length} kişi var.`;
        render();
        return;
      }
      let teamOrder = null;
      if (players.length === 4) {
        const hostPlayer = players[0];
        const others = players.slice(1);
        const partner = others.find(p => p.id === state.pistiPartnerId) || others[1];
        const opps = others.filter(p => p.id !== partner.id);
        teamOrder = [hostPlayer.id, opps[0].id, partner.id, opps[1].id];
      }
      sound.playPop();
      const res = await roomClient.pistiAction({
        op: 'start',
        targetScore: state.pistiTarget,
        bluffEnabled: state.pistiBluff,
        teamOrder,
      });
      if (!res.ok) {
        sound.playTabu();
        state.roomError = res.error || 'Pişti başlatılamadı.';
        render();
      }
      return;
    }

    if (state.selectedGame === 'amiral') {
      if (players.length < 2) {
        sound.playTabu();
        state.roomError = 'Amiral Battı için 2 kişi gerekli.';
        render();
        return;
      }
      sound.playPop();
      const res = await roomClient.amiralAction({ op: 'start' });
      if (!res.ok) {
        sound.playTabu();
        state.roomError = res.error || 'Amiral Battı başlatılamadı.';
        render();
      }
      return;
    }

    if (state.selectedGame === 'blof') {
      if (players.length < 2 || players.length > 6) {
        sound.playTabu();
        state.roomError = 'Blöf 2 ile 6 kişi arasında oynanır.';
        render();
        return;
      }
      sound.playPop();
      const res = await roomClient.blofAction({ op: 'start', freeRank: state.blofFreeRank });
      if (!res.ok) {
        sound.playTabu();
        state.roomError = res.error || 'Blöf başlatılamadı.';
        render();
      }
      return;
    }

    if (players.length < 2) {
      sound.playTabu();
      return;
    }
    sound.playPop();

    if (state.selectedGame === 'ciz-bil') {
      const choices = pickDrawWordChoices();
      await roomClient.pushGameState({
        type: 'ciz-bil',
        matchId: makeMatchId('cb'),
        stage: 'chooseWord',
        hostId: roomClient.playerId,
        playMode: state.cbMode,
        duration: state.cbDuration,
        totalRounds: state.cbRounds,
        teamNames: [defTeamA, defTeamB, '3. Masa'],
        turnNum: 0,
        drawerIdx: 0,
        wordChoices: choices,
        word: choices[0],
        actions: [],
        scores: {},
        roundDeltas: {},
        teamScores: {},
        teamRoundDeltas: {},
        guessedIds: [],
        messages: [{ name: 'Masa', text: `${players[0].name} kelime seçiyor...`, hit: false }],
      });
    } else if (state.selectedGame === 'dortlu') {
      const [cols, rows] = state.c4Size.split('x').map(Number);
      const p1 = players[0];
      const p2 = players[1];
      await roomClient.pushGameState({
        type: 'dortlu',
        matchId: makeMatchId('c4'),
        hostId: roomClient.playerId,
        cols,
        rows,
        bestOf: state.c4BestOf,
        p1Id: p1.id,
        p1Name: p1.name,
        p2Id: p2.id,
        p2Name: p2.name,
        score1: 0,
        score2: 0,
        board: makeEmptyBoard(rows, cols),
        turn: 1,
        winner: 0,
        winCells: [],
      });
    } else if (state.selectedGame === 'trivia') {
      let pool = TRIVIA_QUESTIONS;
      if (state.trCategory !== 'all') pool = pool.filter(q => q.cat === state.trCategory);
      if (state.trDiff !== 'all') pool = pool.filter(q => q.diff === state.trDiff);
      if (pool.length < 3) pool = TRIVIA_QUESTIONS;
      const questions = shuffle(pool).slice(0, Math.min(state.trCount, pool.length));
      await roomClient.pushGameState({
        type: 'trivia',
        matchId: makeMatchId('tr'),
        hostId: roomClient.playerId,
        questions,
        qIndex: 0,
        secondsPerQ: state.trSec,
        scores: {},
        answers: {},
        allAnswers: {},
        finished: false,
      });
    } else if (state.selectedGame === 'kim-daha-cok') {
      await roomClient.pushGameState({
        type: 'kim-daha-cok',
        hostId: roomClient.playerId,
        prompts: shuffle(KIM_DAHA_COK_LIVE_PROMPTS),
        pIndex: 0,
        votes: {},
        revealed: false,
      });
    }
  }

  function renderLeaderboardCard(leaderboard, isHost) {
    if (!leaderboard || leaderboard.length === 0) return '';
    return `
      <div class="table-lb-card">
        <div class="table-lb-head">
          <span class="field-label" style="margin:0;">Masa Sıralaması</span>
          ${isHost ? `<button id="btn-lb-reset" type="button" class="subtle-link-btn" style="font-size:0.78rem;">Sıfırla</button>` : ''}
        </div>
        <div class="table-lb-rows">
          ${leaderboard.map((entry, idx) => `
            <div class="table-lb-row ${idx === 0 ? 'top-rank' : ''}">
              <span class="table-lb-pos">${idx + 1}</span>
              <span class="table-lb-name">${escapeHtml(entry.name)}</span>
              <span class="table-lb-stat">${entry.wins} Galibiyet</span>
              <span class="table-lb-pts">${entry.points} Puan</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function render() {
    const joined = roomClient.isJoined();
    const players = roomClient.roomState.players || [];
    const leaderboard = roomClient.roomState.leaderboard || [];
    // Strict single Host: always the 1st player in the table room
    const isHost = joined && players[0]?.id === roomClient.playerId;
    const shareUrl = `${window.location.origin}/?masa=${encodeURIComponent(roomClient.tableId)}`;
    const activeRunningGame = roomClient.roomState?.game;
    const showHandsOnJoin = GAMES_WITH_HANDS.has(activeRunningGame?.type || state.entryGame);
    const showHandsInRoom = GAMES_WITH_HANDS.has(activeRunningGame?.type || (isHost ? state.selectedGame : state.entryGame));
    const showHands = joined ? showHandsInRoom : showHandsOnJoin;
    const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

    container.innerHTML = `
      <div class="view-enter">
        ${renderGameHeader(state.selectedGame === 'kim-daha-cok' ? 'sohbet' : state.selectedGame, `Masa Odası · ${roomClient.tableId}`)}

        <div class="board-panel panel-stack">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <span class="room-live-dot">${roomClient.connected ? 'Bağlı' : 'Bağlanıyor...'}</span>
            <span id="room-player-count-badge" class="player-count">${players.length} Kişi</span>
          </div>

          ${!joined ? `
            <div style="text-align:center;">
              <h3 style="margin:0 0 6px; font-family:var(--font-display); font-size:1.45rem;">
                ${players.length === 0 && state.mode === 'host' ? 'Masa Odası Kur' : `${roomClient.tableId} Odasına Katıl`}
              </h3>
              <p style="margin:0 0 12px; color:var(--ink-secondary); font-weight:600; font-size:0.9rem;">
                ${showHands ? 'Elini, profilini özelleştir ve adını yaz.' : 'Profilini seç ve adını yaz.'}
              </p>

              ${showHands ? `
                <div id="hand-customizer-slot" style="margin-bottom:10px;">
                  ${renderHandCustomizerHtml(state.handConfig)}
                </div>
              ` : ''}

              <div id="profile-customizer-slot" style="margin-bottom:14px;">
                ${renderProfileCustomizerHtml(state.profileConfig, roomClient.playerName || 'Oyuncu')}
              </div>

              <form id="room-join-form" class="add-player-row">
                <input id="room-name-input" class="text-input" placeholder="Adın..." value="${escapeHtml(roomClient.playerName)}" maxlength="18" required />
                <button id="btn-room-join-submit" class="btn btn-cobalt" type="submit">${players.length === 0 ? 'Odayı Kur' : 'Katıl'}</button>
              </form>
            </div>
          ` : `
            ${activeRunningGame && activeRunningGame.type ? `
              <div class="guide-tip" style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
                <span>Masada devam eden oyun var.</span>
                <div style="display:flex; gap:6px;">
                  <button id="btn-rejoin-active" class="btn btn-sage" style="padding:7px 14px; font-size:0.88rem;" type="button">Oyuna Dön</button>
                  ${isHost ? `<button id="btn-stop-active" class="btn btn-cream" style="padding:7px 12px; font-size:0.88rem;" type="button">Bitir</button>` : ''}
                </div>
              </div>
            ` : ''}

            <div>
              <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:6px;">
                <span class="field-label" style="margin:0;">Masadaki Oyuncular</span>
                <button id="btn-toggle-hand-edit" type="button" class="subtle-link-btn" style="font-size:0.82rem;">
                  ${state.editingHand ? 'Kapat' : (showHands ? 'Profil & El Düzenle' : 'Profili Düzenle')}
                </button>
              </div>
              <div class="player-chips-list">
                ${players.map((p, idx) => renderPlayerChipHtml(p, {
                  isHost: idx === 0,
                  isMe: p.id === roomClient.playerId,
                  isLeader: Boolean(leaderboard[0] && leaderboard[0].id === p.id && leaderboard[0].wins > 0),
                })).join('')}
              </div>
            </div>

            ${state.editingHand ? `
              ${showHands ? `
                <div id="hand-customizer-slot">
                  ${renderHandCustomizerHtml(state.handConfig)}
                </div>
              ` : ''}
              <div id="profile-customizer-slot">
                ${renderProfileCustomizerHtml(state.profileConfig, roomClient.playerName)}
              </div>
            ` : ''}

            ${renderLeaderboardCard(leaderboard, isHost)}

            <div class="session-code-box" style="margin-bottom:0; display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
              <span style="font-size:0.84rem;">Davet Linki: <strong>${escapeHtml(shareUrl)}</strong></span>
              <div style="display:flex; gap:6px;">
                ${canNativeShare ? `<button id="btn-share-room" class="filter-chip active" type="button">Paylaş</button>` : ''}
                <button id="btn-copy-room" class="filter-chip ${canNativeShare ? '' : 'active'}" type="button">Kopyala</button>
              </div>
            </div>

            ${isHost ? `
              <div>
                <span class="field-label">Oyun Seç</span>
                <div class="two-col">
                  <button type="button" class="seg-btn ${state.selectedGame === 'pisti' ? 'active' : ''}" data-rgame="pisti">Pişti</button>
                  <button type="button" class="seg-btn ${state.selectedGame === 'amiral' ? 'active' : ''}" data-rgame="amiral">Amiral Battı</button>
                  <button type="button" class="seg-btn ${state.selectedGame === 'blof' ? 'active' : ''}" data-rgame="blof">Blöf</button>
                  <button type="button" class="seg-btn ${state.selectedGame === 'ciz-bil' ? 'active' : ''}" data-rgame="ciz-bil">Çiz ve Bil</button>
                  <button type="button" class="seg-btn ${state.selectedGame === 'dortlu' ? 'active' : ''}" data-rgame="dortlu">Dörtlü Sıra</button>
                  <button type="button" class="seg-btn ${state.selectedGame === 'trivia' ? 'active' : ''}" data-rgame="trivia">Kafe Trivia</button>
                  <button type="button" class="seg-btn ${state.selectedGame === 'kim-daha-cok' ? 'active' : ''}" data-rgame="kim-daha-cok">Kim Daha Çok?</button>
                </div>
              </div>

              ${state.selectedGame === 'amiral' ? `
                <div class="guide-tip">
                  2 kişilik 8×8 deniz savaşı. Herkes kendi ekranında 4 gemisini gizlice dizip sırayla atış yapar.
                </div>
              ` : state.selectedGame === 'blof' ? `
                <div class="panel-stack" style="gap:10px;">
                  <div>
                    <span class="field-label">Değer Kuralı</span>
                    <div class="two-col">
                      <button type="button" class="seg-btn ${!state.blofFreeRank ? 'active' : ''}" data-blf="0">Sabit Değer</button>
                      <button type="button" class="seg-btn ${state.blofFreeRank ? 'active' : ''}" data-blf="1">Serbest Değer</button>
                    </div>
                  </div>
                  <div class="guide-tip">
                    ${state.blofFreeRank
                      ? 'Serbest Değer: Sırası gelen her oyuncu istediği değeri seçip kapalı atabilir.'
                      : 'Sabit Değer: Turu başlatanın seçtiği değer, itiraz veya pasla tur bitene kadar sabit kalır.'}
                  </div>
                </div>
              ` : state.selectedGame === 'pisti' ? `
                <div class="panel-stack" style="gap:10px;">
                  <div>
                    <span class="field-label">Hedef Puan</span>
                    <div class="segmented">
                      ${[51, 101, 151].map(t => `<button type="button" class="seg-btn ${state.pistiTarget === t ? 'active' : ''}" data-pt="${t}">${t} Puan</button>`).join('')}
                    </div>
                  </div>
                  <div>
                    <span class="field-label">Blöf Pişti</span>
                    <div class="two-col">
                      <button type="button" class="seg-btn ${!state.pistiBluff ? 'active' : ''}" data-pb="0">Blöfsüz</button>
                      <button type="button" class="seg-btn ${state.pistiBluff ? 'active' : ''}" data-pb="1">Blöflü</button>
                    </div>
                  </div>
                  ${players.length === 4 ? (() => {
                    const p0 = players[0];
                    const rest = players.slice(1);
                    const partner = rest.find(p => p.id === state.pistiPartnerId) || rest[1];
                    const opps = rest.filter(p => p.id !== partner.id);
                    return `
                      <div class="team-pairing-box">
                        <span class="field-label" style="margin-bottom:6px;">Takım Eşleşmesi · ${escapeHtml(p0.name)} kiminle eş olsun?</span>
                        <div class="segmented">
                          ${rest.map(c => `
                            <button type="button" class="seg-btn ${partner.id === c.id ? 'active' : ''}" data-ppartner="${escapeHtml(c.id)}">${escapeHtml(c.name)}</button>
                          `).join('')}
                        </div>
                        <div class="team-pair-preview">
                          <span class="pair-pill team-a">1. Takım: <strong>${escapeHtml(p0.name)} &amp; ${escapeHtml(partner.name)}</strong></span>
                          <span class="pair-pill team-b">2. Takım: <strong>${escapeHtml(opps[0].name)} &amp; ${escapeHtml(opps[1].name)}</strong></span>
                        </div>
                      </div>
                    `;
                  })() : ''}
                  <div class="guide-tip">
                    52’lik gerçek deste. Pişti +10, Joker ile Pişti +20 puan. ${players.length === 4 ? '4 kişiyle seçilen takımlarla eşli oynanır.' : '2 kişi veya 4 kişiyle başlar.'}
                  </div>
                </div>
              ` : state.selectedGame === 'ciz-bil' ? `
                <div class="panel-stack" style="gap:10px;">
                  <div>
                    <span class="field-label">Oyun Modu</span>
                    <div class="segmented">
                      <button type="button" class="seg-btn ${state.cbMode === 'solo' ? 'active' : ''}" data-cbm="solo">Herkes Tek</button>
                      <button type="button" class="seg-btn ${state.cbMode === 'teams2' ? 'active' : ''}" data-cbm="teams2">2 Takım</button>
                      <button type="button" class="seg-btn ${state.cbMode === 'teams3' ? 'active' : ''}" data-cbm="teams3">3 Takım</button>
                    </div>
                  </div>
                  <div>
                    <span class="field-label">Çizim Süresi</span>
                    <div class="segmented-wrap">
                      ${[45, 60, 90, 120].map(s => `<button type="button" class="seg-btn ${state.cbDuration === s ? 'active' : ''}" data-cbd="${s}">${s} sn</button>`).join('')}
                    </div>
                  </div>
                  <div>
                    <span class="field-label">Tur Sayısı</span>
                    <div class="segmented">
                      ${[1, 2, 3].map(r => `<button type="button" class="seg-btn ${state.cbRounds === r ? 'active' : ''}" data-cbr="${r}">${r} Tur</button>`).join('')}
                    </div>
                  </div>
                </div>
              ` : state.selectedGame === 'dortlu' ? `
                <div class="two-col">
                  <div>
                    <span class="field-label">Tahta Boyutu</span>
                    <div class="two-col">
                      <button type="button" class="seg-btn ${state.c4Size === '7x6' ? 'active' : ''}" data-c4s="7x6">7×6</button>
                      <button type="button" class="seg-btn ${state.c4Size === '6x5' ? 'active' : ''}" data-c4s="6x5">6×5</button>
                    </div>
                  </div>
                  <div>
                    <span class="field-label">Seri</span>
                    <div class="segmented">
                      ${[1, 3, 5].map(b => `<button type="button" class="seg-btn ${state.c4BestOf === b ? 'active' : ''}" data-c4b="${b}">${b === 1 ? 'Tek Maç' : `${b}’te`}</button>`).join('')}
                    </div>
                  </div>
                </div>
              ` : state.selectedGame === 'trivia' ? `
                <div class="panel-stack" style="gap:10px;">
                  <div>
                    <span class="field-label">Zorluk</span>
                    <div class="segmented-wrap">
                      ${[['all', 'Karışık'], ['kolay', 'Kolay'], ['orta', 'Orta'], ['zor', 'Zor']].map(([id, lbl]) => `
                        <button type="button" class="seg-btn ${state.trDiff === id ? 'active' : ''}" data-trd="${id}">${lbl}</button>
                      `).join('')}
                    </div>
                  </div>
                  <div>
                    <span class="field-label">Kategori</span>
                    <div class="segmented-wrap">
                      ${[['all', 'Karışık'], ['genel', 'Genel'], ['sinema', 'Sinema'], ['muzik', 'Müzik'], ['spor', 'Spor']].map(([id, lbl]) => `
                        <button type="button" class="seg-btn ${state.trCategory === id ? 'active' : ''}" data-trc="${id}">${lbl}</button>
                      `).join('')}
                    </div>
                  </div>
                  <div class="two-col">
                    <div>
                      <span class="field-label">Soru Sayısı</span>
                      <div class="segmented">
                        ${[5, 8, 12].map(n => `<button type="button" class="seg-btn ${state.trCount === n ? 'active' : ''}" data-trn="${n}">${n}</button>`).join('')}
                      </div>
                    </div>
                    <div>
                      <span class="field-label">Süre</span>
                      <div class="segmented">
                        ${[10, 15, 20].map(s => `<button type="button" class="seg-btn ${state.trSec === s ? 'active' : ''}" data-trs="${s}">${s} sn</button>`).join('')}
                      </div>
                    </div>
                  </div>
                </div>
              ` : `
                <div class="guide-tip">
                  Herkes kendi telefonundan gizlice bir kişiyi oylar; oylar bitince sonuç açılır.
                </div>
              `}

              ${state.roomError ? `<div class="validation-banner">${escapeHtml(state.roomError)}</div>` : ''}

              <button id="btn-room-launch" class="btn btn-sage btn-lg btn-block" type="button" ${state.selectedGame === 'pisti' ? (players.length !== 2 && players.length !== 4 ? 'disabled' : '') : (players.length < 2 ? 'disabled' : '')}>
                ${state.selectedGame === 'pisti' && players.length !== 2 && players.length !== 4
                  ? 'Pişti için 2 veya 4 kişi gerekli'
                  : players.length < 2
                    ? 'Başlatmak için en az 2 kişi gerekli'
                    : 'Oyunu Başlat'}
              </button>
            ` : `
              <div class="board-panel" style="background:var(--honey-soft); border-color:var(--honey); box-shadow:none; text-align:center;">
                <p style="margin:0; font-weight:800; color:#5E3F02;">
                  <strong>${escapeHtml(players[0]?.name || 'Kurucu')}</strong> oyunu başlattığında ekranın otomatik açılacak.
                </p>
              </div>
            `}

            <button id="btn-room-leave" class="btn btn-cream btn-block" type="button">Masadan Ayrıl</button>
          `}
        </div>
      </div>
    `;

    bindHeaderActions(container, state.selectedGame === 'kim-daha-cok' ? 'sohbet' : state.selectedGame, onExit);

    function syncHandPatch(patch) {
      sound.playPop();
      state.handConfig = saveHandConfig({ ...state.handConfig, ...patch });
      const slot = container.querySelector('#hand-customizer-slot');
      if (slot) {
        slot.innerHTML = renderHandCustomizerHtml(state.handConfig);
        bindHandCustomizer();
    bindProfileCustomizer();
      }
      if (roomClient.isJoined() && roomClient.playerName) {
        roomClient.join(roomClient.playerName, state.handConfig, state.profileConfig).catch(() => {});
      }
    }

    function syncProfilePatch(patch) {
      sound.playPop();
      state.profileConfig = saveProfileConfig({ ...state.profileConfig, ...patch });
      const slot = container.querySelector('#profile-customizer-slot');
      if (slot) {
        const previewName = container.querySelector('#room-name-input')?.value || roomClient.playerName || 'Oyuncu';
        slot.innerHTML = renderProfileCustomizerHtml(state.profileConfig, previewName);
        bindProfileCustomizer();
      }
      if (roomClient.isJoined() && roomClient.playerName) {
        roomClient.join(roomClient.playerName, state.handConfig, state.profileConfig).catch(() => {});
      }
    }

    function bindProfileCustomizer() {
      const slot = container.querySelector('#profile-customizer-slot');
      if (!slot) return;
      slot.querySelectorAll('[data-prof-frame]').forEach(btn => {
        btn.onclick = () => syncProfilePatch({ frame: btn.dataset.profFrame });
      });
      slot.querySelectorAll('[data-prof-badge]').forEach(btn => {
        btn.onclick = () => syncProfilePatch({ badge: btn.dataset.profBadge });
      });
    }

    function bindHandCustomizer() {
      const slot = container.querySelector('#hand-customizer-slot');
      if (!slot) return;
      slot.querySelectorAll('[data-hand-gender]').forEach(btn => {
        btn.onclick = () => syncHandPatch({ gender: btn.dataset.handGender });
      });
      slot.querySelectorAll('[data-hand-skin]').forEach(btn => {
        btn.onclick = () => syncHandPatch({ skin: btn.dataset.handSkin });
      });
      slot.querySelectorAll('[data-hand-acc]').forEach(btn => {
        btn.onclick = () => syncHandPatch({ accessory: btn.dataset.handAcc });
      });
      slot.querySelectorAll('[data-hand-sleeve]').forEach(btn => {
        btn.onclick = () => syncHandPatch({ sleeve: btn.dataset.handSleeve });
      });
      slot.querySelectorAll('[data-hand-naillen]').forEach(btn => {
        btn.onclick = () => syncHandPatch({ nailLength: btn.dataset.handNaillen });
      });
      slot.querySelectorAll('[data-hand-polish]').forEach(btn => {
        btn.onclick = () => syncHandPatch({ polish: btn.dataset.handPolish });
      });
      slot.querySelectorAll('[data-hand-panim]').forEach(btn => {
        btn.onclick = () => syncHandPatch({ pistiAnim: btn.dataset.handPanim });
      });
    }
    bindHandCustomizer();
    bindProfileCustomizer();

    const toggleHandBtn = container.querySelector('#btn-toggle-hand-edit');
    if (toggleHandBtn) {
      toggleHandBtn.onclick = () => {
        sound.playPop();
        state.editingHand = !state.editingHand;
        render();
      };
    }

    const resetLbBtn = container.querySelector('#btn-lb-reset');
    if (resetLbBtn) {
      resetLbBtn.onclick = async () => {
        sound.playPass();
        await roomClient.resetLeaderboard();
      };
    }

    const joinForm = container.querySelector('#room-join-form');
    if (joinForm) {
      let joining = false;
      const submitJoin = async (e) => {
        if (e) e.preventDefault();
        if (joining) return;
        const name = container.querySelector('#room-name-input')?.value.trim();
        if (!name) {
          container.querySelector('#room-name-input')?.focus();
          return;
        }
        joining = true;
        sound.playPop();
        await roomClient.join(name, state.handConfig, state.profileConfig);
        joining = false;
        render();
      };
      joinForm.onsubmit = submitJoin;
      const submitBtn = container.querySelector('#btn-room-join-submit');
      if (submitBtn) submitBtn.onclick = submitJoin;
    }

    const rejoinBtn = container.querySelector('#btn-rejoin-active');
    if (rejoinBtn && activeRunningGame?.type) {
      rejoinBtn.onclick = () => { sound.playPop(); onLaunchLiveGame(activeRunningGame.type); };
    }
    const stopActiveBtn = container.querySelector('#btn-stop-active');
    if (stopActiveBtn) {
      stopActiveBtn.onclick = async () => { sound.playPass(); await roomClient.clearGameState(); render(); };
    }

    const shareBtn = container.querySelector('#btn-share-room');
    if (shareBtn) {
      shareBtn.onclick = () => {
        sound.playPop();
        navigator.share({ title: `MasaOyun · ${roomClient.tableId}`, url: shareUrl }).catch(() => {});
      };
    }

    const copyBtn = container.querySelector('#btn-copy-room');
    if (copyBtn) {
      copyBtn.onclick = () => {
        sound.playPop();
        navigator.clipboard?.writeText(shareUrl).catch(() => {});
        copyBtn.textContent = 'Kopyalandı';
        setTimeout(() => { copyBtn.textContent = 'Kopyala'; }, 1800);
      };
    }

    container.querySelectorAll('[data-rgame]').forEach(b => { b.onclick = () => { sound.playPop(); state.selectedGame = b.dataset.rgame; state.roomError = ''; render(); }; });
    container.querySelectorAll('[data-pt]').forEach(b => { b.onclick = () => { sound.playPop(); state.pistiTarget = Number(b.dataset.pt); render(); }; });
    container.querySelectorAll('[data-pb]').forEach(b => { b.onclick = () => { sound.playPop(); state.pistiBluff = b.dataset.pb === '1'; render(); }; });
    container.querySelectorAll('[data-ppartner]').forEach(b => { b.onclick = () => { sound.playPop(); state.pistiPartnerId = b.dataset.ppartner; render(); }; });
    container.querySelectorAll('[data-blf]').forEach(b => { b.onclick = () => { sound.playPop(); state.blofFreeRank = b.dataset.blf === '1'; render(); }; });
    container.querySelectorAll('[data-cbm]').forEach(b => { b.onclick = () => { sound.playPop(); state.cbMode = b.dataset.cbm; render(); }; });
    container.querySelectorAll('[data-cbd]').forEach(b => { b.onclick = () => { sound.playPop(); state.cbDuration = Number(b.dataset.cbd); render(); }; });
    container.querySelectorAll('[data-cbr]').forEach(b => { b.onclick = () => { sound.playPop(); state.cbRounds = Number(b.dataset.cbr); render(); }; });
    container.querySelectorAll('[data-c4s]').forEach(b => { b.onclick = () => { sound.playPop(); state.c4Size = b.dataset.c4s; render(); }; });
    container.querySelectorAll('[data-c4b]').forEach(b => { b.onclick = () => { sound.playPop(); state.c4BestOf = Number(b.dataset.c4b); render(); }; });
    container.querySelectorAll('[data-trd]').forEach(b => { b.onclick = () => { sound.playPop(); state.trDiff = b.dataset.trd; render(); }; });
    container.querySelectorAll('[data-trc]').forEach(b => { b.onclick = () => { sound.playPop(); state.trCategory = b.dataset.trc; render(); }; });
    container.querySelectorAll('[data-trn]').forEach(b => { b.onclick = () => { sound.playPop(); state.trCount = Number(b.dataset.trn); render(); }; });
    container.querySelectorAll('[data-trs]').forEach(b => { b.onclick = () => { sound.playPop(); state.trSec = Number(b.dataset.trs); render(); }; });

    const launchBtn = container.querySelector('#btn-room-launch');
    if (launchBtn) launchBtn.onclick = launchSelectedGame;

    const leaveBtn = container.querySelector('#btn-room-leave');
    if (leaveBtn) {
      leaveBtn.onclick = async () => {
        sound.playPass();
        await roomClient.leave();
        onExit();
      };
    }
  }

  render();
  return () => { if (unsub) unsub(); };
}
