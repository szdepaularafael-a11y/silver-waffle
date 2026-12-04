import { useState } from 'react';
import { Sparkles, Play, Save, Copy, Check, Power, Gamepad2, Wand2 } from 'lucide-react';
import { AiAppEvolver } from '../engine/seedData';
import { PlayableGame } from '../engine/builtinGames';

interface AiStudioViewProps {
  aiApps: AiAppEvolver[];
  onToggleAiApp: (id: string) => void;
  onPlayGeneratedGame: (game: PlayableGame) => void;
  onSaveGameToLibrary: (game: PlayableGame) => void;
}

export function AiStudioView({
  aiApps,
  onToggleAiApp,
  onPlayGeneratedGame,
  onSaveGameToLibrary,
}: AiStudioViewProps) {
  const [selectedTarget, setSelectedTarget] = useState('ChatGPT / Gemini');
  const [rawPrompt, setRawPrompt] = useState(
    'Criar um jogo estilo Minecraft onde o jogador coleta esmeraldas e desvia de blocos de magma'
  );
  const [goal, setGoal] = useState('Jogo HTML5 + Arquitetura Modular');
  const [enhancing, setEnhancing] = useState(false);
  const [enhanceError, setEnhanceError] = useState<string | null>(null);
  const [evolvedResult, setEvolvedResult] = useState<{
    evolvedPrompt: string;
    checklist: string[];
    recommendedFormat: string;
  } | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const [gameIdea, setGameIdea] = useState(
    'Jogo arcade voxel estilo Minecraft onde uma nave ou boneco pula plataformas flutuantes e coleta cristais ciano'
  );
  const [gameStyle, setGameStyle] = useState('Cyber-Cartoon Minecraft cobalto, ciano e verde-lima');
  const [generatingGame, setGeneratingGame] = useState(false);
  const [gameError, setGameError] = useState<string | null>(null);
  const [generatedGame, setGeneratedGame] = useState<PlayableGame | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleEnhance = async () => {
    setEnhancing(true);
    setEnhanceError(null);
    try {
      const res = await fetch('/api/ai/enhance-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawPrompt, targetApp: selectedTarget, goal }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Falha ao evoluir prompt com Gemini.');
      }
      setEvolvedResult(data);
    } catch (err: unknown) {
      setEnhanceError(err instanceof Error ? err.message : 'Erro desconhecido ao chamar IA.');
    } finally {
      setEnhancing(false);
    }
  };

  const handleGenerateGame = async () => {
    setGeneratingGame(true);
    setGameError(null);
    setSavedNotice(false);
    try {
      const res = await fetch('/api/ai/generate-game', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idea: gameIdea, style: gameStyle }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Falha ao gerar jogo HTML5.');
      }
      const newGame: PlayableGame = {
        id: `ai-game-${Date.now()}`,
        title: data.title || 'Jogo Voxel IA',
        subtitle: 'Gerado por Gemini · Meus HTML',
        category: 'Meus HTML',
        packageName: `com.nexus.ai.game${Date.now().toString().slice(-4)}`,
        coverImage: './src/assets/images/voxel_ai_core_1796421234569.jpg',
        accentColor: '#00E5FF',
        favorite: true,
        htmlCode: data.htmlCode,
        description: data.controlsHint || 'Jogo HTML5 gerado sob medida pelo Estúdio IA NEXUS.',
      };
      setGeneratedGame(newGame);
    } catch (err: unknown) {
      setGameError(err instanceof Error ? err.message : 'Erro desconhecido ao gerar jogo.');
    } finally {
      setGeneratingGame(false);
    }
  };

  const handleCopyPrompt = () => {
    if (!evolvedResult) return;
    navigator.clipboard?.writeText(evolvedResult.evolvedPrompt);
    setCopiedPrompt(true);
    window.setTimeout(() => setCopiedPrompt(false), 1800);
  };

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <section className="rounded-2xl border border-cyan-400/25 bg-[#0b1936] p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-3 flex justify-center">
          <img
            src="./src/assets/images/voxel_ai_core_1796421234569.jpg"
            alt="NEXUS AI Neural Core"
            referrerPolicy="no-referrer"
            className="w-36 h-36 rounded-2xl object-cover border border-lime-400/35"
          />
        </div>
        <div className="md:col-span-9 space-y-2">
          <p className="text-xs font-semibold text-lime-400">Estúdio IA Evolutivo · Conectado ao Gemini 4 no Servidor</p>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white">
            Ative Perfis de IA, Evolua Prompts e Crie Jogos HTML5 Jogáveis
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Configure perfis inteligentes para turbinar seus fluxos no ChatGPT, Gemini, Claude ou GitHub, gere Super Prompts estruturados e crie jogos HTML5 completos com um clique para jogar no console ou salvar como arquivo <code className="text-cyan-300">.ngame</code>.
          </p>
        </div>
      </section>

      {/* AI App Evolver Toggles */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-white">Ativação Rápida de Perfis de IA (.nai)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {aiApps.map((app) => (
            <div
              key={app.id}
              className={`rounded-2xl border p-4 flex flex-col justify-between gap-4 transition-colors ${
                app.enabled ? 'bg-[#102652] border-lime-400/45' : 'bg-[#0b1936] border-white/10'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-white">{app.name}</span>
                  <button
                    type="button"
                    onClick={() => onToggleAiApp(app.id)}
                    aria-pressed={app.enabled}
                    aria-label={`Alternar ${app.name}`}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer shrink-0 ${
                      app.enabled ? 'bg-lime-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    {app.enabled ? 'Ativo' : 'Off'}
                  </button>
                </div>
                <p className="text-xs text-cyan-300 font-medium">{app.mode}</p>
                <p className="text-xs text-slate-300 leading-relaxed">{app.description}</p>
              </div>
              <div className="text-[11px] font-mono text-slate-400 truncate">{app.packageName}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Two Main AI Engines: Prompt Evolver + HTML5 Game Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Prompt Evolver */}
        <section className="lg:col-span-6 rounded-2xl border border-white/10 bg-[#0b1936] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Wand2 className="w-5 h-5 text-cyan-300" />
            <h2 className="text-lg font-bold text-white">Evolucionador de Prompts</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1 text-xs">
              <span className="text-slate-300 font-semibold">IA de Destino</span>
              <select
                value={selectedTarget}
                onChange={(e) => setSelectedTarget(e.target.value)}
                className="w-full rounded-xl bg-[#071124] border border-white/15 px-3 py-2 text-white"
              >
                <option value="ChatGPT / OpenAI">ChatGPT / OpenAI</option>
                <option value="Gemini Pro / AI Studio">Gemini Pro / AI Studio</option>
                <option value="Claude Code">Claude Code</option>
                <option value="GitHub Copilot">GitHub Copilot</option>
              </select>
            </label>
            <label className="block space-y-1 text-xs">
              <span className="text-slate-300 font-semibold">Objetivo</span>
              <input
                type="text"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                className="w-full rounded-xl bg-[#071124] border border-white/15 px-3 py-2 text-white"
              />
            </label>
          </div>

          <label className="block space-y-1 text-xs">
            <span className="text-slate-300 font-semibold">Sua ideia simples</span>
            <textarea
              rows={3}
              value={rawPrompt}
              onChange={(e) => setRawPrompt(e.target.value)}
              className="w-full rounded-xl bg-[#071124] border border-white/15 p-3 text-sm text-white focus:outline-none focus:border-cyan-400"
            />
          </label>

          <button
            type="button"
            disabled={enhancing || !rawPrompt.trim()}
            onClick={handleEnhance}
            className="w-full py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 disabled:opacity-50 text-slate-950 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {enhancing ? 'Evoluindo Prompt com Gemini...' : 'Gerar Super Prompt Evolutivo'}
          </button>

          {enhanceError && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-400/35 p-3 text-xs text-rose-200">
              {enhanceError}
            </div>
          )}

          {evolvedResult && (
            <div className="rounded-xl bg-[#071124] border border-cyan-400/30 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-lime-400">
                  Prompt Evoluído · Formato: {evolvedResult.recommendedFormat}
                </span>
                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0b1936] border border-white/15 text-xs text-cyan-200 cursor-pointer"
                >
                  {copiedPrompt ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedPrompt ? 'Copiado' : 'Copiar'}
                </button>
              </div>
              <p className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">
                {evolvedResult.evolvedPrompt}
              </p>
              <div className="pt-2 border-t border-white/10 space-y-1">
                {evolvedResult.checklist.map((item, idx) => (
                  <div key={idx} className="text-[11px] text-slate-400">
                    ✓ {item}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Right: AI HTML5 Game Generator */}
        <section className="lg:col-span-6 rounded-2xl border border-white/10 bg-[#0b1936] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-lime-400" />
            <h2 className="text-lg font-bold text-white">Gerador de Jogos HTML5 Complexos</h2>
          </div>

          <label className="block space-y-1 text-xs">
            <span className="text-slate-300 font-semibold">Descreva o jogo que você quer criar</span>
            <textarea
              rows={3}
              value={gameIdea}
              onChange={(e) => setGameIdea(e.target.value)}
              className="w-full rounded-xl bg-[#071124] border border-white/15 p-3 text-sm text-white focus:outline-none focus:border-lime-400"
            />
          </label>

          <label className="block space-y-1 text-xs">
            <span className="text-slate-300 font-semibold">Estilo Visual e Mecânica</span>
            <input
              type="text"
              value={gameStyle}
              onChange={(e) => setGameStyle(e.target.value)}
              className="w-full rounded-xl bg-[#071124] border border-white/15 px-3 py-2 text-white"
            />
          </label>

          <button
            type="button"
            disabled={generatingGame || !gameIdea.trim()}
            onClick={handleGenerateGame}
            className="w-full py-2.5 rounded-xl bg-lime-400 hover:bg-lime-300 disabled:opacity-50 text-slate-950 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {generatingGame ? 'Compilando Jogo HTML5 com Gemini...' : 'Gerar Jogo HTML5 Jogável'}
          </button>

          {gameError && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-400/35 p-3 text-xs text-rose-200">
              {gameError}
            </div>
          )}

          {generatedGame && (
            <div className="rounded-xl bg-[#071124] border border-lime-400/35 p-4 space-y-3">
              <div>
                <h3 className="text-sm font-bold text-white">{generatedGame.title}</h3>
                <p className="text-xs text-slate-400 mt-0.5">{generatedGame.description}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onPlayGeneratedGame(generatedGame)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Jogar Agora
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSaveGameToLibrary(generatedGame);
                    setSavedNotice(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0b1936] hover:bg-[#132957] border border-cyan-400/35 text-cyan-200 text-xs font-bold cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savedNotice ? 'Salvo na Biblioteca e .ngame!' : 'Salvar na Biblioteca + .ngame'}
                </button>
              </div>
              <pre className="max-h-40 overflow-y-auto rounded-lg bg-slate-950 p-3 text-[11px] font-mono text-slate-300">
                {(generatedGame.htmlCode || '').slice(0, 900)}...
              </pre>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
