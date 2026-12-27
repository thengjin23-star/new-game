#!/bin/bash
# What the picture tools need and the repository does not hold: a Python of their own (env/) and three models (models/).
# Run it in art-src/tools/. About 260 MB; nothing of it is part of the game.
set -e
cd "$(dirname "$0")"
[ -d env ] || python3 -m venv env
./env/bin/pip install -q -r requirements.txt
mkdir -p models
get() { [ -f "models/$1" ] || curl -sSL -o "models/$1" "$2"; echo "$3  models/$1" | sha256sum -c -; }
# figures off their paper (isnet, trained on drawn people)
get isnet-anime.onnx https://github.com/danielgatis/rembg/releases/download/v0.0.0/isnet-anime.onnx f15622d853e8260172812b657053460e20806f04b9e05147d49af7bed31a6e99
# where the eyes, brows and mouth are (mediapipe; on a bare Linux it also wants: apt-get install libegl1 libgles2)
get face_landmarker.task https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task 64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff
# the enlarger (Real-ESRGAN, for drawings), made into an ONNX file by mkesr.py
get esrgan_anime6b.pth https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.2.4/RealESRGAN_x4plus_anime_6B.pth f872d837d3c90ed2e05227bed711af5671a6fd1c9f7d7e91c911a61f155e99da
[ -f models/esr.onnx ] || ./env/bin/python mkesr.py
echo ready
