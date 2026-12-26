import { sound, burstConfetti } from '../sound.js';
import { roomClient } from '../room-client.js';
import { renderAuthenticCard, renderCardBack } from '../playing-card-svg.js';
import { renderBadgeIconSvg } from '../characters.js';
import { escapeHtml, renderGameHeader, bindHeaderActions } from '../ui-helpers.js';

const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const BLOF_REACTIONS = ['Kesin yalan', 'Yemezler', 'Helal', 'Eyvah', 'Tebrikler'];

function formatRank(r) {
  return r === 'J' ? 'Joker' : r;
}

export function mountBlof(container, onExit) {
  let selectedIds = new Set();
  let chosenRank = 'A';
  let lastEventAt = 0;
  let errorMsg = '';
  let reactionTimers = [];
  let lastTickSec = -1;

  let countdownInterval = setInterval(() => {
    const g = roomClient.roomState?.game;
    const pill = container.querySelector('#blof-turn-timer');
    if (!g || g.type !== 'blof' || !pill) return;
    if (!g.turnDeadlineAt || g.phase === 'over') {
      pill.classList.add('hidden');
      return;
    }
    const rem = Math.max(0, Math.ceil((g.turnDeadlineAt - Date.now()) / 1000));
    pill.classList.remove('hidden');
    pill.textContent = `${rem}s`;
    pill.classList.toggle('urgent', rem <= 3);
    if (rem <= 3 && rem > 0 && rem !== lastTickSec && g.activePlayerId === roomClient.playerId) {
      lastTickSec = rem;
      sound.playTick();
    }
  }, 250);

  const unsub = roomClient.subscribe((room) => {
    const g = room.game;
    if (!g || g.type !== 'blof') {
      onExit();
      return;
    }
    if (g.lastEvent?.at && g.lastEvent.at !== lastEventAt) {
      lastEventAt = g.lastEvent.at;
      if (g.lastEvent.type === 'win') {
        sound.playFanfare();
        burstConfetti();
      } else if (g.lastEvent.type === 'lieCaught' || g.lastEvent.type === 'lieWrong') {
        sound.playDramaticReveal();
      } else if (g.lastEvent.type === 'play') {
        sound.playCardSlam();
      } else if (g.lastEvent.type === 'pass') {
        sound.playPass();
      }
    }
    render();
  });

  const unsubReact = roomClient.subscribeReactions((reaction) => {
    const slot = container.querySelector('#blof-react-slot');
    if (!slot) return;
    if (reaction.playerId !== roomClient.playerId) sound.playPop();
    const bubble = document.createElement('div');
    bubble.className = 'table-react-bubble';
    bubble.innerHTML = `<span class="react-sender">${escapeHtml(reaction.name)}</span> ${escapeHtml(reaction.text)}`;
    slot.innerHTML = '';
    slot.appendChild(bubble);
    const t = setTimeout(() => { if (bubble.parentNode === slot) bubble.remove(); }, 2400);
    reactionTimers.push(t);
  });

  function render() {
    const g = roomClient.roomState?.game;
    if (!g || g.type !== 'blof') {
      onExit();
      return;
    }

    const myId = roomClient.playerId;
    const isHost = g.hostId === myId;
    const myHand = g.myHand || [];
    const leaderId = roomClient.roomState?.leaderboard?.[0]?.id || null;

    // Prune selected cards no longer in hand
    for (const id of [...selectedIds]) {
      if (!myHand.some(c => c.id === id)) selectedIds.delete(id);
    }

    // GAME OVER
    if (g.phase === 'over') {
      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('blof', 'Blöf · Maç Sonu', { showMenu: true })}
          <div class="board-panel panel-stack" style="text-align:center;">
            <h3 style="margin:0; font-family:var(--font-display); font-size:1.85rem; color:var(--sage-lip);">
              ${escapeHtml(g.winnerName || '')} Kazandı
            </h3>
            <p style="margin:0; font-weight:700; color:var(--ink-secondary);">
              Elindeki tüm kartları ilk bitiren kazandı.
            </p>
            <div class="two-col">
              ${isHost ? `<button id="btn-blof-rematch" class="btn btn-sage btn-lg" type="button">Rövanş</button>` : ''}
              <button id="btn-blof-exit" class="btn btn-cream btn-lg" type="button">Odaya Dön</button>
            </div>
          </div>
        </div>
      `;
      bindHeaderActions(container, 'blof', onExit, onExit);
      const rmBtn = container.querySelector('#btn-blof-rematch');
      if (rmBtn) rmBtn.onclick = async () => { sound.playPop(); await roomClient.blofAction({ op: 'rematch' }); };
      const exBtn = container.querySelector('#btn-blof-exit');
      if (exBtn) exBtn.onclick = async () => { sound.playPop(); await roomClient.clearGameState(); onExit(); };
      return;
    }

    const isMyTurn = g.phase === 'playing' && g.activePlayerId === myId;
    const activePlayer = g.seated.find(p => p.id === g.activePlayerId);
    const others = g.seated.filter(p => p.id !== myId);
    const canCallLie = g.phase === 'playing' && g.lastPlay && g.lastPlay.playerId !== myId;
    const canPickRank = isMyTurn && (g.freeRank || !g.currentRank);
    const activeDeclaredRank = g.freeRank ? chosenRank : (g.currentRank || chosenRank);
    const remSec = g.turnDeadlineAt ? Math.max(0, Math.ceil((g.turnDeadlineAt - Date.now()) / 1000)) : null;
    const prevHandScroll = container.querySelector('.blof-hand-wrap')?.scrollLeft || 0;

    container.innerHTML = `
      <div>
        ${renderGameHeader('blof', 'Blöf', { showMenu: true })}

        <div class="pisti-felt-table">
          <div id="blof-react-slot" class="table-react-slot" aria-live="polite"></div>

          <div class="pisti-top-minimal">
            <div style="display:flex; align-items:center; gap:6px;">
              <span class="pisti-turn-indicator ${isMyTurn ? 'my-turn' : ''}">
                ${g.phase === 'reveal' ? 'Kartlar Açıldı' : isMyTurn ? 'Sıra sende' : escapeHtml(activePlayer?.name || '')}
              </span>
              <span id="blof-turn-timer" class="turn-countdown-pill ${remSec !== null && remSec <= 3 ? 'urgent' : ''} ${remSec === null ? 'hidden' : ''}">
                ${remSec !== null ? `${remSec}s` : '10s'}
              </span>
            </div>
            <span class="pisti-turn-indicator">
              ${g.freeRank ? 'Serbest Değer' : (g.currentRank ? `Değer: ${formatRank(g.currentRank)}` : 'İlk Değer')} · Yer: ${g.pileCount}
            </span>
          </div>

          <!-- Other Players & Card Counts -->
          <div class="pisti-opponents-row">
            ${others.map(op => {
              const cnt = g.handCounts?.[op.id] || 0;
              const isLead = leaderId && op.id === leaderId;
              return `
                <div class="pisti-opponent-seat ${op.id === g.activePlayerId ? 'turn-now' : ''}">
                  <span style="display:inline-flex; align-items:center; gap:4px;">
                    ${isLead ? renderBadgeIconSvg('tac', true) : ''}
                    ${escapeHtml(op.name)}
                  </span>
                  <span style="font-size:0.78rem; color:#FCE9B3;">${cnt} kart</span>
                </div>
              `;
            }).join('')}
          </div>

          <!-- Center Pile OR Dramatic Lie Reveal -->
          ${g.phase === 'reveal' && g.revealInfo ? `
            <div class="pisti-bluff-box">
              <div style="font-family:var(--font-display); font-size:1.2rem; color:${g.revealInfo.wasLie ? '#FF9EB2' : '#A8E6CE'};">
                ${g.revealInfo.wasLie ? 'Yalan Çıktı' : 'Doğruymuş'}
              </div>
              <div style="font-size:0.86rem; font-weight:700; color:#FAF6ED;">
                ${escapeHtml(g.revealInfo.accusedName)} (${formatRank(g.revealInfo.declaredRank)} dedi) → ${escapeHtml(g.revealInfo.loserName)} ${g.revealInfo.pileCount} kartı aldı
              </div>
              <div class="blof-reveal-cards">
                ${g.revealInfo.cards.map(c => renderAuthenticCard(c)).join('')}
              </div>
              <button id="btn-blof-continue" class="btn btn-sage btn-block" type="button">Devam Et</button>
            </div>
          ` : `
            <div class="blof-center-pile">
              ${g.pileCount > 0 ? renderCardBack('', String(g.pileCount)) : `<div class="playing-card empty-slot"></div>`}
              <div class="blof-claim-box">
                ${g.lastPlay ? `
                  <div class="blof-claim-title">${escapeHtml(g.lastPlay.playerName)}</div>
                  <div class="blof-claim-sub">${g.lastPlay.count} adet ${formatRank(g.lastPlay.declaredRank)} attı</div>
                ` : `
                  <div class="blof-claim-sub">Yer boş · İlk değer seçilecek</div>
                `}
                ${canCallLie ? `
                  <button id="btn-blof-lie" class="btn btn-berry" style="padding:8px 16px; font-size:0.92rem; margin-top:6px;" type="button">
                    Yalan!
                  </button>
                ` : ''}
              </div>
            </div>
          `}

          ${errorMsg ? `<div class="validation-banner">${escapeHtml(errorMsg)}</div>` : ''}

          <!-- Your Hand (Tap 1 to 4 cards to select) -->
          <div class="blof-hand-wrap">
            <div class="blof-hand-scroll">
              ${myHand.map(card => {
                const isSel = selectedIds.has(card.id);
                return renderAuthenticCard(
                  card,
                  `blof-card ${isMyTurn ? 'playable' : 'disabled-card'} ${isSel ? 'selected-card' : ''}`,
                  `data-blof-card="${escapeHtml(card.id)}" role="button" tabindex="${isMyTurn ? '0' : '-1'}"`
                );
              }).join('')}
            </div>
          </div>

          ${isMyTurn ? `
            ${canPickRank ? `
              <div>
                <div class="naval-grid-label" style="margin-bottom:5px;">Hangi değer diyeceksin?</div>
                <div class="blof-rank-strip">
                  ${RANKS.map(r => `
                    <button type="button" class="blof-rank-btn ${chosenRank === r ? 'active' : ''}" data-brank="${r}">${r}</button>
                  `).join('')}
                </div>
              </div>
            ` : ''}

            <div class="two-col">
              <button id="btn-blof-play" class="btn btn-sage" type="button" ${selectedIds.size === 0 ? 'disabled' : ''}>
                ${selectedIds.size > 0 ? `${selectedIds.size} Kartı "${formatRank(activeDeclaredRank)}" At` : `Kart Seç · ${formatRank(activeDeclaredRank)}`}
              </button>
              ${g.lastPlay ? `<button id="btn-blof-pass" class="btn btn-cream" type="button">Pas</button>` : `<button class="btn btn-cream" type="button" disabled>İlk El</button>`}
            </div>
          ` : ''}

          <div class="quick-react-bar felt-react-bar" style="margin-top:6px;" role="group" aria-label="Hızlı tepkiler">
            ${BLOF_REACTIONS.map(txt => `
              <button type="button" class="quick-react-pill" data-blreact="${escapeHtml(txt)}">${escapeHtml(txt)}</button>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    bindHeaderActions(container, 'blof', onExit, onExit);

    const handWrap = container.querySelector('.blof-hand-wrap');
    if (handWrap && prevHandScroll > 0) {
      handWrap.scrollLeft = prevHandScroll;
    }

    if (isMyTurn) {
      container.querySelectorAll('[data-blof-card]').forEach(el => {
        el.onclick = () => {
          const cid = el.dataset.blofCard;
          sound.playPop();
          if (selectedIds.has(cid)) {
            selectedIds.delete(cid);
            el.classList.remove('selected-card');
          } else if (selectedIds.size < 4) {
            selectedIds.add(cid);
            el.classList.add('selected-card');
          }
          errorMsg = '';
          const playBtnEl = container.querySelector('#btn-blof-play');
          if (playBtnEl) {
            playBtnEl.disabled = selectedIds.size === 0;
            playBtnEl.textContent = selectedIds.size > 0
              ? `${selectedIds.size} Kartı "${formatRank(activeDeclaredRank)}" At`
              : `Kart Seç · ${formatRank(activeDeclaredRank)}`;
          }
        };
      });

      container.querySelectorAll('[data-brank]').forEach(btn => {
        btn.onclick = () => { sound.playPop(); chosenRank = btn.dataset.brank; render(); };
      });

      const playBtn = container.querySelector('#btn-blof-play');
      if (playBtn) {
        playBtn.onclick = async () => {
          if (selectedIds.size === 0) return;
          const res = await roomClient.blofAction({
            op: 'play',
            cardIds: [...selectedIds],
            declaredRank: g.freeRank ? chosenRank : (g.currentRank || chosenRank),
          });
          if (!res.ok) {
            sound.playPass();
            errorMsg = res.error || 'Hamle yapılamadı.';
            render();
          } else {
            selectedIds.clear();
          }
        };
      }

      const passBtn = container.querySelector('#btn-blof-pass');
      if (passBtn) {
        passBtn.onclick = async () => {
          selectedIds.clear();
          await roomClient.blofAction({ op: 'pass' });
        };
      }
    }

    const lieBtn = container.querySelector('#btn-blof-lie');
    if (lieBtn) {
      lieBtn.onclick = async () => {
        selectedIds.clear();
        await roomClient.blofAction({ op: 'callLie' });
      };
    }

    const contBtn = container.querySelector('#btn-blof-continue');
    if (contBtn) {
      contBtn.onclick = async () => {
        sound.playPop();
        await roomClient.blofAction({ op: 'continue' });
      };
    }

    container.querySelectorAll('[data-blreact]').forEach(btn => {
      btn.onclick = () => { sound.playPop(); roomClient.sendReaction(btn.dataset.blreact); };
    });
  }

  render();
  return () => {
    clearInterval(countdownInterval);
    for (const t of reactionTimers) clearTimeout(t);
    unsub();
    unsubReact();
  };
}
