import { useEffect, useState } from 'react';

export interface DeviceTelemetry {
  clockStr: string;
  dateStr: string;
  batteryPct: number | null;
  batteryCharging: boolean | null;
  deviceMemoryGb: number | null;
  cpuCores: number | null;
  jsHeapUsedMb: number | null;
  jsHeapLimitMb: number | null;
  networkType: string;
  online: boolean;
  platform: string;
  viewportSize: string;
  historyMemMb: number[];
}

interface NavigatorExt extends Navigator {
  getBattery?: () => Promise<{
    level: number;
    charging: boolean;
    addEventListener: (ev: string, cb: () => void) => void;
    removeEventListener: (ev: string, cb: () => void) => void;
  }>;
  deviceMemory?: number;
  connection?: { effectiveType?: string; type?: string };
}

interface PerformanceExt extends Performance {
  memory?: {
    usedJSHeapSize: number;
    jsHeapSizeLimit: number;
  };
}

export function useDeviceTelemetry(): DeviceTelemetry {
  const [telemetry, setTelemetry] = useState<DeviceTelemetry>(() => {
    const now = new Date();
    return {
      clockStr: now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      dateStr: now.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' }),
      batteryPct: null,
      batteryCharging: null,
      deviceMemoryGb: typeof navigator !== 'undefined' ? (navigator as NavigatorExt).deviceMemory ?? null : null,
      cpuCores: typeof navigator !== 'undefined' ? navigator.hardwareConcurrency ?? null : null,
      jsHeapUsedMb: null,
      jsHeapLimitMb: null,
      networkType: 'Indisponível',
      online: typeof navigator !== 'undefined' ? navigator.onLine : true,
      platform: typeof navigator !== 'undefined' ? navigator.platform || 'Web/Android' : 'Web',
      viewportSize: typeof window !== 'undefined' ? `${window.innerWidth}×${window.innerHeight}` : '1440×900',
      historyMemMb: [],
    };
  });

  useEffect(() => {
    let batteryRef: Awaited<ReturnType<NonNullable<NavigatorExt['getBattery']>>> | null = null;

    const sample = () => {
      const now = new Date();
      const nav = navigator as NavigatorExt;
      const perf = performance as PerformanceExt;
      const heapUsed = perf.memory ? Math.round(perf.memory.usedJSHeapSize / (1024 * 1024)) : null;
      const heapLimit = perf.memory ? Math.round(perf.memory.jsHeapSizeLimit / (1024 * 1024)) : null;

      setTelemetry((prev) => ({
        ...prev,
        clockStr: now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        dateStr: now.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' }),
        deviceMemoryGb: nav.deviceMemory ?? null,
        cpuCores: nav.hardwareConcurrency ?? null,
        jsHeapUsedMb: heapUsed,
        jsHeapLimitMb: heapLimit,
        networkType: nav.connection?.effectiveType?.toUpperCase() ?? (navigator.onLine ? 'Online' : 'Offline'),
        online: navigator.onLine,
        viewportSize: `${window.innerWidth}×${window.innerHeight}`,
        historyMemMb:
          heapUsed !== null ? [...prev.historyMemMb.slice(-19), heapUsed] : prev.historyMemMb,
      }));
    };

    const updateBattery = () => {
      if (!batteryRef) return;
      setTelemetry((prev) => ({
        ...prev,
        batteryPct: Math.round(batteryRef!.level * 100),
        batteryCharging: batteryRef!.charging,
      }));
    };

    const nav = navigator as NavigatorExt;
    if (nav.getBattery) {
      nav.getBattery().then((bat) => {
        batteryRef = bat;
        updateBattery();
        bat.addEventListener('levelchange', updateBattery);
        bat.addEventListener('chargingchange', updateBattery);
      }).catch(() => {});
    }

    sample();
    const timer = window.setInterval(sample, 4000);
    window.addEventListener('resize', sample);
    window.addEventListener('online', sample);
    window.addEventListener('offline', sample);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('resize', sample);
      window.removeEventListener('online', sample);
      window.removeEventListener('offline', sample);
      if (batteryRef) {
        batteryRef.removeEventListener('levelchange', updateBattery);
        batteryRef.removeEventListener('chargingchange', updateBattery);
      }
    };
  }, []);

  return telemetry;
}
