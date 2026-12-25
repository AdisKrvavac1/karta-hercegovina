import numpy as np,math,re
K=2**14
def tr(p):
  a=np.asarray(p,'f8');return np.c_[(a[:,0]+180)/360*K,(1-np.arcsinh(np.tan(np.radians(a[:,1])))/math.pi)/2*K]
CIR=dict(zip('абвгдђежзијклљмнњопрстћуфхцчџш',['a','b','v','g','d','đ','e','ž','z','i','j','k','l','lj','m','n','nj','o','p','r','s','t','ć','u','f','h','c','č','dž','š']))
def ime(t):
  for k in('name:bs','name:hr','name','name:sr-Latn','name:en'):
    v=t.get(k)
    if v and not re.search('[Ѐ-ӿ]',v):return v
  v=t.get('name')
  return ''.join((CIR[c.lower()].capitalize() if c.isupper() else CIR[c]) if c.lower() in CIR else c for c in v) if v else None
SAC={'hiking':1,'mountain_hiking':2,'demanding_mountain_hiking':3,'alpine_hiking':4,'demanding_alpine_hiking':5,'difficult_alpine_hiking':6}
