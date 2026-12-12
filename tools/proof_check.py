#!/usr/bin/env python3
"""Fail when work marked done has no proof report.

A done marker is a line in a tracked Markdown file with DONE, ~~strikethrough~~,
a checked box "- [x]", or "(step N)". Text inside `backticks` is ignored. The
marker's bullet (with its indented continuation lines) must contain
"proof: <path>" naming a proof report (see proofs/TEMPLATE.md) that exists and
passes the checks below. Evidence must be local files in this repo; links do
not count, and at least one claim must be PASS.

Usage: python3 tools/proof_check.py [--root DIR]
Exit 0: every done marker has valid proof. Exit 1: problems are listed.
"""
import argparse
import re
import subprocess
import sys
from pathlib import Path

MARKERS = [
    ("DONE", re.compile(r"\bDONE\b")),
    ("strikethrough", re.compile(r"~~[^~]+~~")),
    ("checked box", re.compile(r"^\s*[-*]\s+\[[xX]\]")),
    ("step", re.compile(r"\(steps?\s+\d+", re.I)),
]
PROOF = re.compile(r"\bproof:\s*`?([^\s`)]+)`?", re.I)
SKIP = ("node_modules/", "reference/", "proofs/", ".claude/skills/")
STATUSES = {"PASS", "FAIL", "NOT_RUN"}
SECTIONS = ("## Claims", "## Skipped", "## Mocks and stand-ins")


def git(root, *args):
    return subprocess.run(["git", "-C", str(root), *args], capture_output=True, text=True)


def markdown_files(root):
    return [p for p in git(root, "ls-files", "*.md").stdout.split() if not p.startswith(SKIP)]


def blocks(lines):
    """Yield (line_no, block_lines): a list item plus its deeper-indented lines, or one line."""
    i, fence = 0, False
    while i < len(lines):
        line = lines[i]
        if line.strip().startswith("```"):
            fence = not fence
            i += 1
            continue
        if fence or not line.strip():
            i += 1
            continue
        start, indent = i, len(line) - len(line.lstrip())
        i += 1
        if re.match(r"\s*([-*]|\d+\.)\s", line):
            while (i < len(lines) and lines[i].strip() and not lines[i].strip().startswith("```")
                   and len(lines[i]) - len(lines[i].lstrip()) > indent):
                i += 1
        yield start + 1, lines[start:i]


def markers_in(block):
    found = []
    for line in block:
        bare = re.sub(r"`[^`]*`", "", line)
        found += [name for name, rx in MARKERS if rx.search(bare) and name not in found]
    return found


def section(text, title):
    m = re.search(rf"^{re.escape(title)}\s*$(.*?)(?=^## |\Z)", text, re.M | re.S)
    return m.group(1) if m else ""


def claim_rows(text):
    rows = []
    for line in section(text, "## Claims").splitlines():
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) < 5 or set(cells[0]) <= set("-: ") or cells[0] == "#":
            continue
        rows.append(cells[:5])
    return rows


def check_report(root, rel, text):
    errs = []
    for s in SECTIONS:
        if s not in text:
            errs.append(f"missing section '{s}'")
    m = re.search(r"^Commit:\s*([0-9a-f]{7,40})\b", text, re.M)
    if not m:
        errs.append("no 'Commit: <sha>' line")
    elif git(root, "cat-file", "-e", m.group(1) + "^{commit}").returncode != 0:
        errs.append(f"commit {m.group(1)} is not in this repo")
    rows = claim_rows(text)
    if not rows:
        errs.append("Claims table has no rows")
    elif not any(r[2] == "PASS" for r in rows):
        errs.append("no claim is PASS, so nothing was proven")
    for n, claim, status, evidence, notes in rows:
        tag = f"claim {n} ({claim[:40]})"
        if status not in STATUSES:
            errs.append(f"{tag}: status '{status}' is not PASS, FAIL or NOT_RUN")
        elif status == "FAIL":
            errs.append(f"{tag}: FAIL, so the work is not done")
        elif status == "NOT_RUN" and not notes:
            errs.append(f"{tag}: NOT_RUN with no reason in Notes")
        elif status == "PASS":
            items = [e.strip() for e in evidence.split(",") if e.strip()]
            if not items:
                errs.append(f"{tag}: PASS with no evidence")
            for e in items:
                if re.match(r"[a-z]+://", e):
                    errs.append(f"{tag}: evidence {e} is a link; save it as a file in the repo")
                elif not (root / e).exists():
                    errs.append(f"{tag}: evidence {e} does not exist")
    if SECTIONS[2] in text and not section(text, SECTIONS[2]).strip():
        errs.append("'Mocks and stand-ins' is empty (write 'None' if none)")
    return [f"{rel}: {e}" for e in errs]


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--root", default=".")
    root = Path(ap.parse_args().root).resolve()
    errors, done, cache = [], 0, {}
    for rel in markdown_files(root):
        lines = (root / rel).read_text(encoding="utf-8").splitlines()
        for line_no, block in blocks(lines):
            found = markers_in(block)
            if not found:
                continue
            done += 1
            where = f"{rel}:{line_no} [{', '.join(found)}] {block[0].strip()[:60]}"
            proofs = [m.group(1) for line in block for m in PROOF.finditer(line)]
            if not proofs:
                errors.append(f"{where}\n    marked done with no 'proof: <path>'")
                continue
            for p in proofs:
                if p not in cache:
                    f = root / p
                    cache[p] = (check_report(root, p, f.read_text(encoding="utf-8")) if f.is_file()
                                else [f"{p}: proof report does not exist"])
                errors += [f"{where}\n    {e}" for e in cache[p]]
    for e in errors:
        print("FAIL", e)
    bad = len({e.split("\n")[0] for e in errors})
    print(f"\n{done} done marker(s), {done - bad} with valid proof, {bad} without.")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
