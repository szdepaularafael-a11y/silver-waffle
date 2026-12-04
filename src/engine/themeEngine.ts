export type ThemeMode = 'escuro' | 'claro' | 'neon' | 'retro' | 'personalizado';

export interface NexusThemeConfig {
  id: string;
  name: string;
  mode: ThemeMode;
  accentHex: string;
  secondaryHex: string;
  wallpaperId: 'mascot_voxel' | 'forest_voxel' | 'crystal_cavern' | 'pocket_mini' | 'swamp_sunset';
  cardRadius: 'sharp' | 'rounded' | 'retroid';
  panelOpacity: number; // 0.75 - 1.0
  animationSpeed: 'normal' | 'fast' | 'reduced';
  homeLayout: 'console_grid' | 'compact_list';
}

export const THEME_WALLPAPERS: Array<{ id: NexusThemeConfig['wallpaperId']; label: string; src: string }> = [
  { id: 'mascot_voxel', label: 'Retroid Mascot Voxel', src: './src/assets/images/hero_nexus_mascot_1796421233071.jpg' },
  { id: 'forest_voxel', label: 'Floresta Esmeralda', src: './src/assets/images/biome_voxel_forest_1796421233457.jpg' },
  { id: 'crystal_cavern', label: 'Caverna Cristal', src: './src/assets/images/biome_crystal_cavern_1796421234144.jpg' },
  { id: 'pocket_mini', label: 'Console Pocket Mini', src: './src/assets/images/console_pocket_mini_1796421234127.jpg' },
  { id: 'swamp_sunset', label: 'Pântano Pôr-do-Sol', src: './assets/aistudio/file_000000008970820e88d11fbd7e8df835_3cdfd5fa.png' },
];

export const BUILTIN_THEMES: NexusThemeConfig[] = [
  {
    id: 'retroid_dark',
    name: 'Retroid Escuro',
    mode: 'escuro',
    accentHex: '#65E61C',
    secondaryHex: '#00E5FF',
    wallpaperId: 'mascot_voxel',
    cardRadius: 'retroid',
    panelOpacity: 0.96,
    animationSpeed: 'normal',
    homeLayout: 'console_grid',
  },
  {
    id: 'retroid_light',
    name: 'Pocket Claro',
    mode: 'claro',
    accentHex: '#0284C7',
    secondaryHex: '#16A34A',
    wallpaperId: 'pocket_mini',
    cardRadius: 'rounded',
    panelOpacity: 0.98,
    animationSpeed: 'normal',
    homeLayout: 'console_grid',
  },
  {
    id: 'cyber_neon',
    name: 'Vision Neon',
    mode: 'neon',
    accentHex: '#00E5FF',
    secondaryHex: '#EC4899',
    wallpaperId: 'crystal_cavern',
    cardRadius: 'retroid',
    panelOpacity: 0.92,
    animationSpeed: 'fast',
    homeLayout: 'console_grid',
  },
  {
    id: 'crt_retro',
    name: '16-Bit Retrô',
    mode: 'retro',
    accentHex: '#F59E0B',
    secondaryHex: '#EF4444',
    wallpaperId: 'swamp_sunset',
    cardRadius: 'sharp',
    panelOpacity: 0.96,
    animationSpeed: 'normal',
    homeLayout: 'compact_list',
  },
];

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

export function validateThemeImport(rawJson: string): { ok: true; theme: NexusThemeConfig } | { ok: false; error: string } {
  try {
    const data = JSON.parse(rawJson) as Partial<NexusThemeConfig>;
    if (!data || typeof data !== 'object') {
      return { ok: false, error: 'Objeto JSON inválido.' };
    }
    if (!data.name || typeof data.name !== 'string' || !data.name.trim()) {
      return { ok: false, error: 'Campo "name" obrigatório.' };
    }
    const validModes: ThemeMode[] = ['escuro', 'claro', 'neon', 'retro', 'personalizado'];
    if (!data.mode || !validModes.includes(data.mode)) {
      return { ok: false, error: 'Campo "mode" inválido (use escuro, claro, neon, retro ou personalizado).' };
    }
    if (!data.accentHex || !HEX_COLOR_RE.test(data.accentHex)) {
      return { ok: false, error: 'Cor "accentHex" inválida (use formato #RRGGBB).' };
    }
    const secondary = data.secondaryHex && HEX_COLOR_RE.test(data.secondaryHex) ? data.secondaryHex : '#00E5FF';
    const wp = THEME_WALLPAPERS.some((w) => w.id === data.wallpaperId) ? data.wallpaperId! : 'mascot_voxel';
    const radius =
      data.cardRadius === 'sharp' || data.cardRadius === 'rounded' || data.cardRadius === 'retroid'
        ? data.cardRadius
        : 'retroid';
    const opacity = typeof data.panelOpacity === 'number' ? Math.min(1, Math.max(0.75, data.panelOpacity)) : 0.95;

    return {
      ok: true,
      theme: {
        id: typeof data.id === 'string' && data.id.trim() ? data.id.trim() : `custom_${Date.now()}`,
        name: data.name.trim(),
        mode: data.mode,
        accentHex: data.accentHex,
        secondaryHex: secondary,
        wallpaperId: wp,
        cardRadius: radius,
        panelOpacity: opacity,
        animationSpeed:
          data.animationSpeed === 'fast' || data.animationSpeed === 'reduced' || data.animationSpeed === 'normal'
            ? data.animationSpeed
            : 'normal',
        homeLayout: data.homeLayout === 'compact_list' ? 'compact_list' : 'console_grid',
      },
    };
  } catch {
    return { ok: false, error: 'JSON malformado — tema anterior mantido (rollback automático).' };
  }
}

export function getThemeSurfaceClasses(theme: NexusThemeConfig): {
  isLight: boolean;
  pageBg: string;
  headerBg: string;
  cardBg: string;
  cardBorder: string;
  subCardBg: string;
  textPrimary: string;
  textSecondary: string;
  radiusClass: string;
} {
  const radiusClass =
    theme.cardRadius === 'sharp'
      ? 'rounded-lg'
      : theme.cardRadius === 'rounded'
        ? 'rounded-3xl'
        : 'rounded-2xl';

  if (theme.mode === 'claro') {
    return {
      isLight: true,
      pageBg: 'bg-slate-100 text-slate-900',
      headerBg: 'bg-white border-slate-200',
      cardBg: 'bg-white',
      cardBorder: 'border-slate-200',
      subCardBg: 'bg-slate-50',
      textPrimary: 'text-slate-900',
      textSecondary: 'text-slate-600',
      radiusClass,
    };
  }

  if (theme.mode === 'retro') {
    return {
      isLight: false,
      pageBg: 'bg-[#120d1d] text-amber-50',
      headerBg: 'bg-[#1a1229] border-amber-500/20',
      cardBg: 'bg-[#1e1530]',
      cardBorder: 'border-amber-400/25',
      subCardBg: 'bg-[#140e22]',
      textPrimary: 'text-amber-50',
      textSecondary: 'text-amber-200/75',
      radiusClass,
    };
  }

  if (theme.mode === 'neon') {
    return {
      isLight: false,
      pageBg: 'bg-[#050816] text-cyan-50',
      headerBg: 'bg-[#080d24] border-cyan-400/25',
      cardBg: 'bg-[#0b1230]',
      cardBorder: 'border-cyan-400/30',
      subCardBg: 'bg-[#060b20]',
      textPrimary: 'text-white',
      textSecondary: 'text-cyan-200/75',
      radiusClass,
    };
  }

  return {
    isLight: false,
    pageBg: 'bg-[#071124] nexus-grid-bg text-slate-100',
    headerBg: 'bg-[#071124] border-white/10',
    cardBg: 'bg-[#0b1936]',
    cardBorder: 'border-white/10',
    subCardBg: 'bg-[#081329]',
    textPrimary: 'text-white',
    textSecondary: 'text-slate-400',
    radiusClass,
  };
}
