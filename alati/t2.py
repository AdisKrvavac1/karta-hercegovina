from pk import *
def f(g):
  c=lambda:g.evaluate("(()=>{const m=k_.karta||k_.m||k_.map;return [m.getCenter().toArray(),m.getZoom(),m.isMoving()]})()")
  print(g.evaluate("Object.keys(k_).join()"))
  g.fill('#ti','maglić');g.wait_for_timeout(1200);g.keyboard.press('Enter')
  for i in range(8):
    g.wait_for_timeout(1500);print(c())
  g.evaluate("k_.tura(k_.ture.find(t=>t.id=='ciro'))")
  for i in range(6):
    g.wait_for_timeout(1500);print(c())
  g.screenshot(path='/tmp/cm.png')
pokreni(f)
