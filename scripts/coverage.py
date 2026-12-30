"""Build the offline source inventory from two locally saved GitHub snapshots."""
import argparse, json, re
from pathlib import Path
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("openai_yaml", type=Path)
parser.add_argument("openai_sha")
parser.add_argument("anthropic_contents", type=Path)
parser.add_argument("anthropic_sha")
args = parser.parse_args()
for sha in (args.openai_sha, args.anthropic_sha):
    if not re.fullmatch('[0-9a-f]{40}', sha):
        parser.error("Provide a complete commit SHA")
# Read only the fixed three-line records. Reject schema drift, never silently skip a row.
body = args.openai_yaml.read_text().split('  main_results:\n',1)[1].split('\nautomation:',1)[0]
records = re.findall(r'^    - comparator_config: ComparatorChallenges/([\w/-]+)\.json\n      declaration: (\S+)\n      file: (\S+\.lean)$',body,re.M)
if not records or len(records)!=body.count('comparator_config:') or len(set(x[1] for x in records))!=len(records) or len(records)!=body.count('declaration:'):
    parser.error("Review the upstream main_results format")
dirs = sorted(x['name'] for x in json.loads(args.anthropic_contents.read_text()) if x['type']=='dir' and not x['name'].startswith('.'))
if not dirs:
    parser.error("No formal-math directories found")
out = dict(oai=args.openai_sha, anth=args.anthropic_sha, results=records, projects=dirs)
(Path(__file__).resolve().parents[1]/'explorer/upstream.js').write_text('window.upstream='+json.dumps(out,separators=(',', ':'))+';\n')
