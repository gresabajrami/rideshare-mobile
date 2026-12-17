# RideShare — Java 14

## Çfarë ndërtova
Nga Java 13 shtova tri prova automatike për pranimin e një kërkese, që një gabim te vendet ose te lejet të kapet para publikimit:

- `aplikacioni/tests/pranim.test.mjs`: tri rastet e pranimit me `node:test` dhe `node:assert/strict`. Përdorin vetëm të dhëna fiktive (udhëtimet `T14-U7` dhe `T14-U9`, profilet `DEMO-*-14`), që fshihen në fund.
- `aplikacioni/src/lib/kerkesat.ts`: tabela `statusiPranimit` (200 / 400 / 403 / 404 / 409). E nxora nga route-i që testet të provojnë të njëjtat statuse që kthen `POST /api/kerkesat/[id]/prano`. Route-i tani i merr statuset prej aty. Logjika e pranimit nuk ndryshoi.
- `aplikacioni/package.json`: skripti `npm test`.
- `README.md`: instalimi, testimi dhe nisja.

## Prova 1 — Testet dhe ndërtimi
- Skedari i testit: `aplikacioni/tests/pranim.test.mjs`
- Komanda (nga `aplikacioni/`): `npm test`, që nis `node --env-file-if-exists=.env.local --conditions=react-server --test tests/`
- Commit-i i testuar: `1ee24ffe482c1420c32439b0712f19eed0186940` ("java-14 testet e pranimit"). Mbi këtë commit: `ℹ tests 3 · pass 3 · fail 0` (17.12.2026, 18:24).
- `npm run build`: `✓ Compiled successfully`, `✓ Finished TypeScript`, pa gabime. U gjeneruan të gjitha faqet, përfshirë `/api/kerkesat/[id]/prano`.

| Rasti | Gjendja dhe veprimi | Pritshmëria | Rezultati real pas rileximit | Niveli i provës |
| --- | --- | --- | --- | --- |
| 1 · Pranimi i vlefshëm | U7 Gjilan → AAB i Dritonit, 1 vend. K2 e Artës në pritje. Dritoni pranon K2 një herë. | Sukses (200), K2 `pranuar`, 0 vende të lira | `pranuar` / 200. Rilexova nga databaza: K2 = `pranuar`, vende = 0 ✔ | Funksioni i serverit `pranoKerkesen()` kundër Neon, me të dhëna fiktive |
| 2 · Vendi i fundit është zënë | U7 me 1 vend. K1 dhe K2 krijohen në pritje para pranimit. Dritoni pranon K1, pastaj K2. | 409 Konflikt, K2 mbetet në pritje, 0 vende | `pa-vende` / 409. Rilexova: K2 = `ne_pritje`, vende = 0 (jo -1) ✔ | Funksioni i serverit kundër Neon, me të dhëna fiktive |
| 3 · Shoferi tjetër nuk ka leje | U7 i Dritonit me 1 vend dhe K2 në pritje. U9 i Benit. Beni pranon K2 në U7. | 403 Pa leje, asgjë nuk ndryshon | `ndaluar` / 403. Rilexova: K2 = `ne_pritje`, vende = 1 ✔ | Funksioni i serverit kundër Neon, me të dhëna fiktive |

**Gabimi i përkohshëm:** te `pranoKerkesen()` ndryshova lokalisht `SET vende = vende - 1` në `SET vende = vende`. **Rasti 1** e kapi gabimin: pritej `vende = 0`, por erdhi `1`. K2 u pranua pa u zënë vendi (`actual: 1, expected: 0`). Ra edhe rasti 2, për të njëjtën arsye. Rasti 3 kaloi, sepse aty nuk ndodh asnjë pranim. Rikthova vetëm këtë rresht dhe ritestimi dha `pass 3 · fail 0`. Varianti me gabim nuk u bë kurrë commit.

**Kontrolli para publikimit:** vendimi ishte **manual**. Nisa `npm test` dhe `npm run build` lokalisht mbi commit-in `1ee24ff` dhe bëra push vetëm pasi kaluan të dyja. Workflow-i i GitHub Actions (`vercel-deploy.yml`) vetëm publikon në Vercel dhe nuk i ekzekuton testet, sepse ato kërkojnë databazën. Ekzekutimi i publikimit: https://github.com/gresabajrami/rideshare-mobile/actions/runs/50113379443 (sukses, commit `8373c42`).

## Prova 2 — Demonstrimi publik
- Adresa publike: https://rideshare-mobile-plum.vercel.app
- Commit-i i publikuar: `8373c42` ("java-14 raport"). Ai vjen pas `1ee24ff` dhe ndryshon vetëm `java-14.md`, pra kodi i publikuar është i njëjti me atë të testuar.
- Pajisja dhe shfletuesi: emulim telefoni 375 × 812 (Chromium, shfletuesi i integruar i Claude), 17.12.2026 rreth 18:45. Prova në telefon fizik nuk u bë.
- Çfarë funksionoi: faqja hapet në telefon. `/udhetimi/6` tregon "Ferizaj – AAB · Ora 08:15 · Vende të lira: 0" dhe butonin "Nuk ka vende të lira". `/api/udhetimet` kthen listën nga Neon (200), pra lidhja me databazën punon.
- Çfarë nuk funksionoi: **hyrja me GitHub dështon në versionin publik.** `/api/auth/session` dhe `/api/auth/providers` kthejnë 500 me mesazhin e NextAuth "There is a problem with the server configuration". Për këtë arsye `/udhetimi/6/kerkesa` mbetet te "Po rilidhemi · gjendja ende nuk u lexua" (`/api/udhetimet/6/gjendja` → 503), dhe `POST /api/kerkesat/1/prano` pa sesion kthen 503 në vend të 401.
- Si kërkova dhe pranova një vend: **në versionin publik nuk mund të bëhej**, sepse pa hyrje as Arta nuk kërkon vend, as Dritoni nuk pranon. Kërkimi dhe pranimi u provuan vetëm me testet e serverit (Prova 1).
- Pas rifreskimit: nuk u krahasuan dy sesione, për arsyen e mësipërme.
- Shkaku i mundshëm: në Vercel mungojnë ose janë gabim variablat e NextAuth (`NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `GITHUB_ID`, `GITHUB_SECRET`). Lokalisht ato ekzistojnë te `.env.local`.

## Prova 3 — Udhëzimet në README
- Rruga e projektit: aplikacioni Next.js është në `aplikacioni/`. Raportet janë në rrënjë. Në Vercel, Root Directory = `aplikacioni`.
- Instalimi: `cd aplikacioni` dhe `npm ci`
- Nisja: `npm run dev` (http://localhost:3000), ose `npm run build` dhe pastaj `npm run start`
- Prova: `npm test`
- Variablat në `aplikacioni/.env.local` (pa vlera, jashtë Git-it): `DATABASE_URL`, `GITHUB_ID`, `GITHUB_SECRET`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, opsionale `TEST_DATABASE_URL`

## Kufizimet dhe hapi i ardhshëm
- Testet thërrasin funksionin e serverit direkt, jo rrugën HTTP me sesion GitHub. Statusi 200/403/409 provohet përmes `statusiPranimit`, që e përdor edhe route-i. Hapi i ardhshëm: një provë integrimi që thërret `POST /api/kerkesat/[id]/prano` me sesion test.
- Testet punojnë në të njëjtën databazë Neon, por vetëm me rreshta fiktive që fshihen. Hapi i ardhshëm: një degë e veçantë Neon për testet, me `TEST_DATABASE_URL`.
- CI nuk i ekzekuton testet. Hapi i ardhshëm: një hap `npm test` në Actions, me `DATABASE_URL` të degës test si secret.
- Hyrja me GitHub në Vercel nuk punon (500 nga NextAuth), prandaj demonstrimi me dy sesione nuk u bë. Hapi i ardhshëm: kontrolloj variablat e NextAuth te Vercel → Settings → Environment Variables, e ripublikoj dhe e përsëris provën me Artën dhe Dritonin në telefon.
- Kur sesioni dështon nga konfigurimi, route-et kthejnë 503 "Nuk u lidhëm me databazën", që është mesazh i pasaktë. Duhet një mesazh më i qartë.

## Përdorimi i AI
Përdora Claude Code (AI). Më ndihmoi të shkruaja testet te `tests/pranim.test.mjs`, të nxirrja `statusiPranimit`, të provoja variantin me gabim dhe të hartoja këtë raport dhe README-në. Vetë verifikova: nisa `npm test` (3/3 kaluan) dhe `npm run build` (kaloi) në terminalin tim, kontrollova publikimin në Vercel dhe lexova rezultatet. Prova e faqes publike u bë me emulim telefoni nga AI dhe zbuloi që hyrja në Vercel nuk punon. Këtë e shënova si kufizim; demonstrimi me dy sesione nuk është bërë ende.
