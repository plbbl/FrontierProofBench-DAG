"""Export one student exercise with the exact parent project, locally."""

from pathlib import Path
import argparse, gzip, json, sys, zipfile

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root))
from dag import digest, require, unpack

instructions = {
    "whole": "Prove the original declaration in the target file.",
    "hinted": "Prove the declaration. Some suggested lemmas may be irrelevant.",
    "repair": "Use the diagnostic to repair the attempt. Submit the complete proof.",
    "continuation": "Keep the supplied prefix and complete the remaining goals.",
    "bridge": "Keep the prefix. State and prove an intermediate claim, then use it to close the goals. Check that the continuation fails if the claim is removed.",
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("exercise_id")
    parser.add_argument("output", type=Path)
    a = parser.parse_args()
    src = root / "practice/exercises.jsonl.gz"
    meta = json.loads((root / "practice/manifest.json").read_bytes())
    require(digest(src) == meta["sha256"], "Practice checksum mismatch")
    with gzip.open(src) as f:
        x = next((r for r in map(json.loads, f) if r["id"] == a.exercise_id), None)
    require(x is not None, "Unknown exercise")
    x["instructions"] = instructions[x["kind"]]
    packs = json.loads((root / "full/manifest.json").read_bytes())["archives"]
    for part in packs:
        path = root / "data" / part["file"]
        with zipfile.ZipFile(path) as z:
            if "tasks/" + x["node"] + ".json" not in z.NameToInfo:
                continue
            require(digest(path) == part["sha256"], "Pack checksum mismatch")
            node = next(
                r
                for r in map(json.loads, z.open("graph.jsonl"))
                if r["id"] == x["node"]
            )
            a.output.mkdir(parents=True, exist_ok=False)
            unpack(z, node, a.output)
            (a.output / "exercise.json").write_text(
                json.dumps(x, ensure_ascii=False, indent=2) + "\n"
            )
            print(x["instructions"], "See exercise.json.")
            return
    raise SystemExit("Missing parent task")


if __name__ == "__main__":
    main()
