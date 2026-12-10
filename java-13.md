# RideShare · Java 13

## Pika e nisjes

- Faqja dhe skenari fiktiv: `http://localhost:3013/` · lista e udhëtimeve fiktive nga Neon
- Pajisja ose emulimi, gjerësia, shfletuesi dhe versioni: Lighthouse 12.8.2 · Mobile (emulim, 412 px) · Brave/Chromium headless 158
- Mënyra e nisjes, profili i rrjetit dhe gjendja e cache-it: `npm run build` + `npm run start -- -p 3013` · rrjeti i simuluar Mobile i Lighthouse (Slow 4G) · cache e pastruar nga Lighthouse në çdo matje
- Problemi që pashë dhe çfarë parashikova: elementi LCP është titulli `h1`. Te LCP breakdown, Time to first byte ishte 140–630 ms, sepse faqja priste leximin e udhëtimeve nga Neon para se të dërgonte HTML-në. Parashikova që, nëse titulli dërgohet pa pritur databazën, TTFB dhe LCP do të ulen.

## Matjet

Përdor të njëjtën metrikë me të njëjtën njësi dhe kushtet e mësipërme.

| Versioni | Commit | Metrika / njësia | Matja 1 | Matja 2 | Matja 3 | Mediana |
| --- | --- | --- | --- | --- | --- | --- |
| Para | 50c29db | LCP / s | 2,4 | 2,2 | 2,2 | 2,2 s |
| Pas | (commit i Javës 13) | LCP / s | 2,2 | 2,2 | 2,3 | 2,2 s |

## Ndryshimi

- Çfarë ndryshova dhe në cilin skedar: `aplikacioni/src/app/page.tsx`. Leximi i udhëtimeve u zhvendos te komponenti `ListaUdhetimeve` brenda `<Suspense>`. Titulli dhe lidhjet dërgohen menjëherë, kurse lista vjen me streaming kur përgjigjet databaza. Faqja mbetet `force-dynamic`, pa cache, që vendet të jenë gjithmonë të sakta.
- Çfarë tregojnë matjet dhe çfarë mund të ketë ndikuar në to: mediana e LCP mbeti e njëjtë (2,19 s para, 2,18 s pas, në milisekonda 2186 → 2184). Time to first byte ra nga 143–633 ms në 8–9 ms, pra ndryshimi e bëri atë që parashikova për serverin. LCP nuk lëvizi, sepse pjesën më të madhe të saj e zë rrjeti i simuluar Mobile (Slow 4G), skedari CSS që bllokon shfaqjen dhe fontet, jo pritja e databazës. Matja e parë Para (2,4 s, TTFB 633 ms) ishte më e ngadaltë, ndoshta sepse lidhja me Neon ishte "e ftohtë".
- Lidhja e provës ose e pamjes pa të dhëna personale: raportet Lighthouse u ruajtën lokalisht (para-1…3, pas-1…3), me të dhëna fiktive nga Neon.

## Rasti 1 · Lista mbërrin më shpejt

- Filtri që provova dhe detajet që u hapën: lista kryesore shfaq udhëtimet fiktive (p.sh. Prishtinë – AAB). Pas ndryshimit lista vjen menjëherë pas titullit, dhe "Shiko detajet" hap faqen `/udhetimi/[id]` si më parë.

## Rasti 2 · Pamja mbetet e qëndrueshme

- Pamja në telefon dhe çfarë ndodhi me butonin gjatë ngarkimit: CLS = 0 në të gjashtë matjet. Teksti "Po ngarkohen udhëtimet…" zëvendësohet nga lista në fund të faqes, kështu që asnjë element sipër saj nuk lëviz.

## Rasti 3 · Optimizimi ruan saktësinë

- Kërkesa fiktive dhe numri i vendeve para/pas pranimit: `npm run test:java10` dhe `npm run test:java12`, me udhëtime dhe profile DEMO. Pranimi ul vendet 1 → 0 dhe 2 → 1.
- Çfarë ndodhi kur riprovova veprimin dhe kur hapa një llogari tjetër: 5 pranime njëkohësisht i ulin vendet vetëm një herë, dhe pranimi i përsëritur nuk i ul më. Një udhëtar tjetër nuk e sheh kërkesën private, dhe një jo-pronar merr "ndaluar". Të 16 provat kaluan dhe të dhënat fiktive u fshinë. Faqja kryesore kthen `Cache-Control: no-store`, pra lista nuk tregon vende të vjetra.
- Çfarë dështoi ose mbeti pa provuar: LCP nuk u përmirësua. Si hap tjetër mund të provohet CSS që nuk bllokon shfaqjen (rreth 140 ms). Rrjedha e plotë me hyrje me GitHub në shfletues nuk u provua; u provuan funksionet e serverit me skriptet.

## Dorëzimi

- Lidhja e Issue-t, pasi ta hapësh:
- Çfarë korrigjova, nëse kërkoi korrigjim kontrolli:
