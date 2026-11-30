"""웨일리 스피킹 '듣기' 소리: 데일리 듣기 하루치 원어민 음원(audio/<day>.mp3)을 문장·단어 조각으로 잘라
이미 있는 녹음(아케이드·카드·게임)과 합쳐 speak/audio-map.js 를 만든다.
- 하루 음원은 '문장들 → 단어들' 순서로 한 번씩 읽고 사이에 쉼이 있다 (_src/arcade/cut_audio.py 와 같은 방법)
- 이미 원어민 녹음이 있는 문장은 그대로 쓰고, 없는 것만 잘라 speak/audio/<키>.mp3 로 저장
- 쉼으로 나눈 조각 수가 그날 문장+단어 수와 다르면 그날은 건너뛴다 (그 문장은 기기 음성으로 대신)
실행: python3 _src/speak/build_audio.py  (저장소 루트에서)
"""
import hashlib, json, os, re, subprocess

def norm(t):
    t = t.lower().replace('’', "'").replace('‘', "'").replace('`', "'")
    t = re.sub(r"[^a-z0-9' ]+", ' ', t)
    return re.sub(r'\s+', ' ', t).strip()

html = open('index.html', encoding='utf-8').read()
db = json.loads(re.search(r'<script id="dayData" type="application/json">(.*?)</script>', html, re.S).group(1))

have = {}
def add(text, path):
    k = norm(text)
    if k and k not in have and os.path.exists(path): have[k] = '../' + path
def jsobj(path, name):
    t = open(path, encoding='utf-8').read()
    return json.loads(t[t.index('{'):t.rstrip().rstrip(';').rindex('}') + 1])
for t, h in jsobj('arcade/audio.js', 'ARCADE_AUD').items(): add(t, f'arcade/audio/{h}.mp3')
for f in ('cards/cards.js', 'cards/phonics-cards.js'):
    for l in jsobj(f, 'CARD_DATA')['levels']:
        for c in l['cards']:
            if c.get('aa'): add(c['a'], f"cards/audio/{c['aa']}.mp3")
            if c.get('qa') and c.get('qLang') == 'en': add(c['q'], f"cards/audio/{c['qa']}.mp3")
for l in jsobj('game/data.js', 'GAME_DATA')['levels']:
    for d in l['days']:
        for w in d['words']:
            if w.get('a'): add(w['en'], f"game/audio/{w['a']}.mp3")
print('existing native clips', len(have))

sha = lambda t: hashlib.sha1(t.encode()).hexdigest()[:16]
def dur(f): return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout)
def segs(f, db_, d):
    out = subprocess.run(['ffmpeg', '-hide_banner', '-i', f, '-af', f'silencedetect=noise={db_}dB:d={d}', '-f', 'null', '-'], capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', out)]; en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', out)]
    T = dur(f); cur = 0.0; res = []
    for a, b in zip(st, en + [T] * (len(st) - len(en))):
        if a - cur > 0.15: res.append((cur, a))
        cur = b
    if T - cur > 0.15: res.append((cur, T))
    return res

os.makedirs('speak/audio', exist_ok=True)
ok, skip, cut = 0, [], 0
for did, d in db['days'].items():
    texts = [it[0] for it in d['items']]
    need = [t for t in texts if norm(t) not in have]
    if not need: ok += 1; continue
    f = f'audio/{did}.mp3'
    if not os.path.exists(f): skip.append(did); continue
    got = None
    for db_ in (-35, -32, -38, -30, -40):
        for dd in (0.35, 0.3, 0.45, 0.25):
            sg = segs(f, db_, dd)
            if len(sg) == len(texts): got = sg; break
        if got: break
    if not got: skip.append(did); continue
    ok += 1
    for t, (a, b) in zip(texts, got):
        k = norm(t)
        if k in have: continue
        o = f'speak/audio/{sha(k)}.mp3'
        if not os.path.exists(o):
            a0 = max(0, a - .08)
            subprocess.run(['ffmpeg', '-v', 'quiet', '-y', '-ss', f'{a0:.3f}', '-t', f'{b - a0 + .15:.3f}', '-i', f, '-ac', '1', '-ar', '22050', '-b:a', '48k',
                            '-af', 'afade=t=in:d=0.02,areverse,afade=t=in:d=0.06,areverse', o])
            cut += 1
        have[k] = '../' + o

# 앱이 쓰는 것: 데일리 자료에 나오는 문장·단어만 (+ 그 안의 낱말 하나짜리)
want = set()
for d in db['days'].values():
    for it in d['items']: want.add(norm(it[0]))
amap = {k: v.replace('../', '', 0) for k, v in have.items() if k in want}
total = len(want); covered = len(amap)
open('speak/audio-map.js', 'w', encoding='utf-8').write('window.SPEAK_AUD=' + json.dumps(amap, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(f'days ok {ok} skip {len(skip)} new clips {cut} covered {covered}/{total} ({100*covered/total:.1f}%)')
print('skipped days sample', skip[:15])
