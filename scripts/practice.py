"""Build the student-side practice layer against versioned Full UIDs."""

import argparse, collections, gzip, hashlib, json, re, zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
p = argparse.ArgumentParser()
p.add_argument("source", type=Path)
src = p.parse_args().source
fields = {
    "whole": [],
    "hinted": ["candidate_lemmas"],
    "continuation": ["header_with_by", "verified_prefix_body", "tactic_state"],
    "bridge": ["header_with_by", "verified_prefix_body", "tactic_state"],
    "repair": ["faulty_lean_code", "compiler_diagnostics", "error_category"],
}
ids = {}
for part in json.loads((root / "full/manifest.json").read_text())["archives"]:
    with zipfile.ZipFile(root / "data" / part["file"]) as z:
        for x in map(json.loads, z.open("graph.jsonl")):
            if "uid" in x:
                ids[x["uid"]] = (x["id"], x["name"])
counts = collections.Counter()
seen = set()
parents = set()
out = root / "practice/exercises.jsonl.gz"
with gzip.GzipFile(str(out), "wb", mtime=0) as dest:
    for x in map(json.loads, src.open()):
        n, name = ids[x["parent_uid"]]
        assert name == x["name"]
        kind = x["exercise_type"]
        eid = x["exercise_id"]
        assert eid not in seen
        seen.add(eid)
        parents.add(n)
        counts[kind] += 1
        row = dict(id=eid, node=n, kind=kind, **{k: x[k] for k in fields[kind]})
        s = json.dumps(row, ensure_ascii=False, separators=(",", ":"))
        s = re.sub(
            r'/(?:Users|home|content|tmp|root)/[^\s"\\:]*?/([^/\s"\\:]+\.lean)',
            r"\1",
            s,
        )
        if re.search(
            r"/Users/|/home/|/content/|/root/|/tmp/|gh[pousr]_[A-Za-z0-9]{32}|PRIVATE KEY",
            s,
        ):
            raise ValueError(eid)
        dest.write((s + "\n").encode())
meta = dict(
    exercises=len(seen),
    nodes=len(parents),
    types=counts,
    source_sha256=hashlib.sha256(src.read_bytes()).hexdigest(),
    sha256=hashlib.sha256(out.read_bytes()).hexdigest(),
)
print(meta)
(root / "practice/manifest.json").write_text(json.dumps(meta, indent=2) + "\n")
