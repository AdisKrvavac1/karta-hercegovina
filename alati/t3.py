from pk import *
def f(g):
  g.evaluate("""()=>{const m=k_.m;window.L=[];for(const n of['setPadding','stop','flyTo','fitBounds','easeTo','jumpTo']){const o=m[n].bind(m);m[n]=(...a)=>{L.push(n+' '+Math.round(performance.now())+' '+JSON.stringify(a[0]||'').slice(0,90));return o(...a)}};m.on('movestart',()=>L.push('movestart'));m.on('moveend',()=>L.push('moveend '+m.getCenter()+m.getZoom()))}""")
  g.fill('#ti','maglić');g.wait_for_timeout(1200);g.keyboard.press('Enter');g.wait_for_timeout(5000)
  g.evaluate("L.push('---');k_.tura(k_.ture.find(t=>t.id=='ciro'))");g.wait_for_timeout(5000)
  print('\n'.join(g.evaluate("L")));print(g.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches"))
pokreni(f)
