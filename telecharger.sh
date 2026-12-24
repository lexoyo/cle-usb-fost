#!/bin/sh
# Télécharge et vérifie les programmes Windows à mettre sur la clé
set -e
mkdir -p "$(dirname "$0")/dl"; cd "$(dirname "$0")/dl"
G=https://github.com
curl -fLsS --remote-name-all \
  $G/earendil-works/pi/releases/download/v1.11.0/pi-windows-x64.zip \
  $G/BurntSushi/ripgrep/releases/download/16.0.0/ripgrep-16.0.0-x86_64-pc-windows-msvc.zip \
  $G/sharkdp/fd/releases/download/v10.5.2/fd-v10.5.2-x86_64-pc-windows-msvc.zip
sha256sum -c <<'S'
551ef784e8cb1e9ad72fe0ba266302072517794e695db2463c1b6f5a39115811  pi-windows-x64.zip
f418ae83e63046a94a7b5f3a44bf3a169f66e689164856ecee02547131c73931  ripgrep-16.0.0-x86_64-pc-windows-msvc.zip
7edac75ef96b7e9a01ebb251a21ee86ea365a09adcfb865f1ec3346a906153b6  fd-v10.5.2-x86_64-pc-windows-msvc.zip
S
unzip -ojq ripgrep-16.0.0-x86_64-pc-windows-msvc.zip '*/rg.exe'
unzip -ojq fd-v10.5.2-x86_64-pc-windows-msvc.zip '*/fd.exe'
