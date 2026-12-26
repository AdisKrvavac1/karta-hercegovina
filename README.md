# Karta Hercegovine

Probna 2D planinarska karta s 3D prikazom tura. Statična stranica, sve je u folderu `javno`.

- `javno/` stranica koja se objavljuje
  - `karta.js` karta, spisak i stranica ture, planer, pretraga, slojevi
  - `zajednica.js` nalog, recenzije, prijave i administracija
  - `stranice.js` navigacija, sačuvano, profil, aktivnosti
  - `nav.js` vođenje po ruti, `snimanje.js` snimanje aktivnosti
  - `spremnik.js` podaci na uređaju, `offline.js` i `sw.js` rad bez interneta, `vrijeme.js` prognoza
- `alati/` skripte koje prave kartu iz izvornih podataka

Podaci: © OpenStreetMap contributors (ODbL), Copernicus DEM (ESA/Airbus), Copernicus Sentinel-2 2025.
Prognoza: MET Norway. Slike `javno/foto/i-*.webp` su ilustracije napravljene u Magnificu, ne prikazuju stvarnu stazu i tako su označene.

Podloge su tri: glavna mirna (paketi `b`, `bm`, `b0`, pravi ih `alati/mirna.py` iz gotovih `p` i `h`), detaljna (`p`, `alati/podloga.py`) i snimak (`s`). Razlike u izgledu slojeva su u `IZG` u `stil.js`.

Poslije promjene paketa karte pokreni `alati/paketi.py`, da preuzimanje zna koje pakete ima.

Uvodni ekran: `uvod-u.mp4` (telefon) i `uvod-s.mp4` (računar), natpis se pravi s `alati/natpis.py`.

## Zajednica

Server je Cloudflare Worker `karta-zajednica` (`server/worker.js`), s bazom D1 (`server/shema.sql`) i slikama u R2, oboje u EU. Veze: `DB`, `SLIKE` i tajna `TAJNA`. Server se ne objavljuje sam kad se promijeni `main`, nego se `worker.js` posebno šalje na Cloudflare.

- Provjera: `npm i miniflare@4` u nekoj mapi izvan repozitorija, pa odatle `node <put>/server/proba.mjs`. S `--stoji 8787` ostaje upaljen za probu stranice na `localhost`.
- Administrator: `UPDATE korisnici SET admin=1 WHERE ime='...'` u bazi. Na strani Zajednica tada se vide Prijave.
