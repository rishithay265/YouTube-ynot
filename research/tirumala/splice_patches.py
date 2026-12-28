#!/usr/bin/env python3
"""Splice re-rendered stretches into the 30-second chunks of the Tirumala film.

  [SPLICE_SHARD=k/n] python3 research/tirumala/splice_patches.py [--wait] [--swap]

Reads out/tirumala/patches/list.txt ("first last" frame numbers, one patch per line) and the patch files
out/tirumala/patches/pFFFFF_LLLLL.mp4 written by render_patches.sh. For every chunk that contains patched
frames it writes out/tirumala/chunks_new/cNNN.mp4: old frames from out/tirumala/chunks/cNNN.mp4, new frames
from the patches, encoded once more with the same settings as the chunks (x264, crf 15, full range).
--wait   keep going until every patch exists (use while render_patches.sh is still running)
--swap   after all chunks are built: move the old ones to out/tirumala/chunks_v1/ and the new ones into place
"""
import json, os, subprocess, sys, time

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
os.chdir(ROOT)
CH = 900
TOTAL = json.load(open('src/episodes/tirumala/timeline/meta.json'))['len']
P, OLD, NEW, V1 = 'out/tirumala/patches', 'out/tirumala/chunks', 'out/tirumala/chunks_new', 'out/tirumala/chunks_v1'
os.makedirs(NEW, exist_ok=True)


def frames(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=nb_frames', '-of', 'csv=p=0', path], capture_output=True, text=True)
    d = ''.join(c for c in r.stdout if c.isdigit())
    return int(d) if d else -1


patches = [tuple(map(int, l.split())) for l in open(f'{P}/list.txt') if l.strip()]
pfile = lambda a, b: f'{P}/p{a:05d}_{b:05d}.mp4'
chunks = sorted({c for a, b in patches for c in range(a // CH, b // CH + 1)})
# SPLICE_SHARD=k/n: this process builds only every n-th chunk (to run n copies side by side); --swap needs the full list
SH_K, SH_N = (int(x) for x in os.environ.get('SPLICE_SHARD', '0/1').split('/'))
mine = [c for i, c in enumerate(chunks) if i % SH_N == SH_K]


def plan(c):
    """[(file, firstFrameInFile, lastFrameInFile)] covering chunk c in order."""
    f0, f1 = c * CH, min(c * CH + CH - 1, TOTAL - 1)
    segs, f = [], f0
    while f <= f1:
        hit = next(((a, b) for a, b in patches if a <= f <= b), None)
        if hit:
            e = min(hit[1], f1); segs.append((pfile(*hit), f - hit[0], e - hit[0]))
        else:
            nxt = min([a for a, b in patches if a > f] + [f1 + 1]); e = min(nxt - 1, f1)
            segs.append((f'{OLD}/c{c:03d}.mp4', f - f0, e - f0))
        f = e + 1
    return segs, f1 - f0 + 1


def ready(c):
    return all(os.path.exists(s[0]) for s in plan(c)[0])


def build(c):
    segs, want = plan(c)
    out = f'{NEW}/c{c:03d}.mp4'
    if os.path.exists(out) and frames(out) == want: return True
    cmd = ['ffmpeg', '-v', 'error', '-y']
    for s in segs: cmd += ['-i', s[0]]
    fc = ''.join(f'[{i}:v]trim=start_frame={a}:end_frame={b + 1},setpts=PTS-STARTPTS[s{i}];' for i, (_, a, b) in enumerate(segs))
    fc += ''.join(f'[s{i}]' for i in range(len(segs))) + f'concat=n={len(segs)}:v=1:a=0,fps=30[v]'
    cmd += ['-filter_complex', fc, '-map', '[v]', '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-pix_fmt', 'yuvj420p',
            '-color_range', 'pc', '-colorspace', 'bt470bg', '-threads', os.environ.get('SPLICE_THREADS', '3'), '-video_track_timescale', '90000', '-movflags', '+faststart', out + '.part.mp4']
    r = subprocess.run(cmd, capture_output=True, text=True)
    have = frames(out + '.part.mp4')
    if r.returncode != 0 or have != want:
        print(f'FAILED c{c:03d}: have {have} want {want} {r.stderr[-400:]}', flush=True); return False
    os.replace(out + '.part.mp4', out)
    print(f'spliced c{c:03d}: ' + ' + '.join(f"{'new' if s[0].startswith(P) else 'old'} {s[2] - s[1] + 1}" for s in segs), flush=True)
    return True


def main():
    wait, swap = '--wait' in sys.argv, '--swap' in sys.argv
    done, failed = set(), set()
    while True:
        for c in mine:
            if c in done or c in failed: continue
            if ready(c): (done if build(c) else failed).add(c)
        if len(done) + len(failed) == len(mine) or not wait: break
        time.sleep(20)
    print(f'{len(done)} of {len(mine)} chunks spliced, {len(failed)} failed, {len(mine) - len(done) - len(failed)} waiting for patches', flush=True)
    if swap and SH_N == 1 and len(done) == len(chunks):
        os.makedirs(V1, exist_ok=True)
        for c in chunks:
            n = f'c{c:03d}.mp4'
            if not os.path.exists(f'{V1}/{n}'): os.replace(f'{OLD}/{n}', f'{V1}/{n}')
            os.replace(f'{NEW}/{n}', f'{OLD}/{n}')
        print('swapped: old chunks are in', V1, flush=True)


main()
