import { useMemo, useState } from 'react';
import {
  FileCode2,
  Play,
  RotateCcw,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Network,
  ShieldCheck,
  Search,
  Download,
} from 'lucide-react';
import {
  NEXUS_FORMAT_SPECS,
  VirtualNexusFile,
  validateNexusFile,
  computeContentHash,
  getExtension,
} from '../engine/fileFormats';
import {
  compileNexusScript,
  executeUniversalIR,
  rollbackToSnapshot,
  NexusCapability,
  RuntimeState,
  RecoverySnapshot,
} from '../engine/nexusKernel';
import { buildKnowledgeGraph, getImpactedFiles } from '../engine/knowledgeGraph';

interface FileOsViewProps {
  files: VirtualNexusFile[];
  selectedFileId: string;
  runtimeState: RuntimeState;
  snapshots: RecoverySnapshot[];
  onSelectFile: (id: string) => void;
  onUpdateFileContent: (id: string, content: string) => void;
  onCreateFile: (file: VirtualNexusFile) => void;
  onDeleteFile: (id: string) => void;
  onRuntimeExecuted: (nextState: RuntimeState, snapshot: RecoverySnapshot, logEntry: string) => void;
  onRollback: (snapshot: RecoverySnapshot) => void;
}

const GRANTED_CAPS: NexusCapability[] = [
  'read_project',
  'load_world_assets',
  'apply_visual_profile',
  'apply_perf_profile',
  'index_knowledge_graph',
];

export function FileOsView({
  files,
  selectedFileId,
  runtimeState,
  snapshots,
  onSelectFile,
  onUpdateFileContent,
  onCreateFile,
  onDeleteFile,
  onRuntimeExecuted,
  onRollback,
}: FileOsViewProps) {
  const [subTab, setSubTab] = useState<'explorer' | 'formats' | 'graph'>('explorer');
  const [search, setSearch] = useState('');
  const [newName, setNewName] = useState('');
  const [newFormat, setNewFormat] = useState('.ncmd');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [compileMessage, setCompileMessage] = useState<string | null>(null);
  const [execLog, setExecLog] = useState<string[]>([]);

  const selectedFile = files.find((f) => f.id === selectedFileId) ?? files[0];
  const validation = useMemo(
    () => (selectedFile ? validateNexusFile(selectedFile) : null),
    [selectedFile]
  );

  const compilePreview = useMemo(() => {
    if (!selectedFile || selectedFile.ext !== '.ncmd') return null;
    return compileNexusScript(selectedFile.content, GRANTED_CAPS);
  }, [selectedFile]);

  const knowledgeGraph = useMemo(() => buildKnowledgeGraph(files), [files]);

  const filteredFiles = files.filter(
    (f) =>
      f.name.toLowerCase().includes(search.toLowerCase()) ||
      f.ext.toLowerCase().includes(search.toLowerCase()) ||
      f.folder.toLowerCase().includes(search.toLowerCase())
  );

  const handleCreateFile = () => {
    const cleanBase = newName.trim().replace(/[^a-zA-Z0-9_-]/g, '_');
    if (!cleanBase) return;
    const filename = cleanBase.endsWith(newFormat) ? cleanBase : `${cleanBase}${newFormat}`;
    let defaultContent = '';
    if (newFormat === '.ncmd') {
      defaultContent = `PACKAGE "User.${cleanBase}"\nVERSION "1.0"\nCAPABILITIES:\n  read_project\n  apply_visual_profile\n\nTASK "ApplyTheme":\n  VALIDATE_PACKAGE\n  APPLY_VISUAL_PROFILE crystal_depth\n  VERIFY_RESULT`;
    } else if (newFormat === '.nworld') {
      defaultContent = JSON.stringify({ worldName: cleanBase, biome: 'cavern', seed: 99104 }, null, 2);
    } else if (newFormat === '.nfx') {
      defaultContent = JSON.stringify({ preset: 'custom_engine', saturation: 1.4, glow: 0.8 }, null, 2);
    } else {
      defaultContent = JSON.stringify({ id: cleanBase, format: newFormat, createdAt: new Date().toISOString() }, null, 2);
    }

    const created: VirtualNexusFile = {
      id: `f-${Date.now()}`,
      name: filename,
      folder: 'nexus/user',
      ext: getExtension(filename),
      sizeBytes: new Blob([defaultContent]).size,
      updatedAt: new Date().toISOString().slice(0, 10),
      content: defaultContent,
      dependencies: [],
      hash: computeContentHash(defaultContent),
    };
    onCreateFile(created);
    onSelectFile(created.id);
    setNewName('');
  };

  const handleCompileAndRun = () => {
    if (!selectedFile) return;
    if (selectedFile.ext !== '.ncmd') {
      const check = validateNexusFile(selectedFile);
      setCompileMessage(
        check.valid
          ? `Arquivo ${selectedFile.name} validado com integridade (${selectedFile.hash}).`
          : `Falha na validação: ${check.errors.join(' ')}`
      );
      return;
    }

    const compiled = compileNexusScript(selectedFile.content, GRANTED_CAPS);
    if (!compiled.success || !compiled.ast) {
      setCompileMessage(
        `Compilação bloqueada (${compiled.diagnostics.length} erro(s)): ${compiled.diagnostics[0]?.message ?? 'Erro sintático'}`
      );
      return;
    }

    const exec = executeUniversalIR(compiled.ast.packageName, compiled.ir, runtimeState);
    if (exec.success) {
      setExecLog(exec.executedOps);
      setCompileMessage(`Universal IR executada com sucesso para ${compiled.ast.packageName}. Snapshot salvo.`);
      onRuntimeExecuted(
        exec.nextState,
        exec.snapshot,
        `${compiled.ast.packageName}: ${exec.executedOps.length} ops`
      );
    }
  };

  const handleExportSingleFile = () => {
    if (!selectedFile) return;
    const blob = new Blob([selectedFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = selectedFile.name;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header & Sub-Navigation */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <img
            src="./assets/aistudio/1791674255154_4820d50f.png"
            alt="Nova Archive NEXUS File OS"
            referrerPolicy="no-referrer"
            className="w-11 h-11 rounded-xl object-cover border border-lime-400/40"
          />
          <div>
            <h1 className="text-2xl font-extrabold text-white">NEXUS File OS · Compilador & Grafo</h1>
            <p className="text-xs text-slate-400">
              {NEXUS_FORMAT_SPECS.length} formatos próprios · Universal IR · Contract Fabric · Recovery Engine
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSubTab('explorer')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
              subTab === 'explorer' ? 'bg-cyan-400 text-slate-950' : 'bg-[#0b1936] text-slate-300 border border-white/10'
            }`}
          >
            Gerenciador & Compilador
          </button>
          <button
            type="button"
            onClick={() => setSubTab('formats')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
              subTab === 'formats' ? 'bg-cyan-400 text-slate-950' : 'bg-[#0b1936] text-slate-300 border border-white/10'
            }`}
          >
            32+ Formatos NEXUS
          </button>
          <button
            type="button"
            onClick={() => setSubTab('graph')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
              subTab === 'graph' ? 'bg-cyan-400 text-slate-950' : 'bg-[#0b1936] text-slate-300 border border-white/10'
            }`}
          >
            Grafo & Recuperação
          </button>
        </div>
      </div>

      {subTab === 'explorer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: File List + New File */}
          <div className="lg:col-span-4 rounded-2xl border border-white/10 bg-[#0b1936] p-5 space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filtrar arquivos ou extensões..."
                aria-label="Filtrar arquivos"
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#071124] border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Novo arquivo..."
                aria-label="Nome do novo arquivo"
                className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#071124] border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400"
              />
              <select
                value={newFormat}
                onChange={(e) => setNewFormat(e.target.value)}
                aria-label="Extensão do novo arquivo"
                className="px-2 py-2 rounded-lg bg-[#071124] border border-white/10 text-xs font-mono text-lime-300"
              >
                {NEXUS_FORMAT_SPECS.slice(0, 12).map((s) => (
                  <option key={s.ext} value={s.ext}>
                    {s.ext}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleCreateFile}
                aria-label="Criar arquivo"
                className="px-3 py-2 rounded-lg bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-bold cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
              {filteredFiles.map((f) => {
                const active = selectedFile?.id === f.id;
                return (
                  <div
                    key={f.id}
                    className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border transition-colors ${
                      active
                        ? 'bg-[#122b5e] border-cyan-400/50'
                        : 'bg-[#081329] border-white/5 hover:border-white/15'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectFile(f.id);
                        setCompileMessage(null);
                      }}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <div className="text-xs font-bold text-white truncate">{f.name}</div>
                      <div className="text-[11px] font-mono text-slate-400 truncate">
                        {f.folder} · {f.sizeBytes} B
                      </div>
                    </button>

                    {confirmDeleteId === f.id ? (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteFile(f.id);
                          setConfirmDeleteId(null);
                        }}
                        className="px-2 py-1 rounded bg-rose-500 text-white text-[11px] font-bold cursor-pointer shrink-0"
                      >
                        Confirmar
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(f.id)}
                        aria-label={`Excluir ${f.name}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Editor + Compiler + Contract Fabric + Universal IR */}
          <div className="lg:col-span-8 rounded-2xl border border-white/10 bg-[#0b1936] p-6 space-y-4">
            {selectedFile ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <FileCode2 className="w-4 h-4 text-cyan-300 shrink-0" />
                      <h2 className="text-base font-bold text-white truncate">{selectedFile.name}</h2>
                    </div>
                    <p className="text-[11px] font-mono text-slate-400 mt-0.5 tabular-nums">
                      Hash: {selectedFile.hash} · Atualizado: {selectedFile.updatedAt}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleExportSingleFile}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#081329] hover:bg-[#0f2247] border border-white/15 text-xs font-semibold text-slate-200 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Baixar
                    </button>
                    <button
                      type="button"
                      onClick={handleCompileAndRun}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-bold cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      {selectedFile.ext === '.ncmd' ? 'Compilar & Executar IR' : 'Validar Contrato'}
                    </button>
                  </div>
                </div>

                <textarea
                  value={selectedFile.content}
                  onChange={(e) => onUpdateFileContent(selectedFile.id, e.target.value)}
                  aria-label={`Conteúdo de ${selectedFile.name}`}
                  rows={11}
                  spellCheck={false}
                  className="w-full rounded-xl bg-[#071124] border border-white/15 p-4 font-mono text-xs text-cyan-100 leading-relaxed focus:outline-none focus:border-cyan-400"
                />

                {compileMessage && (
                  <div
                    className={`rounded-xl border px-4 py-3 text-xs font-medium ${
                      compilePreview?.success === false || validation?.valid === false
                        ? 'bg-rose-500/10 border-rose-400/35 text-rose-200'
                        : 'bg-lime-500/10 border-lime-400/35 text-lime-200'
                    }`}
                  >
                    {compileMessage}
                  </div>
                )}

                {/* Validation & IR Diagnostics */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                  <div className="rounded-xl border border-white/10 bg-[#081329] p-4 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-white">
                      <ShieldCheck className="w-4 h-4 text-lime-400" />
                      Validação & Security Fabric
                    </div>
                    {validation?.errors.length ? (
                      <ul className="space-y-1 text-xs text-rose-300">
                        {validation.errors.map((err, i) => (
                          <li key={i}>• {err}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-lime-300">
                        Formato verificado ({validation?.spec?.name || 'Texto'}) · Sem traversal ou executáveis.
                      </p>
                    )}

                    {compilePreview && !compilePreview.success && (
                      <ul className="space-y-1 text-xs text-rose-300 pt-1">
                        {compilePreview.diagnostics.map((d, i) => (
                          <li key={i}>
                            Linha {d.line}: {d.message}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="rounded-xl border border-white/10 bg-[#081329] p-4 space-y-2">
                    <div className="text-xs font-bold text-white">Universal IR & Execução</div>
                    {compilePreview?.success ? (
                      <div className="space-y-1 font-mono text-[11px] text-cyan-200 max-h-28 overflow-y-auto">
                        {compilePreview.ir.map((op) => (
                          <div key={op.opId}>
                            {op.opId} → {op.opcode} ({op.args.join(' ') || 'no-args'})
                          </div>
                        ))}
                      </div>
                    ) : execLog.length > 0 ? (
                      <div className="space-y-1 font-mono text-[11px] text-lime-300">
                        {execLog.map((e, i) => (
                          <div key={i}>✓ {e}</div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400">
                        Selecione um script <code className="text-cyan-300">.ncmd</code> para gerar instruções Universal IR verificáveis.
                      </p>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-400">Nenhum arquivo selecionado.</p>
            )}
          </div>
        </div>
      )}

      {subTab === 'formats' && (
        <div className="rounded-2xl border border-white/10 bg-[#0b1936] p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-white">
              Ecossistema de {NEXUS_FORMAT_SPECS.length} Formatos Proprietários NEXUS
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Cada extensão possui cabeçalho mágico versionado, política de segurança e campos obrigatórios validados pelo Kernel.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {NEXUS_FORMAT_SPECS.map((spec) => (
              <div key={spec.ext} className="rounded-xl border border-white/10 bg-[#081329] p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-bold text-lime-400">{spec.ext}</span>
                  <span className="text-[11px] font-mono text-cyan-300">
                    v{spec.version} · {spec.magicHeader}
                  </span>
                </div>
                <div className="text-sm font-bold text-white">{spec.name}</div>
                <p className="text-xs text-slate-400 leading-relaxed">{spec.description}</p>
                <div className="text-[11px] text-slate-500 pt-1">
                  {spec.category} · {spec.safety}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'graph' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#0b1936] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Network className="w-4 h-4 text-cyan-300" />
              <h2 className="text-base font-bold text-white">Project Knowledge Graph (Dependências & Impacto)</h2>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-[#081329] border border-white/10 p-3">
                <div className="text-lg font-bold font-mono tabular-nums text-white">{knowledgeGraph.nodes.length}</div>
                <div className="text-[11px] text-slate-400">Nós Indexados</div>
              </div>
              <div className="rounded-xl bg-[#081329] border border-white/10 p-3">
                <div className="text-lg font-bold font-mono tabular-nums text-cyan-300">{knowledgeGraph.edges.length}</div>
                <div className="text-[11px] text-slate-400">Conexões</div>
              </div>
              <div className="rounded-xl bg-[#081329] border border-white/10 p-3">
                <div className="text-lg font-bold font-mono tabular-nums text-amber-300">
                  {knowledgeGraph.missingDependencies.length}
                </div>
                <div className="text-[11px] text-slate-400">Deps Ausentes</div>
              </div>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto">
              {knowledgeGraph.nodes.map((node) => {
                const impacted = getImpactedFiles(files, node.name);
                return (
                  <div
                    key={node.id}
                    className="rounded-xl bg-[#081329] border border-white/10 p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{node.name}</div>
                      <div className="text-[11px] text-slate-400">
                        Impacta: {impacted.length > 0 ? impacted.join(', ') : 'nenhum dependente'}
                      </div>
                    </div>
                    {node.missingDependencies.length > 0 ? (
                      <span className="inline-flex items-center gap-1 text-xs text-amber-300 shrink-0">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Falta dep.
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs text-lime-400 shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Íntegro
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#0b1936] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-lime-400" />
              <h2 className="text-base font-bold text-white">Recovery Engine (Snapshots Reversíveis)</h2>
            </div>
            <p className="text-xs text-slate-400">
              Estado atual: <span className="text-cyan-300 font-mono">{runtimeState.activeBiome}</span> ·{' '}
              <span className="text-lime-300 font-mono">{runtimeState.activeVisualProfile}</span>
            </p>
            {snapshots.length === 0 ? (
              <p className="text-xs text-slate-400 bg-[#081329] border border-white/10 rounded-xl p-4">
                Execute um script <code className="text-cyan-300">.ncmd</code> na aba anterior para criar pontos de restauração automáticos.
              </p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {snapshots.map((snap) => (
                  <div
                    key={snap.snapshotId}
                    className="rounded-xl bg-[#081329] border border-white/10 p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-mono text-white truncate">{snap.hash}</div>
                      <div className="text-[11px] text-slate-400">
                        Anterior: {snap.previousBiome} · {snap.previousProfile}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const restored = rollbackToSnapshot(runtimeState, snap);
                        void restored;
                        onRollback(snap);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-bold shrink-0 cursor-pointer"
                    >
                      Restaurar
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
