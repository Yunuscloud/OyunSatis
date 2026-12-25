import { sound, burstConfetti } from '../sound.js';
import { roomClient } from '../room-client.js';
import { renderAuthenticCard, renderCardBack } from '../playing-card-svg.js';
import {
  getSavedHandConfig,
  renderHoldingHandSvg,
  renderActionHandSvg,
} from '../characters.js';
import { escapeHtml, renderGameHeader, bindHeaderActions } from '../ui-helpers.js';

const STYLE_KEY = 'masaoyun_pisti_style_v1';
const PISTI_REACTIONS = ['İyi hamle', 'Şans', 'Belliydi', 'Eyvah', 'Tebrikler'];

export function mountPisti(container, onExit) {
  let selectedCardId = null;
  let playStyle = localStorage.getItem(STYLE_KEY) || 'hirsli'; // 'hirsli' (Sert) | 'sakin' (Sakin)
  let lastEventAt = 0;
  let lastDealId = 0;
  let lastRedealId = 0;
  let errorMsg = '';
  let reactionTimers = [];

  // Opening / mid-hand staggered dealing choreography
  let dealSeq = null;
  let dealTimers = [];

  // Realistic hand & card animation state (zero cheesy text overlays)
  let activeFx = null;
  let fxTimers = [];

  function clearFxTimers() {
    for (const t of fxTimers) clearTimeout(t);
    fxTimers = [];
  }

  function clearDealTimers() {
    for (const t of dealTimers) clearTimeout(t);
    dealTimers = [];
  }

  function runOpeningDealSequence() {
    clearDealTimers();
    dealSeq = { mode: 'opening', floorClosed: 0, floorOpen: false, handShown: 0, oppShown: 0 };
    render();

    [1, 2, 3].forEach((n, idx) => {
      dealTimers.push(setTimeout(() => {
        if (!dealSeq) return;
        dealSeq.floorClosed = n;
        sound.playCardDealTick(idx);
        render();
      }, 140 + idx * 165));
    });

    dealTimers.push(setTimeout(() => {
      if (!dealSeq) return;
      dealSeq.floorOpen = true;
      sound.playCardSlam();
      render();
    }, 740));

    [1, 2, 3, 4].forEach((n, idx) => {
      dealTimers.push(setTimeout(() => {
        if (!dealSeq) return;
        dealSeq.handShown = n;
        dealSeq.oppShown = n;
        sound.playCardDealTick(idx + 1);
        render();
      }, 1020 + idx * 155));
    });

    dealTimers.push(setTimeout(() => {
      dealSeq = null;
      render();
    }, 1720));
  }

  function runRedealSequence(delayMs = 520) {
    clearDealTimers();
    dealSeq = { mode: 'redeal', floorClosed: 3, floorOpen: true, handShown: 0, oppShown: 0 };
    render();

    [1, 2, 3, 4].forEach((n, idx) => {
      dealTimers.push(setTimeout(() => {
        if (!dealSeq) return;
        dealSeq.handShown = n;
        dealSeq.oppShown = n;
        sound.playCardDealTick(idx + 1);
        render();
      }, delayMs + idx * 155));
    });

    dealTimers.push(setTimeout(() => {
      dealSeq = null;
      render();
    }, delayMs + 740));
  }

  function triggerEventFx(ev, myId) {
    clearFxTimers();
    if (!ev) return;

    const fromMe = ev.byId === myId;
    const isHard = ev.style !== 'sakin';

    if (ev.type === 'pisti' || ev.type === 'doublePisti') {
      sound.playHeavySlam();
      activeFx = { kind: 'pistiFlip', event: ev, stage: 'facedown', fromMe };
      render();

      const t1 = setTimeout(() => {
        if (!activeFx || activeFx.event.at !== ev.at) return;
        activeFx.stage = 'flipped';
        sound.playPistiFlipReveal();
        burstConfetti();
        render();
      }, 640);

      const t2 = setTimeout(() => {
        if (activeFx && activeFx.event.at === ev.at) {
          activeFx = null;
          render();
        }
      }, 2250);

      fxTimers.push(t1, t2);
      return;
    }

    if (ev.type === 'jokerSweep') {
      sound.playJokerSweep();
      activeFx = { kind: 'jokerSweep', event: ev, fromMe };
      render();
      fxTimers.push(setTimeout(() => {
        if (activeFx && activeFx.event.at === ev.at) {
          activeFx = null;
          render();
        }
      }, 1320));
      return;
    }

    if (ev.type === 'play' || ev.type === 'capture') {
      if (isHard) {
        // Sound plays at the slam impact moment (~240ms after hand raises!)
        fxTimers.push(setTimeout(() => sound.playCardSlam(), 220));
        if (ev.type === 'capture') {
          fxTimers.push(setTimeout(() => sound.playFlip(), 420));
        }
        activeFx = { kind: 'slam', event: ev, fromMe };
        render();
        fxTimers.push(setTimeout(() => {
          if (activeFx && activeFx.event.at === ev.at) {
            activeFx = null;
            render();
          }
        }, 580));
      } else {
        sound.playFlip();
        activeFx = { kind: 'calm', event: ev, fromMe };
        render();
        fxTimers.push(setTimeout(() => {
          if (activeFx && activeFx.event.at === ev.at) {
            activeFx = null;
            render();
          }
        }, 400));
      }
      return;
    }

    if (ev.type === 'bluffDeclared') {
      sound.playHeavySlam();
      return;
    }

    if (ev.type === 'bluffCaught') {
      sound.playDramaticReveal();
      burstConfetti();
    }
  }

  function handleIncomingRoom(room) {
    if (!room.game || room.game.type !== 'pisti') {
      onExit();
      return;
    }
    const g = room.game;

    if (g.dealId && g.dealId !== lastDealId) {
      lastDealId = g.dealId;
      lastRedealId = g.redealId || 0;
      if (g.lastEvent?.at) lastEventAt = g.lastEvent.at;
      runOpeningDealSequence();
      return;
    }

    const ev = g.lastEvent;
    const isNewEvent = Boolean(ev && ev.at && ev.at !== lastEventAt);
    const isNewRedeal = Boolean(g.redealId && g.redealId !== lastRedealId);

    if (isNewEvent) {
      lastEventAt = ev.at;
      triggerEventFx(ev, roomClient.playerId);
    }

    if (isNewRedeal) {
      lastRedealId = g.redealId;
      const waitMs = ev && (ev.type === 'pisti' || ev.type === 'doublePisti')
        ? 2350
        : ev && ev.type === 'jokerSweep'
          ? 1380
          : 600;
      runRedealSequence(waitMs);
      return;
    }

    if (!isNewEvent) {
      render();
    }
  }

  const unsub = roomClient.subscribe(handleIncomingRoom);
  const unsubReact = roomClient.subscribeReactions((reaction) => {
    const slot = container.querySelector('#pisti-reaction-toast-slot');
    if (!slot) return;
    if (reaction.playerId !== roomClient.playerId) sound.playPop();
    const isMine = reaction.playerId === roomClient.playerId;
    const bubble = document.createElement('div');
    bubble.className = `table-react-bubble ${isMine ? 'from-me' : 'from-opp'}`;
    bubble.innerHTML = `<span class="react-sender">${escapeHtml(reaction.name)}</span> ${escapeHtml(reaction.text)}`;
    slot.innerHTML = '';
    slot.appendChild(bubble);
    const t = setTimeout(() => {
      if (bubble.parentNode === slot) bubble.remove();
    }, 2400);
    reactionTimers.push(t);
  });

  async function playCard(cardId, asBluff = false) {
    errorMsg = '';
    const res = await roomClient.pistiAction({
      op: 'play',
      cardId,
      asBluff,
      playStyle,
    });
    if (!res.ok) {
      sound.playPass();
      errorMsg = res.error || 'Hamle yapılamadı.';
      render();
      return;
    }
    selectedCardId = null;
  }

  async function decideBluff(decision) {
    errorMsg = '';
    const res = await roomClient.pistiAction({ op: 'bluffDecision', decision });
    if (!res.ok) {
      sound.playPass();
      errorMsg = res.error || 'Karar gönderilemedi.';
      render();
    }
  }

  function renderFxOverlay() {
    if (!activeFx) return '';
    const ev = activeFx.event;
    const actorHand = ev.byHand || getSavedHandConfig();

    // 1. Face-Down Slam -> 3D Flip Pişti Reveal (clean, zero emojis)
    if (activeFx.kind === 'pistiFlip') {
      const isDouble = ev.type === 'doublePisti';
      const isFlipped = activeFx.stage === 'flipped';
      return `
        <div class="pisti-flip-overlay">
          ${!isFlipped ? `<div class="slam-shockwave"></div>` : ''}
          <div class="pisti-flip-pair">
            ${ev.prevTopCard ? renderAuthenticCard(ev.prevTopCard) : ''}
            <div class="flip-card-3d ${isFlipped ? 'flipped' : ''}">
              <div class="flip-face back">
                ${renderCardBack()}
              </div>
              <div class="flip-face front">
                ${renderAuthenticCard(ev.card)}
              </div>
            </div>
          </div>
          ${isFlipped ? `
            <div class="pisti-clean-badge">
              ${isDouble ? 'JOKER İLE PİŞTİ · +20' : 'PİŞTİ · +10'}
            </div>
          ` : ''}
        </div>
      `;
    }

    // 2. Realistic Vale (Joker) Sliding Under Center Pile & Dragging Home
    if (activeFx.kind === 'jokerSweep') {
      const dirClass = activeFx.fromMe ? 'pull-to-me' : 'pull-to-opp';
      return `
        <div class="pisti-fx-layer">
          <div class="vale-under-stage">
            <div class="vale-pull-group ${dirClass}">
              <div class="vale-inserted-under">
                ${renderAuthenticCard(ev.card)}
              </div>
              ${renderActionHandSvg(actorHand, 'vale-pull-hand')}
              <div class="vale-top-pile">
                ${ev.prevTopCard ? renderAuthenticCard(ev.prevTopCard) : renderCardBack()}
              </div>
            </div>
          </div>
        </div>
      `;
    }

    // 3. Hand Raises Up & Slams Card Flat onto Felt (No cartoon text!)
    if (activeFx.kind === 'slam') {
      return `
        <div class="pisti-fx-layer">
          <div class="slam-shockwave"></div>
          <div class="fp-slam-actor ${activeFx.fromMe ? 'from-me' : 'from-opp'}">
            ${renderAuthenticCard(ev.card)}
            ${renderActionHandSvg(actorHand, 'fp-slam-hand')}
          </div>
        </div>
      `;
    }

    return '';
  }

  function render() {
    const g = roomClient.roomState?.game;
    if (!g || g.type !== 'pisti') {
      onExit();
      return;
    }

    const myId = roomClient.playerId;
    const meSeat = g.seated.find(p => p.id === myId);
    const myHandCfg = meSeat?.handConfig || getSavedHandConfig();
    const isHost = g.hostId === myId;
    const myHand = g.myHand || [];
    const isDealing = Boolean(dealSeq);
    const isMyTurn = !isDealing && g.phase === 'playing' && g.activePlayerId === myId;
    const visibleMyHand = dealSeq ? myHand.slice(0, dealSeq.handShown) : myHand;
    const canBluffNow = isMyTurn && g.bluffEnabled && g.tableCount === 1;
    const activePlayer = g.seated.find(p => p.id === g.activePlayerId);
    const others = g.seated.filter(p => p.id !== myId);

    if (selectedCardId && !myHand.some(c => c.id === selectedCardId)) {
      selectedCardId = null;
    }

    // HAND SUMMARY OR MATCH OVER
    if ((g.phase === 'handSummary' || g.phase === 'matchOver') && !activeFx) {
      const isOver = g.phase === 'matchOver';
      const b = g.handBreakdown || [];
      const winName = isOver && g.winnerSide !== null ? g.sides[g.winnerSide]?.name : '';

      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('pisti', isOver ? 'Pişti · Maç Sonu' : `Pişti · ${g.handNumber}. El`, { showMenu: true })}

          <div class="board-panel panel-stack" style="text-align:center;">
            <h3 style="margin:0; font-family:var(--font-display); font-size:1.75rem; color:var(--sage-lip);">
              ${isOver ? `${escapeHtml(winName)} Kazandı` : `${g.handNumber}. El Sonu`}
            </h3>
            <p style="margin:0; font-weight:700; color:var(--ink-secondary);">
              Hedef: ${g.targetScore} Puan
            </p>

            <div class="pisti-breakdown-grid">
              ${g.sides.map((side, i) => {
                const det = b[i] || {};
                return `
                  <div class="pisti-breakdown-card">
                    <div style="font-family:var(--font-display); font-size:1.05rem; margin-bottom:4px; color:var(--ink-primary);">
                      ${escapeHtml(side.name)}
                    </div>
                    <div style="font-family:var(--font-display); font-size:1.55rem; color:var(--coral-lip); margin-bottom:6px;">
                      ${side.score}
                    </div>
                    <div style="color:var(--ink-secondary); line-height:1.5;">
                      Bu El: <strong>+${det.total || 0}</strong><br/>
                      Kart: ${det.cardCount || 0} ${det.majority ? '(+3)' : ''}<br/>
                      Pişti: +${det.pistiBonus || 0}<br/>
                      As (+${det.aces || 0}) · Joker (+${det.jacks || 0})<br/>
                      2♣: +${det.club2 || 0} · 10♦: +${det.diamond10 || 0}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>

            ${isOver ? `
              <div class="two-col">
                ${isHost ? `<button id="btn-pisti-rematch" class="btn btn-sage btn-lg" type="button">Rövanş</button>` : ''}
                <button id="btn-pisti-exit-room" class="btn btn-cream btn-lg" type="button">Odaya Dön</button>
              </div>
            ` : isHost ? `
              <button id="btn-pisti-nexthand" class="btn btn-sage btn-lg btn-block" type="button">
                ${g.handNumber + 1}. Eli Dağıt
              </button>
            ` : `
              <p style="margin:0; font-weight:700; color:var(--ink-muted);">Yeni el dağıtılıyor...</p>
            `}
          </div>
        </div>
      `;

      bindHeaderActions(container, 'pisti', onExit, onExit);
      const nextHandBtn = container.querySelector('#btn-pisti-nexthand');
      if (nextHandBtn) nextHandBtn.onclick = async () => { sound.playFlip(); await roomClient.pistiAction({ op: 'nextHand' }); };
      const rematchBtn = container.querySelector('#btn-pisti-rematch');
      if (rematchBtn) rematchBtn.onclick = async () => { sound.playPop(); await roomClient.pistiAction({ op: 'rematch' }); };
      const exitBtn = container.querySelector('#btn-pisti-exit-room');
      if (exitBtn) exitBtn.onclick = async () => { sound.playPop(); await roomClient.clearGameState(); onExit(); };
      return;
    }

    // LIVE FELT TABLE — Clean, Restrained, Adult Tabletop UI
    const activeSideIdx = activePlayer ? activePlayer.teamIdx : -1;
    const tableShakeClass = activeFx?.kind === 'pistiFlip' && activeFx.stage === 'facedown'
      ? 'table-heavy-shake'
      : activeFx?.kind === 'slam'
        ? 'table-impact-shake'
        : '';
    const topCardAnimClass = activeFx?.kind === 'calm' ? 'card-calm-glide' : '';

    container.innerHTML = `
      <div>
        ${renderGameHeader('pisti', `Pişti · ${g.isTeamMode ? 'Eşli' : '2 Kişi'}`, { showMenu: true })}

        <div class="pisti-felt-table ${tableShakeClass}">
          ${renderFxOverlay()}
          <div id="pisti-reaction-toast-slot" class="table-react-slot" aria-live="polite"></div>

          <!-- Minimal Top Bar: Turn indicator + Clean Sakin / Sert toggle -->
          <div class="pisti-top-minimal">
            <span class="pisti-turn-indicator ${isMyTurn ? 'my-turn' : ''}">
              ${isDealing ? 'Dağıtılıyor' : isMyTurn ? 'Sıra sende' : escapeHtml(activePlayer?.name || '')}
            </span>

            <div class="minimal-seg" role="group" aria-label="Atış tarzı">
              <button type="button" id="btn-style-sakin" class="${playStyle === 'sakin' ? 'active' : ''}">Sakin</button>
              <button type="button" id="btn-style-hirsli" class="${playStyle === 'hirsli' ? 'active' : ''}">Sert</button>
            </div>
          </div>

          <!-- Scoreboard -->
          <div class="pisti-scoreboard">
            <div class="pisti-score-box ${activeSideIdx === 0 ? 'active-side' : ''}">
              <span class="pisti-score-name">${escapeHtml(g.sides[0].name)}</span>
              <span class="pisti-score-val">${g.sides[0].score} <small style="font-size:0.74rem; opacity:0.78;">/ ${g.targetScore}</small></span>
              <span style="font-size:0.72rem; opacity:0.82;">${g.capturedCounts[0]} kart${g.pistiCount[0] ? ` · ${g.pistiCount[0]} pişti` : ''}</span>
            </div>

            <div class="pisti-meta-pill">
              ${g.handNumber}. El<br/>
              ${g.bluffEnabled ? 'Blöflü' : 'Klasik'}
            </div>

            <div class="pisti-score-box ${activeSideIdx === 1 ? 'active-side' : ''}">
              <span class="pisti-score-name">${escapeHtml(g.sides[1].name)}</span>
              <span class="pisti-score-val">${g.sides[1].score} <small style="font-size:0.74rem; opacity:0.78;">/ ${g.targetScore}</small></span>
              <span style="font-size:0.72rem; opacity:0.82;">${g.capturedCounts[1]} kart${g.pistiCount[1] ? ` · ${g.pistiCount[1]} pişti` : ''}</span>
            </div>
          </div>

          <!-- Opponents & Their Card Counts -->
          <div class="pisti-opponents-row">
            ${others.map(op => {
              const rawCnt = g.handCounts?.[op.id] || 0;
              const cnt = dealSeq ? Math.min(rawCnt, dealSeq.oppShown) : rawCnt;
              return `
                <div class="pisti-opponent-seat ${op.id === g.activePlayerId ? 'turn-now' : ''}">
                  <span>${escapeHtml(op.name)}</span>
                  <span class="mini-backs" aria-label="${cnt} kart">
                    ${Array.from({ length: cnt }, (_, idx) => `<span class="mini-card-back ${dealSeq && idx === cnt - 1 ? 'deal-mini-pop' : ''}"></span>`).join('')}
                  </span>
                </div>
              `;
            }).join('')}
          </div>

          <!-- Center Deck + Authentic Table Pile -->
          <div class="pisti-center-area">
            <div class="pisti-deck-stack">
              <div style="transform:scale(0.8); transform-origin:center;">
                ${renderCardBack('', String(g.deckRemaining))}
              </div>
              <span class="pisti-stack-label">Deste (${g.deckRemaining})</span>
            </div>

            <div class="pisti-table-stack">
              ${dealSeq && dealSeq.mode === 'opening' ? `
                <div style="position:relative; width:86px; height:124px;">
                  ${dealSeq.floorClosed >= 1 ? renderCardBack('deal-floor-card deal-floor-1') : ''}
                  ${dealSeq.floorClosed >= 2 ? renderCardBack('deal-floor-card deal-floor-2') : ''}
                  ${dealSeq.floorClosed >= 3 ? renderCardBack('deal-floor-card deal-floor-3') : ''}
                  ${dealSeq.floorOpen ? renderAuthenticCard(g.topCard, 'deal-floor-top-tak') : (dealSeq.floorClosed === 0 ? `<div class="playing-card empty-slot"></div>` : '')}
                </div>
                <span class="pisti-stack-label">Yer (${dealSeq.floorClosed + (dealSeq.floorOpen ? 1 : 0)})</span>
              ` : g.phase === 'bluffChallenge' && g.pendingBluff ? `
                <div style="display:flex; align-items:center; gap:8px;">
                  ${renderAuthenticCard(g.pendingBluff.tableCard)}
                  ${renderCardBack()}
                </div>
                <span class="pisti-stack-label">Kapalı Pişti</span>
              ` : `
                <div style="position:relative;">
                  ${g.hiddenUnderCount > 0 ? renderCardBack('deal-floor-card deal-floor-1') : ''}
                  <div style="position:relative; z-index:2;">
                    ${renderAuthenticCard(g.topCard, topCardAnimClass)}
                  </div>
                </div>
                <span class="pisti-stack-label">Yer (${g.tableCount})</span>
              `}
            </div>
          </div>

          <!-- Bluff Decision Box (only when Blöf mode is enabled & active) -->
          ${g.phase === 'bluffChallenge' && g.pendingBluff ? `
            <div class="pisti-bluff-box">
              ${g.pendingBluff.challengerId === myId ? `
                <div style="font-family:var(--font-display); font-size:1.1rem; color:#FCE9B3;">
                  ${escapeHtml(g.pendingBluff.declarerName)} kapalı Pişti attı
                </div>
                <div class="two-col">
                  <button id="btn-bluff-accept" class="btn btn-sage" type="button">İnan</button>
                  <button id="btn-bluff-open" class="btn btn-berry" type="button">Aç</button>
                </div>
              ` : `
                <div style="font-weight:700; font-size:0.9rem; color:#FCE9B3;">
                  ${escapeHtml(g.pendingBluff.challengerName)} karar veriyor...
                </div>
              `}
            </div>
          ` : ''}

          ${errorMsg ? `<div class="validation-banner">${escapeHtml(errorMsg)}</div>` : ''}

          <!-- First-Person Hands Holding Your Authentic Fanned Cards -->
          <div class="pisti-fp-hand-stage">
            ${renderHoldingHandSvg(myHandCfg, 'back')}

            <div class="fp-fanned-cards">
              ${visibleMyHand.map((card, idx) => {
                const isSelected = selectedCardId === card.id;
                const isJustDealt = Boolean(dealSeq && idx === visibleMyHand.length - 1);
                return renderAuthenticCard(
                  card,
                  `fan-${idx} ${isMyTurn ? 'playable' : 'disabled-card'} ${isSelected ? 'selected-card' : ''} ${isJustDealt ? 'deal-hand-fly' : ''}`,
                  `data-card-id="${escapeHtml(card.id)}" role="button" tabindex="${isMyTurn ? '0' : '-1'}"`
                );
              }).join('')}
            </div>

            ${visibleMyHand.length > 0 ? renderHoldingHandSvg(myHandCfg, 'thumb') : ''}
            ${!activeFx ? renderActionHandSvg(myHandCfg, `fp-resting-right-hand ${isMyTurn ? 'ready-turn' : ''}`) : ''}
          </div>

          ${isMyTurn && canBluffNow && selectedCardId ? `
            <div class="two-col">
              <button id="btn-play-normal" class="btn btn-sage" type="button">At</button>
              <button id="btn-play-bluff" class="btn btn-berry" type="button">Blöf At</button>
            </div>
          ` : ''}

          <div class="quick-react-bar felt-react-bar" role="group" aria-label="Hızlı tepkiler">
            ${PISTI_REACTIONS.map(txt => `
              <button type="button" class="quick-react-pill" data-react="${escapeHtml(txt)}">${escapeHtml(txt)}</button>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    bindHeaderActions(container, 'pisti', onExit, onExit);

    const btnSakin = container.querySelector('#btn-style-sakin');
    const btnHirsli = container.querySelector('#btn-style-hirsli');
    if (btnSakin) {
      btnSakin.onclick = () => {
        sound.playPop();
        playStyle = 'sakin';
        localStorage.setItem(STYLE_KEY, playStyle);
        render();
      };
    }
    if (btnHirsli) {
      btnHirsli.onclick = () => {
        sound.playCardSlam();
        playStyle = 'hirsli';
        localStorage.setItem(STYLE_KEY, playStyle);
        render();
      };
    }

    if (isMyTurn) {
      container.querySelectorAll('[data-card-id]').forEach(el => {
        el.onclick = () => {
          const cid = el.dataset.cardId;
          if (canBluffNow) {
            sound.playPop();
            selectedCardId = selectedCardId === cid ? null : cid;
            render();
          } else {
            playCard(cid, false);
          }
        };
      });

      const normalBtn = container.querySelector('#btn-play-normal');
      if (normalBtn) normalBtn.onclick = () => playCard(selectedCardId, false);
      const bluffBtn = container.querySelector('#btn-play-bluff');
      if (bluffBtn) bluffBtn.onclick = () => playCard(selectedCardId, true);
    }

    const acceptBtn = container.querySelector('#btn-bluff-accept');
    if (acceptBtn) acceptBtn.onclick = () => decideBluff('accept');
    const openBtn = container.querySelector('#btn-bluff-open');
    if (openBtn) openBtn.onclick = () => decideBluff('challenge');

    container.querySelectorAll('[data-react]').forEach(btn => {
      btn.onclick = () => {
        sound.playPop();
        roomClient.sendReaction(btn.dataset.react);
      };
    });
  }

  if (roomClient.roomState?.game?.type === 'pisti') {
    handleIncomingRoom(roomClient.roomState);
  } else {
    render();
  }

  return () => {
    clearFxTimers();
    clearDealTimers();
    for (const t of reactionTimers) clearTimeout(t);
    unsub();
    unsubReact();
  };
}
