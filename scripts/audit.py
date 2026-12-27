"""Independent comparison of packaged recipes with pinned local student inputs."""

import argparse, hashlib, json, re, zipfile, collections
from pathlib import Path

root = Path(__file__).resolve().parents[1]
p = argparse.ArgumentParser()
p.add_argument("source", type=Path)
p.add_argument("--split", choices=["core", "full"], default="core")
args = p.parse_args()
src = args.source
sha = lambda b: hashlib.sha256(b).hexdigest()


def require(test, detail):
    if not test:
        raise ValueError(detail)


def stream(z):
    # Decode complete JSON values across arbitrary buffer boundaries.
    import io

    dec = json.JSONDecoder()
    with io.TextIOWrapper(z.open("tasks.json"), encoding="utf8") as f:
        buf = ""
        while True:
            chunk = f.read(1048576)
            buf += chunk
            pos = 0
            while True:
                key = re.compile(r'[\s,{]*"(\d+)"\s*:\s*').match(buf, pos)
                if not key:
                    break
                try:
                    val, end = dec.raw_decode(buf, key.end())
                except json.JSONDecodeError:
                    break
                yield key[1], val
                pos = end
            buf = buf[pos:]
            if not chunk:
                break
        require(buf.strip() == "}", buf[:60])


sources = {
    r["file"]: r
    for r in json.loads((root / args.split / "manifest.json").read_text())["archives"]
}
uids = {}
for fn in sources:
    with zipfile.ZipFile(root / "data" / fn) as z:
        for row in map(json.loads, z.open("graph.jsonl")):
            if "uid" in row:
                uids[row["uid"]] = row["id"]
report = {}
for fn in sources:
    core = fn == "Core.zip"
    origin = (
        "ERH-Nodes.zip"
        if core
        else fn.removesuffix(".zip").removesuffix(".store") + "-Nodes.zip"
    )
    with (
        zipfile.ZipFile(root / "data" / fn) as z,
        zipfile.ZipFile(src / origin) as original,
    ):
        rows = {a["id"]: a for a in map(json.loads, z.open("graph.jsonl"))}
        mapped = {
            k: uids[v["uid"]]
            for k, v in json.loads(original.read("connectivity.json"))["routes"].items()
        }
        todo = set(rows)
        if core:
            names = {(r["track"], r["name"]): n for n, r in rows.items()}
            for n, r in rows.items():
                if "uid" in r:
                    continue
                d = src / r["groups"][0]
                g = json.loads((d / "graph.json").read_text())
                item = g["items"][r["name"]]
                t = json.loads(z.read("tasks/" + n + ".json"))
                require(
                    item["file"] == t["target"]
                    and t["files"][t["target"]] == item["question"],
                    n,
                )
                require(
                    [names[r["track"], x] for x in item["parents"]] == r["parents"], n
                )
                require(r["revision"] == g["info"]["commit"], n)
                for path, h in t["files"].items():
                    if path.endswith(".lean") and path != t["target"]:
                        require(sha((d / "new" / path).read_bytes()) == h, n)
                todo.remove(n)
        for k, a in stream(original):
            n = mapped[k]
            if n not in rows:
                continue
            t = json.loads(z.read("tasks/" + n + ".json"))
            require(t == {x: a[x] for x in ["target", "files", "flags"]}, n)
            require(rows[n]["name"] == a["name"] and rows[n]["uid"] == a["uid"], n)
            require(rows[n]["parents"] == [mapped[x] for x in a["parents"]], n)
            todo.remove(n)
        require(not todo, list(todo)[:5])
        endings = collections.Counter()
        for n in rows:
            spec = json.loads(z.read("tasks/" + n + ".json"))
            b = z.read("objects/" + spec["files"][spec["target"]])
            b.decode("utf8")
            tail = b.rsplit(b"by sorry", 1)[1].strip()
            if tail:
                endings[tail[:60]] += 1
        print(
            fn,
            len(rows),
            "nonempty suffixes",
            sum(endings.values()),
            endings.most_common(2),
            flush=True,
        )
        report[fn] = len(rows)
print("Matched", sum(report.values()))
