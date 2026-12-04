import { useRef, useState } from 'react';
import { X, RotateCcw, Gamepad2 } from 'lucide-react';
import { PlayableGame } from '../engine/builtinGames';
import { VisionXConfig, computeVisionCssFilter } from '../engine/visionEngine';
import { VirtualControlsProfile } from '../engine/virtualControls';
import { VisionOverlaySurface } from './VisionOverlaySurface';
import { VirtualGamepadOverlay } from './VirtualGamepadOverlay';

interface GameRunnerModalProps {
  game: PlayableGame;
  vision: VisionXConfig;
  virtualControls: VirtualControlsProfile;
  onClose: () => void;
}

export function GameRunnerModal({ game, vision, virtualControls, onClose }: GameRunnerModalProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [showControls, setShowControls] = useState(virtualControls.enabled && virtualControls.showInGames);

  const handleRestart = () => {
    if (iframeRef.current && game.htmlCode) {
      iframeRef.current.srcdoc = '';
      window.setTimeout(() => {
        if (iframeRef.current && game.htmlCode) {
          iframeRef.current.srcdoc = game.htmlCode;
        }
      }, 20);
    }
  };

  const forwardVirtualKey = (code: string) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true }));
    window.setTimeout(() => {
      win.dispatchEvent(new KeyboardEvent('keyup', { code, key: code, bubbles: true }));
    }, 80);
  };

  const tryNativeLaunch = () => {
    const w = window as unknown as { NexusBridge?: { launchApp?: (pkg: string) => boolean } };
    if (w.NexusBridge?.launchApp) {
      return w.NexusBridge.launchApp(game.packageName);
    }
    return false;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Executando ${game.title}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-3 md:p-4"
    >
      <div className="w-full max-w-4xl max-h-[94vh] rounded-2xl border border-cyan-400/30 bg-[#0b1834] shadow-2xl overflow-y-auto flex flex-col">
        <div className="flex items-center justify-between gap-4 px-5 py-3 border-b border-white/10 bg-[#0e2044] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <Gamepad2 className="w-5 h-5 text-lime-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base font-bold text-white truncate">{game.title}</h2>
              <p className="text-xs text-slate-400 truncate">
                {game.packageName} · VISION X: {vision.label}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {game.htmlCode && (
              <>
                <button
                  type="button"
                  onClick={() => setShowControls((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-cyan-200 transition-colors cursor-pointer"
                >
                  Controles: {showControls ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reiniciar
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar jogo"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 text-xs font-semibold text-rose-200 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
              Sair
            </button>
          </div>
        </div>

        <div className="bg-[#060f22] flex flex-col items-center justify-center p-3 gap-2">
          {game.htmlCode ? (
            <>
              <div
                className="relative w-full h-[300px] md:h-[340px] rounded-xl overflow-hidden border border-white/10"
                style={{
                  filter: computeVisionCssFilter(vision),
                  imageRendering: vision.pixelArtFilter === 'crisp_nearest' ? 'pixelated' : 'auto',
                }}
              >
                <iframe
                  ref={iframeRef}
                  title={game.title}
                  srcDoc={game.htmlCode}
                  sandbox="allow-scripts"
                  className="w-full h-full bg-[#071124]"
                />
                <VisionOverlaySurface vision={vision} />
              </div>

              {showControls && (
                <div className="w-full rounded-xl border border-white/10 bg-[#081329]">
                  <VirtualGamepadOverlay
                    profile={{ ...virtualControls, enabled: true }}
                    compact
                    onButtonPress={(code) => forwardVirtualKey(code)}
                  />
                </div>
              )}
            </>
          ) : (
            <div className="max-w-lg text-center space-y-4 p-8">
              <h3 className="text-lg font-bold text-white">Integração Android Intent</h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                No APK compilado para Android, o NEXUS verifica via <code className="text-lime-300">PackageManager</code> se{' '}
                <code className="text-cyan-300 bg-slate-900 px-1.5 py-0.5 rounded">{game.packageName}</code> está instalado e dispara{' '}
                <code className="text-cyan-300 bg-slate-900 px-1.5 py-0.5 rounded">NexusBridge.launchApp</code> sem exigir root.
              </p>
              <button
                type="button"
                onClick={tryNativeLaunch}
                className="px-4 py-2 rounded-xl bg-lime-400 text-slate-950 text-xs font-bold cursor-pointer"
              >
                Disparar Intent (Android APK)
              </button>
              <p className="text-xs text-slate-400">
                Em navegador web padrão, apps nativos externos não podem ser iniciados por sandbox do browser — use jogos HTML5 ou gere novos jogos no Estúdio IA.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
