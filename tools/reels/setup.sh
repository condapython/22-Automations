#!/bin/bash
# One-time setup for the reel renderer (Linux or macOS). Installs Python deps and the
# Kokoro TTS model (from npm packages, since Hugging Face may be unreachable).
set -e
cd "$(dirname "$0")"
mkdir -p .cache
pip install --quiet --break-system-packages kokoro-onnx==0.6.1 soundfile opencv-python-headless numpy pillow scipy 2>/dev/null \
  || pip install --quiet kokoro-onnx==0.6.1 soundfile opencv-python-headless numpy pillow scipy
command -v ffmpeg >/dev/null || { echo "ffmpeg missing"; exit 1; }
if [ ! -f .cache/kokoro-q8.onnx ]; then
  (cd .cache && echo '{"name":"reel-tts","private":true}' > package.json && npm install --silent --ignore-scripts --no-audit --no-fund kokoro-q8-shards@1 kokoro-local-runtime@0.1)
  cat .cache/node_modules/kokoro-q8-shards/kokoro-q8.part{0..5}.bin > .cache/kokoro-q8.onnx
fi
echo "fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478  .cache/kokoro-q8.onnx" | sha256sum -c - 2>/dev/null \
  || echo "fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478  .cache/kokoro-q8.onnx" | shasum -a 256 -c -
if [ ! -f .cache/voices.npz ]; then
  python3 - <<'EOF'
import glob, os, numpy as np
vd = ".cache/node_modules/kokoro-local-runtime/voices"
np.savez(".cache/voices.npz", **{os.path.basename(p)[:-4]: np.fromfile(p, dtype=np.float32).reshape(510, 1, 256) for p in glob.glob(vd + "/*.bin")})
EOF
fi
echo "reel renderer ready"
