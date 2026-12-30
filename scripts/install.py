"""Install Full locally from checked transport archives. No network access."""

import argparse, hashlib, json, lzma, shutil, tempfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]


def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--source", type=Path, default=root / "data")
    p.add_argument("--data", type=Path, default=root / "data")
    a = p.parse_args()
    a.data.mkdir(parents=True, exist_ok=True)
    for part in json.loads((root / "full/manifest.json").read_text())["archives"]:
        dest = a.data / part["file"]
        if dest.is_file() and digest(dest) == part["sha256"]:
            continue
        src = a.source / part.get("transport", part["file"])
        if digest(src) != part.get("compressed_sha256", part["sha256"]):
            raise SystemExit("Corrupt input: " + src.name)
        print("Installing", dest.name, flush=True)
        with tempfile.TemporaryDirectory(dir=a.data) as tmp:
            path = Path(tmp) / dest.name
            reader = lzma.open if "transport" in part else open
            with reader(src, "rb") as f, path.open("wb") as w:
                shutil.copyfileobj(f, w, 1048576)
            if digest(path) != part["sha256"]:
                raise SystemExit("ZIP checksum mismatch: " + dest.name)
            path.replace(dest)


if __name__ == "__main__":
    main()
