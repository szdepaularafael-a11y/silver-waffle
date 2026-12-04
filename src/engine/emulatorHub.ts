export type SystemRoleType = 'LAUNCHER' | 'FRONTEND' | 'EMULATOR_CORE' | 'HANDHELD_UI';

export interface EmulatorPackageSpec {
  id: string;
  name: string;
  packageName: string;
  role: SystemRoleType;
  platforms: string[];
  supportedExtensions: string[];
  biosRequirement: string;
  statusNote: string;
  installedOnDevice: boolean | null; // null = web browser cannot query Android PackageManager
}

export const EMULATOR_CATALOG: EmulatorPackageSpec[] = [
  {
    id: 'retroarch',
    name: 'RetroArch',
    packageName: 'com.retroarch',
    role: 'FRONTEND',
    platforms: ['SNES', 'GBA', 'GBC', 'NES', 'Mega Drive', 'N64', 'PS1', 'Arcade'],
    supportedExtensions: ['.sfc', '.smc', '.gba', '.gbc', '.gb', '.nes', '.md', '.gen', '.n64', '.z64', '.zip'],
    biosRequirement: 'Depende do core libretro escolhido; consoles 8/16-bit geralmente não exigem BIOS.',
    statusNote: 'Frontend multi-sistema real; no Android, o NEXUS dispara intent para com.retroarch.',
    installedOnDevice: null,
  },
  {
    id: 'ppsspp',
    name: 'PPSSPP',
    packageName: 'org.ppsspp.ppsspp',
    role: 'EMULATOR_CORE',
    platforms: ['Sony PSP'],
    supportedExtensions: ['.iso', '.cso', '.pbp'],
    biosRequirement: 'Não exige BIOS externa; suporta Vulkan e OpenGL ES.',
    statusNote: 'Ótimo desempenho mesmo em aparelhos intermediários e Moto E40 (em jogos 2D/leves).',
    installedOnDevice: null,
  },
  {
    id: 'duckstation',
    name: 'DuckStation',
    packageName: 'com.github.stenzek.duckstation',
    role: 'EMULATOR_CORE',
    platforms: ['PlayStation 1'],
    supportedExtensions: ['.chd', '.cue', '.bin', '.pbp'],
    biosRequirement: 'Requer arquivo de BIOS oficial do PS1 fornecido pelo próprio usuário.',
    statusNote: 'Emulador dedicado de PS1 com upscaling interno nativo.',
    installedOnDevice: null,
  },
  {
    id: 'dolphin',
    name: 'Dolphin Emulator',
    packageName: 'org.dolphinemu.dolphinemu',
    role: 'EMULATOR_CORE',
    platforms: ['GameCube', 'Nintendo Wii'],
    supportedExtensions: ['.iso', '.rvz', '.gcz', '.wbfs'],
    biosRequirement: 'IPL opcional; recomenda SoC 64-bit intermediário/avançado.',
    statusNote: 'Requer APK externo oficial instalado no Android.',
    installedOnDevice: null,
  },
  {
    id: 'aethersx2',
    name: 'AetherSX2 / NetherSX2',
    packageName: 'xyz.aethersx2.android',
    role: 'EMULATOR_CORE',
    platforms: ['PlayStation 2'],
    supportedExtensions: ['.iso', '.chd', '.cso'],
    biosRequirement: 'Exige BIOS PS2 fornecida pelo usuário e hardware ARM64 compatível.',
    statusNote: 'O NEXUS organiza a coleção e abre o app externo se estiver instalado.',
    installedOnDevice: null,
  },
  {
    id: 'lime3ds',
    name: 'Lime3DS / Citra',
    packageName: 'io.github.lime3ds.android',
    role: 'EMULATOR_CORE',
    platforms: ['Nintendo 3DS'],
    supportedExtensions: ['.3ds', '.cci', '.cia'],
    biosRequirement: 'ROMs descriptografadas rodam sem arquivos extras do sistema.',
    statusNote: 'Integração via Intent Android.',
    installedOnDevice: null,
  },
  {
    id: 'winlator',
    name: 'Winlator (Wine / Box64)',
    packageName: 'com.winlator',
    role: 'EMULATOR_CORE',
    platforms: ['PC Windows x86/x64'],
    supportedExtensions: ['.exe', '.msi'],
    biosRequirement: 'Contêiner Wine + Box64/Turnip gerenciado dentro do próprio Winlator.',
    statusNote: 'Não roda Windows em navegador; abre o contêiner Android externo quando instalado.',
    installedOnDevice: null,
  },
];

export const ARCHITECTURE_ROLE_DEFINITIONS: Array<{
  role: SystemRoleType;
  title: string;
  explanation: string;
}> = [
  {
    role: 'LAUNCHER',
    title: 'Launcher Android (NEXUS Shell)',
    explanation: 'Substitui ou complementa a tela inicial via CATEGORY_HOME, organiza jogos/apps e dispara Intents sem exigir root.',
  },
  {
    role: 'FRONTEND',
    title: 'Frontend de Jogos',
    explanation: 'Catálogo unificado com capas, filtros, coleções, busca e associação de arquivos para o emulador compatível.',
  },
  {
    role: 'EMULATOR_CORE',
    title: 'Emulador / Core Nativo',
    explanation: 'Software especializado (PPSSPP, Dolphin, RetroArch, Winlator) que realmente executa binários/ROMs no Android.',
  },
  {
    role: 'HANDHELD_UI',
    title: 'Camada Portátil & VISION X',
    explanation: 'Controles virtuais configuráveis, temas Retroid e filtros visuais aplicados às superfícies do próprio NEXUS.',
  },
];

export function matchEmulatorsByExtension(extension: string): EmulatorPackageSpec[] {
  const clean = extension.trim().toLowerCase();
  const normalized = clean.startsWith('.') ? clean : `.${clean}`;
  if (!normalized || normalized === '.') return [];
  return EMULATOR_CATALOG.filter((e) =>
    e.supportedExtensions.some((ext) => ext.toLowerCase() === normalized)
  );
}

interface NexusNativeBridge {
  getInstalledEmulators?: () => string;
  launchApp?: (pkg: string) => boolean;
  triggerHapticTick?: () => void;
  openSystemSettings?: (panel: string) => boolean;
}

export function getNativeBridge(): NexusNativeBridge | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { NexusBridge?: NexusNativeBridge };
  return w.NexusBridge ?? null;
}

export function resolveEmulatorStatuses(): EmulatorPackageSpec[] {
  const bridge = getNativeBridge();
  if (!bridge?.getInstalledEmulators) {
    return EMULATOR_CATALOG;
  }
  try {
    const parsed = JSON.parse(bridge.getInstalledEmulators()) as Array<{
      id: string;
      installed: boolean;
    }>;
    const map = new Map(parsed.map((item) => [item.id, Boolean(item.installed)]));
    return EMULATOR_CATALOG.map((spec) => ({
      ...spec,
      installedOnDevice: map.has(spec.id) ? map.get(spec.id)! : false,
    }));
  } catch {
    return EMULATOR_CATALOG;
  }
}
