import test from 'node:test';
import assert from 'node:assert/strict';
import { clampVisionConfig, computeVisionCssFilter, DEFAULT_VISION_CONFIG, validateVisionConfigJson } from './visionEngine.ts';
import { matchEmulatorsByExtension } from './emulatorHub.ts';
import { clampVirtualControls, DEFAULT_VIRTUAL_CONTROLS } from './virtualControls.ts';
import { validateThemeImport } from './themeEngine.ts';

test('NEXUS VISION X clamps out-of-range calibration parameters', () => {
  const clamped = clampVisionConfig({
    ...DEFAULT_VISION_CONFIG,
    saturation: 99,
    contrast: 0.05,
    vignette: 4.5,
    scanlines: -2,
    animSpeed: 10,
  });
  assert.equal(clamped.saturation, 2.0);
  assert.equal(clamped.contrast, 0.6);
  assert.equal(clamped.vignette, 0.85);
  assert.equal(clamped.scanlines, 0.0);
  assert.equal(clamped.animSpeed, 2.0);
});

test('NEXUS VISION X computes valid CSS filter string and rejects invalid JSON', () => {
  const css = computeVisionCssFilter(DEFAULT_VISION_CONFIG);
  assert.ok(css.includes('saturate('));
  assert.ok(css.includes('contrast('));
  const invalid = validateVisionConfigJson('{broken json');
  assert.equal(invalid.ok, false);
});

test('Emulator hub matches compatible external Android emulators by file extension', () => {
  const psp = matchEmulatorsByExtension('.cso');
  assert.ok(psp.some((e) => e.id === 'ppsspp'));
  const gba = matchEmulatorsByExtension('gba');
  assert.ok(gba.some((e) => e.id === 'retroarch'));
  const unknown = matchEmulatorsByExtension('.xyz_unknown');
  assert.equal(unknown.length, 0);
});

test('Virtual controls profile clamps scale, opacity, and vertical offset', () => {
  const clamped = clampVirtualControls({
    ...DEFAULT_VIRTUAL_CONTROLS,
    scale: 3.0,
    opacity: 0.01,
    offsetY: 120,
  });
  assert.equal(clamped.scale, 1.4);
  assert.equal(clamped.opacity, 0.25);
  assert.equal(clamped.offsetY, 40);
});

test('Theme import validates hex accent color and mode cleanly', () => {
  const bad = validateThemeImport(JSON.stringify({ name: 'Bad', mode: 'neon', accentHex: 'blue' }));
  assert.equal(bad.ok, false);

  const good = validateThemeImport(
    JSON.stringify({
      id: 'my_theme',
      name: 'Retroid Sunset',
      mode: 'retro',
      accentHex: '#FF9900',
      panelOpacity: 0.9,
    })
  );
  assert.equal(good.ok, true);
  if (good.ok) {
    assert.equal(good.theme.accentHex, '#FF9900');
    assert.equal(good.theme.mode, 'retro');
  }
});
