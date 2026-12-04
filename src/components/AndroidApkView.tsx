import { useEffect, useMemo, useState } from 'react';
import { Download, Terminal, CheckCircle2, FileCode, FolderArchive, AlertTriangle, ShieldCheck } from 'lucide-react';
import { generateAndroidProjectFiles, ApkExportConfig } from '../engine/androidProjectExport';

interface ExportManifestResponse {
  rootFolder: string;
  totalFiles: number;
  totalBytes: number;
  files: Array<{ path: string; sizeBytes: number }>;
}

interface PreflightCheckItem {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

interface PreflightAuditResponse {
  allPassed: boolean;
  checks: PreflightCheckItem[];
}

export function AndroidApkView() {
  const [config, setConfig] = useState<ApkExportConfig>({
    appName: 'NEXUS RETROID X ULTRA',
    packageId: 'com.nexus.retroid',
    versionName: '2026.1.0-ULTRA',
    versionCode: 202601,
    minSdk: 24,
    targetSdk: 34,
    defaultQuality: 'EQUILIBRADO',
    enableWallpaperService: true,
  });

  const projectFiles = useMemo(() => generateAndroidProjectFiles(config), [config]);
  const [selectedPath, setSelectedPath] = useState(projectFiles[0].path);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [manifest, setManifest] = useState<ExportManifestResponse | null>(null);
  const [preflight, setPreflight] = useState<PreflightAuditResponse | null>(null);

  const activeFile = projectFiles.find((f) => f.path === selectedPath) ?? projectFiles[0];

  useEffect(() => {
    let cancelled = false;
    fetch('/api/export/manifest')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Falha ao carregar manifesto'))))
      .then((data: ExportManifestResponse) => {
        if (!cancelled) setManifest(data);
      })
      .catch(() => {
        if (!cancelled) setManifest(null);
      });

    fetch('/api/export/preflight')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Falha na auditoria preflight'))))
      .then((data: PreflightAuditResponse) => {
        if (!cancelled) setPreflight(data);
      })
      .catch(() => {
        if (!cancelled) setPreflight(null);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleDownloadFullProjectZip = async () => {
    setDownloading(true);
    setDownloadError(null);
    try {
      const qs = new URLSearchParams({ appName: config.appName });
      const res = await fetch(`/api/export/full-project.zip?${qs.toString()}`);
      if (!res.ok) {
        const errPayload = await res.json().catch(() => ({}));
        throw new Error(errPayload.error || `Erro HTTP ${res.status} ao empacotar projeto.`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'NEXUS-RETROID-X-ULTRA-Full-Project.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      setDownloadError(err instanceof Error ? err.message : 'Erro desconhecido ao baixar pacote completo.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white">NEXUS RETROID X ULTRA · Android APK & GitHub CI</h1>
          <p className="text-xs text-slate-400 mt-1">
            Projeto completo empacotado em pasta única (<code className="text-cyan-300">NEXUS-RETROID-X-ULTRA/</code>) com lockfile e CI auditado para GitHub Actions
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadFullProjectZip}
          disabled={downloading}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-lime-400 hover:bg-lime-300 disabled:opacity-60 text-slate-950 text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          {downloading
            ? 'Empacotando Projeto Completo...'
            : `Baixar Projeto Completo (${manifest ? `${manifest.totalFiles} arquivos` : 'Pasta Única .ZIP'})`}
        </button>
      </div>

      {downloadError && (
        <div className="rounded-xl border border-rose-400/40 bg-rose-500/10 p-4 flex items-center gap-3 text-xs text-rose-200">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{downloadError}</span>
        </div>
      )}

      {/* Live Repository Preflight Audit */}
      {preflight && (
        <div className="rounded-2xl border border-white/10 bg-[#0b1936] p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <ShieldCheck className="w-4 h-4 text-lime-400" />
              Auditoria Preflight para GitHub Actions
            </div>
            <span
              className={`text-xs font-mono font-bold ${
                preflight.allPassed ? 'text-lime-400' : 'text-amber-300'
              }`}
            >
              {preflight.allPassed ? '5/5 VERIFICAÇÕES APROVADAS' : 'VERIFIQUE OS AVISOS'}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {preflight.checks.map((item) => (
              <div
                key={item.id}
                className={`rounded-xl border p-3 space-y-1 ${
                  item.passed ? 'bg-[#081329] border-lime-400/30' : 'bg-rose-500/10 border-rose-400/40'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold text-white">
                  {item.passed ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-lime-400 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  )}
                  <span className="truncate">{item.label}</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CI Fixes & Single-Folder GitHub Upload Instructions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-lime-400/30 bg-[#0c203f] p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-lime-300">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            Correções Aplicadas para Zero Erros no GitHub
          </div>
          <ul className="text-xs text-slate-300 space-y-1.5 leading-relaxed list-disc pl-4">
            <li>
              Corrigido o erro <code className="text-cyan-200">npm ERESOLVE</code> (<code className="text-lime-300">esbuild ^0.28.0</code> alinhado ao <code className="text-cyan-200">vite@8</code>) e incluído <code className="text-lime-300">package-lock.json</code> determinístico para <code className="text-cyan-200">npm ci</code>.
            </li>
            <li>
              Eliminado <code className="text-cyan-200">android-actions/setup-android@v3</code> (erro de <code className="text-cyan-200">cmdline-tools/16.0</code>) — o CI usa o SDK do runner com licenças gravadas e <code className="text-lime-300">--sdk_root</code> + <code className="text-lime-300">set +o pipefail</code>.
            </li>
            <li>
              Adicionado <code className="text-lime-300">WebViewAssetLoader</code> em <code className="text-cyan-200">MainActivity.kt</code> + <code className="text-cyan-200">base: &apos;./&apos;</code> no Vite e ícone universal <code className="text-cyan-200">@drawable/ic_nexus_launcher</code> para Android API 24+.
            </li>
            <li>
              Corrigido <code className="text-cyan-200">consumer-rules.pro</code> nos módulos <code className="text-cyan-200">:core:model</code> / <code className="text-cyan-200">:core:preferences</code> e testes JVM com <code className="text-lime-300">org.json</code> + matemática pura em <code className="text-cyan-200">VisionEngine</code>.
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-cyan-400/30 bg-[#0b1d3a] p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-cyan-300">
            <FolderArchive className="w-4 h-4 shrink-0" />
            Como Subir a Pasta Única no GitHub Sem Erro
          </div>
          <ol className="text-xs text-slate-300 space-y-1.5 leading-relaxed list-decimal pl-4">
            <li>
              Extraia <code className="text-cyan-200">NEXUS-RETROID-X-ULTRA-Full-Project.zip</code>. Todos os arquivos reais ({manifest?.totalFiles ?? 'todos'}) estarão dentro da pasta única <code className="text-lime-300">NEXUS-RETROID-X-ULTRA/</code>.
            </li>
            <li>
              Ao enviar para o seu repositório GitHub, envie <strong>todo o conteúdo de dentro</strong> da pasta <code className="text-lime-300">NEXUS-RETROID-X-ULTRA/</code> (garantindo que <code className="text-cyan-200">.github/workflows/android-build.yml</code>, <code className="text-cyan-200">package.json</code>, <code className="text-cyan-200">package-lock.json</code> e <code className="text-cyan-200">settings.gradle.kts</code> fiquem na raiz do repositório).
            </li>
            <li>
              No GitHub, acesse a aba <strong>Actions</strong> → execute <strong>NEXUS RETROID X ULTRA — Android APK CI</strong> e baixe o artefato <code className="text-lime-300">NEXUS-RETROID-X-ULTRA-debug-apk</code>.
            </li>
          </ol>
        </div>
      </div>

      {/* Configurator */}
      <div className="rounded-2xl border border-white/10 bg-[#0b1936] p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
        <label className="space-y-1">
          <span className="text-slate-300 font-semibold">Nome do App (strings.xml)</span>
          <input
            type="text"
            value={config.appName}
            onChange={(e) => setConfig({ ...config, appName: e.target.value })}
            className="w-full rounded-lg bg-[#071124] border border-white/15 px-3 py-2 text-white"
          />
        </label>
        <label className="space-y-1">
          <span className="text-slate-300 font-semibold">Package ID</span>
          <input
            type="text"
            readOnly
            value={config.packageId}
            className="w-full rounded-lg bg-[#071124] border border-white/15 px-3 py-2 font-mono text-cyan-200 opacity-80"
          />
        </label>
        <label className="space-y-1">
          <span className="text-slate-300 font-semibold">Min SDK (Moto E40)</span>
          <input
            type="number"
            readOnly
            value={config.minSdk}
            className="w-full rounded-lg bg-[#071124] border border-white/15 px-3 py-2 font-mono tabular-nums text-white opacity-80"
          />
        </label>
        <label className="space-y-1">
          <span className="text-slate-300 font-semibold">Target SDK</span>
          <input
            type="number"
            readOnly
            value={config.targetSdk}
            className="w-full rounded-lg bg-[#071124] border border-white/15 px-3 py-2 font-mono tabular-nums text-white opacity-80"
          />
        </label>
        <div className="space-y-1">
          <span className="text-slate-300 font-semibold">Pacote Completo</span>
          <div className="w-full rounded-lg bg-[#071124] border border-white/15 px-3 py-2 font-mono tabular-nums text-lime-300">
            {manifest ? `${manifest.totalFiles} arquivos · ${(manifest.totalBytes / 1024).toFixed(0)} KB` : 'Carregando...'}
          </div>
        </div>
      </div>

      {/* File Browser + Code Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 rounded-2xl border border-white/10 bg-[#0b1936] p-4 space-y-2">
          <div className="flex items-center gap-2 px-2 pb-2 border-b border-white/10 text-xs font-bold text-white">
            <Terminal className="w-4 h-4 text-cyan-300" />
            Arquivos Principais de Build & CI
          </div>
          {projectFiles.map((file) => {
            const active = activeFile.path === file.path;
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => setSelectedPath(file.path)}
                className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#122b5e] border-cyan-400/50 text-white'
                    : 'bg-[#081329] border-white/5 text-slate-300 hover:border-white/20'
                }`}
              >
                <div className="text-xs font-mono font-bold truncate">{file.path}</div>
                <div className="text-[11px] text-slate-400 truncate mt-0.5">{file.description}</div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8 rounded-2xl border border-white/10 bg-[#0b1936] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
            <div className="flex items-center gap-2 min-w-0">
              <FileCode className="w-4 h-4 text-lime-400 shrink-0" />
              <span className="text-sm font-mono font-bold text-white truncate">{activeFile.path}</span>
            </div>
            <span className="text-xs font-mono text-cyan-300 shrink-0">{activeFile.language}</span>
          </div>
          <pre className="max-h-[360px] overflow-auto rounded-xl bg-[#071124] border border-white/10 p-4 text-xs font-mono text-cyan-100 leading-relaxed">
            {activeFile.content}
          </pre>

          {manifest && (
            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="text-xs font-bold text-slate-300">
                Manifesto Completo dentro da Pasta Única ({manifest.rootFolder}/ — {manifest.totalFiles} arquivos incluídos no ZIP)
              </div>
              <div className="max-h-40 overflow-y-auto rounded-xl bg-[#071124] border border-white/10 p-3 font-mono text-[11px] text-slate-300 space-y-1">
                {manifest.files.map((item) => (
                  <div key={item.path} className="flex items-center justify-between gap-2">
                    <span className="truncate">{item.path}</span>
                    <span className="text-slate-500 shrink-0 tabular-nums">{item.sizeBytes} B</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
