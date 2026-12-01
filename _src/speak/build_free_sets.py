"""자유 학습 문장 세트: 교재(데일리 자료) 문장 가운데 원어민 녹음과 휴대폰 채점 사전이 모두 있는 것만 골라
주제 × 레벨로 6문장씩 묶는다. → speak/free-sets.js
실행: python3 _src/speak/build_free_sets.py (저장소 루트, build_audio.py 뒤에)"""
import json, re, collections

html = open('index.html', encoding='utf-8').read()
db = json.loads(re.search(r'<script id="dayData" type="application/json">(.*?)</script>', html, re.S).group(1))
amap = json.loads(open('speak/audio-map.js', encoding='utf-8').read().split('=', 1)[1].rstrip().rstrip(';'))
lex = json.load(open('speak/model/lexicon-ipa.json', encoding='utf-8'))

def norm(t):
    t = t.lower().replace('’', "'"); t = re.sub(r"[^a-z0-9' ]+", ' ', t); return re.sub(r'\s+', ' ', t).strip()

THEMES = [
    ('animals', 'Animal Friends', '동물', '🐶', 'cat cats dog dogs bird birds fish rabbit lion lions elephant elephants monkey monkeys pet pets tiger horse cow pig duck bear zoo'),
    ('food', 'Yummy Food', '음식', '🍎', 'eat eats ate apple apples pizza milk bread lunch breakfast dinner juice hungry cake cookies sandwich rice soup banana bananas food delicious'),
    ('school', 'At School', '학교', '🏫', 'school teacher class classroom book books pencil homework desk student students library test'),
    ('family', 'My Family', '가족', '👨‍👩‍👧', 'mom dad mother father sister brother grandma grandmother grandpa grandfather family baby uncle aunt cousin parents'),
    ('weather', 'Weather & Seasons', '날씨', '☀️', 'rain rainy sunny snow snowy cold hot weather summer winter spring fall windy cloudy warm'),
    ('day', 'My Day', '하루 일과', '⏰', 'morning night sleep bed wash brush up o\'clock breakfast home every day usually always'),
    ('hobby', 'Fun & Hobbies', '취미', '⚽', 'play plays soccer baseball basketball swim swimming sing dance piano guitar draw games bike ride movie'),
    ('feel', 'How I Feel', '감정', '😊', 'happy sad angry tired scared excited feel feels bored sleepy sick worried glad'),
    ('places', 'Places to Go', '장소', '🗺️', 'park beach library museum visit trip store market hospital town city went go travel'),
    ('clothes', 'What I Wear', '옷', '👕', 'shirt skirt socks shoes hat wear wearing jacket pants dress cap coat sweater'),
]
LEVELS = [('phonics', '파닉스', '기초'), ('lv240', '240', '기초'), ('lv520', '520', '초급'), ('lv860', '860', '초급'),
          ('lv1240', '1240', '중급'), ('lv1680', '1680', '중급')]

pool = collections.defaultdict(list)
seen = set()
for did, d in db['days'].items():
    for it in d['items']:
        if it[2] != 'sent': continue
        k = norm(it[0])
        if k in seen or k not in amap or not all(w in lex for w in k.split()): continue
        seen.add(k)
        pool[d['L']].append((it[0], it[1], set(k.split())))

sets = []
for L, short, diff in LEVELS:
    for tid, title, ko, emo, kw in THEMES:
        keys = set(kw.split())
        hits = [s for s in pool[L] if s[2] & keys and not s[0].endswith('?')]
        qs = [s for s in pool[L] if s[2] & keys and s[0].endswith('?')]
        pick, used = [], set()
        for s in hits + qs:  # 서술문 먼저, 비슷한 문장은 피해서
            sig = ' '.join(sorted(s[2] & keys))
            if s[0] in used or (len(pick) < 4 and sig in [x[3] for x in pick]): continue
            pick.append((s[0], s[1], s[2], sig)); used.add(s[0])
            if len(pick) == 6: break
        if len(pick) < 6: continue
        sets.append({'id': f'{L}-{tid}', 'title': title, 'ko': ko, 'emoji': emo, 'level': short, 'diff': diff,
                     'items': [[p[0], p[1]] for p in pick]})
open('speak/free-sets.js', 'w', encoding='utf-8').write('window.FREE_SETS=' + json.dumps(sets, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('sets', len(sets), collections.Counter(s['level'] for s in sets))
for s in sets[:3]: print(s['level'], s['title'], [i[0] for i in s['items']])
