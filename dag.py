"""Read, verify and export FrontierProofBench-DAG on Python 3.11+."""

import argparse
from collections import Counter
from contextlib import ExitStack
import graphlib
import hashlib
import json
from pathlib import Path
import sys
import zipfile

ROOT = Path(__file__).resolve().parent


def require(condition, message):
    if not condition:
        raise ValueError(message)


def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def unpack(z, node, output=None, checked=None):
    spec = json.loads(z.read("tasks/" + node["id"] + ".json"))
    target = spec["target"]
    require(target in spec["files"] and target.endswith(".lean"), target)
    require({"lean-toolchain", "lakefile.toml"} <= spec["files"].keys(), node["id"])
    for name, h in spec["files"].items():
        require(
            not Path(name).is_absolute()
            and ".." not in Path(name).parts
            and "\\" not in name
            and ":" not in name,
            name,
        )
        if checked is not None and h in checked and name != target:
            continue
        b = z.read("objects/" + h)
        require(hashlib.sha256(b).hexdigest() == h, name)
        if checked is not None:
            checked.add(h)
        if name == target:
            require(
                b.count(b"by sorry") == 1 and b.rstrip().endswith(b"by sorry"),
                node["id"],
            )
        if output:
            p = output / name
            p.parent.mkdir(parents=True, exist_ok=True)
            if name.endswith(".lean"):
                b += b"\n-- Modified by FrontierProofBench-DAG for proof practice. See FPB-NOTICE.\n"
            p.write_bytes(b)
    if output:
        for path in [
            ROOT / "LICENSE",
            ROOT / "NOTICE",
            *(ROOT / "notices").glob("*.txt"),
        ]:
            (output / ("FPB-" + path.name)).write_bytes(path.read_bytes())
        (output / "task.json").write_text(
            json.dumps(
                dict(node, target=target, flags=spec["flags"]),
                ensure_ascii=False,
                indent=2,
            )
            + "\n"
        )
        print(output / target)
        print("lake build +" + node["module"])


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--split", choices=["core", "full"], default="core")
    p.add_argument("--data", type=Path, default=ROOT / "data")
    commands = p.add_subparsers(dest="cmd", required=True)
    for cmd in ("verify", "stats", "show", "route", "export", "search", "next"):
        sub = commands.add_parser(cmd)
        if cmd in ("show", "route", "export", "search", "next"):
            sub.add_argument("query")
        if cmd == "export":
            sub.add_argument("output", type=Path)
        if cmd == "next":
            sub.add_argument("--done", type=Path, help="One completed node ID per line")
    a = p.parse_args()
    manifest = json.loads((ROOT / a.split / "manifest.json").read_text())
    nodes, locations, aliases = {}, {}, {}
    with ExitStack() as stack:
        for part in manifest["archives"]:
            path = a.data / part["file"]
            require(
                path.is_file(),
                f"Missing {path}. Run python3 scripts/fetch.py {a.split}",
            )
            require(digest(path) == part["sha256"], f"Hash mismatch in {path}")
            z = stack.enter_context(zipfile.ZipFile(path))
            count = 0
            checked = set()
            for row in map(json.loads, z.open("graph.jsonl")):
                n = row["id"]
                require(n not in nodes, n)
                nodes[n] = row
                locations[n] = z
                for label in row["roots"]:
                    require(label not in aliases, label)
                    aliases[label] = n
                if a.cmd == "verify":
                    unpack(z, row, checked=checked)
                count += 1
            require(count == part["nodes"], part["file"])
        order = list(
            graphlib.TopologicalSorter(
                {n: r["parents"] for n, r in nodes.items()}
            ).static_order()
        )
        require(len(order) == len(nodes), "Unknown prerequisite")
        depth = {}
        for n in order:
            depth[n] = 1 + max((depth[x] for x in nodes[n]["parents"]), default=0)
        stats = dict(
            nodes=len(nodes),
            declarations=len(
                {(r["repo"], r["module"], r["name"]) for r in nodes.values()}
            ),
            edges=sum(len(r["parents"]) for r in nodes.values()),
            depth=max(depth.values()),
        )
        require(all(v == manifest[k] for k, v in stats.items()), "Manifest mismatch")
        if a.cmd in ("stats", "verify"):
            print(
                json.dumps(
                    dict(stats, tracks=Counter(r["track"] for r in nodes.values())),
                    indent=2,
                )
            )
            return
        if a.cmd == "search":
            for n, r in nodes.items():
                if a.query.lower() in r["name"].lower():
                    print(n, r["name"])
            return
        n = aliases.get(a.query, a.query)
        require(n in nodes, "Unknown ID " + n)
        if a.cmd == "export":
            a.output.mkdir(parents=True, exist_ok=False)
            unpack(locations[n], nodes[n], a.output)
        elif a.cmd == "show":
            print(json.dumps(nodes[n], indent=2, ensure_ascii=False))
        else:
            need = set()
            todo = [n]
            while todo:
                k = todo.pop()
                if k not in need:
                    need.add(k)
                    todo.extend(nodes[k]["parents"])
            done = (
                set(a.done.read_text().splitlines())
                if a.cmd == "next" and a.done
                else set()
            )
            require(done <= nodes.keys(), "Unknown ID in progress file")
            for k in order:
                if (
                    k in need
                    and k not in done
                    and (a.cmd == "route" or done.issuperset(nodes[k]["parents"]))
                ):
                    print(k, nodes[k]["name"])


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, KeyError, zipfile.BadZipFile) as e:
        sys.exit(str(e))
