#!/usr/bin/env bash
set -euo pipefail

echo "== NEXUS RETROID X ULTRA — Project Structure Validation =="

REQUIRED_FILES=(
  "settings.gradle.kts"
  "build.gradle.kts"
  "gradle.properties"
  "gradle/wrapper/gradle-wrapper.properties"
  "gradlew"
  "app/build.gradle.kts"
  "app/src/main/AndroidManifest.xml"
  "app/src/main/java/com/nexus/retroid/MainActivity.kt"
  "app/src/main/java/com/nexus/retroid/EmulatorRegistry.kt"
  "app/src/main/java/com/nexus/retroid/VisionEngine.kt"
  "app/src/main/java/com/nexus/retroid/DiagnosticsCollector.kt"
  "app/src/main/res/drawable/ic_nexus_launcher.xml"
  "app/src/main/res/values/strings.xml"
  "app/src/main/res/values/themes.xml"
  "app/src/main/res/xml/nexus_wallpaper.xml"
  "core/model/build.gradle.kts"
  "core/model/consumer-rules.pro"
  "core/model/src/main/java/com/nexus/retroid/core/model/NexusModels.kt"
  "core/preferences/build.gradle.kts"
  "core/preferences/consumer-rules.pro"
  "core/preferences/src/main/java/com/nexus/retroid/core/preferences/NexusPreferencesStore.kt"
  ".github/workflows/android-build.yml"
  "package.json"
  "package-lock.json"
  "index.html"
  "vite.config.ts"
  "scripts/verify-apk.sh"
  "README.md"
  "LICENSE"
)

for f in "${REQUIRED_FILES[@]}"; do
  if [ ! -s "$f" ]; then
    echo "ERROR: Missing or empty required file: $f" >&2
    exit 1
  fi
done

# Ensure npm peer dependency alignment (vite@8 requires esbuild >=0.27)
if grep -q '"esbuild"[[:space:]]*:[[:space:]]*"\^0\.25\.' package.json; then
  echo "ERROR: package.json pins esbuild ^0.25.x which causes ERESOLVE with vite@^8.3.0 on npm install." >&2
  exit 1
fi

# Ensure CI workflow does not use buggy setup-android@v3 or unguarded cache: 'npm'
if grep -q "android-actions/setup-android" .github/workflows/android-build.yml; then
  echo "ERROR: android-actions/setup-android causes commandlinetools download/license crash on CI." >&2
  exit 1
fi
if grep -q "cache: 'npm'" .github/workflows/android-build.yml; then
  echo "ERROR: cache: 'npm' fails on GitHub when package-lock.json is absent." >&2
  exit 1
fi

# Ensure no dangerous/untrusted patterns or root-only claims exist in Kotlin bridge
if grep -rnE "Runtime\.getRuntime\(\)\.exec|su -c" app/src core/ >/dev/null 2>&1; then
  echo "ERROR: Forbidden shell execution / root escalation found in Kotlin sources." >&2
  exit 1
fi

echo "PASS: All ${#REQUIRED_FILES[@]} native Android, web & CI project files verified."
