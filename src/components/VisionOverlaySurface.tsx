import { VisionXConfig } from '../engine/visionEngine';

interface VisionOverlaySurfaceProps {
  vision: VisionXConfig;
}

export function VisionOverlaySurface({ vision }: VisionOverlaySurfaceProps) {
  const showScanlines = vision.crtEnabled || vision.scanlines > 0.02;
  const scanlineAlpha = vision.crtEnabled
    ? Math.max(0.18, vision.scanlines * 0.42)
    : vision.scanlines * 0.42;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {showScanlines && (
        <div
          style={{
            backgroundImage: `repeating-linear-gradient(to bottom, rgba(0, 0, 0, ${scanlineAlpha.toFixed(3)}) 0px, rgba(0, 0, 0, ${scanlineAlpha.toFixed(3)}) 1px, transparent 1px, transparent 3px)`,
          }}
          className="absolute inset-0"
        />
      )}

      {(vision.dithering > 0.02 || vision.pixelation > 0.02) && (
        <div
          style={{
            opacity: Math.min(0.45, vision.dithering * 0.3 + vision.pixelation * 0.25),
            backgroundImage:
              'radial-gradient(rgba(255,255,255,0.22) 1px, transparent 0), radial-gradient(rgba(0,0,0,0.28) 1px, transparent 0)',
            backgroundSize: `${Math.max(2, Math.round(2 + vision.pixelation * 4))}px ${Math.max(2, Math.round(2 + vision.pixelation * 4))}px`,
            backgroundPosition: '0 0, 1px 1px',
          }}
          className="absolute inset-0"
        />
      )}

      {vision.vignette > 0.01 && (
        <div
          style={{
            background: `radial-gradient(circle at center, transparent ${Math.round(72 - vision.vignette * 32)}%, rgba(2, 6, 18, ${(vision.vignette * 0.92).toFixed(2)}) 100%)`,
          }}
          className="absolute inset-0"
        />
      )}

      {vision.crtEnabled && (
        <div
          style={{
            boxShadow: 'inset 0 0 28px rgba(0, 229, 255, 0.14), inset 0 0 60px rgba(0, 0, 0, 0.55)',
          }}
          className="absolute inset-0 rounded-xl border border-cyan-300/20"
        />
      )}
    </div>
  );
}
