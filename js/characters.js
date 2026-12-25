// MasaOyun — Canlı El Özelleştirici (Standart Erkek / Kadın Eli, 5 Ten Rengi, Oje Seçimi)

const HAND_CFG_KEY = 'masaoyun_hand_cfg_v2';

export const SKIN_TONES = [
  { id: 'acik', label: 'Açık', skin: '#F3CCB0', shadow: '#D3A382', nail: '#F8DEC9' },
  { id: 'bugday', label: 'Buğday', skin: '#DFAA82', shadow: '#BC845B', nail: '#EBC2A2' },
  { id: 'bronz', label: 'Bronz', skin: '#C18960', shadow: '#9B653F', nail: '#D4A582' },
  { id: 'esmer', label: 'Esmer', skin: '#986340', shadow: '#744628', nail: '#B38262' },
  { id: 'koyu', label: 'Koyu', skin: '#5C3824', shadow: '#3D2213', nail: '#7C5742' },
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
  const polish = gender === 'f' && NAIL_POLISHES.some(p => p.id === obj.polish) ? obj.polish : 'none';
  return { gender, skin, polish };
}

export function getSavedHandConfig() {
  try {
    const parsed = JSON.parse(localStorage.getItem(HAND_CFG_KEY) || 'null');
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
  const isFemale = cfg.gender === 'f';
  const hasPolish = isFemale && Boolean(pol.hex);
  return {
    isFemale,
    skin: tone.skin,
    skinShadow: tone.shadow,
    nail: hasPolish ? pol.hex : tone.nail,
    hasPolish,
    sleeve: isFemale ? '#3A2E39' : '#2C3540',
  };
}

// Left cradling hand behind & thumb-over your fanned cards
export function renderHoldingHandSvg(rawCfg, layer = 'back') {
  const v = resolveVisuals(rawCfg);

  if (layer === 'thumb') {
    return `
      <svg class="fp-thumb-overlay" viewBox="0 0 120 80" fill="none" aria-hidden="true">
        <path d="M8 78 C16 54 34 38 62 34 C78 32 94 37 97 46 C100 55 88 64 70 67 C50 70 36 74 28 80 Z"
          fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2.2"/>
        <ellipse cx="83" cy="46" rx="9" ry="5.5" transform="rotate(8 83 46)" fill="${v.nail}" stroke="${v.skinShadow}" stroke-width="1"/>
        ${v.hasPolish ? `<ellipse cx="84" cy="44.5" rx="4.5" ry="1.8" transform="rotate(8 84 44.5)" fill="#FFFFFF" opacity="0.34"/>` : ''}
      </svg>
    `;
  }

  return `
    <svg class="fp-holding-palm" viewBox="0 0 220 120" fill="none" aria-hidden="true">
      <path d="M22 120 L38 78 L98 84 L92 120 Z" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <path d="M16 120 L24 98 L98 104 L95 120 Z" fill="${v.sleeve}"/>
      <rect x="64" y="18" width="22" height="66" rx="11" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <rect x="92" y="10" width="23" height="74" rx="11.5" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <rect x="121" y="16" width="22" height="68" rx="11" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <rect x="148" y="28" width="20" height="58" rx="10" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <rect x="69" y="21" width="12" height="12" rx="5" fill="${v.nail}"/>
      <rect x="97.5" y="13" width="12" height="13" rx="5" fill="${v.nail}"/>
      <rect x="126" y="19" width="12" height="12" rx="5" fill="${v.nail}"/>
      <rect x="152.5" y="31" width="11" height="11" rx="4.5" fill="${v.nail}"/>
      <path d="M40 78 C46 56 156 54 166 78 C170 92 142 104 94 102 C60 100 38 92 40 78 Z" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
    </svg>
  `;
}

// Active playing right hand (live preview + slam + Joker under-sweep)
export function renderActionHandSvg(rawCfg, extraClass = '') {
  const v = resolveVisuals(rawCfg);
  const fw = v.isFemale ? 15.5 : 19;
  const nailH = v.isFemale ? 13.5 : 10;

  return `
    <svg class="fp-action-hand ${extraClass}" viewBox="0 0 140 160" fill="none" aria-hidden="true">
      <path d="M44 160 L50 118 L104 118 L112 160 Z" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <path d="M40 160 L45 138 L109 138 L114 160 Z" fill="${v.sleeve}"/>
      <path d="M46 102 C30 92 22 76 26 64 C30 56 40 58 46 68 L54 84 Z" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <ellipse cx="32" cy="67" rx="5" ry="7" transform="rotate(-18 32 67)" fill="${v.nail}"/>
      <rect x="46" y="24" width="${fw}" height="64" rx="${fw / 2}" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <rect x="66" y="14" width="${fw}" height="74" rx="${fw / 2}" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <rect x="86" y="20" width="${fw}" height="68" rx="${fw / 2}" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <rect x="104" y="36" width="${fw - 2}" height="54" rx="${(fw - 2) / 2}" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <rect x="${46 + fw * 0.22}" y="27" width="${fw * 0.56}" height="${nailH}" rx="4.5" fill="${v.nail}"/>
      <rect x="${66 + fw * 0.22}" y="17" width="${fw * 0.56}" height="${nailH + 1}" rx="4.5" fill="${v.nail}"/>
      <rect x="${86 + fw * 0.22}" y="23" width="${fw * 0.56}" height="${nailH}" rx="4.5" fill="${v.nail}"/>
      <rect x="${104 + (fw - 2) * 0.22}" y="39" width="${(fw - 2) * 0.56}" height="${nailH - 2}" rx="4" fill="${v.nail}"/>
      ${v.hasPolish ? `
        <rect x="${46 + fw * 0.34}" y="29" width="2.4" height="6" rx="1.2" fill="#FFFFFF" opacity="0.36"/>
        <rect x="${66 + fw * 0.34}" y="19" width="2.4" height="6.5" rx="1.2" fill="#FFFFFF" opacity="0.36"/>
        <rect x="${86 + fw * 0.34}" y="25" width="2.4" height="6" rx="1.2" fill="#FFFFFF" opacity="0.36"/>
      ` : ''}
      <path d="M44 74 C44 64 114 64 118 78 L112 114 C108 124 94 126 76 126 C58 126 46 118 44 104 Z" fill="${v.skin}" stroke="${v.skinShadow}" stroke-width="2"/>
      <path d="M54 78 Q62 74 70 78 M74 76 Q82 72 90 76 M94 78 Q101 75 108 79" stroke="${v.skinShadow}" stroke-width="1.8" stroke-linecap="round" opacity="0.55"/>
    </svg>
  `;
}

// Clean live customizer UI (NO character names! Standard Male/Female hand + Skin Tone + Optional Nail Polish)
export function renderHandCustomizerHtml(rawCfg) {
  const cfg = normalizeHandConfig(rawCfg);

  return `
    <div class="hand-customizer">
      <div class="hand-live-stage" aria-label="Seçilen el önizlemesi">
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

        ${cfg.gender === 'f' ? `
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
