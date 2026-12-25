import json,re
def load(f):
    s=open(f,encoding='utf8').read()
    return json.loads(re.search(r'id="dayData"[^>]*>(.*?)</script>',s,re.S).group(1))
import os
R=os.path.dirname(os.path.abspath(__file__))+'/../../'
A=load(R+'index.html');B=load(R+'test/index.html')
U={}
for D in(A,B):
    for d in D['days'].values():
        for en,ko,k in d['items']: U.setdefault(en,{'ko':set(),'k':k,'L':set()}); U[en]['ko'].add(ko); U[en]['L'].add(d['L'])
