"""Lit le bulletin avalanche officiel (PDF Météo-France) : indice, altitude, situation, tendance. Usage : bra.py fichier.pdf... ou bra.py --ecrire sortie.json"""
import re,sys,json
MO={'faible':1,'limité':2,'marqué':3,'fort':4,'très fort':5};MOIS='janvier février mars avril mai juin juillet août septembre octobre novembre décembre'.split()
def date(j,mois,an=None,ref=None):
    k=MOIS.index(mois.lower())+1
    if an is None:an=int(ref[:4])+(1 if k<int(ref[5:7]) else 0)
    return f'{int(an)}-{k:02d}-{int(j):02d}'
def lit(t):
    t=t.replace('\ufeff','');M='|'.join(MOIS);r=re.search(rf'Rédigé le \w+ (\d+)(?:er)? ({M}) (\d{{4}})',t,re.I);red=date(*r.groups())
    v=re.search(rf'Estimation des risques pour le :\s*\w+ (\d+)(?:er)? ({M})\s*(.*?)\n\s*\d',t,re.I|re.S);T=re.search(rf'Tendance du \w+ (\d+)(?:er)? ({M})\s*\n\s*Indice de risque ([^\n]+)',t,re.I)
    B=t[t.find('Estimation des risques'):];B=B[:B.find('Stabilité du manteau')];MOT=r'très fort|faible|limité|marqué|fort'
    n=lambda x:max([MO[w] for w in re.findall(MOT,x.lower())],default=None)
    a=re.search(r'Au-dess?us de (\d{4}) ?m,? *(?:l.)?indice de risque ([^,.]+), *(?:plus bas|en[- ]dessous)[^.]*?indice(?: de risque)? ([^.]+)\.',B,re.I|re.S);u=re.search(r'(?:^|\n) *Indice de risque ([^.]+)\.',B,re.I)
    if a:haut,bas,ph=n(a[2]),n(a[3]),a[0]
    else:
        ph=u[0] if u else next(l for l in B.split('\n') if 'indice' in l.lower());haut=bas=n(ph)
    ph=re.sub(r'\s+',' ',ph).strip()
    s=re.search(r'Situation avalancheuse typique :\s*(.*?)Déclenchements',t,re.S);typ=[x for x in('neige fraîche','neige ventée','couche fragile persistante','neige humide','avalanches de fond') if s and x[1:] in s[1].lower()]
    pl=re.search(r'provoqués\s*:.{0,40}?au[- ]dessus de (\d{4})',t[t.find('Situation aval'):],re.I|re.S)
    return dict(redige=red,jour=date(v[1],v[2],ref=red),titre=re.sub(r'\s+',' ',v[3]).strip().capitalize() if v else '',haut=haut,bas=bas,alt=int(a[1]) if a and haut!=bas else None,phrase=ph,types=typ,plaques=int(pl[1]) if pl else None,suite=dict(jour=date(T[1],T[2],ref=red),indice=n(T[3])) if T else None)
def texte(b):
    import pymupdf
    return '\n'.join(p.get_text() for p in pymupdf.open(stream=b,filetype='pdf'))
if __name__=='__main__':
    if sys.argv[1]=='--ecrire':
        import urllib.request as U
        b=U.urlopen(U.Request('https://www.chamonix.com/bulletin-avalanche/BRA_MONT-BLANC.pdf',headers={'User-Agent':'Mozilla/5.0'}),timeout=40).read();d=lit(texte(b));assert 1<=d['haut']<=5;json.dump(d,open(sys.argv[2],'w',encoding='utf8'),ensure_ascii=False,indent=1);print(d['jour'],d['haut'])
    else:
        sys.stdout.reconfigure(encoding='utf8')
        for f in sys.argv[1:]:
            try:d=lit(texte(open(f,'rb').read()));print(f[-14:-4],d)
            except Exception as e:print(f[-14:-4],'ERREUR',repr(e))
