#!/usr/bin/env python3
"""One pass of the VALORANT room: pull new matches, rewrite the plain-text
export, commit the room's data files on main and push those commits, the way
the CS room's sync does. val-session.pyw runs this every 30 minutes while
VALORANT is open and once more when it closes. Each step runs in its own
process.

It used to commit and never push. That left an unpushed VALORANT commit on
main after every session, and the CS sync refuses to push while anything
outside its own data is waiting — so one VALORANT session switched off the
CS auto-publish until Ric pushed by hand (bug sweep B6-4). Ric, 2026-10-29:
"VAL pushes like CS". `"push": false` in val-account.json turns it off.
If the rebase onto GitHub fails only over llm/, which it rebuilds anyway, it
rebuilds llm/ on GitHub's main instead (rebuild_on_github, 2026-12-29)."""

import json
import os
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
PY = sys.executable
DATA = ["projects/val/val-data.js", "projects/val/matches", "projects/val/llm", "projects/val/maps"]
# rewritten whole from the data by export-llm.py on every sync (rebuild_on_github)
GENERATED = ["projects/val/llm"]
QUIET = {"creationflags": 0x08000000} if sys.platform == "win32" else {}


def step(*args):
    r = subprocess.run([PY, *args], cwd=REPO, capture_output=True, text=True, encoding="utf-8",
                       errors="replace", timeout=1800, env={**os.environ, "PYTHONIOENCODING": "utf-8"}, **QUIET)
    print((r.stdout + r.stderr).strip())


def git(*args):
    return subprocess.run(["git", *args], cwd=REPO, capture_output=True, text=True, **QUIET)


def commit():
    try:
        acct = json.loads((HERE / "val-account.json").read_text(encoding="utf-8"))
    except (FileNotFoundError, ValueError):
        acct = {}
    if not acct.get("commit", True) or os.environ.get("VAL_NO_COMMIT"):
        return
    if git("rev-parse", "--abbrev-ref", "HEAD").stdout.strip() != "main":
        print("commit: not on main — left uncommitted")
        return
    if any((REPO / ".git" / f).exists() for f in ("MERGE_HEAD", "rebase-merge", "rebase-apply", "CHERRY_PICK_HEAD")):
        print("commit: a merge/rebase is in progress — left uncommitted")
        return
    paths = [p for p in DATA if (REPO / p).exists()]
    if not paths or not git("status", "--porcelain", "--", *paths).stdout.strip():
        return
    git("add", "--", *paths)
    r = git("commit", "-m", "VAL: sync matches", "--only", "--", *paths)
    print("commit: " + (r.stdout.splitlines()[0] if r.returncode == 0 else r.stderr.strip()))


def rebuild_on_github():
    """When the match commits won't rebase, start again from GitHub's main.

    llm/ is rewritten whole by export-llm.py on every sync, so a change to that
    script pushed from elsewhere conflicts with every local sync commit, and the
    sync would give up on every run. The CS sync did exactly that for five days
    in December 2026 (projects/cs/sync.py, fixed 2026-12-29); this is the same
    fix. If GitHub left the real data (val-data.js, matches/, maps/) alone, move
    main to GitHub's, put our data back and rebuild llm/ with GitHub's script.
    `reset --keep` refuses rather than touch a file Ric is editing, and the old
    commits stay in the reflog. Returns False to leave it all for Ric."""
    source = [p for p in DATA if p not in GENERATED]
    if git("diff", "--name-only", "HEAD...origin/main", "--", *source).stdout.strip():
        return False                    # a real data change upstream: a person should look
    old = git("rev-parse", "HEAD").stdout.strip()
    if git("reset", "-q", "--keep", "origin/main").returncode:
        return False
    # only paths the old commit has: one pathspec that matches nothing makes restore do nothing
    kept = [p for p in source if git("ls-tree", "--name-only", old, "--", p).stdout.strip()]
    if kept and git("restore", f"--source={old}", "--staged", "--worktree", "--", *kept).returncode:
        git("reset", "-q", "--keep", old)   # put it back as it was
        return False
    print("push: GitHub rewrote llm/ — rebuilding it on top of its main")
    step(str(HERE / "export-llm.py"))
    commit()
    return True


def publish():
    """Push the sync's own commits, and only those: if anything else is waiting
    to go out — another room's data, Ric's own work, a merge — leave the lot
    alone and say so. The same rules as projects/cs/sync.py's publish()."""
    try:
        acct = json.loads((HERE / "val-account.json").read_text(encoding="utf-8"))
    except (FileNotFoundError, ValueError):
        acct = {}
    if not acct.get("push", True) or not acct.get("commit", True) or os.environ.get("VAL_NO_COMMIT"):
        return
    if git("rev-parse", "--abbrev-ref", "HEAD").stdout.strip() != "main":
        return
    if git("fetch", "-q", "origin", "main").returncode:
        print("push: couldn't reach GitHub — will try again next sync")
        return
    ahead = git("rev-list", "origin/main..HEAD").stdout.split()
    if not ahead:
        return
    def ours(f):
        return any(f == p or f.startswith(p.rstrip("/") + "/") for p in DATA)
    for c in ahead:
        if len(git("rev-list", "--parents", "-n", "1", c).stdout.split()) > 2:
            print("push: a merge commit is on this branch — not pushing; push it yourself when it's ready")
            return
        files = git("diff-tree", "--no-commit-id", "--name-only", "-r", c).stdout.split()
        if not files or any(not ours(f) for f in files):
            print("push: other unpushed work is on this branch — not pushing; push it yourself when it's ready")
            return
    if git("rev-list", "HEAD..origin/main").stdout.strip():
        theirs = set(git("diff", "--name-only", "HEAD...origin/main").stdout.split())
        dirty = {line[3:].strip().strip('"').split(" -> ")[-1]
                 for line in git("status", "--porcelain").stdout.splitlines()}
        if theirs & dirty:
            print("push: GitHub changed files you're editing — not pushing; pull yourself when it's safe")
            return
        r = git("pull", "--rebase", "--autostash", "-q", "origin", "main")
        if r.returncode:
            git("rebase", "--abort")
            if not rebuild_on_github():
                print("push: couldn't line up with GitHub — left for you")
                return
    ahead = git("rev-list", "origin/main..HEAD").stdout.split()
    if not ahead:
        return
    r = git("push", "-q", "origin", "main")
    print(f"push: {len(ahead)} commit(s) published" if r.returncode == 0 else "push: " + r.stderr.strip())


if __name__ == "__main__":
    step(str(HERE / "pull-val.py"))
    step(str(HERE / "export-llm.py"))
    commit()
    publish()
