// MasaOyun — Canlı El Özelleştirici (Erkek/Kadın, Ten Rengi, Kıyafet, Aksesuar, Tırnak & Oje)

const HAND_CFG_KEY = 'masaoyun_hand_cfg_v3';

export const SKIN_TONES = [
  { id: 'acik', label: 'Açık', skin: '#F3CCB0', shadow: '#D3A382', nail: '#F8DEC9' },
  { id: 'bugday', label: 'Buğday', skin: '#DFAA82', shadow: '#BC845B', nail: '#EBC2A2' },
  { id: 'bronz', label: 'Bronz', skin: '#C18960', shadow: '#9B653F', nail: '#D4A582' },
  { id: 'esmer', label: 'Esmer', skin: '#986340', shadow: '#744628', nail: '#B38262' },
  { id: 'koyu', label: 'Koyu', skin: '#5C3824', shadow: '#3D2213', nail: '#7C5742' },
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

export function normalizeHandConfig(raw) {
  const obj = (raw && typeof raw === 'object') ? raw : {};
  const gender = obj.gender === 'f' ? 'f' : 'm';
  const skin = SKIN_TONES.some(s => s.id === obj.skin) ? obj.skin : 'bugday';
  const sleeve = SLEEVE_COLORS.some(s => s.id === obj.sleeve) ? obj.sleeve : (gender === 'f' ? 'bordo' : 'antrasit');
  const accessory = ACCESSORIES.some(a => a.id === obj.accessory) ? obj.accessory : 'none';
  const polish = gender === 'f' && NAIL_POLISHES.some(p => p.id === obj.polish) ? obj.polish : 'none';
  const nailLength = gender === 'f' && obj.nailLength === 'uzun' ? 'uzun' : 'kisa';
  return { gender, skin, sleeve, accessory, polish, nailLength };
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
    skin: tone.skin,
    skinShadow: tone.shadow,
    nail: hasPolish ? pol.hex : tone.nail,
    hasPolish,
    isLongNail,
    sleeve: slv.hex,
    accessory: cfg.accessory,
  };
}

function renderWristAccessoryHolding(acc) {
  if (acc === 'watch') {
    return `
      <rect x="27" y="88" width="70" height="10" rx="3.5" transform="rotate(6 62 93)" fill="#9AA3AD" stroke="#4D5660" stroke-width="1.4"/>
      <circle cx="60" cy="93" r="10.5" fill="#1C2229" stroke="#D2DAE2" stroke-width="2.2"/>
      <line x1="60" y1="93" x2="60" y2="87" stroke="#F7F3EA" stroke-width="1.5" stroke-linecap="round"/>
      <line x1="60" y1="93" x2="65" y2="95" stroke="#D9B77A" stroke-width="1.4" stroke-linecap="round"/>
    `;
  }
  if (acc === 'leather') {
    return `
      <rect x="28" y="89" width="68" height="9" rx="4" transform="rotate(6 62 93)" fill="#4D2F1C" stroke="#2D1A0E" stroke-width="1.5"/>
      <rect x="56" y="88.5" width="9" height="10" rx="2" transform="rotate(6 60 93)" fill="#C9A255" stroke="#6E521C" stroke-width="1.2"/>
    `;
  }
  if (acc === 'bracelet') {
    return `
      <rect x="29" y="90" width="66" height="6.5" rx="3.2" transform="rotate(6 62 93)" fill="#D9B15F" stroke="#8C6B27" stroke-width="1.4"/>
      <circle cx="62" cy="93.5" r="3.4" fill="#F4DC9C" stroke="#8C6B27" stroke-width="1"/>
    `;
  }
  return '';
}

function renderActionAccessory(v, fw) {
  if (v.accessory === 'watch') {
    return `
      <rect x="46" y="123" width="62" height="11" rx="3.5" fill="#9AA3AD" stroke="#4D5660" stroke-width="1.5"/>
      <circle cx="77" cy="128.5" r="11.5" fill="#1A2027" stroke="#DCE3EA" stroke-width="2.3"/>
      <line x1="77" y1="128.5" x2="77" y2="121.5" stroke="#FAF6ED" stroke-width="1.6" stroke-linecap="round"/>
      <line x1="77" y1="128.5" x2="83" y2="130.5" stroke="#D9B77A" stroke-width="1.5" stroke-linecap="round"/>
      <circle cx="77" cy="128.5" r="1.5" fill="#E0B654"/>
    `;
  }
  if (v.accessory === 'leather') {
    return `
      <rect x="47" y="124" width="60" height="9.5" rx="4" fill="#4D2F1C" stroke="#2B190D" stroke-width="1.5"/>
      <line x1="53" y1="128.8" x2="101" y2="128.8" stroke="#6F472D" stroke-width="1.4" stroke-dasharray="4 3"/>
      <rect x="72" y="123.5" width="10" height="10.5" rx="2" fill="#C9A255" stroke="#6E521C" stroke-width="1.2"/>
    `;
  }
  if (v.accessory === 'bracelet') {
    return `
      <rect x="47" y="126" width="60" height="7" rx="3.5" fill="#D9B15F" stroke="#8C6B27" stroke-width="1.4"/>
      <circle cx="77" cy="129.5" r="3.6" fill="#F5DF9F" stroke="#8C6B27" stroke-width="1.1"/>
    `;
  }
  if (v.accessory === 'ring') {
    const rx = 85.2;
    return `
      <rect x="${rx}" y="53" width="${fw + 1.6}" height="5.8" rx="2.6" fill="#D8B35D" stroke="#876620" stroke-width="1.2"/>
      ${v.isFemale ? `<circle cx="${rx + (fw + 1.6) / 2}" cy="55.8" r="2.7" fill="#FAF6ED" stroke="#876620" stroke-width="0.9"/>` : ''}
    `;
  }
  return '';
}

// Left cradling hand behind & thumb-over your fanned cards
export function renderHoldingHandSvg(rawCfg, layer = 'back') {
  const v = resolveVisuals(rawCfg);

  if (layer === 'thumb') {
    const thumbRx = v.isLongNail ? 11.5 : 9;
    return `
      <svg class="fp-thumb-overlay" viewBox="0 0 120 80" fill="none" aria-hidden="true">
        <path d="M8 78 C16 54 34 38 62 34 C78 32 94 37 97 46 C100 55 88 64 70 67 C50 70 36 74 28 80 Z"
          fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2.2"/>
        <ellipse cx="84" cy="46" rx="${thumbRx}" ry="5.5" transform="rotate(8 84 46)" fill="${v.nail}" stroke="${v.skinShadow}" stroke-width="1"/>
        ${v.hasPolish ? `<ellipse cx="85" cy="44.5" rx="4.8" ry="1.8" transform="rotate(8 85 44.5)" fill="#FFFFFF" opacity="0.34"/>` : ''}
      </svg>
    `;
  }

  const nailH = v.isLongNail ? 16 : 12;
  const nailOffset = v.isLongNail ? -4 : 0;

  return `
    <svg class="fp-holding-palm" viewBox="0 0 220 120" fill="none" aria-hidden="true">
      <path d="M22 120 L38 78 L98 84 L92 120 Z" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <path d="M16 120 L24 98 L98 104 L95 120 Z" fill="${v.sleeve}"/>
      <rect x="64" y="18" width="22" height="66" rx="11" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <rect x="92" y="10" width="23" height="74" rx="11.5" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <rect x="121" y="16" width="22" height="68" rx="11" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <rect x="148" y="28" width="20" height="58" rx="10" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <rect x="69" y="${21 + nailOffset}" width="12" height="${nailH}" rx="5.5" fill="${v.nail}"/>
      <rect x="97.5" y="${13 + nailOffset}" width="12" height="${nailH + 1}" rx="5.5" fill="${v.nail}"/>
      <rect x="126" y="${19 + nailOffset}" width="12" height="${nailH}" rx="5.5" fill="${v.nail}"/>
      <rect x="152.5" y="${31 + nailOffset}" width="11" height="${nailH - 1}" rx="5" fill="${v.nail}"/>
      ${v.accessory === 'ring' ? `<rect x="120.2" y="47" width="23.6" height="5.5" rx="2.5" fill="#D8B35D" stroke="#876620" stroke-width="1.2"/>` : ''}
      <path d="M40 78 C46 56 156 54 166 78 C170 92 142 104 94 102 C60 100 38 92 40 78 Z" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      ${renderWristAccessoryHolding(v.accessory)}
    </svg>
  `;
}

// Active playing right hand (live preview + slam + Joker under-sweep)
export function renderActionHandSvg(rawCfg, extraClass = '') {
  const v = resolveVisuals(rawCfg);
  const fw = v.isFemale ? 15.5 : 19;
  const nailH = v.isLongNail ? 18.5 : (v.isFemale ? 13.5 : 10);
  const nailLift = v.isLongNail ? -5 : 0;

  return `
    <svg class="fp-action-hand ${extraClass}" viewBox="0 0 140 160" fill="none" aria-hidden="true">
      <path d="M44 160 L50 118 L104 118 L112 160 Z" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <path d="M40 160 L45 138 L109 138 L114 160 Z" fill="${v.sleeve}"/>
      <path d="M46 102 C30 92 22 76 26 64 C30 56 40 58 46 68 L54 84 Z" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <ellipse cx="32" cy="${66 + nailLift * 0.4}" rx="5" ry="${v.isLongNail ? 9 : 7}" transform="rotate(-18 32 66)" fill="${v.nail}"/>
      <rect x="46" y="24" width="${fw}" height="64" rx="${fw / 2}" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <rect x="66" y="14" width="${fw}" height="74" rx="${fw / 2}" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <rect x="86" y="20" width="${fw}" height="68" rx="${fw / 2}" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <rect x="104" y="36" width="${fw - 2}" height="54" rx="${(fw - 2) / 2}" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <rect x="${46 + fw * 0.22}" y="${27 + nailLift}" width="${fw * 0.56}" height="${nailH}" rx="${v.isLongNail ? 5.5 : 4.5}" fill="${v.nail}"/>
      <rect x="${66 + fw * 0.22}" y="${17 + nailLift}" width="${fw * 0.56}" height="${nailH + 1}" rx="${v.isLongNail ? 5.5 : 4.5}" fill="${v.nail}"/>
      <rect x="${86 + fw * 0.22}" y="${23 + nailLift}" width="${fw * 0.56}" height="${nailH}" rx="${v.isLongNail ? 5.5 : 4.5}" fill="${v.nail}"/>
      <rect x="${104 + (fw - 2) * 0.22}" y="${39 + nailLift}" width="${(fw - 2) * 0.56}" height="${nailH - 2}" rx="${v.isLongNail ? 5 : 4}" fill="${v.nail}"/>
      ${v.hasPolish ? `
        <rect x="${46 + fw * 0.34}" y="${29 + nailLift}" width="2.4" height="${v.isLongNail ? 9 : 6}" rx="1.2" fill="#FFFFFF" opacity="0.36"/>
        <rect x="${66 + fw * 0.34}" y="${19 + nailLift}" width="2.4" height="${v.isLongNail ? 9.5 : 6.5}" rx="1.2" fill="#FFFFFF" opacity="0.36"/>
        <rect x="${86 + fw * 0.34}" y="${25 + nailLift}" width="2.4" height="${v.isLongNail ? 9 : 6}" rx="1.2" fill="#FFFFFF" opacity="0.36"/>
      ` : ''}
      <path d="M44 74 C44 64 114 64 118 78 L112 114 C108 124 94 126 76 126 C58 126 46 118 44 104 Z" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <path d="M54 78 Q62 74 70 78 M74 76 Q82 72 90 76 M94 78 Q101 75 108 79" stroke="${v.skinShadow}" stroke-width="1.8" stroke-linecap="round" opacity="0.55"/>
      ${renderActionAccessory(v, fw)}
    </svg>
  `;
}

// Partner's hand forming the iconic Turkish "Halka / O" ring with thumb & index finger!
export function renderRingHandSvg(rawCfg, extraClass = '') {
  const v = resolveVisuals(rawCfg);
  const nailSize = v.isLongNail ? 8 : 5.5;
  return `
    <svg class="fp-gesture-hand ${extraClass}" viewBox="0 0 160 175" fill="none" aria-hidden="true">
      <!-- Forearm & Sleeve coming from across the table -->
      <path d="M50 0 L56 44 L106 44 L114 0 Z" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <path d="M46 0 L50 24 L112 24 L116 0 Z" fill="${v.sleeve}"/>
      ${v.accessory === 'watch' ? `
        <rect x="52" y="25" width="58" height="10" rx="3" fill="#9AA3AD" stroke="#4D5660" stroke-width="1.4"/>
        <circle cx="81" cy="30" r="10" fill="#1A2027" stroke="#DCE3EA" stroke-width="2"/>
      ` : v.accessory === 'leather' ? `
        <rect x="53" y="26" width="56" height="9" rx="4" fill="#4D2F1C" stroke="#2B190D" stroke-width="1.4"/>
      ` : v.accessory === 'bracelet' ? `
        <rect x="53" y="27" width="56" height="6.5" rx="3" fill="#D9B15F" stroke="#8C6B27" stroke-width="1.4"/>
      ` : ''}
      <!-- Palm -->
      <path d="M48 44 C44 68 48 92 64 102 L106 98 C118 86 118 62 110 44 Z" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <!-- Curled middle, ring, pinky fingers extending gracefully to the side -->
      <rect x="100" y="76" width="16" height="46" rx="8" transform="rotate(-16 100 76)" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <rect x="112" y="68" width="15" height="42" rx="7.5" transform="rotate(-24 112 68)" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <rect x="122" y="62" width="14" height="36" rx="7" transform="rotate(-32 122 62)" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <!-- Nails on fanned fingers -->
      <ellipse cx="114" cy="117" rx="4.5" ry="${nailSize}" transform="rotate(-16 114 117)" fill="${v.nail}"/>
      <ellipse cx="131" cy="104" rx="4.2" ry="${nailSize * 0.9}" transform="rotate(-24 131 104)" fill="${v.nail}"/>
      <ellipse cx="141" cy="92" rx="3.8" ry="${nailSize * 0.8}" transform="rotate(-32 141 92)" fill="${v.nail}"/>
      <!-- Iconic Thumb + Index Finger forming the open TARGET RING ("O") -->
      <path d="M58 84 C32 94 26 130 44 150 C58 164 84 162 96 146 C108 130 104 98 84 86"
        stroke="${v.skin}" stroke-width="17" stroke-linecap="round" fill="none"/>
      <path d="M58 84 C32 94 26 130 44 150 C58 164 84 162 96 146 C108 130 104 98 84 86"
        stroke="${v.skinShadow}" stroke-width="2.2" stroke-linecap="round" fill="none"/>
      <!-- Crisp inner ring outline so the "O" hole is unmistakable -->
      <circle cx="67" cy="123" r="21" fill="rgba(224, 182, 84, 0.14)" stroke="${v.skinShadow}" stroke-width="2.2"/>
      <!-- Touching thumb + index tips & nails at the bottom of the ring -->
      <ellipse cx="63" cy="151" rx="6" ry="4.5" fill="${v.nail}" stroke="${v.skinShadow}" stroke-width="1"/>
      <ellipse cx="74" cy="150" rx="6" ry="4.5" fill="${v.nail}" stroke="${v.skinShadow}" stroke-width="1"/>
      ${v.accessory === 'ring' ? `<rect x="114" y="84" width="16" height="5" rx="2.2" transform="rotate(-24 114 84)" fill="#D8B35D" stroke="#876620" stroke-width="1.1"/>` : ''}
    </svg>
  `;
}

// Customized Fist Hand SVG (for Team Fist Bump & Cafe Table Double-Knock!)
export function renderFistHandSvg(rawCfg, extraClass = '') {
  const v = resolveVisuals(rawCfg);
  return `
    <svg class="fp-gesture-hand ${extraClass}" viewBox="0 0 140 150" fill="none" aria-hidden="true">
      <path d="M46 150 L50 106 L94 106 L100 150 Z" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <path d="M42 150 L46 128 L98 128 L102 150 Z" fill="${v.sleeve}"/>
      ${v.accessory === 'watch' ? `
        <rect x="47" y="112" width="50" height="10" rx="3" fill="#9AA3AD" stroke="#4D5660" stroke-width="1.4"/>
        <circle cx="72" cy="117" r="9.5" fill="#1A2027" stroke="#DCE3EA" stroke-width="2"/>
      ` : v.accessory === 'leather' ? `
        <rect x="48" y="113" width="48" height="9" rx="4" fill="#4D2F1C" stroke="#2B190D" stroke-width="1.4"/>
      ` : v.accessory === 'bracelet' ? `
        <rect x="48" y="114" width="48" height="6.5" rx="3" fill="#D9B15F" stroke="#8C6B27" stroke-width="1.4"/>
      ` : ''}
      <!-- Clenched Knuckles -->
      <rect x="34" y="42" width="20" height="40" rx="9" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <rect x="53" y="36" width="21" height="44" rx="9.5" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <rect x="73" y="38" width="21" height="42" rx="9.5" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <rect x="92" y="46" width="18" height="36" rx="8.5" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      ${v.accessory === 'ring' ? `<rect x="72" y="54" width="22" height="5.5" rx="2.4" fill="#D8B35D" stroke="#876620" stroke-width="1.1"/>` : ''}
      <!-- Fist Body & Wrapped Thumb -->
      <path d="M35 72 C35 64 109 64 109 74 L104 104 C98 112 86 114 72 114 C56 114 42 110 38 100 Z" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <path d="M36 82 C46 72 72 72 80 82 C84 88 76 96 62 96 L42 94 Z" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <ellipse cx="74" cy="84" rx="5.5" ry="4" fill="${v.nail}"/>
    </svg>
  `;
}

// Customized Two-Finger Victory / Salute Hand SVG (for Solo Pişti & Joker +20!)
export function renderSaluteHandSvg(rawCfg, extraClass = '') {
  const v = resolveVisuals(rawCfg);
  const fw = v.isFemale ? 15.5 : 18.5;
  const nailH = v.isLongNail ? 16 : 11;
  return `
    <svg class="fp-gesture-hand ${extraClass}" viewBox="0 0 140 165" fill="none" aria-hidden="true">
      <path d="M48 165 L52 122 L98 122 L104 165 Z" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <path d="M44 165 L48 142 L102 142 L106 165 Z" fill="${v.sleeve}"/>
      ${v.accessory === 'watch' ? `
        <rect x="49" y="126" width="52" height="10" rx="3" fill="#9AA3AD" stroke="#4D5660" stroke-width="1.4"/>
        <circle cx="75" cy="131" r="9.5" fill="#1A2027" stroke="#DCE3EA" stroke-width="2"/>
      ` : ''}
      <!-- Extended Index & Middle Fingers (Classic "Selam / Aldım" V-flick) -->
      <rect x="46" y="18" width="${fw}" height="74" rx="${fw / 2}" transform="rotate(-11 54 88)" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <rect x="74" y="16" width="${fw}" height="76" rx="${fw / 2}" transform="rotate(11 82 88)" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <rect x="42" y="22" width="${fw * 0.56}" height="${nailH}" rx="4.5" transform="rotate(-11 54 88)" fill="${v.nail}"/>
      <rect x="80" y="20" width="${fw * 0.56}" height="${nailH}" rx="4.5" transform="rotate(11 82 88)" fill="${v.nail}"/>
      <!-- Folded Ring & Pinky + Palm -->
      <rect x="88" y="70" width="18" height="34" rx="8.5" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <rect x="102" y="76" width="16" height="30" rx="8" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      ${v.accessory === 'ring' ? `<rect x="87" y="83" width="20" height="5" rx="2.2" fill="#D8B35D" stroke="#876620" stroke-width="1.1"/>` : ''}
      <path d="M42 82 C44 72 114 74 114 90 L108 118 C102 126 88 128 72 128 C54 128 42 120 42 104 Z" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <path d="M42 96 C54 82 82 84 88 94 C90 100 80 108 64 108 L44 106 Z" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <ellipse cx="81" cy="95" rx="5.5" ry="4" fill="${v.nail}"/>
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
