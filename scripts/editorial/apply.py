"""Merge editorial rewrites (editorial/rewrites/*.jsonl) into site/stories.json.
Each line: {"id":..., fields to set..., "src_add":[{t,u}], "src_replace":[...]} ."""
import json, glob, sys, os
root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
p = os.path.join(root, 'site', 'stories.json')
d = json.load(open(p))
by = {s['id']: s for s in d}
REQ = ['brandIntro', 'context', 'story', 'ev', 'why', 'steal']
n = 0
for f in sorted(glob.glob(os.path.join(root, 'editorial', 'rewrites', '*.jsonl'))):
    for ln, line in enumerate(open(f), 1):
        if not line.strip():
            continue
        r = json.loads(line)
        s = by.get(r['id'])
        if not s:
            sys.exit(f'{f}:{ln} unknown id {r["id"]}')
        miss = [k for k in REQ if not r.get(k) and not s.get(k)]
        if miss:
            sys.exit(f'{f}:{ln} {r["id"]} missing {miss}')
        for k, v in r.items():
            if k in ('id', 'src_add', 'src_replace'):
                continue
            s[k] = v
        if 'src_replace' in r:
            s['src'] = r['src_replace']
        for x in r.get('src_add', []):
            if x['u'] not in [y['u'] for y in s['src']]:
                s['src'].append(x)
        s['nsrc'] = len(s['src'])
        s['std'] = '2026-12'
        s.setdefault('flags', '')
        n += 1
open(p, 'w').write('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in d) + '\n]\n')
print(f'applied {n} rewrites; {sum(1 for s in d if s.get("std"))}/{len(d)} stories meet the standard')
