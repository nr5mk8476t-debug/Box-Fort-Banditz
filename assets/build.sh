#!/usr/bin/env bash
# Build the game's assets with Blender (as the `bpy` Python module; needs Python 3.13).
#   assets/build.sh options     the three art options
#   assets/build.sh loot        all the loot (look B) and loot.json
#   assets/build.sh loot <shop> one shop's loot (src/shops/<shop>.py)
# The first run makes a virtualenv in assets/.venv and installs Blender into it (about 1 GB, not committed).
set -euo pipefail
cd "$(dirname "$0")"
if [ ! -x .venv/bin/python ]; then
  python3.13 -m venv .venv
  .venv/bin/pip install -q -r requirements.txt
fi
case "${1:-options}" in
  options) .venv/bin/python src/build_options.py 2>&1 | grep -v -E '^[0-9:. ]+\| ?(INFO|WARNING)|bpy.rna' ;;
  loot) shift; .venv/bin/python src/build_loot.py "$@" 2>&1 | grep -v -E "^[0-9:. ]+\| ?(INFO|WARNING)|bpy.rna" ;;
  *) echo "unknown target: $1"; exit 1 ;;
esac
