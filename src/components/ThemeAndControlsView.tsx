import { useState } from 'react';
import { Palette, Gamepad2, Upload, Download, RotateCcw, CheckCircle2, AlertTriangle } from 'lucide-react';
import {
  BUILTIN_THEMES,
  NexusThemeConfig,
  THEME_WALLPAPERS,
  ThemeMode,
  getThemeSurfaceClasses,
  validateThemeImport,
} from '../engine/themeEngine';
import {
  DEFAULT_VIRTUAL_CONTROLS,
  VirtualControlsProfile,
  clampVirtualControls,
} from '../engine/virtualControls';
import { VirtualGamepadOverlay } from './VirtualGamepadOverlay';

interface ThemeAndControlsViewProps {
  theme: NexusThemeConfig;
  controls: VirtualControlsProfile;
  soundEnabled: boolean;
  onChangeTheme: (next: NexusThemeConfig) => void;
  onChangeControls: (next: VirtualControlsProfile) => void;
  onToggleSound: () => void;
}

const ACCENT_SWATCHES = ['#65E61C', '#00E5FF', '#F59E0B', '#EC4899', '#38BDF8', '#22C55E'];

export function ThemeAndControlsView({
  theme,
  controls,
  soundEnabled,
  onChangeTheme,
  onChangeControls,
  onToggleSound,
}: ThemeAndControlsViewProps) {
  const s = getThemeSurfaceClasses(theme);
  const [importJsonText, setImportJsonText] = useState('');
  const [importFeedback, setImportFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [padLog, setPadLog] = useState('Toque em qualquer botão no controle abaixo para testar.');

  const handleExportTheme = () => {
    const blob = new Blob([JSON.stringify(theme, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${theme.id || 'nexus-theme'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportTheme = () => {
    const result = validateThemeImport(importJsonText);
    if (!result.ok) {
      setImportFeedback({ ok: false, msg: result.error });
      return;
    }
    onChangeTheme(result.theme);
    setImportFeedback({ ok: true, msg: `Tema "${result.theme.name}" aplicado com sucesso.` });
    setImportJsonText('');
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className={`text-2xl font-extrabold ${s.textPrimary}`}>
          Estúdio de Temas & Controles Virtuais Portáteis
        </h1>
        <p className={`text-xs mt-1 ${s.textSecondary}`}>
          Personalize aparência (Claro, Escuro, Neon, Retrô), importe JSON com rollback seguro e calibre o gamepad tátil
        </p>
      </div>

      {/* SECTION 1: NEXUS THEME STUDIO */}
      <section className={`${s.radiusClass} border ${s.cardBorder} ${s.cardBg} p-6 space-y-6`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Palette className="w-5 h-5 text-lime-400" />
            <h2 className={`text-lg font-bold ${s.textPrimary}`}>NEXUS Theme Studio</h2>
          </div>
          <button
            type="button"
            onClick={handleExportTheme}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-bold cursor-pointer self-start"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar Tema JSON
          </button>
        </div>

        {/* Builtin Theme Presets */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {BUILTIN_THEMES.map((preset) => {
            const active = theme.id === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChangeTheme(preset)}
                className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-lime-400 ring-2 ring-lime-400/30'
                    : `${s.cardBorder} ${s.subCardBg}`
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-sm font-bold ${s.textPrimary}`}>{preset.name}</span>
                  <span
                    className="w-4 h-4 rounded-full border border-white/20 shrink-0"
                    style={{ backgroundColor: preset.accentHex }}
                  />
                </div>
                <div className={`text-[11px] mt-1 capitalize ${s.textSecondary}`}>Modo {preset.mode}</div>
              </button>
            );
          })}
        </div>

        {/* Fine Theme Controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
          <div className="space-y-3">
            <label className="block space-y-1">
              <span className={`font-semibold ${s.textPrimary}`}>Modo Base</span>
              <select
                value={theme.mode}
                onChange={(e) =>
                  onChangeTheme({ ...theme, id: 'custom_theme', name: 'Personalizado', mode: e.target.value as ThemeMode })
                }
                className={`w-full rounded-lg border ${s.cardBorder} ${s.subCardBg} ${s.textPrimary} px-3 py-2`}
              >
                <option value="escuro">Escuro (Retroid Deep)</option>
                <option value="claro">Claro (Pocket Daylight)</option>
                <option value="neon">Neon Cyber</option>
                <option value="retro">Retrô 16-Bit</option>
                <option value="personalizado">Personalizado</option>
              </select>
            </label>

            <div className="space-y-1.5">
              <span className={`font-semibold block ${s.textPrimary}`}>Cor de Destaque</span>
              <div className="flex flex-wrap items-center gap-2">
                {ACCENT_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Selecionar cor ${hex}`}
                    onClick={() => onChangeTheme({ ...theme, id: 'custom_theme', accentHex: hex })}
                    style={{ backgroundColor: hex }}
                    className={`w-7 h-7 rounded-lg cursor-pointer border-2 ${
                      theme.accentHex.toUpperCase() === hex ? 'border-white scale-110' : 'border-transparent'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <label className="block space-y-1">
              <span className={`font-semibold ${s.textPrimary}`}>Papel de Parede do Console</span>
              <select
                value={theme.wallpaperId}
                onChange={(e) =>
                  onChangeTheme({
                    ...theme,
                    wallpaperId: e.target.value as NexusThemeConfig['wallpaperId'],
                  })
                }
                className={`w-full rounded-lg border ${s.cardBorder} ${s.subCardBg} ${s.textPrimary} px-3 py-2`}
              >
                {THEME_WALLPAPERS.map((wp) => (
                  <option key={wp.id} value={wp.id}>
                    {wp.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className={`font-semibold ${s.textPrimary}`}>Estilo dos Cartões</span>
              <select
                value={theme.cardRadius}
                onChange={(e) =>
                  onChangeTheme({
                    ...theme,
                    cardRadius: e.target.value as NexusThemeConfig['cardRadius'],
                  })
                }
                className={`w-full rounded-lg border ${s.cardBorder} ${s.subCardBg} ${s.textPrimary} px-3 py-2`}
              >
                <option value="retroid">Retroid Console (Suave)</option>
                <option value="rounded">Arredondado Moderno</option>
                <option value="sharp">Reto Técnico</option>
              </select>
            </label>
          </div>

          <div className="space-y-3">
            <label className="block space-y-1">
              <div className="flex justify-between">
                <span className={`font-semibold ${s.textPrimary}`}>Opacidade dos Painéis</span>
                <span className="font-mono tabular-nums text-cyan-400">{Math.round(theme.panelOpacity * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.75"
                max="1.0"
                step="0.02"
                value={theme.panelOpacity}
                onChange={(e) => onChangeTheme({ ...theme, panelOpacity: Number(e.target.value) })}
                className="w-full accent-lime-400"
              />
            </label>

            <div className="flex items-center justify-between pt-2">
              <span className={`font-semibold ${s.textPrimary}`}>Layout Inicial</span>
              <button
                type="button"
                onClick={() =>
                  onChangeTheme({
                    ...theme,
                    homeLayout: theme.homeLayout === 'console_grid' ? 'compact_list' : 'console_grid',
                  })
                }
                className={`px-3 py-1.5 rounded-lg border ${s.cardBorder} ${s.subCardBg} ${s.textPrimary} font-semibold cursor-pointer`}
              >
                {theme.homeLayout === 'console_grid' ? 'Grade Console' : 'Lista Compacta'}
              </button>
            </div>

            <div className="flex items-center justify-between">
              <span className={`font-semibold ${s.textPrimary}`}>Efeitos Sonoros UI</span>
              <button
                type="button"
                onClick={onToggleSound}
                className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                  soundEnabled ? 'bg-lime-400 text-slate-950' : `${s.subCardBg} ${s.textSecondary} border ${s.cardBorder}`
                }`}
              >
                {soundEnabled ? 'Ligado' : 'Mudo'}
              </button>
            </div>
          </div>
        </div>

        {/* JSON Theme Import with Rollback */}
        <div className={`rounded-xl border ${s.cardBorder} ${s.subCardBg} p-4 space-y-3`}>
          <div className="flex items-center justify-between gap-2">
            <span className={`text-xs font-bold ${s.textPrimary}`}>
              Importar Tema JSON (Validação de Esquema + Rollback Seguro)
            </span>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={importJsonText}
              onChange={(e) => setImportJsonText(e.target.value)}
              placeholder='Cole JSON ex: {"name":"Meu Tema","mode":"neon","accentHex":"#00E5FF"}'
              className={`flex-1 rounded-lg border ${s.cardBorder} ${s.cardBg} ${s.textPrimary} px-3 py-2 text-xs font-mono`}
            />
            <button
              type="button"
              onClick={handleImportTheme}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-bold cursor-pointer shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              Aplicar JSON
            </button>
          </div>
          {importFeedback && (
            <div
              className={`flex items-center gap-2 text-xs ${
                importFeedback.ok ? 'text-lime-400' : 'text-rose-400'
              }`}
            >
              {importFeedback.ok ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
              <span>{importFeedback.msg}</span>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 2: VIRTUAL CONTROLS LAYER */}
      <section className={`${s.radiusClass} border ${s.cardBorder} ${s.cardBg} p-6 space-y-5`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-cyan-400" />
            <div>
              <h2 className={`text-lg font-bold ${s.textPrimary}`}>Controles Virtuais na Tela</h2>
              <p className={`text-xs ${s.textSecondary}`}>
                Aplicado aos jogos HTML5 e simulações do NEXUS (não substitui overlays nativos dentro de apps externos protegidos)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onChangeControls(DEFAULT_VIRTUAL_CONTROLS)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border ${s.cardBorder} ${s.subCardBg} ${s.textPrimary} text-xs font-semibold cursor-pointer self-start`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restaurar Controles
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <button
            type="button"
            onClick={() => onChangeControls({ ...controls, enabled: !controls.enabled })}
            className={`p-3 rounded-xl border text-left cursor-pointer ${
              controls.enabled ? 'border-lime-400 bg-lime-400/10' : `${s.cardBorder} ${s.subCardBg}`
            }`}
          >
            <div className={`font-bold ${s.textPrimary}`}>Camada Tátil</div>
            <div className={s.textSecondary}>{controls.enabled ? 'Visível nos jogos' : 'Oculta'}</div>
          </button>

          <button
            type="button"
            onClick={() =>
              onChangeControls({
                ...controls,
                controlStyle: controls.controlStyle === 'dpad' ? 'analog' : 'dpad',
              })
            }
            className={`p-3 rounded-xl border text-left cursor-pointer ${s.cardBorder} ${s.subCardBg}`}
          >
            <div className={`font-bold ${s.textPrimary}`}>Direcional Esquerdo</div>
            <div className="text-cyan-400 font-semibold">
              {controls.controlStyle === 'dpad' ? 'D-Pad Clássico' : 'Analógico L3'}
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              onChangeControls({
                ...controls,
                layoutMode: controls.layoutMode === 'landscape' ? 'portrait' : 'landscape',
              })
            }
            className={`p-3 rounded-xl border text-left cursor-pointer ${s.cardBorder} ${s.subCardBg}`}
          >
            <div className={`font-bold ${s.textPrimary}`}>Perfil de Orientação</div>
            <div className="text-cyan-400 font-semibold">
              {controls.layoutMode === 'landscape' ? 'Paisagem (Handheld)' : 'Retrato (Celular)'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onChangeControls({ ...controls, hapticsEnabled: !controls.hapticsEnabled })}
            className={`p-3 rounded-xl border text-left cursor-pointer ${s.cardBorder} ${s.subCardBg}`}
          >
            <div className={`font-bold ${s.textPrimary}`}>Vibração Opcional</div>
            <div className={s.textSecondary}>{controls.hapticsEnabled ? 'Ativada (14ms)' : 'Desativada'}</div>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
          <label className="space-y-1">
            <div className="flex justify-between">
              <span className={s.textPrimary}>Tamanho dos Botões</span>
              <span className="font-mono tabular-nums text-cyan-400">{Math.round(controls.scale * 100)}%</span>
            </div>
            <input
              type="range"
              min="0.7"
              max="1.4"
              step="0.05"
              value={controls.scale}
              onChange={(e) =>
                onChangeControls(clampVirtualControls({ ...controls, scale: Number(e.target.value) }))
              }
              className="w-full accent-lime-400"
            />
          </label>

          <label className="space-y-1">
            <div className="flex justify-between">
              <span className={s.textPrimary}>Opacidade</span>
              <span className="font-mono tabular-nums text-cyan-400">{Math.round(controls.opacity * 100)}%</span>
            </div>
            <input
              type="range"
              min="0.25"
              max="1.0"
              step="0.05"
              value={controls.opacity}
              onChange={(e) =>
                onChangeControls(clampVirtualControls({ ...controls, opacity: Number(e.target.value) }))
              }
              className="w-full accent-cyan-400"
            />
          </label>

          <label className="space-y-1">
            <div className="flex justify-between">
              <span className={s.textPrimary}>Posição Vertical</span>
              <span className="font-mono tabular-nums text-cyan-400">{controls.offsetY} px</span>
            </div>
            <input
              type="range"
              min="-32"
              max="32"
              step="4"
              value={controls.offsetY}
              onChange={(e) =>
                onChangeControls(clampVirtualControls({ ...controls, offsetY: Number(e.target.value) }))
              }
              className="w-full accent-lime-400"
            />
          </label>
        </div>

        {/* Live Virtual Gamepad Sandbox */}
        <div className="rounded-2xl border border-cyan-400/25 bg-[#071124] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span className="font-semibold">Prévia Interativa dos Controles</span>
            <span className="font-mono text-lime-400">{padLog}</span>
          </div>
          {controls.enabled ? (
            <VirtualGamepadOverlay
              profile={controls}
              onButtonPress={(_, label) => setPadLog(`Botão pressionado: ${label}`)}
            />
          ) : (
            <div className="py-8 text-center text-xs text-slate-400">
              Camada tátil oculta. Ative &quot;Camada Tátil&quot; acima para visualizar e testar.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
