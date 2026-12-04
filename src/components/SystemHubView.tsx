import { useState } from 'react';
import { Gauge, FolderTree, Sparkles, Puzzle, CheckCircle2, AlertTriangle } from 'lucide-react';
import { DeviceTelemetry } from '../hooks/useDeviceTelemetry';
import { VisionPresetId } from '../engine/visionEngine';
import { NexusThemeConfig, getThemeSurfaceClasses } from '../engine/themeEngine';
import { VirtualNexusFile } from '../engine/fileFormats';
import { RuntimeState, RecoverySnapshot } from '../engine/nexusKernel';
import { AiAppEvolver } from '../engine/seedData';
import { PlayableGame } from '../engine/builtinGames';
import { PerformanceView } from './PerformanceView';
import { FileOsView } from './FileOsView';
import { AiStudioView } from './AiStudioView';

interface SystemHubViewProps {
  telemetry: DeviceTelemetry;
  theme: NexusThemeConfig;
  measuredFps: number | null;
  activeDevProfile: string;
  runtimeErrors: string[];
  files: VirtualNexusFile[];
  selectedFileId: string;
  runtimeState: RuntimeState;
  snapshots: RecoverySnapshot[];
  aiApps: AiAppEvolver[];
  onApplyDevProfile: (profileId: string, visionId: VisionPresetId, reducedMotion: boolean) => void;
  onExportBackup: () => string;
  onImportBackup: (rawJson: string) => { ok: boolean; msg: string };
  onSelectFile: (id: string) => void;
  onUpdateFileContent: (id: string, content: string) => void;
  onCreateFile: (file: VirtualNexusFile) => void;
  onDeleteFile: (id: string) => void;
  onRuntimeExecuted: (nextState: RuntimeState, snapshot: RecoverySnapshot) => void;
  onRollback: (snap: RecoverySnapshot) => void;
  onToggleAiApp: (id: string) => void;
  onPlayGeneratedGame: (game: PlayableGame) => void;
  onSaveGameToLibrary: (game: PlayableGame) => void;
}

interface ExtensionContract {
  id: string;
  name: string;
  version: string;
  type: 'theme_pack' | 'shader_preset' | 'gamepad_layout';
  entry: string;
  permissions: string[];
}

export function SystemHubView(props: SystemHubViewProps) {
  const s = getThemeSurfaceClasses(props.theme);
  const [subTab, setSubTab] = useState<'perf' | 'files' | 'ai' | 'plugins'>('perf');
  const [plugins, setPlugins] = useState<ExtensionContract[]>([
    {
      id: 'ext.retroid.pocket',
      name: 'Retroid Pocket Mini Pack',
      version: '2026.1',
      type: 'theme_pack',
      entry: 'theme.json',
      permissions: ['read_theme', 'read_wallpaper'],
    },
    {
      id: 'ext.vision.crt',
      name: 'VISION X Retro Scanlines',
      version: '1.2',
      type: 'shader_preset',
      entry: 'vision_crt.json',
      permissions: ['apply_local_filter'],
    },
  ]);
  const [pluginJson, setPluginJson] = useState('');
  const [pluginFeedback, setPluginFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const handleRegisterExtension = () => {
    try {
      const parsed = JSON.parse(pluginJson) as Partial<ExtensionContract>;
      if (!parsed.id || !parsed.name || !parsed.version || !parsed.type) {
        setPluginFeedback({ ok: false, msg: 'Manifesto inválido: informe id, name, version e type.' });
        return;
      }
      if (!['theme_pack', 'shader_preset', 'gamepad_layout'].includes(parsed.type)) {
        setPluginFeedback({ ok: false, msg: 'Tipo não permitido (use theme_pack, shader_preset ou gamepad_layout).' });
        return;
      }
      const cleanPerms = Array.isArray(parsed.permissions)
        ? parsed.permissions.filter((p) => typeof p === 'string' && !/exec|root|shell/i.test(p))
        : [];
      setPlugins((prev) => [
        ...prev.filter((p) => p.id !== parsed.id),
        {
          id: parsed.id!,
          name: parsed.name!,
          version: parsed.version!,
          type: parsed.type!,
          entry: typeof parsed.entry === 'string' ? parsed.entry : 'manifest.json',
          permissions: cleanPerms,
        },
      ]);
      setPluginFeedback({ ok: true, msg: `Contrato de extensão "${parsed.name}" validado e registrado.` });
      setPluginJson('');
    } catch {
      setPluginFeedback({ ok: false, msg: 'JSON malformado — extensão rejeitada com segurança.' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation bar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-4">
        <button
          type="button"
          onClick={() => setSubTab('perf')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
            subTab === 'perf' ? 'bg-lime-400 text-slate-950' : `${props.theme.mode === 'claro' ? 'bg-white text-slate-900 border border-slate-200' : 'bg-[#0b1936] text-slate-200 border border-white/10'}`
          }`}
        >
          <Gauge className="w-4 h-4" />
          Desempenho & Android
        </button>

        <button
          type="button"
          onClick={() => setSubTab('files')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
            subTab === 'files' ? 'bg-cyan-400 text-slate-950' : `${props.theme.mode === 'claro' ? 'bg-white text-slate-900 border border-slate-200' : 'bg-[#0b1936] text-slate-200 border border-white/10'}`
          }`}
        >
          <FolderTree className="w-4 h-4" />
          Arquivos OS (.ncmd)
        </button>

        <button
          type="button"
          onClick={() => setSubTab('ai')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
            subTab === 'ai' ? 'bg-lime-400 text-slate-950' : `${props.theme.mode === 'claro' ? 'bg-white text-slate-900 border border-slate-200' : 'bg-[#0b1936] text-slate-200 border border-white/10'}`
          }`}
        >
          <Sparkles className="w-4 h-4" />
          Estúdio IA & Jogos HTML5
        </button>

        <button
          type="button"
          onClick={() => setSubTab('plugins')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
            subTab === 'plugins' ? 'bg-cyan-400 text-slate-950' : `${props.theme.mode === 'claro' ? 'bg-white text-slate-900 border border-slate-200' : 'bg-[#0b1936] text-slate-200 border border-white/10'}`
          }`}
        >
          <Puzzle className="w-4 h-4" />
          Extensões ({plugins.length})
        </button>
      </div>

      {subTab === 'perf' && (
        <PerformanceView
          telemetry={props.telemetry}
          theme={props.theme}
          measuredFps={props.measuredFps}
          activeDevProfile={props.activeDevProfile}
          runtimeErrors={props.runtimeErrors}
          onApplyDevProfile={props.onApplyDevProfile}
          onExportBackup={props.onExportBackup}
          onImportBackup={props.onImportBackup}
        />
      )}

      {subTab === 'files' && (
        <FileOsView
          files={props.files}
          selectedFileId={props.selectedFileId}
          runtimeState={props.runtimeState}
          snapshots={props.snapshots}
          onSelectFile={props.onSelectFile}
          onUpdateFileContent={props.onUpdateFileContent}
          onCreateFile={props.onCreateFile}
          onDeleteFile={props.onDeleteFile}
          onRuntimeExecuted={props.onRuntimeExecuted}
          onRollback={props.onRollback}
        />
      )}

      {subTab === 'ai' && (
        <AiStudioView
          aiApps={props.aiApps}
          onToggleAiApp={props.onToggleAiApp}
          onPlayGeneratedGame={props.onPlayGeneratedGame}
          onSaveGameToLibrary={props.onSaveGameToLibrary}
        />
      )}

      {subTab === 'plugins' && (
        <div className="space-y-6">
          <div>
            <h2 className={`text-xl font-extrabold ${s.textPrimary}`}>
              Sistema de Extensões e Contratos JSON Seguros
            </h2>
            <p className={`text-xs mt-1 ${s.textSecondary}`}>
              Registra pacotes declarativos de temas, shaders VISION X e layouts sem executar código remoto arbitrário
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {plugins.map((ext) => (
              <div key={ext.id} className={`${s.radiusClass} border ${s.cardBorder} ${s.cardBg} p-5 space-y-2`}>
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-bold text-sm ${s.textPrimary}`}>{ext.name}</span>
                  <span className="text-xs font-mono text-cyan-400">v{ext.version}</span>
                </div>
                <div className={`text-xs font-mono ${s.textSecondary}`}>
                  {ext.id} · {ext.type} · {ext.entry}
                </div>
                <div className="text-xs text-lime-400">
                  Permissões: {ext.permissions.join(', ') || 'Somente leitura'}
                </div>
              </div>
            ))}
          </div>

          <div className={`${s.radiusClass} border ${s.cardBorder} ${s.cardBg} p-5 space-y-3`}>
            <div className={`text-xs font-bold ${s.textPrimary}`}>Validar & Registrar Novo Manifesto JSON</div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={pluginJson}
                onChange={(e) => setPluginJson(e.target.value)}
                placeholder='{"id":"ext.custom","name":"Pack Retrô","version":"1.0","type":"shader_preset"}'
                className={`flex-1 rounded-lg border ${s.cardBorder} ${s.subCardBg} ${s.textPrimary} px-3 py-2 text-xs font-mono`}
              />
              <button
                type="button"
                onClick={handleRegisterExtension}
                className="px-4 py-2 rounded-lg bg-lime-400 text-slate-950 text-xs font-bold cursor-pointer shrink-0"
              >
                Validar Contrato
              </button>
            </div>
            {pluginFeedback && (
              <div className={`flex items-center gap-2 text-xs ${pluginFeedback.ok ? 'text-lime-400' : 'text-rose-400'}`}>
                {pluginFeedback.ok ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                <span>{pluginFeedback.msg}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
