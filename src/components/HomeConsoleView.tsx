import { useState } from 'react';
import {
  Play,
  Star,
  Search,
  Volume2,
  VolumeX,
  Sparkles,
  Sun,
  Sliders,
  Gamepad2,
  Cpu,
  HardDrive,
  Bell,
  Clock,
} from 'lucide-react';
import { PlayableGame } from '../engine/builtinGames';
import { VISION_X_PRESETS, VisionXConfig } from '../engine/visionEngine';
import { NexusThemeConfig, THEME_WALLPAPERS, getThemeSurfaceClasses } from '../engine/themeEngine';
import { DeviceTelemetry } from '../hooks/useDeviceTelemetry';

export interface NotificationEntry {
  id: string;
  title: string;
  detail: string;
  time: string;
}

interface HomeConsoleViewProps {
  library: PlayableGame[];
  vision: VisionXConfig;
  theme: NexusThemeConfig;
  soundEnabled: boolean;
  reducedMotion: boolean;
  gameMode: boolean;
  telemetry: DeviceTelemetry;
  measuredFps: number | null;
  notifications: NotificationEntry[];
  onClearNotifications: () => void;
  onSelectVision: (preset: VisionXConfig) => void;
  onToggleSound: () => void;
  onToggleReducedMotion: () => void;
  onToggleGameMode: () => void;
  onLaunchGame: (game: PlayableGame) => void;
  onToggleFavorite: (id: string) => void;
  onNavigateTab: (tab: 'library' | 'vision3d' | 'themes' | 'system' | 'apk') => void;
}

const CATEGORIES: Array<'Todos' | 'Favoritos' | 'Jogos' | 'Emuladores PC/Console' | 'Apps IA' | 'Meus HTML'> = [
  'Todos',
  'Favoritos',
  'Jogos',
  'Emuladores PC/Console',
  'Apps IA',
  'Meus HTML',
];

export function HomeConsoleView({
  library,
  vision,
  theme,
  soundEnabled,
  reducedMotion,
  gameMode,
  telemetry,
  measuredFps,
  notifications,
  onClearNotifications,
  onSelectVision,
  onToggleSound,
  onToggleReducedMotion,
  onToggleGameMode,
  onLaunchGame,
  onToggleFavorite,
  onNavigateTab,
}: HomeConsoleViewProps) {
  const s = getThemeSurfaceClasses(theme);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('Todos');
  const [showNotifs, setShowNotifs] = useState(false);

  const wallpaper =
    THEME_WALLPAPERS.find((w) => w.id === theme.wallpaperId)?.src ||
    './src/assets/images/hero_nexus_mascot_1796421233071.jpg';

  const recentGames = [...library]
    .filter((g) => g.htmlCode || g.lastPlayedAt)
    .sort((a, b) => (b.lastPlayedAt || 0) - (a.lastPlayedAt || 0))
    .slice(0, 3);

  const filtered = library.filter((item) => {
    const matchesSearch =
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.packageName.toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;
    if (category === 'Todos') return true;
    if (category === 'Favoritos') return item.favorite;
    return item.category === category;
  });

  return (
    <div className="space-y-8">
      {/* Hero Split: Retroid Pocket Mini Console Hero + Quick Console Controls */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className={`lg:col-span-8 relative ${s.radiusClass} overflow-hidden border border-cyan-400/25 bg-[#0c1d40] min-h-[300px] flex flex-col justify-end`}>
          <img
            src={wallpaper}
            alt="NEXUS RETROID X ULTRA Handheld Environment"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-right md:object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#071124] via-[#071124]/85 to-[#071124]/30" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#071124]/90 via-[#071124]/45 to-transparent" />
          <div className="relative z-10 p-6 md:p-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <p className="text-xs font-semibold tracking-wide text-cyan-300">
                NEXUS RETROID X ULTRA · {telemetry.dateStr} · {telemetry.clockStr}
              </p>
              <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white text-balance">
                Console portátil gamer no seu Android e navegador
              </h1>
              <p className="text-sm text-slate-200 leading-relaxed">
                Launcher inspirado no Retroid Pocket Mini com filtros NEXUS VISION X, controles virtuais ajustáveis, biblioteca de jogos, central de emuladores e build APK automatizado.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigateTab('vision3d')}
                className="px-4 py-2.5 rounded-xl bg-lime-400 hover:bg-lime-300 text-slate-950 text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Abrir VISION X & 3D
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('library')}
                className="px-4 py-2.5 rounded-xl bg-[#0e244f] hover:bg-[#153166] border border-cyan-400/35 text-cyan-200 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Central de Emuladores
              </button>
            </div>
          </div>
        </div>

        {/* Quick Console Control Panel */}
        <div
          className={`lg:col-span-4 ${s.radiusClass} border ${s.cardBorder} ${s.cardBg} p-6 flex flex-col justify-between gap-5`}
          style={{ opacity: theme.panelOpacity }}
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className={`text-base font-bold ${s.textPrimary}`}>Painel Rápido</h2>
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono text-cyan-400 tabular-nums">
                  {telemetry.batteryPct !== null ? `${telemetry.batteryPct}% Bat.` : 'Energia Web'}
                </span>
                <button
                  type="button"
                  onClick={() => setShowNotifs((v) => !v)}
                  aria-label="Área de notificações"
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border ${s.cardBorder} ${s.subCardBg} ${s.textPrimary} cursor-pointer`}
                >
                  <Bell className="w-4 h-4" />
                  {notifications.length > 0 && (
                    <span className="text-[11px] font-mono text-lime-400 tabular-nums">{notifications.length}</span>
                  )}
                </button>
              </div>
            </div>

            {showNotifs ? (
              <div className={`rounded-xl border ${s.cardBorder} ${s.subCardBg} p-3 space-y-2 max-h-48 overflow-y-auto`}>
                <div className="flex items-center justify-between text-xs">
                  <span className={`font-bold ${s.textPrimary}`}>Notificações do Console</span>
                  {notifications.length > 0 && (
                    <button type="button" onClick={onClearNotifications} className="text-cyan-400 cursor-pointer">
                      Limpar
                    </button>
                  )}
                </div>
                {notifications.length === 0 ? (
                  <p className={`text-xs ${s.textSecondary}`}>Nenhuma notificação pendente.</p>
                ) : (
                  notifications.map((n) => (
                    <div key={n.id} className="text-xs border-t border-white/10 pt-1.5">
                      <div className={`font-semibold ${s.textPrimary}`}>{n.title} · {n.time}</div>
                      <div className={s.textSecondary}>{n.detail}</div>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={onToggleGameMode}
                  aria-pressed={gameMode}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    gameMode
                      ? 'bg-lime-400/15 border-lime-400/50 text-lime-400'
                      : `${s.subCardBg} ${s.cardBorder} ${s.textPrimary}`
                  }`}
                >
                  <Gamepad2 className="w-4 h-4 mb-1.5" />
                  <div className="text-xs font-bold whitespace-nowrap">Modo Jogo</div>
                  <div className={`text-[11px] ${s.textSecondary}`}>{gameMode ? 'Ativo' : 'Padrão'}</div>
                </button>

                <button
                  type="button"
                  onClick={onToggleSound}
                  aria-pressed={soundEnabled}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    soundEnabled
                      ? 'bg-cyan-400/15 border-cyan-400/50 text-cyan-400'
                      : `${s.subCardBg} ${s.cardBorder} ${s.textPrimary}`
                  }`}
                >
                  {soundEnabled ? <Volume2 className="w-4 h-4 mb-1.5" /> : <VolumeX className="w-4 h-4 mb-1.5" />}
                  <div className="text-xs font-bold whitespace-nowrap">Som Console</div>
                  <div className={`text-[11px] ${s.textSecondary}`}>{soundEnabled ? 'Ligado' : 'Mudo'}</div>
                </button>

                <button
                  type="button"
                  onClick={onToggleReducedMotion}
                  aria-pressed={reducedMotion}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    reducedMotion
                      ? 'bg-amber-400/15 border-amber-400/50 text-amber-400'
                      : `${s.subCardBg} ${s.cardBorder} ${s.textPrimary}`
                  }`}
                >
                  <Sun className="w-4 h-4 mb-1.5" />
                  <div className="text-xs font-bold whitespace-nowrap">Economia FPS</div>
                  <div className={`text-[11px] ${s.textSecondary}`}>{reducedMotion ? 'Reduzida' : 'Fluido'}</div>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigateTab('themes')}
                  className={`p-3 rounded-xl border ${s.subCardBg} ${s.cardBorder} ${s.textPrimary} text-left transition-colors cursor-pointer`}
                >
                  <HardDrive className="w-4 h-4 mb-1.5 text-cyan-400" />
                  <div className="text-xs font-bold whitespace-nowrap">Temas & Pad</div>
                  <div className={`text-[11px] ${s.textSecondary}`}>{theme.name}</div>
                </button>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-white/10 space-y-2">
            <label htmlFor="quick-vision-select" className={`block text-xs font-semibold ${s.textSecondary}`}>
              Subsistema NEXUS VISION X
            </label>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-lime-400 shrink-0" />
              <select
                id="quick-vision-select"
                value={vision.id}
                onChange={(e) => {
                  const found = VISION_X_PRESETS.find((v) => v.id === e.target.value);
                  if (found) onSelectVision(found);
                }}
                className={`w-full rounded-lg ${s.subCardBg} border ${s.cardBorder} px-3 py-2 text-xs font-semibold ${s.textPrimary} focus:outline-none focus:border-cyan-400`}
              >
                {VISION_X_PRESETS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Continue Playing Strip */}
      {recentGames.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-lime-400" />
            <h2 className={`text-sm font-bold ${s.textPrimary}`}>Continuar Jogando · Recentes</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recentGames.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => onLaunchGame(g)}
                className={`${s.radiusClass} border ${s.cardBorder} ${s.cardBg} p-4 flex items-center justify-between gap-3 text-left hover:border-cyan-400/50 transition-colors cursor-pointer`}
              >
                <div className="min-w-0">
                  <div className={`text-sm font-bold truncate ${s.textPrimary}`}>{g.title}</div>
                  <div className={`text-xs truncate ${s.textSecondary}`}>
                    {g.platform || g.category} · {g.collection || 'Geral'}
                  </div>
                </div>
                <span className="p-2 rounded-lg bg-lime-400 text-slate-950 shrink-0">
                  <Play className="w-4 h-4 fill-current" />
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Honest Device Telemetry Strip */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className={`${s.radiusClass} border ${s.cardBorder} ${s.cardBg} px-4 py-3.5`}>
          <div className={`text-xs ${s.textSecondary}`}>Memória RAM (Browser)</div>
          <div className={`text-xl font-bold font-mono tabular-nums mt-1 ${s.textPrimary}`}>
            {telemetry.deviceMemoryGb !== null ? `${telemetry.deviceMemoryGb} GB` : 'Indisponível'}
          </div>
        </div>
        <div className={`${s.radiusClass} border ${s.cardBorder} ${s.cardBg} px-4 py-3.5`}>
          <div className={`text-xs ${s.textSecondary}`}>Núcleos Lógicos CPU</div>
          <div className="text-xl font-bold font-mono tabular-nums text-cyan-400 mt-1">
            {telemetry.cpuCores !== null ? `${telemetry.cpuCores} Threads` : 'Indisponível'}
          </div>
        </div>
        <div className={`${s.radiusClass} border ${s.cardBorder} ${s.cardBg} px-4 py-3.5`}>
          <div className={`text-xs ${s.textSecondary}`}>Renderizador 3D</div>
          <div className="text-xl font-bold font-mono tabular-nums text-lime-400 mt-1">
            {measuredFps !== null ? `${measuredFps} FPS` : 'Em espera'}
          </div>
        </div>
        <div className={`${s.radiusClass} border ${s.cardBorder} ${s.cardBg} px-4 py-3.5`}>
          <div className={`text-xs ${s.textSecondary}`}>Rede & Resolução</div>
          <div className={`text-sm font-bold font-mono tabular-nums mt-2 truncate ${s.textPrimary}`}>
            {telemetry.networkType} · {telemetry.viewportSize}
          </div>
        </div>
      </section>

      {/* Game & App Library */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className={`text-xl font-bold ${s.textPrimary}`}>Biblioteca Portátil</h2>
            <p className={`text-xs mt-0.5 ${s.textSecondary}`}>
              Jogos HTML5 executam direto com filtros VISION X · Apps e ROMs associam pacotes Android reais
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar jogo, emulador ou pacote..."
              aria-label="Buscar jogo, emulador ou pacote"
              className={`w-full pl-9 pr-3 py-2 rounded-xl ${s.cardBg} border ${s.cardBorder} text-sm ${s.textPrimary} placeholder:text-slate-500 focus:outline-none focus:border-cyan-400`}
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                category === cat
                  ? 'bg-cyan-400 text-slate-950'
                  : `${s.cardBg} ${s.textPrimary} border ${s.cardBorder} hover:border-cyan-400/50`
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className={`${s.radiusClass} border ${s.cardBorder} ${s.cardBg} p-10 text-center space-y-3`}>
            <p className={`text-sm ${s.textSecondary}`}>Nenhum item encontrado para &quot;{search}&quot; em {category}.</p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategory('Todos');
              }}
              className="px-4 py-2 rounded-lg bg-cyan-400 text-slate-950 text-xs font-bold cursor-pointer"
            >
              Mostrar todos os itens
            </button>
          </div>
        ) : (
          <div
            className={
              theme.homeLayout === 'compact_list'
                ? 'grid grid-cols-1 md:grid-cols-2 gap-4'
                : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5'
            }
          >
            {filtered.map((item) => (
              <article
                key={item.id}
                className={`${s.radiusClass} border ${s.cardBorder} ${s.cardBg} overflow-hidden flex flex-col justify-between transition-transform hover:-translate-y-0.5`}
              >
                <div>
                  {theme.homeLayout !== 'compact_list' && (
                    <div className="relative h-40 bg-[#071124] overflow-hidden">
                      {item.coverImage ? (
                        <img
                          src={item.coverImage}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#0e234d] to-[#081530]">
                          <Cpu className="w-10 h-10 text-cyan-300" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0b1936]/90 via-transparent to-transparent" />
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(item.id)}
                        aria-label={item.favorite ? `Remover ${item.title} dos favoritos` : `Favoritar ${item.title}`}
                        className="absolute top-3 right-3 w-9 h-9 rounded-lg bg-slate-950/75 border border-white/15 flex items-center justify-center text-amber-300 hover:bg-slate-900 cursor-pointer"
                      >
                        <Star className={`w-4 h-4 ${item.favorite ? 'fill-amber-300' : ''}`} />
                      </button>
                    </div>
                  )}

                  <div className="p-5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-cyan-400 font-medium truncate">
                        {item.platform || item.category} · {item.htmlCode ? 'HTML5 Local' : item.emulatorTarget || 'Android Intent'}
                      </p>
                      {theme.homeLayout === 'compact_list' && (
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(item.id)}
                          aria-label={item.favorite ? `Remover ${item.title} dos favoritos` : `Favoritar ${item.title}`}
                          className="p-1 text-amber-400 cursor-pointer"
                        >
                          <Star className={`w-4 h-4 ${item.favorite ? 'fill-amber-400' : ''}`} />
                        </button>
                      )}
                    </div>
                    <h3 className={`text-base font-bold truncate ${s.textPrimary}`}>{item.title}</h3>
                    <p className={`text-xs line-clamp-2 leading-relaxed ${s.textSecondary}`}>{item.description}</p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-2 flex items-center justify-between gap-3">
                  <span className={`text-[11px] font-mono truncate ${s.textSecondary}`}>{item.packageName}</span>
                  <button
                    type="button"
                    onClick={() => onLaunchGame(item)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    {item.htmlCode ? 'Jogar' : 'Abrir'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Hardware Showcase Banner */}
      <section className={`${s.radiusClass} border ${s.cardBorder} ${s.cardBg} p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center`}>
        <div className="md:col-span-5 rounded-xl overflow-hidden bg-[#071124] aspect-[4/3]">
          <img
            src="./src/assets/images/console_pocket_mini_1796421234127.jpg"
            alt="NEXUS RETROID X ULTRA Handheld"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="md:col-span-7 space-y-3">
          <p className="text-xs font-semibold text-lime-400">Arquitetura Multi-Módulo Android + GitHub Actions CI</p>
          <h3 className={`text-2xl font-bold text-balance ${s.textPrimary}`}>
            Projeto nativo real pronto para compilar o APK sem erros de SDK
          </h3>
          <p className={`text-sm leading-relaxed ${s.textSecondary}`}>
            Os módulos Kotlin <code className="text-cyan-400">:app</code>, <code className="text-cyan-400">:core:model</code> e <code className="text-cyan-400">:core:preferences</code> estão configurados no repositório com workflow corrigido para <code className="text-cyan-400">sdkmanager --licenses</code>.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigateTab('system')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#102756] hover:bg-[#173674] border border-cyan-400/30 text-xs font-bold text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sliders className="w-4 h-4 text-cyan-300" />
              Diagnóstico & Sistema
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('apk')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Build APK & GitHub CI
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
