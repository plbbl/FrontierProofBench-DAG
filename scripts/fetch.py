"""Fetch immutable packs from the private GitHub repository, verifying each before installation."""
import argparse,hashlib,json,subprocess,tempfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
REPO='plbbl/FrontierProofBench-DAG'

def digest(p):
    with p.open('rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('split',choices=['core','full'],default='core',nargs='?')
    parser.add_argument('--data',type=Path,default=ROOT/'data')
    args=parser.parse_args()
    args.data.mkdir(exist_ok=True,parents=True)
    releases=json.loads(subprocess.check_output(['gh','api',f'repos/{REPO}/releases?per_page=100']))
    assets={(r['tag_name'],a['name']):a for r in releases for a in r['assets']}
    for part in json.loads((ROOT/args.split/'manifest.json').read_text())['archives']:
        dest=args.data/part['file']
        if dest.exists() and digest(dest)==part['sha256']:
            continue
        tag='core-v1.0.0' if dest.name=='Core.zip' else 'full-v1.0.0'
        asset=assets.get((tag,dest.name))
        if not asset:
            raise SystemExit(f'{tag}/{dest.name} unavailable to this GitHub account')
        print('Fetching',dest.name,flush=True)
        with tempfile.TemporaryDirectory(dir=args.data) as tmp:
            path=Path(tmp)/dest.name
            with path.open('wb') as out:
                subprocess.run(['gh','api','-H','Accept: application/octet-stream',
                                f"repos/{REPO}/releases/assets/{asset['id']}"],stdout=out,check=True)
            if digest(path)!=part['sha256']:
                raise SystemExit('SHA-256 mismatch: '+dest.name)
            path.replace(dest)
if __name__=='__main__':
    main()
