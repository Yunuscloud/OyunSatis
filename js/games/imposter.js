import { IMPOSTER_LOCATIONS, shuffle } from '../data/games-data.js';
import { sound } from '../sound.js';
import { escapeHtml, renderGameHeader, renderInlineGuide, bindHeaderActions } from '../ui-helpers.js';

export function mountImposter(container, onExit) {
  let state = {
    phase: 'setup', // setup | pass | discuss | suspense | reveal
    players: [],    // Empty by default — user adds names
    warning: '',
    imposterCount: 1,
    discussMinutes: 4,
    category: 'all',
    showHints: true,
    location: null,
    imposterIndices: [],
    currentIndex: 0,
    cardRevealed: false,
    discussSeconds: 240,
    suspenseStage: 0, // 0, 1, 2, 3
    timerId: null,
    suspenseTimeouts: [],
  };

  function clearTimers() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
    for (const t of state.suspenseTimeouts) clearTimeout(t);
    state.suspenseTimeouts = [];
  }

  function backToMenu() {
    clearTimers();
    state.phase = 'setup';
    state.warning = '';
    render();
  }

  function tryStartMatch() {
    if (state.players.length === 0) {
      sound.playTabu();
      state.warning = 'Oyuna başlamak için önce oyuncu adı ekleyin!';
      render();
      return;
    }
    if (state.players.length < 3) {
      sound.playTabu();
      state.warning = `En az 3 oyuncu adı girmeniz gerekiyor! (Şu an ${state.players.length}/3)`;
      render();
      return;
    }
    state.warning = '';
    const pool = state.category === 'all'
      ? IMPOSTER_LOCATIONS
      : IMPOSTER_LOCATIONS.filter(l => l.cat === state.category);
    const loc = shuffle(pool.length ? pool : IMPOSTER_LOCATIONS)[0];
    const indices = state.players.map((_, i) => i);
    const pickedImposters = shuffle(indices).slice(0, state.imposterCount);

    state.location = loc;
    state.imposterIndices = pickedImposters;
    state.currentIndex = 0;
    state.cardRevealed = false;
    state.discussSeconds = state.discussMinutes * 60;
    state.phase = 'pass';
    sound.playSuccess();
    render();
  }

  function startDiscussTimer() {
    clearTimers();
    state.timerId = setInterval(() => {
      state.discussSeconds--;
      const el = container.querySelector('#imp-timer');
      if (el) {
        const m = Math.floor(state.discussSeconds / 60);
        const s = String(state.discussSeconds % 60).padStart(2, '0');
        el.textContent = `${m}:${s}`;
        el.classList.toggle('urgent', state.discussSeconds <= 15);
      }
      if (state.discussSeconds <= 0) {
        clearTimers();
        sound.playSuspenseBeat();
      }
    }, 1000);
  }

  function startDramaticReveal() {
    clearTimers();
    state.phase = 'suspense';
    state.suspenseStage = 1;
    sound.playSuspenseBeat();
    render();

    const t1 = setTimeout(() => {
      state.suspenseStage = 2;
      sound.playSuspenseBeat();
      render();
    }, 950);

    const t2 = setTimeout(() => {
      state.suspenseStage = 3;
      sound.playSuspenseBeat();
      render();
    }, 1900);

    const t3 = setTimeout(() => {
      state.phase = 'reveal';
      sound.playDramaticReveal();
      render();
    }, 2900);

    state.suspenseTimeouts.push(t1, t2, t3);
  }

  function render() {
    if (state.phase === 'setup') {
      const canHaveTwo = state.players.length >= 6;
      if (!canHaveTwo && state.imposterCount > 1) state.imposterCount = 1;
      const cats = [
        { id: 'all', label: 'Tüm Mekanlar' },
        { id: 'sehir', label: 'Şehir & Günlük' },
        { id: 'eglence', label: 'Eğlence & Spor' },
        { id: 'seyahat', label: 'Tatil & Seyahat' },
      ];

      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('imposter', 'İmposter Kim?')}
          ${renderInlineGuide('imposter', false)}

          <div class="board-panel panel-stack">
            <div>
              <label class="field-label">Oyuncular (${state.players.length} / 10 Kişi · En az 3)</label>
              ${state.players.length === 0 ? `
                <p style="margin:0 0 8px; font-size:0.9rem; font-weight:700; color:var(--ink-muted);">
                  Henüz oyuncu eklenmedi. Aşağıdan masadaki herkesin adını tek tek ekle.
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
              <form id="add-player-form" class="add-player-row">
                <input id="new-player-name" class="text-input" placeholder="Oyuncu adı ekle..." maxlength="16" autocomplete="off" />
                <button class="btn btn-cobalt" type="submit">Ekle</button>
              </form>
            ` : ''}

            ${state.warning ? `<div class="validation-banner" role="alert">${escapeHtml(state.warning)}</div>` : ''}

            <div>
              <span class="field-label">Casus (İmposter) Sayısı</span>
              <div class="two-col">
                <button type="button" class="seg-btn ${state.imposterCount === 1 ? 'active' : ''}" data-imp="1">1 Casus</button>
                <button type="button" class="seg-btn ${state.imposterCount === 2 ? 'active' : ''}" data-imp="2" ${canHaveTwo ? '' : 'disabled'}>2 Casus (6+ kişi)</button>
              </div>
            </div>

            <div>
              <span class="field-label">Tartışma Süresi</span>
              <div class="segmented-wrap">
                ${[2, 4, 6, 8].map(m => `
                  <button type="button" class="seg-btn ${state.discussMinutes === m ? 'active' : ''}" data-min="${m}">${m} dk</button>
                `).join('')}
              </div>
            </div>

            <div>
              <span class="field-label">Mekan Kategorisi</span>
              <div class="two-col">
                ${cats.map(c => `
                  <button type="button" class="seg-btn ${state.category === c.id ? 'active' : ''}" data-cat="${c.id}">${c.label}</button>
                `).join('')}
              </div>
            </div>

            <div>
              <span class="field-label">Mekan İpucu (Yeni Başlayanlar İçin)</span>
              <div class="two-col">
                <button type="button" class="seg-btn ${state.showHints ? 'active' : ''}" data-hint="1">İpucu Açık</button>
                <button type="button" class="seg-btn ${!state.showHints ? 'active' : ''}" data-hint="0">Zor Mod (İpucusuz)</button>
              </div>
            </div>

            <button id="btn-imp-start" class="btn btn-cobalt btn-lg btn-block" type="button">
              Rolleri Dağıt
            </button>
          </div>
        </div>
      `;

      bindHeaderActions(container, 'imposter', onExit);
      container.querySelectorAll('[data-del]').forEach(btn => {
        btn.onclick = () => {
          sound.playPass();
          state.players.splice(Number(btn.dataset.del), 1);
          state.warning = '';
          render();
        };
      });
      const form = container.querySelector('#add-player-form');
      if (form) {
        form.onsubmit = (e) => {
          e.preventDefault();
          const input = container.querySelector('#new-player-name');
          const name = input.value.trim();
          if (!name) return;
          sound.playPop();
          state.players.push(name);
          state.warning = '';
          render();
          container.querySelector('#new-player-name')?.focus();
        };
      }
      container.querySelectorAll('[data-imp]').forEach(btn => {
        btn.onclick = () => { sound.playPop(); state.imposterCount = Number(btn.dataset.imp); render(); };
      });
      container.querySelectorAll('[data-min]').forEach(btn => {
        btn.onclick = () => { sound.playPop(); state.discussMinutes = Number(btn.dataset.min); render(); };
      });
      container.querySelectorAll('[data-cat]').forEach(btn => {
        btn.onclick = () => { sound.playPop(); state.category = btn.dataset.cat; render(); };
      });
      container.querySelectorAll('[data-hint]').forEach(btn => {
        btn.onclick = () => { sound.playPop(); state.showHints = btn.dataset.hint === '1'; render(); };
      });
      container.querySelector('#btn-imp-start').onclick = tryStartMatch;
      return;
    }

    if (state.phase === 'pass') {
      const playerName = state.players[state.currentIndex];
      const isImposter = state.imposterIndices.includes(state.currentIndex);

      // Dramatic dark fullscreen tense overlay ONLY when imposter reveals their card!
      if (state.cardRevealed && isImposter) {
        container.innerHTML = `
          <div class="imposter-tense-overlay">
            <div class="imposter-tense-card">
              <p style="margin:0; font-weight:800; letter-spacing:0.12em; color:#FF9EB2; text-transform:uppercase; font-size:0.8rem;">
                GİZLİ KİMLİK · SAKIN BELLİ ETME
              </p>
              <h3 class="imposter-tense-title">SEN İMPOSTERSIN</h3>
              <p style="margin:0 0 22px; font-weight:700; color:#F5D7DE; line-height:1.5;">
                ${escapeHtml(playerName)}, gizli mekanı bilmiyorsun. Sakin kal, soruları dinle ve açığını vermeden mekanı çözmeye çalış.
              </p>
              <button id="btn-next-player" class="btn btn-berry btn-lg btn-block" type="button">
                ${state.currentIndex < state.players.length - 1 ? 'Anladım, Gizle ve Sıradakine Ver' : 'Anladım, Sohbete Başla!'}
              </button>
            </div>
          </div>
        `;
        container.querySelector('#btn-next-player').onclick = () => {
          sound.playPop();
          if (state.currentIndex < state.players.length - 1) {
            state.currentIndex++;
            state.cardRevealed = false;
            render();
          } else {
            state.phase = 'discuss';
            render();
            startDiscussTimer();
          }
        };
        return;
      }

      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('imposter', 'İmposter Kim?', { showMenu: true })}
          <div class="board-panel panel-stack" style="text-align:center;">
            <p style="margin:0; font-weight:800; color:var(--ink-muted);">
              Oyuncu ${state.currentIndex + 1} / ${state.players.length}
            </p>
            <h3 style="margin:0; font-family:var(--font-display); font-size:1.75rem;">
              Telefonu <span style="color:var(--cobalt);">${escapeHtml(playerName)}</span> alsın
            </h3>

            <div class="secret-card-wrap">
              <button id="btn-secret-card" type="button" class="secret-card ${state.cardRevealed ? 'revealed' : ''}">
                ${!state.cardRevealed ? `
                  <div class="secret-card-title">Kartını Görmek İçin Dokun</div>
                  <p class="secret-card-hint">Kimse ekrana bakmıyorken dokun.</p>
                ` : `
                  <div class="secret-card-title" style="color:var(--sage-lip);">${escapeHtml(state.location.place)}</div>
                  <p class="secret-card-hint">${state.showHints ? escapeHtml(state.location.hint) : 'Mekanı belli etmeden casusu yakala.'}</p>
                `}
              </button>
            </div>

            ${state.cardRevealed ? `
              <button id="btn-next-player" class="btn btn-sage btn-lg btn-block" type="button">
                ${state.currentIndex < state.players.length - 1 ? 'Kartı Gizle ve Sıradakine Ver' : 'Herkes Baktı, Sohbete Başla!'}
              </button>
            ` : `
              <p style="margin:0; font-size:0.9rem; font-weight:700; color:var(--ink-muted);">Kartı gördükten sonra gizleyip sıradakine uzatacaksın.</p>
            `}
          </div>
        </div>
      `;

      bindHeaderActions(container, 'imposter', () => { clearTimers(); onExit(); }, backToMenu);
      container.querySelector('#btn-secret-card').onclick = () => {
        if (!state.cardRevealed) {
          state.cardRevealed = true;
          if (isImposter) sound.playSuspenseBeat();
          else sound.playFlip();
          render();
        }
      };
      const nextBtn = container.querySelector('#btn-next-player');
      if (nextBtn) {
        nextBtn.onclick = () => {
          sound.playPop();
          if (state.currentIndex < state.players.length - 1) {
            state.currentIndex++;
            state.cardRevealed = false;
            render();
          } else {
            state.phase = 'discuss';
            render();
            startDiscussTimer();
          }
        };
      }
      return;
    }

    if (state.phase === 'discuss') {
      const m = Math.floor(state.discussSeconds / 60);
      const s = String(state.discussSeconds % 60).padStart(2, '0');
      const starter = state.players[Math.floor(Math.random() * state.players.length)];

      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('imposter', 'İmposter Kim?', { showMenu: true })}
          <div class="board-panel panel-stack" style="text-align:center;">
            <div style="display:inline-flex; margin:0 auto;" id="imp-timer" class="timer-badge">${m}:${s}</div>
            <h3 style="margin:0; font-family:var(--font-display); font-size:1.65rem;">Soru Sorma Zamanı!</h3>
            <p style="margin:0 auto; max-width:38ch; color:var(--ink-secondary); font-weight:600;">
              İlk soruyu <strong>${escapeHtml(starter)}</strong> sorsun. Mekanı çok belli etmeden birbirinize sorular sorun ve aranızdaki casusu bulun!
            </p>
            <button id="btn-reveal-imposter" class="btn btn-berry btn-lg btn-block" type="button">
              Oylama Bitti · Casusu Açıkla
            </button>
          </div>
        </div>
      `;

      bindHeaderActions(container, 'imposter', () => { clearTimers(); onExit(); }, backToMenu);
      container.querySelector('#btn-reveal-imposter').onclick = startDramaticReveal;
      return;
    }

    if (state.phase === 'suspense') {
      const labels = {
        1: { num: '3', text: 'Işıklar kararıyor...' },
        2: { num: '2', text: 'Gözler birbirine bakıyor...' },
        3: { num: '1', text: 'Aranızdaki casus açığa çıkıyor...' },
      };
      const cur = labels[state.suspenseStage] || labels[3];
      container.innerHTML = `
        <div class="reveal-curtain stage-${state.suspenseStage}">
          <p style="margin:0 0 12px; font-weight:800; letter-spacing:0.08em; color:#FF9EB2; font-size:1.05rem;">
            ${cur.text}
          </p>
          <div class="reveal-count-num">${cur.num}</div>
        </div>
      `;
      return;
    }

    if (state.phase === 'reveal') {
      const names = state.imposterIndices.map(i => state.players[i]).join(' ve ');
      container.innerHTML = `
        <div class="reveal-curtain stage-flash">
          <div class="imposter-tense-card" style="max-width:440px;">
            <p style="margin:0; font-weight:800; letter-spacing:0.12em; color:#FF9EB2; text-transform:uppercase; font-size:0.85rem;">
              ARANIZDAKİ CASUS
            </p>
            <h3 class="imposter-tense-title" style="font-size:clamp(2.2rem, 8vw, 3rem);">${escapeHtml(names)}</h3>
            <div style="background:rgba(255,255,255,0.08); border:1.5px solid rgba(255,255,255,0.2); border-radius:16px; padding:14px; margin:16px 0 22px;">
              <div style="font-size:0.82rem; font-weight:800; color:#A8E6CE;">Gizli Mekan</div>
              <div style="font-family:var(--font-display); font-size:1.6rem; font-weight:700; color:#FFFDF8;">${escapeHtml(state.location.place)}</div>
            </div>
            <div class="two-col">
              <button id="btn-imp-again" class="btn btn-berry btn-lg" type="button">Yeni Tur</button>
              <button id="btn-imp-setup" class="btn btn-cream btn-lg" type="button">Ayarlar</button>
            </div>
          </div>
        </div>
      `;
      container.querySelector('#btn-imp-again').onclick = tryStartMatch;
      container.querySelector('#btn-imp-setup').onclick = backToMenu;
    }
  }

  render();
  return () => clearTimers();
}
