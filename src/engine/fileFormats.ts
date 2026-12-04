export type FormatSafety = 'DECLARATIVE' | 'ASSET_CONTAINER' | 'BRIDGE_CONFIG' | 'SANDBOXED_GAME';

export interface NexusFormatSpec {
  ext: string;
  name: string;
  category: 'Core' | '3D & Shaders' | 'Android & Bridge' | 'Games & AI' | 'Security & Recovery';
  version: string;
  magicHeader: string;
  safety: FormatSafety;
  description: string;
  requiredFields: string[];
}

export const NEXUS_FORMAT_SPECS: NexusFormatSpec[] = [
  { ext: '.nexus', name: 'Universal Capability Package', category: 'Core', version: '2.0', magicHeader: 'NUCP_V2', safety: 'DECLARATIVE', description: 'Contêiner principal unificando manifesto, ativos, shaders e tarefas.', requiredFields: ['package', 'version', 'capabilities'] },
  { ext: '.nmod', name: 'Pocket Mine Mod Bundle', category: 'Games & AI', version: '1.4', magicHeader: 'NMOD_V1', safety: 'ASSET_CONTAINER', description: 'Modificação declarativa de biomas, blocos e regras visuais.', requiredFields: ['modId', 'targetEngine', 'assets'] },
  { ext: '.ncmd', name: 'Command Fabric Script', category: 'Core', version: '2.1', magicHeader: 'NCMD_IR', safety: 'DECLARATIVE', description: 'Script compilado para Universal IR com validação de contrato.', requiredFields: ['PACKAGE', 'VERSION', 'TASK'] },
  { ext: '.nworld', name: 'Voxel World Scene', category: '3D & Shaders', version: '1.3', magicHeader: 'NWORLD', safety: 'ASSET_CONTAINER', description: 'Dados de terreno cúbico, árvores, rios e iluminação.', requiredFields: ['worldName', 'biome', 'seed'] },
  { ext: '.n3d', name: '3D Composite Geometry', category: '3D & Shaders', version: '1.2', magicHeader: 'N3D_GRP', safety: 'ASSET_CONTAINER', description: 'Referência de modelos compostos Three.js (THREE.Group).', requiredFields: ['meshId', 'parts'] },
  { ext: '.nfx', name: 'GLSL Shader Profile', category: '3D & Shaders', version: '1.5', magicHeader: 'NFX_GLSL', safety: 'DECLARATIVE', description: 'Parâmetros de saturação, contraste, glow e densidade de partículas.', requiredFields: ['preset', 'saturation', 'glow'] },
  { ext: '.nperf', name: 'DevBoost Performance Profile', category: 'Android & Bridge', version: '1.2', magicHeader: 'NPERF', safety: 'DECLARATIVE', description: 'Ajuste interno de renderização, animações e economia térmica.', requiredFields: ['profile', 'targetFps', 'particleBudget'] },
  { ext: '.nmanifest', name: 'Capability Manifest', category: 'Core', version: '2.0', magicHeader: 'NMAN_2', safety: 'DECLARATIVE', description: 'Metadados, versão mínima de runtime e dependências declaradas.', requiredFields: ['id', 'runtimeMin', 'requires'] },
  { ext: '.nstate', name: 'Recovery State Snapshot', category: 'Security & Recovery', version: '1.1', magicHeader: 'NSTATE', safety: 'DECLARATIVE', description: 'Estado salvo antes de mutações para reversão segura.', requiredFields: ['snapshotId', 'timestamp', 'hash'] },
  { ext: '.npkg', name: 'Signed Sub-Package', category: 'Core', version: '1.0', magicHeader: 'NPKG_S', safety: 'ASSET_CONTAINER', description: 'Subpacote modular verificável por hash SHA-256.', requiredFields: ['package', 'sha256'] },
  { ext: '.nshader', name: 'Custom Fragment Pipeline', category: '3D & Shaders', version: '1.1', magicHeader: 'NSHD_1', safety: 'DECLARATIVE', description: 'Uniforms e passes GLSL seguros aplicados ao motor NEXUS.', requiredFields: ['shaderName', 'uniforms'] },
  { ext: '.nrom', name: 'Retro Engine Descriptor', category: 'Games & AI', version: '1.0', magicHeader: 'NROM_D', safety: 'DECLARATIVE', description: 'Metadados de compatibilidade para emuladores instalados.', requiredFields: ['title', 'system', 'emulatorPackage'] },
  { ext: '.niso', name: 'Console Image Index', category: 'Games & AI', version: '1.0', magicHeader: 'NISO_IDX', safety: 'DECLARATIVE', description: 'Índice leve de capas e perfis de controle para ISOs locais.', requiredFields: ['gameId', 'platform'] },
  { ext: '.napk', name: 'Android APK Blueprint', category: 'Android & Bridge', version: '1.3', magicHeader: 'NAPK_BP', safety: 'BRIDGE_CONFIG', description: 'Projeto Gradle, Manifesto e Bridge Kotlin pronto para GitHub Actions.', requiredFields: ['applicationId', 'minSdk', 'targetSdk'] },
  { ext: '.naudio', name: 'WebAudio Synth Patch', category: '3D & Shaders', version: '1.0', magicHeader: 'NAUD_1', safety: 'DECLARATIVE', description: 'Sintetizador procedural chiptune/voxel para feedback tátil.', requiredFields: ['waveform', 'gain'] },
  { ext: '.ntex', name: 'Procedural Canvas Texture', category: '3D & Shaders', version: '1.2', magicHeader: 'NTEX_P', safety: 'ASSET_CONTAINER', description: 'Gerador procedural de texturas de grama, pedra, madeira e minério.', requiredFields: ['tileSize', 'palette'] },
  { ext: '.nbiome', name: 'Biome Rule Definition', category: '3D & Shaders', version: '1.1', magicHeader: 'NBIOME', safety: 'DECLARATIVE', description: 'Regras de neblina, sol, cor da água e vegetação voxel.', requiredFields: ['biomeId', 'fogColor', 'waterTint'] },
  { ext: '.nlogic', name: 'Automation Flow Graph', category: 'Core', version: '1.0', magicHeader: 'NLOGIC', safety: 'DECLARATIVE', description: 'Fluxo visual de automação encadeando tarefas autorizadas.', requiredFields: ['nodes', 'edges'] },
  { ext: '.nbridge', name: 'Android Bridge Allowlist', category: 'Android & Bridge', version: '1.4', magicHeader: 'NBRG_1', safety: 'BRIDGE_CONFIG', description: 'Lista de métodos nativos permitidos entre WebView e Kotlin.', requiredFields: ['allowedMethods', 'requireUserConsent'] },
  { ext: '.nscript', name: 'ADB Non-Root Preset', category: 'Android & Bridge', version: '1.1', magicHeader: 'NSCR_ADB', safety: 'BRIDGE_CONFIG', description: 'Comandos opcionais ADB/Shizuku documentados para Moto E40.', requiredFields: ['commands', 'requiresAdb'] },
  { ext: '.npolicy', name: 'Contract Fabric Policy', category: 'Security & Recovery', version: '2.0', magicHeader: 'NPOL_2', safety: 'DECLARATIVE', description: 'Contrato de pré-condições, limites de memória e pós-condições.', requiredFields: ['moduleId', 'maxMemoryMb', 'permissions'] },
  { ext: '.ngraph', name: 'Project Knowledge Index', category: 'Core', version: '1.1', magicHeader: 'NGRAPH', safety: 'DECLARATIVE', description: 'Grafo local de dependências e análise de impacto.', requiredFields: ['nodes', 'dependencies'] },
  { ext: '.nbackup', name: 'Incremental Vault Snapshot', category: 'Security & Recovery', version: '1.0', magicHeader: 'NBKP_1', safety: 'DECLARATIVE', description: 'Backup compacto de temas, jogos HTML e scripts do usuário.', requiredFields: ['backupId', 'items'] },
  { ext: '.nboot', name: 'Launcher Boot Sequence', category: 'Android & Bridge', version: '1.0', magicHeader: 'NBOOT', safety: 'DECLARATIVE', description: 'Ordem de inicialização adaptativa baseada em hardware detectado.', requiredFields: ['qualityTier', 'preloadModules'] },
  { ext: '.ninput', name: 'Gamepad Mapping Profile', category: 'Games & AI', version: '1.1', magicHeader: 'NINP_1', safety: 'DECLARATIVE', description: 'Mapeamento D-Pad/Bluetooth para jogos e navegação do launcher.', requiredFields: ['layout', 'bindings'] },
  { ext: '.nai', name: 'AI Evolution Enhancer', category: 'Games & AI', version: '2.0', magicHeader: 'NAI_EVO', safety: 'DECLARATIVE', description: 'Perfil de aprimoramento de prompts e geração para ChatGPT/Gemini.', requiredFields: ['targetApp', 'systemDirective'] },
  { ext: '.ngame', name: 'Playable HTML5 Game Pack', category: 'Games & AI', version: '1.5', magicHeader: 'NGAME_H5', safety: 'SANDBOXED_GAME', description: 'Jogo HTML5/Canvas completo executado em sandbox isolado.', requiredFields: ['title', 'htmlEntry'] },
  { ext: '.nui', name: 'Cyber-Cartoon Theme Skin', category: '3D & Shaders', version: '1.3', magicHeader: 'NUI_THM', safety: 'DECLARATIVE', description: 'Paleta cobalto/ciano/lima, bordas voxel e tipografia.', requiredFields: ['themeName', 'primaryHex', 'accentHex'] },
  { ext: '.ncache', name: 'Adaptive Asset Cache', category: 'Security & Recovery', version: '1.0', magicHeader: 'NCAC_1', safety: 'DECLARATIVE', description: 'Cache controlado com limpeza segura sem apagar arquivos pessoais.', requiredFields: ['maxEntries', 'ttlSeconds'] },
  { ext: '.nlog', name: 'Structured Audit Trail', category: 'Security & Recovery', version: '1.2', magicHeader: 'NLOG_A', safety: 'DECLARATIVE', description: 'Registro estruturado de operações, falhas e verificações.', requiredFields: ['entries'] },
  { ext: '.nsync', name: 'OTA Bridge Release Spec', category: 'Android & Bridge', version: '1.1', magicHeader: 'NSYNC_O', safety: 'DECLARATIVE', description: 'Manifesto de verificação de versão do próprio aplicativo NEXUS.', requiredFields: ['versionCode', 'sha256', 'changelog'] },
  { ext: '.nbootimg', name: 'Splash & Launcher Banner', category: '3D & Shaders', version: '1.0', magicHeader: 'NBIMG', safety: 'ASSET_CONTAINER', description: 'Configuração de tela inicial e papel de parede animado.', requiredFields: ['assetPath', 'aspectRatio'] },
];

export interface VirtualNexusFile {
  id: string;
  name: string;
  folder: string;
  ext: string;
  sizeBytes: number;
  updatedAt: string;
  content: string;
  dependencies: string[];
  hash: string;
  favorite?: boolean;
}

export function getExtension(filename: string): string {
  const idx = filename.lastIndexOf('.');
  return idx >= 0 ? filename.slice(idx).toLowerCase() : '';
}

export function getFormatSpec(filenameOrExt: string): NexusFormatSpec | undefined {
  const ext = filenameOrExt.startsWith('.') ? filenameOrExt.toLowerCase() : getExtension(filenameOrExt);
  return NEXUS_FORMAT_SPECS.find((s) => s.ext === ext);
}

export interface PathValidationResult {
  valid: boolean;
  normalized: string;
  reason?: string;
}

export function validateSafePath(inputPath: string): PathValidationResult {
  const trimmed = inputPath.trim();
  if (!trimmed) {
    return { valid: false, normalized: '', reason: 'Caminho vazio não é permitido.' };
  }
  if (trimmed.includes('..') || trimmed.includes('\0') || trimmed.includes('\\')) {
    return { valid: false, normalized: '', reason: 'Traversal de diretório ou caractere proibido detectado.' };
  }
  if (/^[a-zA-Z]:/.test(trimmed) || trimmed.startsWith('/system') || trimmed.startsWith('/data/data')) {
    return { valid: false, normalized: '', reason: 'Diretório protegido do sistema bloqueado pela política sem root.' };
  }
  const normalized = trimmed.replace(/\/+/g, '/').replace(/^\/+/, '');
  return { valid: true, normalized };
}

export function computeContentHash(content: string): string {
  // Deterministic 64-bit FNV-1a style hex digest for local integrity checks
  let h1 = 0x811c9dc5;
  let h2 = 0x811c9dc5;
  for (let i = 0; i < content.length; i++) {
    const ch = content.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch ^ (i & 0xff);
    h2 = Math.imul(h2, 0x01000193);
  }
  const part1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `nx256-${part1}${part2}`;
}

export interface FileValidationReport {
  valid: boolean;
  knownFormat: boolean;
  spec?: NexusFormatSpec;
  errors: string[];
  warnings: string[];
}

export function validateNexusFile(file: Pick<VirtualNexusFile, 'name' | 'folder' | 'content' | 'sizeBytes'>): FileValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];

  const pathCheck = validateSafePath(`${file.folder}/${file.name}`);
  if (!pathCheck.valid && pathCheck.reason) {
    errors.push(pathCheck.reason);
  }

  if (file.sizeBytes > 10 * 1024 * 1024) {
    errors.push('Arquivo excede o limite de segurança de 10 MB para Moto E40.');
  }

  const ext = getExtension(file.name);
  if (['.exe', '.bat', '.sh', '.bin', '.so'].includes(ext)) {
    errors.push(`Formato executável não confiável (${ext}) rejeitado pela Security Fabric.`);
    return { valid: false, knownFormat: false, errors, warnings };
  }

  const spec = getFormatSpec(ext);
  if (!spec) {
    const allowedStandard = ['.json', '.html', '.glsl', '.kt', '.gradle', '.kts', '.xml', '.yml', '.md', '.txt'];
    if (!allowedStandard.includes(ext)) {
      warnings.push(`Formato desconhecido (${ext || 'sem extensão'}): tratado apenas como texto estático.`);
      return { valid: errors.length === 0, knownFormat: false, errors, warnings };
    }
    return { valid: errors.length === 0, knownFormat: true, errors, warnings };
  }

  // Validate required fields for declarative JSON or .ncmd scripts
  if (ext === '.ncmd') {
    if (!/PACKAGE\s+"[^"]+"/i.test(file.content)) errors.push('Falta declaração PACKAGE "<nome>" no script .ncmd.');
    if (!/VERSION\s+"[^"]+"/i.test(file.content)) errors.push('Falta declaração VERSION "<versão>" no script .ncmd.');
    if (!/TASK\s+"[^"]+"\s*:/i.test(file.content)) errors.push('Falta bloco TASK "<nome>": no script .ncmd.');
  } else if (file.content.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(file.content) as Record<string, unknown>;
      for (const field of spec.requiredFields) {
        if (!(field in parsed)) {
          errors.push(`Campo obrigatório ausente no formato ${spec.ext}: "${field}"`);
        }
      }
    } catch {
      errors.push(`JSON malformado dentro do arquivo ${spec.ext}.`);
    }
  } else if (ext === '.ngame') {
    if (!file.content.toLowerCase().includes('<canvas') && !file.content.toLowerCase().includes('<script')) {
      warnings.push('Arquivo .ngame não possui tag <canvas> ou <script> detectada.');
    }
  }

  return {
    valid: errors.length === 0,
    knownFormat: true,
    spec,
    errors,
    warnings,
  };
}
