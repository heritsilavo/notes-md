#!/usr/bin/env bash
set -euo pipefail

apk="${1:?APK path required}"
: "${NOTEMD_RELEASE_STORE_FILE:?Production keystore path required}"
: "${NOTEMD_RELEASE_STORE_PASSWORD:?Production keystore password required}"
: "${NOTEMD_RELEASE_KEY_ALIAS:?Production key alias required}"
: "${NOTEMD_RELEASE_KEY_PASSWORD:?Production key password required}"
: "${ANDROID_HOME:?Android SDK path required}"

apksigner="$ANDROID_HOME/build-tools/35.0.0/apksigner"
legacy_store="android/app/debug.keystore"
work_dir="$(mktemp -d)"
trap 'rm -rf "$work_dir"' EXIT

# The historical production APK used the repository's Android debug signer.
# Keep it for Android 12L and earlier; v3.1 uses the new signer on Android 13+.
export NOTEMD_LEGACY_STORE_PASSWORD=android
export NOTEMD_LEGACY_KEY_PASSWORD=android

"$apksigner" rotate --out "$work_dir/lineage" \
  --old-signer --ks "$legacy_store" --ks-key-alias androiddebugkey \
  --ks-pass env:NOTEMD_LEGACY_STORE_PASSWORD --key-pass env:NOTEMD_LEGACY_KEY_PASSWORD \
  --new-signer --ks "$NOTEMD_RELEASE_STORE_FILE" --ks-key-alias "$NOTEMD_RELEASE_KEY_ALIAS" \
  --ks-pass env:NOTEMD_RELEASE_STORE_PASSWORD --key-pass env:NOTEMD_RELEASE_KEY_PASSWORD

"$apksigner" sign --lineage "$work_dir/lineage" \
  --ks "$legacy_store" --ks-key-alias androiddebugkey \
  --ks-pass env:NOTEMD_LEGACY_STORE_PASSWORD --key-pass env:NOTEMD_LEGACY_KEY_PASSWORD \
  --next-signer --ks "$NOTEMD_RELEASE_STORE_FILE" --ks-key-alias "$NOTEMD_RELEASE_KEY_ALIAS" \
  --ks-pass env:NOTEMD_RELEASE_STORE_PASSWORD --key-pass env:NOTEMD_RELEASE_KEY_PASSWORD \
  --out "$work_dir/signed.apk" "$apk"

"$apksigner" verify --min-sdk-version 24 --max-sdk-version 32 "$work_dir/signed.apk"
"$apksigner" verify --min-sdk-version 33 "$work_dir/signed.apk"
mv "$work_dir/signed.apk" "$apk"
