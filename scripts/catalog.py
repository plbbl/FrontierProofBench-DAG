"""Build the offline atlas from pinned inputs. --bench SHA explicitly refreshes results."""

import argparse, base64, csv, collections, gzip, hashlib, json, re, subprocess, zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
cli = argparse.ArgumentParser()
cli.add_argument("--bench", help="Full commit of the public Bench-50 snapshot")
args = cli.parse_args()
src = root / "catalog/benchmark.json"
if args.bench:
    assert re.fullmatch("[0-9a-f]{40}", args.bench)
    raw = base64.b64decode(
        subprocess.check_output(
            [
                "gh",
                "api",
                "repos/plbbl/FrontierProofBench-50/contents/results/tasks.md?ref="
                + args.bench,
                "-q",
                ".content",
            ]
        )
    )
    rows = []
    for line in raw.decode().splitlines():
        if line.startswith("## "):
            track = line[3:]
        if line.startswith("| Task |"):
            assert line.split("|")[3].strip() == "Astra"
        if re.match(r"^\| \[\d{3}\]", line):
            i = line[3:6]
            cells = [v.strip() for v in line.split("|")[3:-1]]
            assert len(cells) == 6 and set(cells) <= {"1", "2", "–"}
            rows.append(
                [i, track, line.split("`")[1], cells[0], all(v == "–" for v in cells)]
            )
    assert [x[0] for x in rows] == [f"{i:03}" for i in range(1, 51)]
    src.write_text(
        json.dumps(
            dict(
                revision=args.bench, sha256=hashlib.sha256(raw).hexdigest(), rows=rows
            ),
            ensure_ascii=False,
            indent=2,
        )
        + "\n"
    )
bench = json.loads(src.read_text())
core = {x["id"]: x for x in csv.DictReader((root / "core/targets.csv").open())}
m = json.loads((root / "full/manifest.json").read_text())
graph = (root / "explorer/graph.js").read_bytes()
D, G, T = json.loads(gzip.decompress(base64.b64decode(graph.split(b'"')[1])))
assert len(D) == m["nodes"] and len(G) == len(
    list(csv.DictReader((root / "full/targets.csv").open()))
)
counts = collections.Counter(T[x[4]][0] for x in D)
routes = []
masks = []
for idx, g, size in G:
    uid, name, _, depth, t, _ = D[idx]
    repo, rev, track = T[t]
    alias = core.get(uid, {}).get("benchmark", "")
    if alias:
        assert alias == g and name == core[uid]["name"]
        if int(alias[1:]) <= 50:
            assert name.endswith(bench["rows"][int(alias[1:]) - 1][2])
    found = bytearray(len(D))
    stack = [idx]
    while stack:
        i = stack.pop()
        if not found[i]:
            found[i] = 1
            stack.extend(D[i][2])
    mask = int.from_bytes(found, "little")
    assert mask.bit_count() == size
    masks.append(mask)
    group = (
        "OpenAI"
        if repo == "openai/math"
        else "Anthropic"
        if repo == "anthropics/formal-math"
        else "Bridges"
    )
    routes.append(
        dict(
            idx=idx,
            id=uid,
            name=name,
            depth=depth,
            track=track,
            rev=rev,
            project=group,
            core=alias,
            size=size,
        )
    )
links = [
    [i, j, (a & b).bit_count()]
    for i, a in enumerate(masks)
    for j, b in enumerate(masks[:i])
    if a & b
]


def union(ms):
    a = 0
    for k in ms:
        a |= k
    return a.bit_count()


assert union(masks) == m["nodes"]
cm = json.loads((root / "core/manifest.json").read_text())
assert union([a for a, r in zip(masks, routes) if r["core"]]) == cm["nodes"]
stats = {k: m[k] for k in ("nodes", "depth", "edges", "declarations")}
inventory = json.loads((root / "catalog/other.json").read_text())
obj = dict(
    inventory=inventory,
    routes=routes,
    links=links,
    counts=counts,
    bench=bench,
    stats=stats,
    coreNodes=cm["nodes"],
    coreEdges=cm["edges"],
    fingerprint=hashlib.sha256((root / "full/manifest.json").read_bytes()).hexdigest()[
        :10
    ],
)
(root / "explorer/catalog.js").write_text(
    "window.catalog="
    + json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
    + ";\n"
)
print(
    counts,
    len(links),
    collections.Counter(r["project"] for r in routes),
    collections.Counter(r[3] for r in bench["rows"]),
)
