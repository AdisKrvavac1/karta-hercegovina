"""Mirna podloga (glavni izgled karte), iz gotovih paketa p, pm i h u javno/. Izvorni snimci ne trebaju.
Visine za rub karte, gdje nema paketa h, su iz Copernicus DEM GLO-30: python3 alati/mirna.py <mapa s .tif>
Pravi pakete b (z13, z14), bm (z11, z12) i b0 (z7 do z10). Poslije pokreni alati/paketi.py."""
import base64,functools,json,pathlib,struct,sys,time
import cv2,numpy as np
from multiprocessing import Pool
J=pathlib.Path(__file__).resolve().parent.parent/'javno'
X0,X1,Y0,Y1=2240,2264,1488,1516 # z12, cijela karta
PRAZ=base64.b64decode('UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==')
cv2.setNumThreads(1)
S=lambda a,b,x:np.clip((x-a)/(b-a),0,1)
G=lambda a,s:cv2.GaussianBlur(a,(0,0),s)
hx=lambda q:np.array([int(q[i:i+2],16) for i in(4,2,0)],'f4') # BGR
@functools.lru_cache(12)
def paket(n):
  f=J/f'{n}.webp'
  if not f.exists():return None
  b=f.read_bytes();o=struct.unpack('<I',b[4:8])[0]+8;l=struct.unpack('<I',b[o+4:o+8])[0];return json.loads(b[o+8:o+8+l]),b,o+8+l
def pakuj(n,D):
  I={};B=b''
  for k,v in D.items():I[k]=[len(B),len(v)];B+=v
  j=json.dumps(I,separators=(',',':')).encode();j+=b' '*(len(j)%2);B+=b'\0'*(len(B)%2);(J/f'{n}.webp').write_bytes(PRAZ+b'ZKAR'+struct.pack('<I',len(j))+j+B)
def plocica(z,x,y):
  P=paket(f'p-{x>>(z-12)}-{y>>(z-12)}' if z>12 else f'pm-{x>>(z-10)}-{y>>(z-10)}');e=P and P[0].get(f'{z}/{x}/{y}')
  return cv2.imdecode(np.frombuffer(P[1],'u1',e[1],P[2]+e[0]),1) if e else None
RUB=None # visine cijele karte na z10 (1024 px po plocici), gdje nema h
@functools.lru_cache(9)
def vis(a,b):
  f=J/f'h-{a}-{b}.webp'
  if f.exists():t=cv2.imread(str(f),1).astype('f4');return (t[...,2]*256+t[...,1])/2
  if RUB is None:return np.zeros((1024,1024),'f4')
  i,j=(a-X0//4)*1024,(b-Y0//4)*1024
  return np.asarray(RUB[j:j+1024,i:i+1024]) if 0<=i<RUB.shape[1] and 0<=j<RUB.shape[0] else np.zeros((1024,1024),'f4')
def boji(im,h,z):
  """im: stara podloga (BGR), h: visine iste velicine, z: zum. Sirine su u pikselima z14."""
  k=2.**(z-14);g=lambda a,s:G(a,s*k) if s*k>.35 else a;P=2*20037508.34/2**z/512*np.cos(np.radians(43.35))
  def grad(q):y,x=np.gradient(q,P);return y,x
  def sj(q,az,al,ex):gy,gx=grad(q);gx=gx*ex;gy=gy*ex;n=1/np.sqrt(1+gx*gx+gy*gy);a,l=np.radians(az),np.radians(al);return (-gx*np.sin(a)*np.cos(l)+gy*np.cos(a)*np.cos(l)+np.sin(l))*n
  s=.65*sj(g(h,7),315,45,1.25)+.35*sj(g(h,28),315,42,1.6);gy,gx=grad(g(h,6));nag=np.hypot(gx,gy)
  c=im.astype('f4');zel=(2*c[...,1]-c[...,0]-c[...,2])/(c.sum(2)+1);suma=S(.064,.080,g(zel,5))[...,None]
  v=hx('ebeee3')*(1-suma)+hx('d3e6c6')*suma
  st=(S(.8,1.3,nag)*(1-.6*suma[...,0]))[...,None];v=v*(1-.55*st)+hx('d5d7d0')*.55*st
  lum=c.mean(2);crt=(np.clip(g(lum-g(lum,18),1.2),-75,45)*S(.7,1.05,nag)*(1-.7*suma[...,0]))[...,None] # crtez stijena iz stare podloge
  d=(S(.70,.08,s)**1.1)[...,None];l=S(.74,1,s)[...,None];v=v*(1-d*np.array([.29,.26,.30],'f4'))+crt*.8;v=v+(255-v)*l*.38
  mo=g(((c[...,0]-c[...,2]>45)&(h<30)).astype('f4'),1.5)[...,None];v=v*(1-mo)+hx('a8d6ee')*mo # more
  return np.clip(v,0,255).astype('u1')
def povrs(z,x,y,n,rub):
  """n x n plocica zuma z od (x,y), s rubom u pikselima; vraca (podloga, visine)"""
  N=n*512;R=-(-rub//512);im=np.full(((n+2*R)*512,)*2+(3,),0,'u1');ima=np.zeros((n+2*R,)*2,bool)
  for i in range(n+2*R):
    for j in range(n+2*R):
      t=plocica(z,x-R+i,y-R+j)
      if t is not None:im[j*512:j*512+512,i*512:i*512+512]=t;ima[j,i]=True
  u=R*512-rub;im=im[u:u+N+2*rub,u:u+N+2*rub]
  if not ima.all(): # preko ivice karte ponovi zadnji red
    m=np.repeat(np.repeat(ima,512,0),512,1)[u:u+N+2*rub,u:u+N+2*rub];y0,x0=np.where(m);jj,ii=np.mgrid[:m.shape[0],:m.shape[1]]
    im=im[np.clip(jj,y0.min(),y0.max()),np.clip(ii,x0.min(),x0.max())]
  f=2**(z-10);q=1024/f/512 # piksela visina po pikselu karte
  a0,b0=(x-rub/512)/f,(y-rub/512)/f;a1,b1=(x+n+rub/512)/f,(y+n+rub/512)/f;A,B=range(int(a0),int(a1)+1),range(int(b0),int(b1)+1)
  H=np.concatenate([np.concatenate([vis(a,b) for a in A],1) for b in B],0);px=(np.arange(N+2*rub)+.5)*q-.5
  mx,my=np.meshgrid((px+(a0-A[0])*1024).astype('f4'),(px+(b0-B[0])*1024).astype('f4'));return im,cv2.remap(H,mx,my,cv2.INTER_CUBIC if q<1 else cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
def web(a,q):return cv2.imencode('.webp',np.ascontiguousarray(a),[cv2.IMWRITE_WEBP_QUALITY,q])[1].tobytes()
pola=lambda a:cv2.resize(a,(a.shape[1]//2,a.shape[0]//2),interpolation=cv2.INTER_AREA)
def isjeci(a,z,x,y,q):return{f'{z}/{x+i}/{y+j}':web(a[j*512:j*512+512,i*512:i*512+512],q) for i in range(a.shape[1]//512) for j in range(a.shape[0]//512)}
def blok(b):
  x,y=b;r=96;im,h=povrs(14,x*4,y*4,4,r);v=boji(im,h,14)[r:-r,r:-r];pakuj(f'b-{x}-{y}',{**isjeci(v,14,x*4,y*4,72),**isjeci(pola(v),13,x*2,y*2,76)})
def srednji(b):
  a,c=b;r=48;im,h=povrs(12,a*4,c*4,4,r);v=boji(im,h,12)[r:-r,r:-r];w=pola(v);pakuj(f'bm-{a}-{c}',{**isjeci(v,12,a*4,c*4,80),**isjeci(w,11,a*2,c*2,80)});return a,c,pola(w)
def poc(rub):
  global RUB
  if rub:RUB=np.load(rub,mmap_mode='r')
def rubne(mapa):
  import rasterio
  from rasterio.merge import merge
  from rasterio.warp import reproject,Resampling
  s=[rasterio.open(f) for f in sorted(pathlib.Path(mapa).glob('*.tif'))];d,t=merge(s,nodata=0);C=40075016.685578488;r=C/2**12/256;o=np.zeros(((Y1-Y0)*256,(X1-X0)*256),'f4')
  reproject(d[0],o,src_transform=t,src_crs=s[0].crs,dst_transform=rasterio.transform.from_origin(X0*r*256-C/2,C/2-Y0*r*256,r,r),dst_crs='EPSG:3857',resampling=Resampling.bilinear);f=pathlib.Path(mapa)/'rub.npy';np.save(f,o);return str(f)
if __name__=='__main__':
  t0=time.time();rub=rubne(sys.argv[1]) if len(sys.argv)>1 else None
  BL=sorted(tuple(map(int,f.stem.split('-')[1:])) for f in J.glob('p-*-*.webp'));M=[(a,c) for a in range(X0//4,X1//4) for c in range(Y0//4,Y1//4)]
  L=np.zeros(((Y1-Y0)*128,(X1-X0)*128,3),'u1') # z10
  with Pool(4,poc,(rub,)) as p:
    for a,c,v in p.imap_unordered(srednji,M):j,i=(c-Y0//4)*512,(a-X0//4)*512;L[j:j+512,i:i+512]=v
    print('z11 i z12',round(time.time()-t0),flush=True)
    for n,_ in enumerate(p.imap_unordered(blok,BL),1):
      if n%60==0:print(n,len(BL),round(time.time()-t0),flush=True)
  D={};poz=hx('e6ebdc').astype('u1')
  for z in(10,9,8,7):
    k=2**(12-z);a,b,c,d=X0//k,-(-X1//k),Y0//k,-(-Y1//k);pl=np.empty(((d-c)*512,(b-a)*512,3),'u1');pl[:]=poz;i,j=round((X0/k-a)*512),round((Y0/k-c)*512);pl[j:j+L.shape[0],i:i+L.shape[1]]=L;D.update(isjeci(pl,z,a,c,82));L=pola(L)
  pakuj('b0',D);print('gotovo',round(time.time()-t0),'s',round(sum(f.stat().st_size for g in('b-*.webp','bm-*.webp','b0.webp') for f in J.glob(g))/1e6,1),'MB')
