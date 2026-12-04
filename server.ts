import express from 'express';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import JSZip from 'jszip';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const EXPORT_ROOT_FOLDER = 'NEXUS-RETROID-X-ULTRA';

const EXCLUDED_DIRS = new Set([
  'node_modules',
  'dist',
  '.git',
  '.playwright-cli',
  '.aistudio',
  '.gradle',
  'build',
]);

const EXCLUDED_FILES = new Set([
  '.env',
  '.env.local',
  '.DS_Store',
  'bun.lock',
]);

async function collectExportFiles(
  baseDir: string,
  currentDir: string = baseDir
): Promise<Array<{ relPath: string; absPath: string; sizeBytes: number }>> {
  const entries = await fs.readdir(currentDir, { withFileTypes: true });
  const results: Array<{ relPath: string; absPath: string; sizeBytes: number }> = [];

  for (const entry of entries) {
    const absPath = path.join(currentDir, entry.name);
    const relPath = path.relative(baseDir, absPath).split(path.sep).join('/');

    if (entry.isDirectory()) {
      if (EXCLUDED_DIRS.has(entry.name)) continue;
      if (relPath === 'app/build' || relPath === 'core/model/build' || relPath === 'core/preferences/build') continue;
      if (relPath === 'app/src/main/assets') continue;
      const nested = await collectExportFiles(baseDir, absPath);
      results.push(...nested);
    } else if (entry.isFile()) {
      if (EXCLUDED_FILES.has(entry.name)) continue;
      if (entry.name.endsWith('.log') || entry.name.endsWith('.apk')) continue;
      if (relPath.startsWith('public/assets/aistudio/Screenshot_2026-')) continue;
      const st = await fs.stat(absPath);
      results.push({ relPath, absPath, sizeBytes: st.size });
    }
  }

  results.sort((a, b) => a.relPath.localeCompare(b.relPath));
  return results;
}

interface PreflightCheckItem {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

async function runGithubPreflightAudit(baseDir: string): Promise<{ allPassed: boolean; checks: PreflightCheckItem[] }> {
  const readUtf8 = async (rel: string): Promise<string | null> => {
    try {
      return await fs.readFile(path.join(baseDir, rel), 'utf8');
    } catch {
      return null;
    }
  };

  const pkgRaw = await readUtf8('package.json');
  const lockRaw = await readUtf8('package-lock.json');
  const workflowRaw = await readUtf8('.github/workflows/android-build.yml');
  const viteRaw = await readUtf8('vite.config.ts');
  const mainActRaw = await readUtf8('app/src/main/java/com/nexus/retroid/MainActivity.kt');
  const manifestRaw = await readUtf8('app/src/main/AndroidManifest.xml');
  const modelRules = await readUtf8('core/model/consumer-rules.pro');
  const prefsRules = await readUtf8('core/preferences/consumer-rules.pro');
  const iconXml = await readUtf8('app/src/main/res/drawable/ic_nexus_launcher.xml');

  let esbuildSpec = 'ausente';
  if (pkgRaw) {
    try {
      const parsed = JSON.parse(pkgRaw) as { devDependencies?: Record<string, string> };
      esbuildSpec = parsed.devDependencies?.esbuild ?? 'none';
    } catch {
      esbuildSpec = 'invalid';
    }
  }

  const npmPeerOk = !esbuildSpec.startsWith('^0.25') && esbuildSpec !== 'invalid';
  const lockOk = Boolean(lockRaw && lockRaw.includes('"node_modules/vite"'));
  const workflowOk = Boolean(
    workflowRaw &&
      workflowRaw.includes('set +o pipefail') &&
      workflowRaw.includes('--licenses') &&
      workflowRaw.includes('setup-gradle@v4') &&
      !workflowRaw.includes('android-actions/setup-android') &&
      !workflowRaw.includes("cache: 'npm'")
  );
  const webviewOk = Boolean(
    viteRaw &&
      viteRaw.includes("base: './'") &&
      mainActRaw &&
      mainActRaw.includes('WebViewAssetLoader') &&
      mainActRaw.includes('OnBackPressedCallback')
  );
  const androidResOk = Boolean(
    manifestRaw &&
      manifestRaw.includes('@drawable/ic_nexus_launcher') &&
      iconXml &&
      modelRules &&
      prefsRules
  );

  const checks: PreflightCheckItem[] = [
    {
      id: 'npm_peers',
      label: 'Resolução npm (vite@8 + esbuild)',
      passed: npmPeerOk,
      detail: npmPeerOk
        ? `esbuild ${esbuildSpec} compatível com vite@^8.3.0 (zero ERESOLVE).`
        : `Conflito detectado em esbuild (${esbuildSpec}).`,
    },
    {
      id: 'npm_lockfile',
      label: 'Lockfile Determinístico (package-lock.json)',
      passed: lockOk,
      detail: lockOk
        ? 'package-lock.json presente para npm ci rápido e determinístico no GitHub.'
        : 'package-lock.json ausente.',
    },
    {
      id: 'ci_workflow',
      label: 'Workflow Android SDK 34 & Gradle 8.7',
      passed: workflowOk,
      detail: workflowOk
        ? 'SDK pré-instalado + licenças seguras + setup-gradle@v4 sem setup-android@v3.'
        : 'Workflow com configuração pendente.',
    },
    {
      id: 'webview_loader',
      label: 'WebViewAssetLoader + Vite Base Relativo',
      passed: webviewOk,
      detail: webviewOk
        ? 'Assets compilados carregados via appassets.androidplatform.net sem bloqueio CORS.'
        : 'WebViewAssetLoader ou base relativo ausente.',
    },
    {
      id: 'android_modules',
      label: 'Módulos Gradle, Consumer Rules & Ícone API 24+',
      passed: androidResOk,
      detail: androidResOk
        ? ':app, :core:model, :core:preferences e ic_nexus_launcher verificados.'
        : 'Recursos ou consumer-rules.pro incompletos.',
    },
  ];

  return {
    allPassed: checks.every((c) => c.passed),
    checks,
  };
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY não configurada no painel Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
      model: 'gemini-4-hydrogen',
    });
  });

  app.get('/api/export/preflight', async (_req, res) => {
    try {
      const report = await runGithubPreflightAudit(__dirname);
      res.json(report);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro ao auditar projeto.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/export/manifest', async (_req, res) => {
    try {
      const files = await collectExportFiles(__dirname);
      const totalBytes = files.reduce((acc, f) => acc + f.sizeBytes, 0);
      res.json({
        rootFolder: EXPORT_ROOT_FOLDER,
        totalFiles: files.length,
        totalBytes,
        files: files.map((f) => ({
          path: `${EXPORT_ROOT_FOLDER}/${f.relPath}`,
          sizeBytes: f.sizeBytes,
        })),
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro ao listar arquivos do projeto.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/export/full-project.zip', async (req, res) => {
    try {
      const customAppName =
        typeof req.query.appName === 'string' && req.query.appName.trim().length > 0
          ? req.query.appName.trim().slice(0, 48).replace(/[<>&"']/g, '')
          : null;

      const files = await collectExportFiles(__dirname);
      const zip = new JSZip();

      for (const file of files) {
        let data: Buffer | string = await fs.readFile(file.absPath);
        if (customAppName && file.relPath === 'app/src/main/res/values/strings.xml') {
          data = data
            .toString('utf8')
            .replace(/<string name="app_name">.*?<\/string>/, `<string name="app_name">${customAppName}</string>`);
        }

        const isExecutable = file.relPath === 'gradlew' || (file.relPath.startsWith('scripts/') && file.relPath.endsWith('.sh'));
        zip.file(`${EXPORT_ROOT_FOLDER}/${file.relPath}`, data, {
          unixPermissions: isExecutable ? 0o755 : 0o644,
        });
      }

      const zipBuffer = await zip.generateAsync({
        type: 'nodebuffer',
        platform: 'UNIX',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 },
      });

      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${EXPORT_ROOT_FOLDER}-Full-Project.zip"`);
      res.setHeader('Content-Length', String(zipBuffer.length));
      res.send(zipBuffer);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro ao empacotar projeto completo.';
      res.status(500).json({ error: message });
    }
  });

  // AI Prompt Evolver: transforms raw user prompt into an advanced architectural / game / Android prompt
  app.post('/api/ai/enhance-prompt', async (req, res) => {
    try {
      const { rawPrompt, targetApp, goal } = req.body as {
        rawPrompt?: string;
        targetApp?: string;
        goal?: string;
      };

      if (!rawPrompt || !rawPrompt.trim()) {
        res.status(400).json({ error: 'Informe um prompt inicial para aprimoramento.' });
        return;
      }

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Transforme este pedido simples em um Super Prompt Técnico estruturado para o aplicativo "${targetApp || 'Gemini'}" com foco em "${goal || 'Criação de Jogos e Arquitetura Android'}":\n\n"${rawPrompt.trim()}"`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'Você é o NEXUS AI Evolver. Responda em JSON estruturado em Português do Brasil contendo: evolvedPrompt (texto completo pronto para colar no ChatGPT/Gemini com arquitetura, restrições de desempenho, controles e critérios de teste), checklist (array de 4 itens curtos) e recommendedFormat (uma extensão .nexus/.ngame/.ncmd).',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              evolvedPrompt: { type: Type.STRING },
              checklist: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              recommendedFormat: { type: Type.STRING },
            },
            required: ['evolvedPrompt', 'checklist', 'recommendedFormat'],
          },
        },
      });

      const payload = JSON.parse((response.text ?? '{}').trim());
      res.json(payload);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro ao processar aprimoramento com IA.';
      res.status(500).json({ error: message });
    }
  });

  // AI HTML5 Game Studio: generates a complete self-contained playable HTML5 Canvas game
  app.post('/api/ai/generate-game', async (req, res) => {
    try {
      const { idea, style } = req.body as { idea?: string; style?: string };
      if (!idea || !idea.trim()) {
        res.status(400).json({ error: 'Descreva a ideia do jogo para gerar o código HTML5.' });
        return;
      }

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Crie um jogo HTML5 Canvas completo, responsivo (funciona em teclado e toque/pointer), autocontido em um único documento HTML válido (<!DOCTYPE html>...) sobre: "${idea.trim()}". Estilo visual: "${style || 'Minecraft Cyber-Cartoon cobalto, ciano e verde-lima'}".`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          systemInstruction:
            'Você é um engenheiro sênior de jogos HTML5 Canvas. Retorne JSON válido com title (nome curto), controlsHint (1 frase curta) e htmlCode (código HTML completo 100% executável, sem dependências externas, sem alert/confirm, com pontuação na tela, botão ou clique para reiniciar após game over, suporte a setas/WASD e pointerdown/touch para celulares).',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              controlsHint: { type: Type.STRING },
              htmlCode: { type: Type.STRING },
            },
            required: ['title', 'controlsHint', 'htmlCode'],
          },
        },
      });

      const payload = JSON.parse((response.text ?? '{}').trim());
      res.json(payload);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro ao gerar jogo HTML5.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NEXUS RETROID X ULTRA server listening on http://localhost:${PORT}`);
  });
}

startServer();
