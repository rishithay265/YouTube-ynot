#!/usr/bin/env bash
# Re-runs every verification script and records the output in results.txt.
set -euo pipefail
cd "$(dirname "$0")"
{
  echo "Vastu-purusa-mandala paper -- verification log"
  echo "python: $(python3 --version 2>&1); numpy $(python3 -c 'import numpy;print(numpy.__version__)'); matplotlib $(python3 -c 'import matplotlib;print(matplotlib.__version__)')"
  for s in schemes.py gridtypes.py marma.py temple.py apartment.py iast2deva.py figures.py; do
    echo
    echo "################################################################"
    echo "# $s"
    echo "################################################################"
    python3 "$s"
  done
} 2>&1 | tee results.txt
