"""Rebuild the offline viewer from an installed Full manifest and target index."""

from pathlib import Path
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
for command in (
    ["dag.py", "--split", "full", "verify"],
    ["scripts/explorer.py"],
    ["scripts/catalog.py"],
    ["scripts/snippets.py"],
    ["scripts/fast.py"],
    ["-m", "unittest", "discover", "-s", "tests"],
):
    subprocess.run([sys.executable, *command], cwd=root, check=True)
