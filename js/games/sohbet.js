import { SOHBET_CARDS, shuffle } from '../data/games-data.js';
import { sound } from '../sound.js';
import { renderGameHeader, renderInlineGuide, bindHeaderActions } from '../ui-helpers.js';

export function mountSohbetKartlari(container, onExit) {
  let filter = 'Hepsi';
  let deck = shuffle(SOHBET_CARDS);
  let index = 0;

  function rebuildDeck() {
    const filtered = filter === 'Hepsi'
      ? SOHBET_CARDS
      : SOHBET_CARDS.filter(c => c.type === filter);
    deck = shuffle(filtered);
    index = 0;
  }

  function nextCard() {
    sound.playFlip();
    index++;
    if (index >= deck.length) rebuildDeck();
    render();
  }

  function render() {
    const card = deck[index];
    const types = ['Hepsi', 'Tatlı Sohbet', 'Kim Daha Çok?', 'Masa Görevi', 'Derin Sorular'];

    container.innerHTML = `
      <div class="view-enter">
        ${renderGameHeader('sohbet', 'Masa Kartları')}
        ${renderInlineGuide('sohbet', false)}

        <div class="filter-row" style="margin-bottom:16px; justify-content:center;">
          ${types.map(t => `
            <button type="button" class="filter-chip ${filter === t ? 'active' : ''}" data-type="${t}">${t}</button>
          `).join('')}
        </div>

        <div class="cozy-card" id="cozy-card-tap" style="cursor:pointer;">
          <span class="cozy-card-type">${card.type}</span>
          <p class="cozy-card-text">${card.text}</p>
        </div>

        <button id="btn-next-cozy" class="btn btn-honey btn-lg btn-block" type="button">
          Yeni Kart Çek (${index + 1} / ${deck.length})
        </button>
      </div>
    `;

    bindHeaderActions(container, 'sohbet', onExit);
    container.querySelector('#btn-next-cozy').onclick = nextCard;
    container.querySelector('#cozy-card-tap').onclick = nextCard;
    container.querySelectorAll('[data-type]').forEach(btn => {
      btn.onclick = () => {
        sound.playPop();
        filter = btn.dataset.type;
        rebuildDeck();
        render();
      };
    });
  }

  render();
  return () => {};
}
