"""Extend a frozen 19-pack draft without rewriting its archives."""

import json, zipfile, graphlib
from compact import root, compact, digest

m = json.loads((root / "history/full-v1-draft/manifest.json").read_text())
name = "F387-Monodromy-EllipticRH.zip"
p = root / "data" / name
with zipfile.ZipFile(p) as z:
    count = sum(1 for _ in z.open("graph.jsonl"))
assert count == 55980
a = compact(dict(file=name, nodes=count))
m["archives"].append(a)
graph = {}
keys = set()
for part in m["archives"]:
    path = root / "data" / part["file"]
    assert digest(path) == part["sha256"]
    with zipfile.ZipFile(path) as z:
        for x in map(json.loads, z.open("graph.jsonl")):
            assert x["id"] not in graph
            graph[x["id"]] = x["parents"]
            keys.add((x["repo"], x["module"], x["name"]))
depth = {}
for n in graphlib.TopologicalSorter(graph).static_order():
    depth[n] = 1 + max((depth[i] for i in graph[n]), default=0)
m.update(
    nodes=len(graph),
    edges=sum(map(len, graph.values())),
    declarations=len(keys),
    depth=max(depth.values()),
)
print({k: v for k, v in m.items() if k != "archives"})
(root / "full/manifest.json").write_text(json.dumps(m, indent=2) + "\n")
with (root / "full/SHA256SUMS").open("w") as f:
    for a in m["archives"]:
        print(
            a.get("compressed_sha256", a["sha256"]),
            a.get("transport", a["file"]),
            sep="  ",
            file=f,
        )
