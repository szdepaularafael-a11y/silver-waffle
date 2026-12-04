#!/usr/bin/env bash
# NEXUS RETROID X ULTRA — Script Opcional ADB / Shizuku (Sem Root)
# Alvo de referencia: Moto E40 (Android 11+)
set -euo pipefail

echo "[1/4] Verificando dispositivo conectado..."
adb devices

echo "[2/4] Ajustando escalas de animacao do sistema para resposta rapida (0.5x)..."
adb shell settings put global window_animation_scale 0.5
adb shell settings put global transition_animation_scale 0.5
adb shell settings put global animator_duration_scale 0.5

echo "[3/4] Lendo telemetria real de bateria..."
adb shell dumpsys battery

echo "[4/4] Para restaurar as animacoes originais (1.0x), execute:"
echo "adb shell settings put global window_animation_scale 1.0 && adb shell settings put global transition_animation_scale 1.0 && adb shell settings put global animator_duration_scale 1.0"
