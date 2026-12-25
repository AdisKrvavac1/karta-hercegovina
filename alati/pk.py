import sys,threading,http.server,functools,time
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(s,*a):pass
http.server.SimpleHTTPRequestHandler.extensions_map['.js']='text/javascript'
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory='/home/claude/karta-hercegovina/javno'));PT=sv.server_address[1];threading.Thread(target=sv.serve_forever,daemon=True).start()
def ruta(r):
  u=r.request.url
  if 'maplibre' in u:p='/home/claude/wm/lib/package/'+u.split('@5.24.1/')[1]
  else:p='/home/claude/uz/lib/package/'+u.split('three@0.180.0/')[1]
  r.fulfill(path=p,content_type='text/css' if p.endswith('css') else 'text/javascript')
mob='mob' in sys.argv;W,Hh=(390,780) if mob else (1366,768)
def pokreni(fn):
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'])
    g=b.new_context(viewport=dict(width=W,height=Hh),device_scale_factor=2 if mob else 1,is_mobile=mob,has_touch=mob).new_page();er=[]
    g.on('pageerror',lambda e:er.append(str(e)[:400]));g.on('console',lambda m:er.append(m.text[:300]) if m.type in('error','warning') and 'GPU stall' not in m.text else None);g.route('**/cdn.jsdelivr.net/**',ruta)
    t=time.time();g.goto(f'http://127.0.0.1:{PT}/index.html')
    try:g.wait_for_function('window.gotovo',timeout=60000)
    except Exception as e:print('spor')
    print('ucitano',round(time.time()-t,1))
    try:fn(g)
    except Exception as e:print('GRESKA',str(e)[:500])
    print('greske',list(dict.fromkeys(er))[:8])
def pog(g,ime,lo,la,z):
  g.evaluate("([a,b,z])=>new Promise(r=>{m_.jumpTo({center:[a,b],zoom:z});m_.once('idle',r);setTimeout(r,20000)})",[lo,la,z]);g.wait_for_timeout(300);g.screenshot(path=f'/tmp/k_{ime}.png')
if __name__=='__main__':
  def f(g):
    s='m' if mob else '';g.screenshot(path=f'/tmp/k_poc{s}.png');pog(g,'pr13'+s,17.905,43.552,13.4);pog(g,'pr15'+s,17.905,43.552,15.2);pog(g,'mo'+s,17.813,43.340,15.3)
  pokreni(f)
