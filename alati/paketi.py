# Popis paketa karte i njihovih veličina (KB) za preuzimanje bez interneta. Pokreni poslije svake promjene paketa.
import json, pathlib, re
J = pathlib.Path(__file__).resolve().parent.parent / 'javno'
r = {f.stem: round(f.stat().st_size / 1024) or 1 for f in sorted(J.glob('*.webp')) if re.fullmatch(r'(b|bm|p|pm|v|vm|h)-\d+-\d+|[bpv]0', f.stem)}
(J / 'paketi.json').write_text(json.dumps(r, separators=(',', ':')))
print(len(r), 'paketa')
