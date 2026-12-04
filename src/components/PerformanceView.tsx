import { useState } from 'react';
import {
  Activity,
  BatteryCharging,
  Cpu,
  ShieldAlert,
  Zap,
  Download,
  Upload,
  Settings,
  AlertTriangle,
} from 'lucide-react';
import { DeviceTelemetry } from '../hooks/useDeviceTelemetry';
import { VISION_X_PRESETS, VisionPresetId } from '../engine/visionEngine';
import { NexusThemeConfig, getThemeSurfaceClasses } from '../engine/themeEngine';
import { getNativeBridge } from '../engine/emulatorHub';

interface PerformanceViewProps {
  telemetry: DeviceTelemetry;
  theme: NexusThemeConfig;
  measuredFps: number | null;
  activeDevProfile: string;
  runtimeErrors: string[];
  onApplyDevProfile: (profileId: string, visionId: VisionPresetId, reducedMotion: boolean) => void;
  onExportBackup: () => string;
  onImportBackup: (rawJson: string) => { ok: boolean; msg: string };
}

const PERFORMANCE_PROFILES: Array<{
  id: string;
  label: string;
  visionId: VisionPresetId;
  reducedMotion: boolean;
  summary: string;
}> = [
  {
    id: 'ECONOMICO',
    label: 'Econômico',
    visionId: 'moto_e40_eco',
    reducedMotion: true,
    summary: 'Reduz partículas 3D, brilho emissivo e ciclos de animação para poupar bateria e reduzir aquecimento.',
  },
  {
    id: 'EQUILIBRADO',
    label: 'Equilibrado',
    visionId: 'retroid_classic',
    reducedMotion: false,
    summary: 'Equilibra nitidez portátil com estabilidade em aparelhos intermediários e Moto E40.',
  },
  {
    id: 'ALTO',
    label: 'Alto (Visual)',
    visionId: 'pocket_vibrant',
    reducedMotion: false,
    summary: 'Ativa brilho emissivo elevado, partículas densas e saturação OLED vibrante.',
  },
  {
    id: 'PERSONALIZADO',
    label: 'Personalizado',
    visionId: 'vision_crisp',
    reducedMotion: false,
    summary: 'Mantém os ajustes manuais definidos no NEXUS VISION X e no Theme Studio.',
  },
];

export function PerformanceView({
  telemetry,
  theme,
  measuredFps,
  activeDevProfile,
  runtimeErrors,
  onApplyDevProfile,
  onExportBackup,
  onImportBackup,
}: PerformanceViewProps) {
  const s = getThemeSurfaceClasses(theme);
  const [backupMsg, setBackupMsg] = useState<string | null>(null);
  const [restoreText, setRestoreText] = useState('');
  const [androidActionMsg, setAndroidActionMsg] = useState<string | null>(null);

  const storageUsedKb = (() => {
    try {
      let total = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k) total += (localStorage.getItem(k) || '').length + k.length;
      }
      return (total / 1024).toFixed(1);
    } catch {
      return 'Indisponível';
    }
  })();

  const handleDownloadDiagnostics = () => {
    const report = {
      product: 'NEXUS RETROID X ULTRA',
      timestamp: new Date().toISOString(),
      activePerformanceProfile: activeDevProfile,
      measured3dFps: measuredFps ?? 'Não medido (Lab 3D fechado)',
      telemetry,
      localStorageUsedKb: storageUsedKb,
      runtimeErrors,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexus-diagnostics-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadBackup = () => {
    const json = onExportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexus-retroid-backup.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMsg('Backup completo das configurações NEXUS exportado.');
  };

  const openAndroidPanel = (panel: 'display' | 'battery' | 'wifi' | 'home' | 'apps') => {
    const bridge = getNativeBridge();
    if (bridge?.openSystemSettings) {
      bridge.openSystemSettings(panel);
      setAndroidActionMsg(`Painel Android "${panel}" solicitado ao sistema.`);
    } else {
      setAndroidActionMsg(
        `No navegador web, atalhos do Android (${panel}) ficam disponíveis após compilar e instalar o APK nativo.`
      );
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className={`text-2xl font-extrabold ${s.textPrimary}`}>
            NEXUS Performance Center & Ferramentas Android
          </h1>
          <p className={`text-xs mt-1 ${s.textSecondary}`}>
            Métricas reais do processo e navegador · Dados bloqueados por sandbox aparecem como &quot;Indisponível&quot;
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadDiagnostics}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-bold cursor-pointer self-start"
        >
          <Download className="w-3.5 h-3.5" />
          Exportar Diagnóstico JSON
        </button>
      </div>

      {/* Honest Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={`${s.radiusClass} border ${s.cardBorder} ${s.cardBg} p-5 space-y-1.5`}>
          <div className={`flex items-center justify-between text-xs ${s.textSecondary}`}>
            <span>Bateria (API Oficial)</span>
            <BatteryCharging className="w-4 h-4 text-lime-400" />
          </div>
          <div className={`text-2xl font-bold font-mono tabular-nums ${s.textPrimary}`}>
            {telemetry.batteryPct !== null ? `${telemetry.batteryPct}%` : 'Indisponível'}
          </div>
          <div className={`text-[11px] ${s.textSecondary}`}>
            {telemetry.batteryCharging === null
              ? 'Fonte: navigator.getBattery()'
              : telemetry.batteryCharging
                ? 'Carregando via USB/Tomada'
                : 'Em descarga na bateria'}
          </div>
        </div>

        <div className={`${s.radiusClass} border ${s.cardBorder} ${s.cardBg} p-5 space-y-1.5`}>
          <div className={`flex items-center justify-between text-xs ${s.textSecondary}`}>
            <span>Memória do Processo JS</span>
            <Activity className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-cyan-400">
            {telemetry.jsHeapUsedMb !== null ? `${telemetry.jsHeapUsedMb} MB` : 'Indisponível'}
          </div>
          <div className={`text-[11px] ${s.textSecondary}`}>
            {telemetry.jsHeapLimitMb !== null
              ? `Limite Heap: ${telemetry.jsHeapLimitMb} MB · Armaz.: ${storageUsedKb} KB`
              : `Armazenamento local: ${storageUsedKb} KB`}
          </div>
        </div>

        <div className={`${s.radiusClass} border ${s.cardBorder} ${s.cardBg} p-5 space-y-1.5`}>
          <div className={`flex items-center justify-between text-xs ${s.textSecondary}`}>
            <span>Hardware & Dispositivo</span>
            <Cpu className="w-4 h-4 text-lime-400" />
          </div>
          <div className={`text-2xl font-bold font-mono tabular-nums ${s.textPrimary}`}>
            {telemetry.cpuCores ?? '?'} Cores · {telemetry.deviceMemoryGb ?? '?'} GB
          </div>
          <div className={`text-[11px] truncate ${s.textSecondary}`}>
            {telemetry.platform} · Tela {telemetry.viewportSize}
          </div>
        </div>

        <div className={`${s.radiusClass} border ${s.cardBorder} ${s.cardBg} p-5 space-y-1.5`}>
          <div className={`flex items-center justify-between text-xs ${s.textSecondary}`}>
            <span>FPS Medido (Lab 3D)</span>
            <Zap className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-lime-400">
            {measuredFps !== null ? `${measuredFps} FPS` : 'Abra VISION X & 3D'}
          </div>
          <div className={`text-[11px] ${s.textSecondary}`}>
            Temperatura SoC: Indisponível sem ponte Android nativa
          </div>
        </div>
      </div>

      {/* Performance Profiles */}
      <section className="space-y-4">
        <div>
          <h2 className={`text-lg font-bold ${s.textPrimary}`}>Perfis de Desempenho Internos</h2>
          <p className={`text-xs ${s.textSecondary}`}>
            Ajustam parâmetros reais do motor 3D, partículas e animações da interface sem prometer overclock físico de hardware
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PERFORMANCE_PROFILES.map((p) => {
            const active = activeDevProfile === p.id;
            const vPreset = VISION_X_PRESETS.find((v) => v.id === p.visionId);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onApplyDevProfile(p.id, p.visionId, p.reducedMotion)}
                className={`p-4 ${s.radiusClass} border text-left flex flex-col justify-between gap-3 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#122b5e] border-lime-400 text-white'
                    : `${s.cardBg} ${s.cardBorder} ${s.textPrimary} hover:border-cyan-400/40`
                }`}
              >
                <div className="space-y-1.5">
                  <div className="text-sm font-bold">{p.label}</div>
                  <p className={`text-xs leading-relaxed ${active ? 'text-slate-200' : s.textSecondary}`}>
                    {p.summary}
                  </p>
                </div>
                <div className="text-[11px] font-mono text-cyan-400">
                  VISION X: {vPreset?.label}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Android Tools & Settings Backup */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className={`${s.radiusClass} border ${s.cardBorder} ${s.cardBg} p-6 space-y-4`}>
          <div className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-cyan-400" />
            <h2 className={`text-base font-bold ${s.textPrimary}`}>Atalhos & Ferramentas Android</h2>
          </div>
          <p className={`text-xs ${s.textSecondary}`}>
            No APK Android, estes botões abrem telas oficiais de configuração via <code className="font-mono">android.provider.Settings</code> sem root:
          </p>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['home', 'Definir Launcher Padrão'],
                ['display', 'Tela & Brilho'],
                ['battery', 'Economia de Bateria'],
                ['wifi', 'Redes Wi-Fi'],
                ['apps', 'Gerenciar Apps'],
              ] as const
            ).map(([panel, label]) => (
              <button
                key={panel}
                type="button"
                onClick={() => openAndroidPanel(panel)}
                className={`px-3 py-2 rounded-lg border ${s.cardBorder} ${s.subCardBg} ${s.textPrimary} text-xs font-semibold hover:border-cyan-400 cursor-pointer`}
              >
                {label}
              </button>
            ))}
          </div>
          {androidActionMsg && (
            <p className="text-xs text-cyan-400 font-medium">{androidActionMsg}</p>
          )}
        </section>

        <section className={`${s.radiusClass} border ${s.cardBorder} ${s.cardBg} p-6 space-y-4`}>
          <div className="flex items-center justify-between gap-2">
            <h2 className={`text-base font-bold ${s.textPrimary}`}>Backup & Restauração NEXUS</h2>
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-lime-400 text-slate-950 text-xs font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar Tudo
            </button>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={restoreText}
              onChange={(e) => setRestoreText(e.target.value)}
              placeholder="Cole o JSON do backup NEXUS para restaurar..."
              className={`flex-1 rounded-lg border ${s.cardBorder} ${s.subCardBg} ${s.textPrimary} px-3 py-2 text-xs font-mono`}
            />
            <button
              type="button"
              onClick={() => {
                const res = onImportBackup(restoreText);
                setBackupMsg(res.msg);
                if (res.ok) setRestoreText('');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-400 text-slate-950 text-xs font-bold cursor-pointer shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              Restaurar
            </button>
          </div>
          {backupMsg && <p className="text-xs text-lime-400">{backupMsg}</p>}
        </section>
      </div>

      {/* Runtime Error / Integrity Log + Transparency */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className={`lg:col-span-5 ${s.radiusClass} border ${s.cardBorder} ${s.cardBg} p-6 space-y-3`}>
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <h2 className={`text-base font-bold ${s.textPrimary}`}>Registro de Erros em Execução</h2>
          </div>
          {runtimeErrors.length === 0 ? (
            <p className={`text-xs ${s.textSecondary}`}>Nenhum erro não tratado registrado nesta sessão.</p>
          ) : (
            <ul className="space-y-2 text-xs font-mono text-rose-300 max-h-40 overflow-y-auto">
              {runtimeErrors.map((err, i) => (
                <li key={i} className="p-2 rounded bg-rose-500/10 border border-rose-400/20">
                  {err}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className={`lg:col-span-7 ${s.radiusClass} border ${s.cardBorder} ${s.cardBg} p-6 space-y-3`}>
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-400" />
            <h2 className={`text-base font-bold ${s.textPrimary}`}>
              Escopo Técnico Honesto (Sem Root)
            </h2>
          </div>
          <p className={`text-xs leading-relaxed ${s.textSecondary}`}>
            O NEXUS RETROID X ULTRA controla diretamente seu próprio motor 3D, filtros NEXUS VISION X, biblioteca, temas, controles virtuais e diagnósticos expostos pelo sistema. Overclock de hardware, temperatura direta de núcleo ARM ou remoção de limites térmicos do kernel não são simulados falsamente.
          </p>
        </div>
      </div>
    </div>
  );
}
