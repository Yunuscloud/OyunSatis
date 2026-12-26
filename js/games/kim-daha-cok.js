import { sound, burstConfetti } from '../sound.js';
import { roomClient } from '../room-client.js';
import {
  escapeHtml,
  renderGameHeader,
  bindHeaderActions,
  setMyTurnEdgeGlow,
  mountLiveChatWidget,
} from '../ui-helpers.js';

// Live Multi-Phone Secret Voting Game ("Kim Daha Çok?")
export function mountKimDahaCokLive(container, onExit) {
  const cleanupChat = mountLiveChatWidget(roomClient);
  let unsub = roomClient.subscribe((room) => {
    if (!room.game || room.game.type !== 'kim-daha-cok') {
      onExit();
      return;
    }
    render();
  });

  async function castVote(targetPlayerId) {
    const g = roomClient.roomState?.game;
    if (!g || g.type !== 'kim-daha-cok' || g.revealed) return;
    if (g.votes?.[roomClient.playerId]) return;

    sound.playPop();
    const nextVotes = { ...(g.votes || {}), [roomClient.playerId]: targetPlayerId };
    const totalPlayers = roomClient.roomState.players.length || 1;
    const allVoted = Object.keys(nextVotes).length >= totalPlayers;
    if (allVoted) {
      sound.playFanfare();
      burstConfetti();
    }
    await roomClient.pushGameState({
      ...g,
      votes: nextVotes,
      revealed: allVoted,
    });
  }

  async function nextPrompt() {
    const g = roomClient.roomState?.game;
    if (!g || g.type !== 'kim-daha-cok') return;
    sound.playFlip();
    const nextIdx = (g.pIndex + 1) % g.prompts.length;
    await roomClient.pushGameState({
      ...g,
      pIndex: nextIdx,
      votes: {},
      revealed: false,
    });
  }

  function render() {
    const g = roomClient.roomState?.game;
    if (!g || g.type !== 'kim-daha-cok') { onExit(); return; }

    const players = roomClient.roomState.players || [];
    const prompt = g.prompts[g.pIndex] || '';
    const myVote = g.votes?.[roomClient.playerId];
    setMyTurnEdgeGlow(!g.revealed && !myVote);
    const votedCount = Object.keys(g.votes || {}).length;
    const isHost = roomClient.playerId === g.hostId;

    const tallies = {};
    for (const targetId of Object.values(g.votes || {})) {
      tallies[targetId] = (tallies[targetId] || 0) + 1;
    }
    const maxVotes = Math.max(1, ...Object.values(tallies));

    container.innerHTML = `
      <div class="view-enter">
        ${renderGameHeader('sohbet', 'Kim Daha Çok? · Canlı', { showMenu: true })}

        <div class="cozy-card" style="min-height:170px;">
          <span class="cozy-card-type">Soru ${g.pIndex + 1} / ${g.prompts.length} · Oy: ${votedCount}/${players.length}</span>
          <p class="cozy-card-text">${escapeHtml(prompt)}</p>
        </div>

        <div class="board-panel panel-stack">
          ${!g.revealed ? `
            <p style="margin:0; text-align:center; font-weight:800; color:var(--ink-secondary);">
              ${myVote ? 'Oyun gizlice kaydedildi! Diğerleri bekleniyor...' : 'Kendi telefonundan gizlice birini seç:'}
            </p>
            <div class="two-col">
              ${players.map(p => `
                <button
                  type="button"
                  class="btn ${myVote === p.id ? 'btn-cobalt' : 'btn-cream'}"
                  data-vote="${escapeHtml(p.id)}"
                  ${myVote ? 'disabled' : ''}
                >
                  ${escapeHtml(p.name)}
                </button>
              `).join('')}
            </div>
            ${isHost ? `<button id="btn-kdc-force" class="btn btn-honey btn-block" type="button">Oylamayı Bitir ve Sonuçları Aç</button>` : ''}
          ` : `
            <h3 style="margin:0; font-family:var(--font-display); text-align:center; color:var(--coral-lip);">Oylama Sonucu</h3>
            <div class="panel-stack" style="gap:8px;">
              ${players
                .map(p => ({ p, count: tallies[p.id] || 0 }))
                .sort((a, b) => b.count - a.count)
                .map(({ p, count }, idx) => `
                  <div class="team-pill ${idx === 0 && count > 0 ? 'active-turn' : ''}">
                    <span class="team-name">${idx + 1}. ${escapeHtml(p.name)}</span>
                    <span class="team-score">${count} Oy</span>
                  </div>
                `).join('')}
            </div>
            ${isHost ? `<button id="btn-kdc-next" class="btn btn-sage btn-lg btn-block" type="button">Sonraki Soru</button>` : `<p style="margin:0; text-align:center; font-weight:700; color:var(--ink-muted);">Sonraki soru bekleniyor...</p>`}
          `}
        </div>
      </div>
    `;

    bindHeaderActions(container, 'sohbet', onExit, onExit);
    container.querySelectorAll('[data-vote]').forEach(btn => {
      btn.onclick = () => castVote(btn.dataset.vote);
    });
    const forceBtn = container.querySelector('#btn-kdc-force');
    if (forceBtn) {
      forceBtn.onclick = async () => {
        sound.playFanfare();
        burstConfetti();
        await roomClient.pushGameState({ ...roomClient.roomState.game, revealed: true });
      };
    }
    const nextBtn = container.querySelector('#btn-kdc-next');
    if (nextBtn) nextBtn.onclick = nextPrompt;
  }

  render();
  return () => {
    setMyTurnEdgeGlow(false);
    if (unsub) unsub();
    cleanupChat();
  };
}
