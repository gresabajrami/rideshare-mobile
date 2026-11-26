// Prova e njoftimeve (src/lib/njoftimet.ts + pranoKerkesen) kundër Neon, me të dhëna fiktive.
// Krijon udhëtimin "T11-PROVE" dhe profile DEMO, i fshin në fund.
// Përdorimi: npm run test:java11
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
const N = await import("../src/lib/njoftimet.ts");
const sql = neon(process.env.DATABASE_URL);

const SHOFER = "DEMO-SHOFER-11", A = "DEMO-UDHETAR-11A", B = "DEMO-UDHETAR-11B", U = "T11-PROVE";
const numri = async (kerkesaId) =>
  (await sql`SELECT count(*)::int AS n FROM njoftimet WHERE kerkesa_id = ${kerkesaId}`)[0].n;
const vendet = async () => (await sql`SELECT vende FROM udhetimet WHERE id = ${U}`)[0].vende;
let ok = 0;
const prove = async (emri, fn) => { await fn(); ok++; console.log("✓", emri); };

try {
  await sql`INSERT INTO profilet (github_id, emri, roli) VALUES
    (${SHOFER}, 'Dritoni (demo)', 'shofer'), (${A}, 'Arta (demo)', 'udhetar'), (${B}, 'Besa (demo)', 'udhetar')
    ON CONFLICT (github_id) DO NOTHING`;
  await sql`INSERT INTO udhetimet (id, nisja, destinacioni, ora, vendtakimi, vende, shofer_id)
    VALUES (${U}, 'Ferizaj', 'AAB', '08:15', 'Prove', 2, ${SHOFER})`;

  let kerkesaA, njoftimiA;

  await prove("kërkesa në pritje nuk krijon njoftim; GET i leximit s'krijon asgjë", async () => {
    assert.equal(await K.dergoKerkesen(A, U), "dergua");
    [{ id: kerkesaA }] = await sql`SELECT id::text FROM kerkesat WHERE udhetimi_id = ${U} AND udhetar_id = ${A}`;
    await N.lexoNjoftimet(A);
    await N.lexoNjoftimet(A);
    assert.equal(await numri(kerkesaA), 0);
    assert.equal((await N.lexoNjoftimet(A)).palexuara, 0);
  });

  await prove("Rasti 1: pranimi krijon 1 njoftim të palexuar për Artën (created_at, read_at null)", async () => {
    assert.equal(await K.pranoKerkesen(SHOFER, kerkesaA), "pranuar");
    const l = await N.lexoNjoftimet(A);
    assert.equal(l.njoftimet.length, 1);
    assert.equal(l.palexuara, 1);
    const n = l.njoftimet[0];
    assert.equal(n.kerkesaId, kerkesaA);
    assert.equal(n.udhetimiId, U);
    assert.equal(n.teksti, "Dritoni (demo) e pranoi kërkesën");
    assert.ok(n.krijuar);
    assert.equal(n.lexuar, null);
    njoftimiA = n.id;
    const [{ marresi_id }] = await sql`SELECT marresi_id FROM njoftimet WHERE id = ${njoftimiA}`;
    assert.equal(marresi_id, A, "marrësi vendoset nga serveri");
  });

  await prove("e njëjta përgjigje 5 herë njëkohësisht + më vonë: mbetet 1 njoftim, vendet 1", async () => {
    const r = await Promise.all(Array.from({ length: 5 }, () => K.pranoKerkesen(SHOFER, kerkesaA)));
    assert.ok(r.every((x) => x === "ishte-pranuar"), String(r));
    assert.equal(await K.pranoKerkesen(SHOFER, kerkesaA), "ishte-pranuar");
    assert.equal(await numri(kerkesaA), 1);
    assert.equal(await vendet(), 1);
  });

  await prove("pranimi nga jo-pronari s'krijon njoftim", async () => {
    assert.equal(await K.dergoKerkesen(B, U), "dergua");
    const [{ id }] = await sql`SELECT id::text FROM kerkesat WHERE udhetimi_id = ${U} AND udhetar_id = ${B}`;
    assert.equal(await K.pranoKerkesen(A, id), "ndaluar");
    assert.equal(await numri(id), 0);
  });

  await prove("njoftimet e Artës nuk i kthehen Besës", async () => {
    const l = await N.lexoNjoftimet(B);
    assert.equal(l.njoftimet.length, 0);
    assert.equal(l.palexuara, 0);
  });

  await prove("detajet e kërkesës: Arta dhe shoferi po; Besa jo", async () => {
    const d = await N.lexoKerkesen(A, kerkesaA);
    assert.equal(d.id, kerkesaA);
    assert.equal(d.statusi, "pranuar");
    assert.equal(d.roli, "udhetar");
    assert.equal((await N.lexoKerkesen(SHOFER, kerkesaA)).roli, "pronar");
    assert.equal(await N.lexoKerkesen(B, kerkesaA), null);
  });

  await prove("ID-ja e njoftimit s'mjafton: Besa s'mund ta shënojë njoftimin e Artës", async () => {
    assert.equal((await N.shenoSiTeLexuar(B, njoftimiA)).rezultati, "nuk-ekziston");
    assert.equal((await N.lexoNjoftimet(A)).palexuara, 1);
  });

  await prove("Rasti 2: Arta e shënon si të lexuar; numri bëhet 0, historia mbetet", async () => {
    const r = await N.shenoSiTeLexuar(A, njoftimiA);
    assert.equal(r.rezultati, "lexuar");
    assert.equal(r.palexuara, 0);
    assert.ok(r.njoftimi.lexuar);
    const l = await N.lexoNjoftimet(A); // si pas Refresh
    assert.equal(l.njoftimet.length, 1);
    assert.equal(l.palexuara, 0);
    assert.equal(l.njoftimet[0].lexuar, r.njoftimi.lexuar);
  });

  await prove("leximi i përsëritur s'ndryshon read_at, kërkesën as vendet", async () => {
    const [para] = await sql`SELECT read_at FROM njoftimet WHERE id = ${njoftimiA}`;
    const r = await N.shenoSiTeLexuar(A, njoftimiA);
    assert.equal(r.rezultati, "lexuar");
    const [pas] = await sql`SELECT read_at FROM njoftimet WHERE id = ${njoftimiA}`;
    assert.equal(+pas.read_at, +para.read_at);
    assert.equal(await vendet(), 1);
    assert.equal((await N.lexoKerkesen(A, kerkesaA)).statusi, "pranuar");
    assert.equal(await numri(kerkesaA), 1);
  });

  await prove("ID të pavlefshme", async () => {
    assert.equal((await N.shenoSiTeLexuar(A, "abc")).rezultati, "nuk-ekziston");
    assert.equal((await N.shenoSiTeLexuar(A, "999999999")).rezultati, "nuk-ekziston");
    assert.equal(await N.lexoKerkesen(A, "1 OR 1=1"), null);
  });

  console.log(`\nTë gjitha ${ok} provat kaluan.`);
} finally {
  await sql`DELETE FROM udhetimet WHERE id = ${U}`; // kerkesat dhe njoftimet fshihen me CASCADE
  await sql`DELETE FROM profilet WHERE github_id IN (${SHOFER}, ${A}, ${B})`;
  const mbetur = await sql`SELECT count(*)::int AS n FROM njoftimet WHERE marresi_id IN (${A}, ${B})`;
  console.log("Pastrimi: njoftime fiktive të mbetura =", mbetur[0].n);
}
