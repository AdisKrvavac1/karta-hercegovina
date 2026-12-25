"""Rasterska podloga za cijelu Hercegovinu, blok po blok (z12 = 2048 px na z14)"""
import numpy as np,cv2,math,os,json,time,sys,functools
from pyproj import Transformer
from scipy.ndimage import gaussian_filter as G
from multiprocessing import Pool
import rasterio
from rasterio.merge import merge
from pak import pakuj,slika
cv2.setNumThreads(1);f=lambda a:a.astype('f4');S=lambda a,b,x:np.clip((x-a)/(b-a),0,1);S3='/home/claude/uz/s3/'
O=json.load(open('okvir.json'));X0,X1,Y0,Y1=O['o'];SK={tuple(b) for b in O['b']};Z=14;R=32;PI=20037508.342789244;res=2*PI/2**Z/512;RX,RN=601920.,4924420.
T=Transformer.from_crs(3857,32633,always_xy=True);LL=Transformer.from_crs(3857,4326,always_xy=True);D7='/mnt/user-data/uploads/Documents/Hercegovina 3D/podaci/izvor/dem_'
if not os.path.exists('dem.npy'):
  s=[rasterio.open(D7+n+'.tif') for n in('N42_00_E017','N42_00_E018','N43_00_E016','N43_00_E017','N43_00_E018','N44_00_E017','N44_00_E018')];d,t=merge(s,bounds=(16.84,42.25,18.999,44.13),res=(1/3600,1/3600),nodata=0);np.save('dem.npy',d[0].astype('f4'));json.dump([t.c,t.f,t.a,t.e],open('dem.json','w'))
dm=np.load('dem.npy',mmap_mode='r');dt=json.load(open('dem.json'))
rng=np.random.default_rng(4);sum_=lambda n,s:f(G(rng.normal(size=(n,n)).astype('f4'),s,mode='wrap'));nz=[(lambda q:q/q.std())(sum_(2048,s)) for s in(1.1,3.2,9.,40.)]
wrap=lambda a,y,x,h,w:np.take(np.take(a,np.arange(y,y+h)%2048,0),np.arange(x,x+w)%2048,1)
hx=lambda s:np.array([int(s[i:i+2],16) for i in(0,2,4)],'f4');pad=64;h=w=2048
def otvori(p):
  q=open(p,'rb').read();n=int.from_bytes(q[4:8],'little')+8;m=int.from_bytes(q[n+4:n+8],'little')+8;im=cv2.imdecode(np.frombuffer(q[:n],'u1'),1);H=cv2.imdecode(np.frombuffer(q[n:n+m],'u1'),1)
  mm=im[:1032,1032:];nn=im[1032:,:1032];return (f(H[...,2])*256+H[...,1])*.2,im[:1032,:1032],np.dstack([mm[...,2],mm[...,1],nn[...,2],nn[...,1],nn[...,0],mm[...,0]])
@functools.lru_cache(4)
def bt(i,j):p=f'{S3}b-{i}-{j}.webp';return otvori(p) if os.path.exists(p) else None
@functools.lru_cache(12)
def at(i,j):
  p=f'{S3}a-{i}-{j}.webp'
  if os.path.exists(p):return [q[4:-4,4:-4] for q in otvori(p)]
  b=bt(i//4,j//4)
  if b is None:return [np.zeros((1024,1024),'f4'),np.full((1024,1024,3),120,'u1'),np.zeros((1024,1024,6),'u1')]
  y,x=(j%4)*256+4,(i%4)*256+4;X,Y=np.meshgrid((np.arange(1024)+.5)/4-.5+x,(np.arange(1024)+.5)/4-.5+y);X=f(X);Y=f(Y);rm=lambda q,k:cv2.remap(q,X,Y,k,borderMode=cv2.BORDER_REPLICATE);return [rm(b[0],cv2.INTER_CUBIC),rm(b[1],cv2.INTER_LINEAR),np.dstack([rm(b[2][...,:3],1),rm(b[2][...,3:],1)])]
def blok(bl):
    bx,by=bl;x,y=(bx*4-X0)*512,(by*4-Y0)*512;pun=bl in SK
    gx=(np.arange(-3,68)*32)*res+(bx*4)*2*PI/2**Z-PI;gy=PI-(by*4)*2*PI/2**Z-(np.arange(-3,68)*32)*res;gX,gY=np.meshgrid(gx,gy);U,V=T.transform(gX,gY);lo,la=LL.transform(gX,gY)
    i0,i1,j0,j1=int((U.min()-RX)//7680),int((U.max()-RX)//7680),int((RN-V.max())//7680),int((RN-V.min())//7680);P_=[[at(i,j) for i in range(i0,i1+1)] for j in range(j0,j1+1)];A,C,M=[np.concatenate([np.concatenate([q[k] for q in r],1) for r in P_],0) for k in range(3)];x0=RX+i0*7680;y1=RN-j0*7680
    c0,c1=max(0,int((lo.min()-dt[0])/dt[2])-3),int((lo.max()-dt[0])/dt[2])+4;r0,r1=max(0,int((la.max()-dt[1])/dt[3])-3),int((la.min()-dt[1])/dt[3])+4;dl=np.ascontiguousarray(dm[r0:r1,c0:c1])
    mu,mv=f((U-x0)/7.5-.5),f((y1-V)/7.5-.5);du,dv=f((lo-dt[0])/dt[2]-.5-c0),f((la-dt[1])/dt[3]-.5-r0)
    yy,xx=np.mgrid[-pad:h+pad,-pad:w+pad].astype('f4');gxm=(xx+.5)/32+3;gym=(yy+.5)/32+3
    r=lambda a:cv2.remap(a,gxm,gym,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    a,b=r(mu),r(mv);e=cv2.remap(A,a,b,cv2.INTER_CUBIC);k=[f(cv2.remap(M[...,i],a,b,cv2.INTER_LINEAR))/255 for i in range(6)];c=np.maximum(f(cv2.remap(C,a,b,cv2.INTER_CUBIC)),0);g=cv2.remap(dm,r(du),r(dv),cv2.INTER_CUBIC);g=G(g,3.);_a=G(g,14.);_y,_x=np.gradient(_a,res*.726);_q=1-S(.05,.16,np.hypot(_x,_y));g=g*(1-_q)+_a*_q
    P=res*math.cos(math.radians(43.45));no=[wrap(q,int(y),int(x),h+2*pad,w+2*pad) for q in nz]
    def sj(z,az,al,ex):
      gy_,gx_=np.gradient(z,P);gx_=gx_*ex;gy_=gy_*ex;n=1/np.sqrt(1+gx_**2+gy_**2);az,al=np.radians(az),np.radians(al);return (-gx_*np.sin(az)*np.cos(al)+gy_*np.cos(az)*np.cos(al)+np.sin(al))*n
    tr,ro,vr,si,wo,ao=k;gl=G(g,6.);gy_,gx_=np.gradient(g,P);sl=np.hypot(gx_,gy_)
    sr=sj(g,315,42,1.25)*.62+sj(g,275,40,1.2)*.2+sj(g,5,45,1.2)*.18;kr=sj(gl,315,40,1.5);fi=sj(G(e,1.0),315,45,1.)
    sen=.55*sr+.45*kr # 0..1
    # boje podloge
    alt=S(300,1700,g)[...,None];tlo=hx('f3f3df')*(1-alt)+hx('f3f0e4')*alt
    tr2=S(.28,.62,tr+no[1]*.05)[...,None];ce=S(.3,.6,vr)[...,None];sum1=hx('c5ddab')*(1-ce)+hx('b1d0a4')*ce;kro=np.clip(1+.045*no[0]+.03*no[1],.8,1.15)[...,None]
    grm=np.clip(S(.03,.3,tr)-tr2[...,0],0,1)[...,None]*.6;v=tlo*(1-grm)+hx('dfe9c4')*grm;v=v*(1-tr2)+sum1*kro*tr2
    # stijena: siva + crtez iz finih oblika, samo na strmom i golom
    ste=np.clip(ro*S(.38,.8,sl)*1.35+S(.95,1.5,sl)*.8*(1-tr2[...,0]*.6)+ro*.22*S(700,1400,g),0,1)*(1-wo);cr=np.clip((.74-fi)*1.9,0,1)*ste;sv=np.clip((fi-.86)*3.2,0,1)*ste
    # crtez: osvijetljena i sjenovita strana svakog grebena
    fg=sj(G(e,.7),315,42,1.15);sr2=G(fg,7.);cz=np.clip((sr2-fg)*3.4+(.66-fg)*.9,0,1);sv=np.clip((fg-sr2)*3.+(fg-.8)*1.2,0,1)
    st3=ste[...,None];v=v*(1-.7*st3)+hx('dcdad3')*.7*st3;v=v*(1-.62*(cz*ste)[...,None])+hx('4d5260')*.62*(cz*ste)[...,None];v=v+(255-v)*.75*(sv*ste)[...,None]
    tac=S(1.0,1.35,no[1])*S(-.6,.2,no[0])*S(.35,.7,si)*(1-tr2[...,0]);v=v*(1-tac[...,None]*.5)+hx('8d877a')*tac[...,None]*.5
    # osvjetljenje: topla svjetla, hladne sjene
    d=(np.clip((.70-sen)/.62,0,1)**.9*(1-.45*ste))[...,None];l=np.clip((sen-.72)/.28,0,1)[...,None];v=v*(1-d*np.array([.36,.33,.24],'f4'));v=v+(np.array([255,252,236],'f4')-v)*l*.5;v*=(1-.10*(1-np.clip(ao,0,1)))[...,None]
    print("g",g.min(),g.max(),"wo",wo.mean(),"dl",dl.shape,dl.max(),du.min(),du.max(),dv.min(),dv.max(),r0,r1,c0,c1);sea=np.clip(((wo>.5)&(g<1.2)|(g<.25)).astype('f4'),0,1);sea=cv2.GaussianBlur(sea,(0,0),1.2)[...,None];v=v*(1-sea)+hx('9fd0ea')*sea
    ob=(slice(pad,pad+h),slice(pad,pad+w));REL_=np.clip(v,0,255)[ob][...,::-1].astype('u1')
    # snimak: Sentinel + reljef
    q=(c/255)**2*(1-tr2*.45)*(.35+.95*np.clip(sj(G(e,.8),300,45,1.),0,1))[...,None];q=np.where(wo[...,None]>.5,np.array([.10,.085,.03],'f4'),q);lu=q.mean(2,keepdims=True);q=np.maximum(lu+(q-lu)*1.25,0);q=((1-np.exp(-q*4.4))**(1/2.1))**.72*265;SAT_=cv2.resize(np.clip(q[ob],0,255).astype('u1'),(w//2,h//2),interpolation=cv2.INTER_AREA)
    # nagib
    de=cv2.resize(np.degrees(np.arctan(sl))[ob],(w//2,h//2),interpolation=cv2.INTER_AREA);n=np.zeros((h//2,w//2,4),'f4')
    for lo_,hi_,b_ in((30,35,'f6d53b'),(35,40,'f29a2e'),(40,45,'dd4b39'),(45,91,'8e4a9e')):m_=(de>=lo_)&(de<hi_);n[m_]=(*hx(b_)[::-1],165)
    NAG_=n.astype('u1');HM_=cv2.resize(g[ob],(w//8,h//8),interpolation=cv2.INTER_AREA)
    REL_=np.ascontiguousarray(REL_);ar=lambda a,n:cv2.resize(a,(n,n),interpolation=cv2.INTER_AREA)
    if pun:
      p={f'14/{bx*4+i}/{by*4+j}':slika(REL_[j*512:j*512+512,i*512:i*512+512],70) for i in range(4) for j in range(4)};q=ar(REL_,1024)
      for i in range(2):
        for j in range(2):p[f'13/{bx*2+i}/{by*2+j}']=slika(q[j*512:j*512+512,i*512:i*512+512],72)
      pakuj(f'p-{bx}-{by}',p)
      for n,im,kv in(('s',SAT_,72),('n',NAG_,55)):
        p={}
        for i in range(2):
          for j in range(2):
            t=im[j*512:j*512+512,i*512:i*512+512]
            if t.shape[2]==3 or t[...,3].any():p[f'13/{bx*2+i}/{by*2+j}']=slika(np.ascontiguousarray(t),kv)
        if p:pakuj(f'{n}-{bx}-{by}',p)
    return bl,ar(REL_,512),ar(SAT_,512),ar(NAG_,512),HM_
def niski(ime,im,kv):
  z=12;P={}
  while z>=7:
    k=2**(14-z);x0,x1,y0,y1=X0//k,-(-X1//k),Y0//k,-(-Y1//k);c=np.zeros(((y1-y0)*512,(x1-x0)*512,im.shape[2]),'u1')
    if ime!='n':c[:]=(226,240,243) if ime=='p' else (120,130,120)
    a,b=round((Y0/k-y0)*512),round((X0/k-x0)*512);c[a:a+im.shape[0],b:b+im.shape[1]]=im
    for i in range(x0,x1):
      for j in range(y0,y1):
        t=c[(j-y0)*512:(j-y0)*512+512,(i-x0)*512:(i-x0)*512+512]
        if ime!='n' or t[...,3].any():P[f'{z}/{i}/{j}']=slika(np.ascontiguousarray(t),kv)
    z-=1;im=cv2.resize(im,(im.shape[1]//2,im.shape[0]//2),interpolation=cv2.INTER_AREA)
  G_={}
  for k,v in P.items():
    z,x,y=map(int,k.split('/'));G_.setdefault('0' if z<=10 else f'm-{x>>(z-10)}-{y>>(z-10)}',{})[k]=v
  print(ime,[(k,sum(map(len,v.values()))//1000) for k,v in G_.items()][:6],flush=True)
  for k,v in G_.items():pakuj(ime+('0' if k=='0' else k),v)
if __name__=='__main__':
  t0=time.time();BL=[(a,b) for b in range(Y0//4,Y1//4) for a in range(X0//4,X1//4)]
  if len(sys.argv)>1:
    r=blok(tuple(map(int,sys.argv[1].split(','))));cv2.imwrite('/tmp/b.png',np.hstack(r[1:3]));print(time.time()-t0);sys.exit()
  W=(X1-X0)//4*512;H=(Y1-Y0)//4*512;L=[np.zeros((H,W,3),'u1'),np.zeros((H,W,3),'u1'),np.zeros((H,W,4),'u1')];HM=np.zeros((H//2,W//2),'f4')
  with Pool(2) as p:
    for n,(b,*r) in enumerate(p.imap_unordered(blok,BL,chunksize=4)):
      y,x=(b[1]-Y0//4)*512,(b[0]-X0//4)*512
      for a,q in zip(L,r):a[y:y+512,x:x+512]=q
      HM[y//2:y//2+256,x//2:x//2+256]=r[3]
      if n%60==0:print(n,len(BL),round(time.time()-t0),flush=True)
  for n,a,k in zip('psn',L,(74,74,58)):niski(n,a,k)
  for i in range(X0//16,X1//16):
    for j in range(Y0//16,Y1//16):
      if not any((i*4+a,j*4+b) in SK for a in range(4) for b in range(4)):continue
      v=np.round(np.maximum(HM[(j-Y0//16)*1024:(j-Y0//16)*1024+1024,(i-X0//16)*1024:(i-X0//16)*1024+1024],0)*2).astype('u2');open(f'site/h-{i}-{j}.webp','wb').write(slika(np.dstack([np.zeros_like(v),v&255,v>>8]).astype('u1'),101))
  np.save('hm.npy',HM);cv2.imwrite('/tmp/cijela.jpg',cv2.resize(L[0],(W//9,H//9),interpolation=cv2.INTER_AREA));print('gotovo',round(time.time()-t0))
