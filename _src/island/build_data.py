"""웨일리 아일랜드 데이터 만들기
game/data.js(Phonics·240), arcade/data.js(520·860), expedition/data.js(1240·1680)의 Day 단어·문장을
island/data.js 하나로 모은다. 소리는 녹음 파일이 있으면 그 이름을 같이 넣는다 (g: game/audio, a: arcade/audio).
실행: python3 _src/island/build_data.py  (저장소 루트에서)"""
import json

def load(path, start, end):
    s = open(path, encoding='utf-8').read()
    return json.loads(s[s.index(start):s.rindex(end) + 1])

game = load('game/data.js', '{', '}')
arcade = load('arcade/data.js', '[', ']')
exped = load('expedition/data.js', '[', ']')
aud = load('arcade/audio.js', '{', '}')

ZONES = {
    'phonics': ('Phonics', '산호 해변', 'arcade/img/bgSea.jpg'),
    'lv240': ('240', '별빛 바다', 'arcade/img/bgSky.jpg'),
    'lv520': ('520', '무지개 섬', 'arcade/img/bgSea.jpg'),
    'lv860': ('860', '화산 섬', 'arcade/img/bgLava.jpg'),
    'lv1240': ('1240', '해저 도시', 'expedition/img/bg_city.jpg'),
    'lv1680': ('1680', '심해 아레나', 'expedition/img/bg_abyss.jpg'),
}
out = []
for L in game['levels']:
    name, zone, bg = ZONES[L['id']]
    days = []
    for d in L['days']:
        ws = [[w['en'], w['ko'], w.get('p') or '', ('g:' + w['a']) if w.get('a') else ''] for w in d['words']]
        days.append([d['label'].replace('Vol.', 'V').replace(' Unit', ' U').replace(' Day', ' D'), ws, []])
    out.append({'id': L['id'], 'name': name, 'zone': zone, 'bg': bg, 'days': days})

def from_days(src, lid):
    name, zone, bg = ZONES[lid]
    days = []
    for d in [x for x in src if x['L'] == lid]:
        ws = [[w[0], w[1], '', ('a:' + aud[w[0]]) if w[0] in aud else ''] for w in d['w']]
        ss = [[s[0], s[1], ('a:' + aud[s[0]]) if s[0] in aud else ''] for s in d['s']]
        days.append(['V%d U%d D%d' % (d['v'], d['u'], d['d']), ws, ss])
    out.append({'id': lid, 'name': name, 'zone': zone, 'bg': bg, 'days': days})

for lid in ['lv520', 'lv860']: from_days(arcade, lid)
for lid in ['lv1240', 'lv1680']: from_days(exped, lid)

with open('island/data.js', 'w', encoding='utf-8') as f:
    f.write('/* 자동 생성: _src/island/build_data.py — 직접 고치지 마세요 */\nwindow.ISLAND_LEVELS=')
    json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    f.write(';\n')
for L in out:
    print(L['id'], len(L['days']), sum(len(d[1]) for d in L['days']), sum(len(d[2]) for d in L['days']))
