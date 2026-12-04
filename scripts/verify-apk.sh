#!/usr/bin/env bash
set -euo pipefail

APK_PATH="app/build/outputs/apk/debug/app-debug.apk"

if [ ! -f "$APK_PATH" ]; then
  APK_PATH="$(find app/build/outputs/apk/debug -name '*.apk' -type f | head -n 1 || true)"
fi

if [ -z "$APK_PATH" ] || [ ! -s "$APK_PATH" ]; then
  echo "ERROR: Debug APK not found or empty under app/build/outputs/apk/debug/" >&2
  exit 1
fi

SIZE_BYTES=$(wc -c < "$APK_PATH")
echo "PASS: Verified APK at $APK_PATH (${SIZE_BYTES} bytes)."
