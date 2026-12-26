// MasaOyun — Canlı El Özelleştirici & Anatomik İnsan Eli Çizimleri

const HAND_CFG_KEY = 'masaoyun_hand_cfg_v3';

export const SKIN_TONES = [
  { id: 'acik', label: 'Açık', light: '#FCE0CC', skin: '#F1C5A5', shadow: '#C8926E', deep: '#9E6A49', nail: '#FAE2D0' },
  { id: 'bugday', label: 'Buğday', light: '#EDC09B', skin: '#DC9F74', shadow: '#B0754B', deep: '#875432', nail: '#EAC1A3' },
  { id: 'bronz', label: 'Bronz', light: '#D49E76', skin: '#BC8158', shadow: '#8F5A35', deep: '#6B3F21', nail: '#CFA180' },
  { id: 'esmer', label: 'Esmer', light: '#B07B57', skin: '#935D3B', shadow: '#6B3E22', deep: '#4C2A14', nail: '#AE7D5E' },
  { id: 'koyu', label: 'Koyu', light: '#7A4F36', skin: '#5B3723', shadow: '#3A2012', deep: '#241208', nail: '#7A5641' },
];

export const SLEEVE_COLORS = [
  { id: 'antrasit', label: 'Antrasit', hex: '#2C3540' },
  { id: 'siyah', label: 'Siyah', hex: '#1B1C20' },
  { id: 'lacivert', label: 'Lacivert', hex: '#1E3554' },
  { id: 'bordo', label: 'Bordo', hex: '#63222E' },
  { id: 'zeytin', label: 'Zeytin', hex: '#34493C' },
  { id: 'krem', label: 'Krem', hex: '#D8CCB8' },
];

export const ACCESSORIES = [
  { id: 'none', label: 'Yok' },
  { id: 'watch', label: 'Saat' },
  { id: 'leather', label: 'Deri' },
  { id: 'bracelet', label: 'Bileklik' },
  { id: 'ring', label: 'Yüzük' },
];

export const NAIL_POLISHES = [
  { id: 'none', label: 'Ojesiz', hex: null },
  { id: 'bordo', label: 'Bordo', hex: '#8E1B2B' },
  { id: 'kirmizi', label: 'Kırmızı', hex: '#C62828' },
  { id: 'visne', label: 'Vişne', hex: '#3D1123' },
  { id: 'siyah', label: 'Siyah', hex: '#1B1B1E' },
  { id: 'pembe', label: 'Pembe', hex: '#DF8396' },
  { id: 'nude', label: 'Nude', hex: '#CCA08A' },
  { id: 'zumrut', label: 'Zümrüt', hex: '#1F6B54' },
];

export const PISTI_ANIM_CHOICES = [
  { id: 'auto', label: 'Rastgele' },
  { id: 'partnerRingSlap', label: 'Halka Vur' },
  { id: 'elOpturme', label: 'El Öptürme' },
  { id: 'muhurBasma', label: 'Mühür Basma' },
  { id: 'gelGel', label: 'Gel Gel' },
  { id: 'partnerHighFive', label: 'Beşlik' },
  { id: 'tableKnockSweep', label: 'Tık-Tık' },
  { id: 'twoFingerSalute', label: 'Selam' },
];

let svgUidCounter = 0;
function nextUid(prefix) {
  svgUidCounter += 1;
  return `${prefix}_${svgUidCounter}`;
}

export function normalizeHandConfig(raw) {
  const obj = (raw && typeof raw === 'object') ? raw : {};
  const gender = obj.gender === 'f' ? 'f' : 'm';
  const skin = SKIN_TONES.some(s => s.id === obj.skin) ? obj.skin : 'bugday';
  const sleeve = SLEEVE_COLORS.some(s => s.id === obj.sleeve) ? obj.sleeve : (gender === 'f' ? 'bordo' : 'antrasit');
  const accessory = ACCESSORIES.some(a => a.id === obj.accessory) ? obj.accessory : 'none';
  const polish = gender === 'f' && NAIL_POLISHES.some(p => p.id === obj.polish) ? obj.polish : 'none';
  const nailLength = gender === 'f' && obj.nailLength === 'uzun' ? 'uzun' : 'kisa';
  const pistiAnim = PISTI_ANIM_CHOICES.some(a => a.id === obj.pistiAnim) ? obj.pistiAnim : 'auto';
  return { gender, skin, sleeve, accessory, polish, nailLength, pistiAnim };
}

export function getSavedHandConfig() {
  try {
    const parsed = JSON.parse(localStorage.getItem(HAND_CFG_KEY) || localStorage.getItem('masaoyun_hand_cfg_v2') || 'null');
    return normalizeHandConfig(parsed);
  } catch (_) {
    return normalizeHandConfig(null);
  }
}

export function saveHandConfig(cfg) {
  const clean = normalizeHandConfig(cfg);
  localStorage.setItem(HAND_CFG_KEY, JSON.stringify(clean));
  return clean;
}

function resolveVisuals(rawCfg) {
  const cfg = normalizeHandConfig(rawCfg);
  const tone = SKIN_TONES.find(s => s.id === cfg.skin) || SKIN_TONES[1];
  const pol = NAIL_POLISHES.find(p => p.id === cfg.polish) || NAIL_POLISHES[0];
  const slv = SLEEVE_COLORS.find(s => s.id === cfg.sleeve) || SLEEVE_COLORS[0];
  const isFemale = cfg.gender === 'f';
  const hasPolish = isFemale && Boolean(pol.hex);
  const isLongNail = isFemale && cfg.nailLength === 'uzun';
  return {
    isFemale,
    skinLight: tone.light,
    skin: tone.skin,
    skinShadow: tone.shadow,
    skinDeep: tone.deep,
    nail: hasPolish ? pol.hex : tone.nail,
    hasPolish,
    isLongNail,
    sleeve: slv.hex,
    accessory: cfg.accessory,
  };
}

function skinDefs(uid, v) {
  return `
    <defs>
      <linearGradient id="${uid}_g" x1="15%" y1="10%" x2="88%" y2="92%">
        <stop offset="0%" stop-color="${v.skinLight}"/>
        <stop offset="55%" stop-color="${v.skin}"/>
        <stop offset="100%" stop-color="${v.skinShadow}"/>
      </linearGradient>
      <linearGradient id="${uid}_s" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${v.skin}"/>
        <stop offset="100%" stop-color="${v.skinDeep}"/>
      </linearGradient>
    </defs>
  `;
}

function renderWristAccessory(acc, x, y, w, rot = 0) {
  const cx = x + w / 2;
  const cy = y + 5;
  const tf = rot ? ` transform="rotate(${rot} ${cx} ${cy})"` : '';
  if (acc === 'watch') {
    return `
      <g${tf}>
        <rect x="${x}" y="${y}" width="${w}" height="10" rx="3.5" fill="#9AA4AE" stroke="#464F59" stroke-width="1.3"/>
        <circle cx="${cx}" cy="${cy}" r="10.5" fill="#181F26" stroke="#DCE3EA" stroke-width="2.1"/>
        <line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - 6}" stroke="#FAF6ED" stroke-width="1.5" stroke-linecap="round"/>
        <line x1="${cx}" y1="${cy}" x2="${cx + 5}" y2="${cy + 2}" stroke="#D9B77A" stroke-width="1.4" stroke-linecap="round"/>
      </g>
    `;
  }
  if (acc === 'leather') {
    return `
      <g${tf}>
        <rect x="${x}" y="${y + 0.5}" width="${w}" height="9" rx="4" fill="#4D2F1C" stroke="#29170C" stroke-width="1.4"/>
        <rect x="${cx - 4.5}" y="${y}" width="9" height="10" rx="2" fill="#C9A255" stroke="#6E521C" stroke-width="1.1"/>
      </g>
    `;
  }
  if (acc === 'bracelet') {
    return `
      <g${tf}>
        <rect x="${x}" y="${y + 2}" width="${w}" height="6" rx="3" fill="#D9B15F" stroke="#8C6B27" stroke-width="1.3"/>
        <circle cx="${cx}" cy="${y + 5}" r="3.2" fill="#F5E1A6" stroke="#8C6B27" stroke-width="1"/>
      </g>
    `;
  }
  return '';
}

// Left cradling hand behind & thumb-over your fanned cards (organic Bezier anatomy)
export function renderHoldingHandSvg(rawCfg, layer = 'back') {
  const v = resolveVisuals(rawCfg);
  const uid = nextUid('hold');

  if (layer === 'thumb') {
    const thumbRx = v.isLongNail ? 11.5 : 8.8;
    return `
      <svg class="fp-thumb-overlay" viewBox="0 0 120 80" fill="none" aria-hidden="true">
        ${skinDefs(uid, v)}
        <path d="M6 79 C15 55 34 38 64 34 C81 32 97 38 98 47 C99 56 86 64 68 67 C48 70 35 74 26 80 Z"
          fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
        <path d="M40 50 Q48 45 55 49" stroke="${v.skinShadow}" stroke-width="1.4" stroke-linecap="round" opacity="0.65"/>
        <ellipse cx="84" cy="46" rx="${thumbRx}" ry="5.2" transform="rotate(8 84 46)" fill="${v.nail}" stroke="${v.skinShadow}" stroke-width="1"/>
        ${v.hasPolish ? `<ellipse cx="85" cy="44.3" rx="4.6" ry="1.6" transform="rotate(8 85 44.3)" fill="#FFFFFF" opacity="0.38"/>` : ''}
      </svg>
    `;
  }

  return `
    <svg class="fp-holding-palm" viewBox="0 0 220 120" fill="none" aria-hidden="true">
      ${skinDefs(uid, v)}
      <path d="M22 120 L38 78 L98 84 L92 120 Z" fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
      <path d="M16 120 L24 98 L98 104 L95 120 Z" fill="${v.sleeve}"/>
      <path d="M66 78 C64 56 66 28 73 20 C78 15 84 18 85 26 C87 40 86 60 85 78 Z" fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.5"/>
      <path d="M93 78 C92 52 94 20 101 12 C107 7 113 11 114 20 C115 38 114 58 112 78 Z" fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.5"/>
      <path d="M121 78 C120 54 123 25 130 18 C135 13 141 17 142 25 C142 41 140 60 138 78 Z" fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.5"/>
      <path d="M146 80 C147 60 150 37 156 30 C161 25 166 29 166 37 C166 51 163 66 160 80 Z" fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.5"/>
      <ellipse cx="75.5" cy="24" rx="5.2" ry="${v.isLongNail ? 8 : 5.5}" fill="${v.nail}"/>
      <ellipse cx="103.5" cy="16" rx="5.4" ry="${v.isLongNail ? 8.5 : 6}" fill="${v.nail}"/>
      <ellipse cx="132" cy="22" rx="5.2" ry="${v.isLongNail ? 8 : 5.5}" fill="${v.nail}"/>
      <ellipse cx="157.5" cy="34" rx="4.6" ry="${v.isLongNail ? 7 : 5}" fill="${v.nail}"/>
      ${v.accessory === 'ring' ? `<rect x="122" y="48" width="19" height="4.8" rx="2.2" fill="#D8B35D" stroke="#876620" stroke-width="1.1"/>` : ''}
      <path d="M40 78 C46 56 156 54 166 78 C170 92 142 104 94 102 C60 100 38 92 40 78 Z" fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
      ${renderWristAccessory(v.accessory, 28, 89, 68, 6)}
    </svg>
  `;
}

// Anatomically realistic open human hand (Live Customizer preview, Slap, High-Five, Reach)
export function renderActionHandSvg(rawCfg, extraClass = '') {
  const v = resolveVisuals(rawCfg);
  const uid = nextUid('act');
  const slim = v.isFemale ? 0.92 : 1;
  const nailRy = v.isLongNail ? 8.5 : (v.isFemale ? 6 : 4.8);

  return `
    <svg class="fp-action-hand ${extraClass}" viewBox="0 0 160 185" fill="none" aria-hidden="true">
      ${skinDefs(uid, v)}
      <!-- Forearm & Wrist -->
      <path d="M56 185 C58 164 60 144 60 132 L110 132 C111 146 114 166 118 185 Z" fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
      <!-- Sleeve cuff -->
      <path d="M51 185 L55 156 C70 153 98 153 115 156 L120 185 Z" fill="${v.sleeve}"/>
      <path d="M55 156 C70 153 98 153 115 156" stroke="rgba(255,255,255,0.2)" stroke-width="1.4"/>

      <!-- Organic Human Hand Silhouette (Tapered Thumb + 4 Natural Curved Fingers + Palm) -->
      <g transform="translate(${v.isFemale ? 6 : 0}, 0) scale(${slim}, 1)">
        <!-- Natural Thumb -->
        <path d="M58 122 C44 114 31 101 25 87 C22 79 25 71 32 70 C39 69 44 75 49 84 C53 91 57 96 61 98 Z"
          fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6" stroke-linejoin="round"/>
        <!-- Index Finger -->
        <path d="M56 96 C54 74 52 44 55 29 C57 21 63 18 68 21 C73 24 73 34 73 48 C73 64 73 78 73 90 Z"
          fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
        <!-- Middle Finger -->
        <path d="M74 90 C74 66 75 31 78 16 C80 9 87 8 92 12 C96 16 95 28 94 46 C93 64 92 78 91 90 Z"
          fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
        <!-- Ring Finger -->
        <path d="M92 91 C94 68 97 38 101 24 C103 17 110 17 114 22 C117 27 115 41 112 58 C110 72 108 82 107 94 Z"
          fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
        <!-- Pinky Finger -->
        <path d="M108 98 C112 80 118 58 123 47 C126 41 132 42 135 47 C137 52 134 65 129 80 C125 91 122 100 119 108 Z"
          fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>

        <!-- Palm & Back of Hand -->
        <path d="M56 92 C64 84 106 84 119 98 C124 108 120 126 111 134 C99 142 74 142 62 134 C54 126 52 108 56 92 Z"
          fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>

        <!-- Subtle Anatomical Knuckle & Tendon Shading -->
        <path d="M62 93 Q68 89 74 92 M79 90 Q86 86 92 90 M97 93 Q103 90 109 94 M112 100 Q117 98 121 102"
          stroke="${v.skinShadow}" stroke-width="1.4" stroke-linecap="round" opacity="0.6"/>
        <path d="M67 104 Q72 118 75 128 M84 102 Q86 116 86 128 M100 104 Q99 116 96 127"
          stroke="${v.skinShadow}" stroke-width="1.2" stroke-linecap="round" opacity="0.32"/>

        <!-- Finger Joint Creases -->
        <path d="M58 56 Q63 54 69 56 M79 48 Q85 46 91 48 M100 54 Q106 52 111 55 M119 72 Q124 71 128 74"
          stroke="${v.skinShadow}" stroke-width="1.2" stroke-linecap="round" opacity="0.5"/>

        <!-- Natural Shaped Nails (Short or Sculpted Almond Long) -->
        <ellipse cx="31" cy="77" rx="4.4" ry="${nailRy * 0.85}" transform="rotate(-24 31 77)" fill="${v.nail}" stroke="${v.skinShadow}" stroke-width="0.8"/>
        <ellipse cx="63" cy="${v.isLongNail ? 23 : 27}" rx="5" ry="${nailRy}" transform="rotate(-4 63 26)" fill="${v.nail}" stroke="${v.skinShadow}" stroke-width="0.8"/>
        <ellipse cx="85" cy="${v.isLongNail ? 15 : 19}" rx="5.3" ry="${nailRy * 1.05}" fill="${v.nail}" stroke="${v.skinShadow}" stroke-width="0.8"/>
        <ellipse cx="107" cy="${v.isLongNail ? 24 : 28}" rx="4.9" ry="${nailRy}" transform="rotate(6 107 27)" fill="${v.nail}" stroke="${v.skinShadow}" stroke-width="0.8"/>
        <ellipse cx="128" cy="${v.isLongNail ? 47 : 50}" rx="4.1" ry="${nailRy * 0.82}" transform="rotate(14 128 49)" fill="${v.nail}" stroke="${v.skinShadow}" stroke-width="0.8"/>

        ${v.hasPolish ? `
          <ellipse cx="61.8" cy="${v.isLongNail ? 21 : 25.5}" rx="1.4" ry="3.2" fill="#FFFFFF" opacity="0.42"/>
          <ellipse cx="83.6" cy="${v.isLongNail ? 13 : 17.5}" rx="1.5" ry="3.5" fill="#FFFFFF" opacity="0.42"/>
          <ellipse cx="105.8" cy="${v.isLongNail ? 22 : 26.5}" rx="1.4" ry="3.2" fill="#FFFFFF" opacity="0.42"/>
        ` : ''}

        <!-- Ring on Ring Finger -->
        ${v.accessory === 'ring' ? `
          <rect x="94.5" y="68" width="16.5" height="5" rx="2.3" transform="rotate(8 102 70)" fill="#D8B35D" stroke="#876620" stroke-width="1.1"/>
          ${v.isFemale ? `<circle cx="102.5" cy="70.2" r="2.6" fill="#FAF6ED" stroke="#876620" stroke-width="0.9"/>` : ''}
        ` : ''}
      </g>

      ${renderWristAccessory(v.accessory, 57, 138, 56, 0)}
    </svg>
  `;
}

// Anatomically realistic Partner "Mükemmel / OK" Ring Hand (Thumb + Index joined tip-to-tip!)
export function renderRingHandSvg(rawCfg, extraClass = '') {
  const v = resolveVisuals(rawCfg);
  const uid = nextUid('okring');
  const nailRy = v.isLongNail ? 7.5 : 5.2;

  return `
    <svg class="fp-gesture-hand ${extraClass}" viewBox="0 0 210 215" fill="none" aria-hidden="true">
      ${skinDefs(uid, v)}
      <!-- Forearm & Sleeve extending down from across the table -->
      <path d="M68 0 L74 52 L124 52 L134 0 Z" fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
      <path d="M63 0 L68 28 C86 31 112 31 129 28 L138 0 Z" fill="${v.sleeve}"/>
      ${renderWristAccessory(v.accessory, 71, 31, 56, 0)}

      <!-- Graceful Fanned Middle, Ring & Pinky Fingers (Classic OK / Mükemmel Silhouette!) -->
      <!-- Pinky -->
      <path d="M126 74 C144 68 164 60 176 58 C184 57 188 63 185 70 C181 77 162 84 139 91 Z"
        fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
      <!-- Ring Finger -->
      <path d="M123 86 C145 86 171 86 186 90 C194 92 195 100 189 105 C182 110 156 108 130 105 Z"
        fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
      <!-- Middle Finger -->
      <path d="M115 98 C136 108 161 120 174 131 C180 137 178 145 171 147 C162 149 138 134 114 118 Z"
        fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>

      <!-- Nails on Fanned Fingers -->
      <ellipse cx="179" cy="64" rx="${nailRy * 0.9}" ry="4" transform="rotate(-14 179 64)" fill="${v.nail}" stroke="${v.skinShadow}" stroke-width="0.8"/>
      <ellipse cx="187" cy="96" rx="${nailRy}" ry="4.4" transform="rotate(8 187 96)" fill="${v.nail}" stroke="${v.skinShadow}" stroke-width="0.8"/>
      <ellipse cx="171" cy="138" rx="${nailRy}" ry="4.5" transform="rotate(34 171 138)" fill="${v.nail}" stroke="${v.skinShadow}" stroke-width="0.8"/>

      ${v.accessory === 'ring' ? `
        <rect x="145" y="87" width="6" height="17" rx="2.5" transform="rotate(6 148 95)" fill="#D8B35D" stroke="#876620" stroke-width="1.1"/>
        ${v.isFemale ? `<circle cx="148" cy="95" r="2.5" fill="#FAF6ED" stroke="#876620" stroke-width="0.8"/>` : ''}
      ` : ''}

      <!-- Organic Palm Base -->
      <path d="M72 48 C62 66 58 88 68 106 C80 120 112 122 126 106 C134 92 132 66 124 48 Z"
        fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>

      <!-- Subtle Highlight Glow Inside the Target "O" Opening -->
      <circle cx="80" cy="144" r="27" fill="rgba(224, 182, 84, 0.16)" stroke="rgba(224, 182, 84, 0.65)" stroke-width="1.6" stroke-dasharray="5 4"/>

      <!-- Curved THUMB (Left Side of the "O" Ring) -->
      <path d="M68 92 C42 104 34 134 44 158 C51 174 68 182 81 178 C87 175 88 166 82 162 C72 158 63 151 60 139 C58 126 65 114 78 108 Z"
        fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.7" stroke-linejoin="round"/>

      <!-- Curved INDEX FINGER (Right Side of the "O" Ring, meeting Thumb Tip-to-Tip!) -->
      <path d="M108 104 C122 120 124 148 112 166 C103 179 88 183 78 177 C73 173 75 163 82 162 C93 160 101 151 102 138 C103 127 97 117 88 112 Z"
        fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.7" stroke-linejoin="round"/>

      <!-- Fingertip Pinch Contact + Natural Nails at Bottom of "O" -->
      <path d="M76 164 Q80 172 84 164" stroke="${v.skinDeep}" stroke-width="1.6" stroke-linecap="round"/>
      <ellipse cx="73" cy="171" rx="5.2" ry="4" transform="rotate(14 73 171)" fill="${v.nail}" stroke="${v.skinShadow}" stroke-width="0.8"/>
      <ellipse cx="87" cy="170" rx="5.2" ry="4" transform="rotate(-14 87 170)" fill="${v.nail}" stroke="${v.skinShadow}" stroke-width="0.8"/>
      <!-- Natural Palm Fold -->
      <path d="M76 88 Q94 96 112 90" stroke="${v.skinShadow}" stroke-width="1.4" stroke-linecap="round" opacity="0.5"/>
    </svg>
  `;
}

// Anatomically realistic Human Fist SVG (for Team Fist Bump & Cafe Table Double-Knock)
export function renderFistHandSvg(rawCfg, extraClass = '') {
  const v = resolveVisuals(rawCfg);
  const uid = nextUid('fist');
  return `
    <svg class="fp-gesture-hand ${extraClass}" viewBox="0 0 150 160" fill="none" aria-hidden="true">
      ${skinDefs(uid, v)}
      <path d="M52 160 L56 112 L100 112 L106 160 Z" fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
      <path d="M47 160 L51 136 C68 133 88 133 104 136 L109 160 Z" fill="${v.sleeve}"/>
      ${renderWristAccessory(v.accessory, 52, 118, 52, 0)}
      <!-- Sculpted Curled Fingers -->
      <path d="M36 66 C35 50 43 40 53 42 C60 43 60 56 58 72 Z" fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
      <path d="M56 64 C56 44 65 34 76 37 C84 39 83 54 81 70 Z" fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
      <path d="M79 66 C80 46 89 37 99 40 C107 43 105 57 102 72 Z" fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
      <path d="M99 72 C102 55 110 47 118 52 C124 56 121 70 116 84 Z" fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
      ${v.accessory === 'ring' ? `<rect x="81" y="54" width="21" height="5" rx="2.3" fill="#D8B35D" stroke="#876620" stroke-width="1.1"/>` : ''}
      <!-- Fist Palm & Wrapped Thumb -->
      <path d="M36 70 C40 62 114 62 118 76 L112 108 C105 118 90 120 76 120 C58 120 44 114 39 102 Z" fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
      <path d="M37 85 C48 72 78 72 87 82 C92 89 84 99 66 99 L44 96 Z" fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
      <ellipse cx="81" cy="85" rx="5.5" ry="4" fill="${v.nail}" stroke="${v.skinShadow}" stroke-width="0.8"/>
    </svg>
  `;
}

// Anatomically realistic Two-Finger Salute Hand SVG
export function renderSaluteHandSvg(rawCfg, extraClass = '') {
  const v = resolveVisuals(rawCfg);
  const uid = nextUid('sal');
  const nailRy = v.isLongNail ? 8 : 5.5;
  return `
    <svg class="fp-gesture-hand ${extraClass}" viewBox="0 0 155 175" fill="none" aria-hidden="true">
      ${skinDefs(uid, v)}
      <path d="M54 175 L58 128 L104 128 L110 175 Z" fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
      <path d="M49 175 L53 150 C70 147 92 147 108 150 L113 175 Z" fill="${v.sleeve}"/>
      ${renderWristAccessory(v.accessory, 54, 132, 54, 0)}
      <!-- Graceful Tapered V-Fingers -->
      <path d="M58 96 C50 72 41 40 42 25 C43 17 50 15 55 19 C61 24 66 52 74 88 Z" fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
      <path d="M77 88 C82 62 91 31 96 19 C100 12 108 13 111 19 C114 26 106 56 97 92 Z" fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
      <ellipse cx="48" cy="24" rx="4.8" ry="${nailRy}" transform="rotate(-14 48 24)" fill="${v.nail}"/>
      <ellipse cx="103" cy="21" rx="4.9" ry="${nailRy}" transform="rotate(14 103 21)" fill="${v.nail}"/>
      <!-- Folded Ring & Pinky + Palm + Thumb -->
      <path d="M96 86 C100 72 110 70 115 77 C119 84 115 100 109 108 Z" fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
      <path d="M108 92 C113 80 122 80 125 87 C128 94 123 108 117 114 Z" fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
      <path d="M48 88 C52 78 116 80 120 96 L114 124 C106 134 90 136 74 136 C56 136 46 126 48 106 Z" fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
      <path d="M48 102 C60 88 88 89 94 99 C97 106 86 114 68 114 L50 111 Z" fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
      <ellipse cx="87" cy="100" rx="5.5" ry="4" fill="${v.nail}"/>
    </svg>
  `;
}

// Anatomically realistic Bold Pointing / Taunt Hand ("Gel Bakalım / Mühür Vuruşu")
export function renderTauntPointHandSvg(rawCfg, extraClass = '') {
  const v = resolveVisuals(rawCfg);
  const uid = nextUid('taunt');
  const nailRy = v.isLongNail ? 8.5 : 5.5;
  return `
    <svg class="fp-gesture-hand ${extraClass}" viewBox="0 0 160 190" fill="none" aria-hidden="true">
      ${skinDefs(uid, v)}
      <!-- Forearm & Sleeve -->
      <path d="M56 190 L60 134 L106 134 L112 190 Z" fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
      <path d="M51 190 L55 158 C72 155 94 155 110 158 L115 190 Z" fill="${v.sleeve}"/>
      ${renderWristAccessory(v.accessory, 56, 140, 54, 0)}

      <!-- Curled Middle, Ring & Pinky Fingers -->
      <path d="M84 82 C86 67 97 65 103 73 C107 80 104 99 98 108 Z" fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
      <path d="M99 88 C103 74 113 73 118 81 C122 88 118 105 111 114 Z" fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
      <path d="M112 96 C117 84 125 84 129 91 C132 98 127 112 120 120 Z" fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
      ${v.accessory === 'ring' ? `<rect x="100" y="92" width="18" height="4.8" rx="2.2" fill="#D8B35D" stroke="#876620" stroke-width="1.1"/>` : ''}

      <!-- Bold Extended Index Finger (Tapered, Animated separately via .taunt-index-finger) -->
      <g class="taunt-index-finger">
        <path d="M62 92 C60 66 60 32 64 16 C67 8 75 8 79 14 C83 22 82 58 81 92 Z"
          fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.7"/>
        <path d="M66 48 Q71 45 77 48" stroke="${v.skinShadow}" stroke-width="1.3" stroke-linecap="round" opacity="0.55"/>
        <ellipse cx="71.5" cy="${v.isLongNail ? 15 : 19}" rx="5" ry="${nailRy}" fill="${v.nail}" stroke="${v.skinShadow}" stroke-width="0.8"/>
        ${v.hasPolish ? `<ellipse cx="70.2" cy="${v.isLongNail ? 13.5 : 17.5}" rx="1.4" ry="3.2" fill="#FFFFFF" opacity="0.42"/>` : ''}
      </g>

      <!-- Palm & Wrapped Thumb -->
      <path d="M52 94 C58 84 116 84 122 102 L115 130 C108 140 92 142 76 142 C58 142 48 130 52 94 Z"
        fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
      <path d="M50 108 C62 92 88 92 96 102 C99 109 89 118 72 118 L52 115 Z"
        fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
      <ellipse cx="89" cy="103" rx="5.4" ry="4" fill="${v.nail}" stroke="${v.skinShadow}" stroke-width="0.8"/>
    </svg>
  `;
}

// Anatomically realistic Regal Back-of-Hand ("El Öptürme / Ağalık Hareketi")
export function renderKissBackHandSvg(rawCfg, extraClass = '') {
  const v = resolveVisuals(rawCfg);
  const uid = nextUid('kiss');
  const nailRy = v.isLongNail ? 7.5 : 5;
  return `
    <svg class="fp-gesture-hand ${extraClass}" viewBox="0 0 185 170" fill="none" aria-hidden="true">
      ${skinDefs(uid, v)}
      <!-- Forearm & Cuff rising gracefully from bottom-right -->
      <path d="M96 170 C94 146 90 124 84 108 L134 94 C144 114 152 140 158 170 Z" fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
      <path d="M100 170 L95 142 C112 134 134 128 150 127 L160 170 Z" fill="${v.sleeve}"/>
      ${renderWristAccessory(v.accessory, 90, 112, 54, -15)}

      <!-- Gracefully Arched Back of Hand extended forward toward opponent -->
      <path d="M40 66 C56 48 92 44 118 58 C132 66 138 84 132 98 L86 112 C64 110 46 98 38 84 C34 78 35 71 40 66 Z"
        fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.7"/>

      <!-- Draped Relaxed Fingers sloping softly down-left -->
      <path d="M44 74 C30 78 16 88 12 97 C10 103 15 108 22 106 C32 102 44 94 56 88 Z"
        fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
      <path d="M52 84 C36 92 22 104 19 113 C18 119 24 123 31 120 C42 114 54 104 68 96 Z"
        fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
      <path d="M64 92 C49 102 38 114 36 123 C36 129 42 132 49 128 C59 122 70 112 82 102 Z"
        fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>
      <path d="M78 98 C66 108 58 118 58 126 C58 131 64 133 70 129 C79 123 87 114 94 106 Z"
        fill="url(#${uid}_g)" stroke="${v.skinDeep}" stroke-width="1.6"/>

      <!-- Nails at draped tips -->
      <ellipse cx="16" cy="100" rx="${nailRy}" ry="3.8" transform="rotate(-24 16 100)" fill="${v.nail}" stroke="${v.skinShadow}" stroke-width="0.8"/>
      <ellipse cx="24" cy="115" rx="${nailRy}" ry="4" transform="rotate(-28 24 115)" fill="${v.nail}" stroke="${v.skinShadow}" stroke-width="0.8"/>
      <ellipse cx="41" cy="124" rx="${nailRy * 0.92}" ry="3.8" transform="rotate(-32 41 124)" fill="${v.nail}" stroke="${v.skinShadow}" stroke-width="0.8"/>

      <!-- Subtle Knuckle Highlights + Prominent Signet/Gold Ring! -->
      <path d="M56 70 Q68 62 84 62 M74 82 Q88 74 104 74" stroke="${v.skinLight}" stroke-width="1.5" stroke-linecap="round" opacity="0.65"/>
      <g transform="rotate(-32 58 106)">
        <rect x="50" y="102" width="16" height="6" rx="2.6" fill="#D8B35D" stroke="#876620" stroke-width="1.2"/>
        <circle cx="58" cy="105" r="3.4" fill="${v.accessory === 'ring' ? '#FAF6ED' : '#F3D687'}" stroke="#876620" stroke-width="1"/>
      </g>
    </svg>
  `;
}

// Rich, nameless live Hand Customizer UI
export function renderHandCustomizerHtml(rawCfg) {
  const cfg = normalizeHandConfig(rawCfg);

  return `
    <div class="hand-customizer">
      <div class="hand-live-stage" aria-label="El önizlemesi">
        ${renderActionHandSvg(cfg, 'hand-live-preview-svg')}
      </div>

      <div class="hand-controls-col">
        <div>
          <span class="field-label" style="margin-bottom:5px;">El</span>
          <div class="two-col">
            <button type="button" class="seg-btn ${cfg.gender === 'm' ? 'active' : ''}" data-hand-gender="m">Erkek</button>
            <button type="button" class="seg-btn ${cfg.gender === 'f' ? 'active' : ''}" data-hand-gender="f">Kadın</button>
          </div>
        </div>

        <div>
          <span class="field-label" style="margin-bottom:5px;">Ten Rengi</span>
          <div class="swatch-strip">
            ${SKIN_TONES.map(t => `
              <button
                type="button"
                class="tone-swatch ${cfg.skin === t.id ? 'active' : ''}"
                data-hand-skin="${t.id}"
                style="background:${t.skin};"
                title="${t.label}"
                aria-label="Ten rengi: ${t.label}"
              ></button>
            `).join('')}
          </div>
        </div>

        <div>
          <span class="field-label" style="margin-bottom:5px;">Aksesuar</span>
          <div class="swatch-strip">
            ${ACCESSORIES.map(a => `
              <button
                type="button"
                class="polish-none-btn ${cfg.accessory === a.id ? 'active' : ''}"
                data-hand-acc="${a.id}"
              >${a.label}</button>
            `).join('')}
          </div>
        </div>

        <div>
          <span class="field-label" style="margin-bottom:5px;">Kol Rengi</span>
          <div class="swatch-strip">
            ${SLEEVE_COLORS.map(s => `
              <button
                type="button"
                class="tone-swatch ${cfg.sleeve === s.id ? 'active' : ''}"
                data-hand-sleeve="${s.id}"
                style="background:${s.hex};"
                title="${s.label}"
                aria-label="Kol rengi: ${s.label}"
              ></button>
            `).join('')}
          </div>
        </div>

        ${cfg.gender === 'f' ? `
          <div>
            <span class="field-label" style="margin-bottom:5px;">Tırnak</span>
            <div class="two-col">
              <button type="button" class="seg-btn ${cfg.nailLength === 'kisa' ? 'active' : ''}" data-hand-naillen="kisa">Kısa</button>
              <button type="button" class="seg-btn ${cfg.nailLength === 'uzun' ? 'active' : ''}" data-hand-naillen="uzun">Uzun</button>
            </div>
          </div>

          <div>
            <span class="field-label" style="margin-bottom:5px;">Oje</span>
            <div class="swatch-strip">
              ${NAIL_POLISHES.map(p => p.id === 'none'
                ? `<button type="button" class="polish-none-btn ${cfg.polish === 'none' ? 'active' : ''}" data-hand-polish="none">Ojesiz</button>`
                : `<button
                    type="button"
                    class="tone-swatch ${cfg.polish === p.id ? 'active' : ''}"
                    data-hand-polish="${p.id}"
                    style="background:${p.hex};"
                    title="${p.label}"
                    aria-label="Oje: ${p.label}"
                  ></button>`
              ).join('')}
            </div>
          </div>
        ` : ''}

        <div>
          <span class="field-label" style="margin-bottom:5px;">Pişti Hareketi</span>
          <div class="swatch-strip">
            ${PISTI_ANIM_CHOICES.map(a => `
              <button
                type="button"
                class="polish-none-btn ${cfg.pistiAnim === a.id ? 'active' : ''}"
                data-hand-panim="${a.id}"
              >${a.label}</button>
            `).join('')}
          </div>
        </div>
      </div>
    </div>
  `;
}

// ============================================================================
// Oyuncu Çerçevesi ve Kral Tacı / Minimalist Rozetler
// ============================================================================
const PROFILE_CFG_KEY = 'masaoyun_profile_cfg_v1';

export const PROFILE_FRAMES = [
  { id: 'klasik', label: 'Klasik' },
  { id: 'altin', label: 'Altın' },
  { id: 'gumus', label: 'Gümüş' },
  { id: 'bordo', label: 'Bordo' },
  { id: 'zumrut', label: 'Zümrüt' },
];

export const PROFILE_BADGES = [
  { id: 'none', label: 'Yok' },
  { id: 'tac', label: 'Taç' },
  { id: 'maca', label: 'Maça' },
  { id: 'elmas', label: 'Elmas' },
  { id: 'yildiz', label: 'Yıldız' },
];

export function normalizeProfileConfig(raw) {
  const obj = raw && typeof raw === 'object' ? raw : {};
  const frame = PROFILE_FRAMES.some(f => f.id === obj.frame) ? obj.frame : 'klasik';
  const badge = PROFILE_BADGES.some(b => b.id === obj.badge) ? obj.badge : 'none';
  return { frame, badge };
}

export function getSavedProfileConfig() {
  try {
    return normalizeProfileConfig(JSON.parse(localStorage.getItem(PROFILE_CFG_KEY) || 'null'));
  } catch (_) {
    return normalizeProfileConfig(null);
  }
}

export function saveProfileConfig(cfg) {
  const clean = normalizeProfileConfig(cfg);
  localStorage.setItem(PROFILE_CFG_KEY, JSON.stringify(clean));
  return clean;
}

export function renderBadgeIconSvg(badgeId, isLeaderCrown = false) {
  if (isLeaderCrown || badgeId === 'tac') {
    return `<svg class="crest-svg ${isLeaderCrown ? 'leader-crown' : ''}" viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><path d="M2.5 14.5L4 6.5L7.8 10L10 4.5L12.2 10L16 6.5L17.5 14.5H2.5Z" fill="#D9A738" stroke="#7A5608" stroke-width="1.3" stroke-linejoin="round"/><rect x="3" y="15.5" width="14" height="2" rx="1" fill="#D9A738"/></svg>`;
  }
  if (badgeId === 'maca') {
    return `<svg class="crest-svg" viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d="M10 3C6.8 6.8 4 9.2 4 11.7a3 3 0 0 0 5.1 2.1c-.1 1.3-.7 2.4-1.8 3.2h5.4c-1.1-.8-1.7-1.9-1.8-3.2A3 3 0 0 0 16 11.7C16 9.2 13.2 6.8 10 3Z" fill="currentColor"/></svg>`;
  }
  if (badgeId === 'elmas') {
    return `<svg class="crest-svg" viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d="M10 2.5L16.5 10L10 17.5L3.5 10L10 2.5Z" fill="#B8202A"/></svg>`;
  }
  if (badgeId === 'yildiz') {
    return `<svg class="crest-svg" viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d="M10 2.5L12.3 7.3L17.5 8L13.7 11.6L14.6 16.8L10 14.3L5.4 16.8L6.3 11.6L2.5 8L7.7 7.3L10 2.5Z" fill="#D9A738" stroke="#7A5608" stroke-width="1"/></svg>`;
  }
  return '';
}

export function renderPlayerChipHtml(player, { isHost = false, isMe = false, isLeader = false } = {}) {
  const prof = normalizeProfileConfig(player?.profileConfig);
  const safeName = String(player?.name || 'Oyuncu')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
  const icon = isLeader
    ? renderBadgeIconSvg('tac', true)
    : (prof.badge !== 'none' ? renderBadgeIconSvg(prof.badge, false) : '');
  return `
    <span class="player-chip frame-${prof.frame} ${isMe ? 'is-me-chip' : ''}">
      ${icon}
      <span>${safeName}${isHost ? ' · Kurucu' : ''}${isMe ? ' · Sen' : ''}</span>
    </span>
  `;
}

export function renderProfileCustomizerHtml(rawCfg, previewName = 'Oyuncu') {
  const cfg = normalizeProfileConfig(rawCfg);
  const display = (previewName || '').trim() || 'Oyuncu';
  return `
    <div class="profile-customizer">
      <div class="profile-preview-row">
        ${renderPlayerChipHtml({ name: display, profileConfig: cfg }, { isMe: false })}
      </div>

      <div>
        <span class="field-label" style="margin-bottom:5px;">Çerçeve</span>
        <div class="swatch-strip">
          ${PROFILE_FRAMES.map(f => `
            <button type="button" class="polish-none-btn ${cfg.frame === f.id ? 'active' : ''}" data-prof-frame="${f.id}">${f.label}</button>
          `).join('')}
        </div>
      </div>

      <div>
        <span class="field-label" style="margin-bottom:5px;">Simge</span>
        <div class="swatch-strip">
          ${PROFILE_BADGES.map(b => `
            <button type="button" class="polish-none-btn ${cfg.badge === b.id ? 'active' : ''}" data-prof-badge="${b.id}">${b.label}</button>
          `).join('')}
        </div>
      </div>
    </div>
  `;
}
