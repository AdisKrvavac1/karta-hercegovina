from pk import *
s='m' if mob else ''
def f(g):
  sl=lambda n:g.screenshot(path=f'/tmp/n_{n}{s}.png')
  g.evaluate("k_.tura(k_.ture.find(t=>t.id=='zelena-glava'))");g.wait_for_timeout(1500);sl('det')
  g.evaluate("[...document.querySelectorAll('#sad .dug button')].find(b=>b.textContent=='Pregledaj').click()");g.wait_for_timeout(6500);sl('preg');print(g.evaluate("[k_.NAV.stanje().d,document.getElementById('najava').innerText]"))
  g.evaluate("[...document.querySelectorAll('#nav button')].find(b=>b.textContent=='Zatvori').click()");g.wait_for_timeout(1300);print('nazad',g.evaluate("[document.body.className,m_.getPitch(),document.querySelector('#sad h2').textContent]"))
  g.click('#sad >> text="Kreni"');g.wait_for_timeout(300);sl('izb');g.click('text=Probno hodanje');g.wait_for_timeout(5000);sl('hod');print(g.evaluate("[k_.NAV.stanje().d,document.getElementById('najava').innerText,document.getElementById('nav').innerText.slice(0,160)]"))
  g.evaluate("k_.NAV.stanje().hod=5300");g.wait_for_timeout(1500);g.click('text=Skreni sa staze');g.wait_for_timeout(6500);sl('van');print(g.evaluate("[k_.NAV.stanje().van,document.getElementById('najava').innerText]"))
  g.click('text=Vrati se na stazu');g.wait_for_timeout(9000);print(g.evaluate("[k_.NAV.stanje().van,document.getElementById('najava').innerText]"))
  g.evaluate("k_.NAV.stanje().hod=k_.NAV.ruta().D-60");g.wait_for_timeout(5000);sl('kraj');print(g.evaluate("document.getElementById('nav').innerText"))
  g.evaluate("[...document.querySelectorAll('#nav button')].find(b=>b.textContent=='Zatvori').click()");g.wait_for_timeout(1000)
  g.click('#sad >> text="Kreni"');g.click('text=Prati moju lokaciju');g.wait_for_timeout(1500);print('gps',g.evaluate("document.getElementById('nav').innerText"))
if __name__=='__main__':pokreni(f)
