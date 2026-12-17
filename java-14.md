# RideShare · Java 14

## Pika e nisjes

- Commit-i fillestar: `76e3271` (java-13 commit ne raport)
- Dosja e aplikacionit: `aplikacioni/` (Next.js 16, Node 26, npm me `package-lock.json`)
- Skriptet: `dev`, `build`, `start`, `lint`, `test` (i ri), `test:java10`, `test:java11`, `test:java12`
- Të dhënat: vetëm fiktive. Testet krijojnë udhëtimet `T14-U7` (Dritoni) dhe `T14-U9` (Beni) dhe profilet `DEMO-*-14`, dhe i fshijnë në fund. Me `TEST_DATABASE_URL` testet punojnë në një databazë/degë Neon të veçantë; pa të, përdorin `DATABASE_URL` vetëm me këto rreshta fiktive.
- Parashikimi: nëse K2 pranohet pa u ulur numri i vendeve, rasti 1 duhet të dështojë dhe versioni nuk miratohet.

## 1 · Testet dhe build-i

Skedari: `aplikacioni/tests/pranim.test.mjs` (`node:test` + `node:assert/strict`). Funksioni që provohet: `pranoKerkesen()` te `src/lib/kerkesat.ts`. Statusi HTTP vjen nga `statusiPranimit` (i njëjti objekt që përdor `POST /api/kerkesat/[id]/prano`).

| Rasti | Përgatitja | Pritshmëria | Rezultati |
| --- | --- | --- | --- |
| 1 · Pranimi i vlefshëm | U7 me 1 vend, K2 e Artës në pritje; Dritoni pranon K2 | `pranuar` · 200 · K2 e pranuar · 0 vende | ✔ kaloi |
| 2 · Vendi i fundit është zënë | K1 dhe K2 në pritje për 1 vend; Dritoni pranon K1, pastaj K2 | `pa-vende` · 409 · K2 në pritje · 0 vende | ✔ kaloi |
| 3 · Shoferi tjetër nuk ka leje | U7 i Dritonit, U9 i Benit; Beni pranon K2 të U7 | `ndaluar` · 403 · K2 në pritje · 1 vend | ✔ kaloi |

Komanda (nga `aplikacioni/`):

```bash
npm test         # ℹ tests 3 · pass 3 · fail 0
npm run build    # ✓ Compiled successfully, pa gabime TypeScript
```

Gabimi i gjetur me qëllim (hapi 8): te `pranoKerkesen()` ndryshova lokalisht `SET vende = vende - 1` në `SET vende = vende`. Rezultati:

```
✖ Rasti 1 · Dritoni pranon K2 të Artës … — numëruesi i vendeve duhet të ulet 1 → 0
    actual: 1, expected: 0
✖ Rasti 2 · Vendi i fundit është zënë … — actual: 1, expected: 0
✔ Rasti 3
ℹ pass 1 · fail 2
```

Rasti 1 e kapi gabimin (K2 u pranua, por vendet mbetën 1). Rasti 2 ra gjithashtu, sepse pas K1 mbeti ende një vend. Rikthova vetëm këtë rresht; të tria provat kaluan sërish. Varianti me gabim nuk u bë commit.

- SHA i versionit të testuar: `1ee24ffe482c1420c32439b0712f19eed0186940` (`1ee24ff`, "java-14 testet e pranimit"). Testet u rinisën mbi këtë commit më 17.12.2026 18:24: 3/3 kaluan.
- CI: workflow-i ekzistues (`.github/workflows/vercel-deploy.yml`) vetëm publikon; testet nuk ekzekutohen në Actions, sepse kërkojnë databazën. Kontrolli u bë lokalisht me komandat e mësipërme.

## Rasti 1 · Pranimi i vlefshëm

- Përgatitja: U7 Gjilan → AAB i Dritonit, 1 vend i lirë. Kërkesa K2 e Artës është në pritje.
- Kush vepron: Dritoni, vozitësi dhe pronari i U7, pranon K2 një herë.
- Pritshmëria: sukses, K2 bëhet "pranuar", vendet bien 1 → 0.
- Rezultati: `pranuar` (HTTP 200), K2 = `pranuar`, vende = 0. ✔ Kaloi.
- Pse ka rëndësi: kontrollon edhe statusin e kërkesës, edhe numëruesin. Kur hoqa uljen e vendeve, pikërisht ky rast dështoi (pritej 0, erdhi 1).

## Rasti 2 · Vendi i fundit është zënë

- Përgatitja: U7 me 1 vend. K1 (Kujtimi) dhe K2 (Arta) krijohen të dyja në pritje, para çdo pranimi.
- Kush vepron: Dritoni pranon K1 (vendet bien 1 → 0), pastaj provon K2.
- Pritshmëria: 409 Konflikt, K2 mbetet në pritje, vendet mbeten 0 (jo -1).
- Rezultati: `pa-vende` (HTTP 409), K2 = `ne_pritje`, vende = 0. ✔ Kaloi.

## Rasti 3 · Shoferi tjetër nuk ka leje

- Përgatitja: U7 i Dritonit me 1 vend dhe K2 të Artës në pritje. U9 Ferizaj → AAB i Benit.
- Kush vepron: Beni, vozitës por jo pronar i U7, provon të pranojë K2.
- Pritshmëria: 403 Pa leje, asgjë nuk ndryshon.
- Rezultati: `ndaluar` (HTTP 403), K2 = `ne_pritje`, vende = 1. ✔ Kaloi.
- Pse ka rëndësi: provon pronësinë brenda të njëjtit rol. Beni është shofer, por jo i këtij udhëtimi. Serveri e lexon pronarin nga databaza, jo nga ajo që dërgon telefoni.

## 2 · Demoja publike

- Adresa Vercel: `________`
- Commit-i i publikuar (Vercel → Deployments → Source): `________`. Ky do të jetë commit-i i raportit ("java-14 raport"), që vjen pas `1ee24ff` dhe ndryshon vetëm `java-14.md`. Kodi i publikuar është i njëjti me atë të testuar.
- Hapat në telefon, me dy sesione (Arta dhe Dritoni), vetëm të dhëna fiktive:
  1. Hapa URL-në në telefon.
  2. Arta kërkoi vend.
  3. Dritoni pranoi K2.
  4. Rifreskova të dy sesionet.
  5. Krahasova: `________` (K2 e pranuar dhe i njëjti numër vendesh në të dyja?)
- Pajisja, ora dhe rezultati: `________`

## 3 · Nisja lokale

- Udhëzimet: `README.md` (instalimi me `npm ci`, `npm test`, `npm run dev/build/start`)
- Variablat (pa vlera): `DATABASE_URL`, `GITHUB_ID`, `GITHUB_SECRET`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, opsionale `TEST_DATABASE_URL`
- `.env` dhe `.env.local` nuk janë në Git (`.gitignore` në rrënjë dhe te `aplikacioni/`).

## Kufizimet

- Testet thërrasin funksionin e serverit direkt, jo rrugën HTTP me sesion GitHub. Statusi 200/403/409 provohet përmes `statusiPranimit`, që e përdor edhe route-i.
- Testet kanë nevojë për një databazë Neon me skemën e plotë; pa `DATABASE_URL` ndalen me mesazh.
- Rrjedha e plotë me hyrje në telefon provohet me dorë (seksioni 2).

## Dorëzimi

- Lidhja e Issue-t:
- Çfarë korrigjova, nëse kërkoi korrigjim kontrolli:
- Shënim: raporti krijoi commit-in e vet pas `1ee24ff`. Ai commit ndryshon vetëm këtë skedar, prandaj testet dhe build-i mbeten të vlefshëm për kodin e publikuar.
