#!/bin/bash
# Rebuilds figures: hacer.sh <sources> <textures> <work> <blender> <output> <figure>...
# Three figures at a time, one thread each. Settled cloth is kept in <work>/telas, so a second run is much faster.
# STEP=modelo or STEP=mover does only half of the work.
cd "$(dirname "$0")" || exit 1
export SRC=$1 PH=$2 W=$3 BL=$4 OUT=$5 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1; shift 5
PY=$(ls -d "$(dirname "$BL")"/4.*/python/bin/python3* | head -1); export PY; mkdir -p "$W" "$OUT"
one() {
  if [ "$STEP" != mover ]; then
    "$BL" -b -t 1 -P construir.py -- "$SRC/mh" "$PH" "$W" "$1" > "$W/$1.log" 2>&1
    grep -q '^\[.*\] done' "$W/$1.log" || { echo "$1: model failed"; grep -E 'Error|line ' "$W/$1.log"; return 1; }
  fi
  if [ "$STEP" != modelo ]; then
    "$PY" -I mover.py "$W" "$SRC/cmu" "$1" > "$W/$1.mov" 2>&1 || { echo "$1: movement failed"; tail -4 "$W/$1.mov"; return 1; }
    "$PY" -I armar.py "$W" "$1" "$OUT"
  fi
}
export -f one; printf '%s\n' "$@" | xargs -P 3 -I{} bash -c 'one {}'
