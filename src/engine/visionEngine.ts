export type VisionPresetId =
  | 'retroid_classic'
  | 'vision_crisp'
  | 'retro_crt'
  | 'pocket_vibrant'
  | 'high_contrast'
  | 'moto_e40_eco'
  | 'custom_vision_x';

export interface VisionXConfig {
  id: VisionPresetId;
  label: string;
  description: string;
  saturation: number;     // 0.4 - 2.0
  contrast: number;       // 0.6 - 1.8
  brightness: number;     // 0.6 - 1.5
  gamma: number;          // 0.7 - 1.6
  colorTemp: number;      // -1.0 (cool) to +1.0 (warm)
  sharpness: number;      // 0.0 - 1.0
  glow: number;           // 0.0 - 1.0
  vignette: number;       // 0.0 - 0.85
  crtEnabled: boolean;
  scanlines: number;      // 0.0 - 1.0
  pixelation: number;     // 0.0 - 1.0
  dithering: number;      // 0.0 - 1.0
  depthParallax: number;  // 0.0 - 1.0
  pixelArtFilter: 'none' | 'crisp_nearest' | 'soft_scan';
  particles: number;      // 0.0 - 1.0 (for 3D scene)
  animSpeed: number;      // 0.2 - 2.0 (for 3D scene)
  fogDensity: number;     // 0.005 - 0.03
}

export const DEFAULT_VISION_CONFIG: VisionXConfig = {
  id: 'retroid_classic',
  label: 'Retroid Classic',
  description: 'Calibração portátil equilibrada com blocos nítidos e cores naturais.',
  saturation: 1.08,
  contrast: 1.04,
  brightness: 1.0,
  gamma: 1.0,
  colorTemp: 0.0,
  sharpness: 0.25,
  glow: 0.35,
  vignette: 0.1,
  crtEnabled: false,
  scanlines: 0.0,
  pixelation: 0.0,
  dithering: 0.0,
  depthParallax: 0.4,
  pixelArtFilter: 'crisp_nearest',
  particles: 0.45,
  animSpeed: 1.0,
  fogDensity: 0.014,
};

export const VISION_X_PRESETS: VisionXConfig[] = [
  DEFAULT_VISION_CONFIG,
  {
    id: 'vision_crisp',
    label: 'Vision Crisp',
    description: 'Nitidez elevada, contraste limpo e realce sutil para interfaces e jogos 2D/3D.',
    saturation: 1.24,
    contrast: 1.14,
    brightness: 1.04,
    gamma: 0.96,
    colorTemp: 0.05,
    sharpness: 0.72,
    glow: 0.48,
    vignette: 0.12,
    crtEnabled: false,
    scanlines: 0.0,
    pixelation: 0.0,
    dithering: 0.0,
    depthParallax: 0.65,
    pixelArtFilter: 'crisp_nearest',
    particles: 0.65,
    animSpeed: 1.1,
    fogDensity: 0.012,
  },
  {
    id: 'retro_crt',
    label: 'Retro CRT',
    description: 'Simulação visual de tubo CRT portátil com scanlines, vinheta e leve dithering.',
    saturation: 1.16,
    contrast: 1.18,
    brightness: 0.96,
    gamma: 1.08,
    colorTemp: -0.08,
    sharpness: 0.3,
    glow: 0.55,
    vignette: 0.4,
    crtEnabled: true,
    scanlines: 0.65,
    pixelation: 0.22,
    dithering: 0.28,
    depthParallax: 0.3,
    pixelArtFilter: 'soft_scan',
    particles: 0.4,
    animSpeed: 0.95,
    fogDensity: 0.016,
  },
  {
    id: 'pocket_vibrant',
    label: 'Pocket Vibrant',
    description: 'Cores cartoon vibrantes inspiradas em OLED portátil com emissivos ligados.',
    saturation: 1.48,
    contrast: 1.16,
    brightness: 1.05,
    gamma: 0.95,
    colorTemp: 0.12,
    sharpness: 0.5,
    glow: 0.78,
    vignette: 0.14,
    crtEnabled: false,
    scanlines: 0.0,
    pixelation: 0.0,
    dithering: 0.0,
    depthParallax: 0.8,
    pixelArtFilter: 'crisp_nearest',
    particles: 0.8,
    animSpeed: 1.15,
    fogDensity: 0.011,
  },
  {
    id: 'high_contrast',
    label: 'High Contrast',
    description: 'Leitura reforçada sob luz externa e separação clara entre planos.',
    saturation: 1.18,
    contrast: 1.32,
    brightness: 1.06,
    gamma: 0.9,
    colorTemp: -0.05,
    sharpness: 0.85,
    glow: 0.35,
    vignette: 0.05,
    crtEnabled: false,
    scanlines: 0.0,
    pixelation: 0.0,
    dithering: 0.0,
    depthParallax: 0.5,
    pixelArtFilter: 'crisp_nearest',
    particles: 0.35,
    animSpeed: 1.0,
    fogDensity: 0.01,
  },
  {
    id: 'moto_e40_eco',
    label: 'Moto E40 Eco',
    description: 'Reduz partículas, sombras e pós-processamento pesado para manter estabilidade.',
    saturation: 1.05,
    contrast: 1.02,
    brightness: 1.0,
    gamma: 1.0,
    colorTemp: 0.0,
    sharpness: 0.15,
    glow: 0.12,
    vignette: 0.0,
    crtEnabled: false,
    scanlines: 0.0,
    pixelation: 0.0,
    dithering: 0.0,
    depthParallax: 0.1,
    pixelArtFilter: 'none',
    particles: 0.12,
    animSpeed: 0.65,
    fogDensity: 0.012,
  },
];

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

export function clampVisionConfig(cfg: VisionXConfig): VisionXConfig {
  return {
    ...cfg,
    saturation: clamp(cfg.saturation, 0.4, 2.0),
    contrast: clamp(cfg.contrast, 0.6, 1.8),
    brightness: clamp(cfg.brightness, 0.6, 1.5),
    gamma: clamp(cfg.gamma, 0.7, 1.6),
    colorTemp: clamp(cfg.colorTemp, -1.0, 1.0),
    sharpness: clamp(cfg.sharpness, 0.0, 1.0),
    glow: clamp(cfg.glow, 0.0, 1.0),
    vignette: clamp(cfg.vignette, 0.0, 0.85),
    scanlines: clamp(cfg.scanlines, 0.0, 1.0),
    pixelation: clamp(cfg.pixelation, 0.0, 1.0),
    dithering: clamp(cfg.dithering, 0.0, 1.0),
    depthParallax: clamp(cfg.depthParallax, 0.0, 1.0),
    particles: clamp(cfg.particles, 0.0, 1.0),
    animSpeed: clamp(cfg.animSpeed, 0.2, 2.0),
    fogDensity: clamp(cfg.fogDensity, 0.005, 0.03),
  };
}

export function computeVisionCssFilter(raw: VisionXConfig): string {
  const cfg = clampVisionConfig(raw);
  const effectiveBrightness = cfg.brightness * (1 / Math.pow(cfg.gamma, 0.25));
  const sepiaWarm = cfg.colorTemp > 0 ? cfg.colorTemp * 0.18 : 0;
  const hueCool = cfg.colorTemp < 0 ? cfg.colorTemp * 14 : 0;
  const sharpBoost = 1 + cfg.sharpness * 0.08;
  return [
    `saturate(${cfg.saturation.toFixed(2)})`,
    `contrast(${(cfg.contrast * sharpBoost).toFixed(2)})`,
    `brightness(${effectiveBrightness.toFixed(2)})`,
    sepiaWarm > 0 ? `sepia(${sepiaWarm.toFixed(2)})` : '',
    hueCool !== 0 ? `hue-rotate(${hueCool.toFixed(1)}deg)` : '',
  ]
    .filter(Boolean)
    .join(' ');
}

export function validateVisionConfigJson(rawJson: string): { ok: true; config: VisionXConfig } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawJson) as Partial<VisionXConfig>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'JSON inválido para perfil NEXUS VISION X.' };
    }
    const merged = clampVisionConfig({
      ...DEFAULT_VISION_CONFIG,
      ...parsed,
      id: typeof parsed.id === 'string' && parsed.id.trim() ? (parsed.id as VisionPresetId) : 'custom_vision_x',
      label: typeof parsed.label === 'string' && parsed.label.trim() ? parsed.label.trim() : 'Custom Vision X',
      description: typeof parsed.description === 'string' ? parsed.description : 'Perfil importado pelo usuário.',
      crtEnabled: Boolean(parsed.crtEnabled),
      pixelArtFilter:
        parsed.pixelArtFilter === 'crisp_nearest' || parsed.pixelArtFilter === 'soft_scan' || parsed.pixelArtFilter === 'none'
          ? parsed.pixelArtFilter
          : 'crisp_nearest',
    });
    return { ok: true, config: merged };
  } catch {
    return { ok: false, error: 'Erro de sintaxe JSON no perfil VISION X.' };
  }
}
