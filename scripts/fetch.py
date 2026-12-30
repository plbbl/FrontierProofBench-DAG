"""Fetch immutable packs from GitHub releases, verifying each before installation."""

import lzma, shutil, zipfile
import argparse, hashlib, json, subprocess, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPO = "plbbl/FrontierProofBench-DAG"


def digest(p):
    with p.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("split", choices=["core", "full"], default="core", nargs="?")
    parser.add_argument("--data", type=Path, default=ROOT / "data")
    args = parser.parse_args()
    args.data.mkdir(exist_ok=True, parents=True)
    if args.split == "full":
        import install
        import sys

        manifest = json.loads((ROOT / "full/manifest.json").read_text())
        missing = []
        for part in manifest["archives"]:
            name = part.get("transport", part["file"])
            checksum = part.get("compressed_sha256", part["sha256"])
            if not (args.data / name).exists() or digest(args.data / name) != checksum:
                missing.append((name, checksum))
        if missing:
            bundle = "FrontierProofBench-Full-v1.1.0"
            with tempfile.TemporaryDirectory(dir=args.data) as tmp:
                subprocess.run(["gh", "release", "download", "full-v1.1.0",
                                "-R", REPO, "-p", bundle + ".zip", "-D", tmp], check=True)
                with zipfile.ZipFile(Path(tmp) / (bundle + ".zip")) as z:
                    for name, checksum in missing:
                        path = Path(tmp) / name
                        with z.open(bundle + "/data/" + name) as src, path.open("wb") as out:
                            shutil.copyfileobj(src, out, 1048576)
                        if digest(path) != checksum:
                            raise SystemExit("SHA-256 mismatch: " + name)
                        path.replace(args.data / name)
        sys.argv = [sys.argv[0], "--data", str(args.data)]
        install.main()
        return
    releases = json.loads(
        subprocess.check_output(["gh", "api", f"repos/{REPO}/releases?per_page=100"])
    )
    assets = {(r["tag_name"], a["name"]): a for r in releases for a in r["assets"]}
    for part in json.loads((ROOT / args.split / "manifest.json").read_text())[
        "archives"
    ]:
        dest = args.data / part["file"]
        if dest.exists() and digest(dest) == part["sha256"]:
            continue
        tag = "core-v1.0.0" if dest.name == "Core.zip" else "full-v1.0.0"
        remote = part.get("transport", dest.name)
        asset = assets.get((tag, remote))
        if not asset:
            raise SystemExit(f"{tag}/{remote} unavailable to this GitHub account")
        print("Fetching", dest.name, flush=True)
        with tempfile.TemporaryDirectory(dir=args.data) as tmp:
            path = Path(tmp) / remote
            with path.open("wb") as out:
                subprocess.run(
                    [
                        "gh",
                        "api",
                        "-H",
                        "Accept: application/octet-stream",
                        f"repos/{REPO}/releases/assets/{asset['id']}",
                    ],
                    stdout=out,
                    check=True,
                )
            if "transport" in part:
                if digest(path) != part["compressed_sha256"]:
                    raise SystemExit("Transfer checksum mismatch: " + remote)
                extracted = Path(tmp) / dest.name
                with lzma.open(path, "rb") as f, extracted.open("wb") as w:
                    shutil.copyfileobj(f, w, 1048576)
                path = extracted
            if digest(path) != part["sha256"]:
                raise SystemExit("SHA-256 mismatch: " + dest.name)
            path.replace(dest)


if __name__ == "__main__":
    main()
