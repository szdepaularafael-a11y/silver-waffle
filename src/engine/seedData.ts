import { VirtualNexusFile, computeContentHash } from './fileFormats';
import { PlayableGame, VOXEL_RUNNER_HTML, CYBER_BREAKER_HTML } from './builtinGames';

export interface ShaderPresetConfig {
  id: 'voxel_classic' | 'voxel_vivid' | 'crystal_depth' | 'pocket_cinematic' | 'ultra_performance' | 'custom_engine';
  label: string;
  description: string;
  saturation: number;
  contrast: number;
  glow: number;
  particles: number;
  animSpeed: number;
  fogDensity: number;
}

export const SHADER_PRESETS: ShaderPresetConfig[] = [
  { id: 'voxel_classic', label: 'Voxel Classic', description: 'Blocos cúbicos nítidos e iluminação balanceada.', saturation: 1.0, contrast: 1.0, glow: 0.25, particles: 0.35, animSpeed: 1.0, fogDensity: 0.014 },
  { id: 'voxel_vivid', label: 'Voxel Vivid', description: 'Cores intensas estilo cartoon vibrante com reflexos na água.', saturation: 1.45, contrast: 1.15, glow: 0.65, particles: 0.65, animSpeed: 1.15, fogDensity: 0.011 },
  { id: 'crystal_depth', label: 'Crystal Depth', description: 'Realce de cristais ciano/esmeralda e paralaxe profunda.', saturation: 1.25, contrast: 1.2, glow: 0.85, particles: 0.8, animSpeed: 0.95, fogDensity: 0.018 },
  { id: 'pocket_cinematic', label: 'Pocket Cinematic', description: 'Pôr do sol dourado, névoa atmosférica e partículas densas.', saturation: 1.35, contrast: 1.18, glow: 0.9, particles: 1.0, animSpeed: 0.85, fogDensity: 0.02 },
  { id: 'ultra_performance', label: 'Ultra Performance', description: 'Reduz partículas e sombras para fluidez máxima no Moto E40.', saturation: 1.05, contrast: 1.0, glow: 0.1, particles: 0.1, animSpeed: 0.6, fogDensity: 0.012 },
  { id: 'custom_engine', label: 'Custom Engine', description: 'Controle manual de saturação, glow, partículas e velocidade.', saturation: 1.3, contrast: 1.12, glow: 0.6, particles: 0.6, animSpeed: 1.0, fogDensity: 0.015 },
];

export interface AiAppEvolver {
  id: string;
  name: string;
  packageName: string;
  enabled: boolean;
  mode: string;
  description: string;
}

export const INITIAL_AI_EVOLVERS: AiAppEvolver[] = [
  { id: 'gemini', name: 'Gemini Pro Evolver', packageName: 'com.google.android.apps.bard', enabled: true, mode: 'Arquiteto + Jogos HTML5', description: 'Aprimora prompts e gera jogos HTML5 completos com Gemini.' },
  { id: 'chatgpt', name: 'ChatGPT Prompt Boost', packageName: 'com.openai.chatgpt', enabled: true, mode: 'Super Prompt Estruturado', description: 'Converte pedidos simples em especificações técnicas prontas para colar.' },
  { id: 'claude', name: 'Claude Code Architect', packageName: 'com.anthropic.claude', enabled: false, mode: 'Refatoração Modular', description: 'Prepara contextos limpos de arquitetura Kotlin/TypeScript.' },
  { id: 'copilot', name: 'GitHub APK Assistant', packageName: 'com.github.android', enabled: true, mode: 'CI/CD & Gradle Fix', description: 'Gera checklists de workflow e correções de Android SDK.' },
];

export const INITIAL_LIBRARY_ITEMS: PlayableGame[] = [
  {
    id: 'voxel-dash',
    title: 'Voxel Emerald Dash',
    subtitle: 'Pocket Mine Arcade · Jogável agora',
    category: 'Jogos',
    packageName: 'com.nexus.pocketmine.dash',
    platform: 'HTML5 Arcade',
    extension: '.html',
    sizeBytes: 4280,
    collection: 'Favoritos Portáteis',
    lastPlayedAt: 1733350000000,
    coverImage: './src/assets/images/biome_voxel_forest_1796421233457.jpg',
    accentColor: '#65E61C',
    favorite: true,
    htmlCode: VOXEL_RUNNER_HTML,
    description: 'Corra pelo bioma voxel coletando esmeraldas e desviando de blocos de magma.',
  },
  {
    id: 'cyber-breaker',
    title: 'Cyber Crystal Breaker',
    subtitle: 'Arcade Ciano · Jogável agora',
    category: 'Jogos',
    packageName: 'com.nexus.cyberbreaker',
    platform: 'HTML5 Arcade',
    extension: '.html',
    sizeBytes: 3120,
    collection: 'Arcade Rápido',
    lastPlayedAt: 1733340000000,
    coverImage: './src/assets/images/biome_crystal_cavern_1796421234144.jpg',
    accentColor: '#00E5FF',
    favorite: true,
    htmlCode: CYBER_BREAKER_HTML,
    description: 'Quebre blocos de minério ciano e esmeralda com física rápida e controles táteis.',
  },
  {
    id: 'minecraft-pe',
    title: 'Minecraft Pocket Edition',
    subtitle: 'Intent Android · com.mojang.minecraftpe',
    category: 'Jogos',
    packageName: 'com.mojang.minecraftpe',
    platform: 'Android Nativo',
    extension: '.apk',
    sizeBytes: 0,
    collection: 'Mundo Voxel',
    coverImage: './assets/aistudio/file_000000008970820e88d11fbd7e8df835_3cdfd5fa.png',
    accentColor: '#22C55E',
    favorite: true,
    description: 'Atalho com perfil Pocket Vibrant e detecção de pacote para APK Android.',
  },
  {
    id: 'winlator-pc',
    title: 'Winlator PC Bridge',
    subtitle: 'Emulador Windows/x86 · com.winlator',
    category: 'Emuladores PC/Console',
    packageName: 'com.winlator',
    platform: 'PC Windows (Wine/Box64)',
    extension: '.exe',
    sizeBytes: 0,
    collection: 'Emulação Externa',
    coverImage: './src/assets/images/console_pocket_mini_1796421234127.jpg',
    accentColor: '#38BDF8',
    favorite: false,
    emulatorTarget: 'PC Windows / Wine Box64',
    description: 'Lança contêineres PC dentro do celular via intent Android quando instalado.',
  },
  {
    id: 'retroarch-hub',
    title: 'RetroArch Multi-Console',
    subtitle: 'Emulador SNES / GBA / PS1 · com.retroarch',
    category: 'Emuladores PC/Console',
    packageName: 'com.retroarch',
    platform: 'Multi-Console',
    extension: '.sfc',
    sizeBytes: 0,
    collection: 'Retrô 16/32-Bit',
    coverImage: './src/assets/images/hero_nexus_mascot_1796421233071.jpg',
    accentColor: '#A855F7',
    favorite: false,
    emulatorTarget: 'SNES · GBA · N64 · PS1',
    description: 'Integração Retro Engine com perfis de controle D-Pad e baixa latência.',
  },
  {
    id: 'nova-archive',
    title: 'Nova Archive Manager',
    subtitle: 'Gerenciador .nexus / .zip · com.novalabs.archive',
    category: 'Apps IA',
    packageName: 'com.novalabs.archive',
    platform: 'Utilitário NEXUS',
    extension: '.nexus',
    sizeBytes: 2048,
    collection: 'Ferramentas Sistema',
    coverImage: './assets/aistudio/1791674255154_4820d50f.png',
    accentColor: '#65E61C',
    favorite: true,
    description: 'Compactação e extração modular integrada ao NEXUS File OS.',
  },
];

function makeFile(id: string, name: string, folder: string, content: string, dependencies: string[] = [], favorite = false): VirtualNexusFile {
  const ext = name.slice(name.lastIndexOf('.')).toLowerCase();
  return {
    id,
    name,
    folder,
    ext,
    sizeBytes: new Blob([content]).size,
    updatedAt: '2026-12-04',
    content,
    dependencies,
    hash: computeContentHash(content),
    favorite,
  };
}

export const INITIAL_NEXUS_FILES: VirtualNexusFile[] = [
  makeFile(
    'f1',
    'WORLD_FOREST.ncmd',
    'nexus/commands',
    `PACKAGE "PocketMine.ForestUltra"\nVERSION "2.0"\nREQUIRES runtime >= 1.0\nCAPABILITIES:\n  read_project\n  load_world_assets\n  apply_visual_profile\n  apply_perf_profile\n  index_knowledge_graph\n\nTASK "LoadForestWorld":\n  VALIDATE_PACKAGE\n  CHECK_DEPENDENCIES\n  LOAD_WORLD_ASSETS forest\n  APPLY_VISUAL_PROFILE voxel_vivid\n  APPLY_PERF_PROFILE BALANCED\n  INDEX_GRAPH\n  VERIFY_RESULT`,
    ['FOREST_BIOME.nworld', 'VOXEL_VIVID.nfx'],
    true
  ),
  makeFile(
    'f2',
    'FOREST_BIOME.nworld',
    'nexus/worlds',
    JSON.stringify({ worldName: 'Floresta Esmeralda', biome: 'forest', seed: 784210, waterTint: '#00e5ff', fogDensity: 0.014 }, null, 2),
    ['VOXEL_TERRAIN.ntex']
  ),
  makeFile(
    'f3',
    'VOXEL_VIVID.nfx',
    'nexus/shaders',
    JSON.stringify({ preset: 'voxel_vivid', saturation: 1.45, contrast: 1.15, glow: 0.65, particles: 0.65 }, null, 2),
    ['WATER_RIPPLE.nshader']
  ),
  makeFile(
    'f4',
    'WATER_RIPPLE.nshader',
    'nexus/shaders',
    JSON.stringify({ shaderName: 'VoxelWaterGLSL', uniforms: { uTime: 'float', uGlow: 0.65, uColor: '#00e5ff' } }, null, 2),
    []
  ),
  makeFile(
    'f5',
    'VOXEL_TERRAIN.ntex',
    'nexus/textures',
    JSON.stringify({ tileSize: 16, palette: ['#65e61c', '#16a34a', '#573b24', '#00e5ff'] }, null, 2),
    []
  ),
  makeFile(
    'f6',
    'MOTO_E40_PERF.nperf',
    'nexus/profiles',
    JSON.stringify({ profile: 'POCKET_PERFORMANCE', targetFps: 60, particleBudget: 120, shadowMap: false }, null, 2),
    []
  ),
  makeFile(
    'f7',
    'SUPERPHONE_CORE.nexus',
    'nexus/packages',
    JSON.stringify({ package: 'Nexus.SuperPhoneOS', version: '2.0.0', capabilities: ['read_project', 'load_world_assets', 'apply_visual_profile'], modules: ['NEXUS_SHELL', 'POCKET_MINE', 'ASCENSION_CORE'] }, null, 2),
    ['WORLD_FOREST.ncmd', 'MOTO_E40_PERF.nperf'],
    true
  ),
  makeFile(
    'f8',
    'ANDROID_BRIDGE.nbridge',
    'nexus/android',
    JSON.stringify({ allowedMethods: ['getDeviceDiagnostics', 'listLaunchableApps', 'launchApp', 'openSystemSettings'], requireUserConsent: true }, null, 2),
    []
  ),
];
