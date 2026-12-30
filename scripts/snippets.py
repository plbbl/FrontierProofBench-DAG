"""Export bounded declaration excerpts for local browsing, never teacher files."""

import json, zipfile, re, gzip, base64
from pathlib import Path

root = Path(__file__).resolve().parents[1]
snippets = {}
for a in json.loads((root / "full/manifest.json").read_text())["archives"]:
    with zipfile.ZipFile(root / "data" / a["file"]) as z:
        for x in map(json.loads, z.open("graph.jsonl")):
            spec = json.loads(z.read("tasks/" + x["id"] + ".json"))
            s = z.read("objects/" + spec["files"][spec["target"]]).decode().rstrip()
            assert s.endswith("by sorry")
            matches = list(
                re.finditer(
                    r"(?m)^[ \t]*(?:@\[[^\n]*?\]\s*)?(?:(?:private|protected|noncomputable|public|local) )*(?:theorem|lemma|instance|def|example|abbrev)\s",
                    s[-4096:],
                )
            )
            excerpt = s[-4096:][matches[-1].start() :] if matches else "…" + s[-650:]
            if len(excerpt) > 1500:
                excerpt = excerpt[:620] + "\n…\n" + excerpt[-690:]
            snippets[x["id"]] = excerpt
    print(a["file"], len(snippets), flush=True)
raw = json.dumps(snippets, ensure_ascii=False, separators=(",", ":")).encode()
(root / "explorer/statements.js").write_text(
    'window.statements="'
    + base64.b64encode(gzip.compress(raw, compresslevel=4, mtime=0)).decode()
    + '";\n'
)
