# Karta Hercegovine

Probna 2D planinarska karta s 3D prikazom tura. Statična stranica, sve je u folderu `javno`.

- `javno/` stranica koja se objavljuje
  - `karta.js` karta, spisak i stranica ture, planer, pretraga, slojevi
  - `stranice.js` zajednica, navigacija, sačuvano, profil, aktivnosti
  - `nav.js` vođenje po ruti, `snimanje.js` snimanje aktivnosti
  - `spremnik.js` podaci na uređaju, `offline.js` i `sw.js` rad bez interneta, `vrijeme.js` prognoza
- `alati/` skripte koje prave kartu iz izvornih podataka

Podaci: © OpenStreetMap contributors (ODbL), Copernicus DEM (ESA/Airbus), Copernicus Sentinel-2 2025.
Prognoza: MET Norway. Slike `javno/foto/i-*.webp` su ilustracije napravljene u Magnificu, ne prikazuju stvarnu stazu i tako su označene.

Poslije promjene paketa karte pokreni `alati/paketi.py`, da preuzimanje zna koje pakete ima.

Uvodni ekran: `uvod-u.mp4` (telefon) i `uvod-s.mp4` (računar), natpis se pravi s `alati/natpis.py`.
