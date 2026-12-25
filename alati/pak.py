import cv2,json,struct,numpy as np,os
GL=cv2.imencode('.webp',np.zeros((1,1,3),'u1'))[1].tobytes()
def slika(a,q):return cv2.imencode('.webp',a,[cv2.IMWRITE_WEBP_QUALITY,q])[1].tobytes()
def pakuj(ime,D):
  I={};b=b''
  for k,v in D.items():I[k]=[len(b),len(v)];b+=v
  j=json.dumps(I,separators=(',',':')).encode();open(f'site/{ime}.webp','wb').write(GL+b'ZKAR'+struct.pack('<I',len(j))+j+b);return len(b)
