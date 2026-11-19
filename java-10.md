# RideShare — Java 10

## Çfarë ndërtova
Kërkesa për vend tani ruhet realisht në Neon, në tabelën e re `kerkesat` (id, udhetimi_id, udhetar_id, statusi: `ne_pritje` / `pranuar`). Çelësi unik (udhetimi_id, udhetar_id) nuk lejon dy kërkesa nga i njëjti udhëtar. Udhëtarin serveri e merr nga sesioni GitHub, ndërsa shoferin pronar e njeh nga `udhetimet.shofer_id`. Telefoni dërgon vetëm ID-në e udhëtimit ose të kërkesës.

Faqja `/java-10-test?id=4` (edhe `/udhetimi/[id]/kerkesa`) lexon gjendjen çdo 5 sekonda nga `GET /api/udhetimet/[id]/gjendja`. Pronari sheh të gjitha kërkesat e udhëtimit, ndërsa udhëtari vetëm të vetën. Filtri bëhet në SQL. Përgjigjja ka `Cache-Control: private, no-store`. Leximi i radhës planifikohet vetëm pasi mbaron i pari (zinxhir `setTimeout`), dhe timer-i pastrohet kur largohesh nga faqja. Kur leximi dështon, mbeten vlerat e fundit me “Po rilidhemi · të dhënat mund të jenë të vjetra” dhe butonat bllokohen. Kur kthehet rrjeti (ngjarja `online`), lexohet menjëherë. Paralajmërimi hiqet vetëm pas një përgjigjeje të suksesshme. Pas çdo veprimi anulohet leximi që ishte në rrugë, kështu që një përgjigje e vjetër nuk e mbishkruan gjendjen e re.

Pranimi (`POST /api/kerkesat/[id]/prano`) bëhet në një transaksion. Së pari bllokohet rreshti i udhëtimit. Pastaj, në një deklaratë, kërkesa kalon nga `ne_pritje` në `pranuar` vetëm nëse ka vende, dhe vendet ulen vetëm nëse ky kalim ndodhi. Nëse kërkesa është tashmë e pranuar, numri nuk ulet sërish. Me 0 vende nuk konfirmohet vend i ri.

Udhëtimet fiktive: **4** (Ferizaj → AAB 08:15, 2 vende) për Rastin 1–2 dhe **5** (Ferizaj → AAB 09:00, 2 vende) për Rastin 3.

## Prova e funksionit të serverit (e ekzekutuar)
Komanda: `npm run test:java10` (`scripts/test-pranimi.mjs`). Thërret direkt funksionet e `src/lib/kerkesat.ts` në Neon me udhëtimin fiktiv `T10-PROVE` (1 vend) dhe profile DEMO, që i fshin në fund.
Rezultati: 8/8 kaluan.
- Kërkesa e përsëritur nga i njëjti udhëtar mbetet 1 rresht.
- Shoferi nuk kërkon vend në udhëtimin e vet. Jo-pronari merr “ndaluar” dhe vendet nuk ndryshojnë.
- Pronari sheh kërkesën. Një udhëtar tjetër nuk e sheh.
- **I njëjti pranim 5 herë njëkohësisht:** 1 “pranuar”, 4 “ishte-pranuar”, vendet 1 → 0 vetëm një herë.
- Pranimi i përsëritur më vonë nuk e ul më numrin.
- Me 0 vende, kërkesa e re refuzohet. Pranimi i një kërkese në pritje kthen “pa-vende” dhe statusi mbetet `ne_pritje`.

## Provat në aplikacion
Konfigurimi: shoferi (llogaria ime, pronare e udhëtimeve 4 dhe 5) në dritare normale, udhëtari (llogari tjetër GitHub) në dritare private. Të dy në `/java-10-test?id=4`.

### Rasti 1: Kërkesa mbërrin te shoferi
Parashikimi: Udhëtari klikon “Kërko një vend”. Pas konfirmimit të serverit sheh “Në pritje” dhe “Kërkesa u dërgua”. Brenda ≤5 s, pa Refresh, shoferi sheh “Në pritje” dhe “Prano kërkesën”. Vendet mbeten 2. Kontrollon: `UdhetimiLive.tsx` (leximi) dhe `api/udhetimet/[id]/kerkesa/route.ts`.
Vëzhgimi: PLOTËSO. Kaloi / Dështoi.

### Rasti 2: Pranimi përditëson të dy ekranet
Parashikimi: Shoferi klikon “Prano kërkesën”. Del “Po pranohet…”, pastaj “Pranimi u ruajt” dhe 1 vend. Udhëtari, pas leximit të radhës, sheh “U pranua”, “Vendi u konfirmua” dhe 1 vend. Kontrollon: `pranoKerkesen()` te `src/lib/kerkesat.ts`.
Përsëritja dhe 0 vende: të provuara me funksionin e serverit (shih më lart). Në Network, POST i dytë te `/api/kerkesat/ID/prano` kthen `"rezultati":"ishte-pranuar"` dhe vendet mbeten 1.
Vëzhgimi: PLOTËSO. Kaloi / Dështoi.

### Rasti 3: Ndërprerja dhe rilidhja (udhëtimi 5)
Hapat: Udhëtari dërgon kërkesë te `/java-10-test?id=5`. Vetëm te udhëtari: DevTools → Network → Offline. Shoferi pranon. Te udhëtari: Network → No throttling, pa Refresh.
Parashikimi: Offline, udhëtari mban 2 vende dhe “Në pritje” me “Po rilidhemi · të dhënat mund të jenë të vjetra”, dhe butonat janë të bllokuar. Shoferi sheh 1 vend. Pas rikthimit leximi bëhet menjëherë dhe udhëtari sheh “U pranua” dhe 1 vend. Numri nuk bëhet kurrë 0 nga paralajmërimi.
ID e udhëtimit të dytë: 5.
Vëzhgimi: PLOTËSO. Kaloi / Dështoi.

### Prova me kolegun
Kolegu zgjodhi: PLOTËSO (p.sh. `/java-10-test?id=2`).
Parashikimi im: Ndryshon vetëm udhetimi_id. Udhëtimi 2 ka 1 vend, kështu që pas pranimit bëhet 0, statusi “Plot” dhe butoni i kërkesës për të tjerët “Nuk ka vende”. Një ID që s'ekziston tregon “Udhëtimi nuk ekziston.”
Çfarë ndodhi realisht: PLOTËSO.

## Ku gjendet puna
aplikacioni/schema-java10.sql
aplikacioni/src/lib/kerkesat.ts
aplikacioni/src/app/api/udhetimet/[id]/gjendja/route.ts
aplikacioni/src/app/api/udhetimet/[id]/kerkesa/route.ts
aplikacioni/src/app/api/kerkesat/[id]/prano/route.ts
aplikacioni/src/components/UdhetimiLive.tsx
aplikacioni/src/app/java-10-test/page.tsx
aplikacioni/src/app/udhetimi/[id]/kerkesa/page.tsx
aplikacioni/scripts/test-pranimi.mjs, aplikacioni/scripts/apliko-skemen.mjs
mobile-week10.json

## Kufizime
- Leximi është periodik (5 s), jo i menjëhershëm. Ndryshimi shfaqet te ekrani tjetër deri në 5 s më vonë.
- Udhëtari s'mund ta anulojë kërkesën dhe shoferi s'mund ta refuzojë. Ka vetëm `ne_pritje` → `pranuar`.
- Provat kërkojnë dy llogari GitHub të ndryshme. Dy skeda normale ndajnë sesionin dhe nuk e provojnë sinkronizimin.
- Kontrollet e provës nga Java 9 (x-simulo-gabim, x-vonese) ende duhet të hiqen para publikimit.

## Ndihma nga AI (Artificial Intelligence – inteligjencë artificiale)
Po. Me Claude Code shkrova skemën.
