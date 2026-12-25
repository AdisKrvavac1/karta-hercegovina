"""F.pkl -> MVT plocice, zapakovane: v0 (z9-12), v-X-Y (z13-14 unutar z12). Format: kratki webp + ZKAR + duzina + indeks + podaci (gzip po plocici)"""
import pickle,json,numpy as np,shapely,gzip,struct,os,time,collections,cv2,sys
from shapely import geometry as g_,STRtree,ops
import mapbox_vector_tile as mvt
from multiprocessing import Pool
t0=time.time();OK_=json.load(open('okvir.json'));X0,X1,Y0,Y1=OK_['o'];SK={tuple(b) for b in OK_['b']};F=pickle.load(open('F.pkl','rb'));os.makedirs('site',exist_ok=True)
GL=cv2.imencode('.webp',np.zeros((1,1,3),'u1'))[1].tobytes()
def pakuj(ime,D):
  I={};b=b''
  for k,v in D.items():I[k]=[len(b),len(v)];b+=v
  j=json.dumps(I,separators=(',',':')).encode();open(f'site/{ime}.webp','wb').write(GL+b'ZKAR'+struct.pack('<I',len(j))+j+b);return len(b)
if __name__=='__main__' or True:
  L=collections.defaultdict(list)
  for s,z,g,p in F:
    if z==9 and (s=='mjesto' or s=='put' and p['c']<=2):z=7
    elif z==9:z=8
    L[s].append((z,g,p))
  SL={}
  for s,q in L.items():SL[s]=(np.array([a[0] for a in q]),np.array([a[1] for a in q],dtype=object),[a[2] for a in q])
def radi(z):
  out={};k=2**(14-z);R=128/4096
  for s,(mz,G,P) in SL.items():
    ix=np.where(mz<=z)[0]
    if s in('drvo','ograda') and z<14 or not len(ix):continue
    g=G[ix]
    if z<14 and s!='poi':
      tol=k*.5/4096*(2.2 if z<13 else 1.2)
      if g[0].geom_type!='Point':g=shapely.simplify(g,tol*(3 if s in('izo','zemlja') else 1),preserve_topology=s in('voda','zemlja'))
    elif z==14 and s=='izo':g=shapely.simplify(g,1.2/4096)
    T=STRtree(g);b=R*k*(1 if g[0].geom_type!='Point' else .9)
    for x in range(X0//k,-(-X1//k)):
      for y in range(Y0//k,-(-Y1//k)):
        if z>12 and (x>>(z-12),y>>(z-12)) not in SK:continue
        a=(x*k-b,y*k-b,(x+1)*k+b,(y+1)*k+b);h=np.sort(T.query(g_.box(*a)))
        if not len(h):continue
        c=shapely.clip_by_rect(g[h],*a);o=[]
        for i,q in zip(h,c):
          if q.is_empty:continue
          q=shapely.set_precision(shapely.transform(q,lambda v:(v-[x*k,y*k])/k*4096),1,mode='pointwise') if q.geom_type=='Point' or 'Line' in q.geom_type else shapely.transform(q,lambda v:np.round((v-[x*k,y*k])/k*4096))
          if q.is_empty or (s in('zgrada','zemlja','voda') and q.area<(6 if s=='zgrada' else 20)):continue
          p=P[ix[i]];o.append(dict(geometry=q,properties={a_:(int(b_) if isinstance(b_,(bool,np.bool_)) or (isinstance(b_,float) and b_==int(b_)) else b_) for a_,b_ in p.items() if not(z<13 and a_ in('s','oh','tel','web') )},**({'id':int(p['id'])} if 'id' in p and 0 else {})))
        if o:out.setdefault((x,y),[]).append(dict(name=s,features=o))
  r={}
  for (x,y),l in out.items():r[f'{z}/{x}/{y}']=gzip.compress(mvt.encode(l,default_options=dict(y_coord_down=True,extents=4096,on_invalid_geometry=mvt.encoder.on_invalid_geometry_make_valid if hasattr(mvt.encoder,'on_invalid_geometry_make_valid') else None)),9)
  print(z,len(r),sum(map(len,r.values()))/1e6,round(time.time()-t0),flush=True);return r
if __name__=='__main__':
  del F
  import gc;del L;gc.collect();gc.freeze();gc.disable();Q=[radi(z) for z in([int(q) for q in sys.argv[1:]] or [8,9,10,11,12,13,14])]
  A={k:v for q in Q for k,v in q.items()};G={}
  for k,v in A.items():
    z,x,y=map(int,k.split('/'));G.setdefault('v0' if z<=10 else f'vm-{x>>(z-10)}-{y>>(z-10)}' if z<=12 else f'v-{x>>(z-12)}-{y>>(z-12)}',{})[k]=v
  pickle.dump(A,open('A%s.pkl'%'_'.join(sys.argv[1:]),'wb'))
  M={k:pakuj(k,v) for k,v in G.items()};print(len(M),sum(M.values())/1e6,M['v0']/1e6,sorted(M.items(),key=lambda a:-a[1])[:6])
