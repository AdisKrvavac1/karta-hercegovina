import pickle,json,math,numpy as np,collections,shutil,os
from vektpom import tr,ime,SAC
OK=json.load(open('okvir.json'));X0,X1,Y0,Y1=OK['o'];SK={tuple(b) for b in OK['b']};D='/home/claude/karta-hercegovina/javno/';Q=2048
O=pickle.load(open('/mnt/user-data/uploads/Documents/Hercegovina 3D/podaci/karta_osm_sve.pkl','rb'));del O['A'],O['N']
mark=collections.Counter()
for _,t,m in O['R']:
  if t.get('route') in('hiking','foot','walking'):
    for a,b,_ in m:
      if a=='w':mark[b]+=1
CL={'trunk':1,'primary':1,'primary_link':1,'trunk_link':1,'secondary':1,'secondary_link':1,'tertiary':2,'tertiary_link':2,'unclassified':2,'residential':3,'living_street':3,'service':3,'pedestrian':3,'track':4,'path':5,'footway':5,'bridleway':5,'steps':6,'via_ferrata':7,'cycleway':8}
E=[];deg=collections.Counter()
for i,t,p in O['W']:
  c=CL.get(t.get('highway'))
  if not c or t.get('access') in('no','private') and t.get('foot') not in('yes','designated','permissive') or t.get('area')=='yes' or t.get('foot')=='no':continue
  k=tr([a[1:] for a in p])
  if not any((int(x)//4,int(y)//4) in SK for x,y in k[::4]):continue
  k=np.round((k-[X0,Y0])*Q).astype(int).tolist();E.append((i,t,[a[0] for a in p],k,c))
  for a in p:deg[a[0]]+=1
  deg[p[0][0]]+=1;deg[p[-1][0]]+=1
gid={};C={}
def dio(x,y):return(X0+x//Q)//16,(Y0+y//Q)//16
def cv(c,v,xy):
  g=gid.setdefault(v,len(gid))
  if v not in c['m']:c['m'][v]=len(c['g']);c['g'].append(g);c['n']+=xy
  return c['m'][v]
for i,t,ids,k,cl in E:
  n=ime(t) or t.get('ref') or '';s=[0]
  for j in range(1,len(ids)):
    s.append(j)
    if deg[ids[j]]>1:
      if ids[s[0]]!=ids[j] or len(s)>2:
        c=C.setdefault(dio(*k[s[0]]),dict(m={},g=[],n=[],e=[],i=[],im={}))
        if n not in c['im']:c['im'][n]=len(c['i']);c['i'].append(n)
        d=[]
        for u,v in zip(s[1:-1],s):d+=[k[u][0]-k[v][0],k[u][1]-k[v][1]]
        c['e'].append([cv(c,ids[s[0]],k[s[0]]),cv(c,ids[j],k[j]),cl+(16 if mark[i] else 0),c['im'][n],SAC.get(t.get('sac_scale'),0)]+d)
      s=[j]
os.makedirs(D+'mreza',exist_ok=True);z=[]
for (a,b),c in C.items():
  json.dump({q:c[q] for q in('g','n','e','i')},open(D+f'mreza/{a}-{b}.json','w'),ensure_ascii=False,separators=(',',':'));z.append(os.path.getsize(D+f'mreza/{a}-{b}.json'))
json.dump([f'{a}-{b}' for a,b in sorted(C)],open(D+'mreza/spisak.json','w'));print(len(gid),sum(len(c['e']) for c in C.values()),len(C),sum(z)/1e6,max(z)/1e6)
