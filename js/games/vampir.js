import { shuffle } from '../data/games-data.js';
import { sound, burstConfetti } from '../sound.js';
import { escapeHtml, renderGameHeader, renderInlineGuide, bindHeaderActions } from '../ui-helpers.js';

export function mountVampir(container, onExit) {
  let state = {
    phase: 'setup', // setup | revealRoles | nightVampire | nightDoctor | nightDetective | daySummary | dayVote | gameOver
    players: [],
    warning: '',
    vampireCount: 1,
    hasDoctor: true,
    hasDetective: true,
    roles: [],
    alive: [],
    revealIdx: 0,
    cardShown: false,
    nightTarget: null,
    doctorSave: null,
    detectiveResult: null,
    winner: null,
  };

  function roleInfo(role) {
    if (role === 'vampir') return { title: 'VAMPİR', desc: 'Gece bir köylüyü seçersin. Gündüzleri masum gibi davran.', color: 'var(--berry-lip)', bg: 'var(--berry-soft)' };
    if (role === 'doktor') return { title: 'DOKTOR', desc: 'Her gece bir kişiyi (kendin dahil) saldırıdan korursun.', color: 'var(--sage-lip)', bg: 'var(--sage-soft)' };
    if (role === 'dedektif') return { title: 'DEDEKTİF', desc: 'Her gece bir kişinin vampir olup olmadığını öğrenebilirsin.', color: 'var(--cobalt-lip)', bg: 'var(--cobalt-soft)' };
    return { title: 'KÖYLÜ', desc: 'Gündüz tartışmalarında ipuçlarını topla ve vampirleri oylamayla bul.', color: '#7D5405', bg: 'var(--honey-soft)' };
  }

  function checkVictory() {
    const aliveVampires = state.players.filter((_, i) => state.alive[i] && state.roles[i] === 'vampir').length;
    const aliveTown = state.players.filter((_, i) => state.alive[i] && state.roles[i] !== 'vampir').length;
    if (aliveVampires === 0) {
      state.winner = 'koylu';
      state.phase = 'gameOver';
      sound.playFanfare();
      burstConfetti();
      return true;
    }
    if (aliveVampires >= aliveTown) {
      state.winner = 'vampir';
      state.phase = 'gameOver';
      sound.playFanfare();
      burstConfetti();
      return true;
    }
    return false;
  }

  function backToMenu() {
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
    if (state.players.length < 5) {
      sound.playTabu();
      state.warning = `Vampir Köylü için en az 5 oyuncu gerekli (Şu an ${state.players.length}/5).`;
      render();
      return;
    }
    state.warning = '';
    const rolePool = [];
    for (let i = 0; i < state.vampireCount; i++) rolePool.push('vampir');
    if (state.hasDoctor) rolePool.push('doktor');
    if (state.hasDetective) rolePool.push('dedektif');
    while (rolePool.length < state.players.length) rolePool.push('koylu');

    state.roles = shuffle(rolePool);
    state.alive = state.players.map(() => true);
    state.revealIdx = 0;
    state.cardShown = false;
    state.winner = null;
    state.phase = 'revealRoles';
    sound.playPop();
    render();
  }

  function proceedNightAfterVampire() {
    const doctorAlive = state.players.some((_, i) => state.alive[i] && state.roles[i] === 'doktor');
    const detectiveAlive = state.players.some((_, i) => state.alive[i] && state.roles[i] === 'dedektif');
    if (doctorAlive) {
      state.phase = 'nightDoctor';
    } else if (detectiveAlive) {
      state.detectiveResult = null;
      state.phase = 'nightDetective';
    } else {
      resolveNight();
    }
    render();
  }

  function proceedNightAfterDoctor() {
    const detectiveAlive = state.players.some((_, i) => state.alive[i] && state.roles[i] === 'dedektif');
    if (detectiveAlive) {
      state.detectiveResult = null;
      state.phase = 'nightDetective';
      render();
    } else {
      resolveNight();
      render();
    }
  }

  function resolveNight() {
    if (state.nightTarget !== null && state.nightTarget !== state.doctorSave) {
      state.alive[state.nightTarget] = false;
    }
    if (!checkVictory()) {
      state.phase = 'daySummary';
    }
  }

  function render() {
    if (state.phase === 'setup') {
      const canTwoVamp = state.players.length >= 7;
      if (!canTwoVamp && state.vampireCount > 1) state.vampireCount = 1;

      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('vampir', 'Vampir Köylü')}
          ${renderInlineGuide('vampir', false)}

          <div class="board-panel panel-stack">
            <div>
              <label class="field-label">Oyuncular (${state.players.length} / 10 · En az 5)</label>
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
              <form id="vp-add-form" class="add-player-row">
                <input id="vp-name" class="text-input" placeholder="Oyuncu adı ekle..." maxlength="16" autocomplete="off" />
                <button class="btn btn-berry" type="submit">Ekle</button>
              </form>
            ` : ''}

            ${state.warning ? `<div class="validation-banner" role="alert">${escapeHtml(state.warning)}</div>` : ''}

            <div>
              <span class="field-label">Vampir Sayısı</span>
              <div class="two-col">
                <button type="button" class="seg-btn ${state.vampireCount === 1 ? 'active' : ''}" data-vc="1">1 Vampir</button>
                <button type="button" class="seg-btn ${state.vampireCount === 2 ? 'active' : ''}" data-vc="2" ${canTwoVamp ? '' : 'disabled'}>2 Vampir (7+ kişi)</button>
              </div>
            </div>

            <div>
              <span class="field-label">Özel Roller</span>
              <div class="two-col">
                <button type="button" class="seg-btn ${state.hasDoctor ? 'active' : ''}" id="toggle-doc">Doktor: ${state.hasDoctor ? 'Açık' : 'Kapalı'}</button>
                <button type="button" class="seg-btn ${state.hasDetective ? 'active' : ''}" id="toggle-det">Dedektif: ${state.hasDetective ? 'Açık' : 'Kapalı'}</button>
              </div>
            </div>

            <button id="btn-vp-start" class="btn btn-berry btn-lg btn-block" type="button">
              Rolleri Dağıt
            </button>
          </div>
        </div>
      `;

      bindHeaderActions(container, 'vampir', onExit);
      container.querySelectorAll('[data-del]').forEach(b => {
        b.onclick = () => { sound.playPass(); state.players.splice(Number(b.dataset.del), 1); state.warning = ''; render(); };
      });
      const form = container.querySelector('#vp-add-form');
      if (form) {
        form.onsubmit = (e) => {
          e.preventDefault();
          const val = container.querySelector('#vp-name').value.trim();
          if (!val) return;
          sound.playPop();
          state.players.push(val);
          state.warning = '';
          render();
          container.querySelector('#vp-name')?.focus();
        };
      }
      container.querySelectorAll('[data-vc]').forEach(b => { b.onclick = () => { sound.playPop(); state.vampireCount = Number(b.dataset.vc); render(); }; });
      container.querySelector('#toggle-doc').onclick = () => { sound.playPop(); state.hasDoctor = !state.hasDoctor; render(); };
      container.querySelector('#toggle-det').onclick = () => { sound.playPop(); state.hasDetective = !state.hasDetective; render(); };
      container.querySelector('#btn-vp-start').onclick = startMatch;
      return;
    }

    if (state.phase === 'revealRoles') {
      const name = state.players[state.revealIdx];
      const info = roleInfo(state.roles[state.revealIdx]);
      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('vampir', 'Vampir Köylü', { showMenu: true })}
          <div class="board-panel panel-stack" style="text-align:center;">
            <p style="margin:0; font-weight:800; color:var(--ink-muted);">Rol Dağıtımı (${state.revealIdx + 1}/${state.players.length})</p>
            <h3 style="margin:0; font-family:var(--font-display); font-size:1.7rem;">Telefonu <span style="color:var(--berry);">${escapeHtml(name)}</span> alsın</h3>
            <div class="secret-card-wrap">
              <button id="btn-vp-card" type="button" class="secret-card ${state.cardShown ? 'revealed' : ''}" style="${state.cardShown ? `background:${info.bg}; border-color:${info.color};` : ''}">
                ${!state.cardShown ? `
                  <div class="secret-card-title">Rolünü Görmek İçin Dokun</div>
                ` : `
                  <div class="secret-card-title" style="color:${info.color};">${info.title}</div>
                  <p class="secret-card-hint">${info.desc}</p>
                `}
              </button>
            </div>
            ${state.cardShown ? `
              <button id="btn-vp-next-role" class="btn btn-sage btn-lg btn-block" type="button">
                ${state.revealIdx < state.players.length - 1 ? 'Gizle ve Sıradakine Ver' : 'İlk Geceyi Başlat'}
              </button>
            ` : ''}
          </div>
        </div>
      `;
      bindHeaderActions(container, 'vampir', onExit, backToMenu);
      container.querySelector('#btn-vp-card').onclick = () => { if (!state.cardShown) { sound.playFlip(); state.cardShown = true; render(); } };
      const nextBtn = container.querySelector('#btn-vp-next-role');
      if (nextBtn) {
        nextBtn.onclick = () => {
          sound.playPop();
          if (state.revealIdx < state.players.length - 1) {
            state.revealIdx++;
            state.cardShown = false;
            render();
          } else {
            state.nightTarget = null;
            state.doctorSave = null;
            state.phase = 'nightVampire';
            render();
          }
        };
      }
      return;
    }

    if (state.phase === 'nightVampire') {
      const targets = state.players.map((name, i) => ({ name, i })).filter(p => state.alive[p.i] && state.roles[p.i] !== 'vampir');
      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('vampir', 'Gece · Vampir', { showMenu: true })}
          <div class="board-panel panel-stack" style="text-align:center;">
            <h3 style="margin:0; font-family:var(--font-display); font-size:1.55rem;">Herkes Gözünü Kapatsın · Vampir Uyansın</h3>
            <p style="margin:0; color:var(--ink-secondary); font-weight:600;">Vampir hedefini seçsin:</p>
            <div class="two-col">
              ${targets.map(t => `<button type="button" class="btn btn-cream" data-vtarget="${t.i}">${escapeHtml(t.name)}</button>`).join('')}
            </div>
          </div>
        </div>
      `;
      bindHeaderActions(container, 'vampir', onExit, backToMenu);
      container.querySelectorAll('[data-vtarget]').forEach(btn => {
        btn.onclick = () => { sound.playPop(); state.nightTarget = Number(btn.dataset.vtarget); proceedNightAfterVampire(); };
      });
      return;
    }

    if (state.phase === 'nightDoctor') {
      const targets = state.players.map((name, i) => ({ name, i })).filter(p => state.alive[p.i]);
      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('vampir', 'Gece · Doktor', { showMenu: true })}
          <div class="board-panel panel-stack" style="text-align:center;">
            <h3 style="margin:0; font-family:var(--font-display); font-size:1.55rem;">Vampir Uyusun · Doktor Uyansın</h3>
            <p style="margin:0; color:var(--ink-secondary); font-weight:600;">Doktor kimi korumak istiyor?</p>
            <div class="two-col">
              ${targets.map(t => `<button type="button" class="btn btn-cream" data-dtarget="${t.i}">${escapeHtml(t.name)}</button>`).join('')}
            </div>
          </div>
        </div>
      `;
      bindHeaderActions(container, 'vampir', onExit, backToMenu);
      container.querySelectorAll('[data-dtarget]').forEach(btn => {
        btn.onclick = () => { sound.playPop(); state.doctorSave = Number(btn.dataset.dtarget); proceedNightAfterDoctor(); };
      });
      return;
    }

    if (state.phase === 'nightDetective') {
      const targets = state.players.map((name, i) => ({ name, i })).filter(p => state.alive[p.i] && state.roles[p.i] !== 'dedektif');
      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('vampir', 'Gece · Dedektif', { showMenu: true })}
          <div class="board-panel panel-stack" style="text-align:center;">
            <h3 style="margin:0; font-family:var(--font-display); font-size:1.55rem;">Dedektif Uyansın</h3>
            ${state.detectiveResult === null ? `
              <p style="margin:0; color:var(--ink-secondary); font-weight:600;">Kimin rolünü araştırmak istersin?</p>
              <div class="two-col">
                ${targets.map(t => `<button type="button" class="btn btn-cream" data-det="${t.i}">${escapeHtml(t.name)}</button>`).join('')}
              </div>
            ` : `
              <div class="board-panel" style="background:var(--cobalt-soft); border-color:var(--cobalt); box-shadow:none;">
                <h4 style="margin:0; font-family:var(--font-display); font-size:1.35rem;">${escapeHtml(state.detectiveResult)}</h4>
              </div>
              <button id="btn-vp-sunrise" class="btn btn-honey btn-lg btn-block" type="button">Sabaha Geç</button>
            `}
          </div>
        </div>
      `;
      bindHeaderActions(container, 'vampir', onExit, backToMenu);
      container.querySelectorAll('[data-det]').forEach(btn => {
        btn.onclick = () => {
          sound.playFlip();
          const idx = Number(btn.dataset.det);
          const isVamp = state.roles[idx] === 'vampir';
          state.detectiveResult = `${state.players[idx]} — ${isVamp ? 'VAMPİR' : 'Masum (Vampir Değil)'}`;
          render();
        };
      });
      const sunriseBtn = container.querySelector('#btn-vp-sunrise');
      if (sunriseBtn) sunriseBtn.onclick = () => { sound.playPop(); resolveNight(); render(); };
      return;
    }

    if (state.phase === 'daySummary') {
      const saved = state.nightTarget === state.doctorSave;
      const victimName = state.nightTarget !== null ? state.players[state.nightTarget] : null;
      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('vampir', 'Gündüz', { showMenu: true })}
          <div class="board-panel panel-stack" style="text-align:center;">
            <h3 style="margin:0; font-family:var(--font-display); font-size:1.75rem;">Sabah Oldu</h3>
            <p style="margin:0; font-size:1.05rem; font-weight:800; color:${saved ? 'var(--sage-lip)' : 'var(--berry-lip)'};">
              ${saved
                ? 'Doktor saldırıyı önledi, gece kimse elenmedi.'
                : `Gece saldırısında ${escapeHtml(victimName)} elendi.`}
            </p>
            <button id="btn-vp-vote-open" class="btn btn-coral btn-lg btn-block" type="button">
              Oylamaya Geç
            </button>
          </div>
        </div>
      `;
      bindHeaderActions(container, 'vampir', onExit, backToMenu);
      container.querySelector('#btn-vp-vote-open').onclick = () => { sound.playPop(); state.phase = 'dayVote'; render(); };
      return;
    }

    if (state.phase === 'dayVote') {
      const alivePlayers = state.players.map((name, i) => ({ name, i })).filter(p => state.alive[p.i]);
      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('vampir', 'Gündüz Oylaması', { showMenu: true })}
          <div class="board-panel panel-stack" style="text-align:center;">
            <h3 style="margin:0; font-family:var(--font-display); font-size:1.55rem;">Köy Kimi Elemek İstiyor?</h3>
            <div class="two-col">
              ${alivePlayers.map(p => `<button type="button" class="btn btn-berry" data-elim="${p.i}">${escapeHtml(p.name)}</button>`).join('')}
            </div>
            <button id="btn-vp-skip-vote" class="btn btn-cream btn-block" type="button">Kimseyi Elemeden Geceye Geç</button>
          </div>
        </div>
      `;
      bindHeaderActions(container, 'vampir', onExit, backToMenu);
      container.querySelectorAll('[data-elim]').forEach(btn => {
        btn.onclick = () => {
          sound.playTabu();
          state.alive[Number(btn.dataset.elim)] = false;
          if (!checkVictory()) {
            state.nightTarget = null;
            state.doctorSave = null;
            state.phase = 'nightVampire';
          }
          render();
        };
      });
      container.querySelector('#btn-vp-skip-vote').onclick = () => {
        sound.playPass();
        state.nightTarget = null;
        state.doctorSave = null;
        state.phase = 'nightVampire';
        render();
      };
      return;
    }

    if (state.phase === 'gameOver') {
      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('vampir', 'Vampir Köylü', { showMenu: true })}
          <div class="board-panel panel-stack" style="text-align:center;">
            <h3 style="margin:0; font-family:var(--font-display); font-size:1.9rem; color:${state.winner === 'koylu' ? 'var(--sage-lip)' : 'var(--berry-lip)'};">
              ${state.winner === 'koylu' ? 'Köylüler Kazandı' : 'Vampirler Kazandı'}
            </h3>
            <div class="player-chips-list" style="justify-content:center;">
              ${state.players.map((p, i) => `
                <span class="player-chip">${escapeHtml(p)}: <strong>${roleInfo(state.roles[i]).title}</strong></span>
              `).join('')}
            </div>
            <div class="two-col">
              <button id="btn-vp-again" class="btn btn-berry btn-lg" type="button">Yeni Oyun</button>
              <button id="btn-vp-setup" class="btn btn-cream btn-lg" type="button">Ayarlar</button>
            </div>
          </div>
        </div>
      `;
      bindHeaderActions(container, 'vampir', onExit, backToMenu);
      container.querySelector('#btn-vp-again').onclick = startMatch;
      container.querySelector('#btn-vp-setup').onclick = backToMenu;
    }
  }

  render();
  return () => {};
}
