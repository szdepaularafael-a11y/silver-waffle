import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { VisionXConfig, computeVisionCssFilter } from '../engine/visionEngine';
import { VirtualNexusFile } from '../engine/fileFormats';

export type BiomeMode = 'forest' | 'cavern' | 'sunset';

interface VoxelEngineCanvasProps {
  biome: BiomeMode;
  vision: VisionXConfig;
  fileGraphMode: boolean;
  files: VirtualNexusFile[];
  reducedMotion: boolean;
  cameraResetTick?: number;
  onSelectFile?: (file: VirtualNexusFile) => void;
  onMetrics?: (fps: number, frameMs: number, rendererName: string) => void;
}

function createVoxelNoiseTexture(baseHex: string, accentHex: string, size = 64): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  const step = 8;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const hash = ((x * 73856093) ^ (y * 19349663)) & 255;
      if (hash > 180) {
        ctx.fillStyle = accentHex;
        ctx.fillRect(x, y, step, step);
      } else if (hash < 55) {
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.fillRect(x, y, step, step);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestMipmapLinearFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export function VoxelEngineCanvas({
  biome,
  vision,
  fileGraphMode,
  files,
  reducedMotion,
  cameraResetTick = 0,
  onSelectFile,
  onMetrics,
}: VoxelEngineCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const propsRef = useRef({ biome, vision, fileGraphMode, files, reducedMotion, cameraResetTick, onSelectFile, onMetrics });
  propsRef.current = { biome, vision, fileGraphMode, files, reducedMotion, cameraResetTick, onSelectFile, onMetrics };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 460);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const glCtx = renderer.getContext();
    const debugInfo = glCtx.getExtension('WEBGL_debug_renderer_info');
    const rendererLabel = debugInfo
      ? String(glCtx.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL))
      : isSoftwareGl
        ? 'Software WebGL'
        : 'Hardware GPU';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1a38);
    scene.fog = new THREE.FogExp2(0x0b1a38, 0.015);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      52,
      (container.clientWidth || 800) / (container.clientHeight || 460),
      0.1,
      160
    );
    camera.position.set(12, 9.5, 14);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.5, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 6;
    controls.maxDistance = 32;
    controls.maxPolarAngle = Math.PI * 0.48;

    // 3-Point + Hemisphere Lighting
    const hemiLight = new THREE.HemisphereLight(0x7dd3fc, 0x0f172a, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff3d6, 2.0);
    keyLight.position.set(12, 18, 10);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -16;
    keyLight.shadow.camera.right = 16;
    keyLight.shadow.camera.top = 16;
    keyLight.shadow.camera.bottom = -16;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x00e5ff, 0.9);
    rimLight.position.set(-14, 8, -12);
    scene.add(rimLight);

    // Procedural Voxel Textures
    const grassTex = createVoxelNoiseTexture('#3aa326', '#65e61c');
    const stoneTex = createVoxelNoiseTexture('#2b364d', '#475569');
    const woodTex = createVoxelNoiseTexture('#5c3a21', '#7c4d2b');
    const oreTex = createVoxelNoiseTexture('#1e293b', '#00e5ff');
    grassTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    stoneTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, color: 0xffffff, roughness: 0.85, metalness: 0.05 });
    const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, color: 0xffffff, roughness: 0.9, metalness: 0.1 });
    const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0xffffff, roughness: 0.82, metalness: 0.02 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.72, metalness: 0.05 });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x00e5ff,
      emissive: 0x00e5ff,
      emissiveIntensity: 0.85,
      roughness: 0.18,
      metalness: 0.4,
    });
    const emeraldMat = new THREE.MeshStandardMaterial({
      color: 0x65e61c,
      emissive: 0x22c55e,
      emissiveIntensity: 0.7,
      roughness: 0.2,
      metalness: 0.35,
    });

    // Water with custom shader ripple via onBeforeCompile
    const waterUniforms = { uTime: { value: 0 }, uGlow: { value: 0.6 } };
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      roughness: 0.12,
      metalness: 0.35,
      transparent: true,
      opacity: 0.86,
    });
    waterMat.onBeforeCompile = (compiled) => {
      compiled.uniforms.uTime = waterUniforms.uTime;
      compiled.uniforms.uGlow = waterUniforms.uGlow;
      compiled.vertexShader =
        'uniform float uTime;\n' +
        compiled.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           transformed.y += sin(position.x * 1.4 + uTime * 2.2) * 0.08 + cos(position.z * 1.6 + uTime * 1.8) * 0.06;`
        );
      compiled.fragmentShader =
        'uniform float uTime;\nuniform float uGlow;\n' +
        compiled.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
           totalEmissiveRadiance += vec3(0.0, 0.55, 0.85) * uGlow * (0.25 + 0.2 * sin(uTime * 2.0));`
        );
    };

    // Instanced Voxel Terrain (18x18 grid minus river channel)
    const blockGeo = new THREE.BoxGeometry(1, 1, 1);
    const terrainBlocks: { x: number; y: number; z: number; isStone: boolean }[] = [];
    for (let x = -9; x <= 9; x++) {
      for (let z = -9; z <= 9; z++) {
        const riverCurve = Math.sin(x * 0.32) * 2.1;
        const isRiver = Math.abs(z - riverCurve) < 1.35;
        if (isRiver) {
          terrainBlocks.push({ x, y: -1, z, isStone: true });
          continue;
        }
        const hill = Math.floor(
          (Math.sin(x * 0.35) * Math.cos(z * 0.35) + 1.0) * 1.4 + (Math.abs(x) > 6 || Math.abs(z) > 6 ? 1.2 : 0)
        );
        for (let y = 0; y <= hill; y++) {
          terrainBlocks.push({ x, y, z, isStone: y < hill });
        }
      }
    }

    const grassBlocks = terrainBlocks.filter((b) => !b.isStone);
    const stoneBlocks = terrainBlocks.filter((b) => b.isStone);

    const grassInstanced = new THREE.InstancedMesh(blockGeo, grassMat, grassBlocks.length);
    grassInstanced.receiveShadow = true;
    grassInstanced.castShadow = true;
    grassBlocks.forEach((b, i) => {
      _dummy.position.set(b.x, b.y, b.z);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      grassInstanced.setMatrixAt(i, _dummy.matrix);
      _color.setHSL(0.28 + ((b.x + b.z) % 3) * 0.015, 0.72, 0.52);
      grassInstanced.setColorAt(i, _color);
    });
    grassInstanced.computeBoundingSphere();
    scene.add(grassInstanced);

    const stoneInstanced = new THREE.InstancedMesh(blockGeo, stoneMat, stoneBlocks.length);
    stoneInstanced.receiveShadow = true;
    stoneBlocks.forEach((b, i) => {
      _dummy.position.set(b.x, b.y, b.z);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      stoneInstanced.setMatrixAt(i, _dummy.matrix);
    });
    stoneInstanced.computeBoundingSphere();
    scene.add(stoneInstanced);

    const waterPlane = new THREE.Mesh(new THREE.PlaneGeometry(140, 140, 32, 32), waterMat);
    waterPlane.rotation.x = -Math.PI / 2;
    waterPlane.position.y = -0.18;
    scene.add(waterPlane);

    // Distant Voxel Cliff / Horizon Ring so world never looks like a floating square cutout
    const distantRocks: { x: number; y: number; z: number; sx: number; sy: number; sz: number }[] = [];
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2;
      const dist = 16 + (i % 3) * 4;
      const h = 2.5 + (i % 4) * 1.6;
      distantRocks.push({
        x: Math.cos(angle) * dist,
        y: h * 0.5 - 0.5,
        z: Math.sin(angle) * dist,
        sx: 3 + (i % 2) * 2,
        sy: h,
        sz: 3 + ((i + 1) % 2) * 2,
      });
    }
    const horizonInstanced = new THREE.InstancedMesh(blockGeo, stoneMat, distantRocks.length);
    distantRocks.forEach((r, i) => {
      _dummy.position.set(r.x, r.y, r.z);
      _dummy.scale.set(r.sx, r.sy, r.sz);
      _dummy.updateMatrix();
      horizonInstanced.setMatrixAt(i, _dummy.matrix);
    });
    horizonInstanced.computeBoundingSphere();
    scene.add(horizonInstanced);

    // Blocky Minecraft-style Clouds
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0x1e293b,
      emissiveIntensity: 0.25,
      roughness: 0.95,
      transparent: true,
      opacity: 0.88,
    });
    const cloudsGroup = new THREE.Group();
    const cloudCoords = [
      [-10, 11, -12, 5, 0.9, 3],
      [8, 12.5, -14, 6, 1.0, 3.2],
      [-14, 10.5, 9, 4.5, 0.85, 2.8],
      [12, 11.5, 10, 5.2, 0.9, 3],
    ];
    cloudCoords.forEach(([cx, cy, cz, sx, sy, sz]) => {
      const cMesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), cloudMat);
      cMesh.position.set(cx, cy, cz);
      cloudsGroup.add(cMesh);
    });
    scene.add(cloudsGroup);

    // Composite Voxel Oak Trees (6-part THREE.Group)
    const treesGroup = new THREE.Group();
    const createVoxelTree = (x: number, y: number, z: number) => {
      const tree = new THREE.Group();
      tree.position.set(x, y, z);

      const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.85, 3.2, 0.85), woodMat);
      trunk.position.y = 1.6;
      trunk.castShadow = true;
      tree.add(trunk);

      const crown1 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.4, 3.2), leafMat);
      crown1.position.y = 3.6;
      crown1.castShadow = true;
      tree.add(crown1);

      const crown2 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.1, 2.2), leafMat);
      crown2.position.y = 4.7;
      crown2.castShadow = true;
      tree.add(crown2);

      const lantern = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.52, 0.42),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 1.5, roughness: 0.25 })
      );
      lantern.position.set(1.2, 2.75, 0.6);
      tree.add(lantern);

      const contactShadow = new THREE.Mesh(
        new THREE.CircleGeometry(1.1, 16),
        new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false })
      );
      contactShadow.rotation.x = -Math.PI / 2;
      contactShadow.position.y = 0.52;
      tree.add(contactShadow);

      return tree;
    };

    treesGroup.add(createVoxelTree(-5, 1, -5));
    treesGroup.add(createVoxelTree(5, 1, -4));
    treesGroup.add(createVoxelTree(-4, 1, 5));
    treesGroup.add(createVoxelTree(6, 1, 5));
    scene.add(treesGroup);

    // Hero Composite Voxel Crystal Totem (5-part THREE.Group)
    const crystalTotem = new THREE.Group();
    crystalTotem.position.set(0, 1.4, -3.5);
    const basePedestal = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 2.4), stoneMat);
    basePedestal.position.y = 0.3;
    crystalTotem.add(basePedestal);
    const coreShard = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), crystalMat);
    coreShard.position.y = 2.1;
    crystalTotem.add(coreShard);
    const ring1 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 0.35), emeraldMat);
    ring1.position.set(1.3, 2.1, 0);
    crystalTotem.add(ring1);
    const ring2 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 0.35), emeraldMat);
    ring2.position.set(-1.3, 2.1, 0);
    crystalTotem.add(ring2);
    scene.add(crystalTotem);

    // Particle System (Instanced fireflies/emerald sparks)
    const particleCount = 60;
    const particleGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
    const particleMat = new THREE.MeshBasicMaterial({ color: 0x65e61c });
    const particlesMesh = new THREE.InstancedMesh(particleGeo, particleMat, particleCount);
    particlesMesh.frustumCulled = false;
    const particleSeeds = Array.from({ length: particleCount }, (_, i) => ({
      x: Math.sin(i * 1.7) * 8.5,
      y: 1.5 + (i % 6) * 0.85,
      z: Math.cos(i * 2.3) * 8.5,
      phase: i * 0.5,
    }));
    scene.add(particlesMesh);

    // Interactive 3D File Cubes Group
    const fileCubesGroup = new THREE.Group();
    const interactables: THREE.Mesh[] = [];
    const fileCubeMat = new THREE.MeshStandardMaterial({
      map: oreTex,
      color: 0xffffff,
      emissive: 0x00e5ff,
      emissiveIntensity: 0.45,
      roughness: 0.3,
      metalness: 0.4,
    });
    const rebuildFileCubes = () => {
      while (fileCubesGroup.children.length > 0) {
        const child = fileCubesGroup.children[0];
        fileCubesGroup.remove(child);
      }
      interactables.length = 0;
      const list = propsRef.current.files.slice(0, 12);
      list.forEach((f, idx) => {
        const angle = (idx / Math.max(list.length, 1)) * Math.PI * 2;
        const radius = 5.4;
        const cube = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, 1.05), fileCubeMat);
        cube.position.set(Math.cos(angle) * radius, 3.2 + (idx % 2) * 0.9, Math.sin(angle) * radius);
        cube.userData = { file: f };
        cube.layers.enable(1);
        fileCubesGroup.add(cube);
        interactables.push(cube);
      });
    };
    rebuildFileCubes();
    scene.add(fileCubesGroup);

    // Pointer Raycaster for clicking 3D File Cubes
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    const handlePointerDown = (ev: PointerEvent) => {
      if (!propsRef.current.fileGraphMode || !propsRef.current.onSelectFile) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactables, false);
      if (hits.length > 0) {
        const f = hits[0].object.userData.file as VirtualNexusFile | undefined;
        if (f) propsRef.current.onSelectFile(f);
      }
    };
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);

    // ResizeObserver
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 460;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // WebGL context loss guard
    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    let frameId = 0;
    let disposed = false;
    let elapsed = 0;
    let lastTime = performance.now();
    let fpsCounter = 0;
    let fpsTimer = 0;
    let lastFilesCount = propsRef.current.files.length;
    let lastResetTick = propsRef.current.cameraResetTick;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (sync && state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      const {
        biome: curBiome,
        vision: curVision,
        fileGraphMode: showFiles,
        files: curFiles,
        reducedMotion: rm,
        cameraResetTick: resetTick,
        onMetrics: report,
      } = propsRef.current;

      if (resetTick !== lastResetTick) {
        lastResetTick = resetTick;
        camera.position.set(12, 9.5, 14);
        controls.target.set(0, 1.5, 0);
        controls.update();
      }

      if (curFiles.length !== lastFilesCount) {
        lastFilesCount = curFiles.length;
        rebuildFileCubes();
      }

      const speedMul = rm ? 0.05 : curVision.animSpeed;
      elapsed += rawDt * speedMul;

      if (curBiome === 'forest') {
        (scene.background as THREE.Color).setHex(0x0b2545);
        (scene.fog as THREE.FogExp2).color.setHex(0x0b2545);
        keyLight.color.setHex(0xfff1c9);
        leafMat.color.setHex(0x22c55e);
      } else if (curBiome === 'cavern') {
        (scene.background as THREE.Color).setHex(0x050b1c);
        (scene.fog as THREE.FogExp2).color.setHex(0x050b1c);
        keyLight.color.setHex(0x7dd3fc);
        leafMat.color.setHex(0x0891b2);
      } else {
        (scene.background as THREE.Color).setHex(0x1f1742);
        (scene.fog as THREE.FogExp2).color.setHex(0x2d1b4e);
        keyLight.color.setHex(0xfb923c);
        leafMat.color.setHex(0x4ade80);
      }
      (scene.fog as THREE.FogExp2).density = curVision.fogDensity;

      waterUniforms.uTime.value = elapsed;
      waterUniforms.uGlow.value = curVision.glow;
      crystalMat.emissiveIntensity = 0.35 + curVision.glow * 1.4;
      emeraldMat.emissiveIntensity = 0.25 + curVision.glow * 1.1;
      renderer.toneMappingExposure = 0.85 + curVision.contrast * 0.24 * curVision.brightness;

      coreShard.rotation.y = elapsed * 0.9;
      coreShard.position.y = 2.1 + Math.sin(elapsed * 2.1) * 0.18;
      ring1.position.x = Math.cos(elapsed * 1.6) * 1.45;
      ring1.position.z = Math.sin(elapsed * 1.6) * 1.45;
      ring2.position.x = Math.cos(elapsed * 1.6 + Math.PI) * 1.45;
      ring2.position.z = Math.sin(elapsed * 1.6 + Math.PI) * 1.45;

      fileCubesGroup.visible = showFiles;
      if (showFiles) {
        fileCubesGroup.children.forEach((child, idx) => {
          child.rotation.y = elapsed * 0.7 + idx;
          child.position.y = 3.2 + (idx % 2) * 0.9 + Math.sin(elapsed * 1.8 + idx) * 0.22;
        });
      }

      const visibleParticles = Math.round(particleCount * curVision.particles);
      for (let i = 0; i < particleCount; i++) {
        const s = particleSeeds[i];
        if (i >= visibleParticles) {
          _dummy.scale.set(0, 0, 0);
        } else {
          _dummy.position.set(
            s.x + Math.sin(elapsed * 0.7 + s.phase) * 0.6,
            s.y + Math.cos(elapsed * 1.1 + s.phase) * 0.45,
            s.z + Math.cos(elapsed * 0.6 + s.phase) * 0.6
          );
          _dummy.scale.set(1, 1, 1);
        }
        _dummy.updateMatrix();
        particlesMesh.setMatrixAt(i, _dummy.matrix);
      }
      particlesMesh.instanceMatrix.needsUpdate = true;

      controls.update();
      renderer.render(scene, camera);

      fpsCounter++;
      fpsTimer += rawDt;
      if (fpsTimer >= 0.75 && report) {
        const measuredFps = Math.round(fpsCounter / fpsTimer);
        report(measuredFps, Math.round((fpsTimer / fpsCounter) * 1000), rendererLabel);
        fpsCounter = 0;
        fpsTimer = 0;
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      blockGeo.dispose();
      particleGeo.dispose();
      grassTex.dispose();
      stoneTex.dispose();
      woodTex.dispose();
      oreTex.dispose();
      grassMat.dispose();
      stoneMat.dispose();
      woodMat.dispose();
      leafMat.dispose();
      crystalMat.dispose();
      emeraldMat.dispose();
      waterMat.dispose();
      particleMat.dispose();
      fileCubeMat.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      data-testid="voxel-webgl-canvas"
      className="w-full h-full min-h-[380px] rounded-xl overflow-hidden bg-[#071124]"
      style={{
        filter: computeVisionCssFilter(vision),
        imageRendering: vision.pixelArtFilter === 'crisp_nearest' ? 'pixelated' : 'auto',
      }}
    />
  );
}
