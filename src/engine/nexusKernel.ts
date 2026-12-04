import { computeContentHash } from './fileFormats';

export type NexusCapability =
  | 'read_project'
  | 'load_world_assets'
  | 'apply_visual_profile'
  | 'apply_perf_profile'
  | 'index_knowledge_graph'
  | 'export_apk_blueprint'
  | 'enhance_ai_prompt';

export const ALLOWED_COMMANDS = [
  'VALIDATE_PACKAGE',
  'CHECK_DEPENDENCIES',
  'LOAD_WORLD_ASSETS',
  'APPLY_VISUAL_PROFILE',
  'APPLY_PERF_PROFILE',
  'INDEX_GRAPH',
  'VERIFY_RESULT',
  'SNAPSHOT_STATE',
] as const;

export type AllowedCommand = (typeof ALLOWED_COMMANDS)[number];

export interface Token {
  type: 'KEYWORD' | 'STRING' | 'IDENT' | 'COLON' | 'NEWLINE';
  value: string;
  line: number;
}

export interface NexusDiagnostic {
  line: number;
  severity: 'error' | 'warning';
  message: string;
}

export interface NexusTaskAST {
  name: string;
  steps: { command: string; args: string[]; line: number }[];
}

export interface NexusProgramAST {
  packageName: string;
  version: string;
  requires: string[];
  capabilities: string[];
  tasks: NexusTaskAST[];
}

export interface UniversalIRInstruction {
  opId: string;
  opcode: AllowedCommand;
  args: string[];
  requiredCapability: NexusCapability;
  mutatesState: boolean;
}

export interface ContractVerification {
  passed: boolean;
  missingCapabilities: string[];
  rejectedCommands: string[];
  estimatedMemoryMb: number;
  warnings: string[];
}

export interface CompileResult {
  success: boolean;
  ast: NexusProgramAST | null;
  diagnostics: NexusDiagnostic[];
  contract: ContractVerification;
  ir: UniversalIRInstruction[];
}

export interface RecoverySnapshot {
  snapshotId: string;
  timestamp: string;
  hash: string;
  previousProfile: string;
  previousBiome: string;
  previousQuality: string;
}

export interface RuntimeState {
  activeVisualProfile: string;
  activeBiome: string;
  activePerfQuality: string;
  indexedNodes: number;
  lastRunPackage: string;
}

export interface ExecutionResult {
  success: boolean;
  executedOps: string[];
  snapshot: RecoverySnapshot;
  nextState: RuntimeState;
  error?: string;
}

const COMMAND_CAPABILITY_MAP: Record<AllowedCommand, { cap: NexusCapability; mutates: boolean }> = {
  VALIDATE_PACKAGE: { cap: 'read_project', mutates: false },
  CHECK_DEPENDENCIES: { cap: 'read_project', mutates: false },
  LOAD_WORLD_ASSETS: { cap: 'load_world_assets', mutates: true },
  APPLY_VISUAL_PROFILE: { cap: 'apply_visual_profile', mutates: true },
  APPLY_PERF_PROFILE: { cap: 'apply_perf_profile', mutates: true },
  INDEX_GRAPH: { cap: 'index_knowledge_graph', mutates: true },
  VERIFY_RESULT: { cap: 'read_project', mutates: false },
  SNAPSHOT_STATE: { cap: 'read_project', mutates: false },
};

export function tokenizeNexusScript(source: string): Token[] {
  const tokens: Token[] = [];
  const lines = source.split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const lineNum = i + 1;
    const raw = lines[i].trim();
    if (!raw || raw.startsWith('#') || raw.startsWith('//')) continue;

    const regex = /"([^"]*)"|(:)|([^\s:]+)/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(raw)) !== null) {
      if (match[1] !== undefined) {
        tokens.push({ type: 'STRING', value: match[1], line: lineNum });
      } else if (match[2]) {
        tokens.push({ type: 'COLON', value: ':', line: lineNum });
      } else if (match[3]) {
        const word = match[3];
        const upper = word.toUpperCase();
        if (['PACKAGE', 'VERSION', 'REQUIRES', 'CAPABILITIES', 'TASK'].includes(upper)) {
          tokens.push({ type: 'KEYWORD', value: upper, line: lineNum });
        } else {
          tokens.push({ type: 'IDENT', value: word, line: lineNum });
        }
      }
    }
    tokens.push({ type: 'NEWLINE', value: '\n', line: lineNum });
  }

  return tokens;
}

export function compileNexusScript(
  source: string,
  grantedCapabilities: NexusCapability[]
): CompileResult {
  const diagnostics: NexusDiagnostic[] = [];
  const tokens = tokenizeNexusScript(source);

  const ast: NexusProgramAST = {
    packageName: '',
    version: '',
    requires: [],
    capabilities: [],
    tasks: [],
  };

  let inCapabilities = false;
  let currentTask: NexusTaskAST | null = null;

  // Group tokens by line for clean deterministic parsing
  const lineGroups = new Map<number, Token[]>();
  for (const t of tokens) {
    if (t.type === 'NEWLINE') continue;
    const group = lineGroups.get(t.line) ?? [];
    group.push(t);
    lineGroups.set(t.line, group);
  }

  for (const [line, lineTokens] of lineGroups.entries()) {
    const head = lineTokens[0];
    if (!head) continue;

    if (head.type === 'KEYWORD') {
      inCapabilities = false;
      if (head.value === 'PACKAGE') {
        const str = lineTokens[1];
        if (!str || str.type !== 'STRING') {
          diagnostics.push({ line, severity: 'error', message: 'PACKAGE exige um nome entre aspas.' });
        } else {
          ast.packageName = str.value;
        }
      } else if (head.value === 'VERSION') {
        const str = lineTokens[1];
        if (!str || str.type !== 'STRING') {
          diagnostics.push({ line, severity: 'error', message: 'VERSION exige uma string de versão.' });
        } else {
          ast.version = str.value;
        }
      } else if (head.value === 'REQUIRES') {
        const rest = lineTokens.slice(1).filter((t) => t.type !== 'COLON').map((t) => t.value).join(' ');
        if (rest) ast.requires.push(rest);
      } else if (head.value === 'CAPABILITIES') {
        inCapabilities = true;
        currentTask = null;
      } else if (head.value === 'TASK') {
        const str = lineTokens[1];
        if (!str || str.type !== 'STRING') {
          diagnostics.push({ line, severity: 'error', message: 'TASK exige um nome entre aspas.' });
        } else {
          currentTask = { name: str.value, steps: [] };
          ast.tasks.push(currentTask);
        }
      }
      continue;
    }

    if (inCapabilities && !currentTask) {
      ast.capabilities.push(head.value);
      continue;
    }

    if (currentTask) {
      const cmd = head.value.toUpperCase();
      const args = lineTokens.slice(1).map((t) => t.value);
      currentTask.steps.push({ command: cmd, args, line });
    } else if (head.type === 'IDENT') {
      if (ast.requires.length > 0 && (head.value.includes('>=') || head.value === 'runtime')) {
        ast.requires.push(lineTokens.map((t) => t.value).join(' '));
      } else {
        diagnostics.push({
          line,
          severity: 'error',
          message: `Instrução fora de bloco TASK ou comando inválido: "${head.value}"`,
        });
      }
    }
  }

  if (!ast.packageName) {
    diagnostics.push({ line: 1, severity: 'error', message: 'Cabeçalho obrigatório PACKAGE ausente.' });
  }
  if (!ast.version) {
    diagnostics.push({ line: 1, severity: 'error', message: 'Cabeçalho obrigatório VERSION ausente.' });
  }
  if (ast.tasks.length === 0) {
    diagnostics.push({ line: 1, severity: 'error', message: 'Ao menos um bloco TASK deve ser declarado.' });
  }

  const missingCapabilities: string[] = [];
  const rejectedCommands: string[] = [];
  const warnings: string[] = [];
  const ir: UniversalIRInstruction[] = [];

  // Security & Contract Fabric validation
  for (const cap of ast.capabilities) {
    if (!grantedCapabilities.includes(cap as NexusCapability)) {
      missingCapabilities.push(cap);
      diagnostics.push({
        line: 1,
        severity: 'error',
        message: `Contract Fabric: capacidade "${cap}" não autorizada pelo sistema.`,
      });
    }
  }

  for (const task of ast.tasks) {
    for (let idx = 0; idx < task.steps.length; idx++) {
      const step = task.steps[idx];
      // Reject shell / arbitrary code attempts explicitly
      if (/(RM|EXEC|SHELL|ROOT|SUDO|EVAL|SYSTEM_UNLOCK|OVERCLOCK)/i.test(step.command)) {
        rejectedCommands.push(step.command);
        diagnostics.push({
          line: step.line,
          severity: 'error',
          message: `Segurança NEXUS: comando privilegiado ou arbitrário "${step.command}" bloqueado.`,
        });
        continue;
      }

      if (!ALLOWED_COMMANDS.includes(step.command as AllowedCommand)) {
        rejectedCommands.push(step.command);
        diagnostics.push({
          line: step.line,
          severity: 'error',
          message: `Comando desconhecido "${step.command}". Apenas operações declaradas do Runtime são aceitas.`,
        });
        continue;
      }

      const opcode = step.command as AllowedCommand;
      const meta = COMMAND_CAPABILITY_MAP[opcode];

      if (!grantedCapabilities.includes(meta.cap)) {
        if (!missingCapabilities.includes(meta.cap)) missingCapabilities.push(meta.cap);
        diagnostics.push({
          line: step.line,
          severity: 'error',
          message: `Permissão "${meta.cap}" necessária para executar ${opcode}.`,
        });
        continue;
      }

      ir.push({
        opId: `${task.name}#${idx + 1}`,
        opcode,
        args: step.args,
        requiredCapability: meta.cap,
        mutatesState: meta.mutates,
      });
    }
  }

  const hasErrors = diagnostics.some((d) => d.severity === 'error');
  const estimatedMemoryMb = 14 + ir.length * 4;

  return {
    success: !hasErrors,
    ast: hasErrors ? null : ast,
    diagnostics,
    contract: {
      passed: !hasErrors && missingCapabilities.length === 0 && rejectedCommands.length === 0,
      missingCapabilities,
      rejectedCommands,
      estimatedMemoryMb,
      warnings,
    },
    ir: hasErrors ? [] : ir,
  };
}

export function executeUniversalIR(
  packageName: string,
  ir: UniversalIRInstruction[],
  currentState: RuntimeState
): ExecutionResult {
  const snapshot: RecoverySnapshot = {
    snapshotId: `snap-${Date.now()}`,
    timestamp: new Date().toISOString(),
    hash: computeContentHash(JSON.stringify(currentState)),
    previousProfile: currentState.activeVisualProfile,
    previousBiome: currentState.activeBiome,
    previousQuality: currentState.activePerfQuality,
  };

  if (ir.length === 0) {
    return {
      success: false,
      executedOps: [],
      snapshot,
      nextState: currentState,
      error: 'Nenhuma instrução válida na Universal IR para executar.',
    };
  }

  const nextState: RuntimeState = {
    ...currentState,
    lastRunPackage: packageName,
  };
  const executedOps: string[] = [];

  for (const instr of ir) {
    switch (instr.opcode) {
      case 'LOAD_WORLD_ASSETS':
        nextState.activeBiome = instr.args[0] || nextState.activeBiome;
        break;
      case 'APPLY_VISUAL_PROFILE':
        nextState.activeVisualProfile = instr.args[0] || nextState.activeVisualProfile;
        break;
      case 'APPLY_PERF_PROFILE':
        nextState.activePerfQuality = instr.args[0] || nextState.activePerfQuality;
        break;
      case 'INDEX_GRAPH':
        nextState.indexedNodes += 1;
        break;
      default:
        break;
    }
    executedOps.push(`${instr.opId}:${instr.opcode}${instr.args.length ? `(${instr.args.join(', ')})` : ''}`);
  }

  return {
    success: true,
    executedOps,
    snapshot,
    nextState,
  };
}

export function rollbackToSnapshot(
  currentState: RuntimeState,
  snapshot: RecoverySnapshot
): RuntimeState {
  return {
    ...currentState,
    activeVisualProfile: snapshot.previousProfile,
    activeBiome: snapshot.previousBiome,
    activePerfQuality: snapshot.previousQuality,
  };
}
