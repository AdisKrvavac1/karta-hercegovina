from pk import *
import json
s='m' if mob else ''
t=next(q for q in json.load(open('/home/claude/karta-hercegovina/javno/ture.json'))['ture'] if q['id']=='zelena-glava')['g']
def f(g):
  x=g.context;x.grant_permissions(['geolocation']);sl=lambda n:g.screenshot(path=f'/tmp/g_{n}{s}.png');st=lambda:print(g.evaluate("[document.getElementById('najava').innerText,(document.getElementById('nst')||{}).textContent,k_.NAV.stanje()&&[Math.round(k_.NAV.stanje().d),k_.NAV.stanje().van,k_.NAV.stanje().dalek,k_.NAV.stanje().TR.length]]"))
  po=lambda lo,la,a=9:(x.set_geolocation(dict(longitude=lo,latitude=la,accuracy=a)),g.wait_for_timeout(700))
  po(17.81,43.34);g.evaluate("k_.tura(k_.ture.find(t=>t.id=='zelena-glava'))");g.wait_for_timeout(1500);sl('det');g.click('#sad >> text="Kreni"');g.click('text=Prati moju lokaciju');g.wait_for_timeout(2500);st()
  for i in(40,43,46,50):po(*t[i])
  g.wait_for_timeout(1500);st();sl('na');lo,la=t[50];po(lo+.0025,la-.0012);po(lo+.0026,la-.0012);po(lo+.0027,la-.0013);st();po(*t[52]);st();po(15.9,45.8);st()
  g.click('#nav >> text=Završi');g.wait_for_timeout(900);print(g.evaluate("document.getElementById('nav').innerText"));g.click('#nav >> text=Zatvori');g.wait_for_timeout(800)
  g.evaluate("async()=>{k_.PL.T=[[17.8157,43.3374],[17.8021,43.3329]];k_.planer()}");g.wait_for_timeout(2500);g.click('#sad >> text=Pregledaj');g.wait_for_timeout(4500);st();sl('pl');g.click('#nav >> text=Zatvori');g.wait_for_timeout(900);print('planer',g.evaluate("[document.querySelector('#sad h2').textContent,document.querySelectorAll('.tac').length,document.documentElement.scrollWidth-innerWidth]"))
if __name__=='__main__':pokreni(f)
