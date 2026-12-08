// Java 12 · prova e pranimit të forcuar (src/lib/kerkesat.ts) kundër Neon, me të dhëna fiktive.
// Krijon udhëtimet "T12-PROVE-*" dhe profile DEMO, i fshin në fund.
// Përdorimi: npm run test:java12
import { registerHooks } from "node:module";
import assert from "node:assert/strict";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec.startsWith(".") && ctx.parentURL?.endsWith(".ts") && !/\.\w+$/.test(spec)) {
      return next(spec + ".ts", ctx);
    }
    return next(spec, ctx);
  },
});

const { neon } = await import("@neondatabase/serverless");
const K = await import("../src/lib/kerkesat.ts");
const sql = neon(process.env.DATABASE_URL);

const SHOFER = "DEMO-SHOFER-12", TJETER = "DEMO-SHOFER-12X";
const A = "DEMO-UDHETAR-12A", L = "DEMO-UDHETAR-12L";
const U1 = "T12-PROVE-1", U3 = "T12-PROVE-3";
const vendet = async (u) => (await sql`SELECT vende FROM udhetimet WHERE id = ${u}`)[0].vende;
const statusi = async (k) => (await sql`SELECT statusi FROM kerkesat WHERE id = ${k}`)[0].statusi;
const fotografi = async (u) =>
  JSON.stringify(await sql`SELECT u.vende, k.id, k.statusi, k.ndryshuar FROM udhetimet u
    LEFT JOIN kerkesat k ON k.udhetimi_id = u.id WHERE u.id = ${u} ORDER BY k.id`);
let ok = 0;
const prove = async (emri, fn) => { await fn(); ok++; console.log("✓", emri); };

async function udhetimMe1Vend() {
  await sql`DELETE FROM kerkesat WHERE udhetimi_id = ${U3}`;
  await sql`UPDATE udhetimet SET vende = 1 WHERE id = ${U3}`;
  await K.dergoKerkesen(A, U3);
  await K.dergoKerkesen(L, U3);
  const rows = await sql`SELECT id::text, udhetar_id FROM kerkesat WHERE udhetimi_id = ${U3} ORDER BY id`;
  return Object.fromEntries(rows.map((r) => [r.udhetar_id, r.id]));
}

try {
  await sql`INSERT INTO profilet (github_id, emri, roli) VALUES
    (${SHOFER}, 'Dritoni (demo)', 'shofer'), (${TJETER}, 'Shofer tjetër (demo)', 'shofer'),
    (${A}, 'Arta (demo)', 'udhetar'), (${L}, 'Lira (demo)', 'udhetar')
    ON CONFLICT (github_id) DO NOTHING`;
  await sql`INSERT INTO udhetimet (id, nisja, destinacioni, ora, vendtakimi, vende, shofer_id) VALUES
    (${U1}, 'Ferizaj', 'AAB', '08:15', 'Prove', 2, ${SHOFER}),
    (${U3}, 'Ferizaj', 'AAB', '08:15', 'Prove', 1, ${SHOFER})`;

  // ---------- Rasti 1 ----------
  let kA;
  await prove("Rasti 1 · pronari pranon: 2 → 1; përsëritja s'e ul më", async () => {
    assert.equal(await K.dergoKerkesen(A, U1), "dergua");
    [{ id: kA }] = await sql`SELECT id::text FROM kerkesat WHERE udhetimi_id = ${U1}`;
    assert.equal(await K.pranoKerkesen(SHOFER, kA), "pranuar");
    assert.equal(await vendet(U1), 1);
    assert.equal((await K.lexoGjendjen(A, U1)).kerkesaIme.statusi, "pranuar");
    assert.equal(await K.pranoKerkesen(SHOFER, kA), "ishte-pranuar");
    assert.equal(await vendet(U1), 1);
  });

  // ---------- Rasti 2 ----------
  let kL;
  await prove("Rasti 2 · udhëtari dhe shoferi tjetër marrin 'ndaluar'; asgjë s'ndryshon", async () => {
    assert.equal(await K.dergoKerkesen(L, U1), "dergua");
    [{ id: kL }] = await sql`SELECT id::text FROM kerkesat WHERE udhetimi_id = ${U1} AND udhetar_id = ${L}`;
    const para = await fotografi(U1);
    assert.equal(await K.pranoKerkesen(L, kL), "ndaluar");       // udhëtari pranon kërkesën e vet
    assert.equal(await K.pranoKerkesen(A, kL), "ndaluar");       // udhëtar tjetër
    assert.equal(await K.pranoKerkesen(TJETER, kL), "ndaluar");  // shofer, por jo pronar
    assert.equal(await fotografi(U1), para, "statusi, vendet dhe ndryshuar mbeten të njëjta");
    assert.equal(await statusi(kL), "ne_pritje");
  });

  await prove("Rasti 2 · ID e pavlefshme refuzohet para databazës; ID që s'ekziston → nuk-ekziston", async () => {
    const para = await fotografi(U1);
    for (const keq of ["abc", "K-42", "-1", "0", "1.5", " 1", "1;DROP TABLE kerkesat", "9".repeat(19), ""]) {
      assert.equal(await K.pranoKerkesen(SHOFER, keq), "id-pavlefshme", JSON.stringify(keq));
    }
    assert.equal(await K.pranoKerkesen(SHOFER, "999999999"), "nuk-ekziston");
    assert.equal(await fotografi(U1), para);
  });

  await prove("databaza vetë refuzon vende negative (CHECK vende >= 0)", async () => {
    await assert.rejects(sql`UPDATE udhetimet SET vende = -1 WHERE id = ${U1}`);
    assert.equal(await vendet(U1), 1);
  });

  // ---------- Rasti 3 ----------
  for (const [emri, rendi] of [["Arta, Lira", [A, L]], ["Lira, Arta", [L, A]]]) {
    await prove(`Rasti 3 · 1 vend, dy pranime njëkohësisht (rendi ${emri}): vetëm 1 fitues`, async () => {
      const ids = await udhetimMe1Vend();
      const nisur = [];
      const pergjigjet = await Promise.all(
        rendi.map((u) => { nisur.push(performance.now()); return K.pranoKerkesen(SHOFER, ids[u]); }),
      );
      // Të dyja u nisën para se ndonjëra të mbaronte (Promise.all, pa await në mes).
      assert.equal(nisur.length, 2);
      assert.deepEqual([...pergjigjet].sort(), ["pa-vende", "pranuar"], String(pergjigjet));
      assert.equal(await vendet(U3), 0);
      const rows = await sql`SELECT statusi FROM kerkesat WHERE udhetimi_id = ${U3}`;
      assert.equal(rows.filter((r) => r.statusi === "pranuar").length, 1);
      assert.equal(rows.filter((r) => r.statusi === "ne_pritje").length, 1);
      const fituesi = rendi[pergjigjet.indexOf("pranuar")];
      const humbesi = rendi.find((u) => u !== fituesi);
      assert.equal((await K.lexoGjendjen(fituesi, U3)).kerkesaIme.statusi, "pranuar");
      assert.equal((await K.lexoGjendjen(humbesi, U3)).kerkesaIme.statusi, "ne_pritje");
      assert.equal((await K.lexoGjendjen(humbesi, U3)).udhetimi.vende, 0);
      console.log(`   përgjigjet: ${rendi.map((u, i) => `${u.slice(-1)}=${pergjigjet[i]}`).join(", ")} · vende 0`);
    });
  }

  await prove("Rasti 3 · 10 raunde gara: gjithmonë saktë 1 pranim dhe 0 vende", async () => {
    for (let i = 0; i < 10; i++) {
      const ids = await udhetimMe1Vend();
      const r = await Promise.all([K.pranoKerkesen(SHOFER, ids[A]), K.pranoKerkesen(SHOFER, ids[L])]);
      assert.equal(r.filter((x) => x === "pranuar").length, 1, String(r));
      assert.equal(await vendet(U3), 0);
    }
  });

  await prove("Me 0 vende: pranimi i përsëritur s'konfirmon kërkesë të re", async () => {
    const [{ id }] = await sql`SELECT id::text FROM kerkesat WHERE udhetimi_id = ${U3} AND statusi = 'ne_pritje'`;
    assert.equal(await K.pranoKerkesen(SHOFER, id), "pa-vende");
    assert.equal(await statusi(id), "ne_pritje");
    assert.equal(await vendet(U3), 0);
  });

  console.log(`\nTë gjitha ${ok} provat kaluan.`);
} finally {
  await sql`DELETE FROM udhetimet WHERE id IN (${U1}, ${U3})`;
  await sql`DELETE FROM profilet WHERE github_id IN (${SHOFER}, ${TJETER}, ${A}, ${L})`;
  const mbetur = await sql`SELECT count(*)::int AS n FROM kerkesat WHERE udhetimi_id IN (${U1}, ${U3})`;
  console.log("Pastrimi: kërkesa fiktive të mbetura =", mbetur[0].n);
}
