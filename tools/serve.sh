#!/bin/sh
# Serves this project at http://127.0.0.1:8765/ so Tampermonkey can install
# http://127.0.0.1:8765/scaffold/game-helper.user.js (it offers installation for *.user.js URLs)
# and so an agent can load the script into the page with a script tag for testing.
cd "$(dirname "$0")/.." && exec python3 -m http.server 8765 --bind 127.0.0.1
