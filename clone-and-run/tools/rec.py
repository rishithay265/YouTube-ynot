#!/usr/bin/env python3
"""Terminal recorder that runs INSIDE the isolated sandbox.

usage: python3 rec.py NAME STEPS_FILE [START_DIR]
Each non-empty line of STEPS_FILE is one shell step. `cd DIR` steps change the
working dir for later steps. Lines starting with `#` become on-screen comments.
Writes /vercel/out/casts/NAME.json  ({steps:[{cmd,cwd,start,end,exit,lines:[[t,txt]]}]})
and a plain /vercel/out/casts/NAME.log for quick reading.
"""
import json, os, subprocess, sys, time

name, steps_file = sys.argv[1], sys.argv[2]
cwd = os.path.abspath(sys.argv[3]) if len(sys.argv) > 3 else os.getcwd()
os.makedirs("/vercel/out/casts", exist_ok=True)
cast = {"name": name, "steps": []}
log = open(f"/vercel/out/casts/{name}.log", "a")
t0 = time.time()
MAXL = 3000
for raw in open(steps_file):
    cmd = raw.rstrip("\n")
    if not cmd.strip():
        continue
    if cmd.startswith("#"):
        cast["steps"].append({"comment": cmd[1:].strip(), "start": round(time.time() - t0, 2)})
        continue
    if cmd.startswith("cd "):
        cwd = os.path.abspath(os.path.join(cwd, os.path.expanduser(cmd[3:].strip())))
        cast["steps"].append({"cmd": cmd, "cwd": cwd, "start": round(time.time() - t0, 2),
                              "end": round(time.time() - t0, 2), "exit": 0, "lines": []})
        continue
    st = {"cmd": cmd, "cwd": cwd, "start": round(time.time() - t0, 2), "lines": []}
    log.write(f"\n$ {cmd}\n"); log.flush()
    p = subprocess.Popen(["bash", "-lc", cmd], cwd=cwd, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                         stderr=subprocess.STDOUT, text=True, errors="replace",
                         env={**os.environ, "TERM": "xterm-256color", "COLUMNS": "100", "CI": "1"})
    n = 0
    for line in p.stdout:
        n += 1
        log.write(line); log.flush()
        if n <= MAXL:
            st["lines"].append([round(time.time() - t0, 2), line.rstrip("\n")])
    st["exit"] = p.wait()
    st["end"] = round(time.time() - t0, 2)
    st["truncated_lines"] = max(0, n - MAXL)
    cast["steps"].append(st)
    log.write(f"[exit {st['exit']} in {st['end']-st['start']:.1f}s]\n"); log.flush()
    json.dump(cast, open(f"/vercel/out/casts/{name}.json", "w"))
json.dump(cast, open(f"/vercel/out/casts/{name}.json", "w"))
