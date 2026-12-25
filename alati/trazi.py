import pickle,json,math,os,numpy as np
from scipy.spatial import cKDTree
F=pickle.load(open('F.pkl','rb'));OK=json.load(open('okvir.json'));X0,X1,Y0,Y1=OK['o'];SK={tuple(b) for b in OK['b']};S=[];vid=set();L=lambda x,y:(round(x/2**14*360-180,5),round(math.degrees(math.atan(math.sinh(math.pi*(1-2*y/2**14)))),5))
G=[(p['n'],g.x,g.y) for s,z,g,p in F if s=='mjesto' and p['k'] in('city','town')];KT=cKDTree([q[1:] for q in G])
for s,z,g,p in F:
  n=p.get('n')
  if not n or s not in('mjesto','vrh','poi','tok','oblik','voda','put'):continue
  if s=='put' and p['c'] not in(4,5,6,7):continue
  c=g.representative_point();x,y=c.x,c.y
  if (int(x)//4,int(y)//4) not in SK:continue
  k=p.get('c') if s=='poi' else p.get('k') if s=='mjesto' else s;gr=G[KT.query((x,y))[1]][0]
  key=(n.lower(),gr if s in('put','tok') else (round(x*4),round(y*4)))
  if key in vid:continue
  vid.add(key);r=[n,str(k),*L(x,y)];h=p.get('h') if s!='put' else 0
  if h or gr!=n:r.append(h or 0)
  if gr!=n:r.append(gr)
  S.append(r)
D='/home/claude/karta-hercegovina/javno/';json.dump(S,open(D+'trazi.json','w'),ensure_ascii=False,separators=(',',':'));print(len(S),os.path.getsize(D+'trazi.json'),[g[0] for g in G])
