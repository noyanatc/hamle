#!/bin/sh
# üç ara videoyu sırayla işler (kaldığı kareden devam eder)
cd "$(dirname "$0")"
B=../blender/blender-4.5.17-windows-x64/blender.exe
for c in malazgirt ayncalut fragman; do
  "$B" -b --factory-startup --python-exit-code 1 --python sahne.py -- $c 0 -1 24 100 png 1 2>&1 | grep --line-buffered "hamle\|Error\|error" >> "render_$c.log"
done
echo TAMAM >> render_bitti.log
