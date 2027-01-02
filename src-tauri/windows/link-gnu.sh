#!/bin/bash
# Link Windows GNU binaries, then drop HIGHLOW relocations that corrupt
# [reg+disp32] instructions when Windows relocates the image.
set -euo pipefail
out=""
prev=""
for arg in "$@"; do
  if [[ "$prev" == "-o" ]]; then
    out="$arg"
  elif [[ "$arg" == -o?* ]]; then
    out="${arg#-o}"
  fi
  prev="$arg"
done
x86_64-w64-mingw32-gcc "$@"
if [[ -n "$out" && -f "$out" ]]; then
  python3 "$(dirname "$0")/scrub-gnu-relocs.py" "$out"
fi
