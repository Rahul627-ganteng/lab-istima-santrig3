import json, re, sys, importlib.util
def load(p):
    spec = importlib.util.spec_from_file_location('m', p); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m.B
def parse(tid, txt):
    items = []
    for blk in re.split(r'\n\s*\n', txt.strip()):
        it = {'q': '', 'o': [], 'ex': ''}
        for ln in blk.strip().split('\n'):
            ln = ln.strip()
            if not ln: continue
            k, v = ln[0], ln[1:].strip()
            if k == '?': assert not it['q'], (tid, blk); it['q'] = v
            elif k == '~': it['au'] = v
            elif k == '"': it['ps'] = v
            elif k in '+*': it['o'].append([v, k == '+'])
            elif k == '>': it['ex'] = v
            else: raise ValueError((tid, ln))
        assert it['q'] and len(it['o']) == 4 and sum(o[1] for o in it['o']) == 1, (tid, blk[:80])
        assert len({o[0] for o in it['o']}) == 4, ('dup opt', tid, blk[:80])
        items.append(it)
    return items
out = {}
for lang in sys.argv[1:]:
    B = load(f'/home/claude/latih/{lang}.py'); P = json.load(open(f'/home/claude/lab-istima-santrig3/data/pustaka-{lang}.json'))
    ids = [t['id'] for s in P['skills'] for t in s['topics']]
    miss = [i for i in ids if i not in B]; extra = [k for k in B if k not in ids]
    items = {k: parse(k, v) for k, v in B.items()}
    n = sum(len(v) for v in items.values())
    print(lang, 'topics', len(items), 'items', n, 'missing', miss, 'extra', extra)
    json.dump({'v': 1, 'lang': lang, 'items': items}, open(f'/home/claude/lab-istima-santrig3/data/latih-{lang}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
