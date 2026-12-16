# Clone and Run: episode pipeline

Every number on screen must come from a real run. Untrusted repo code only ever runs inside
disposable Vercel Sandboxes (project `clone-and-run-lab`), never on this machine.

1. **Pick repos**: `python3 clone-and-run/tools/fetch_trending.py` writes `clone-and-run/work/candidates.json`
   (trendshift + GitHub search, with red-flag vetting). Skip anything adult, cheat/crack/malware, jailbreak,
   offensive-security tooling, paid-key-only, or desktop-only.
2. **Run each repo in a fresh sandbox** (Vercel MCP: `create_sandboxes_v4`, then `run_session_command`).
   Fetch `tools/rec.py` from raw.githubusercontent.com, write a steps file (`# comment` lines become on-screen
   notes) and run `python3 rec.py NAME steps.txt`. It writes `/vercel/out/casts/NAME.json`.
   Follow the README word for word; keep failures and fixes on camera. Test one headline claim per repo.
3. **Download outputs** with a read-only `python3 -m http.server 3000 --directory /vercel/out` on the sandbox
   port, into `public/clonerun/<ID>/{casts,media}` (gitignored). Stop every sandbox when done.
4. **Script**: `clone-and-run/episodes/<ID>.json`. Segment types: cold, title, card, repo, term, media, claim,
   verdict, board, end. Each sentence in `vo` is voiced separately, so subtitles are exact.
5. **Build audio and timeline**: `kvenv/bin/python clone-and-run/tools/build_episode.py clone-and-run/episodes/<ID>.json`
   (Kokoro voice, original music bed, -14 LUFS). Writes `mix.wav`, `timeline.json`, `<ID>.srt`, `chapters.txt`.
6. **Check stills** of every segment type, then **render**: `CHROME=... clone-and-run/tools/render_episode.sh <ID>`
   (CRF 16, resumable chunks, AAC 320k).
7. **Thumbnail** (no dates or schedules on any asset) and `<ID>-description.md` with chapters, repo links,
   "Not affiliated with GitHub" and "read code before you run it".
