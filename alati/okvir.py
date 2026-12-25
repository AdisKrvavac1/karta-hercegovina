import json,math,numpy as np,os
from pyproj import Transformer
T=Transformer.from_crs(32633,3857,always_xy=True);R=20037508.342789244;K=2**14;S3='/home/claude/uz/s3/'
S=set()
def dod(E,N):
  x,y=T.transform(E,N);S.add((int((x+R)/2/R*K)//4,int((R-y)/2/R*K)//4))
for q in json.load(open(S3+'rute.json'))['a']:
  i,j=map(int,q.split('-'))
  for u in np.linspace(.04,.96,7):
    for v in np.linspace(.04,.96,7):dod(601920+(i+u)*7680,4924420-(j+v)*7680)
n=len(S)
for f in os.listdir(S3+'r'):
  t=json.load(open(S3+'r/'+f))['t']
  for a,b in zip(t[::60],t[1::60]):
    for d in(-900,900):dod(732480+a+d,4824580-b);dod(732480+a,4824580-b+d)
print(n,len(S));X=[a for a,_ in S];Y=[b for _,b in S];x0,x1,y0,y1=min(X)//4*4,-(-(max(X)+1)//4)*4,min(Y)//4*4,-(-(max(Y)+1)//4)*4
L=lambda x,y,z:(x/2**z*360-180,math.degrees(math.atan(math.sinh(math.pi*(1-2*y/2**z)))));print(x0,x1,y0,y1,L(x0,y0,12),L(x1,y1,12))
json.dump(dict(o=[x0*4,x1*4,y0*4,y1*4],b=sorted(S)),open('okvir.json','w'))
