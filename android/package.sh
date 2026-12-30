#!/usr/bin/env bash
# Package the just-built Vite output with the installed Android SDK.
set -euo pipefail
cd "$(dirname "$0")/.."
sdk=${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}
tools=${BUILD_TOOLS:-"$sdk/build-tools/36.0.0"}
platform=${ANDROID_JAR:-"$sdk/platforms/android-36/android.jar"}
[[ -x "$tools/aapt2" && -f "$platform" ]] || {
  echo "Install Android SDK platform 36 and build-tools 36.0.0 and set ANDROID_HOME." >&2
  exit 1
}
test -s dist/index.html && test -s dist/a380.html || { echo "Run npm run build first." >&2; exit 1; }
umask 077
mkdir -p .android-local
keydir="$(pwd)/.android-local"
output="${APK_OUTPUT:-$keydir/Engine-Sandbox.apk}"
work=$(mktemp -d "${TMPDIR:-/tmp}/engine-apk.XXXXXXXX")
trap 'rm -rf -- "$work"' EXIT
mkdir -p "$work/classes" "$work/assets" "$work/dex"
cp -R dist "$work/assets/game"

"$tools/aapt2" compile --dir android/res -o "$work/resources.zip"
"$tools/aapt2" link --manifest android/AndroidManifest.xml -I "$platform" \
  --version-code "${APK_VERSION_CODE:-$(date -u +%s)}" --version-name "${APK_VERSION_NAME:-$(date -u +%Y.%m.%d)}" \
  -A "$work/assets" -o "$work/unsigned.apk" "$work/resources.zip"
java -m jdk.compiler/com.sun.tools.javac.Main -source 8 -target 8 -bootclasspath "$tools/core-lambda-stubs.jar:$platform" \
  -encoding UTF-8 -d "$work/classes" android/Simulator.java
"$tools/d8" --release --min-api 26 --lib "$platform" --output "$work/dex" \
  "$work/classes/com/dineshba25/enginesandbox/"*.class
(cd "$work/dex" && zip -q "$work/unsigned.apk" classes.dex)
"$tools/zipalign" -f 4 "$work/unsigned.apk" "$work/aligned.apk"

# Retain the same private signing identity for in-place local updates.
# An existing key must never be replaced on a missing password.
if [[ ! -f "$keydir/sandbox.p12" && ! -f "$keydir/pass" ]]; then
  openssl rand -hex 32 > "$keydir/pass"
  keytool -genkeypair -keystore "$keydir/sandbox.p12" -storetype PKCS12 \
    -alias sandbox -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=Engine Sandbox Local" \
    -storepass:file "$keydir/pass"
fi
"$tools/apksigner" sign --ks "$keydir/sandbox.p12" --ks-pass "file:$keydir/pass" \
  --v4-signing-enabled false --out "$work/signed.apk" "$work/aligned.apk"
"$tools/zipalign" -c 4 "$work/signed.apk"
"$tools/apksigner" verify --verbose "$work/signed.apk"
cp "$work/signed.apk" "$output"
sha256sum "$output"
