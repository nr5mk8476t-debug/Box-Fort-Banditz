#!/usr/bin/env bash
# Run in godot/ with the standard 4.8 stable editor and matching export templates.
set -euo pipefail
godot --version | grep '^4\.8\.stable'
mkdir -p build
log=$(mktemp)
trap 'rm -f "$log"' EXIT
godot --headless --import 2>&1 | tee "$log"
timeout 60 godot --headless -- --g2-test 2>&1 | tee -a "$log"
grep -q 'G2 PASS' "$log"
godot --headless --export-release 'Windows Desktop' "$PWD/build/Banditz-G2.exe" 2>&1 | tee -a "$log"
if grep -q 'ERROR:' "$log"; then exit 1; fi
test -s build/Banditz-G2.exe && test -s build/Banditz-G2.pck || exit 1
cp assets/Bungee-LICENSE.txt PLAY.txt build/
for file in COPYRIGHT LICENSE; do
  curl -fsSL --retry 3 "https://raw.githubusercontent.com/godotengine/godot/4.8-stable/$file.txt" -o "build/Godot-$file.txt"
done
