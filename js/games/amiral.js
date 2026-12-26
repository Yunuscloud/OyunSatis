import { sound, burstConfetti } from '../sound.js';
import { roomClient } from '../room-client.js';
import { escapeHtml, renderGameHeader, bindHeaderActions } from '../ui-helpers.js';

const GRID_SIZE = 8;
const AMIRAL_REACTIONS = ['İsabet', 'Şans', 'Yaklaştın', 'Eyvah', 'Tebrikler'];

function canPlaceLocal(ships, row, col, size, horizontal, ignoreId) {
  const occupied = new Set();
  for (const s of ships) {
    if (s.id === ignoreId) continue;
    for (const [r, c] of s.cells) occupied.add(`${r},${c}`);
  }
  const cells = [];
  for (let i = 0; i < size; i++) {
    const r = horizontal ? row : row + i;
    const c = horizontal ? col + i : col;
    if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) return null;
    if (occupied.has(`${r},${c}`)) return null;
    cells.push([r, c]);
  }
  return cells;
}

function randomizeLocalFleet(baseFleet) {
  const next = [];
  for (const ship of baseFleet) {
    for (let attempt = 0; attempt < 200; attempt++) {
      const horiz = Math.random() < 0.5;
      const maxR = horiz ? GRID_SIZE - 1 : GRID_SIZE - ship.size;
      const maxC = horiz ? GRID_SIZE - ship.size : GRID_SIZE - 1;
      const r = Math.floor(Math.random() * (maxR + 1));
      const c = Math.floor(Math.random() * (maxC + 1));
      const cells = canPlaceLocal(next, r, c, ship.size, horiz, null);
      if (cells) {
        next.push({ ...ship, cells });
        break;
      }
    }
  }
  return next.length === baseFleet.length ? next : baseFleet;
}

export function mountAmiral(container, onExit) {
  let localFleet = null;
  let selectedShipId = null;
  let horizontal = true;
  let lastEventAt = 0;
  let errorMsg = '';
  let reactionTimers = [];
  let lastTickSec = -1;

  let countdownInterval = setInterval(() => {
    const g = roomClient.roomState?.game;
    const pill = container.querySelector('#amiral-turn-timer');
    if (!g || g.type !== 'amiral' || !pill) return;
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
    if (!g || g.type !== 'amiral') {
      onExit();
      return;
    }
    if (g.phase === 'setup' && (!localFleet || localFleet.length !== (g.myFleet || []).length)) {
      localFleet = (g.myFleet || []).map(s => ({ ...s, cells: s.cells.map(p => [...p]) }));
      selectedShipId = localFleet[0]?.id || null;
    }
    if (g.phase !== 'setup') {
      localFleet = null;
    }
    if (g.lastEvent?.at && g.lastEvent.at !== lastEventAt) {
      lastEventAt = g.lastEvent.at;
      if (g.lastEvent.type === 'win') {
        sound.playFanfare();
        burstConfetti();
      } else if (g.lastEvent.type === 'sunk') {
        sound.playHeavySlam();
      } else if (g.lastEvent.type === 'hit') {
        sound.playCardSlam();
      } else if (g.lastEvent.type === 'miss') {
        sound.playPass();
      }
    }
    render();
  });

  const unsubReact = roomClient.subscribeReactions((reaction) => {
    const slot = container.querySelector('#amiral-react-slot');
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
    if (!g || g.type !== 'amiral') {
      onExit();
      return;
    }

    const myId = roomClient.playerId;
    const isHost = g.hostId === myId;
    const me = g.seated.find(p => p.id === myId);
    const opp = g.seated.find(p => p.id !== myId);

    // SETUP PHASE: Private Fleet Placement
    if (g.phase === 'setup') {
      if (!localFleet) {
        localFleet = (g.myFleet || []).map(s => ({ ...s, cells: s.cells.map(p => [...p]) }));
        selectedShipId = localFleet[0]?.id || null;
      }
      const isReady = Boolean(g.ready?.[myId]);
      const cellToShip = new Map();
      for (const s of localFleet) {
        for (const [r, c] of s.cells) cellToShip.set(`${r},${c}`, s.id);
      }

      container.innerHTML = `
        <div class="view-enter">
          ${renderGameHeader('amiral', 'Amiral Battı · Filo Dizilimi', { showMenu: true })}

          <div class="board-panel panel-stack" style="text-align:center;">
            <p style="margin:0; font-weight:800; color:var(--ink-secondary); font-size:0.9rem;">
              ${isReady ? `${escapeHtml(opp?.name || 'Rakip')} bekleniyor...` : 'Gemilerini diz veya rastgele yerleştirip başla.'}
            </p>

            ${!isReady ? `
              <div class="swatch-strip" style="justify-content:center;">
                ${localFleet.map(s => `
                  <button type="button" class="polish-none-btn ${selectedShipId === s.id ? 'active' : ''}" data-pickship="${s.id}">
                    ${escapeHtml(s.name)} (${s.size})
                  </button>
                `).join('')}
              </div>
            ` : ''}

            <div class="naval-grid" role="grid" aria-label="Kendi filon">
              ${Array.from({ length: GRID_SIZE }, (_, r) =>
                Array.from({ length: GRID_SIZE }, (_, c) => {
                  const sid = cellToShip.get(`${r},${c}`);
                  const isSel = sid && sid === selectedShipId;
                  return `<button type="button" class="naval-cell ${sid ? 'ship' : ''} ${isSel ? 'ship-selected' : ''}" data-sr="${r}" data-sc="${c}" ${isReady ? 'disabled' : ''}></button>`;
                }).join('')
              ).join('')}
            </div>

            ${errorMsg ? `<div class="validation-banner">${escapeHtml(errorMsg)}</div>` : ''}

            ${!isReady ? `
              <div class="two-col">
                <button id="btn-am-rotate" class="btn btn-cream" type="button">Yön: ${horizontal ? 'Yatay' : 'Dikey'}</button>
                <button id="btn-am-random" class="btn btn-cream" type="button">Rastgele Diz</button>
              </div>
              <button id="btn-am-ready" class="btn btn-sage btn-lg btn-block" type="button">Hazırım</button>
            ` : `
              <div class="guide-tip">Filon kilitlendi. Rakibin hazır olduğunda savaş başlayacak.</div>
            `}
          </div>
        </div>
      `;

      bindHeaderActions(container, 'amiral', onExit, onExit);
      container.querySelectorAll('[data-pickship]').forEach(btn => {
        btn.onclick = () => { sound.playPop(); selectedShipId = btn.dataset.pickship; errorMsg = ''; render(); };
      });
      container.querySelectorAll('[data-sr]').forEach(btn => {
        btn.onclick = () => {
          if (isReady || !selectedShipId) return;
          const r = Number(btn.dataset.sr);
          const c = Number(btn.dataset.sc);
          const ship = localFleet.find(s => s.id === selectedShipId);
          if (!ship) return;
          const cells = canPlaceLocal(localFleet, r, c, ship.size, horizontal, ship.id);
          if (!cells) {
            sound.playPass();
            errorMsg = 'Bu konuma sığmıyor.';
            render();
            return;
          }
          sound.playPop();
          errorMsg = '';
          ship.cells = cells;
          render();
        };
      });
      const rotBtn = container.querySelector('#btn-am-rotate');
      if (rotBtn) rotBtn.onclick = () => { sound.playPop(); horizontal = !horizontal; render(); };
      const randBtn = container.querySelector('#btn-am-random');
      if (randBtn) randBtn.onclick = () => { sound.playPop(); errorMsg = ''; localFleet = randomizeLocalFleet(localFleet); render(); };
      const readyBtn = container.querySelector('#btn-am-ready');
      if (readyBtn) {
        readyBtn.onclick = async () => {
          sound.playSuccess();
          const res = await roomClient.amiralAction({ op: 'setFleet', ships: localFleet });
          if (!res.ok) {
            errorMsg = res.error || 'Filo gönderilemedi.';
            render();
          }
        };
      }
      return;
    }

    // PLAYING & GAME OVER
    const isOver = g.phase === 'over';
    const isMyTurn = !isOver && g.activePlayerId === myId;
    const remSec = g.turnDeadlineAt && !isOver ? Math.max(0, Math.ceil((g.turnDeadlineAt - Date.now()) / 1000)) : null;
    const winner = g.seated.find(p => p.id === g.winnerId);
    const myFleetCells = new Set();
    for (const s of (g.myFleet || [])) {
      for (const [r, c] of s.cells) myFleetCells.add(`${r},${c}`);
    }
    const oppRevealCells = new Set();
    if (isOver) {
      for (const s of (g.visibleOppShips || [])) {
        for (const [r, c] of s.cells) oppRevealCells.add(`${r},${c}`);
      }
    }

    container.innerHTML = `
      <div>
        ${renderGameHeader('amiral', 'Amiral Battı', { showMenu: true })}

        <div class="naval-battle-board">
          <div id="amiral-react-slot" class="table-react-slot" aria-live="polite"></div>

          <div class="pisti-top-minimal">
            <div style="display:flex; align-items:center; gap:6px;">
              <span class="pisti-turn-indicator ${isMyTurn ? 'my-turn' : ''}">
                ${isOver ? `${escapeHtml(winner?.name || '')} Kazandı` : isMyTurn ? 'Atış sırası sende' : `Sıra: ${escapeHtml(opp?.name || '')}`}
              </span>
              <span id="amiral-turn-timer" class="turn-countdown-pill ${remSec !== null && remSec <= 3 ? 'urgent' : ''} ${remSec === null ? 'hidden' : ''}">
                ${remSec !== null ? `${remSec}s` : '10s'}
              </span>
            </div>
            <span class="pisti-turn-indicator">
              Kalan · Sen: ${g.myRemainingShips} · ${escapeHtml(opp?.name || 'Rakip')}: ${g.oppRemainingShips}
            </span>
          </div>

          ${g.lastEvent?.text ? `
            <div class="naval-status-line">${escapeHtml(g.lastEvent.text)}</div>
          ` : ''}

          <div>
            <div class="naval-grid-label">Rakip Denizi · Atış için dokun</div>
            <div class="naval-grid target-grid" role="grid" aria-label="Rakip denizi">
              ${Array.from({ length: GRID_SIZE }, (_, r) =>
                Array.from({ length: GRID_SIZE }, (_, c) => {
                  const val = g.myShots?.[r]?.[c] || 0;
                  const revealed = isOver && val === 0 && oppRevealCells.has(`${r},${c}`);
                  const cls = val === 3 ? 'sunk' : val === 2 ? 'hit' : val === 1 ? 'miss' : revealed ? 'ship' : '';
                  return `<button type="button" class="naval-cell ${cls} ${isMyTurn && val === 0 ? 'aimable' : ''}" data-fr="${r}" data-fc="${c}" ${!isMyTurn || val !== 0 ? 'disabled' : ''}>${val >= 2 ? '×' : val === 1 ? '·' : ''}</button>`;
                }).join('')
              ).join('')}
            </div>
          </div>

          <div class="naval-mini-wrap">
            <div class="naval-grid-label">Kendi Filon (${escapeHtml(me?.name || 'Sen')})</div>
            <div class="naval-grid mini-grid" aria-label="Kendi filon">
              ${Array.from({ length: GRID_SIZE }, (_, r) =>
                Array.from({ length: GRID_SIZE }, (_, c) => {
                  const shot = g.oppShots?.[r]?.[c] || 0;
                  const hasShip = myFleetCells.has(`${r},${c}`);
                  const cls = shot === 3 ? 'sunk' : shot === 2 ? 'hit' : shot === 1 ? 'miss' : hasShip ? 'ship' : '';
                  return `<span class="naval-cell ${cls}">${shot >= 2 ? '×' : shot === 1 ? '·' : ''}</span>`;
                }).join('')
              ).join('')}
            </div>
          </div>

          ${isOver ? `
            <div class="two-col">
              ${isHost ? `<button id="btn-am-rematch" class="btn btn-sage btn-lg" type="button">Rövanş</button>` : ''}
              <button id="btn-am-exit" class="btn btn-cream btn-lg" type="button">Odaya Dön</button>
            </div>
          ` : `
            <div class="quick-react-bar" role="group" aria-label="Hızlı tepkiler">
              ${AMIRAL_REACTIONS.map(txt => `
                <button type="button" class="quick-react-pill" data-amreact="${escapeHtml(txt)}">${escapeHtml(txt)}</button>
              `).join('')}
            </div>
          `}
        </div>
      </div>
    `;

    bindHeaderActions(container, 'amiral', onExit, onExit);

    if (isMyTurn) {
      container.querySelectorAll('[data-fr]').forEach(btn => {
        btn.onclick = async () => {
          const r = Number(btn.dataset.fr);
          const c = Number(btn.dataset.fc);
          await roomClient.amiralAction({ op: 'fire', row: r, col: c });
        };
      });
    }

    container.querySelectorAll('[data-amreact]').forEach(btn => {
      btn.onclick = () => { sound.playPop(); roomClient.sendReaction(btn.dataset.amreact); };
    });

    const rematchBtn = container.querySelector('#btn-am-rematch');
    if (rematchBtn) rematchBtn.onclick = async () => { sound.playPop(); await roomClient.amiralAction({ op: 'rematch' }); };
    const exitBtn = container.querySelector('#btn-am-exit');
    if (exitBtn) exitBtn.onclick = async () => { sound.playPop(); await roomClient.clearGameState(); onExit(); };
  }

  render();
  return () => {
    clearInterval(countdownInterval);
    for (const t of reactionTimers) clearTimeout(t);
    unsub();
    unsubReact();
  };
}
