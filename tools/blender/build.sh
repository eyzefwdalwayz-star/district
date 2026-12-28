#!/bin/bash
# builds weapon models: tools/blender/build.sh pistol smg ... (PY = a Python with the bpy package)
cd "$(dirname "$0")"; for n in "$@"; do ${PY:-python3} $n.py ../../assets/models/$n.glb 2>&1 | grep -v "^INFO\|^$\|Blender\|glTF\|INFO" ; done
