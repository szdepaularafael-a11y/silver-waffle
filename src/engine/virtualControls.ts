export interface VirtualControlsProfile {
  enabled: boolean;
  showInGames: boolean;
  controlStyle: 'dpad' | 'analog';
  layoutMode: 'landscape' | 'portrait';
  scale: number;     // 0.7 - 1.4
  opacity: number;   // 0.25 - 1.0
  offsetY: number;   // -40 to 40 px
  hapticsEnabled: boolean;
}

export const DEFAULT_VIRTUAL_CONTROLS: VirtualControlsProfile = {
  enabled: true,
  showInGames: true,
  controlStyle: 'dpad',
  layoutMode: 'landscape',
  scale: 1.0,
  opacity: 0.85,
  offsetY: 0,
  hapticsEnabled: true,
};

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

export function clampVirtualControls(raw: VirtualControlsProfile): VirtualControlsProfile {
  return {
    ...raw,
    controlStyle: raw.controlStyle === 'analog' ? 'analog' : 'dpad',
    layoutMode: raw.layoutMode === 'portrait' ? 'portrait' : 'landscape',
    scale: clamp(raw.scale, 0.7, 1.4),
    opacity: clamp(raw.opacity, 0.25, 1.0),
    offsetY: clamp(raw.offsetY, -40, 40),
  };
}

export function triggerControlHaptic(enabled: boolean): void {
  if (!enabled || typeof window === 'undefined') return;
  const w = window as unknown as { NexusBridge?: { triggerHapticTick?: () => void } };
  if (w.NexusBridge?.triggerHapticTick) {
    w.NexusBridge.triggerHapticTick();
    return;
  }
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate(14);
  }
}
