import json, re, cmudict, pyphen
cmu = cmudict.dict()
lex = json.load(open('speak/model/lexicon-ipa.json'))
hy = pyphen.Pyphen(lang='en_US', left=1, right=1)
V = 'aeiouy'
def heur(w):
    # 모음 덩어리 기준으로 나누기: VCV → V-CV, VCCV → VC-CV, 끝 -e 무음, 자음+le
    s = w; idx = [m.start() for m in re.finditer(r'[aeiouy]+', s)]
    groups = [(m.start(), m.end()) for m in re.finditer(r'[aeiouy]+', s)]
    if len(groups) > 1 and s.endswith('e') and groups[-1] == (len(s)-1, len(s)) and not s.endswith('le'): groups = groups[:-1]
    if len(groups) > 1 and re.search(r'[^aeiouy]le$', s) and groups[-1][0] == len(s)-1: groups[-1] = (len(s)-3, len(s)); 
    cuts = []
    for (a1, b1), (a2, b2) in zip(groups, groups[1:]):
        cons = a2 - b1
        cut = b1 if cons <= 1 else b1 + cons // 2 if cons != 3 else b1 + 1
        if s[b1:a2] in ('ck','sh','ch','th','ph','wh','ng'): cut = a2
        cuts.append(cut)
    parts, p = [], 0
    for c in cuts: parts.append(s[p:c]); p = c
    parts.append(s[p:]); return [x for x in parts if x]
heurw=set()
out, stats = {}, {'multi':0,'ok':0,'heur':0,'miss':0,'nocmu':0}
words = set(k.lower() for k in lex if re.fullmatch(r"[a-z']+", k.lower()))
for w in sorted(words):
    prons = cmu.get(w)
    if not prons: stats['nocmu'] += 1; continue
    ph = prons[0]; vow = [p for p in ph if p[-1].isdigit()]
    n = len(vow)
    if n < 2: continue
    stats['multi'] += 1
    st = [i for i, p in enumerate(vow) if p.endswith('1')]
    if not st: continue
    st = st[0]
    clean = w.replace("'", '')
    parts = hy.inserted(clean, hyphen='|').split('|')
    if len(parts) != n or not all(re.search('[aeiouy]', x) for x in parts):
        parts = heur(clean)
        if len(parts) == n and all(re.search('[aeiouy]', x) for x in parts) and not re.fullmatch('[^aeiouy]+e?s?', parts[-1]): stats['heur'] += 1; heurw.add(w)
        else: parts = None
    else: stats['ok'] += 1
    if parts is None: stats['miss'] += 1; out[w] = [None, st, n]; continue
    out[w] = ['|'.join(parts), st]
FIX={'elephant':['el|e|phant',0],'baseball':['base|ball',0],'anyone':['an|y|one',0],'evening':['eve|ning',0],'campfire':['camp|fire',0],'fireworks':['fire|works',0],'basement':['base|ment',0],'bracelet':['brace|let',0],'january':['jan|u|ar|y',0],'february':['feb|ru|ar|y',0],'aquarium':['a|quar|i|um',1],'beautifully':['beau|ti|ful|ly',0],'amusement':['a|muse|ment',1],'diary':['di|a|ry',0]}
for k,v in FIX.items():
    if k in words: out[k]=v; heurw.discard(k)
for k in heurw:
    if out.get(k) and out[k][0]: out[k]=out[k][:2]+[1]
print(stats, len(out))
for w in ['pencil','backpack','eraser','banana','computer','elephant','beautiful','umbrella','yesterday','tomorrow','birthday','apple','ruler','about','because','animal','hamburger','basketball','understand','tiger']:
    print(w, out.get(w))
json.dump(out, open('/tmp/claude-0/s/196965481031/scratchpad/stress.json','w'), ensure_ascii=False, separators=(',',':'))
