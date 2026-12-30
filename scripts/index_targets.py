"""Index every named route and check that their union spans Full."""

import argparse
import csv
import json
from pathlib import Path
import zipfile

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument("source", type=Path)
source = parser.parse_args().source
tasks = {}
by_uid = {}
goals = {}
for part in json.loads((root / "full/manifest.json").read_text())["archives"]:
    with zipfile.ZipFile(root / "data" / part["file"]) as z:
        for a in map(json.loads, z.open("graph.jsonl")):
            n = a["id"]
            tasks[n] = a
            if "uid" in a:
                by_uid[a["uid"]] = n
            if a.get("roots"):
                goals[n] = a["roots"][0]
            if a["track"] == "F387-Monodromy-EllipticRH" and a["source_id"] in {
                "967260",
                "968108",
            }:
                goals[n] = a["track"]
            if a["track"] in (
                "ISP-Hilbert",
                "Sha-Finiteness",
                "FunctionFieldBSD-Tate",
            ) and a["source_id"] in {
                "37248",
                "37249",
                "454537",
                "454538",
                "454539",
                "712445",
                "732840",
            }:
                goals[n] = a["track"]

for index in ["OpenAI-Tensor-55-Index", "Tensor-Branches-Index"]:
    with zipfile.ZipFile(source / (index + ".zip")) as z:
        for f in z.namelist():
            if f.endswith("targets.csv"):
                for r in csv.DictReader(z.read(f).decode("utf-8-sig").splitlines()):
                    n = by_uid[r["uid"]]
                    if tasks[n]["name"] != r["goal"]:
                        raise ValueError(n)
                    goals.setdefault(n, r.get("group", "Tensor branch"))
covered = set()
rows = []
for n, group in goals.items():
    stack = [n]
    seen = set()
    while stack:
        k = stack.pop()
        if k not in seen:
            seen.add(k)
            stack.extend(tasks[k]["parents"])
    covered.update(seen)
    rows.append([group, n, tasks[n]["name"], len(seen), tasks[n]["revision"]])
print(len(rows), "targets;", len(covered), "of", len(tasks), "reachable")
if covered != tasks.keys():
    raise ValueError("Missing routes")
with (root / "full/targets.csv").open("w") as f:
    writer = csv.writer(f, lineterminator="\n")
    writer.writerow(["group", "id", "name", "closure", "revision"])
    writer.writerows(sorted(rows))
