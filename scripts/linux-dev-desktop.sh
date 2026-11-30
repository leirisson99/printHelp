#!/usr/bin/env bash
# Development only. On Wayland, the GlobalShortcuts portal refuses apps without an installed
# .desktop file named after the app id. The packaged app ships its own.
# Usage: linux-dev-desktop.sh [--remove]
set -euo pipefail

target="${XDG_DATA_HOME:-$HOME/.local/share}/applications/printhelp.desktop"

if [[ "${1:-}" == "--remove" ]]; then
  rm -f "$target"
  echo "Removido: $target"
  exit 0
fi

root="$(cd "$(dirname "$0")/.." && pwd)"
mkdir -p "$(dirname "$target")"
cat > "$target" <<DESKTOP
[Desktop Entry]
Type=Application
Name=PrintHelp
Exec="$root/node_modules/electron/dist/electron" "$root"
NoDisplay=true
DESKTOP
echo "Criado: $target"
