# RideShare — Java 11

## Çfarë ndërtova
Kur shoferi pronar pranon një kërkesë, udhëtari merr një njoftim personal brenda aplikacionit. Njoftimi ruhet në Neon dhe hap kërkesën e saktë.

Tabela e re `njoftimet` (`schema-java11.sql`) ka: `id`, `marresi_id` (udhëtari i kërkesës), `kerkesa_id` (lidhja), `lloji` (`pranuar`), `created_at` dhe `read_at` (null deri në hapje). Çelësi unik `(kerkesa_id, lloji)` nuk lejon një njoftim të dytë për të njëjtën përgjigje. Teksti nuk ruhet. Ndërtohet gjatë leximit nga lloji dhe emri i shoferit, p.sh. “Dritoni e pranoi kërkesën”.

**Krijimi (Hapi 2).** Njoftimi krijohet te `pranoKerkesen()` në të njëjtin transaksion me pranimin. Hyn në të njëjtën deklaratë me kalimin `ne_pritje → pranuar` dhe uljen e vendeve, si CTE `INSERT … SELECT FROM k`. Prandaj krijohet vetëm nëse kalimi ndodhi realisht. Marrësin e vendos serveri (`udhetar_id` i kërkesës), jo telefoni. Një pranim i përsëritur kthen `ishte-pranuar` dhe nuk shton rresht. Rruga GET nuk krijon njoftime. Refuzimi nuk ekziston në projekt, kështu që nuk e shtova.

**Lista dhe numri (Hapi 3).** `GET /api/njoftimet` lexon vetëm njoftimet ku `marresi_id` është përdoruesi i sesionit. Kthen listën dhe numrin e palexuarave (`read_at IS NULL`), me `Cache-Control: private, no-store`. Komponenti `Njoftimet.tsx` ndjek të njëjtin model leximi si `UdhetimiLive` të javës 10: zinxhir `setTimeout` çdo 5 s, lexim i menjëhershëm kur vjen ngjarja `online`, dhe pamja e fundit ruhet kur leximi dështon (“Pa lidhje · pamja e fundit”). Në leximin e parë të suksesshëm (hapja fillestare ose Refresh), ID-të ekzistuese vetëm ruhen si të para, pa toast. Toast-i del vetëm për një ID të re dhe vetëm një herë gjatë sesionit të hapur. Lista mbetet edhe pasi toast-i zhduket.

**Hapja dhe leximi (Hapi 4).** Butoni “Hap kërkesën K-x” hap `/kerkesat/[id]?njoftimi=N`, sipas ID-së së kërkesës të ruajtur në njoftim. Faqja e serverit (`lexoKerkesen()`) e tregon kërkesën vetëm udhëtarit të saj ose shoferit pronar. Për të tjerët kthen 404. Pastaj `ShenoLexuar.tsx` dërgon `POST /api/njoftimet/[id]/lexuar`. Serveri vendos `read_at = COALESCE(read_at, now())` vetëm nëse `marresi_id` është përdoruesi i sesionit, sepse ID-ja e njoftimit vetëm nuk e autorizon. Leximi i përsëritur nuk ndryshon `read_at`, kërkesën ose vendet. Mesazhi “Njoftimi N-x u shënua si i lexuar” del vetëm pas konfirmimit të serverit. Kur ruajtja dështon, njoftimi mbetet i palexuar me butonin “Provo përsëri”. Njoftimi nuk fshihet dhe mbetet në histori. “← Kthehu te njoftimet” të kthen te lista.

Faqja e provës: `/java-11-test?id=4` (njoftimet + udhëtimi live i javës 10).

## Prova e funksioneve të serverit (e ekzekutuar)
Komanda: `npm run test:java11` (`scripts/test-njoftimet.mjs`). Thërret direkt `src/lib/kerkesat.ts` dhe `src/lib/njoftimet.ts` në Neon, me udhëtimin fiktiv `T11-PROVE` (2 vende) dhe profile DEMO. Të gjitha fshihen në fund.
Rezultati: 10/10 kaluan. `npm run test:java10` kalon ende 8/8.
- Kërkesa në pritje dhe leximet GET nuk krijojnë njoftim.
- Pranimi krijon 1 njoftim të palexuar për udhëtarin, me `created_at` të mbushur dhe `read_at` null. Teksti është “Dritoni (demo) e pranoi kërkesën”.
- **I njëjti pranim 5 herë njëkohësisht + një herë më vonë:** mbetet 1 njoftim, vendet 2 → 1 vetëm një herë.
- Pranimi nga jo-pronari nuk krijon njoftim.
- Njoftimet e Artës nuk i kthehen Besës. Besa merr 404 për detajet e kërkesës së Artës dhe nuk mund ta shënojë njoftimin e saj si të lexuar.
- Arta e shënon si të lexuar: numri bëhet 0 dhe historia mbetet 1 rresht pas rileximit.
- Leximi i përsëritur nuk ndryshon `read_at`, statusin “pranuar” ose vendet.

## Provat në aplikacion
Konfigurimi: shoferi (llogaria ime, pronare e udhëtimeve 2, 4 dhe 5) në dritare normale. Udhëtari (llogari tjetër GitHub) në dritare private. Të dy te `/java-11-test?id=4` (Rasti 1–2) dhe `/java-11-test?id=2` (Rasti 3).
Para provës i rivendosa udhëtimet fiktive (shih komentin te `schema-java11.sql`): kërkesat e 4 dhe 5 fshihen dhe vendet kthehen në 2.

### Rasti 1: Përgjigjja bëhet njoftim
Hapat: Udhëtari dërgon kërkesë. Shoferi klikon “Prano kërkesën”.
Parashikimi: Shoferi sheh “Pranimi u ruajt” dhe 1 vend. Brenda ≤5 s, pa Refresh, udhëtari sheh 1 notification, toast-in “… e pranoi kërkesën · Kërkesa K-x” dhe në listë “N-x · I PALEXUAR”. Në Neon ka 1 rresht me `read_at` null.
ID e kërkesës: K-10 (udhëtimi 4). ID e njoftimit: N-3. Numri i rekordeve: 1.
Vëzhgimi: Kërkesa K-10 kaloi në `pranuar` dhe vendet e udhëtimit 4 ranë nga 2 në 1. Në Neon u krijua 1 njoftim (N-3) për udhëtarin e kërkesës (`marresi_id` = udhëtari, jo shoferi), me `created_at` 2026-11-26 20:56 UTC dhe `read_at` null. Kaloi.

### Rasti 2: Hapja dhe shënimi si i lexuar
Hapat: Udhëtari klikon “Hap kërkesën K-x”, pastaj “← Kthehu te njoftimet”, pastaj Refresh.
Parashikimi: Hapen detajet e K-x (Statusi: U pranua, Vende të lira: 1) dhe “Njoftimi N-x u shënua si i lexuar.” Në listë numri është 0 dhe njoftimi shfaqet “I LEXUAR”. Pas Refresh historia mbetet, pa toast të ri. Në Network, `POST /api/njoftimet/N/lexuar` kthen `"palexuara":0`.
Vëzhgimi: Udhëtari hapi K-10 nga njoftimi N-3. Në Neon `read_at` i N-3 u ruajt 2026-11-26 20:58 UTC (2 minuta pas krijimit). Njoftimi mbeti në histori (1 rresht, nuk u fshi), kërkesa mbeti `pranuar` dhe vendet mbetën 1, pra hapja nuk pranoi vend tjetër. Kaloi.

### Rasti 3: Rilidhja pa njoftime të dyfishta (udhëtimi 2)
Hapat: Udhëtari dërgon kërkesë te `/java-11-test?id=2`. Vetëm te udhëtari: DevTools → Network → Offline. Shoferi pranon. Te udhëtari: Network → No throttling, pa Refresh. Pastaj prit edhe dy lexime (≈10 s).
Parashikimi: Offline, udhëtari sheh “Pa lidhje · pamja e fundit” dhe 🔔 0. Pas rikthimit leximi bëhet menjëherë dhe del 1 njoftim me 1 toast. Dy leximet e tjera e mbajnë numrin 1, pa toast të dytë për të njëjtën ID. Në Neon mbetet 1 rresht.
ID e kërkesës: K-12 (udhëtimi 2, që kishte 1 vend). ID e njoftimit: N-4. Numri i rekordeve: 1.
Vëzhgimi: Shoferi pranoi K-12 ndërsa udhëtari ishte offline. Vendet e udhëtimit 2 ranë 1 → 0 vetëm një herë. Pas rikthimit të rrjetit njoftimi N-4 mbërriti te udhëtari, dhe leximet e mëvonshme nuk krijuan kopje: në Neon ka vetëm 1 njoftim për K-12, krijuar 21:01:56 UTC dhe lexuar 21:02:15 UTC. Kaloi.

## Ku gjendet puna
aplikacioni/schema-java11.sql
aplikacioni/src/lib/kerkesat.ts (pranoKerkesen: njoftimi në të njëjtin transaksion)
aplikacioni/src/lib/njoftimet.ts
aplikacioni/src/app/api/njoftimet/route.ts
aplikacioni/src/app/api/njoftimet/[id]/lexuar/route.ts
aplikacioni/src/app/kerkesat/[id]/page.tsx
aplikacioni/src/components/Njoftimet.tsx, aplikacioni/src/components/ShenoLexuar.tsx
aplikacioni/src/app/java-11-test/page.tsx
aplikacioni/scripts/test-njoftimet.mjs
mobile-week11.json

## Kufizime
- Njoftimet vijnë me lexim periodik (5 s), jo me Push. Web Push dhe leja e pajisjes (opsionale) nuk janë ndërtuar, dhe nuk ka çelësa VAPID.
- Ka vetëm llojin `pranuar`. Refuzimi nuk ekziston ende në projekt.
- Njoftimet për kërkesat e pranuara para Java 11 nuk krijohen prapavepruese.
- Toast-i mbahet mend vetëm sa është faqja e hapur. Pas Refresh historia ngarkohet pa toast, ashtu siç kërkohet.

## Ndihma nga AI (Artificial Intelligence – inteligjencë artificiale)
Po. Me Claude Code shkrova skemën, funksionet e serverit, komponentët dhe skriptin e provës.
