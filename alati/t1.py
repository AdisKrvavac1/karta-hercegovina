from pk import *
s='m' if mob else ''
def f(g):
  g.wait_for_timeout(1500);g.screenshot(path=f'/tmp/h_poc{s}.png')
  for n,lo,la,z in(('treb',18.345,42.711,14.6),('blid',17.505,43.615,12.4),('sut',18.69,43.33,12.8),('hut',17.77,43.05,12.6)):pog(g,n+s,lo,la,z)
  g.evaluate("async()=>{k_.PL.T=[[18.3457,42.7098],[18.3512,42.7446]];k_.planer()}");g.wait_for_timeout(4000);print('Leotar',g.evaluate("[k_.PL.S.d,k_.PL.S.up,k_.PL.S.t,k_.PL.S.zr.length,Math.max(...k_.PL.S.H)]"))
  g.evaluate("async()=>{k_.PL.T=[[17.8157,43.3374],[18.3457,42.7098]];k_.PL.na='b';k_.planer()}");g.wait_for_timeout(9000);print('Mostar-Trebinje bicikl',g.evaluate("[k_.PL.S&&k_.PL.S.d,k_.PL.S&&k_.PL.S.up,document.getElementById('jav').textContent]"))
  g.fill('#ti','maglić');g.wait_for_timeout(1200);print(g.evaluate("document.getElementById('tl').innerText.slice(0,200)"));g.keyboard.press('Enter');g.wait_for_timeout(3500);g.screenshot(path=f'/tmp/h_mag{s}.png');print(g.evaluate("document.getElementById('sad').innerText.slice(0,120)"))
  g.evaluate("k_.tura(k_.ture.find(t=>t.id=='ciro'))");g.wait_for_timeout(2500);g.screenshot(path=f'/tmp/h_ciro{s}.png')
  print('siri',g.evaluate('document.documentElement.scrollWidth-innerWidth'))
if __name__=='__main__':pokreni(f)
