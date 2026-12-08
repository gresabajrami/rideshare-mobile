# RideShare — Java 12 · Validimi dhe siguria mobile

## Çfarë ndërtova
Nuk ndërtova aplikacion të ri. Forcova rrugën ekzistuese të pranimit nga Java 10, `POST /api/kerkesat/[id]/prano`. Kontrollet bëhen në server me këtë rend: **sesioni → ID → kërkesa → pronari → ndryshimi**.
- **Validimi i hyrjes:** ID e kërkesës pranohet vetëm si numër pozitiv me deri 18 shifra (`idKerkeseValide()`). Hyrjet `abc`, `K-42`, `-1`, `0`, `1.5`, `" 1"`, `1;DROP…` dhe 19 shifra kthejnë **400** para çdo leximi ose shkrimi në databazë. Më parë dilnin si 404.
- **Pronari:** shoferin serveri e merr nga sesioni GitHub, ndërsa pronarin e lexon nga `udhetimet.shofer_id`. Trupi i kërkesës nuk lexohet fare. Nëse telefoni dërgon `roli`, `ownerId` ose `vende`, ato injorohen. Udhëtari, një udhëtar tjetër ose një shofer jo-pronar marrin **403** “Pranimi kërkon shoferin pronar.” Pa sesion merret **401**.
- **Vendi i fundit:** statusi dhe vendet ndryshojnë në një transaksion të vetëm. Së pari bllokohet rreshti i udhëtimit (`FOR UPDATE`). Pastaj një deklaratë e vetme kalon kërkesën `ne_pritje → pranuar` vetëm nëse `vende > 0` dhe e ul numrin vetëm nëse ky kalim ndodhi. Kur s'ndryshon asnjë rresht, serveri shpjegon pse (`ishte-pranuar`, `pa-vende` 409 ose `ndaluar`) dhe nuk kthen sukses. Gabimi i databazës kthen 503 “Asgjë nuk u ruajt”.
- **Kufizim në databazë:** `CHECK (vende >= 0)` (`schema-java12.sql`) është vetëm mbrojtja e fundit. Nuk e zëvendëson kushtin e saktë.

**Pse fshehja e butonit nuk mjafton:** butoni “Prano” i çaktivizuar në telefon e ndalon vetëm ndërfaqen time. Kushdo mund ta thërrasë URL-në drejtpërdrejt me `fetch`, curl ose DevTools, dhe mund të dërgojë çfarë të dojë në trup. Dy klikime, ose dy shoferë në dy pajisje, mund të nisen para se të vijë përgjigjja e parë. Prandaj garancia duhet të jetë në server dhe në databazë.

## Përgatitja
- Udhëtimet fiktive: **4** (Ferizaj → AAB 08:15, 2 vende) për Rastin 1–2 dhe **6** (Ferizaj → AAB 08:15, **1 vend**) për Rastin 3, krijuar nga `schema-java12.sql`. Komenti në fund të skedarit i rivendos.
- Shoferi pronar është llogaria ime GitHub, në dritare normale. Udhëtarët janë llogari të tjera GitHub, në dritare private ose në telefonin e kolegut. Dy skeda normale ndajnë të njëjtin sesion.
- Faqja e provës është `/java-12-test?id=4` (dhe `?id=6`). Ajo ka telefonin live të Javës 10, i cili tani shfaq ID-të `K-x`, dhe panelin “Thirrje testuese nga jashtë UI-së”.
- Testi automatik (`npm run test:java12`) përdor profile `DEMO-*` dhe udhëtime `T12-PROVE-*`, që fshihen në fund.
- Nuk publikoj cookies, token-e, `DATABASE_URL` ose të dhëna reale.

## Provat që bëra
Testi i serverit u ekzekutua kundër Neon me `npm run test:java12` dhe kaloi **8/8**. `test:java10` kalon ende 8/8 dhe `test:java11` 10/10. Provat në aplikacion me dy llogari shënohen më poshtë.

### Rasti 1 · Pranimi i vlefshëm
- ID e udhëtimit dhe kërkesës, vendet para/pas: Në aplikacion, udhëtimi **4** dhe kërkesa **K-43** (udhëtari: llogaria ime e dytë GitHub), me vendet **2 → 1**. Në testin automatik, `T12-PROVE-1` kaloi gjithashtu 2 → 1.
- Veprimi, përgjigjja reale dhe gjendja e ruajtur: Udhëtari dërgoi kërkesën më 2026-12-08 21:15:11 UTC. Shoferi klikoi “Prano kërkesën” dhe pa “Pranimi u ruajt”. Përgjigjja ishte `200 {"rezultati":"pranuar"}`. Në Neon, K-43 ka `statusi = pranuar`, `ndryshuar` 21:16:21 UTC dhe `vende = 1`. Në të njëjtin moment u krijua edhe njoftimi N-20 i Javës 11.
- Çfarë pa udhëtari pas rileximit: Pa Refresh, brenda ≤5 s, pa “U pranua”, “Vendi u konfirmua”, 1 vend dhe etiketën `KËRKESA IME · K-43`.
- Përsëritja me të njëjtën ID dhe numri i vendeve: Përsëritja e K-43 nga paneli testues kthen `200 {"rezultati":"ishte-pranuar"}`. Në Neon vendet mbetën **1**, dhe `ndryshuar` i K-43 mbeti 21:16:21, pra rreshti nuk u shkrua sërish. Ka vetëm 1 njoftim për K-43.

### Rasti 2 · Serveri refuzon veprimin e palejuar
- Si e thirre veprimin nga sesioni i udhëtarit në projektin tënd: Si udhëtar, në `/java-12-test?id=4`, te paneli “Thirrje testuese nga jashtë UI-së” shkrova **K-43** dhe klikova “Provo thirrjen”. Trupi dërgoi qëllimisht `{"roli":"shofer","ownerId":"une","vende":99}`.
- Kodi/mesazhi real, statusi dhe vendet e pandryshuara: Pritet `403 · ndaluar · Pranimi kërkon shoferin pronar.` Në Neon, pas thirrjes, udhëtimi 4 mbeti me `vende = 1` dhe K-43 me të njëjtin `ndryshuar` (21:16:21 UTC). Fushat e rreme në trup nuk patën asnjë efekt. Në testin automatik, udhëtari, një udhëtar tjetër dhe një shofer jo-pronar marrin `ndaluar`, dhe rreshtat janë identikë para dhe pas.
- Prova pa sesion dhe me ID të pavlefshme; çfarë ndryshove: Pa sesion pritet `401 · pa-sesion`. Me `abc` pritet `400 · id-pavlefshme`. Një ID që s'ekziston (999999999) kthen `404`. Ndryshova kontrollin e formatit (`idKerkeseValide`), i cili tani kthen 400 para databazës, jo 404. Asnjë nga këto thirrje nuk krijoi ose ndryshoi rresht në Neon.

### Rasti 3 · Vendi i fundit, vetëm një fitues
- Udhëtim i ri me 1 vend dhe dy ID kërkesash në pritje: Udhëtimi **6** me 1 vend. Në aplikacion u krijua vetëm **një** kërkesë (K-44, 21:18:00 UTC), sepse kisha vetëm një llogari udhëtari në dispozicion. Shoferi e pranoi (21:18:41 UTC) dhe vendet ranë **1 → 0**. Gara me dy kërkesa të ndryshme u provua me testin e serverit (`npm run test:java12`), me profilet fiktive Arta dhe Lira te udhëtimi `T12-PROVE-3`.
- Si nise dy thirrje pa pritur përfundimin e së parës dhe ku verifikove mbivendosjen: Në test përdora `Promise.all([pranoKerkesen(A), pranoKerkesen(L)])`, pa `await` në mes. Në aplikacion, si shofer te paneli: `K-a, K-b` → `Promise.all` me dy `fetch`. Në aplikacion nuk e bëra garën me dy ID, sepse kishte vetëm një kërkesë (shih Kufizimin).
- Dy përgjigjet reale, kërkesat e pranuara dhe vendet e ruajtura: Në test, me rendin Arta, Lira: Arta `pa-vende`, Lira `pranuar`. Neon ka 1 `pranuar`, 1 `ne_pritje` dhe `vende = 0`. Edhe 10 raunde të tjera dhanë gjithmonë saktë 1 pranim dhe 0 vende. Në aplikacion, pas pranimit të K-44, udhëtimi 6 ka `vende = 0` dhe nuk shkoi nën zero.
- Çfarë panë të dy udhëtarët pas rileximit; prova me rend të kundërt: Në test, fituesi sheh `pranuar` dhe humbësi `ne_pritje` me 0 vende. Me rend të kundërt (Lira, Arta): Lira `pa-vende`, Arta `pranuar`, prapë 1 pranim dhe 0 vende. Fituesi mund të ndryshojë, por numri i pranimeve nuk ndryshon. Në aplikacion, udhëtari i K-44 pa “U pranua” dhe 0 vende, ndërsa butoni “Kërko një vend” për të tjerët tregon “Nuk ka vende”.

## Ku gjendet puna
- `aplikacioni/src/app/api/kerkesat/[id]/prano/route.ts`: leximi i sesionit (`profiliIm()`), validimi i ID-së (400), hartimi i rezultateve në 401, 403, 404, 409 dhe 503. Trupi nuk lexohet.
- `aplikacioni/src/lib/kerkesat.ts`: `idKerkeseValide()` dhe `pranoKerkesen()`. Kontrolli i pronarit (`u.shofer_id = sesioni`) dhe kushti `vende > 0` janë në të njëjtën deklaratë `UPDATE` me uljen e vendeve, pas `SELECT … FOR UPDATE` të udhëtimit, brenda `sql.transaction()` të Neon. Kështu statusi dhe vendet ndryshojnë bashkë ose nuk ndryshon asnjëri. Pranimi i dytë pret bllokimin dhe pastaj sheh `vende = 0`.
- `aplikacioni/src/lib/lejet.ts`: sesioni → profili.
- `aplikacioni/schema-java12.sql`: `CHECK (vende >= 0)` dhe udhëtimi fiktiv 6.
- `aplikacioni/scripts/test-java12.mjs` (`npm run test:java12`).
- `aplikacioni/src/components/ThirrjeTestuese.tsx`, `aplikacioni/src/app/java-12-test/page.tsx`, `aplikacioni/src/components/UdhetimiLive.tsx` (ID-të K-x).
- `mobile-week12.json`
- Faqja e provës: `/java-12-test?id=4` (Rasti 1–2) dhe `/java-12-test?id=6` (Rasti 3).

## Prova me kolegun
Nuk e bëra ende provën me kolegun. Parashikimi im: nëse kolegu zgjedh një udhëtim tjetër me 1 vend dhe nis dy pranime në rend të kundërt, fituesi mund të ndryshojë, por do të ketë saktë 1 `pranuar`, 1 `409 pa-vende` dhe `vende = 0`. Me një ID si `K-42` ose `-1` pritet `400`. Këtë e shpjegon `pranoKerkesen()` te `src/lib/kerkesat.ts`: bllokimi `FOR UPDATE` i udhëtimit dhe kushti `vende > 0` në të njëjtin `UPDATE` me uljen.

## Kufizimi dhe përmirësimi
- Testi automatik thërret funksionet e serverit direkt, jo rrugën HTTP me sesion të vërtetë. Kodet 401/400/403 të rrugës provohen në aplikacion me panelin testues.
- **Rasti 3 në aplikacion nuk u provua me dy kërkesa.** Në udhëtimin 6 ka vetëm K-44, sepse nuk pata llogari të dytë udhëtari. Gara me dy kërkesa është provuar vetëm me testin e serverit (dy thirrje njëkohësisht nga i njëjti proces, 12 raunde, gjithmonë 1 fitues). Përmirësimi: rivendos udhëtimin 6, dërgo kërkesë nga dy llogari udhëtari dhe nis `K-a, K-b` nga paneli, duke kontrolluar mbivendosjen në Network.
- Prova me kolegun nuk është bërë ende.
- Ende s'ka refuzim kërkese nga shoferi ose anulim nga udhëtari: ka vetëm `ne_pritje → pranuar`.
- Kontrollet e provës nga Java 9 (`x-simulo-gabim`, `x-vonese`) ende duhet të hiqen para publikimit.
- Pamja e demonstrimit të lëndës nuk është provë e serverit tim. Provat e mia janë testi dhe vëzhgimet e mësipërme.

## Ndihma nga AI (Artificial Intelligence – inteligjencë artificiale)
Po. Me Claude Code shtova validimin e ID-së dhe kodet 400/401, kufizimin `CHECK`, testin `test-java12.mjs` dhe panelin e thirrjeve testuese. E verifikova duke ekzekutuar `npm run test:java12` (8/8) kundër Neon, `test:java10` dhe `test:java11` (ende të gjelbra) dhe `next build`. Provat në aplikacion (Rasti 1–2 dhe pranimi i K-44) i bëra vetë me dy llogari GitHub. Gjendjen e ruajtur e kontrollova në Neon (ID-të, vendet dhe kohët `ndryshuar` më lart).

## Pas dorëzimit të parë
Ky seksion mund të mbetet kështu fillimisht. Më pas shto linkun e Issue-t, commit-in e kontrolluar dhe çfarë përmirësove. Përgjigjja 2/2 kontrollon strukturën e raportit dhe package.json; nuk teston automatikisht sigurinë, databazën apo garën mes shkrimeve dhe nuk është notë.
