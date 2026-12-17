# rideshare-mobile

Aplikacioni RideShare (Next.js) ndodhet në dosjen `aplikacioni/`. Raportet javore janë në rrënjë (`java-XX.md`).

## Instalimi

```bash
cd aplikacioni
npm ci
```

Krijo `aplikacioni/.env.local` me këto variabla (vlerat nuk ruhen në Git):

- `DATABASE_URL` – lidhja me databazën Neon (Postgres)
- `GITHUB_ID`, `GITHUB_SECRET` – aplikacioni OAuth i GitHub për hyrjen
- `NEXTAUTH_SECRET`, `NEXTAUTH_URL` – NextAuth
- `TEST_DATABASE_URL` (opsionale) – databazë/degë e veçantë për testet; nëse mungon, testet përdorin `DATABASE_URL`

Skema: `schema.sql` dhe më pas `schema-java05.sql` … `schema-java12.sql`.

## Testimi

```bash
npm test
```

Nis `tests/pranim.test.mjs` me `node:test`: pranimi i vlefshëm, vendi i fundit i zënë (409) dhe veprimi nga një shofer tjetër (403). Testet krijojnë udhëtime dhe profile fiktive (`T14-*`, `DEMO-*-14`) dhe i fshijnë në fund.

## Nisja

```bash
npm run dev            # zhvillim, http://localhost:3000
npm run build          # build-i i prodhimit
npm run start          # nis build-in
```

Publikimi: Vercel, me `aplikacioni/` si Root Directory.
