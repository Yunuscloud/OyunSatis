// MasaOyun — Gerçek 52'lik İskambil Kartı Tasarımı (Doğru Pip Dizilimleri 2–10, As, J/Q/K)

const PIP_LAYOUTS = {
  // Each entry: [xPercent, yPercent, invertedBool]
  '2': [[50, 20, false], [50, 80, true]],
  '3': [[50, 18, false], [50, 50, false], [50, 82, true]],
  '4': [[28, 20, false], [72, 20, false], [28, 80, true], [72, 80, true]],
  '5': [[28, 20, false], [72, 20, false], [50, 50, false], [28, 80, true], [72, 80, true]],
  '6': [[28, 19, false], [72, 19, false], [28, 50, false], [72, 50, false], [28, 81, true], [72, 81, true]],
  '7': [[28, 19, false], [72, 19, false], [50, 34, false], [28, 50, false], [72, 50, false], [28, 81, true], [72, 81, true]],
  '8': [[28, 19, false], [72, 19, false], [50, 34, false], [28, 50, false], [72, 50, false], [50, 66, true], [28, 81, true], [72, 81, true]],
  '9': [
    [28, 17, false], [72, 17, false],
    [28, 39, false], [72, 39, false],
    [50, 50, false],
    [28, 61, true], [72, 61, true],
    [28, 83, true], [72, 83, true],
  ],
  '10': [
    [28, 16, false], [72, 16, false],
    [50, 28, false],
    [28, 38, false], [72, 38, false],
    [28, 62, true], [72, 62, true],
    [50, 72, true],
    [28, 84, true], [72, 84, true],
  ],
};

function suitSvgPath(suit) {
  switch (suit) {
    case '♠':
      return `<path d="M50 8 C50 8 14 40 14 60 C14 74 26 80 37 76 C41 74 44 71 46 68 C45 77 41 85 33 92 L67 92 C59 85 55 77 54 68 C56 71 59 74 63 76 C74 80 86 74 86 60 C86 40 50 8 50 8 Z" fill="currentColor"/>`;
    case '♥':
      return `<path d="M50 88 C50 88 12 60 12 34 C12 19 24 10 36 12 C43 13 48 18 50 24 C52 18 57 13 64 12 C76 10 88 19 88 34 C88 60 50 88 50 88 Z" fill="currentColor"/>`;
    case '♦':
      return `<path d="M50 6 L84 50 L50 94 L16 50 Z" fill="currentColor"/>`;
    case '♣':
    default:
      return `<path d="M50 12 C39 12 31 20 31 30 C31 36 34 41 38 44 C35 42 30 41 26 42 C16 44 10 53 12 63 C14 72 24 78 34 75 C40 73 44 69 46 65 C45 75 41 84 34 91 L66 91 C59 84 55 75 54 65 C56 69 60 73 66 75 C76 78 86 72 88 63 C90 53 84 44 74 42 C70 41 65 42 62 44 C66 41 69 36 69 30 C69 20 61 12 50 12 Z" fill="currentColor"/>`;
  }
}

function renderSuitIcon(suit, size = 14) {
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">${suitSvgPath(suit)}</svg>`;
}

function renderCourtArt(rank, suit) {
  const isRed = suit === '♥' || suit === '♦';
  const accent = isRed ? '#B8202A' : '#1A2438';
  const gold = '#C59A3B';
  const title = rank === 'J' ? 'JOKER' : rank === 'Q' ? 'KIZ' : 'PAPAZ';

  const emblem = rank === 'K'
    ? `<path d="M22 46 L28 24 L40 36 L50 18 L60 36 L72 24 L78 46 Z" fill="${gold}" stroke="${accent}" stroke-width="3" stroke-linejoin="round"/>
       <rect x="22" y="48" width="56" height="7" rx="3" fill="${accent}"/>`
    : rank === 'Q'
      ? `<path d="M26 46 L34 26 L50 38 L66 26 L74 46 Z" fill="${gold}" stroke="${accent}" stroke-width="3" stroke-linejoin="round"/>
         <circle cx="34" cy="22" r="4" fill="${accent}"/><circle cx="50" cy="18" r="4.5" fill="${gold}" stroke="${accent}" stroke-width="2"/><circle cx="66" cy="22" r="4" fill="${accent}"/>`
      : `<path d="M30 46 L50 20 L70 46 Z" fill="${accent}" opacity="0.16" stroke="${accent}" stroke-width="3" stroke-linejoin="round"/>
         <path d="M50 18 L50 56 M36 32 L64 32" stroke="${gold}" stroke-width="4" stroke-linecap="round"/>`;

  return `
    <div class="real-court-frame">
      <svg viewBox="0 0 100 130" class="real-court-svg" aria-hidden="true">
        <rect x="4" y="4" width="92" height="122" rx="6" fill="#FBF7EE" stroke="${gold}" stroke-width="2.5"/>
        <rect x="9" y="9" width="82" height="112" rx="4" fill="none" stroke="${accent}" stroke-width="1" stroke-dasharray="3 2" opacity="0.45"/>
        <g transform="translate(0, 6)">${emblem}</g>
        <g transform="translate(27, 54) scale(0.46)" color="${accent}">${suitSvgPath(suit)}</g>
        <text x="50" y="114" text-anchor="middle" font-family="Georgia, serif" font-size="13" font-weight="700" letter-spacing="1.6" fill="${accent}">${title}</text>
      </svg>
    </div>
  `;
}

function renderAceArt(suit) {
  const isSpade = suit === '♠';
  return `
    <div class="real-ace-center">
      <svg viewBox="0 0 100 100" class="real-ace-svg" aria-hidden="true">
        ${isSpade ? `<circle cx="50" cy="52" r="42" fill="none" stroke="#C59A3B" stroke-width="2" stroke-dasharray="4 3" opacity="0.7"/>` : ''}
        ${suitSvgPath(suit)}
      </svg>
    </div>
  `;
}

function renderPipsArt(rank, suit) {
  const coords = PIP_LAYOUTS[rank] || [];
  const pipSize = coords.length >= 9 ? 13 : coords.length >= 6 ? 15 : 17;
  return `
    <div class="real-pips-field">
      ${coords.map(([x, y, inv]) => `
        <span
          class="real-pip ${inv ? 'inv' : ''}"
          style="left:${x}%; top:${y}%; width:${pipSize}px; height:${pipSize}px;"
        >
          ${renderSuitIcon(suit, pipSize)}
        </span>
      `).join('')}
    </div>
  `;
}

export function renderAuthenticCard(card, extraClass = '', attrs = '') {
  if (!card) {
    return `<div class="playing-card empty-slot">Yer Boş</div>`;
  }
  const isRed = card.suit === '♥' || card.suit === '♦';
  const colorClass = isRed ? 'red-suit' : 'black-suit';

  let centerHtml = '';
  if (card.rank === 'A') {
    centerHtml = renderAceArt(card.suit);
  } else if (card.rank === 'J' || card.rank === 'Q' || card.rank === 'K') {
    centerHtml = renderCourtArt(card.rank, card.suit);
  } else {
    centerHtml = renderPipsArt(card.rank, card.suit);
  }

  return `
    <div class="playing-card authentic-card ${colorClass} ${extraClass}" ${attrs}>
      <div class="card-index top-left">
        <span class="idx-rank">${card.rank}</span>
        <span class="idx-suit">${renderSuitIcon(card.suit, 10)}</span>
      </div>
      <div class="card-body-area">
        ${centerHtml}
      </div>
      <div class="card-index bottom-right">
        <span class="idx-rank">${card.rank}</span>
        <span class="idx-suit">${renderSuitIcon(card.suit, 10)}</span>
      </div>
    </div>
  `;
}

export function renderCardBack(extraClass = '', label = '') {
  return `
    <div class="playing-card authentic-back ${extraClass}">
      <div class="back-inner-frame">
        <div class="back-diamond-medallion">${label}</div>
      </div>
    </div>
  `;
}
