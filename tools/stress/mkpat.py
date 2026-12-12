"""교재 문장마다 원어민식 문장 강세를 미리 계산한다 (spaCy 품사·문장 구조 분석).
코드(띄어쓰기 단위 낱말마다): 0 약하게(작게) · n 보통(점 없음, 합성어 뒷말) · 1 힘주어 · 2 그 구간의 가장 센 곳(핵강세)
"""
import json, re, sys
import spacy
nlp = spacy.load('en_core_web_sm')

STRESS_POS = {'NOUN', 'PROPN', 'NUM', 'ADJ', 'INTJ', 'VERB'}
DEMO = {'this', 'that', 'these', 'those'}
STRONG_PRON = DEMO | {'mine', 'yours', 'hers', 'ours', 'theirs', 'myself', 'yourself', 'himself', 'herself', 'itself', 'ourselves', 'themselves',
                      'something', 'anything', 'nothing', 'everything', 'someone', 'anyone', 'everyone', 'nobody', 'somebody', 'everybody', 'anybody', 'one'}
STRONG_DET = DEMO | {'no', 'every', 'all', 'both', 'each', 'another', 'other', 'any', 'much', 'many', 'more', 'most', 'few', 'little', 'which', 'what', 'whose'}
WEAK_ADV = {'there', 'then', 'just', 'so'} # 'so' 는 문장 끝(I think so)일 때만 아래에서 다시 세게
# 합성어인데 뒷말이 센 것 (재료·시간·특정 짝)
RIGHT_MOD = {'feather', 'paper', 'plastic', 'glass', 'metal', 'cotton', 'gold', 'silver', 'leather', 'wool', 'stone', 'wooden', 'chocolate', 'cheese', 'brick',
             'morning', 'afternoon', 'evening', 'night', 'summer', 'winter', 'spring', 'fall', 'autumn', 'weekend', 'christmas',
             'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'school', 'kitchen', 'home', 'city', 'town', 'family', 'field'}
RIGHT_PAIR = {('ice', 'cream'), ('apple', 'pie'), ('new', 'year'), ('english', 'teacher'), ('math', 'teacher'), ('science', 'teacher'), ('music', 'teacher'), ('art', 'teacher')}
# 'school bus', 'school bag', 'school uniform' 은 앞이 세다 → RIGHT_MOD 의 school 예외
LEFT_PAIR = {('school', 'bus'), ('school', 'bag'), ('school', 'uniform'), ('school', 'year'), ('home', 'work'), ('kitchen', 'sink'), ('field', 'trip'), ('home', 'run'), ('family', 'tree'), ('city', 'hall')}
NOUNY = {'NOUN', 'PROPN'}
VBG_COMPOUND = {'swimming', 'dining', 'living', 'sleeping', 'washing', 'waiting', 'running', 'drawing', 'reading', 'shopping', 'parking', 'cooking', 'baking', 'boxing', 'diving', 'fishing', 'camping', 'skating', 'climbing', 'dancing', 'singing', 'writing', 'walking', 'hiking', 'jumping', 'sewing', 'chewing', 'frying', 'washing', 'changing', 'meeting', 'dressing', 'spelling', 'birthday'}


def tok_code(t, toks):
    lw = t.lower_
    if t.is_punct or t.is_space: return None
    nxt = next((x for x in toks[t.i + 1:] if not x.is_space), None)
    clause_end = nxt is None or nxt.is_punct
    if t.tag_ in ('WP', 'WRB', 'WDT', 'WP$'): return '1'
    if t.dep_ == 'neg' or lw in ("n't", 'not', 'never'): return '1'
    if t.pos_ == 'AUX':
        if lw in ("'s", "'re", "'m", "'ll", "'ve", "'d"): return '0'
        return '1' if clause_end else '0' # Yes, I can. / Yes, it is.
    if lw == 'let' and nxt is not None and nxt.lower_ == "'s": return '0'
    if t.pos_ == 'VERB':
        if lw in ('be', 'is', 'am', 'are', 'was', 'were'): return '0'
        return '1'
    if t.pos_ == 'PRON':
        return '1' if lw in STRONG_PRON and not (lw in DEMO and t.dep_ == 'nsubj' and not clause_end and False) else '0'
    if t.pos_ == 'DET': return '1' if lw in STRONG_DET else '0'
    if t.pos_ == 'ADP':
        if t.dep_ == 'prt': return '1' # get UP, put ON
        return '1' if clause_end else '0' # Where are you FROM?
    if t.pos_ == 'ADV':
        if lw == 'so': return '1' if clause_end else '0'
        if lw in WEAK_ADV and t.dep_ in ('expl', 'advmod') and lw == 'there' and t.dep_ == 'expl': return '0'
        if lw in ('just',): return '0'
        return '1'
    if t.pos_ == 'PART':
        if t.dep_ == 'prt': return '1'
        return '0' # to
    if t.pos_ in ('CCONJ', 'SCONJ'): return '0'
    if t.pos_ in STRESS_POS: return '1'
    if t.pos_ == 'X' or t.pos_ == 'SYM': return '1'
    return '0'


def analyse(sent):
    doc = nlp(sent)
    toks = list(doc)
    code = {t.i: tok_code(t, toks) for t in toks}
    # 합성어: 앞말 + 머리말(명사)
    for t in toks:
        if code.get(t.i) is None: continue
        h = t.head
        is_comp = (t.dep_ == 'compound' and t.pos_ == 'NOUN' and h.pos_ == 'NOUN') or \
                  (t.lower_ in VBG_COMPOUND and t.dep_ in ('compound', 'amod', 'nmod') and h.pos_ == 'NOUN')
        if not is_comp or h.i != t.i + 1: continue
        pair = (t.lower_, h.lower_)
        right = (pair in RIGHT_PAIR or t.lower_ in RIGHT_MOD) and pair not in LEFT_PAIR
        if right: code[t.i] = 'n'; code[h.i] = '1'
        else: code[t.i] = '1'; code[h.i] = 'n'
    # 핵강세: 쉼표·마침표로 나뉜 구간마다 마지막으로 센 곳
    seg = []
    def close():
        for j in reversed(seg):
            if code.get(j) == '1': code[j] = '2'; break
        seg.clear()
    for t in toks:
        if t.is_punct and t.text in ',.!?;:': close()
        elif code.get(t.i) is not None: seg.append(t.i)
    close()
    # 띄어쓰기 낱말로 합치기 (it's = it + 's → 약, don't = do + n't → 셈)
    rank = {'0': 0, 'n': 1, '1': 2, '2': 3}
    words = []
    for m in re.finditer(r'\S+', sent):
        a, b = m.start(), m.end()
        cs = [code[t.i] for t in toks if code.get(t.i) is not None and t.idx < b and t.idx + len(t.text) > a]
        words.append(max(cs, key=lambda c: rank[c]) if cs else '0')
    return ''.join(words)


def norm(s): return re.sub(r'\s+', ' ', s.strip().lower().replace('’', "'"))


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'test':
        for s in sys.argv[2:]:
            p = analyse(s); print(s, '=>', ' '.join(w + ('' if c == '0' else {'n': '·', '1': '*', '2': '**'}[c]) for w, c in zip(s.split(), p)))
        sys.exit()
    sents = json.load(open(sys.argv[1]))
    out = {}
    for s in sents: out[norm(s)] = analyse(s)
    comp = sorted({' '.join(k) for k in []})
    json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, separators=(',', ':'))
    print(len(out))
