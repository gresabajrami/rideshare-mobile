# Prompt për projektin personal — Mr Clean Store

> Kopjoje gjithë tekstin poshtë vijës dhe ngjite te Claude Code (ose AI tjetër) brenda dosjes së projektit Mr Clean Store.

---

Jam studente dhe po punoj në lëndën e zhvillimit të aplikacioneve mobile/web. Në klasë kemi ndërtuar projektin **RideShare** javë pas jave (Java 2 → Java 10). Tani duhet të ndërtoj projektin tim personal **Mr Clean Store** (dyqan online për produkte pastrimi) duke ndjekur **të njëjtat pika, teknologji dhe strukturë** si RideShare. Më ndihmo hap pas hapi, një javë në një kohë. Shkruaj tekstet, emrat e skedarëve, tabelave dhe variablave në **shqip** (si në RideShare).

## Teknologjitë (të njëjtat si RideShare)
- **Next.js 16** (App Router, `src/app`) + **React 19** + **TypeScript**, dosja e aplikacionit quhet `aplikacioni/`
- **Neon PostgreSQL** me `@neondatabase/serverless`, lidhja në `src/lib/db.ts`, `DATABASE_URL` vetëm në `.env.local` (kurrë në GitHub)
- **NextAuth v4** me hyrje përmes **GitHub** (`src/lib/auth.ts`, `src/app/api/auth/[...nextauth]/route.ts`)
- `server-only` për kodin që prek databazën
- Deploy në **Vercel** me GitHub Actions (`.github/workflows/vercel-deploy.yml`, push në `main`)
- Skemat SQL në skedarë të veçantë: `schema.sql`, `schema-java05.sql`, `schema-java09.sql`, `schema-java10.sql` (ekzekutohen në Neon SQL Editor, vetëm me të dhëna fiktive)
- Çdo javë ka raportin `java-0X.md` në rrënjë të repository-t, dhe nga Java 8 edhe `mobile-weekXX.json` (`{"version": 1, "path": "/java-0X-test"}`)

## Çfarë u bë në RideShare dhe si ta përshtas te Mr Clean Store

| Java | RideShare (çfarë bëmë) | Mr Clean Store (çfarë duhet bërë) |
|---|---|---|
| **2 – Ideja dhe skica** | Problemi i studentëve që udhëtojnë në AAB; përdoruesit (shoferi, udhëtari); 3 ekrane (lista, detajet, kërkesa në pritje); MVP me 3 veçori; çfarë lëmë për më vonë (pagesat online); si e provoj (0 vende); prova me kolegun; skica `Skica.png` | Problemi i klientëve që blejnë produkte pastrimi; përdoruesit (**klienti** dhe **menaxheri i dyqanit**); 3 ekrane: **Lista e produkteve**, **Detajet e produktit**, **Porosia në pritje**; MVP: menaxheri shton produkt, klienti shikon dhe porosit, menaxheri pranon porosinë; për më vonë: pagesat online, dërgesa me kurier; rasti kur **stoku = 0**; skica |
| **3 – Fillimi i aplikacionit** | Projekti Next.js; `src/lib/udhetimet.ts` me të dhëna statike; `KartaUdhetimi.tsx`; `/udhetimi/[id]`, `not-found.tsx`, `/udhetimi/[id]/kerkesa` (vetëm simulim “Në pritje”); 3 prova (lista në telefon, detajet e ID 2 / ID 99, kërkesa) | `src/lib/produktet.ts` (3 produkte fiktive, njëri me stok 0); `KartaProduktit.tsx`; `/produkti/[id]`, `not-found.tsx`, `/produkti/[id]/porosia` (simulim “Në pritje”, jo porosi reale) |
| **4 – Neon + PostgreSQL** | `schema.sql` me tabelën `udhetimet`; `db.ts`; lista dhe detajet lexohen nga Neon; prova: ndryshim në DB shfaqet pas rifreskimit, lista bosh me `WHERE false`, `DATABASE_URL` e gabuar | Tabela `produktet` (`id, emri, kategoria, cmimi, pershkrimi, stoku CHECK >= 0`); lexo nga Neon; të njëjtat 3 prova (p.sh. ndrysho çmimin e ID 2 dhe ktheje mbrapsht) |
| **5 – Hyrja dhe lejet** | GitHub login; `/panel`; tabela `profilet` (`github_id, emri, roli` `udhetar`/`shofer`, çdo hyrje e re = udhëtar); kolona `shofer_id` (pronësia); `src/lib/lejet.ts`; server action `panel/actions.ts` ndryshon orën vetëm nëse `shofer_id` = ID nga sesioni; prova me DevTools ku ndryshon fushën e fshehur `id` → “Nuk ke leje” | Roli `klient`/`menaxher` (default `klient`); kolona `menaxher_id` te `produktet`; në `/panel` menaxheri ndryshon **çmimin ose stokun** vetëm të produkteve të veta; produkt demo me pronar `DEMO-MENAXHER-2`; e njëjta provë me DevTools. Shpjego **identiteti / roli / pronësia** |
| **6 – PWA dhe offline** | `manifest.ts` (emri, ikonat 192/512, `standalone`); `public/sw.js` (network-first për `/api/udhetimet`, kopje me kohën e ruajtjes, kurrë POST/`/panel`/`/api/auth`); `public/offline.html`; `api/udhetimet/route.ts` me vetëm fusha publike; `components/Pwa.tsx` në `layout.tsx`; prova në DevTools → Application / Network Offline | Manifest “Mr Clean Store”; `/api/produktet` (vetëm fusha publike); katalogu lexohet offline, butoni **Porosit** i çaktivizuar offline; i njëjti cache‑strategy dhe 3 prova |
| **7 – Testimi dhe korrigjimi** | Rast prove (pa vende); parashikim; dy probleme (kolonat e skemës nuk përputheshin, mungonte `shofer_id`); korrigjimi; 3 prova (Hapat / Pritshmëria / Vëzhgimi); linqe commit **Para** dhe **Pas** | Rasti “Stoku 0”: produkti me stok 0 tregon butonin e çaktivizuar “Nuk ka në stok”; gjej e korrigjo mospërputhje në skemë; i njëjti format raporti me commit para/pas |
| **8 – Komponent klienti + Geolocation** | `Vendtakimi.tsx`: fushë teksti + “Konfirmo” (`useState`, `trim()` për tekst bosh), butoni “Përdor vendndodhjen time” kërkon leje **vetëm pas klikimit**; trajton sukses/refuzim/i padisponueshëm/timeout; faqja `/java-08-test`; prova me DevTools → Sensors (Berlin), pa koordinata reale në GitHub | `AdresaDorezimit.tsx` te detajet/porosia: shkruaj adresën ose “Përdor vendndodhjen time”; të njëjtat gjendje dhe prova; `/java-08-test`; `mobile-week08.json` |
| **9 – Përditësim optimist** | Butoni “☆ Ruaj udhëtimin” mbushet menjëherë, numri rritet, bllokon klikime gjatë pritjes, kthehet mbrapsht + “Provo përsëri” kur serveri dështon; tabela `te_preferuarat` me çelës `(github_id, udhetimi_id)`; API `PUT/DELETE /api/te-preferuarat/[id]`; `/java-09-test?id=2` me header-a prove `x-simulo-gabim` (500) dhe `x-vonese` (2 s); prova me 10 INSERT njëkohësisht | “☆ Ruaj produktin” / lista e dëshirave: tabela `te_preferuarat (github_id, produkti_id)`; i njëjti komponent optimist (`RuajTePreferuarat.tsx`, `PreferimiServer.tsx`, `lib/preferuarat.ts`); `/java-09-test?id=2` |
| **10 – Porosi reale + sinkronizim** | Tabela `kerkesat` (`ne_pritje`/`pranuar`, unik `(udhetimi_id, udhetar_id)`); `lib/kerkesat.ts`; `POST /api/udhetimet/[id]/kerkesa`, `GET .../gjendja` (polling çdo 5 s me zinxhir `setTimeout`, `Cache-Control: private, no-store`, “Po rilidhemi…” kur dështon, rilexim në ngjarjen `online`, anulim i leximit të vjetër); `POST /api/kerkesat/[id]/prano` në **transaksion** që bllokon rreshtin dhe ul vendet vetëm një herë; `scripts/test-pranimi.mjs` (`npm run test:java10`, 8/8 prova, 5 pranime njëkohësisht); `UdhetimiLive.tsx`; prova me 2 llogari GitHub (dritare normale + private) | Tabela `porosite` (`id, produkti_id, klient_id, sasia, statusi ne_pritje/pranuar`); klienti porosit, menaxheri pronar sheh porositë dhe i **pranon**; pranimi në transaksion ul **stokun** vetëm një herë dhe refuzon kur stoku = 0; polling 5 s; skripti `test-pranimi.mjs`; `/java-10-test?id=4` |

## Rregullat që duhet të ndiqen (si në RideShare)
1. **Serveri vendos, jo formulari:** ID-ja e përdoruesit merret gjithmonë nga sesioni; roli nuk zgjidhet nga formulari; telefoni dërgon vetëm ID-në e produktit/porosisë.
2. **Pa sekrete në GitHub:** `.env.local` në `.gitignore`; pa koordinata/adresa reale në foto.
3. **Vetëm të dhëna fiktive** në databazën e laboratorit; skriptet e provës fshijnë të dhënat që krijojnë.
4. **Raporti i çdo jave** ka këto seksione: *Çfarë ndërtova · Provat që bëra (Prova 1–3: Hapat / Pritshmëria / Vëzhgimi) · Ku gjendet puna · Çfarë mbetet për përmirësim · Ndihma nga AI* — dhe nga Java 8: *Prova me kolegun / me një hyrje të re* (parashikimi im, çfarë pashë realisht, skedari dhe funksioni që e shpjegon).
5. **Mos shpik rezultate:** te “Vëzhgimi” lër `PLOTËSO` që ta shkruaj unë pasi ta provoj vetë.
6. Çdo javë = një commit me emrin `java-0X`.

## Si të fillojmë
Më pyet fillimisht **në cilën javë jam** me Mr Clean Store dhe çfarë kam tashmë në repository. Pastaj ndërto vetëm atë javë, shpjegoma shkurt, dhe përgatit draftin e `java-0X.md` me të njëjtin format si RideShare.
