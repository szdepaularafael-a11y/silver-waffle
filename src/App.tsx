import { useEffect, useState } from 'react';
import {
  INITIAL_LIBRARY_ITEMS,
  INITIAL_NEXUS_FILES,
  INITIAL_AI_EVOLVERS,
  AiAppEvolver,
} from './engine/seedData';
import {
  DEFAULT_VISION_CONFIG,
  VISION_X_PRESETS,
  VisionPresetId,
  VisionXConfig,
} from './engine/visionEngine';
import {
  BUILTIN_THEMES,
  NexusThemeConfig,
  getThemeSurfaceClasses,
} from './engine/themeEngine';
import {
  DEFAULT_VIRTUAL_CONTROLS,
  VirtualControlsProfile,
} from './engine/virtualControls';
import { PlayableGame } from './engine/builtinGames';
import { VirtualNexusFile, computeContentHash } from './engine/fileFormats';
import { RuntimeState, RecoverySnapshot } from './engine/nexusKernel';
import { useDeviceTelemetry } from './hooks/useDeviceTelemetry';
import { playConsoleTone } from './utils/soundFx';
import { HomeConsoleView, NotificationEntry } from './components/HomeConsoleView';
import { LibraryEmulatorHubView } from './components/LibraryEmulatorHubView';
import { VisionAnd3dLabView } from './components/VisionAnd3dLabView';
import { ThemeAndControlsView } from './components/ThemeAndControlsView';
import { SystemHubView } from './components/SystemHubView';
import { AndroidApkView } from './components/AndroidApkView';
import { GameRunnerModal } from './components/GameRunnerModal';

type AppTab = 'home' | 'library' | 'vision3d' | 'themes' | 'system' | 'apk';

const STORAGE_KEY = 'nexus_retroid_x_ultra_v2026';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('home');

  const [library, setLibrary] = useState<PlayableGame[]>(() => {
    try {
      const raw = localStorage.getItem(`${STORAGE_KEY}_lib`);
      return raw ? (JSON.parse(raw) as PlayableGame[]) : INITIAL_LIBRARY_ITEMS;
    } catch {
      return INITIAL_LIBRARY_ITEMS;
    }
  });

  const [files, setFiles] = useState<VirtualNexusFile[]>(() => {
    try {
      const raw = localStorage.getItem(`${STORAGE_KEY}_files`);
      return raw ? (JSON.parse(raw) as VirtualNexusFile[]) : INITIAL_NEXUS_FILES;
    } catch {
      return INITIAL_NEXUS_FILES;
    }
  });

  const [vision, setVision] = useState<VisionXConfig>(() => {
    try {
      const raw = localStorage.getItem(`${STORAGE_KEY}_vision`);
      return raw ? (JSON.parse(raw) as VisionXConfig) : DEFAULT_VISION_CONFIG;
    } catch {
      return DEFAULT_VISION_CONFIG;
    }
  });

  const [theme, setTheme] = useState<NexusThemeConfig>(() => {
    try {
      const raw = localStorage.getItem(`${STORAGE_KEY}_theme`);
      return raw ? (JSON.parse(raw) as NexusThemeConfig) : BUILTIN_THEMES[0];
    } catch {
      return BUILTIN_THEMES[0];
    }
  });

  const [virtualControls, setVirtualControls] = useState<VirtualControlsProfile>(() => {
    try {
      const raw = localStorage.getItem(`${STORAGE_KEY}_pad`);
      return raw ? (JSON.parse(raw) as VirtualControlsProfile) : DEFAULT_VIRTUAL_CONTROLS;
    } catch {
      return DEFAULT_VIRTUAL_CONTROLS;
    }
  });

  const [selectedFileId, setSelectedFileId] = useState<string>(INITIAL_NEXUS_FILES[0].id);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [gameMode, setGameMode] = useState(true);
  const [activeDevProfile, setActiveDevProfile] = useState('EQUILIBRADO');
  const [aiApps, setAiApps] = useState<AiAppEvolver[]>(INITIAL_AI_EVOLVERS);
  const [runningGame, setRunningGame] = useState<PlayableGame | null>(null);
  const [measuredFps, setMeasuredFps] = useState<number | null>(null);
  const [runtimeErrors, setRuntimeErrors] = useState<string[]>([]);
  const [notifications, setNotifications] = useState<NotificationEntry[]>([
    {
      id: 'n1',
      title: 'NEXUS RETROID X ULTRA 2026',
      detail: 'Ambiente portátil pronto · Workflow Android CI corrigido no repositório.',
      time: 'Agora',
    },
  ]);

  const [runtimeState, setRuntimeState] = useState<RuntimeState>({
    activeVisualProfile: 'retroid_classic',
    activeBiome: 'forest',
    activePerfQuality: 'EQUILIBRADO',
    indexedNodes: INITIAL_NEXUS_FILES.length,
    lastRunPackage: 'PocketMine.ForestUltra',
  });
  const [snapshots, setSnapshots] = useState<RecoverySnapshot[]>([]);

  const telemetry = useDeviceTelemetry();
  const s = getThemeSurfaceClasses(theme);

  // Capture unhandled runtime errors cleanly for the Performance Center log
  useEffect(() => {
    const onErr = (ev: ErrorEvent) => {
      setRuntimeErrors((prev) => [`${new Date().toLocaleTimeString()} · ${ev.message}`, ...prev.slice(0, 14)]);
    };
    window.addEventListener('error', onErr);
    return () => window.removeEventListener('error', onErr);
  }, []);

  // Persist user data cleanly
  useEffect(() => {
    try {
      localStorage.setItem(`${STORAGE_KEY}_lib`, JSON.stringify(library));
      localStorage.setItem(`${STORAGE_KEY}_files`, JSON.stringify(files));
      localStorage.setItem(`${STORAGE_KEY}_vision`, JSON.stringify(vision));
      localStorage.setItem(`${STORAGE_KEY}_theme`, JSON.stringify(theme));
      localStorage.setItem(`${STORAGE_KEY}_pad`, JSON.stringify(virtualControls));
    } catch {
      // Ignore storage quota issues
    }
  }, [library, files, vision, theme, virtualControls]);

  const navigate = (tab: AppTab) => {
    playConsoleTone('click', soundEnabled);
    setActiveTab(tab);
    window.scrollTo({ top: 0 });
  };

  const pushNotification = (title: string, detail: string) => {
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        title,
        detail,
        time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      },
      ...prev.slice(0, 8),
    ]);
  };

  const handleLaunchGame = (game: PlayableGame) => {
    playConsoleTone('confirm', soundEnabled);
    setLibrary((prev) =>
      prev.map((g) => (g.id === game.id ? { ...g, lastPlayedAt: Date.now() } : g))
    );
    setRunningGame(game);
  };

  const handleToggleFavorite = (id: string) => {
    playConsoleTone('click', soundEnabled);
    setLibrary((prev) => prev.map((g) => (g.id === id ? { ...g, favorite: !g.favorite } : g)));
  };

  const handleAddGame = (game: PlayableGame) => {
    playConsoleTone('confirm', soundEnabled);
    setLibrary((prev) => [game, ...prev]);
    pushNotification('Biblioteca Atualizada', `"${game.title}" adicionado à coleção.`);
  };

  const handleUpdateGame = (id: string, patch: Partial<PlayableGame>) => {
    playConsoleTone('click', soundEnabled);
    setLibrary((prev) => prev.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  };

  const handleDeleteGame = (id: string) => {
    playConsoleTone('click', soundEnabled);
    setLibrary((prev) => prev.filter((g) => g.id !== id));
  };

  const handleUpdateFileContent = (id: string, content: string) => {
    setFiles((prev) =>
      prev.map((f) =>
        f.id === id
          ? {
              ...f,
              content,
              sizeBytes: new Blob([content]).size,
              updatedAt: new Date().toISOString().slice(0, 10),
              hash: computeContentHash(content),
            }
          : f
      )
    );
  };

  const handleCreateFile = (file: VirtualNexusFile) => {
    playConsoleTone('confirm', soundEnabled);
    setFiles((prev) => [file, ...prev]);
  };

  const handleDeleteFile = (id: string) => {
    playConsoleTone('click', soundEnabled);
    setFiles((prev) => {
      const next = prev.filter((f) => f.id !== id);
      if (selectedFileId === id && next.length > 0) {
        setSelectedFileId(next[0].id);
      }
      return next;
    });
  };

  const handleSaveAiGame = (game: PlayableGame) => {
    playConsoleTone('confirm', soundEnabled);
    setLibrary((prev) => [{ ...game, lastPlayedAt: Date.now() }, ...prev.filter((g) => g.id !== game.id)]);
    const ngameContent = game.htmlCode || '';
    const file: VirtualNexusFile = {
      id: `f-game-${Date.now()}`,
      name: `${game.title.replace(/[^a-zA-Z0-9]+/g, '_')}.ngame`,
      folder: 'nexus/games',
      ext: '.ngame',
      sizeBytes: new Blob([ngameContent]).size,
      updatedAt: new Date().toISOString().slice(0, 10),
      content: ngameContent,
      dependencies: [],
      hash: computeContentHash(ngameContent),
      favorite: true,
    };
    setFiles((prev) => [file, ...prev]);
  };

  const handleApplyDevProfile = (
    profileId: string,
    visionId: VisionPresetId,
    lowMotion: boolean
  ) => {
    playConsoleTone('confirm', soundEnabled);
    setActiveDevProfile(profileId);
    setReducedMotion(lowMotion);
    const preset = VISION_X_PRESETS.find((v) => v.id === visionId);
    if (preset) setVision(preset);
    setRuntimeState((prev) => ({
      ...prev,
      activePerfQuality: profileId,
      activeVisualProfile: visionId,
    }));
    pushNotification('Perfil de Desempenho', `Modo ${profileId} aplicado ao motor NEXUS.`);
  };

  const handleExportBackup = (): string => {
    return JSON.stringify(
      {
        version: '2026.1',
        theme,
        vision,
        virtualControls,
        activeDevProfile,
        soundEnabled,
        reducedMotion,
      },
      null,
      2
    );
  };

  const handleImportBackup = (rawJson: string): { ok: boolean; msg: string } => {
    try {
      const data = JSON.parse(rawJson) as {
        theme?: NexusThemeConfig;
        vision?: VisionXConfig;
        virtualControls?: VirtualControlsProfile;
        activeDevProfile?: string;
      };
      if (!data || typeof data !== 'object' || (!data.theme && !data.vision)) {
        return { ok: false, msg: 'JSON de backup inválido ou incompleto.' };
      }
      if (data.theme) setTheme(data.theme);
      if (data.vision) setVision(data.vision);
      if (data.virtualControls) setVirtualControls(data.virtualControls);
      if (data.activeDevProfile) setActiveDevProfile(data.activeDevProfile);
      return { ok: true, msg: 'Configurações restauradas com sucesso.' };
    } catch {
      return { ok: false, msg: 'Falha ao ler JSON de backup (configurações atuais preservadas).' };
    }
  };

  return (
    <div
      className={`min-h-screen ${s.pageBg} flex flex-col transition-colors`}
      data-active-tab={activeTab}
      data-theme-mode={theme.mode}
      style={{
        filter: gameMode ? 'contrast(1.02)' : undefined,
      }}
    >
      {/* Top Bar Contract: 1-line brand wordmark — 5 nav links — 1 primary CTA */}
      <header className={`sticky top-0 z-40 border-b ${s.headerBg}`}>
        <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => navigate('home')}
            className={`text-base md:text-lg font-extrabold tracking-tight ${s.textPrimary} whitespace-nowrap shrink-0 cursor-pointer`}
          >
            NEXUS RETROID X ULTRA
          </button>

          <nav aria-label="Navegação principal" className="hidden lg:flex items-center gap-6 text-sm font-semibold">
            {(
              [
                ['home', 'Início'],
                ['library', 'Biblioteca & Emuladores'],
                ['vision3d', 'VISION X & 3D'],
                ['themes', 'Temas & Controles'],
                ['system', 'Sistema & IA'],
              ] as Array<[AppTab, string]>
            ).map(([tabId, label]) => (
              <button
                key={tabId}
                type="button"
                onClick={() => navigate(tabId)}
                className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === tabId
                    ? `border-lime-400 ${s.textPrimary}`
                    : `border-transparent ${s.textSecondary} hover:text-cyan-400`
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('apk')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'apk'
                  ? 'bg-cyan-400 text-slate-950'
                  : 'bg-lime-400 hover:bg-lime-300 text-slate-950'
              }`}
            >
              Build APK / CI
            </button>
          </div>
        </div>

        {/* Mobile/Tablet compact nav row */}
        <nav
          aria-label="Navegação móvel"
          className="lg:hidden grid grid-cols-5 gap-1.5 px-3 pb-2.5 border-t border-white/5 pt-2"
        >
          {(
            [
              ['home', 'Início'],
              ['library', 'Jogos'],
              ['vision3d', 'Vision'],
              ['themes', 'Temas'],
              ['system', 'Sistema'],
            ] as Array<[AppTab, string]>
          ).map(([tabId, label]) => (
            <button
              key={tabId}
              type="button"
              onClick={() => navigate(tabId)}
              className={`py-1.5 px-1 rounded-lg text-[11px] font-semibold text-center whitespace-nowrap cursor-pointer ${
                activeTab === tabId
                  ? 'bg-cyan-400 text-slate-950'
                  : `${s.cardBg} ${s.textPrimary} border ${s.cardBorder}`
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-8 py-6 md:py-8">
        {activeTab === 'home' && (
          <HomeConsoleView
            library={library}
            vision={vision}
            theme={theme}
            soundEnabled={soundEnabled}
            reducedMotion={reducedMotion}
            gameMode={gameMode}
            telemetry={telemetry}
            measuredFps={measuredFps}
            notifications={notifications}
            onClearNotifications={() => setNotifications([])}
            onSelectVision={(preset) => {
              playConsoleTone('shader', soundEnabled);
              setVision(preset);
            }}
            onToggleSound={() => setSoundEnabled((v) => !v)}
            onToggleReducedMotion={() => {
              playConsoleTone('click', soundEnabled);
              setReducedMotion((r) => !r);
            }}
            onToggleGameMode={() => {
              playConsoleTone('click', soundEnabled);
              setGameMode((g) => !g);
            }}
            onLaunchGame={handleLaunchGame}
            onToggleFavorite={handleToggleFavorite}
            onNavigateTab={(tab) => navigate(tab)}
          />
        )}

        {activeTab === 'library' && (
          <LibraryEmulatorHubView
            library={library}
            theme={theme}
            onLaunchGame={handleLaunchGame}
            onToggleFavorite={handleToggleFavorite}
            onAddGame={handleAddGame}
            onUpdateGame={handleUpdateGame}
            onDeleteGame={handleDeleteGame}
          />
        )}

        {activeTab === 'vision3d' && (
          <VisionAnd3dLabView
            vision={vision}
            theme={theme}
            files={files}
            reducedMotion={reducedMotion}
            onChangeVision={(next) => {
              playConsoleTone('shader', soundEnabled);
              setVision(next);
            }}
            onOpenFileInOs={(file) => {
              setSelectedFileId(file.id);
              navigate('system');
            }}
            onFpsUpdate={setMeasuredFps}
          />
        )}

        {activeTab === 'themes' && (
          <ThemeAndControlsView
            theme={theme}
            controls={virtualControls}
            soundEnabled={soundEnabled}
            onChangeTheme={(next) => {
              playConsoleTone('confirm', soundEnabled);
              setTheme(next);
            }}
            onChangeControls={setVirtualControls}
            onToggleSound={() => setSoundEnabled((v) => !v)}
          />
        )}

        {activeTab === 'system' && (
          <SystemHubView
            telemetry={telemetry}
            theme={theme}
            measuredFps={measuredFps}
            activeDevProfile={activeDevProfile}
            runtimeErrors={runtimeErrors}
            files={files}
            selectedFileId={selectedFileId}
            runtimeState={runtimeState}
            snapshots={snapshots}
            aiApps={aiApps}
            onApplyDevProfile={handleApplyDevProfile}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onSelectFile={setSelectedFileId}
            onUpdateFileContent={handleUpdateFileContent}
            onCreateFile={handleCreateFile}
            onDeleteFile={handleDeleteFile}
            onRuntimeExecuted={(nextState, snapshot) => {
              playConsoleTone('confirm', soundEnabled);
              setRuntimeState(nextState);
              setSnapshots((prev) => [snapshot, ...prev.slice(0, 9)]);
            }}
            onRollback={(snap) => {
              playConsoleTone('shader', soundEnabled);
              setRuntimeState((prev) => ({
                ...prev,
                activeBiome: snap.previousBiome,
                activeVisualProfile: snap.previousProfile,
                activePerfQuality: snap.previousQuality,
              }));
            }}
            onToggleAiApp={(id) => {
              playConsoleTone('click', soundEnabled);
              setAiApps((prev) => prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a)));
            }}
            onPlayGeneratedGame={handleLaunchGame}
            onSaveGameToLibrary={handleSaveAiGame}
          />
        )}

        {activeTab === 'apk' && <AndroidApkView />}
      </main>

      {/* Quiet Footer */}
      <footer className={`border-t ${s.cardBorder} py-5 px-4 md:px-8 text-xs ${s.textSecondary}`}>
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>NEXUS RETROID X ULTRA — Portable Gaming Environment 2026 · NEXUS VISION X</span>
          <span>Módulos Gradle Nativos (:app · :core:model · :core:preferences) · Sem Root</span>
        </div>
      </footer>

      {runningGame && (
        <GameRunnerModal
          game={runningGame}
          vision={vision}
          virtualControls={virtualControls}
          onClose={() => {
            playConsoleTone('click', soundEnabled);
            setRunningGame(null);
          }}
        />
      )}
    </div>
  );
}
