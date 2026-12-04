import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NEXUS_FORMAT_SPECS,
  validateSafePath,
  validateNexusFile,
  computeContentHash,
} from './fileFormats';
import {
  compileNexusScript,
  executeUniversalIR,
  rollbackToSnapshot,
  type RuntimeState,
  type NexusCapability,
} from './nexusKernel';
import { buildKnowledgeGraph, getImpactedFiles } from './knowledgeGraph';
import { generateAndroidProjectFiles } from './androidProjectExport';

const ALL_CAPS: NexusCapability[] = [
  'read_project',
  'load_world_assets',
  'apply_visual_profile',
  'apply_perf_profile',
  'index_knowledge_graph',
];

test('format registry provides at least 30 distinct NEXUS formats', () => {
  assert.ok(NEXUS_FORMAT_SPECS.length >= 30, `Expected >= 30 formats, got ${NEXUS_FORMAT_SPECS.length}`);
  const uniqueExts = new Set(NEXUS_FORMAT_SPECS.map((s) => s.ext));
  assert.equal(uniqueExts.size, NEXUS_FORMAT_SPECS.length);
});

test('path security rejects directory traversal and protected system paths', () => {
  assert.equal(validateSafePath('../../etc/passwd').valid, false);
  assert.equal(validateSafePath('/system/bin/sh').valid, false);
  assert.equal(validateSafePath('nexus/worlds/forest.nworld').valid, true);
});

test('file validator rejects untrusted executables and accepts valid .nworld JSON', () => {
  const exeCheck = validateNexusFile({
    name: 'payload.exe',
    folder: 'nexus/bin',
    content: 'MZ',
    sizeBytes: 128,
  });
  assert.equal(exeCheck.valid, false);

  const worldContent = JSON.stringify({ worldName: 'Emerald', biome: 'forest', seed: 42 });
  const worldCheck = validateNexusFile({
    name: 'emerald.nworld',
    folder: 'nexus/worlds',
    content: worldContent,
    sizeBytes: worldContent.length,
  });
  assert.equal(worldCheck.valid, true);
  assert.equal(worldCheck.knownFormat, true);
});

test('NEXUS compiler parses valid .ncmd script into Universal IR and passes contract check', () => {
  const script = `
PACKAGE "PocketMine.Test"
VERSION "1.0"
CAPABILITIES:
  read_project
  load_world_assets
  apply_visual_profile
TASK "Boot":
  VALIDATE_PACKAGE
  LOAD_WORLD_ASSETS cavern
  APPLY_VISUAL_PROFILE crystal_depth
  VERIFY_RESULT
`;
  const result = compileNexusScript(script, ALL_CAPS);
  assert.equal(result.success, true);
  assert.equal(result.contract.passed, true);
  assert.equal(result.ir.length, 4);
  assert.equal(result.ir[1].opcode, 'LOAD_WORLD_ASSETS');
});

test('NEXUS compiler rejects privileged root/shell commands and missing capabilities', () => {
  const malicious = `
PACKAGE "Bad.Mod"
VERSION "1.0"
TASK "Hack":
  ROOT_UNLOCK
  OVERCLOCK_CPU
`;
  const res = compileNexusScript(malicious, ALL_CAPS);
  assert.equal(res.success, false);
  assert.equal(res.contract.passed, false);
  assert.ok(res.contract.rejectedCommands.includes('ROOT_UNLOCK'));
});

test('Universal IR execution updates state and Recovery Engine restores snapshot', () => {
  const script = `
PACKAGE "PocketMine.Swap"
VERSION "1.0"
CAPABILITIES:
  load_world_assets
  apply_visual_profile
TASK "Swap":
  LOAD_WORLD_ASSETS cavern
  APPLY_VISUAL_PROFILE crystal_depth
`;
  const compiled = compileNexusScript(script, ALL_CAPS);
  assert.equal(compiled.success, true);

  const initial: RuntimeState = {
    activeVisualProfile: 'voxel_vivid',
    activeBiome: 'forest',
    activePerfQuality: 'BALANCED',
    indexedNodes: 5,
    lastRunPackage: '',
  };

  const exec = executeUniversalIR(compiled.ast!.packageName, compiled.ir, initial);
  assert.equal(exec.success, true);
  assert.equal(exec.nextState.activeBiome, 'cavern');
  assert.equal(exec.nextState.activeVisualProfile, 'crystal_depth');

  const restored = rollbackToSnapshot(exec.nextState, exec.snapshot);
  assert.equal(restored.activeBiome, 'forest');
  assert.equal(restored.activeVisualProfile, 'voxel_vivid');
});

test('Knowledge Graph computes impacted dependents and duplicate hashes', () => {
  const shared = '{"tileSize":16,"palette":["#65e61c"]}';
  const files = [
    { id: '1', name: 'a.ntex', folder: 'tex', ext: '.ntex', sizeBytes: shared.length, updatedAt: '2026', content: shared, dependencies: [], hash: computeContentHash(shared) },
    { id: '2', name: 'a_copy.ntex', folder: 'tex', ext: '.ntex', sizeBytes: shared.length, updatedAt: '2026', content: shared, dependencies: [], hash: computeContentHash(shared) },
    { id: '3', name: 'world.nworld', folder: 'w', ext: '.nworld', sizeBytes: 10, updatedAt: '2026', content: '{}', dependencies: ['a.ntex', 'missing.nfx'], hash: 'h3' },
  ];

  const graph = buildKnowledgeGraph(files);
  assert.equal(graph.duplicateHashes.length, 1);
  assert.equal(graph.missingDependencies.length, 1);
  assert.deepEqual(getImpactedFiles(files, 'a.ntex'), ['world.nworld']);
});

test('Android APK export includes fixed sdkmanager --licenses workflow, WebViewAssetLoader, and launcher HOME intent', () => {
  const files = generateAndroidProjectFiles({
    appName: 'NEXUS RETROID X ULTRA',
    packageId: 'com.nexus.retroid',
    versionName: '2026.1.0-ULTRA',
    versionCode: 202601,
    minSdk: 24,
    targetSdk: 34,
    defaultQuality: 'EQUILIBRADO',
    enableWallpaperService: true,
  });

  const ci = files.find((f) => f.path.endsWith('android-build.yml'));
  assert.ok(ci);
  assert.ok(ci.content.includes('set +o pipefail'));
  assert.ok(ci.content.includes('--licenses'));
  assert.ok(!ci.content.includes('setup-android@v3'));
  assert.ok(!ci.content.includes("cache: 'npm'"));
  assert.ok(ci.content.includes('setup-gradle@v4'));

  const settings = files.find((f) => f.path === 'settings.gradle.kts');
  assert.ok(settings && settings.content.includes(':core:model'));

  const manifest = files.find((f) => f.path.endsWith('AndroidManifest.xml'));
  assert.ok(manifest);
  assert.ok(manifest.content.includes('android.intent.category.HOME'));
  assert.ok(manifest.content.includes('@drawable/ic_nexus_launcher'));

  const activity = files.find((f) => f.path.endsWith('MainActivity.kt'));
  assert.ok(activity);
  assert.ok(activity.content.includes('WebViewAssetLoader'));
  assert.ok(activity.content.includes('https://appassets.androidplatform.net/assets/index.html'));
});
