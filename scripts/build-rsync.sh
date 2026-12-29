#!/usr/bin/env bash
# Builds a minimal rsync that only depends on the host C library. The binary
# and its license are placed in resources/rsync so electron-builder can bundle
# them; the matching source tarball is kept next to them for release uploads.
#
# Usage: npm run build:rsync
# Requires: bash, curl, tar, make, a C compiler.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# shellcheck source=scripts/rsync-version.sh
source "$ROOT/scripts/rsync-version.sh"

BUILD_DIR="${SYNCRA_RSYNC_BUILD_DIR:-$ROOT/.cache/rsync-build}"
DOWNLOAD_URL="https://download.samba.org/pub/rsync/src/rsync-${RSYNC_VERSION}.tar.gz"
TARBALL="$BUILD_DIR/rsync-${RSYNC_VERSION}.tar.gz"
SOURCE_DIR="$BUILD_DIR/rsync-${RSYNC_VERSION}"
DEST_DIR="$ROOT/resources/rsync"
JOBS="${RSYNC_JOBS:-$(getconf _NPROCESSORS_ONLN 2>/dev/null || echo 4)}"

mkdir -p "$BUILD_DIR" "$DEST_DIR"

if [[ ! -f "$TARBALL" ]]; then
  echo "Downloading rsync ${RSYNC_VERSION}..."
  curl --fail --location --silent --show-error --retry 3 --output "$TARBALL" "$DOWNLOAD_URL"
fi

echo "${RSYNC_SHA256}  ${TARBALL}" | sha256sum --check --status || {
  echo "Checksum verification failed for ${TARBALL}" >&2
  exit 1
}

rm -rf "$SOURCE_DIR"
tar -xzf "$TARBALL" -C "$BUILD_DIR"

cd "$SOURCE_DIR"
# Keep the feature set intentionally small: zlib and popt are built in, while
# optional dependencies are disabled so the binary needs only libc. SSH
# transport still uses the host's OpenSSH client, exactly like a system rsync.
CFLAGS="-O2 -g0" ./configure \
  --disable-openssl \
  --disable-xxhash \
  --disable-zstd \
  --disable-lz4 \
  --disable-iconv \
  --disable-idn \
  --disable-acl-support \
  --disable-xattr-support \
  --disable-md2man \
  --with-included-popt \
  --with-included-zlib \
  --with-rsh=ssh
make -j"$JOBS"

install -m 0755 rsync "$DEST_DIR/rsync"
install -m 0644 COPYING "$DEST_DIR/COPYING"
install -m 0644 "$TARBALL" "$DEST_DIR/rsync-${RSYNC_VERSION}.tar.gz"

if command -v strip >/dev/null 2>&1; then
  strip --strip-unneeded "$DEST_DIR/rsync" || true
fi

BUILT_VERSION="$("$DEST_DIR/rsync" --version | head -n 1)"
if [[ "$BUILT_VERSION" != *"version ${RSYNC_VERSION}"* ]]; then
  echo "Built rsync reported an unexpected version: ${BUILT_VERSION}" >&2
  exit 1
fi

echo "$BUILT_VERSION"
echo "Bundled rsync ${RSYNC_VERSION} and its source tarball are in resources/rsync."
