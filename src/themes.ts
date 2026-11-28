export interface AppTheme {
  id: string;
  name: string;
  category: 'dark' | 'dark-pastel' | 'pastel';
  description: string;
  isLight?: boolean;
  swatches: [string, string, string, string];
  vars: {
    bg: string;
    sidebar: string;
    card: string;
    surface: string;
    elevated: string;
    border: string;
    borderStrong: string;
    text: string;
    text2: string;
    textMuted: string;
    accent: string;
    accentHover: string;
    accentFg: string;
    accentSoft: string;
    keycap: string;
    keycapBorder: string;
  };
}

export const APP_THEMES: AppTheme[] = [
  // ── Classic Dark Modes ──────────────────────────────────────────────────
  {
    id: 'midnight',
    name: 'Midnight Slate',
    category: 'dark',
    description: 'Deep obsidian workspace with crisp cobalt highlights.',
    swatches: ['#08090C', '#12151C', '#191E28', '#397BFF'],
    vars: {
      bg: '#08090C',
      sidebar: '#0B0D12',
      card: '#0D1017',
      surface: '#111520',
      elevated: '#182030',
      border: '#1F2532',
      borderStrong: '#2B3A54',
      text: '#F4F6FA',
      text2: '#CBD5E1',
      textMuted: '#8B96A8',
      accent: '#397BFF',
      accentHover: '#5B91FF',
      accentFg: '#FFFFFF',
      accentSoft: 'rgba(57, 123, 255, 0.16)',
      keycap: '#131722',
      keycapBorder: '#232B3B',
    },
  },
  {
    id: 'obsidian',
    name: 'Obsidian Cyber',
    category: 'dark',
    description: 'Pure AMOLED black paired with electric cyan accents.',
    swatches: ['#050608', '#0D1015', '#151B24', '#06B6D4'],
    vars: {
      bg: '#050608',
      sidebar: '#080A0E',
      card: '#0B0E14',
      surface: '#0F131B',
      elevated: '#16202C',
      border: '#1B2432',
      borderStrong: '#243B4D',
      text: '#F1F5F9',
      text2: '#CBD5E1',
      textMuted: '#7B8A9C',
      accent: '#06B6D4',
      accentHover: '#22D3EE',
      accentFg: '#031317',
      accentSoft: 'rgba(6, 182, 212, 0.16)',
      keycap: '#0E141D',
      keycapBorder: '#1E2D3D',
    },
  },
  {
    id: 'forest',
    name: 'Nordic Forest',
    category: 'dark',
    description: 'Calm pine-charcoal dark mode with emerald clarity.',
    swatches: ['#070D0B', '#0E1714', '#16241F', '#10B981'],
    vars: {
      bg: '#070D0B',
      sidebar: '#0A1210',
      card: '#0D1613',
      surface: '#111D19',
      elevated: '#182923',
      border: '#1D2E28',
      borderStrong: '#28453B',
      text: '#ECFDF5',
      text2: '#CBD5E1',
      textMuted: '#7D998D',
      accent: '#10B981',
      accentHover: '#34D399',
      accentFg: '#03150E',
      accentSoft: 'rgba(16, 185, 129, 0.16)',
      keycap: '#12201B',
      keycapBorder: '#233A31',
    },
  },
  {
    id: 'amethyst',
    name: 'Royal Amethyst',
    category: 'dark',
    description: 'Midnight violet backdrop with glowing lavender-purple focus.',
    swatches: ['#090710', '#120F1F', '#1B1630', '#9333EA'],
    vars: {
      bg: '#090710',
      sidebar: '#0D0A16',
      card: '#110D1D',
      surface: '#151125',
      elevated: '#1F1836',
      border: '#251E3E',
      borderStrong: '#3B2F63',
      text: '#F5F3FF',
      text2: '#DDD6FE',
      textMuted: '#948AB8',
      accent: '#9333EA',
      accentHover: '#A855F7',
      accentFg: '#FFFFFF',
      accentSoft: 'rgba(168, 85, 247, 0.18)',
      keycap: '#161227',
      keycapBorder: '#2C234A',
    },
  },

  // ── Dark Pastel Modes (Soft pastel tones over low-glare dark surfaces) ──
  {
    id: 'pastel-lavender',
    name: 'Pastel Lavender',
    category: 'dark-pastel',
    description: 'Velvet charcoal balanced with soft periwinkle lavender.',
    swatches: ['#0E0D15', '#171524', '#221F35', '#C4B5FD'],
    vars: {
      bg: '#0E0D15',
      sidebar: '#12101C',
      card: '#151322',
      surface: '#191729',
      elevated: '#232038',
      border: '#2A2642',
      borderStrong: '#433D6B',
      text: '#F6F4FF',
      text2: '#DDD6FE',
      textMuted: '#9E97B8',
      accent: '#B4A1FD',
      accentHover: '#C4B5FD',
      accentFg: '#141024',
      accentSoft: 'rgba(196, 181, 253, 0.18)',
      keycap: '#1B182C',
      keycapBorder: '#312C4E',
    },
  },
  {
    id: 'pastel-mint',
    name: 'Pastel Mint',
    category: 'dark-pastel',
    description: 'Soothing dark sage with fresh mint-pastel key accents.',
    swatches: ['#0B1110', '#121C1A', '#1B2A27', '#86EFAC'],
    vars: {
      bg: '#0B1110',
      sidebar: '#0E1514',
      card: '#111A18',
      surface: '#15201E',
      elevated: '#1E2D2A',
      border: '#243532',
      borderStrong: '#385751',
      text: '#F2FDF7',
      text2: '#D1FAE5',
      textMuted: '#8CAE9E',
      accent: '#6EE7B7',
      accentHover: '#86EFAC',
      accentFg: '#062016',
      accentSoft: 'rgba(134, 239, 172, 0.16)',
      keycap: '#172321',
      keycapBorder: '#2A403B',
    },
  },
  {
    id: 'pastel-peach',
    name: 'Pastel Peach',
    category: 'dark-pastel',
    description: 'Warm espresso dark mode with gentle apricot pastel highlights.',
    swatches: ['#120E0D', '#1C1513', '#291F1C', '#FDBA74'],
    vars: {
      bg: '#120E0D',
      sidebar: '#161110',
      card: '#1A1412',
      surface: '#211917',
      elevated: '#2D221F',
      border: '#342723',
      borderStrong: '#523C36',
      text: '#FFF7F2',
      text2: '#FED7AA',
      textMuted: '#B59B92',
      accent: '#FDBA74',
      accentHover: '#FED7AA',
      accentFg: '#281408',
      accentSoft: 'rgba(253, 186, 116, 0.18)',
      keycap: '#231B19',
      keycapBorder: '#3D2E2A',
    },
  },
  {
    id: 'pastel-rose',
    name: 'Pastel Rose Dusk',
    category: 'dark-pastel',
    description: 'Muted dusk-plum slate accented in soft pastel pink.',
    swatches: ['#130D12', '#1C131A', '#281B25', '#F9A8D4'],
    vars: {
      bg: '#130D12',
      sidebar: '#171016',
      card: '#1B1319',
      surface: '#221720',
      elevated: '#2F202C',
      border: '#372533',
      borderStrong: '#593A52',
      text: '#FFF5FA',
      text2: '#FBCFE8',
      textMuted: '#B393A9',
      accent: '#F9A8D4',
      accentHover: '#FBCFE8',
      accentFg: '#290E1E',
      accentSoft: 'rgba(249, 168, 212, 0.18)',
      keycap: '#251922',
      keycapBorder: '#412B3C',
    },
  },

  // ── Light Soft Pastel Modes ─────────────────────────────────────────────
  {
    id: 'pastel-sky',
    name: 'Pastel Sky',
    category: 'pastel',
    isLight: true,
    description: 'Airy baby-blue studio canvas with crisp cloud white tiles.',
    swatches: ['#EDF3FF', '#E2EBFF', '#FFFFFF', '#4F7DF3'],
    vars: {
      bg: '#EDF3FF',
      sidebar: '#E2EBFF',
      card: '#F7FAFF',
      surface: '#FFFFFF',
      elevated: '#E8F0FF',
      border: '#C9D8FA',
      borderStrong: '#9BB7F4',
      text: '#131C31',
      text2: '#334155',
      textMuted: '#5B6B88',
      accent: '#4F7DF3',
      accentHover: '#3B6BE8',
      accentFg: '#FFFFFF',
      accentSoft: 'rgba(79, 125, 243, 0.14)',
      keycap: '#FFFFFF',
      keycapBorder: '#CBD9F6',
    },
  },
  {
    id: 'pastel-blossom',
    name: 'Pastel Blossom',
    category: 'pastel',
    isLight: true,
    description: 'Soft cherry-blossom pink backdrop with clean white cards.',
    swatches: ['#FDF2F8', '#FCE7F3', '#FFFFFF', '#EC4899'],
    vars: {
      bg: '#FDF2F8',
      sidebar: '#FCE7F3',
      card: '#FFF8FC',
      surface: '#FFFFFF',
      elevated: '#FCEAF4',
      border: '#F5CEE3',
      borderStrong: '#EC9EC7',
      text: '#2B1222',
      text2: '#502941',
      textMuted: '#865773',
      accent: '#E13B8C',
      accentHover: '#DB2777',
      accentFg: '#FFFFFF',
      accentSoft: 'rgba(236, 72, 153, 0.14)',
      keycap: '#FFFFFF',
      keycapBorder: '#F3C7DF',
    },
  },
  {
    id: 'pastel-matcha',
    name: 'Pastel Matcha',
    category: 'pastel',
    isLight: true,
    description: 'Calm botanical cream & sage pastel theme with garden green focus.',
    swatches: ['#F0F8F3', '#E2F1E8', '#FFFFFF', '#16A34A'],
    vars: {
      bg: '#F0F8F3',
      sidebar: '#E2F1E8',
      card: '#F7FCF9',
      surface: '#FFFFFF',
      elevated: '#E6F4EC',
      border: '#C6E4D1',
      borderStrong: '#94CEAB',
      text: '#112619',
      text2: '#274934',
      textMuted: '#537861',
      accent: '#16A34A',
      accentHover: '#15803D',
      accentFg: '#FFFFFF',
      accentSoft: 'rgba(22, 163, 74, 0.14)',
      keycap: '#FFFFFF',
      keycapBorder: '#CBE6D5',
    },
  },
];

export function getThemeById(themeId?: string): AppTheme {
  return APP_THEMES.find((t) => t.id === themeId) || APP_THEMES[0];
}

export function applyTheme(themeId?: string, keypadDensity: 'cozy' | 'compact' = 'cozy'): void {
  if (typeof document === 'undefined') return;
  const theme = getThemeById(themeId);
  const root = document.documentElement;
  root.setAttribute('data-theme', theme.id);
  root.setAttribute('data-theme-mode', theme.isLight ? 'light' : 'dark');
  root.setAttribute('data-keypad-density', keypadDensity);

  const v = theme.vars;
  root.style.setProperty('--nd-bg', v.bg);
  root.style.setProperty('--nd-sidebar', v.sidebar);
  root.style.setProperty('--nd-card', v.card);
  root.style.setProperty('--nd-surface', v.surface);
  root.style.setProperty('--nd-elevated', v.elevated);
  root.style.setProperty('--nd-border', v.border);
  root.style.setProperty('--nd-border-strong', v.borderStrong);
  root.style.setProperty('--nd-text', v.text);
  root.style.setProperty('--nd-text-2', v.text2);
  root.style.setProperty('--nd-text-muted', v.textMuted);
  root.style.setProperty('--nd-accent', v.accent);
  root.style.setProperty('--nd-accent-hover', v.accentHover);
  root.style.setProperty('--nd-accent-fg', v.accentFg);
  root.style.setProperty('--nd-accent-soft', v.accentSoft);
  root.style.setProperty('--nd-keycap', v.keycap);
  root.style.setProperty('--nd-keycap-border', v.keycapBorder);

  // Sync DesignBookmark Motion tokens so springs & pills adopt the active theme
  root.style.setProperty('--stage', v.bg);
  root.style.setProperty('--card', v.card);
  root.style.setProperty('--surface', v.surface);
  root.style.setProperty('--object', v.elevated);
  root.style.setProperty('--line', v.border);
  root.style.setProperty('--text', v.text);
  root.style.setProperty('--text-2', v.text2);
  root.style.setProperty('--muted', v.textMuted);
  root.style.setProperty('--muted-2', v.textMuted);
  root.style.setProperty('--blue', v.accent);
  root.style.setProperty('--focus-rim', v.accent);
  root.style.setProperty('--glow', v.accentSoft);
  if (theme.isLight) {
    root.style.setProperty('--fill-1', 'rgba(15, 23, 42, 0.05)');
    root.style.setProperty('--fill-2', 'rgba(15, 23, 42, 0.09)');
    root.style.setProperty('--fill-3', 'rgba(15, 23, 42, 0.14)');
    root.style.setProperty('--rim', 'rgba(15, 23, 42, 0.08)');
    root.style.setProperty('--chip-text', v.text2);
  } else {
    root.style.setProperty('--fill-1', 'rgba(255, 255, 255, 0.05)');
    root.style.setProperty('--fill-2', 'rgba(255, 255, 255, 0.09)');
    root.style.setProperty('--fill-3', 'rgba(255, 255, 255, 0.14)');
    root.style.setProperty('--rim', 'rgba(255, 255, 255, 0.08)');
    root.style.setProperty('--chip-text', v.text2);
  }
}
