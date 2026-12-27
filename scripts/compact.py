"""Transport the Full extension packs using cross-file compression."""

from pathlib import Path
import concurrent.futures, hashlib, lzma, shutil, json, zipfile

root = Path(__file__).resolve().parents[1]


def digest(p):
    with p.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def compact(part):
    source = root / "data" / part["file"]
    dest = source.with_suffix(".store.zip")
    xz = dest.with_suffix(".zip.xz")
    with zipfile.ZipFile(source) as z, zipfile.ZipFile(dest, "w") as w:
        for key in sorted(z.namelist()):
            w.writestr(zipfile.ZipInfo(key), z.read(key))
    with dest.open("rb") as f, lzma.open(xz, "wb", preset=3) as w:
        shutil.copyfileobj(f, w, 1048576)
    print(xz.name, xz.stat().st_size, flush=True)
    return dict(
        file=dest.name,
        size=dest.stat().st_size,
        sha256=digest(dest),
        nodes=part["nodes"],
        transport=xz.name,
        compressed_sha256=digest(xz),
        compressed_bytes=xz.stat().st_size,
    )


if __name__ == "__main__":
    meta = json.loads((root / "full/manifest.json").read_text())
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        new = list(pool.map(compact, reversed(meta["archives"][1:])))
    meta["archives"][1:] = reversed(new)
    (root / "full/manifest.json").write_text(json.dumps(meta, indent=2) + "\n")
    with (root / "full/SHA256SUMS").open("w") as f:
        for a in meta["archives"]:
            print(
                a.get("compressed_sha256", a["sha256"]),
                a.get("transport", a["file"]),
                sep="  ",
                file=f,
            )
