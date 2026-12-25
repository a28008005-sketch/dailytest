from items import U
from misaki import en
import re
D={'earring':'ˈɪɹˌɪŋ','earrings':'ˈɪɹˌɪŋz','Nicole':'nɪkˈOl','Koo':'kˈu','Brody':'bɹˈOdi',"Brody's":'bɹˈOdiz','Andy':'ˈændi','Kyle':'kˈIl','Emily':'ˈɛməli',"Emily's":'ˈɛməliz','Annie':'ˈæni','donuts':'dˈOnˌʌts','donut':'dˈOnˌʌt',"Ava's":'ˈAvəz','treehouse':'tɹˈihˌWs','sandcastles':'sˈændkˌæsᵊlz','sandcastle':'sˈændkˌæsᵊl','broccoli':'bɹˈɑkəli','Linda':'lˈɪndə','blonde':'blˈɑnd','Brian':'bɹˈIən',"Brian's":'bɹˈIənz','Darcy':'dˈɑɹsi','Risa':'ɹˈisə','Jeremy':'ʤˈɛɹəmi','Eiffel':'ˈIfᵊl','Ferris':'fˈɛɹɪs','Luohu':'lwˈOhˌu','cellphone':'sˈɛlfˌOn','seatbelt':'sˈitbˌɛlt','Joan':'ʤˈOn','spaceflights':'spˈAsflˌIts','Julie':'ʤˈuli','worshipped':'wˈɜɹʃəpt'}
FIX={'A princess lives in the castle.':('lˈIvz','lˈɪvz'),'close':('klˈOs','klˈOz'),'I read books in my treehouse.':('ɹˈɛd','ɹˈid'),'read a book':('ɹˈɛd','ɹˈid'),'read a newspaper':('ɹˈɛd','ɹˈid'),'Where is he live?':('lˈIv','lˈɪv'),'bow tie':('bˈW','bˈO'),'bow':('bˈO','bˈW'),'graduate':('ɡɹˈæʤəwət','ɡɹˈæʤuˌAt'),'separate':('sˈɛpəɹət','sˈɛpəɹˌAt'),'increase':('ˈɪnkɹˌis','ɪnkɹˈis'),'Did you choose a medium to use?':('jˈus','jˈuz'),'Have you read the novel?':('ɹˈid','ɹˈɛd')}
oov=set()
def fb(tk):
    if tk.text in D: return (D[tk.text],4)
    oov.add(tk.text); return ('',1)
g=en.G2P(trf=False,british=False,fallback=fb)
def say(t):
    s=t.replace('’',"'").replace('‘',"'").replace(' ~ ',', ')
    s=re.sub(r'\b(\d+):30',lambda m:{'6':'six','7':'seven','8':'eight'}[m[1]]+' thirty',s)
    s=s.strip()
    if not re.search(r'[.!?]"?$',s): s+='.'
    return s
def phon(t):
    p=g(say(t))[0]
    if t in FIX:
        a,b=FIX[t]; assert a in p or b in p,(t,p); p=p if b in p else p.replace(a,b)
    return p
