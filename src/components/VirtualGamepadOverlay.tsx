import { useState } from 'react';
import { VirtualControlsProfile, triggerControlHaptic } from '../engine/virtualControls';

interface VirtualGamepadOverlayProps {
  profile: VirtualControlsProfile;
  onButtonPress?: (code: string, label: string) => void;
  compact?: boolean;
}

export function VirtualGamepadOverlay({
  profile,
  onButtonPress,
  compact = false,
}: VirtualGamepadOverlayProps) {
  const [lastInput, setLastInput] = useState<string | null>(null);

  if (!profile.enabled) return null;

  const fire = (code: string, label: string) => {
    triggerControlHaptic(profile.hapticsEnabled);
    setLastInput(label);
    onButtonPress?.(code, label);
    window.setTimeout(() => setLastInput(null), 160);
  };

  const scaleStyle = {
    transform: `scale(${profile.scale}) translateY(${profile.offsetY}px)`,
    opacity: profile.opacity,
  };

  const btnBase =
    'select-none active:scale-95 transition-transform flex items-center justify-center font-bold border border-white/20 bg-slate-900/90 text-white shadow cursor-pointer';

  return (
    <div
      style={scaleStyle}
      className={`w-full origin-center ${
        profile.layoutMode === 'portrait'
          ? 'flex flex-col items-center gap-3'
          : 'flex items-center justify-between gap-4'
      } ${compact ? 'py-2 px-3' : 'py-4 px-5'}`}
      data-testid="virtual-gamepad-overlay"
    >
      {/* Left Cluster: D-Pad or Analog Stick */}
      {profile.controlStyle === 'dpad' ? (
        <div className="grid grid-cols-3 gap-1 w-28 h-28 shrink-0">
          <div />
          <button
            type="button"
            aria-label="D-Pad Cima"
            onClick={() => fire('ArrowUp', 'UP')}
            className={`${btnBase} rounded-t-lg text-xs ${lastInput === 'UP' ? 'bg-cyan-400 text-slate-950' : ''}`}
          >
            ▲
          </button>
          <div />
          <button
            type="button"
            aria-label="D-Pad Esquerda"
            onClick={() => fire('ArrowLeft', 'LEFT')}
            className={`${btnBase} rounded-l-lg text-xs ${lastInput === 'LEFT' ? 'bg-cyan-400 text-slate-950' : ''}`}
          >
            ◀
          </button>
          <div className="rounded bg-slate-950/90 border border-white/10" />
          <button
            type="button"
            aria-label="D-Pad Direita"
            onClick={() => fire('ArrowRight', 'RIGHT')}
            className={`${btnBase} rounded-r-lg text-xs ${lastInput === 'RIGHT' ? 'bg-cyan-400 text-slate-950' : ''}`}
          >
            ▶
          </button>
          <div />
          <button
            type="button"
            aria-label="D-Pad Baixo"
            onClick={() => fire('ArrowDown', 'DOWN')}
            className={`${btnBase} rounded-b-lg text-xs ${lastInput === 'DOWN' ? 'bg-cyan-400 text-slate-950' : ''}`}
          >
            ▼
          </button>
          <div />
        </div>
      ) : (
        <div className="relative w-24 h-24 rounded-full border-2 border-cyan-400/40 bg-slate-950/80 flex items-center justify-center shrink-0">
          <button
            type="button"
            aria-label="Analógico Esquerdo"
            onClick={() => fire('Space', 'STICK')}
            className={`w-12 h-12 rounded-full border border-cyan-300/60 bg-slate-800 text-[10px] font-bold text-cyan-200 active:scale-90 cursor-pointer ${
              lastInput === 'STICK' ? 'bg-cyan-400 text-slate-950' : ''
            }`}
          >
            L3
          </button>
        </div>
      )}

      {/* Center Menu Buttons */}
      <div className="flex flex-col items-center gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fire('ShiftLeft', 'SELECT')}
            className="px-3 py-1.5 rounded-lg border border-white/15 bg-slate-900/90 text-[10px] font-bold tracking-wider text-slate-200 active:scale-95 cursor-pointer"
          >
            SELECT
          </button>
          <button
            type="button"
            onClick={() => fire('Enter', 'START')}
            className="px-3 py-1.5 rounded-lg border border-white/15 bg-slate-900/90 text-[10px] font-bold tracking-wider text-lime-300 active:scale-95 cursor-pointer"
          >
            START
          </button>
        </div>
        {lastInput && (
          <span className="text-[11px] font-mono text-cyan-300 tabular-nums">Input: {lastInput}</span>
        )}
      </div>

      {/* Right Cluster: Retroid Face Buttons */}
      <div className="grid grid-cols-3 gap-1 w-28 h-28 shrink-0">
        <div />
        <button
          type="button"
          onClick={() => fire('KeyX', 'X')}
          className={`${btnBase} rounded-full text-xs text-cyan-300 ${lastInput === 'X' ? 'bg-cyan-400 text-slate-950' : ''}`}
        >
          X
        </button>
        <div />
        <button
          type="button"
          onClick={() => fire('KeyY', 'Y')}
          className={`${btnBase} rounded-full text-xs text-amber-300 ${lastInput === 'Y' ? 'bg-amber-400 text-slate-950' : ''}`}
        >
          Y
        </button>
        <div />
        <button
          type="button"
          onClick={() => fire('Space', 'A')}
          className={`${btnBase} rounded-full text-xs text-lime-300 ${lastInput === 'A' ? 'bg-lime-400 text-slate-950' : ''}`}
        >
          A
        </button>
        <div />
        <button
          type="button"
          onClick={() => fire('KeyZ', 'B')}
          className={`${btnBase} rounded-full text-xs text-rose-300 ${lastInput === 'B' ? 'bg-rose-400 text-slate-950' : ''}`}
        >
          B
        </button>
        <div />
      </div>
    </div>
  );
}
