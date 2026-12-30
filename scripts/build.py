"""Pack local student inputs. Never copy teacher archives or runtime logs."""

import argparse, csv, hashlib, json, re, zipfile, graphlib
from pathlib import Path

root = Path(__file__).resolve().parents[1]
if not __debug__:
    raise RuntimeError("Run with assertions enabled")
args = argparse.ArgumentParser()
args.add_argument("source", type=Path)
args.add_argument("--full", action="store_true")
args.add_argument("--extension", action="store_true")
src = args.parse_args().source
dest = root / "data"
dest.mkdir(exist_ok=True)
sha = lambda b: hashlib.sha256(b).hexdigest()


def enc(a):
    return json.dumps(a, ensure_ascii=False, separators=(",", ":")).encode()


def read(p):
    return json.loads(p.read_bytes())


def digest(p):
    with p.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def tasks(z):
    with z.open("tasks.json") as f:
        rem = b""
        while block := f.read(4194304):
            chunks = re.split(rb',(?="\d+":\{"files":)', rem + block)
            rem = chunks.pop()
            for chunk in chunks:
                yield json.loads(chunk[chunk.index(b":") + 1 :])
        yield json.loads(rem[rem.index(b":") + 1 :].strip()[:-1])


class Pack:
    def __init__(self, label):
        self.file = dest / f"{label}.zip"
        self.z = zipfile.ZipFile(self.file, "w", zipfile.ZIP_DEFLATED, compresslevel=2)
        self.nodes = {}
        self.objects = set()
        self.holes = {}

    def write(self, key, b):
        i = zipfile.ZipInfo(key)
        i.compress_type = zipfile.ZIP_DEFLATED
        self.z.writestr(i, b, compresslevel=2)

    def obj(self, b):
        h = sha(b)
        if h not in self.objects:
            if re.search(
                rb"/Users/[^/]+/|/home/[^/]+/|gh[pousr]_[A-Za-z0-9]{32}|-----BEGIN [A-Z ]*PRIVATE KEY|https://[^/\s]+@github.com",
                b,
            ):
                raise ValueError("local path or credential pattern " + h)
            self.write("objects/" + h, b)
            self.holes[h] = b.count(b"by sorry")
            self.objects.add(h)
        return h

    def add(self, n, a, recipe):
        assert n not in self.nodes and set(recipe["files"].values()) <= self.objects
        assert self.holes[recipe["files"][recipe["target"]]] == 1, (n, recipe["target"])
        self.nodes[n] = dict(id=n, **a)
        self.write("tasks/" + n + ".json", enc(recipe))

    def close(self):
        self.write("graph.jsonl", b"".join(enc(a) + b"\n" for a in self.nodes.values()))
        self.z.close()
        print(self.file.name, len(self.nodes), self.file.stat().st_size, flush=True)
        return dict(
            file=self.file.name,
            sha256=digest(self.file),
            size=self.file.stat().st_size,
            nodes=len(self.nodes),
        )


def groups(pack):
    graphs = {}
    for i in [3, 12, 32, 33, 34, 36, 37, 39, 40, 51, 52, 53, 54]:
        key = f"G{i:03}"
        d = src / key
        g = read(d / "graph.json")
        track = "ETH" if i <= 12 else "Zeta23" if i <= 40 else "Bridges"
        rc = read(d / "received.json")
        for name, item in g["items"].items():
            assert (
                rc[name]["check"]["pass"] and rc[name]["question"] == item["question"]
            )
            node = track + "-" + sha(enc([item["module"], name]))[:16]
            graphs.setdefault((track, name), []).append((node, key, d, g, item))
    for (track, name), variants in graphs.items():
        node, key, d, g, item = variants[0]
        info = g["info"]
        mods = g["modules"]
        m = item["module"]
        content = (d / "new" / item["file"]).read_text()
        question = (
            content[: item["start"]] + item["statement"] + " := by sorry\n"
        ).encode()
        assert sha(question) == item["question"]
        files = {item["file"]: pack.obj(question)}
        needed = set()

        def include(x):
            if x in needed:
                return
            needed.add(x)
            for p in mods[x]["requires"]:
                include(p)

        include(m)
        for x in sorted(needed - {m}):
            fn = mods[x]["file"]
            files[fn] = pack.obj((d / "new" / fn).read_bytes())
            assert files[fn] == mods[x]["source"]
        for fn in ["lake-manifest.json", "lean-toolchain", "lakefile.toml"]:
            path = d / fn
            if not path.exists():
                path = src / "G051" / fn
            files[fn] = pack.obj(path.read_bytes())
        parents = [graphs[track, p][0][0] for p in item["parents"]]
        pack.add(
            node,
            dict(
                track=track,
                repo=info["repo"],
                revision=info["commit"],
                module=m,
                name=name,
                parents=parents,
                groups=[v[1] for v in variants],
                roots=[v[1] for v in variants if v[3]["info"]["target"] == name],
            ),
            dict(
                target=item["file"],
                files=files,
                flags=mods[m].get("flags", ["-DautoImplicit=false"]),
            ),
        )
    assert len(pack.nodes) == 601


def nodes(pack, label, known):
    file = src / (label + ".zip")
    with zipfile.ZipFile(file) as z:
        graph = json.loads(z.read("connectivity.json"))["routes"]
        sample = z.open("knowledge.json").read(2000000)
        repo, rev = [
            v.decode()
            for v in re.search(
                rb'"repo":"([^"]+)","revision":"([^"]+)"', sample
            ).groups()
        ]
        ids = {
            k: known.get(
                v["uid"], ("ERH-" + k if label == "ERH-Nodes" else "N-" + v["uid"][:20])
            )
            for k, v in graph.items()
        }
        original = {v["uid"]: k for k, v in graph.items()}
        for a in tasks(z):
            uid = a["uid"]
            k = original[uid]
            if uid in known:
                continue
            n = ids[k]
            known[uid] = n
            for h in a["files"].values():
                if h not in pack.objects:
                    assert pack.obj(z.read("objects/" + h)) == h
            m = a["target"][:-5].replace("/", ".")
            roots = []
            if label == "ERH-Nodes":
                roots = [
                    f"G{i:03}"
                    for i, v in enumerate(
                        [
                            297,
                            324,
                            356,
                            367,
                            384,
                            390,
                            410,
                            422,
                            428,
                            447,
                            453,
                            454,
                            469,
                            484,
                            502,
                            517,
                            529,
                            547,
                        ],
                        13,
                    )
                    if str(v) == k
                ]
            pack.add(
                n,
                dict(
                    track="ERH"
                    if label == "ERH-Nodes"
                    else label.removesuffix("-Nodes"),
                    repo=repo,
                    revision=rev,
                    module=m,
                    name=a["name"],
                    uid=uid,
                    source_id=k,
                    parents=[ids[x] for x in a["parents"]],
                    roots=roots,
                ),
                {x: a[x] for x in ["target", "files", "flags"]},
            )


def summary(split, archives, allnodes):
    graph = {k: a["parents"] for k, a in allnodes.items()}
    order = list(graphlib.TopologicalSorter(graph).static_order())
    assert len(order) == len(graph)
    depth = {}
    for n in order:
        depth[n] = 1 + max((depth[x] for x in graph[n]), default=0)
    meta = dict(
        split=split,
        archives=archives,
        nodes=len(graph),
        edges=sum(map(len, graph.values())),
        declarations=len(
            {(a["repo"], a["module"], a["name"]) for a in allnodes.values()}
        ),
        depth=max(depth.values()),
    )
    print({k: v for k, v in meta.items() if k != "archives"}, flush=True)
    (root / split / "manifest.json").write_text(json.dumps(meta, indent=2) + "\n")
    with (root / split / "SHA256SUMS").open("w") as f:
        for a in archives:
            print(a["sha256"], a["file"], sep="  ", file=f)
    return meta


if args.parse_args().extension:
    label = "F387-Monodromy-EllipticRH"
    pack = Pack(label)
    nodes(pack, label + "-Nodes", {})
    assert len(pack.nodes) == 55980
    pack.close()
elif not args.parse_args().full:
    pack = Pack("Core")
    groups(pack)
    nodes(pack, "ERH-Nodes", {})
    meta = summary("core", [pack.close()], pack.nodes)
    assert meta["nodes"] == meta["declarations"] == 10896
    with (root / "core/targets.csv").open("w") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["benchmark", "id", "track", "name"])
        w.writerows(
            sorted(
                (r, n, a["track"], a["name"])
                for n, a in pack.nodes.items()
                for r in a["roots"]
            )
        )
else:
    archives = read(root / "core/manifest.json")["archives"]
    with zipfile.ZipFile(dest / "Core.zip") as z:
        allnodes = {a["id"]: a for a in map(json.loads, z.open("graph.jsonl"))}
    known = {a["uid"]: n for n, a in allnodes.items() if "uid" in a}
    for label in (
        ["Family384", "Padic-Logarithms", "Tensor-Six"]
        + [f"OpenAI55-P{i}" for i in range(1, 6)]
        + [
            "Tensor-GHZ",
            "Tensor-Pairing",
            "Tensor-Periods",
            "Tensor-Thermal",
            "Tensor-FunctionField",
            "Tensor-HeckeWeil",
            "Tensor-BSD",
            "ISP-Hilbert",
            "FunctionFieldBSD-Tate",
            "Sha-Finiteness",
            "F387-Monodromy-EllipticRH",
        ]
    ):
        pack = Pack(label)
        nodes(pack, label + "-Nodes", known)
        archives.append(pack.close())
        assert not pack.nodes.keys() & allnodes.keys()
        allnodes.update(pack.nodes)
    summary("full", archives, allnodes)
