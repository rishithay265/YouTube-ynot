"""Animate keyframes with Wan 2.2 image-to-video through Hugging Face Inference Providers (billed to the HF account).
The HF token is injected by the environment's network proxy; the placeholder key below is replaced in flight."""
import io, os, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from huggingface_hub import InferenceClient
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, '..', 'public', 'sthuthi', 'clips')
STYLE = ' Smooth 2D flat vector cartoon animation, keep the exact character design, static camera, no camera shake, no text, no new characters.'
NEG = '3D render, photorealistic, text, letters, words, camera shake, extra limbs, extra characters, morphing face, distorted logo, flicker'
CLIPS = {
 'R02-intro': 'The mongoose looks up from his glowing laptop toward the camera, then points at the laptop screen, gentle confident smile.',
 'R03-key-1': 'The tall pile of grey alert cards trembles and several cards flutter down off the pile like paper; the mongoose raises an eyebrow, holding his magnifying glass.',
 'R03-key-2': 'The mongoose lifts the single glowing green card toward the camera and smiles calmly; the soft green spotlight glow pulses gently.',
 'R04-key-1': 'The green padlock check icon pulses with a soft glow; the mongoose taps the plate once and nods.',
 'R04-key-2': 'The mongoose swipes his hand and the holographic green network map lines light up node by node.',
 'R04-key-3': 'The mongoose points at the table and the four plan cards light up one after another along the arrows.',
 'R04-key-4': 'The four small mongooses type on their laptops, the screens flicker green, and one amber dot pulses on one laptop.',
 'R04-key-5': 'The circular re-test arrow spins once, the pull-request icon glows, and the mongoose gives a confident thumbs up.',
 'R05-key-a': 'The single green square on the calendar wall glows brighter; the mongoose looks up at the wall, thoughtful, hand on chin.',
 'R05-key-b': 'More squares on the calendar wall light up green one by one; the mongoose smiles and gives a thumbs up.',
 'R06-outro': 'The circular green re-test arrow spins once and the check mark pops; the mongoose nods and gives a thumbs up.',
 'R07-key': 'The cursor blinks in the search bar, the crack in the database icon glows amber and pulses, the mongoose looks up from his laptop at the search bar.',
 'R08-key-1': 'The long spreadsheet keeps unrolling down from the laptop to the floor; the mongoose blinks, slightly alarmed but composed.',
 'R08-key-2': 'The mongoose holds the rolled-up sheet and gives a thumbs up, the green band glows softly, calm and satisfied.',
 'R09-key': 'The alert triangles in the grey top half flicker and fade away; the green shield in the bottom half glows brighter; the mongoose points down at it.',
}
def run(name):
    dst = os.path.join(OUT, name + '.mp4')
    if os.path.exists(dst): return name, 'exists'
    im = Image.open(os.path.join(ROOT, 'gen', 'img', name + '.png')).convert('RGB').resize((720, 1280), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, 'JPEG', quality=93)
    c = InferenceClient(provider='fal-ai', api_key='hf_placeholder_replaced_by_proxy')
    t = time.time()
    v = c.image_to_video(b.getvalue(), model='Wan-AI/Wan2.2-I2V-A14B', prompt=CLIPS[name] + STYLE, negative_prompt=NEG)
    raw = dst.replace('.mp4', '.raw.mp4'); open(raw, 'wb').write(v)
    # upscale to 1080x1920 (lanczos + light sharpen), 30 fps, high quality
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-vf', 'scale=1080:1920:flags=lanczos,unsharp=5:5:0.6,fps=30',
                    '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-an', dst], check=True)
    os.remove(raw)
    return name, f'{time.time() - t:.0f}s'
names = sys.argv[1:] or list(CLIPS)
with ThreadPoolExecutor(3) as ex:
    for f in [ex.submit(run, n) for n in names]:
        try: print(*f.result(), flush=True)
        except Exception as e: print('FAIL', repr(e)[:300], flush=True)
