"""만든 조각(<폴더>/<sha1 앞 12자>.mp3)을 화면이 찾는 이름으로 listen/ 에 복사한다. 사용: python3 _src/listen/install.py <폴더>"""
import hashlib, json, os, re, shutil, sys
def clip_id(s):
    M = 0xffffffff; a, b = 0xdeadbeef, 0x41c6ce57
    u = s.encode('utf-16-le')
    for i in range(0, len(u), 2):
        c = u[i] | u[i + 1] << 8
        a = (a ^ c) * 2654435761 & M; b = (b ^ c) * 1597334677 & M
    x = ((a ^ a >> 16) * 2246822507 & M) ^ ((b ^ b >> 13) * 3266489909 & M)
    y = ((b ^ b >> 16) * 2246822507 & M) ^ ((x ^ x >> 13) * 3266489909 & M)
    return f'{y:08x}{x:08x}'
texts = set()
for f in ('index.html', 'test/index.html'):
    db = json.loads(re.search(r'id="dayData"[^>]*>(.*?)</script>', open(f, encoding='utf-8').read(), re.S).group(1))
    texts |= {i[0] for d in db['days'].values() for i in d['items']}
assert len({clip_id(t) for t in texts}) == len(texts)
os.makedirs('listen', exist_ok=True); miss = []
for t in texts:
    p = os.path.join(sys.argv[1], hashlib.sha1(t.encode()).hexdigest()[:12] + '.mp3')
    if os.path.exists(p): shutil.copyfile(p, f'listen/{clip_id(t)}.mp3')
    else: miss.append(t)
print('전체', len(texts), '없음', len(miss), miss[:10])
