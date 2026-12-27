import csv, json, subprocess, sys, tempfile, unittest, zipfile
from pathlib import Path
from collections import Counter

ROOT = Path(__file__).resolve().parents[1]


def run(*args):
    return subprocess.check_output([sys.executable, ROOT / "dag.py", *args], text=True)


class TestCore(unittest.TestCase):
    def test_routes(self):
        with zipfile.ZipFile(ROOT / "data/Core.zip") as z:
            nodes = {r["id"]: r for r in map(json.loads, z.open("graph.jsonl"))}
        self.assertEqual(
            Counter(r["track"] for r in nodes.values()),
            dict(ETH=146, ERH=10295, Zeta23=430, Bridges=25),
        )
        with (ROOT / "core/targets.csv").open() as f:
            targets = list(csv.DictReader(f))
        self.assertEqual(len(targets), 31)
        todo = []
        for t in targets:
            r = nodes[t["id"]]
            self.assertIn(t["benchmark"], r["roots"])
            self.assertEqual(t["name"], r["name"])
            todo.append(t["id"])
        seen = set()
        while todo:
            n = todo.pop()
            if n not in seen:
                seen.add(n)
                todo.extend(nodes[n]["parents"])
        self.assertEqual(seen, nodes.keys())
        path = run("route", "G030").splitlines()
        self.assertEqual(len(path), 10295)
        self.assertTrue(path[-1].startswith("ERH-547 "))
        done = set()
        for line in path:
            k = line.split()[0]
            self.assertTrue(done.issuperset(nodes[k]["parents"]))
            done.add(k)

    def test_exports(self):
        with tempfile.TemporaryDirectory() as d:
            for key in ("G003", "G012", "G018", "G032", "G054"):
                path = Path(d) / key
                run("export", key, path)
                m = json.loads((path / "task.json").read_text())
                self.assertIn(key, m["roots"])
                self.assertEqual((path / m["target"]).read_text().count("by sorry"), 1)
                self.assertTrue((path / "lean-toolchain").is_file())
                self.assertFalse((path / "teacher").exists())

    def test_corruption(self):
        with tempfile.TemporaryDirectory() as d:
            (Path(d) / "Core.zip").write_bytes(b"PK")
            proc = subprocess.run(
                [sys.executable, ROOT / "dag.py", "--data", d, "verify"],
                capture_output=True,
                text=True,
            )
            self.assertNotEqual(proc.returncode, 0)
            self.assertIn("Hash mismatch", proc.stderr)
