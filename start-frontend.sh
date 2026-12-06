#!/bin/sh
# Lance le frontend sur http://localhost:5500 (macOS et Linux)
cd "$(dirname "$0")/frontend" || exit 1
echo "Resto Campus : http://localhost:5500"
python3 -m http.server 5500
