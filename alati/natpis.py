# Natpis za uvodni ekran: slova su linije iste debljine, a iz zadnjeg "a" izlazi staza iste širine.
# Pokretanje: python3 alati/natpis.py  -> javno/natpis.svg (isti sadržaj se umeće u index.html)
import pathlib,re
W=26
S={ # slovo: (sirina, linije, ispune)
'H':(104,'M13-44V100M91-44V100M13 27H91',''),
'h':(100,'M13-44V100M13 50A37 37 0 0 1 87 50V100',''),
'n':(100,'M13 0V100M13 50A37 37 0 0 1 87 50V100',''),
'u':(100,'M87 0V100M87 50A37 37 0 0 1 13 50V0',''),
'o':(100,'M50 13A37 37 0 1 1 49.900 13Z',''),
'a':(100,'M50 13A37 37 0 1 1 49.900 13ZM87 0V100',''),
'd':(100,'M50 13A37 37 0 1 1 49.900 13ZM87-44V100',''),
'b':(100,'M50 13A37 37 0 1 1 49.900 13ZM13-44V100',''),
'g':(100,'M50 13A37 37 0 1 1 49.900 13ZM87 0V102A37 37 0 0 1 50 139H22',''),
'e':(100,'M87 56A37 37 0 1 0 75 77.500','M20 43.500H100V57H20Z'),
'r':(62,'M13 0V100M13 50A37 37 0 0 1 50 13H62',''),
'i':(26,'M13 0V100','M13-46a15 15 0 1 1-.1 0Z'),
'z':(86,'','M3 0H84V24L40 74H86V100H0V76L44 26H3Z'),
'v':(102,'','M0 0H29L51 62 73 0H102L65 100H37Z'),
'k':(92,'M13-44V100','M20 50L56 0H90L54 48 92 100H58Z'),
',':(26,'','M0 74H26V100L12 124H-4L4 100H0Z'),
' ':(34,'','')}
def pomak(d,dx):  # svi nizovi su apsolutni osim malih slova
    out=[];
    for c,a in re.findall(r'([A-Za-z])([^A-Za-z]*)',d):
        n=[float(v) for v in re.findall(r'-?\d*\.?\d+',a)]
        if c in'ML':n=[v+dx if i%2==0 else v for i,v in enumerate(n)]
        elif c=='H':n=[v+dx for v in n]
        elif c=='A':n=[v+dx if i%7==5 else v for i,v in enumerate(n)]
        out.append(c+' '.join(f'{v:.2f}'.rstrip('0').rstrip('.') for v in n))
    return''.join(out)
def rijec(t,raz=11):
    x=0;l=f='';kr=0
    for i,c in enumerate(t):
        s,a,b=S[c];l+=pomak(a,x);f+=pomak(b,x);kr=x;x+=s+raz-(5 if c in'rv' or t[i+1:i+2] in('v',) else 0)
    return l,f,x-raz,kr
l,f,w,ka=rijec('Herzegovina');X=ka+87
l1,f1,w1,_=rijec('Hike, bike and run');k=w/w1
# "a" zadrzava repic na liniji teksta (inace se cita kao "g"), staza iz njega ide udesno i zavija ispod
D=w+84
staza=f'M{X} 0V62Q{X} 87 {X+25} 87H{X+34}C{X+118} 87 {X+118} 222 {X+10} 222H{w*.6:.0f}C{w*.4:.0f} 222 {w*.15:.0f} 212 {w*.15:.0f} 294C{w*.15:.0f} 376 {w*.4:.0f} 366 {w*.56:.0f} 368S{w*.87:.0f} 382 {w*.87:.0f} 448S{D/2:.0f} 548 {D/2:.0f} 660V1500'
# zadnje "a" bez svog stuba, stub je pocetak staze
l=l[:l.rindex('M')]
vis=44*k+100*k
svg=f'''<svg class="nat" viewBox="0 {-62-vis-40*k:.0f} {D:.0f} {62+vis+40*k+100:.0f}" role="img" aria-label="Hike, bike and run, Herzegovina" fill="none" stroke-width="{W}"><g class="n1" transform="translate(0 {-62-100*k:.1f}) scale({k:.4f})"><path d="{l1}"/><path class="i" d="{f1}"/></g><path class="st" pathLength="1" d="{staza}"/><g class="n2"><path d="{l}"/><path class="i" d="{f}"/></g></svg>'''
J=pathlib.Path(__file__).parent.parent/'javno'
h=(J/'index.html').read_text()
h=re.sub(r'(<!--natpis-->).*?(<!--/natpis-->)',lambda m:m[1]+svg+m[2],h,flags=re.S);(J/'index.html').write_text(h);print(w,k,len(svg))
