#!/bin/bash
# Stage UI polish v2 build using existing prod node_modules
set -euo pipefail
SRC=/opt/discussly/staging_uipolish
BUILD_ROOT=/opt/discussly/staging_uipolish_src
APP=/opt/discussly/app

rm -rf "$BUILD_ROOT" "$SRC"
mkdir -p "$BUILD_ROOT"
tar -xzf /tmp/uipolish-src.tar.gz -C "$BUILD_ROOT"

BUILD_DIR="$BUILD_ROOT"
rm -rf "$BUILD_DIR/node_modules"
cp -a "$APP/node_modules" "$BUILD_DIR/node_modules"

cd "$BUILD_DIR"
npx prisma generate 2>&1 | tail -1
npm run build 2>&1 | tail -4

mkdir -p "$SRC"
rsync -a --delete --exclude='.next/cache' "$BUILD_DIR/" "$SRC/"
echo "STAGE_OK"
