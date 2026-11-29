#!/bin/bash
# Stage threads-redesign using EXISTING node_modules from prod app (identical deps, no registry)
set -euo pipefail
SRC=/opt/discussly/staging_threads
BUILD_ROOT=/opt/discussly/staging_src
APP=/opt/discussly/app

rm -rf "$BUILD_ROOT"
mkdir -p "$BUILD_ROOT"
tar -xzf /tmp/threads-src.tar.gz -C "$BUILD_ROOT"

BUILD_DIR="$BUILD_ROOT/discussly"

# Reuse prod node_modules (deps unchanged between 0e12b66 and c6b3673)
rm -rf "$BUILD_DIR/node_modules"
cp -a "$APP/node_modules" "$BUILD_DIR/node_modules"

cd "$BUILD_DIR"
npx prisma generate 2>&1 | tail -2
npm run build 2>&1 | tail -6

mkdir -p "$SRC"
rsync -a --delete --exclude='.next/cache' "$BUILD_DIR/" "$SRC/"

echo "STAGE_OK"
ls "$SRC" | head -12
