"""Regression checks for the offline explorer and training layer."""

from collections import Counter
from pathlib import Path
import base64
import csv
import gzip
import hashlib
import json
import unittest

root = Path(__file__).resolve().parents[1]


def payload(name):
    content = (root / "explorer" / name).read_bytes().split(b'"')[1]
    return json.loads(gzip.decompress(base64.b64decode(content)))


class Full(unittest.TestCase):
    def test_offline_data(self):
        nodes, goals, tracks = payload("graph.js")
        manifest = json.loads((root / "full/manifest.json").read_text())
        self.assertEqual(len(nodes), manifest["nodes"])
        self.assertEqual(sum(len(n[2]) for n in nodes), manifest["edges"])
        for i, n in enumerate(nodes):
            self.assertTrue(all(0 <= p < i for p in n[2]))
            self.assertEqual(n[3], 1 + max((nodes[p][3] for p in n[2]), default=0))
        with (root / "full/targets.csv").open() as f:
            rows = list(csv.DictReader(f))
        self.assertEqual(len(goals), 130)
        self.assertEqual([nodes[i][0] for i, _, _ in goals], [r["id"] for r in rows])
        coverage = Counter()
        overlap = None
        for i, _, count in goals:
            seen = set()
            stack = [i]
            while stack:
                n = stack.pop()
                if n not in seen:
                    seen.add(n)
                    stack.extend(nodes[n][2])
            self.assertEqual(len(seen), count)
            coverage.update(seen)
            if tracks[nodes[i][4]][1] == "0364b3e06d":
                overlap = seen if overlap is None else overlap & seen
        self.assertEqual(len(coverage), len(nodes))
        self.assertEqual(len(overlap), 40170)
        self.assertEqual(sum(x > 1 for x in coverage.values()), 154174)
        ids = {n[0] for n in nodes}
        excerpts = payload("statements.js")
        self.assertEqual(excerpts.keys(), ids)
        self.assertTrue(all(v.endswith("by sorry") for v in excerpts.values()))
        src = root / "practice/exercises.jsonl.gz"
        meta = json.loads((root / "practice/manifest.json").read_text())
        self.assertEqual(hashlib.sha256(src.read_bytes()).hexdigest(), meta["sha256"])
        assigned = {eid: n[0] for n in nodes for eid in n[5]}
        self.assertEqual(len(assigned), meta["exercises"])
        with gzip.open(src) as f:
            for item in map(json.loads, f):
                self.assertEqual(assigned.pop(item["id"]), item["node"])
        self.assertFalse(assigned)

    def test_catalog(self):
        data = json.loads(
            (root / "explorer/catalog.js")
            .read_text()
            .strip()
            .removeprefix("window.catalog=")
            .removesuffix(";")
        )
        self.assertEqual(len(data["routes"]), 130)
        self.assertEqual(len(data["links"]), 3231)
        self.assertTrue(all(count > 0 for _, _, count in data["links"]))
        core = {r["core"] for r in data["routes"] if r["core"]}
        self.assertEqual(len(core), 31)
        rows = data["bench"]["rows"]
        self.assertEqual(Counter(r[3] for r in rows), {"1": 12, "2": 22, "–": 16})
        linked = [x for x in rows if "G" + x[0] in core]
        self.assertEqual(len(linked), 27)
        self.assertEqual(sum(r[3] == "–" for r in linked), 10)
        self.assertEqual(sum(data["counts"].values()), data["stats"]["nodes"])

    def test_lazy_indexes(self):
        folder = root / "explorer"

        def part(name):
            data = (folder / "chunks" / f"{name}.js").read_bytes().split(b'"')
            self.assertEqual(data[1].decode(), name)
            return json.loads(gzip.decompress(base64.b64decode(data[3])))

        def assignment(name):
            return json.loads(
                (folder / name).read_text().split("=", 1)[1].strip().removesuffix(";")
            )

        meta = assignment("index-data.js")
        nodes, goals, tracks = payload("graph.js")
        self.assertEqual(goals, meta["goals"])
        self.assertEqual(tracks, meta["tracks"])
        width = meta["block"]
        reverse = [[] for _ in nodes]
        for i, r in enumerate(nodes):
            for p in r[2]:
                reverse[p].append(i)
        best = [None] * len(nodes)
        for goal, group, size in sorted(goals, key=lambda g: -g[2]):
            layers = part("r" + str(goal))
            seen = set()
            for depth, items in enumerate(layers, 1):
                for i in items:
                    assert nodes[i][3] == depth and all(p in seen for p in nodes[i][2])
                    seen.add(i)
                    best[i] = goal
            self.assertEqual(len(seen), size)
            self.assertIn(goal, seen)
        excerpts = payload("statements.js")
        names = part("names")
        self.assertEqual(len(names), len(nodes))
        for start in range(0, len(nodes), width):
            n = str(start // width)
            data = part("n" + n)
            text = part("s" + n)
            self.assertEqual(len(data), min(width, len(nodes) - start))
            for offset, record in enumerate(data):
                i = start + offset
                self.assertEqual(record[:6], nodes[i])
                self.assertEqual(record[6], reverse[i])
                self.assertEqual(record[7], best[i])
                self.assertEqual(text[offset], excerpts[record[0]])
                self.assertEqual(names[i], record[:2])
        walk = assignment("walk.js")
        self.assertEqual(len(walk), 15)
        self.assertEqual(walk[-1]["name"], "lemCutoff")
        for step, x in enumerate(walk):
            self.assertEqual(x["target"], excerpts[x["uid"]])
            self.assertTrue(all(j < step for j in x["requires"]))
            self.assertEqual(
                [walk[j]["idx"] for j in x["requires"]], nodes[x["idx"]][2]
            )
