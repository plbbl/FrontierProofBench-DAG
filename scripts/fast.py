"""Index exact closures, reverse references and lazy browser chunks for file://."""

import json, base64, gzip
from pathlib import Path

root = Path(__file__).resolve().parents[1] / "explorer"
dest = root / "chunks"
dest.mkdir(exist_ok=True)


def read(name):
    return json.loads(
        gzip.decompress(base64.b64decode((root / name).read_bytes().split(b'"')[1]))
    )


def compact(o):
    return json.dumps(o, ensure_ascii=False, separators=(",", ":"))


def emit(name, data):
    buf = base64.b64encode(
        gzip.compress(compact(data).encode(), compresslevel=4, mtime=0)
    ).decode()
    (dest / (name + ".js")).write_text('chunk("' + name + '","' + buf + '");\n')


D, G, T = read("graph.js")
rev = [[] for _ in D]
for i, r in enumerate(D):
    for p in r[2]:
        rev[p].append(i)
best = [None] * len(D)
for goal, group, size in sorted(G, key=lambda g: -g[2]):
    levels = [[] for _ in range(D[goal][3])]
    seen = set()
    stack = [goal]
    while stack:
        i = stack.pop()
        if i in seen:
            continue
        seen.add(i)
        levels[D[i][3] - 1].append(i)
        best[i] = goal
        stack.extend(D[i][2])
    assert size == len(seen)
    emit("r" + str(goal), levels)
assert all(x is not None for x in best)
S = read("statements.js")
block = 512
for start in range(0, len(D), block):
    rows = D[start : start + block]
    part = str(start // block)
    emit(
        "n" + part,
        [row + [rev[start + j], best[start + j]] for j, row in enumerate(rows)],
    )
    emit("s" + part, [S[row[0]] for row in rows])
emit("names", [x[:2] for x in D])
ids = {r[0]: i for i, r in enumerate(D)}
meta = dict(
    goals=G,
    tracks=T,
    block=block,
    initial=ids["ETH-91c616cf2bfd86db"],
    example=ids["N-c6b103bb013556fb0ce6"],
)
(root / "index-data.js").write_text("window.fpbIndex=" + compact(meta) + ";\n")

# A dependency-first walk through one complete Core route.
walk = []


def visit(i):
    if i in walk:
        return
    for p in D[i][2]:
        visit(p)
    walk.append(i)


visit(next(i for i, g, _ in G if g == "G012"))
assert len(walk) == 15
steps = [
    dict(
        idx=i,
        uid=D[i][0],
        name=D[i][1].split(".")[-1],
        requires=[walk.index(j) for j in D[i][2]],
        target=S[D[i][0]],
    )
    for i in walk
]
(root / "walk.js").write_text("window.walk=" + compact(steps) + ";\n")
