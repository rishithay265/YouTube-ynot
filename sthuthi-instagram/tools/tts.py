"""Local voice-over with Kokoro (Apache-2.0, runs offline on CPU).
python tts.py <voice> <speed> <out.wav> "<text>"   (lang en-us; 'Sthuthi' is respelled for the phonemiser)"""
import sys, re, soundfile as sf
from kokoro_onnx import Kokoro
M = '/tmp/claude-0/-home-user-youtube-ynot/2b52d133-6b6f-5eb9-9583-e79db7442b57/scratchpad/kokoro'
voice, speed, out, text = sys.argv[1], float(sys.argv[2]), sys.argv[3], sys.argv[4]
text = re.sub(r'\bSthuthi\b', 'Stoothee', text)
k = Kokoro(f'{M}/kokoro-v1.0.onnx', f'{M}/voices-v1.0.bin')
lang = 'en-gb' if voice.startswith('b') else 'en-us'
a, sr = k.create(text, voice=voice, speed=speed, lang=lang)
sf.write(out, a, sr); print(out, round(len(a) / sr, 2), 's')
