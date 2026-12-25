"""OSM + izohipse -> vektorske plocice z9-14, zapakovane po z12"""
import pickle,json,math,numpy as np,re,time,gzip,collections,shapely,struct
from shapely import geometry as g_,ops,STRtree
from scipy.ndimage import gaussian_filter as GF
import contourpy,rasterio
from rasterio.merge import merge
t0=time.time();O=pickle.load(open('/mnt/user-data/uploads/Documents/Hercegovina 3D/podaci/karta_osm_sve.pkl','rb'));OK_=json.load(open('okvir.json'));X0,X1,Y0,Y1=OK_['o'];SK={tuple(b) for b in OK_['b']};K=2**14;import gc
def tr(p):
  a=np.asarray(p,'f8');return np.c_[(a[:,0]+180)/360*K,(1-np.arcsinh(np.tan(np.radians(a[:,1])))/math.pi)/2*K]
CIR=dict(zip('абвгдђежзијклљмнњопрстћуфхцчџш',['a','b','v','g','d','đ','e','ž','z','i','j','k','l','lj','m','n','nj','o','p','r','s','t','ć','u','f','h','c','č','dž','š']))
def ime(t):
  for k in('name:bs','name:hr','name','name:sr-Latn','name:en'):
    v=t.get(k)
    if v and not re.search('[Ѐ-ӿ]',v):return v
  v=t.get('name')
  return ''.join((CIR[c.lower()].capitalize() if c.isupper() else CIR[c]) if c.lower() in CIR else c for c in v) if v else None
F=[] # (sloj,minz,geom,props)
MSK=np.zeros((Y1-Y0,X1-X0),bool)
for a,b in SK:MSK[b*4-Y0:b*4-Y0+4,a*4-X0:a*4-X0+4]=1
def add(_s,_z,_g,**p):
  if _g.is_empty:return
  a,b,c,d=_g.bounds;i0,i1,j0,j1=int(a)-X0,int(c)-X0,int(b)-Y0,int(d)-Y0
  if i1<0 or j1<0 or i0>=X1-X0 or j0>=Y1-Y0:return
  if not MSK[max(j0,0):j1+1,max(i0,0):i1+1].any() and not(_s in('put','mjesto','voda','tok') and _z<=10):return
  F.append((_s,_z,_g,{k:v for k,v in p.items() if v not in(None,'',0,False)}))
num=lambda s:float(re.search(r'-?\d+[.,]?\d*',s).group().replace(',','.')) if s and re.search(r'\d',s) else None
SAC={'hiking':1,'mountain_hiking':2,'demanding_mountain_hiking':3,'alpine_hiking':4,'demanding_alpine_hiking':5,'difficult_alpine_hiking':6}
W={w[0]:w for w in O['W']};mark=collections.defaultdict(list)
for rid,t,m in O['R']:
  k='p' if t.get('route') in('hiking','foot','walking') else 'b' if t.get('route') in('bicycle','mtb') else 'f' if t.get('route')=='via_ferrata' else None
  if not k:continue
  L=[tr([q[1:] for q in W[r][2]]) for ty,r,_ in m if ty=='w' and r in W]
  for ty,r,_ in m:
    if ty=='w':mark[r].append(k)
  via=1 if (t.get('operator')=='Via Dinarica' or (t.get('ref') or '').startswith('BH-')) else 0
  G=ops.linemerge(g_.MultiLineString([g_.LineString(l) for l in L])) if len(L)>1 else g_.LineString(L[0]);add('ruta',10,G,k=k,n=ime(t),r=t.get('ref'),via=via,mtb=1 if t.get('route')=='mtb' else 0,id=rid)
PUT={'motorway':(1,9),'motorway_link':(2,11),'trunk':(2,9),'trunk_link':(3,11),'primary':(2,9),'primary_link':(3,12),'secondary':(3,9),'secondary_link':(4,12),'tertiary':(4,10),'tertiary_link':(5,12),'unclassified':(5,11),'residential':(6,12),'living_street':(6,12),'pedestrian':(7,12),'service':(8,13),'raceway':(8,13)}
PSV={'asphalt','paved','concrete','paving_stones','sett','concrete:plates'}
for i,t,p in O['W']:
  h=t.get('highway');q=tr([a[1:] for a in p]);L=g_.LineString(q);br=t.get('bridge') not in(None,'no');tu=t.get('tunnel') not in(None,'no') and t.get('tunnel')!='building_passage'
  if h in PUT:
    c,z=PUT[h];nep=t.get('surface') and t['surface'] not in PSV;add('put',z,L,c=c,n=ime(t),r=t.get('ref'),br=br,tu=tu,j=t.get('oneway')=='yes',u=nep,b='b' in mark[i],s=t.get('surface'),id=i)
  elif h=='track':add('staza',11,L,k='t',n=ime(t),gr=num(t.get('tracktype','')),m='p' in mark[i],b='b' in mark[i],br=br,s=t.get('surface'),sac=SAC.get(t.get('sac_scale'),0),id=i)
  elif h in('path','footway','steps','bridleway','cycleway','corridor','via_ferrata') or t.get('via_ferrata'):
    k='f' if h=='via_ferrata' or 'f' in mark[i] else 's' if h=='steps' else 'c' if h=='cycleway' else 'p' if h in('path','bridleway') or t.get('sac_scale') else 'g'
    m='p' in mark[i] or t.get('trailblazed') in('yes','poles','symbols') or bool(t.get('osmc:symbol'));add('staza',10 if m or k=='f' else 11 if k=='p' else 13,L,k=k,n=ime(t),sac=SAC.get(t.get('sac_scale'),0),m=m,b='b' in mark[i],v=t.get('trail_visibility') if t.get('trail_visibility') in('bad','horrible','no','very_bad') else None,br=br,s=t.get('surface'),id=i)
  if ime(t) and (t.get('historic') or t.get('tourism')=='attraction') and h:
    c_=L.interpolate(.5,normalized=True);add('poi',11 if ime(t).lower()=='stari most' else 14,c_,c='zna',n=ime(t),gl=1 if ime(t).lower()=='stari most' else 0,id=i)
  if t.get('railway') in('rail','narrow_gauge'):add('pruga',10,L,tu=tu,br=br)
  elif t.get('railway') in('abandoned','disused','razed'):add('pruga',13,L,st=1)
  if t.get('waterway') in('river','stream','canal','ditch','drain','waterfall','rapids'):add('tok',{'river':9,'canal':11}.get(t['waterway'],12),L,k=t['waterway'],n=ime(t),pr=t.get('intermittent')=='yes' or t.get('seasonal')=='yes',tu=tu)
  if t.get('natural')=='cliff' or t.get('man_made') in('embankment',) or t.get('barrier')=='retaining_wall':add('litica',13,L,k='c' if t.get('natural')=='cliff' else 'n')
  if t.get('natural') in('ridge','arete','valley','gorge') and ime(t):add('oblik',11,L,n=ime(t),k=t['natural'])
  if t.get('power')=='line':add('vod',13,L)
  if t.get('aerialway'):add('zicara',11,L,k=t['aerialway'],n=ime(t))
  if t.get('barrier') in('wall','city_wall','fence') :add('ograda',14,L,k=t['barrier'])
PC=[('dom','tourism',{'alpine_hut'},10),('skl','tourism',{'wilderness_hut'},11),('skl','amenity',{'shelter'},12),('izv','natural',{'spring'},12),('izv','amenity',{'drinking_water'},14),('izv','man_made',{'water_tap','water_well','spring_box'},14),('vid','tourism',{'viewpoint'},12),('pec','natural',{'cave_entrance'},13),('sed','natural',{'saddle'},11),('sed','mountain_pass',{'yes'},11),
('par','amenity',{'parking'},13),('kam','tourism',{'camp_site','caravan_site'},12),('smj','tourism',{'hotel','guest_house','hostel','apartment','motel','chalet'},14),('hra','amenity',{'restaurant','fast_food'},14),('kaf','amenity',{'cafe','bar','pub'},14),('zna','tourism',{'museum','attraction','gallery'},13),('zna','historic',{'castle','archaeological_site','monument','ruins','memorial','tomb','stećak','stećak_necropolis','fort'},14),
('put','information',{'guidepost','board','map'},13),('pen','sport',{'climbing'},13),('kup','leisure',{'swimming_area','beach_resort'},13),('kup','natural',{'beach'},13),('gor','amenity',{'fuel'},14),('pun','amenity',{'charging_station'},14),('apo','amenity',{'pharmacy'},14),('bol','amenity',{'hospital','clinic','doctors'},13),('ban','amenity',{'bank','atm'},14),('trg','shop',{'supermarket','convenience','bakery','outdoor','sports'},14),('bus','amenity',{'bus_station'},12),('voz','railway',{'station','halt'},11),('pos','amenity',{'post_office'},14),('pol','amenity',{'police'},13),('pik','tourism',{'picnic_site'},13),('tor','man_made',{'communications_tower','mast'},13),('krs','man_made',{'cross'},13),('wc','amenity',{'toilets'},14),('info','information',{'office'},13),('info','tourism',{'information'},14),('sko','amenity',{'school','university','college','kindergarten'},14),('kul','amenity',{'theatre','cinema','library','arts_centre'},14)]
REL={'muslim':'dza','christian':'crk'}
def poi(t,x,y,oid):
  n=ime(t);d=dict(n=n,h=num(t.get('ele')),oh=t.get('opening_hours'),tel=t.get('phone') or t.get('contact:phone'),web=t.get('website') or t.get('contact:website'),id=oid);P=g_.Point(x,y);h=d['h'];d['h']=round(h) if h else None
  if t.get('hazard')=='minefield' or t.get('military') in('danger_area',) :add('poi',12,P,c='min',**d);return
  if t.get('natural')=='peak':add('vrh',10 if (h or 0)>1800 else 11 if (h or 0)>1200 else 12 if n else 13,P,**{k:d[k] for k in('n','h','id')});return
  if t.get('amenity')=='place_of_worship' or t.get('building') in('mosque','church','chapel','monastery'):add('poi',13,P,c=REL.get(t.get('religion'),'dza' if t.get('building')=='mosque' else 'crk'),**d);return
  if t.get('amenity')=='shelter' and t.get('shelter_type') in('picnic_shelter','public_transport','gazebo','sun_shelter') or (n or '') in('BBQ','Kada'):return
  for c,k,v,z in PC:
    if t.get(k) in v:
      if c in('info','wc','ban','kaf','trg') and 0:pass
      add('poi',z,P,c=c,k=t.get(k) if c in('smj','zna') else None,**d);return
for i,t,lo,la in O['N']:
  x,y=tr([(lo,la)])[0];pl=t.get('place')
  if pl and ime(t):add('mjesto',{'city':9,'town':9,'village':10,'suburb':12,'hamlet':12,'neighbourhood':13,'quarter':13,'locality':12,'isolated_dwelling':13,'square':14,'farm':13}.get(pl,13),g_.Point(x,y),k=pl,n=ime(t),pop=num(t.get('population')));continue
  if t.get('natural')=='tree':add('drvo',14,g_.Point(x,y));continue
  poi(t,x,y,i)
ZE={'residential':'nas','commercial':'nas','retail':'nas','industrial':'ind','railway':'ind','construction':'ind','cemetery':'gro','vineyard':'vin','orchard':'voc','farmland':'njv','meadow':'liv','grass':'liv','quarry':'kam','allotments':'njv','plant_nursery':'voc','recreation_ground':'par','landfill':'ind','village_green':'par','religious':'nas'}
ZN={'scree':'sip','sand':'pij','beach':'pij','shingle':'pij','wetland':'moc','bare_rock':'sti'};ZL={'park':'par','garden':'par','pitch':'ter','stadium':'ter','golf_course':'par','nature_reserve':'zas','playground':'ter','sports_centre':'ter'}
def pol(o):
  G=[]
  for a,b in o:
    if len(a)<4:continue
    P=g_.Polygon(tr(a),[tr(c) for c in b if len(c)>3]);G.append(P if P.is_valid else P.buffer(0))
  return g_.MultiPolygon([q for p in G for q in (p.geoms if hasattr(p,'geoms') else [p]) if q.geom_type=='Polygon']) if G else None
for i,fw,t,o in O['A']:
  P=pol(o)
  if P is None or P.is_empty:continue
  a=P.area*3.1e6 # m2 (plocica z14 je oko 1775 m)
  c=P.representative_point()
  if t.get('building') and t['building']!='no':
    b=t['building'];k='v' if b in('mosque','church','chapel','monastery','cathedral') or t.get('amenity')=='place_of_worship' else 'j' if b in('school','hospital','public','university','government','civic','train_station') or t.get('amenity') in('school','hospital','university','townhall') else None
    add('zgrada',13 if a>140 else 14,P,k=k,br=t.get('addr:housenumber'));poi(t,c.x,c.y,i);continue
  if t.get('natural')=='water' or t.get('waterway')=='riverbank' or t.get('water') or t.get('landuse') in('reservoir','basin'):add('voda',9 if a>2e5 else 11 if a>2e4 else 13,P,n=ime(t),pr=t.get('intermittent')=='yes');continue
  k=ZN.get(t.get('natural')) or ZE.get(t.get('landuse')) or ZL.get(t.get('leisure')) or ('ind' if t.get('aeroway')=='runway' else 'apr' if t.get('aeroway') else None) or ('vojno' if t.get('landuse')=='military' or t.get('military') else None)
  if t.get('aeroway')=='runway':k='pis'
  if t.get('hazard')=='minefield':k='min'
  if t.get('leisure')=='swimming_pool':k='baz'
  if t.get('boundary') in('national_park','protected_area'):k='zas'
  if k:add('zemlja',11 if a>1.5e5 else 12 if a>3e4 else 13 if a>3e3 else 14,P,k=k,n=ime(t) if k in('gro','par','ter','zas') else None,s=t.get('sport'))
  if t.get('highway')=='pedestrian' or t.get('place')=='square':add('zemlja',13,P,k='trg')
  poi(t,c.x,c.y,i)
print('osm',len(F),round(time.time()-t0),flush=True)
# izohipse iz pravih (Copernicus) visina, izgladjene
import cv2;del O,W;gc.collect();DM=np.load('dem.npy',mmap_mode='r');dt=json.load(open('dem.json'));n=0;VI=np.array([[i,j] for i,j in SK])
def LLz(x,y):return x/4096*360-180,math.degrees(math.atan(math.sinh(math.pi*(1-2*y/4096))))
# po komadima 2x2 bloka, linije se rezu na okviru komada
for X in range(X0//4,X1//4,2):
  for Y in range(Y0//4,Y1//4,2):
    if not any((X+a,Y+b) in SK for a in(0,1) for b in(0,1)):continue
    lo0,la1=LLz(X,Y);lo1,la0=LLz(X+2,Y+2);c0,c1=max(0,int((lo0-dt[0])/dt[2])-12),int((lo1-dt[0])/dt[2])+12;r0,r1=max(0,int((la1-dt[1])/dt[3])-12),int((la0-dt[1])/dt[3])+12;d=np.array(DM[r0:r1,c0:c1]);d=GF(d,1.15);d=cv2.resize(d,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC);d=GF(d,.8)
    lo=dt[0]+dt[2]*(c0+(np.arange(d.shape[1])+.5)/2);la=dt[1]+dt[3]*(r0+(np.arange(d.shape[0])+.5)/2);cg=contourpy.contour_generator(lo,la,d);bx=(X*4,Y*4,X*4+8,Y*4+8)
    for h in range(10,int(d.max())+1,10):
      for l in cg.lines(h):
        if len(l)<14:continue
        g=shapely.clip_by_rect(g_.LineString(tr(l)),*bx)
        for q in(g.geoms if hasattr(g,'geoms') else [g]):
          if q.is_empty or q.geom_type!='LineString':continue
          z=14 if h%20 else 11 if h%100==0 else 13;add('izo',z,q,h=h,m=1 if h%100==0 else 2 if h%20 else None);n+=1
print('izo',n,round(time.time()-t0),flush=True)
pickle.dump(F,open('F.pkl','wb'),protocol=4)
print(collections.Counter(q[0] for q in F));print(collections.Counter(q[3].get('c') for q in F if q[0]=='poi'))
print([ (q[3].get('n'),q[3].get('h')) for q in F if q[0]=='poi' and q[3].get('c') in('dom','skl')])
