#!/bin/sh
# NEXUS RETROID X ULTRA - Gradle wrapper fallback script
set -eu
APP_HOME=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd -P)
WRAPPER_JAR="$APP_HOME/gradle/wrapper/gradle-wrapper.jar"

if [ -f "$WRAPPER_JAR" ]; then
  exec java -Xmx2048m -jar "$WRAPPER_JAR" "$@"
elif command -v gradle >/dev/null 2>&1; then
  exec gradle "$@"
else
  echo "ERROR: Neither gradle-wrapper.jar nor system 'gradle' found in PATH." >&2
  echo "In GitHub Actions, gradle/actions/setup-gradle@v3 provides Gradle 8.7 automatically." >&2
  exit 1
fi
