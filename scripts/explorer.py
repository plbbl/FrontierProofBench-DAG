"""Compile the entire indexed graph for offline browsing, without proof bodies."""

from pathlib import Path
import base64, csv, gzip, json, zipfile, collections, graphlib

root = Path(__file__).resolve().parents[1]
manifest = json.loads((root / "full/manifest.json").read_text())
assert manifest["nodes"] > 0
nodes = {}
for a in manifest["archives"]:
    with zipfile.ZipFile(root / "data" / a["file"]) as z:
        for r in map(json.loads, z.open("graph.jsonl")):
            nodes[r["id"]] = r
order = list(
    graphlib.TopologicalSorter(
        {k: x["parents"] for k, x in nodes.items()}
    ).static_order()
)
ids = {n: i for i, n in enumerate(order)}
tracks = {}
data = []
ex = collections.defaultdict(list)
for x in map(json.loads, gzip.open(root / "practice/exercises.jsonl.gz")):
    ex[x["node"]].append(x["id"])
assert ex.keys() <= ids.keys()
for k in order:
    r = nodes[k]
    parents = [ids[x] for x in r["parents"]]
    depth = 1 + max((data[i][3] for i in parents), default=0)
    t = tracks.setdefault((r["repo"], r["revision"], r["track"]), len(tracks))
    data.append([k, r["name"], parents, depth, t, ex.get(k, [])])
goals = []
reach = collections.Counter()
for x in csv.DictReader((root / "full/targets.csv").open()):
    g = ids[x["id"]]
    seen = set()
    stack = [g]
    while stack:
        i = stack.pop()
        if i not in seen:
            seen.add(i)
            stack.extend(data[i][2])
    assert len(seen) == int(x["closure"])
    reach.update(seen)
    goals.append([g, x["group"], len(seen)])
assert len(reach) == len(data) == manifest["nodes"]
assert sum(len(x[2]) for x in data) == manifest["edges"]
assert max(x[3] for x in data) == manifest["depth"]
print(
    "shared",
    sum(v > 1 for v in reach.values()),
    max(reach.values()),
    "goals",
    len(goals),
    flush=True,
)
raw = json.dumps(
    [data, goals, list(tracks)], ensure_ascii=False, separators=(",", ":")
).encode()
(root / "explorer/graph.js").write_text(
    'window.fpb="'
    + base64.b64encode(gzip.compress(raw, compresslevel=5, mtime=0)).decode()
    + '";\n'
)
