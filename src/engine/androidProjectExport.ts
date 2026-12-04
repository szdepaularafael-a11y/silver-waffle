export interface AndroidProjectFile {
  path: string;
  language: string;
  description: string;
  content: string;
}

export interface ApkExportConfig {
  appName: string;
  packageId: string;
  versionName: string;
  versionCode: number;
  minSdk: number;
  targetSdk: number;
  defaultQuality: 'ECONOMICO' | 'EQUILIBRADO' | 'ALTO';
  enableWallpaperService: boolean;
}

export function generateAndroidProjectFiles(config: ApkExportConfig): AndroidProjectFile[] {
  const pkgPath = config.packageId.replace(/\./g, '/');

  const githubWorkflow = `name: ${config.appName} — Android APK CI

on:
  push:
    branches: [ main, master ]
  pull_request:
    branches: [ main, master ]
  workflow_dispatch:

permissions:
  contents: read

concurrency:
  group: \${{ github.workflow }}-\${{ github.ref }}
  cancel-in-progress: true

jobs:
  build-android-apk:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js 20
        uses: actions/setup-node@v4
        with:
          node-version: '20'

      - name: Install web dependencies, lint, and build Android WebView assets
        run: |
          if [ -f package-lock.json ]; then
            npm ci --no-audit --no-fund
          else
            npm install --no-audit --no-fund
          fi
          npm run lint
          npm run build
          mkdir -p app/src/main/assets
          rm -rf app/src/main/assets/*
          cp -r dist/* app/src/main/assets/

      - name: Setup JDK 17 (Temurin)
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'

      - name: Configure Android SDK ${config.targetSdk} & Licenses Safely (No setup-android crash)
        shell: bash
        run: |
          set +o pipefail
          ANDROID_SDK="\${ANDROID_HOME:-/usr/local/lib/android/sdk}"
          echo "ANDROID_HOME=\$ANDROID_SDK" >> "\$GITHUB_ENV"
          echo "ANDROID_SDK_ROOT=\$ANDROID_SDK" >> "\$GITHUB_ENV"

          mkdir -p "\$ANDROID_SDK/licenses"
          touch "\$ANDROID_SDK/licenses/android-sdk-license" "\$ANDROID_SDK/licenses/android-sdk-preview-license"
          for hash in 24333f8a63b6825ea9c5514f83c2829b004d1fee 8933bad161af4178b1185d1a37fbf41ea5269c55 d56f5187479451eabf01fb78af6dfcb131a6481e; do
            grep -qxF "\$hash" "\$ANDROID_SDK/licenses/android-sdk-license" || echo "\$hash" >> "\$ANDROID_SDK/licenses/android-sdk-license"
          done
          grep -qxF "84831b9409646a918e30573bab4c9c91346d8abd" "\$ANDROID_SDK/licenses/android-sdk-preview-license" || echo "84831b9409646a918e30573bab4c9c91346d8abd" >> "\$ANDROID_SDK/licenses/android-sdk-preview-license"

          SDK_BIN="\$(find "\$ANDROID_SDK/cmdline-tools" -name sdkmanager -type f 2>/dev/null | head -n 1 || true)"
          if [ -n "\$SDK_BIN" ] && [ -x "\$SDK_BIN" ]; then
            yes | "\$SDK_BIN" --sdk_root="\$ANDROID_SDK" --licenses > /dev/null 2>&1 || true
            if [ ! -d "\$ANDROID_SDK/platforms/android-${config.targetSdk}" ] || [ ! -d "\$ANDROID_SDK/build-tools/34.0.0" ]; then
              "\$SDK_BIN" --sdk_root="\$ANDROID_SDK" "platform-tools" "platforms;android-${config.targetSdk}" "build-tools;34.0.0"
            fi
          fi

      - name: Setup Gradle 8.7
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.7'

      - name: Validate Project Structure & Toolchain
        run: |
          java -version
          gradle --version
          bash scripts/validate-project.sh

      - name: Run Kotlin Unit Tests & Assemble Debug APK
        run: |
          chmod +x ./gradlew scripts/*.sh
          gradle --no-daemon clean testDebugUnitTest assembleDebug --stacktrace

      - name: Verify Generated Debug APK
        run: bash scripts/verify-apk.sh

      - name: Upload NEXUS RETROID X ULTRA Debug APK
        uses: actions/upload-artifact@v4
        with:
          name: NEXUS-RETROID-X-ULTRA-debug-apk
          path: app/build/outputs/apk/debug/*.apk
          if-no-files-found: error

      - name: Upload Android Unit Test Reports
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: NEXUS-RETROID-X-ULTRA-unit-test-reports
          path: |
            app/build/reports/tests/
            core/*/build/reports/tests/
          if-no-files-found: ignore
`;

  const gradleProperties = `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true
org.gradle.parallel=true
org.gradle.caching=true
`;

  const settingsGradle = `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "NexusRetroidXUltra"
include(":app")
include(":core:model")
include(":core:preferences")
`;

  const rootBuildGradle = `plugins {
    id("com.android.application") version "8.5.2" apply false
    id("com.android.library") version "8.5.2" apply false
    id("org.jetbrains.kotlin.android") version "1.9.24" apply false
}
`;

  const appBuildGradle = `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "${config.packageId}"
    compileSdk = ${config.targetSdk}

    defaultConfig {
        applicationId = "${config.packageId}"
        minSdk = ${config.minSdk}
        targetSdk = ${config.targetSdk}
        versionCode = ${config.versionCode}
        versionName = "${config.versionName}"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
        debug {
            applicationIdSuffix = ".debug"
            versionNameSuffix = "-debug"
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
    testOptions {
        unitTests.isReturnDefaultValues = true
    }
}

dependencies {
    implementation(project(":core:model"))
    implementation(project(":core:preferences"))
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.activity:activity-ktx:1.9.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.webkit:webkit:1.11.0")
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20240303")
}
`;

  const manifestXml = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.VIBRATE" />

    <queries>
        <package android:name="com.retroarch" />
        <package android:name="org.dolphinemu.dolphinemu" />
        <package android:name="org.ppsspp.ppsspp" />
        <package android:name="xyz.aethersx2.android" />
        <package android:name="com.winlator" />
        <package android:name="com.github.stenzek.duckstation" />
        <package android:name="io.github.lime3ds.android" />
        <package android:name="com.mojang.minecraftpe" />
        <intent>
            <action android:name="android.intent.action.MAIN" />
            <category android:name="android.intent.category.LAUNCHER" />
        </intent>
    </queries>

    <application
        android:allowBackup="true"
        android:icon="@drawable/ic_nexus_launcher"
        android:roundIcon="@drawable/ic_nexus_launcher"
        android:label="${config.appName}"
        android:supportsRtl="true"
        android:theme="@style/Theme.NexusRetroid">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTask"
            android:configChanges="orientation|screenSize|screenLayout|keyboardHidden">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
                <category android:name="android.intent.category.HOME" />
                <category android:name="android.intent.category.DEFAULT" />
            </intent-filter>
        </activity>
        ${config.enableWallpaperService ? `
        <service
            android:name=".NexusWallpaperService"
            android:exported="true"
            android:label="NEXUS VISION X Live Surface"
            android:permission="android.permission.BIND_WALLPAPER">
            <intent-filter>
                <action android:name="android.service.wallpaper.WallpaperService" />
            </intent-filter>
            <meta-data
                android:name="android.service.wallpaper"
                android:resource="@xml/nexus_wallpaper" />
        </service>` : ''}
    </application>
</manifest>
`;

  const mainActivityKt = `package ${config.packageId}

import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.provider.Settings
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.webkit.WebViewAssetLoader
import com.nexus.retroid.core.preferences.NexusPreferencesStore
import org.json.JSONArray
import org.json.JSONObject

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var store: NexusPreferencesStore

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        store = NexusPreferencesStore(this)

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.allowFileAccess = false
            settings.cacheMode = WebSettings.LOAD_DEFAULT
            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(
                    view: WebView,
                    request: WebResourceRequest
                ): WebResourceResponse? {
                    return assetLoader.shouldInterceptRequest(request.url)
                }

                override fun shouldOverrideUrlLoading(
                    view: WebView?,
                    request: WebResourceRequest?
                ): Boolean {
                    val host = request?.url?.host ?: return true
                    return host != "appassets.androidplatform.net"
                }
            }
            addJavascriptInterface(NexusAndroidBridge(this@MainActivity, store), "NexusBridge")
            loadUrl("https://appassets.androidplatform.net/assets/index.html")
        }
        setContentView(webView)

        onBackPressedDispatcher.addCallback(
            this,
            object : OnBackPressedCallback(true) {
                override fun handleOnBackPressed() {
                    if (webView.canGoBack()) {
                        webView.goBack()
                    } else {
                        isEnabled = false
                        onBackPressedDispatcher.onBackPressed()
                    }
                }
            }
        )
    }

    inner class NexusAndroidBridge(
        private val ctx: Context,
        private val prefsStore: NexusPreferencesStore
    ) {
        @JavascriptInterface
        fun launchApp(packageName: String): Boolean {
            return EmulatorRegistry.launchPackage(ctx, packageName)
        }

        @JavascriptInterface
        fun triggerHapticTick() {
            val vibrator = ctx.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator ?: return
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator.vibrate(VibrationEffect.createOneShot(18L, VibrationEffect.DEFAULT_AMPLITUDE))
            } else {
                @Suppress("DEPRECATION")
                vibrator.vibrate(18L)
            }
        }

        @JavascriptInterface
        fun openSystemSettings(panel: String): Boolean {
            val action = when (panel) {
                "display" -> Settings.ACTION_DISPLAY_SETTINGS
                "battery" -> Settings.ACTION_BATTERY_SAVER_SETTINGS
                "wifi" -> Settings.ACTION_WIFI_SETTINGS
                "home" -> Settings.ACTION_HOME_SETTINGS
                else -> Settings.ACTION_SETTINGS
            }
            ctx.startActivity(Intent(action).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            return true
        }

        @JavascriptInterface
        fun listLaunchableApps(): String {
            val pm = ctx.packageManager
            val intent = Intent(Intent.ACTION_MAIN, null).addCategory(Intent.CATEGORY_LAUNCHER)
            val resolved = pm.queryIntentActivities(intent, PackageManager.MATCH_ALL)
            val arr = JSONArray()
            for (info in resolved) {
                arr.put(JSONObject().apply {
                    put("label", info.loadLabel(pm).toString())
                    put("packageName", info.activityInfo.packageName)
                })
            }
            return arr.toString()
        }
    }
}
`;

  const adbTunerSh = `#!/usr/bin/env bash
# NEXUS RETROID X ULTRA — Script Opcional ADB / Shizuku (Sem Root)
set -euo pipefail
adb devices
adb shell settings put global window_animation_scale 0.5
adb shell settings put global transition_animation_scale 0.5
adb shell settings put global animator_duration_scale 0.5
adb shell dumpsys battery
`;

  return [
    { path: '.github/workflows/android-build.yml', language: 'yaml', description: 'Workflow GitHub Actions corrigido (SDK pré-instalado + licenças sem setup-android + npm fallback)', content: githubWorkflow },
    { path: 'gradle.properties', language: 'properties', description: 'Memória JVM 2GB, paralelismo e AndroidX', content: gradleProperties },
    { path: 'settings.gradle.kts', language: 'kotlin', description: 'Multi-módulo Gradle (:app, :core:model, :core:preferences)', content: settingsGradle },
    { path: 'build.gradle.kts', language: 'kotlin', description: 'Build raiz AGP 8.5.2 + Kotlin 1.9.24', content: rootBuildGradle },
    { path: 'app/build.gradle.kts', language: 'kotlin', description: 'Módulo :app Android com activity-ktx, minSdk 24 e targetSdk 34', content: appBuildGradle },
    { path: 'app/src/main/AndroidManifest.xml', language: 'xml', description: 'Manifesto HOME Launcher + ícone universal API 24+', content: manifestXml },
    { path: `app/src/main/java/${pkgPath}/MainActivity.kt`, language: 'kotlin', description: 'MainActivity com WebViewAssetLoader (ES modules), OnBackPressedCallback e NexusAndroidBridge', content: mainActivityKt },
    { path: 'scripts/moto-e40-adb-tuner.sh', language: 'bash', description: 'Script opcional ADB/Shizuku sem root', content: adbTunerSh },
  ];
}
