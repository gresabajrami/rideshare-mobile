// Java 14 · Tri provat e pranimit (src/lib/kerkesat.ts) me node:test, kundër Neon, me të dhëna fiktive.
// Krijon udhëtimet "T14-U7" (Dritoni) dhe "T14-U9" (Beni) dhe profile DEMO-*-14; i fshin në fund.
// Nëse ekziston TEST_DATABASE_URL (p.sh. një degë e veçantë Neon), provat punojnë aty.
// Nisja: npm test   (ose: node --env-file=.env.local --conditions=react-server --test tests/pranim.test.mjs)
import { registerHooks } from "node:module";
import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";

// Lejo importet pa prapashtesë ("./db") nga skedarët .ts.
registerHooks({
  resolve(spec, ctx, next) {
    if (spec.startsWith(".") && ctx.parentURL?.endsWith(".ts") && !/\.\w+$/.test(spec)) {
      return next(spec + ".ts", ctx);
    }
    return next(spec, ctx);
  },
});

if (process.env.TEST_DATABASE_URL) process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
assert.ok(process.env.DATABASE_URL, "Mungon DATABASE_URL (ose TEST_DATABASE_URL) në mjedis.");

const { neon } = await import("@neondatabase/serverless");
const K = await import("../src/lib/kerkesat.ts");
const sql = neon(process.env.DATABASE_URL);

// Të dhëna fiktive: emrat e udhëzuesit, ID me prapashtesë që s'përplasen me të dhënat reale.
const DRITONI = "DEMO-SHOFER-14D";   // vozitës i U7
const BENI = "DEMO-SHOFER-14B";      // vozitës i U9
const ARTA = "DEMO-UDHETAR-14A";     // kërkesa K2
const KUJTIMI = "DEMO-UDHETAR-14K";  // kërkesa K1 (vetëm te rasti 2)
const U7 = "T14-U7", U9 = "T14-U9";
const PROFILET = [DRITONI, BENI, ARTA, KUJTIMI];

const vendet = async (u) => (await sql`SELECT vende FROM udhetimet WHERE id = ${u}`)[0].vende;
const statusi = async (k) => (await sql`SELECT statusi FROM kerkesat WHERE id = ${k}`)[0].statusi;
const kerkese = async (u, udhetari) =>
  (await sql`INSERT INTO kerkesat (udhetimi_id, udhetar_id) VALUES (${u}, ${udhetari}) RETURNING id::text`)[0].id;

async function pastro() {
  await sql`DELETE FROM udhetimet WHERE id IN (${U7}, ${U9})`; // kërkesat dhe njoftimet fshihen me CASCADE
  await sql`DELETE FROM profilet WHERE github_id = ANY(${PROFILET})`;
}

before(async () => {
  await pastro(); // nëse një nisje e mëparshme u ndërpre
  await sql`INSERT INTO profilet (github_id, emri, roli) VALUES
    (${DRITONI}, 'Dritoni (demo)', 'shofer'), (${BENI}, 'Beni (demo)', 'shofer'),
    (${ARTA}, 'Arta (demo)', 'udhetar'), (${KUJTIMI}, 'Kujtimi (demo)', 'udhetar')`;
  await sql`INSERT INTO udhetimet (id, nisja, destinacioni, ora, vendtakimi, vende, shofer_id) VALUES
    (${U7}, 'Gjilan', 'AAB', '08:00', 'Prove Java 14', 1, ${DRITONI}),
    (${U9}, 'Ferizaj', 'AAB', '09:00', 'Prove Java 14', 1, ${BENI})`;
});

// Çdo rast nis nga e njëjta gjendje: U7 me 1 vend të lirë dhe pa kërkesa.
beforeEach(async () => {
  await sql`DELETE FROM kerkesat WHERE udhetimi_id IN (${U7}, ${U9})`;
  await sql`UPDATE udhetimet SET vende = 1 WHERE id IN (${U7}, ${U9})`;
});

after(async () => {
  await pastro();
  const [{ n }] = await sql`SELECT count(*)::int AS n FROM udhetimet WHERE id IN (${U7}, ${U9})`;
  assert.equal(n, 0, "të dhënat fiktive duhej të fshiheshin");
});

test("Rasti 1 · Dritoni pranon K2 të Artës: sukses, K2 e pranuar, 0 vende të lira", async () => {
  const k2 = await kerkese(U7, ARTA);
  assert.equal(await vendet(U7), 1, "para pranimit: 1 vend i lirë");

  const r = await K.pranoKerkesen(DRITONI, k2);

  assert.equal(r, "pranuar");
  assert.equal(K.statusiPranimit[r], 200);
  assert.equal(await statusi(k2), "pranuar", "statusi i kërkesës");
  assert.equal(await vendet(U7), 0, "numëruesi i vendeve duhet të ulet 1 → 0");
});

test("Rasti 2 · Vendi i fundit është zënë: K2 merr 409 dhe mbetet në pritje", async () => {
  // K2 krijohet para pranimit të K1, kur ka ende një vend.
  const k1 = await kerkese(U7, KUJTIMI);
  const k2 = await kerkese(U7, ARTA);
  assert.equal(await K.pranoKerkesen(DRITONI, k1), "pranuar");
  assert.equal(await vendet(U7), 0);

  const r = await K.pranoKerkesen(DRITONI, k2);

  assert.equal(r, "pa-vende");
  assert.equal(K.statusiPranimit[r], 409, "Konflikt");
  assert.equal(await statusi(k2), "ne_pritje");
  assert.equal(await vendet(U7), 0, "vendet nuk bëhen negative");
});

test("Rasti 3 · Beni (vozitës i U9) provon të pranojë K2 në U7: 403, asgjë s'ndryshon", async () => {
  const k2 = await kerkese(U7, ARTA);

  const r = await K.pranoKerkesen(BENI, k2);

  assert.equal(r, "ndaluar");
  assert.equal(K.statusiPranimit[r], 403, "Pa leje");
  assert.equal(await statusi(k2), "ne_pritje");
  assert.equal(await vendet(U7), 1, "vendi i lirë mbetet");
});
