import { sound, burstConfetti } from '../sound.js';
import { roomClient } from '../room-client.js';
import { renderAuthenticCard, renderCardBack } from '../playing-card-svg.js';
import {
  getSavedHandConfig,
  renderHoldingHandSvg,
  renderActionHandSvg,
  renderRingHandSvg,
  renderFistHandSvg,
  renderSaluteHandSvg,
  renderTauntPointHandSvg,
  renderKissBackHandSvg,
} from '../characters.js?v=21';
import { escapeHtml, renderGameHeader, bindHeaderActions } from '../ui-helpers.js';

const STYLE_KEY = 'masaoyun_pisti_style_v1';
const PISTI_REACTIONS = [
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
const PISTI_EMOJIS = ['😏', '🔥', '☕', '😎', '🫣', '👏', '😂', '💀'];

export function mountPisti(container, onExit) {
  let selectedCardId = null;
  let playStyle = localStorage.getItem(STYLE_KEY) || 'hirsli';
  let lastEventAt = 0;
  let lastDealId = 0;
  let lastRedealId = 0;
  let lastSummaryKey = '';
  let errorMsg = '';
  let chatOpen = false;
  let reactionTimers = [];
  let lastTickSec = -1;

  // Opening / mid-hand staggered dealing choreography
  let dealSeq = null;
  let dealTimers = [];

  // Realistic hand & card animation state
  let activeFx = null;
  let fxTimers = [];

  // Live 10-second turn countdown ticker
  let countdownInterval = setInterval(() => {
    const g = roomClient.roomState?.game;
    const pill = container.querySelector('#pisti-turn-timer');
    if (!g || g.type !== 'pisti' || !pill) return;
    if (!g.turnDeadlineAt || (g.phase !== 'playing' && g.phase !== 'bluffChallenge') || dealSeq) {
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

  const PISTI_FX_KINDS = new Set([
    'partnerRingSlap',
    'partnerHighFive',
    'elOpturme',
    'gelGel',
    'muhurBasma',
    'tableKnockSweep',
    'twoFingerSalute',
    'pistiFlip',
  ]);

  // Persistent fixed viewport portal for animations — NEVER wiped by table render()
  // and NEVER clipped by overflow:hidden or mobile GPU transform bugs!
  const fxPortal = document.createElement('div');
  fxPortal.id = 'pisti-fx-portal';
  fxPortal.className = 'pisti-fx-portal';
  fxPortal.setAttribute('aria-live', 'polite');
  document.body.appendChild(fxPortal);

  function renderFxPortal() {
    if (!activeFx) {
      if (fxPortal.innerHTML !== '') fxPortal.innerHTML = '';
      fxPortal.classList.remove('active', 'spotlight-mode');
      return;
    }
    const isSpotlight = PISTI_FX_KINDS.has(activeFx.kind);
    fxPortal.classList.add('active');
    fxPortal.classList.toggle('spotlight-mode', isSpotlight);
    fxPortal.innerHTML = renderFxOverlay();
  }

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
    if (!ev) return;

    const isIncomingPisti = ev.type === 'pisti' || ev.type === 'doublePisti';
    // Never let a routine card play/capture cancel an active Pişti celebration!
    if (activeFx && PISTI_FX_KINDS.has(activeFx.kind) && !isIncomingPisti) {
      return;
    }

    clearFxTimers();

    const fromMe = ev.byId === myId;
    const isHard = ev.style !== 'sakin';

    if (isIncomingPisti) {
      const anim = ev.pistiAnim || 'pistiFlip';

      // TEAM PİŞTİ #1: Clear 3-Beat OK-Ring Slap (~2.85s)
      if (anim === 'partnerRingSlap') {
        sound.playFlip();
        activeFx = { kind: 'partnerRingSlap', event: ev, stage: 'reach', fromMe };
        renderFxPortal();

        const t1 = setTimeout(() => {
          if (!activeFx || activeFx.event.at !== ev.at) return;
          activeFx.stage = 'ring';
          sound.playPop();
          renderFxPortal();
        }, 650);

        const t2 = setTimeout(() => {
          if (!activeFx || activeFx.event.at !== ev.at) return;
          activeFx.stage = 'slap';
          sound.playPalmSlap();
          burstConfetti();
          renderFxPortal();
          triggerTableShake('heavy');
        }, 1400);

        const t3 = setTimeout(() => {
          if (activeFx && activeFx.event.at === ev.at) {
            activeFx = null;
            renderFxPortal();
            render();
          }
        }, 2850);

        fxTimers.push(t1, t2, t3);
        return;
      }

      // TEAM PİŞTİ #2: Partner High-Five Clap (~2.2s)
      if (anim === 'partnerHighFive') {
        sound.playFlip();
        activeFx = { kind: 'partnerHighFive', event: ev, stage: 'reach', fromMe };
        renderFxPortal();

        const t1 = setTimeout(() => {
          if (!activeFx || activeFx.event.at !== ev.at) return;
          activeFx.stage = 'clap';
          sound.playPalmSlap();
          burstConfetti();
          renderFxPortal();
          triggerTableShake('heavy');
        }, 650);

        const t2 = setTimeout(() => {
          if (activeFx && activeFx.event.at === ev.at) {
            activeFx = null;
            renderFxPortal();
            render();
          }
        }, 2200);

        fxTimers.push(t1, t2);
        return;
      }

      // EL ÖPTÜRME (Ağalık Hareketi — ~2.25s)
      if (anim === 'elOpturme') {
        sound.playFlip();
        activeFx = { kind: 'elOpturme', event: ev, stage: 'extend', fromMe };
        renderFxPortal();

        const t1 = setTimeout(() => {
          if (!activeFx || activeFx.event.at !== ev.at) return;
          activeFx.stage = 'present';
          sound.playPistiFlipReveal();
          burstConfetti();
          renderFxPortal();
        }, 650);

        const t2 = setTimeout(() => {
          if (activeFx && activeFx.event.at === ev.at) {
            activeFx = null;
            renderFxPortal();
            render();
          }
        }, 2250);

        fxTimers.push(t1, t2);
        return;
      }

      // GEL GEL (Kışkırtıcı Parmak — ~2.3s)
      if (anim === 'gelGel' || anim === 'provocativeChallenge') {
        sound.playFlip();
        activeFx = { kind: 'gelGel', event: ev, stage: 'raise', fromMe };
        renderFxPortal();

        const t1 = setTimeout(() => {
          if (!activeFx || activeFx.event.at !== ev.at) return;
          activeFx.stage = 'beckon';
          sound.playTableDoubleKnock();
          burstConfetti();
          renderFxPortal();
        }, 550);

        const t2 = setTimeout(() => {
          if (activeFx && activeFx.event.at === ev.at) {
            activeFx = null;
            renderFxPortal();
            render();
          }
        }, 2300);

        fxTimers.push(t1, t2);
        return;
      }

      // MÜHÜR BASMA (Hover -> Ağır Mühür — ~2.15s)
      if (anim === 'muhurBasma') {
        sound.playFlip();
        activeFx = { kind: 'muhurBasma', event: ev, stage: 'hover', fromMe };
        renderFxPortal();

        const t1 = setTimeout(() => {
          if (!activeFx || activeFx.event.at !== ev.at) return;
          activeFx.stage = 'stamp';
          sound.playHeavySlam();
          burstConfetti();
          renderFxPortal();
          triggerTableShake('heavy');
        }, 650);

        const t2 = setTimeout(() => {
          if (activeFx && activeFx.event.at === ev.at) {
            activeFx = null;
            renderFxPortal();
            render();
          }
        }, 2150);

        fxTimers.push(t1, t2);
        return;
      }

      // 2-PLAYER PİŞTİ: Masaya Tık-Tık (~2.2s)
      if (anim === 'tableKnockSweep') {
        sound.playHeavySlam();
        activeFx = { kind: 'tableKnockSweep', event: ev, stage: 'knock', fromMe };
        renderFxPortal();

        const t1 = setTimeout(() => {
          if (!activeFx || activeFx.event.at !== ev.at) return;
          sound.playTableDoubleKnock();
          burstConfetti();
        }, 420);

        const t2 = setTimeout(() => {
          if (activeFx && activeFx.event.at === ev.at) {
            activeFx = null;
            renderFxPortal();
            render();
          }
        }, 2200);

        fxTimers.push(t1, t2);
        return;
      }

      // 2-PLAYER PİŞTİ: İki Parmak Selam (~2.2s)
      if (anim === 'twoFingerSalute') {
        sound.playHeavySlam();
        activeFx = { kind: 'twoFingerSalute', event: ev, stage: 'salute', fromMe };
        renderFxPortal();

        const t1 = setTimeout(() => {
          if (!activeFx || activeFx.event.at !== ev.at) return;
          sound.playPistiFlipReveal();
          burstConfetti();
        }, 450);

        const t2 = setTimeout(() => {
          if (activeFx && activeFx.event.at === ev.at) {
            activeFx = null;
            renderFxPortal();
            render();
          }
        }, 2200);

        fxTimers.push(t1, t2);
        return;
      }

      // DEFAULT PİŞTİ: Ters Vur & 3D Çevir (~2.25s)
      sound.playHeavySlam();
      activeFx = { kind: 'pistiFlip', event: ev, stage: 'facedown', fromMe };
      renderFxPortal();
      triggerTableShake('heavy');

      const t1 = setTimeout(() => {
        if (!activeFx || activeFx.event.at !== ev.at) return;
        activeFx.stage = 'flipped';
        sound.playPistiFlipReveal();
        burstConfetti();
        renderFxPortal();
      }, 700);

      const t2 = setTimeout(() => {
        if (activeFx && activeFx.event.at === ev.at) {
          activeFx = null;
          renderFxPortal();
          render();
        }
      }, 2250);

      fxTimers.push(t1, t2);
      return;
    }

    if (ev.type === 'jokerSweep') {
      sound.playJokerSweep();
      activeFx = { kind: 'jokerSweep', event: ev, fromMe };
      renderFxPortal();
      fxTimers.push(setTimeout(() => {
        if (activeFx && activeFx.event.at === ev.at) {
          activeFx = null;
          renderFxPortal();
          render();
        }
      }, 1250));
      return;
    }

    if (ev.type === 'play' || ev.type === 'capture') {
      if (isHard) {
        fxTimers.push(setTimeout(() => sound.playCardSlam(), 200));
        if (ev.type === 'capture') {
          fxTimers.push(setTimeout(() => sound.playFlip(), 380));
        }
        activeFx = { kind: 'slam', event: ev, fromMe };
        renderFxPortal();
        triggerTableShake('impact');
        fxTimers.push(setTimeout(() => {
          if (activeFx && activeFx.event.at === ev.at) {
            activeFx = null;
            renderFxPortal();
            render();
          }
        }, 560));
      } else {
        sound.playFlip();
        activeFx = { kind: 'calm', event: ev, fromMe };
        fxTimers.push(setTimeout(() => {
          if (activeFx && activeFx.event.at === ev.at) {
            activeFx = null;
            render();
          }
        }, 380));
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

  function triggerTableShake(level) {
    const tbl = container.querySelector('.pisti-felt-table');
    if (!tbl) return;
    const cls = level === 'heavy' ? 'table-heavy-shake' : 'table-impact-shake';
    tbl.classList.remove('table-heavy-shake', 'table-impact-shake');
    void tbl.offsetWidth;
    tbl.classList.add(cls);
  }

  function handleIncomingRoom(room) {
    if (!room.game || room.game.type !== 'pisti') {
      onExit();
      return;
    }
    const g = room.game;
    lastTickSec = -1;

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
        ? 2950
        : ev && ev.type === 'jokerSweep'
          ? 1300
          : 600;
      runRedealSequence(waitMs);
      return;
    }

    render();
  }

  const unsub = roomClient.subscribe(handleIncomingRoom);
  const unsubReact = roomClient.subscribeReactions((reaction) => {
    const slot = container.querySelector('#pisti-reaction-toast-slot');
    if (!slot) return;
    if (reaction.playerId !== roomClient.playerId) sound.playPop();
    const isMine = reaction.playerId === roomClient.playerId;
    const isEmoji = PISTI_EMOJIS.includes(reaction.text);
    const bubble = document.createElement('div');
    bubble.className = `table-react-bubble ${isMine ? 'from-me' : 'from-opp'} ${isEmoji ? 'is-emoji-react' : ''}`;
    bubble.innerHTML = isEmoji
      ? `<span class="react-sender">${escapeHtml(reaction.name)}</span> <span class="react-emoji-anim">${escapeHtml(reaction.text)}</span>`
      : `<span class="react-sender">${escapeHtml(reaction.name)}</span> ${escapeHtml(reaction.text)}`;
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
    const partnerHand = ev.partnerHand || getSavedHandConfig();
    const isDouble = ev.type === 'doublePisti';
    const badgeLabel = isDouble ? 'JOKER İLE PİŞTİ · +20' : 'PİŞTİ · +10';

    // TEAM ANIMATION #1: 3-Beat Slow Choreography with clear top title
    if (activeFx.kind === 'partnerRingSlap') {
      const stage = activeFx.stage;
      const isSlapped = stage === 'slap';
      const showRing = stage === 'ring' || isSlapped;
      const pName = escapeHtml(ev.partnerName || 'Eşin');
      const topTitle = stage === 'reach'
        ? `${pName} elini uzatıyor`
        : stage === 'ring'
          ? `${pName} halka uzattı`
          : 'Hedefe oturdu';
      return `
        <div class="pisti-flip-overlay spotlight-fx team-pisti-stage">
          <div class="pisti-fx-title">${topTitle}</div>
          <div class="ring-slap-arena stage-${stage}">
            ${!showRing
              ? renderActionHandSvg(partnerHand, 'ring-reach-open-hand')
              : renderRingHandSvg(partnerHand, `ring-target-hand ${isSlapped ? 'recoil' : 'formed'}`)
            }
            ${isSlapped ? `<div class="slam-shockwave ring-hit-wave"></div>` : ''}
            <div class="ring-slap-cards ${isSlapped ? 'impact' : ''}">
              ${ev.prevTopCard ? renderAuthenticCard(ev.prevTopCard, 'mini-fx-card') : ''}
              ${ev.card ? renderAuthenticCard(ev.card, 'mini-fx-card') : ''}
            </div>
            ${renderActionHandSvg(actorHand, `ring-slapper-hand ${isSlapped ? 'impact' : ''}`)}
          </div>
          ${isSlapped ? `<div class="pisti-clean-badge">${badgeLabel}</div>` : ''}
        </div>
      `;
    }

    // TEAM ANIMATION #2: Partner High-Five across the table
    if (activeFx.kind === 'partnerHighFive') {
      const isClapped = activeFx.stage === 'clap';
      return `
        <div class="pisti-flip-overlay spotlight-fx team-pisti-stage">
          <div class="pisti-fx-title">${isClapped ? 'Eşler çaktı' : `${escapeHtml(ev.by || '')} &amp; ${escapeHtml(ev.partnerName || 'Eşin')}`}</div>
          <div class="highfive-arena ${isClapped ? 'clapped' : ''}">
            ${renderActionHandSvg(partnerHand, 'hf-partner-hand')}
            ${isClapped ? `<div class="slam-shockwave"></div>` : ''}
            <div class="pisti-fx-card-mini">
              ${ev.prevTopCard ? renderAuthenticCard(ev.prevTopCard, 'mini-fx-card') : ''}
              ${ev.card ? renderAuthenticCard(ev.card, 'mini-fx-card') : ''}
            </div>
            ${renderActionHandSvg(actorHand, 'hf-actor-hand')}
          </div>
          ${isClapped ? `<div class="pisti-clean-badge">${badgeLabel}</div>` : ''}
        </div>
      `;
    }

    // EL ÖPTÜRME: Regal back-of-hand gracefully extended forward over Pişti cards
    if (activeFx.kind === 'elOpturme') {
      const isPresented = activeFx.stage === 'present';
      return `
        <div class="pisti-flip-overlay spotlight-fx team-pisti-stage">
          <div class="pisti-fx-title">${isPresented ? 'Elini uzattı' : `${escapeHtml(ev.by || '')} elini uzatıyor`}</div>
          <div class="kiss-arena stage-${activeFx.stage}">
            <div class="pisti-flip-pair">
              ${ev.prevTopCard ? renderAuthenticCard(ev.prevTopCard, 'mini-fx-card') : ''}
              ${ev.card ? renderAuthenticCard(ev.card, 'mini-fx-card') : ''}
            </div>
            ${renderKissBackHandSvg(actorHand, `kiss-back-hand ${isPresented ? 'presented' : ''}`)}
          </div>
          ${isPresented ? `<div class="pisti-clean-badge">${badgeLabel}</div>` : ''}
        </div>
      `;
    }

    // GEL GEL: Slow provocative double-beckon index finger toward opponent
    if (activeFx.kind === 'gelGel') {
      const isBeckon = activeFx.stage === 'beckon';
      return `
        <div class="pisti-flip-overlay spotlight-fx team-pisti-stage">
          <div class="pisti-fx-title">${isBeckon ? 'Sıradaki gelsin' : `${escapeHtml(ev.by || '')} seni çağırıyor`}</div>
          <div class="taunt-arena stage-${activeFx.stage}">
            <div class="pisti-flip-pair">
              ${ev.prevTopCard ? renderAuthenticCard(ev.prevTopCard) : ''}
              ${ev.card ? renderAuthenticCard(ev.card) : ''}
            </div>
            ${renderTauntPointHandSvg(actorHand, `taunt-hand-anim ${isBeckon ? 'stage-beckon' : 'stage-aim'}`)}
          </div>
          ${isBeckon ? `<div class="pisti-clean-badge">${badgeLabel}</div>` : ''}
        </div>
      `;
    }

    // MÜHÜR BASMA: Slow hover -> Heavy downward STAMP sealing the Pişti card onto the table
    if (activeFx.kind === 'muhurBasma') {
      const isStamped = activeFx.stage === 'stamp';
      return `
        <div class="pisti-flip-overlay spotlight-fx team-pisti-stage">
          <div class="pisti-fx-title">${isStamped ? 'Mühür basıldı' : 'Mühür geliyor...'}</div>
          <div class="muhur-arena ${isStamped ? 'stamped' : ''}">
            ${isStamped ? `<div class="muhur-seal-ring"></div><div class="slam-shockwave"></div>` : ''}
            <div class="muhur-card-wrap ${isStamped ? 'stamped' : ''}">
              ${ev.prevTopCard ? renderAuthenticCard(ev.prevTopCard) : ''}
              ${ev.card ? renderAuthenticCard(ev.card) : ''}
            </div>
            ${renderActionHandSvg(actorHand, `muhur-hand-anim ${isStamped ? 'stamped' : 'hover'}`)}
          </div>
          ${isStamped ? `<div class="pisti-clean-badge">${badgeLabel}</div>` : ''}
        </div>
      `;
    }

    // 2-PLAYER ANIMATION: Cafe Table Double-Knock ("Tık-Tık!")
    if (activeFx.kind === 'tableKnockSweep') {
      return `
        <div class="pisti-flip-overlay spotlight-fx team-pisti-stage">
          <div class="pisti-fx-title">Masaya vurdu</div>
          <div class="knock-arena">
            <div class="pisti-flip-pair">
              ${ev.prevTopCard ? renderAuthenticCard(ev.prevTopCard) : ''}
              ${ev.card ? renderAuthenticCard(ev.card) : ''}
            </div>
            <div class="knock-hand-wrap">
              <div class="knock-ripple"></div>
              ${renderFistHandSvg(actorHand, 'knock-fist-hand')}
            </div>
          </div>
          <div class="pisti-clean-badge">${badgeLabel}</div>
        </div>
      `;
    }

    // 2-PLAYER ANIMATION: Crisp 2-Finger Cafe Salute Flick
    if (activeFx.kind === 'twoFingerSalute') {
      return `
        <div class="pisti-flip-overlay spotlight-fx team-pisti-stage">
          <div class="pisti-fx-title">Afiyet olsun</div>
          <div class="salute-arena">
            <div class="pisti-flip-pair">
              ${ev.prevTopCard ? renderAuthenticCard(ev.prevTopCard) : ''}
              ${ev.card ? renderAuthenticCard(ev.card) : ''}
            </div>
            ${renderSaluteHandSvg(actorHand, 'salute-hand-anim')}
          </div>
          <div class="pisti-clean-badge">${badgeLabel}</div>
        </div>
      `;
    }

    // 2-PLAYER ANIMATION: Face-Down Slam -> 3D Flip Pişti Reveal
    if (activeFx.kind === 'pistiFlip') {
      const isFlipped = activeFx.stage === 'flipped';
      return `
        <div class="pisti-flip-overlay spotlight-fx team-pisti-stage">
          <div class="pisti-fx-title">${isFlipped ? 'Kart açıldı' : 'Kapalı vurdu...'}</div>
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
          ${isFlipped ? `<div class="pisti-clean-badge">${badgeLabel}</div>` : ''}
        </div>
      `;
    }

    // Joker Sliding Under Center Pile & Dragging Home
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

    // Hand Raises Up & Slams Card Flat onto Felt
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
    const remSec = g.turnDeadlineAt ? Math.max(0, Math.ceil((g.turnDeadlineAt - Date.now()) / 1000)) : null;

    // Order other seats cleanly: in 4p team mode -> [Left Opp, Partner Across, Right Opp]
    let orderedOthers = [];
    if (g.isTeamMode && meSeat) {
      const n = g.seated.length;
      const leftSeat = g.seated[(meSeat.seat + 1) % n];
      const partnerSeat = g.seated[(meSeat.seat + 2) % n];
      const rightSeat = g.seated[(meSeat.seat + 3) % n];
      orderedOthers = [
        { seat: leftSeat, role: 'Rakip' },
        { seat: partnerSeat, role: 'Eşin', isPartner: true },
        { seat: rightSeat, role: 'Rakip' },
      ];
    } else {
      orderedOthers = g.seated.filter(p => p.id !== myId).map(seat => ({ seat, role: '', isPartner: false }));
    }

    if (selectedCardId && !myHand.some(c => c.id === selectedCardId)) {
      selectedCardId = null;
    }

    // HAND SUMMARY OR MATCH OVER
    if ((g.phase === 'handSummary' || g.phase === 'matchOver') && !activeFx) {
      const isOver = g.phase === 'matchOver';
      const b = g.handBreakdown || [];
      const pts0 = b[0]?.total || 0;
      const pts1 = b[1]?.total || 0;
      const roundWinnerIdx = pts0 > pts1 ? 0 : (pts1 > pts0 ? 1 : -1);
      const roundWinnerName = roundWinnerIdx !== -1 ? (g.sides[roundWinnerIdx]?.name || '') : '';
      const winName = isOver && g.winnerSide !== null ? g.sides[g.winnerSide]?.name : '';
      const highlightIdx = isOver ? g.winnerSide : roundWinnerIdx;

      const summaryKey = `${g.dealId}_${g.handNumber}_${g.phase}`;
      if (summaryKey !== lastSummaryKey) {
        lastSummaryKey = summaryKey;
        if (isOver) {
          sound.playFanfare();
          burstConfetti();
        } else {
          sound.playSuccess();
          if (roundWinnerIdx !== -1) burstConfetti();
        }
      }

      const headlineText = isOver
        ? `${escapeHtml(winName)} Maçı Kazandı`
        : roundWinnerIdx !== -1
          ? `${escapeHtml(roundWinnerName)} Turu Kazandı`
          : `${g.handNumber}. El Berabere`;

      const sublineText = isOver
        ? `${g.handNumber}. El · Hedef: ${g.targetScore} Puan`
        : roundWinnerIdx !== -1
          ? `${g.handNumber}. El Sonu · +${b[roundWinnerIdx]?.total || 0} Puan · Hedef: ${g.targetScore}`
          : `${g.handNumber}. El Sonu · İki taraf da +${pts0} Puan · Hedef: ${g.targetScore}`;

      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('pisti', isOver ? 'Pişti · Maç Sonu' : `Pişti · ${g.handNumber}. El`, { showMenu: true })}

          <div class="board-panel panel-stack" style="text-align:center;">
            <h3 style="margin:0; font-family:var(--font-display); font-size:1.75rem; color:var(--sage-lip);">
              ${headlineText}
            </h3>
            <p style="margin:0; font-weight:700; color:var(--ink-secondary);">
              ${sublineText}
            </p>

            <div class="pisti-breakdown-grid">
              ${g.sides.map((side, i) => {
                const det = b[i] || {};
                const isWinnerCard = highlightIdx === i;
                return `
                  <div class="pisti-breakdown-card ${isWinnerCard ? 'winner-card' : ''}">
                    ${isWinnerCard ? `<div class="pisti-round-winner-badge">${isOver ? 'Kazanan' : 'Tur Kazananı'}</div>` : ''}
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

    // LIVE FELT TABLE
    const activeSideIdx = activePlayer ? activePlayer.teamIdx : -1;
    const topCardAnimClass = activeFx?.kind === 'calm' ? 'card-calm-glide' : '';

    container.innerHTML = `
      <div>
        ${renderGameHeader('pisti', `Pişti · ${g.isTeamMode ? 'Eşli' : '2 Kişi'}`, { showMenu: true })}

        <div class="pisti-felt-table">
          <div id="pisti-reaction-toast-slot" class="table-react-slot" aria-live="polite"></div>

          <!-- Minimal Top Bar: Turn indicator + Live 10s timer + Sakin / Sert toggle -->
          <div class="pisti-top-minimal">
            <div style="display:flex; align-items:center; gap:6px;">
              <span class="pisti-turn-indicator ${isMyTurn ? 'my-turn' : ''}">
                ${isDealing ? 'Dağıtılıyor' : isMyTurn ? 'Sıra sende' : escapeHtml(activePlayer?.name || '')}
              </span>
              <span id="pisti-turn-timer" class="turn-countdown-pill ${remSec !== null && remSec <= 3 ? 'urgent' : ''} ${remSec === null || isDealing ? 'hidden' : ''}">
                ${remSec !== null ? `${remSec}s` : '10s'}
              </span>
            </div>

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

          <!-- Other Seats (Clean names only — NO redundant card-count stacks!) -->
          <div class="pisti-opponents-row ${g.isTeamMode ? 'team-seating-row' : ''}">
            ${orderedOthers.map(({ seat: op, isPartner }) => `
              <div class="pisti-opponent-seat ${op.id === g.activePlayerId ? 'turn-now' : ''} ${isPartner ? 'partner-seat' : ''}">
                <span>${escapeHtml(op.name)}${isPartner ? ' <small class="partner-badge">Eşin</small>' : ''}</span>
              </div>
            `).join('')}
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

          <!-- Bluff Decision Box -->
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

          <div class="pisti-chat-dock">
            ${chatOpen ? `
              <div class="pisti-chat-popover" role="dialog" aria-label="Hızlı sohbet ve ifadeler">
                <div class="pisti-chat-popover-head">
                  <span>Hızlı Tepkiler</span>
                  <button type="button" id="btn-pisti-chat-close" class="pisti-chat-close" aria-label="Kapat">×</button>
                </div>
                <div class="pisti-emoji-row" role="group" aria-label="Hareketli emojiler">
                  ${PISTI_EMOJIS.map((em, idx) => `
                    <button type="button" class="pisti-emoji-btn" style="--emo-idx:${idx}" data-react="${escapeHtml(em)}" aria-label="${escapeHtml(em)}">${em}</button>
                  `).join('')}
                </div>
                <div class="pisti-phrase-grid" role="group" aria-label="Sohbet ifadeleri">
                  ${PISTI_REACTIONS.map(txt => `
                    <button type="button" class="quick-react-pill" data-react="${escapeHtml(txt)}">${escapeHtml(txt)}</button>
                  `).join('')}
                </div>
              </div>
            ` : ''}

            <button type="button" id="btn-pisti-chat-toggle" class="pisti-chat-trigger ${chatOpen ? 'open' : ''}" aria-expanded="${chatOpen}">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M21 12a8 8 0 0 1-8 8H6l-3 2.5V12a8 8 0 1 1 18 0Z"/>
              </svg>
              <span>Sohbet</span>
            </button>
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

    const chatToggleBtn = container.querySelector('#btn-pisti-chat-toggle');
    if (chatToggleBtn) {
      chatToggleBtn.onclick = () => {
        sound.playPop();
        chatOpen = !chatOpen;
        render();
      };
    }
    const chatCloseBtn = container.querySelector('#btn-pisti-chat-close');
    if (chatCloseBtn) {
      chatCloseBtn.onclick = () => {
        sound.playPop();
        chatOpen = false;
        render();
      };
    }

    container.querySelectorAll('[data-react]').forEach(btn => {
      btn.onclick = () => {
        sound.playPop();
        roomClient.sendReaction(btn.dataset.react);
        chatOpen = false;
        render();
      };
    });
  }

  if (roomClient.roomState?.game?.type === 'pisti') {
    handleIncomingRoom(roomClient.roomState);
  } else {
    render();
  }

  return () => {
    clearInterval(countdownInterval);
    clearFxTimers();
    clearDealTimers();
    for (const t of reactionTimers) clearTimeout(t);
    if (fxPortal.parentNode) fxPortal.remove();
    unsub();
    unsubReact();
  };
}
