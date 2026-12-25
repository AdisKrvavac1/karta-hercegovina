import json,os,shutil,glob,math,numpy as np
from shapely import LineString
from pyproj import Transformer
S='/home/claude/uz/s3/';D='/home/claude/karta-hercegovina/javno/';os.makedirs(D+'3d',exist_ok=True);os.makedirs(D+'foto',exist_ok=True);os.makedirs(D+'r',exist_ok=True)
for f in glob.glob(S+'*.webp'):shutil.copy(f,D+'3d/')
for f in('prikaz.js','dio.html','stil.css'):shutil.copy('/home/claude/k2/site/3d/'+f,D+'3d/')
r=json.load(open(S+'rute.json'));r['b']=sorted(os.path.basename(p)[2:-5] for p in glob.glob(S+'b-*'));json.dump(r,open(D+'3d/rute.json','w'),ensure_ascii=False,separators=(',',':'))
T=json.load(open('/home/claude/ture-hercegovine-3d/javno/assets/ture.json'));TT=Transformer.from_crs(32633,4326,always_xy=True);R=[];FO={}
for t in T['ture']:
  J=json.load(open(f"{S}r/{t['id']}.json"));shutil.copy(f"{S}r/{t['id']}.json",D+'r/');a=np.array(J['t']).reshape(-1,2);lo,la=TT.transform(a[:,0]+732480,4824580-a[:,1]);g=[[round(x,6),round(y,6)] for x,y in LineString(np.c_[lo,la]).simplify(.00003).coords]
  for c in t['cp']:
    f=c.get('f')
    if f and f in T['foto']:FO[f]=T['foto'][f];shutil.copy('/home/claude/ture-hercegovine-3d/javno/'+FO[f]['u'],D+'foto/')
  R.append({**{k:t.get(k) for k in('id','n','v','pod','regija','opis','km','up','dn','max','min','sati','trajanje','tez','sez','podl','napomena','cp','pr','prib','op','izv')},'g':g})
json.dump(dict(ture=R,foto={k:dict(v,u='foto/'+v['u'].split('/')[-1]) for k,v in FO.items()}),open(D+'ture.json','w'),ensure_ascii=False,separators=(',',':'));print(len(R),len(FO),os.path.getsize(D+'ture.json'),sorted({t['tez'] for t in R}))
