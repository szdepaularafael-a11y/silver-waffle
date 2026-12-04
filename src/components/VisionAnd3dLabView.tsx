import { useState } from 'react';
import {
  Box,
  Trees,
  Sparkles,
  SlidersHorizontal,
  Layers,
  RotateCcw,
  Tv,
  ShieldCheck,
} from 'lucide-react';
import { VoxelEngineCanvas, BiomeMode } from './VoxelEngineCanvas';
import { VisionOverlaySurface } from './VisionOverlaySurface';
import {
  DEFAULT_VISION_CONFIG,
  VISION_X_PRESETS,
  VisionXConfig,
  clampVisionConfig,
} from '../engine/visionEngine';
import { VirtualNexusFile } from '../engine/fileFormats';
import { NexusThemeConfig, getThemeSurfaceClasses } from '../engine/themeEngine';

interface VisionAnd3dLabViewProps {
  vision: VisionXConfig;
  theme: NexusThemeConfig;
  files: VirtualNexusFile[];
  reducedMotion: boolean;
  onChangeVision: (next: VisionXConfig) => void;
  onOpenFileInOs: (file: VirtualNexusFile) => void;
  onFpsUpdate?: (fps: number) => void;
}

export function VisionAnd3dLabView({
  vision,
  theme,
  files,
  reducedMotion,
  onChangeVision,
  onOpenFileInOs,
  onFpsUpdate,
}: VisionAnd3dLabViewProps) {
  const s = getThemeSurfaceClasses(theme);
  const [biome, setBiome] = useState<BiomeMode>('forest');
  const [fileGraphMode, setFileGraphMode] = useState(true);
  const [selectedCubeFile, setSelectedCubeFile] = useState<VirtualNexusFile | null>(null);
  const [cameraResetTick, setCameraResetTick] = useState(0);
  const [fps, setFps] = useState(60);
  const [frameMs, setFrameMs] = useState(16);
  const [rendererName, setRendererName] = useState('WebGL2');

  const updateNum = (key: keyof VisionXConfig, value: number) => {
    onChangeVision(
      clampVisionConfig({
        ...vision,
        id: 'custom_vision_x',
        label: 'Custom Vision X',
        [key]: value,
      })
    );
  };

  return (
    <div className="space-y-6">
      {/* Header + 3D Scene Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className={`text-2xl font-extrabold ${s.textPrimary}`}>
            NEXUS VISION X & Laboratório Gráfico 3D
          </h1>
          <p className={`text-xs mt-1 ${s.textSecondary}`}>
            Subsistema visual em tempo real + motor Three.js interativo · Arraste para girar, dê zoom e teste presets visuais
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setBiome('forest')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
              biome === 'forest' ? 'bg-lime-400 text-slate-950' : `${s.cardBg} border ${s.cardBorder} ${s.textPrimary}`
            }`}
          >
            <Trees className="w-3.5 h-3.5" />
            Ilha Voxel
          </button>
          <button
            type="button"
            onClick={() => setBiome('cavern')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
              biome === 'cavern' ? 'bg-cyan-400 text-slate-950' : `${s.cardBg} border ${s.cardBorder} ${s.textPrimary}`
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Arena Cristal
          </button>
          <button
            type="button"
            onClick={() => setBiome('sunset')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
              biome === 'sunset' ? 'bg-amber-400 text-slate-950' : `${s.cardBg} border ${s.cardBorder} ${s.textPrimary}`
            }`}
          >
            Pôr-do-Sol
          </button>
          <button
            type="button"
            onClick={() => setFileGraphMode((v) => !v)}
            aria-pressed={fileGraphMode}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
              fileGraphMode
                ? 'bg-[#173674] border border-cyan-400/50 text-cyan-200'
                : `${s.cardBg} border ${s.cardBorder} ${s.textPrimary}`
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            Cubos: {fileGraphMode ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            onClick={() => setCameraResetTick((t) => t + 1)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border ${s.cardBorder} ${s.cardBg} ${s.textPrimary} text-xs font-semibold whitespace-nowrap cursor-pointer`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Resetar
          </button>
        </div>
      </div>

      {/* Live 3D Viewport + VISION X Optical Overlay */}
      <div className="relative rounded-2xl border border-cyan-400/25 bg-[#071124] overflow-hidden">
        <div className="h-[430px] w-full relative">
          <VoxelEngineCanvas
            biome={biome}
            vision={vision}
            fileGraphMode={fileGraphMode}
            files={files}
            reducedMotion={reducedMotion}
            cameraResetTick={cameraResetTick}
            onSelectFile={(f) => setSelectedCubeFile(f)}
            onMetrics={(f, ms, rName) => {
              setFps(f);
              setFrameMs(ms);
              setRendererName(rName);
              onFpsUpdate?.(f);
            }}
          />
          <VisionOverlaySurface vision={vision} />
        </div>

        {/* Clean Top-Left Spec Overlay (No backdrop-blur over WebGL!) */}
        <div className="absolute top-3 left-3 z-20 px-3.5 py-2 rounded-xl bg-[#071124]/90 border border-white/15 text-xs font-mono tabular-nums text-slate-200 pointer-events-none">
          {fps} FPS · {frameMs}ms · {vision.label} · {rendererName.slice(0, 26)}
        </div>

        {selectedCubeFile && (
          <div className="absolute top-3 right-3 z-20 max-w-xs rounded-xl bg-[#071124]/95 border border-cyan-400/40 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-cyan-300 truncate">{selectedCubeFile.name}</span>
              <button
                type="button"
                onClick={() => setSelectedCubeFile(null)}
                className="text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Fechar
              </button>
            </div>
            <p className="text-[11px] font-mono text-slate-300">
              {selectedCubeFile.folder} · {selectedCubeFile.sizeBytes} B · {selectedCubeFile.hash}
            </p>
            <button
              type="button"
              onClick={() => onOpenFileInOs(selectedCubeFile)}
              className="w-full py-1.5 rounded-lg bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-bold cursor-pointer"
            >
              Abrir no Arquivos OS
            </button>
          </div>
        )}
      </div>

      {/* NEXUS VISION X Controls & Presets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Presets & Disclosure */}
        <div className={`lg:col-span-5 ${s.radiusClass} border ${s.cardBorder} ${s.cardBg} p-6 space-y-5`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-lime-400" />
              <h2 className={`text-base font-bold ${s.textPrimary}`}>Perfis NEXUS VISION X</h2>
            </div>
            <button
              type="button"
              onClick={() => onChangeVision(DEFAULT_VISION_CONFIG)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border ${s.cardBorder} ${s.subCardBg} ${s.textPrimary} text-xs font-semibold cursor-pointer`}
            >
              <RotateCcw className="w-3 h-3" />
              Restaurar Padrões
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {VISION_X_PRESETS.map((preset) => {
              const active = vision.id === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChangeVision(preset)}
                  className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#122a5a] border-lime-400 text-white'
                      : `${s.subCardBg} ${s.cardBorder} ${s.textPrimary} hover:border-cyan-400/40`
                  }`}
                >
                  <div className="text-sm font-bold">{preset.label}</div>
                  <div className={`text-[11px] mt-1 leading-snug ${active ? 'text-slate-300' : s.textSecondary}`}>
                    {preset.description}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Toggles */}
          <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
            <button
              type="button"
              onClick={() =>
                onChangeVision({
                  ...vision,
                  id: 'custom_vision_x',
                  label: 'Custom Vision X',
                  crtEnabled: !vision.crtEnabled,
                })
              }
              aria-pressed={vision.crtEnabled}
              className={`p-3 rounded-xl border text-left cursor-pointer ${
                vision.crtEnabled
                  ? 'border-cyan-400 bg-cyan-400/15 text-cyan-200'
                  : `${s.subCardBg} ${s.cardBorder} ${s.textPrimary}`
              }`}
            >
              <Tv className="w-4 h-4 mb-1" />
              <div className="font-bold">Modo CRT Retrô</div>
              <div className={s.textSecondary}>{vision.crtEnabled ? 'Ativo' : 'Desativado'}</div>
            </button>

            <label className={`p-3 rounded-xl border ${s.cardBorder} ${s.subCardBg} block space-y-1`}>
              <span className={`font-bold block ${s.textPrimary}`}>Filtro Pixel-Art</span>
              <select
                value={vision.pixelArtFilter}
                onChange={(e) =>
                  onChangeVision({
                    ...vision,
                    id: 'custom_vision_x',
                    label: 'Custom Vision X',
                    pixelArtFilter: e.target.value as VisionXConfig['pixelArtFilter'],
                  })
                }
                className={`w-full rounded bg-transparent font-mono text-[11px] ${s.textPrimary}`}
              >
                <option value="none">Suave (Padrão)</option>
                <option value="crisp_nearest">Nearest Crisp</option>
                <option value="soft_scan">Scanline Mix</option>
              </select>
            </label>
          </div>

          <div className="rounded-xl border border-cyan-400/20 bg-cyan-500/10 p-3.5 flex items-start gap-2.5 text-[11px] text-cyan-100 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-cyan-300 shrink-0 mt-0.5" />
            <span>
              <strong>Escopo Real:</strong> O NEXUS VISION X aplica calibração em tempo real nas superfícies do launcher, jogos HTML5 e laboratório 3D. Perfis comerciais como &quot;Crisp&quot; ou &quot;Vibrant&quot; são presets visuais — o app não aumenta resolução física de hardware nem injeta filtros sobre outros apps protegidos pelo Android.
            </span>
          </div>
        </div>

        {/* Right: Detailed Calibration Sliders */}
        <div className={`lg:col-span-7 ${s.radiusClass} border ${s.cardBorder} ${s.cardBg} p-6 space-y-4`}>
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-cyan-400" />
            <h2 className={`text-base font-bold ${s.textPrimary}`}>Calibração Fina — NEXUS VISION X</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5 text-xs">
            {(
              [
                ['saturation', 'Saturação de Cor', 0.4, 2.0, 0.05, `${vision.saturation.toFixed(2)}x`],
                ['contrast', 'Contraste', 0.6, 1.8, 0.02, `${vision.contrast.toFixed(2)}x`],
                ['brightness', 'Brilho', 0.6, 1.5, 0.02, `${Math.round(vision.brightness * 100)}%`],
                ['gamma', 'Gama', 0.7, 1.6, 0.02, `${vision.gamma.toFixed(2)}`],
                ['colorTemp', 'Temperatura (Frio / Quente)', -1.0, 1.0, 0.05, `${vision.colorTemp > 0 ? '+' : ''}${vision.colorTemp.toFixed(2)}`],
                ['sharpness', 'Nitidez Visual', 0.0, 1.0, 0.05, `${Math.round(vision.sharpness * 100)}%`],
                ['glow', 'Iluminação & Emissivo', 0.0, 1.0, 0.05, `${Math.round(vision.glow * 100)}%`],
                ['vignette', 'Vinheta Óptica', 0.0, 0.85, 0.05, `${Math.round(vision.vignette * 100)}%`],
                ['scanlines', 'Linhas CRT (Scanlines)', 0.0, 1.0, 0.05, `${Math.round(vision.scanlines * 100)}%`],
                ['pixelation', 'Pixelação de Grade', 0.0, 1.0, 0.05, `${Math.round(vision.pixelation * 100)}%`],
                ['dithering', 'Dithering Retrô', 0.0, 1.0, 0.05, `${Math.round(vision.dithering * 100)}%`],
                ['particles', 'Densidade Partículas 3D', 0.0, 1.0, 0.05, `${Math.round(vision.particles * 100)}%`],
                ['animSpeed', 'Velocidade Motor 3D', 0.2, 2.0, 0.05, `${vision.animSpeed.toFixed(2)}x`],
              ] as Array<[keyof VisionXConfig, string, number, number, number, string]>
            ).map(([key, label, min, max, step, display]) => (
              <label key={key} className="block space-y-1">
                <div className="flex justify-between">
                  <span className={s.textPrimary}>{label}</span>
                  <span className="font-mono tabular-nums text-cyan-400">{display}</span>
                </div>
                <input
                  type="range"
                  min={min}
                  max={max}
                  step={step}
                  value={Number(vision[key])}
                  onChange={(e) => updateNum(key, Number(e.target.value))}
                  className="w-full accent-lime-400"
                />
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
