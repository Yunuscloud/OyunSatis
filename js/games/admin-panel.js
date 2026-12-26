import { sound } from '../sound.js';
import { roomClient } from '../room-client.js';
import { renderQrSvg } from '../qr-svg.js';
import { escapeHtml } from '../ui-helpers.js';

export function mountAdminPanel(container, onExit, onConfigUpdated) {
  let state = {
    loading: true,
    saving: false,
    savedMsg: '',
    config: {
      cafeName: 'MasaOyun Kafe',
      tableCount: 12,
      tablePrefix: 'MASA',
      sessionMinutes: 120,
    },
    activeTables: [],
  };

  async function loadConfig() {
    const res = await roomClient.getCafeConfig();
    if (res.ok && res.config) {
      state.config = { ...state.config, ...res.config };
      state.activeTables = res.activeTables || [];
    }
    state.loading = false;
    render();
  }

  function buildTableList() {
    const prefix = state.config.tablePrefix || 'MASA';
    const count = Math.max(1, Math.min(60, Number(state.config.tableCount) || 12));
    const origin = window.location.origin;
    return Array.from({ length: count }, (_, idx) => {
      const num = String(idx + 1).padStart(2, '0');
      const code = `${prefix}-${num}`;
      const url = `${origin}/?masa=${encodeURIComponent(code)}`;
      return { code, url, label: `Masa ${num}` };
    });
  }

  function render() {
    const tables = buildTableList();
    const totalPlayers = state.activeTables.reduce((sum, t) => sum + (t.players || 0), 0);

    container.innerHTML = `
      <div class="view-enter admin-panel-view">
        <div class="game-header no-print">
          <button type="button" class="back-btn" id="btn-admin-back">← Oyunlar</button>
          <h2 class="game-header-title">İşletme Paneli</h2>
          <button type="button" class="btn btn-cobalt btn-sm" id="btn-admin-print">QR Yazdır</button>
        </div>

        <div class="board-panel panel-stack no-print" style="margin-bottom:16px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <span class="room-live-dot">${state.activeTables.length} Aktif Masa · ${totalPlayers} Oyuncu</span>
            <span class="player-count">${tables.length} QR Kartı</span>
          </div>

          <form id="admin-config-form" class="panel-stack" style="gap:12px;">
            <div>
              <label class="field-label" for="adm-cafe-name">İşletme / Kafe Adı</label>
              <input id="adm-cafe-name" class="text-input" value="${escapeHtml(state.config.cafeName)}" maxlength="36" required />
            </div>

            <div class="two-col">
              <div>
                <label class="field-label" for="adm-table-count">Masa Sayısı</label>
                <input id="adm-table-count" class="text-input" type="number" min="1" max="60" value="${state.config.tableCount}" required />
              </div>
              <div>
                <label class="field-label" for="adm-table-prefix">Masa Kodu</label>
                <input id="adm-table-prefix" class="text-input" value="${escapeHtml(state.config.tablePrefix)}" maxlength="10" required />
              </div>
            </div>

            <div>
              <span class="field-label">Oturum Süresi</span>
              <div class="segmented-wrap">
                ${[60, 90, 120, 180, 240].map(m => `
                  <button type="button" class="seg-btn ${Number(state.config.sessionMinutes) === m ? 'active' : ''}" data-adm-min="${m}">${m} dk</button>
                `).join('')}
              </div>
            </div>

            ${state.savedMsg ? `<div class="guide-tip">${escapeHtml(state.savedMsg)}</div>` : ''}

            <div class="two-col">
              <button type="submit" class="btn btn-sage btn-lg" ${state.saving ? 'disabled' : ''}>Ayarları Kaydet</button>
              <button type="button" id="btn-admin-print-2" class="btn btn-coral btn-lg">QR Kartlarını Yazdır</button>
            </div>
          </form>
        </div>

        <div class="qr-print-section">
          <div class="no-print" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
            <span class="field-label" style="margin:0;">Masa QR Kartları (${escapeHtml(state.config.cafeName)})</span>
            <span style="font-size:0.8rem; font-weight:700; color:var(--ink-muted);">Her QR kodu kendi masasına bağlanır</span>
          </div>

          <div class="qr-cards-grid">
            ${tables.map(t => `
              <div class="qr-table-card">
                <div class="qr-card-cafe">${escapeHtml(state.config.cafeName)}</div>
                <div class="qr-card-table">${escapeHtml(t.label)}</div>
                <div class="qr-card-svg">${renderQrSvg(t.url, 136)}</div>
                <div class="qr-card-hint">Oynamak için okut</div>
                <div class="qr-card-code">${escapeHtml(t.code)}</div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    container.querySelector('#btn-admin-back').onclick = () => { sound.playPop(); onExit(); };
    const doPrint = () => { sound.playPop(); window.print(); };
    container.querySelector('#btn-admin-print').onclick = doPrint;
    container.querySelector('#btn-admin-print-2').onclick = doPrint;

    container.querySelectorAll('[data-adm-min]').forEach(btn => {
      btn.onclick = () => {
        sound.playPop();
        const nameEl = container.querySelector('#adm-cafe-name');
        const countEl = container.querySelector('#adm-table-count');
        const prefixEl = container.querySelector('#adm-table-prefix');
        if (nameEl) state.config.cafeName = nameEl.value;
        if (countEl) state.config.tableCount = Number(countEl.value) || state.config.tableCount;
        if (prefixEl) state.config.tablePrefix = prefixEl.value;
        state.config.sessionMinutes = Number(btn.dataset.admMin);
        state.savedMsg = '';
        render();
      };
    });

    container.querySelector('#admin-config-form').onsubmit = async (e) => {
      e.preventDefault();
      state.saving = true;
      state.savedMsg = '';
      const next = {
        cafeName: container.querySelector('#adm-cafe-name').value.trim() || 'MasaOyun Kafe',
        tableCount: Number(container.querySelector('#adm-table-count').value) || 12,
        tablePrefix: container.querySelector('#adm-table-prefix').value.trim().toUpperCase() || 'MASA',
        sessionMinutes: state.config.sessionMinutes,
      };
      const res = await roomClient.saveCafeConfig(next);
      state.saving = false;
      if (res.ok && res.config) {
        sound.playSuccess();
        state.config = res.config;
        state.savedMsg = 'İşletme ayarları kaydedildi ve QR kartları güncellendi.';
        if (typeof onConfigUpdated === 'function') onConfigUpdated(res.config);
      } else {
        sound.playPass();
        state.savedMsg = 'Kaydedilemedi.';
      }
      render();
    };
  }

  render();
  loadConfig();
  return () => {};
}
