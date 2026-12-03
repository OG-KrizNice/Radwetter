#!/bin/sh
set -eu
cd "$(dirname "$0")"
data_dir=${XDG_DATA_HOME:-"$HOME/.local/share"}
install -Dm755 Radwetter-Linux-x64 "$HOME/.local/bin/radwetter"
install -Dm644 radwetter.desktop "$data_dir/applications/radwetter.desktop"
install -Dm644 icon.png "$data_dir/icons/hicolor/512x512/apps/radwetter.png"
