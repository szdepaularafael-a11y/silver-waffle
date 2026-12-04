import { useMemo, useRef, useState } from 'react';
import {
  Play,
  Star,
  Plus,
  Trash2,
  Edit3,
  Check,
  X,
  Upload,
  Cpu,
  Layers,
  AlertCircle,
} from 'lucide-react';
import { PlayableGame } from '../engine/builtinGames';
import {
  ARCHITECTURE_ROLE_DEFINITIONS,
  matchEmulatorsByExtension,
  resolveEmulatorStatuses,
} from '../engine/emulatorHub';
import { NexusThemeConfig, getThemeSurfaceClasses } from '../engine/themeEngine';

interface LibraryEmulatorHubViewProps {
  library: PlayableGame[];
  theme: NexusThemeConfig;
  onLaunchGame: (game: PlayableGame) => void;
  onToggleFavorite: (id: string) => void;
  onAddGame: (game: PlayableGame) => void;
  onUpdateGame: (id: string, patch: Partial<PlayableGame>) => void;
  onDeleteGame: (id: string) => void;
}

export function LibraryEmulatorHubView({
  library,
  theme,
  onLaunchGame,
  onToggleFavorite,
  onAddGame,
  onUpdateGame,
  onDeleteGame,
}: LibraryEmulatorHubViewProps) {
  const s = getThemeSurfaceClasses(theme);
  const [subTab, setSubTab] = useState<'library' | 'emulators'>('library');
  const [platformFilter, setPlatformFilter] = useState<string>('Todas');
  const [collectionFilter, setCollectionFilter] = useState<string>('Todas');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCollection, setEditCollection] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const emulators = useMemo(() => resolveEmulatorStatuses(), []);

  const platforms = useMemo(
    () => ['Todas', ...Array.from(new Set(library.map((g) => g.platform || g.category)))],
    [library]
  );
  const collections = useMemo(
    () => ['Todas', ...Array.from(new Set(library.map((g) => g.collection || 'Geral')))],
    [library]
  );

  const filtered = library.filter((g) => {
    if (onlyFavorites && !g.favorite) return false;
    const plat = g.platform || g.category;
    const col = g.collection || 'Geral';
    if (platformFilter !== 'Todas' && plat !== platformFilter) return false;
    if (collectionFilter !== 'Todas' && col !== collectionFilter) return false;
    return true;
  });

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.includes('.') ? file.name.slice(file.name.lastIndexOf('.')).toLowerCase() : '.rom';
    const matches = matchEmulatorsByExtension(ext);
    const isHtml = ext === '.html' || ext === '.htm' || ext === '.ngame';
    const htmlCode = isHtml ? await file.text() : undefined;
    const matchedEmu = matches[0];

    const newItem: PlayableGame = {
      id: `imp-${Date.now()}`,
      title: file.name.replace(/\.[^.]+$/, ''),
      subtitle: isHtml
        ? 'HTML5 Importado · Jogável no console'
        : matchedEmu
          ? `Compatível com ${matchedEmu.name}`
          : `Arquivo ${ext} registrado`,
      category: isHtml ? 'Meus HTML' : matchedEmu ? 'Emuladores PC/Console' : 'Jogos',
      packageName: matchedEmu ? matchedEmu.packageName : `local.rom.${ext.replace('.', '')}`,
      platform: isHtml ? 'HTML5 Local' : matchedEmu ? matchedEmu.platforms[0] : 'Arquivo Local',
      extension: ext,
      sizeBytes: file.size,
      collection: 'Importados',
      accentColor: theme.accentHex,
      favorite: false,
      htmlCode,
      emulatorTarget: matchedEmu?.name,
      description: isHtml
        ? 'Jogo/app HTML5 importado localmente pelo usuário.'
        : `Metadado salvo (${Math.max(1, Math.round(file.size / 1024))} KB). ${
            matchedEmu
              ? `Associado ao pacote ${matchedEmu.packageName} para abertura via Android Intent.`
              : 'Nenhum emulador conhecido associado a esta extensão.'
          }`,
    };

    onAddGame(newItem);
    setImportMessage(`Item "${newItem.title}" (${ext}) adicionado à biblioteca.`);
    e.target.value = '';
  };

  const formatSize = (bytes?: number) => {
    if (!bytes || bytes <= 0) return 'Atalho / Externo';
    if (bytes < 1024) return `${bytes} B`;
    return `${(bytes / 1024).toFixed(1)} KB`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className={`text-2xl font-extrabold ${s.textPrimary}`}>
            Biblioteca de Jogos & Central de Emuladores
          </h1>
          <p className={`text-xs mt-1 ${s.textSecondary}`}>
            Organize jogos HTML5, coleções, metadados de ROMs e pacotes Android com detecção honesta de compatibilidade
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('library')}
            className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              subTab === 'library'
                ? 'bg-lime-400 text-slate-950'
                : `${s.cardBg} border ${s.cardBorder} ${s.textPrimary}`
            }`}
          >
            Biblioteca ({library.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('emulators')}
            className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              subTab === 'emulators'
                ? 'bg-cyan-400 text-slate-950'
                : `${s.cardBg} border ${s.cardBorder} ${s.textPrimary}`
            }`}
          >
            Central de Emuladores ({emulators.length})
          </button>
        </div>
      </div>

      {subTab === 'library' ? (
        <div className="space-y-5">
          {/* Import & Filter Toolbar */}
          <div className={`${s.radiusClass} border ${s.cardBorder} ${s.cardBg} p-4 flex flex-wrap items-center justify-between gap-4`}>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="flex items-center gap-2">
                <span className={s.textSecondary}>Plataforma:</span>
                <select
                  value={platformFilter}
                  onChange={(e) => setPlatformFilter(e.target.value)}
                  className={`rounded-lg border ${s.cardBorder} ${s.subCardBg} ${s.textPrimary} px-2.5 py-1.5`}
                >
                  {platforms.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex items-center gap-2">
                <span className={s.textSecondary}>Coleção:</span>
                <select
                  value={collectionFilter}
                  onChange={(e) => setCollectionFilter(e.target.value)}
                  className={`rounded-lg border ${s.cardBorder} ${s.subCardBg} ${s.textPrimary} px-2.5 py-1.5`}
                >
                  {collections.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                onClick={() => setOnlyFavorites((v) => !v)}
                aria-pressed={onlyFavorites}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                  onlyFavorites
                    ? 'bg-amber-400 text-slate-950 border-amber-400'
                    : `${s.subCardBg} ${s.cardBorder} ${s.textPrimary}`
                }`}
              >
                Somente Favoritos
              </button>
            </div>

            <div>
              <input
                ref={fileInputRef}
                type="file"
                onChange={handleFileImport}
                className="hidden"
                accept=".html,.htm,.ngame,.iso,.cso,.gba,.sfc,.smc,.nes,.n64,.chd,.zip,.exe,.3ds"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-bold cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Importar Jogo / ROM / HTML
              </button>
            </div>
          </div>

          {importMessage && (
            <div className="rounded-xl border border-lime-400/40 bg-lime-400/10 px-4 py-2.5 text-xs text-lime-300 flex items-center justify-between">
              <span>{importMessage}</span>
              <button type="button" onClick={() => setImportMessage(null)} className="cursor-pointer font-bold">
                OK
              </button>
            </div>
          )}

          {/* Games Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((item) => {
              const isEditing = editingId === item.id;
              const isConfirmDelete = confirmDeleteId === item.id;
              const matchedEmus = item.extension ? matchEmulatorsByExtension(item.extension) : [];

              return (
                <article
                  key={item.id}
                  className={`${s.radiusClass} border ${s.cardBorder} ${s.cardBg} p-5 flex flex-col justify-between gap-4`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-cyan-400 truncate">
                          {item.platform || item.category} · {item.extension || '.apk'} · {formatSize(item.sizeBytes)}
                        </p>
                        {isEditing ? (
                          <div className="space-y-2 mt-2">
                            <input
                              type="text"
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              aria-label="Editar título"
                              className={`w-full rounded-lg border ${s.cardBorder} ${s.subCardBg} ${s.textPrimary} px-2.5 py-1.5 text-sm font-bold`}
                            />
                            <input
                              type="text"
                              value={editCollection}
                              onChange={(e) => setEditCollection(e.target.value)}
                              aria-label="Editar coleção"
                              className={`w-full rounded-lg border ${s.cardBorder} ${s.subCardBg} ${s.textPrimary} px-2.5 py-1 text-xs`}
                            />
                          </div>
                        ) : (
                          <>
                            <h3 className={`text-base font-bold truncate mt-0.5 ${s.textPrimary}`}>{item.title}</h3>
                            <p className={`text-[11px] ${s.textSecondary}`}>
                              Coleção: {item.collection || 'Geral'}
                            </p>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(item.id)}
                          aria-label={`Favoritar ${item.title}`}
                          className="p-2 rounded-lg hover:bg-white/10 text-amber-400 cursor-pointer"
                        >
                          <Star className={`w-4 h-4 ${item.favorite ? 'fill-amber-400' : ''}`} />
                        </button>
                        {isEditing ? (
                          <>
                            <button
                              type="button"
                              aria-label="Salvar edição"
                              onClick={() => {
                                if (editTitle.trim()) {
                                  onUpdateGame(item.id, {
                                    title: editTitle.trim(),
                                    collection: editCollection.trim() || 'Geral',
                                  });
                                }
                                setEditingId(null);
                              }}
                              className="p-2 rounded-lg text-lime-400 hover:bg-white/10 cursor-pointer"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              aria-label="Cancelar edição"
                              onClick={() => setEditingId(null)}
                              className="p-2 rounded-lg text-slate-400 hover:bg-white/10 cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Editar ${item.title}`}
                            onClick={() => {
                              setEditingId(item.id);
                              setEditTitle(item.title);
                              setEditCollection(item.collection || 'Geral');
                            }}
                            className={`p-2 rounded-lg hover:bg-white/10 ${s.textSecondary} cursor-pointer`}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <p className={`text-xs leading-relaxed ${s.textSecondary}`}>{item.description}</p>

                    {matchedEmus.length > 0 && (
                      <p className="text-[11px] font-mono text-lime-400">
                        Emulador compatível: {matchedEmus.map((m) => m.name).join(', ')}
                      </p>
                    )}
                  </div>

                  <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                    {isConfirmDelete ? (
                      <div className="flex items-center gap-2 w-full justify-between">
                        <span className="text-xs text-rose-400 font-semibold">Remover item?</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteGame(item.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2.5 py-1 rounded bg-rose-500 text-white text-xs font-bold cursor-pointer"
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1 rounded bg-slate-700 text-white text-xs cursor-pointer"
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          aria-label={`Excluir ${item.title}`}
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onLaunchGame(item)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-bold cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          {item.htmlCode ? 'Jogar HTML5' : 'Abrir Integração'}
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      ) : (
        /* Emulator Manager Tab */
        <div className="space-y-6">
          {/* Honest Architecture Role Matrix */}
          <div className={`${s.radiusClass} border ${s.cardBorder} ${s.cardBg} p-6 space-y-4`}>
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-cyan-400" />
              <h2 className={`text-base font-bold ${s.textPrimary}`}>
                Separação Honesta de Papéis na Arquitetura Portátil
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              {ARCHITECTURE_ROLE_DEFINITIONS.map((def) => (
                <div key={def.role} className={`rounded-xl border ${s.cardBorder} ${s.subCardBg} p-4 space-y-1.5`}>
                  <div className="font-bold text-lime-400">{def.title}</div>
                  <p className={`leading-relaxed ${s.textSecondary}`}>{def.explanation}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 flex items-start gap-3 text-xs text-amber-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong>Limitação Transparente:</strong> O navegador web não pode executar cores nativos ARM64 de PS2, Wii ou PC Windows (Winlator). No APK Android compilado, o <code className="font-mono">EmulatorRegistry.kt</code> consulta o <code className="font-mono">PackageManager</code> real para detectar quais emuladores estão instalados e iniciá-los via Intent oficial sem root.
            </div>
          </div>

          {/* Emulator Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {emulators.map((emu) => (
              <div
                key={emu.id}
                className={`${s.radiusClass} border ${s.cardBorder} ${s.cardBg} p-5 flex flex-col justify-between gap-4`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Cpu className="w-4 h-4 text-cyan-400" />
                      <h3 className={`text-base font-bold ${s.textPrimary}`}>{emu.name}</h3>
                    </div>
                    <span className="text-xs font-mono text-cyan-400">
                      {emu.installedOnDevice === true
                        ? 'Instalado no Android'
                        : emu.installedOnDevice === false
                          ? 'Não instalado'
                          : 'Detecção via APK'}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-lime-400">
                    {emu.packageName} · {emu.role}
                  </p>
                  <p className={`text-xs ${s.textSecondary}`}>
                    <strong>Plataformas:</strong> {emu.platforms.join(', ')} · <strong>Extensões:</strong>{' '}
                    <span className="font-mono">{emu.supportedExtensions.join(' ')}</span>
                  </p>
                  <p className={`text-xs ${s.textSecondary}`}>
                    <strong>BIOS / Requisitos:</strong> {emu.biosRequirement}
                  </p>
                  <p className={`text-xs ${s.textSecondary}`}>{emu.statusNote}</p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() =>
                      onAddGame({
                        id: `emu-entry-${emu.id}-${Date.now()}`,
                        title: emu.name,
                        subtitle: `Atalho ${emu.platforms[0]}`,
                        category: 'Emuladores PC/Console',
                        packageName: emu.packageName,
                        platform: emu.platforms[0],
                        extension: emu.supportedExtensions[0],
                        collection: 'Emuladores',
                        accentColor: theme.accentHex,
                        favorite: false,
                        emulatorTarget: emu.platforms.join(' / '),
                        description: emu.statusNote,
                      })
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:underline cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Fixar na Biblioteca
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onLaunchGame({
                        id: `run-${emu.id}`,
                        title: emu.name,
                        subtitle: emu.packageName,
                        category: 'Emuladores PC/Console',
                        packageName: emu.packageName,
                        platform: emu.platforms[0],
                        accentColor: theme.accentHex,
                        favorite: false,
                        emulatorTarget: emu.platforms.join(', '),
                        description: emu.statusNote,
                      })
                    }
                    className="px-3.5 py-1.5 rounded-lg bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    Testar Integração
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
