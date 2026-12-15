#!/usr/bin/env python3
"""Fetch trending repos and vet them for red flags.

Sources (no scraping of github.com, which the session proxy blocks):
  1. trendshift.io daily list (JSON-LD ItemList in the page)
  2. GitHub search API via `gh api` (repo:owner/name) for live stats

Usage: python3 fetch_trending.py [--out FILE] [--limit N] [--theme ai|all]
Writes a JSON list sorted by score, each with metadata + red flags.
"""
import argparse, datetime as dt, json, re, subprocess, sys, urllib.request

AI_WORDS = re.compile(r"\b(ai|llm|agent|agents|mcp|gpt|claude|gemini|model|models|rag|"
                      r"diffusion|voice|speech|vision|ml|inference|prompt|codex|copilot|"
                      r"embedding|transformer|chatbot|skills?)\b", re.I)
NSFW = re.compile(r"hentai|porn|nsfw|xxx|onlyfans", re.I)
RISKY = re.compile(r"crack|keygen|cheat|aimbot|stealer|rat\b|botnet|ddos|bypass|"
                   r"jailbreak|spoof|free[- ]?premium|unlock(er)?|grabber|injector", re.I)


def trendshift():
    req = urllib.request.Request("https://trendshift.io/", headers={"User-Agent": "clone-and-run/1.0"})
    html = urllib.request.urlopen(req, timeout=30).read().decode("utf-8", "replace")
    out = []
    for block in re.findall(r'<script type="application/ld\+json">(.*?)</script>', html, re.S):
        try:
            data = json.loads(block)
        except Exception:
            continue
        items = data.get("itemListElement") if isinstance(data, dict) else None
        for it in items or []:
            s = it.get("item", {})
            url = s.get("codeRepository", "")
            m = re.match(r"https://github.com/([^/]+/[^/]+)", url)
            if m:
                out.append({"full_name": m.group(1), "rank": it.get("position"),
                            "ts_description": s.get("description", ""),
                            "ts_keywords": s.get("keywords", [])})
    seen, uniq = set(), []
    for r in out:
        if r["full_name"].lower() not in seen:
            seen.add(r["full_name"].lower()); uniq.append(r)
    return uniq


def gh_meta(full):
    q = f"search/repositories?q=repo:{full}"
    p = subprocess.run(["gh", "api", q], capture_output=True, text=True, timeout=60)
    if p.returncode:
        return None
    items = json.loads(p.stdout).get("items", [])
    return items[0] if items else None


def vet(r, m):
    flags, now = [], dt.datetime.now(dt.timezone.utc)
    text = f"{r['full_name']} {r.get('ts_description','')} {(m or {}).get('description') or ''}"
    if NSFW.search(text): flags.append("BLOCK: adult content")
    if RISKY.search(text): flags.append("BLOCK: cheat/crack/malware-adjacent wording")
    if not m:
        flags.append("BLOCK: not found via search (removed/private?)"); return flags
    if m.get("archived"): flags.append("archived")
    if m.get("fork"): flags.append("is a fork")
    if not m.get("license"): flags.append("no license")
    created = dt.datetime.fromisoformat(m["created_at"].replace("Z", "+00:00"))
    age = max((now - created).days, 1)
    stars, forks = m["stargazers_count"], m["forks_count"]
    if stars > 2000 and age < 3: flags.append(f"star spike: {stars} stars in {age}d (check for bought stars)")
    if stars > 1000 and forks < stars / 200: flags.append("very low fork ratio (possible star inflation)")
    if m.get("size", 0) > 500_000: flags.append(f"large repo {m['size']//1024} MB")
    if not (m.get("description") or "").strip(): flags.append("no description")
    return flags


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="candidates.json")
    ap.add_argument("--limit", type=int, default=30)
    ap.add_argument("--theme", default="all", choices=["all", "ai"])
    a = ap.parse_args()
    rows = trendshift()[: a.limit]
    res = []
    for r in rows:
        m = gh_meta(r["full_name"])
        flags = vet(r, m)
        d = {**r, "flags": flags, "blocked": any(f.startswith("BLOCK") for f in flags)}
        if m:
            d.update(stars=m["stargazers_count"], forks=m["forks_count"], language=m.get("language"),
                     license=(m.get("license") or {}).get("spdx_id"), topics=m.get("topics", []),
                     description=m.get("description") or r["ts_description"],
                     created_at=m["created_at"], pushed_at=m["pushed_at"], size_kb=m.get("size"),
                     homepage=m.get("homepage"), html_url=m["html_url"], default_branch=m.get("default_branch"))
        text = f"{d.get('description','')} {' '.join(d.get('topics', []))} {' '.join(r['ts_keywords'])}"
        d["is_ai"] = bool(AI_WORDS.search(text))
        res.append(d)
        print(f"{'X' if d['blocked'] else ('AI' if d['is_ai'] else '  '):>2} #{r['rank']:<3} {r['full_name']:<45} "
              f"{d.get('stars','?'):>6}★ {d.get('language') or '-':<11} {'; '.join(flags)}", file=sys.stderr)
    if a.theme == "ai":
        res = [d for d in res if d["is_ai"]]
    json.dump(res, open(a.out, "w"), indent=1, ensure_ascii=False)
    print(f"wrote {len(res)} -> {a.out}", file=sys.stderr)


if __name__ == "__main__":
    main()
