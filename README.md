# NEXUS RETROID X ULTRA — Portable Gaming Environment 2026

Ambiente portátil gamer inspirado no **Retroid Pocket Mini**, combinando um projeto Android nativo multi-módulo (`:app`, `:core:model`, `:core:preferences`) com o subsistema visual **NEXUS VISION X**, frontend/launcher de jogos, central honesta de emuladores externos, controles virtuais configuráveis, laboratório gráfico 3D e pipeline reproduzível de build APK no GitHub Actions.

---

## Arquitetura do Projeto

- **`:core:model`**: Modelos de domínio (`GameEntry`, `EmulatorDescriptor`, `VisionXProfile`, `ThemeProfile`) e validadores seguros sem dependências de UI.
- **`:core:preferences`**: Persistência local via `SharedPreferences` com validação de esquema e rollback seguro ao importar temas JSON.
- **`:app`**:
  - `MainActivity.kt` + `NexusAndroidBridge`: Launcher Android (`CATEGORY_HOME` / `CATEGORY_LAUNCHER`), bridge restrita via `@JavascriptInterface` para listar apps instalados (`PackageManager`), detectar emuladores reais, ler telemetria oficial (`ActivityManager`, `BatteryManager`), vibrar (`Vibrator`) e abrir painéis de configurações do Android.
  - `EmulatorRegistry.kt`: Catálogo honesto separando Launcher, Frontend (RetroArch), Cores externos (PPSSPP, Dolphin, DuckStation, AetherSX2/NetherSX2, Lime3DS, Winlator) e UI portátil.
  - `VisionEngine.kt`: Perfis do subsistema **NEXUS VISION X** (`ColorMatrix` + parâmetros de saturação, contraste, brilho, gama, temperatura de cor, nitidez, scanlines e CRT aplicáveis às superfícies controladas pelo próprio aplicativo).
  - `NexusWallpaperService.kt`: Papel de parede animado leve para Android.
- **`src/` (Web & Assets Embedded Runtime)**: Interface interativa em React + TypeScript + Three.js + Tailwind CSS compilada para `app/src/main/assets/` durante o CI e executável diretamente no navegador para desenvolvimento e testes.

---

## Correção do Erro de `sdkmanager --licenses` e Empacotamento no GitHub Actions

O erro comum ao rodar `/usr/local/lib/android/sdk/cmdline-tools/16.0/bin/sdkmanager --licenses` (ou `npm ci` sem `package-lock.json`) ocorre por bug na action `setup-android@v3`, SIGPIPE (141) com `pipefail` ou ausência de `package-lock.json`.

O workflow `.github/workflows/android-build.yml` corrige tudo usando:
1. Instalação Node tolerante (`npm ci` se existir `package-lock.json`, senão `npm install`) + `vite.config.ts` com `base: './'`.
2. `actions/setup-java@v4` (Temurin JDK 17) e configuração direta do Android SDK já presente no runner (`/usr/local/lib/android/sdk`), gravando os hashes oficiais de licença em `$ANDROID_SDK/licenses/` e executando `set +o pipefail` ao rodar `sdkmanager`.
3. `gradle/actions/setup-gradle@v4` com Gradle `8.7` executando `clean testDebugUnitTest assembleDebug` e validando `app/build/outputs/apk/debug/app-debug.apk`.
4. Ao baixar o `.zip` pela aba **Build APK / CI**, todo o projeto vem empacotado dentro da pasta única `NEXUS-RETROID-X-ULTRA/` — envie o conteúdo interno dessa pasta (incluindo `.github/`) para a raiz do repositório no GitHub.

---

## Limites Técnicos e Honestidade (Sem Root / Android Padrão)

- **Emuladores externos**: O aplicativo **não** inventa um núcleo nativo de PS2/PSP/PC em HTML puro; ele atua como **Launcher/Frontend** que organiza metadados, verifica pacotes instalados no Android via `PackageManager` e abre o emulador compatível quando instalado, além de rodar jogos HTML5 localmente no sandbox do app.
- **NEXUS VISION X**: Todos os filtros (Saturação, Contraste, Brilho, Gama, Temperatura, Nitidez, Scanlines, CRT, Pixelação, Dithering, Vinheta) são aplicados às superfícies controladas pelo próprio NEXUS (visualizador 3D, tela de jogo HTML5 e prévia do launcher). Sem APIs privilegiadas de sistema ou root, o Android bloqueia a injeção global de shaders sobre janelas de outros aplicativos.
- **Diagnóstico**: Exibe memória do processo, taxa de quadros medida pelo renderizador e bateria exposta pela API oficial; métricas indisponíveis no ambiente são marcadas como **Indisponível**.

---

## Build Local & Verificação

```bash
# 1. Instalar dependências e validar web/TypeScript
npm install
npm run lint
npm run build

# 2. Validar estrutura Android e scripts
bash scripts/validate-project.sh

# 3. Compilar APK Debug (requer JDK 17 + Android SDK 34 instalados)
gradle --no-daemon clean testDebugUnitTest assembleDebug
bash scripts/verify-apk.sh
```
