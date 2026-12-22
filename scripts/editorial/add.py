"""Add new stories (editorial/new-stories/*.jsonl) to site/stories.json.
Each line is a complete story. New ones go first within their year, in file order.
A story whose id is already in the archive is updated in place."""
import json, glob, sys, os
root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
p = os.path.join(root, 'site', 'stories.json')
d = json.load(open(p))
REQ = ['id', 'brand', 'year', 'title', 'brandIntro', 'context', 'story', 'ev', 'why', 'steal', 'cryptoAi', 'src']
at = {s['id']: i for i, s in enumerate(d)}
new, updated = [], 0
for f in sorted(glob.glob(os.path.join(root, 'editorial', 'new-stories', '*.jsonl'))):
    for ln, line in enumerate(open(f), 1):
        if not line.strip():
            continue
        s = json.loads(line)
        miss = [k for k in REQ if not s.get(k)]
        if miss:
            sys.exit(f'{f}:{ln} {s.get("id")} missing {miss}')
        s['nsrc'] = len(s['src'])
        if s['id'] in at:
            d[at[s['id']]] = s
            updated += 1
        else:
            new.append(s)
d = sorted(new + d, key=lambda s: -s['year'])  # stable: new stories lead their year
open(p, 'w').write('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in d) + '\n]\n')
print(f'added {len(new)}, updated {updated}; {len(d)} stories')
