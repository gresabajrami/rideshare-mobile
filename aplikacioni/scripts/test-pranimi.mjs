// Prova e funksioneve të serverit (src/lib/kerkesat.ts) kundër Neon, me të dhëna fiktive.
// Krijon udhëtimin "T10-PROVE" dhe profile DEMO, i fshin në fund.
// Përdorimi: node --env-file=.env.local --conditions=react-server scripts/test-pranimi.mjs
import { registerHooks } from "node:module";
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

const { neon } = await import("@neondatabase/serverless");
const K = await import("../src/lib/kerkesat.ts");
const sql = neon(process.env.DATABASE_URL);

const SHOFER = "DEMO-SHOFER-10", A = "DEMO-UDHETAR-10A", B = "DEMO-UDHETAR-10B", U = "T10-PROVE";
const vendet = async () => (await sql`SELECT vende FROM udhetimet WHERE id = ${U}`)[0].vende;
let ok = 0;
const prove = async (emri, fn) => { await fn(); ok++; console.log("✓", emri); };

try {
  await sql`INSERT INTO profilet (github_id, emri, roli) VALUES
    (${SHOFER}, 'Dritoni (demo)', 'shofer'), (${A}, 'Arta (demo)', 'udhetar'), (${B}, 'Besa (demo)', 'udhetar')
    ON CONFLICT (github_id) DO NOTHING`;
  await sql`INSERT INTO udhetimet (id, nisja, destinacioni, ora, vendtakimi, vende, shofer_id)
    VALUES (${U}, 'Ferizaj', 'AAB', '08:15', 'Prove', 1, ${SHOFER})`;

  let kerkesaA;
  await prove("Arta dërgon kërkesë; përsëritja nuk krijon kopje", async () => {
    assert.equal(await K.dergoKerkesen(A, U), "dergua");
    assert.equal(await K.dergoKerkesen(A, U), "ekzistonte");
    const rows = await sql`SELECT id::text, statusi FROM kerkesat WHERE udhetimi_id = ${U}`;
    assert.equal(rows.length, 1);
    assert.equal(rows[0].statusi, "ne_pritje");
    kerkesaA = rows[0].id;
    assert.equal(await vendet(), 1, "kërkesa nuk ul vendet");
  });

  await prove("shoferi s'kërkon vend në udhëtimin e vet", async () => {
    assert.equal(await K.dergoKerkesen(SHOFER, U), "pronari");
  });

  await prove("leximi: pronari sheh kërkesën, Besa jo", async () => {
    const s = await K.lexoGjendjen(SHOFER, U);
    assert.equal(s.roli, "pronar");
    assert.equal(s.kerkesat.length, 1);
    const b = await K.lexoGjendjen(B, U);
    assert.equal(b.kerkesat.length, 0);
    assert.equal(b.kerkesaIme, null);
    const a = await K.lexoGjendjen(A, U);
    assert.equal(a.kerkesaIme.statusi, "ne_pritje");
  });

  await prove("jo-pronari nuk pranon; vendet mbeten 1", async () => {
    assert.equal(await K.pranoKerkesen(B, kerkesaA), "ndaluar");
    assert.equal(await vendet(), 1);
  });

  await prove("i njëjti pranim 5 herë njëkohësisht ul vendet vetëm një herë", async () => {
    const r = await Promise.all(Array.from({ length: 5 }, () => K.pranoKerkesen(SHOFER, kerkesaA)));
    assert.equal(r.filter((x) => x === "pranuar").length, 1, String(r));
    assert.equal(r.filter((x) => x === "ishte-pranuar").length, 4, String(r));
    assert.equal(await vendet(), 0);
  });

  await prove("pranimi i përsëritur më vonë nuk e ul më numrin", async () => {
    assert.equal(await K.pranoKerkesen(SHOFER, kerkesaA), "ishte-pranuar");
    assert.equal(await vendet(), 0);
    assert.equal((await K.lexoGjendjen(A, U)).kerkesaIme.statusi, "pranuar");
  });

  await prove("me 0 vende: kërkesë e re refuzohet dhe pranimi s'konfirmon vend", async () => {
    assert.equal(await K.dergoKerkesen(B, U), "pa-vende");
    // Kërkesë që kishte mbërritur para se vendet të mbaronin:
    const [{ id }] = await sql`INSERT INTO kerkesat (udhetimi_id, udhetar_id) VALUES (${U}, ${B}) RETURNING id::text`;
    assert.equal(await K.pranoKerkesen(SHOFER, id), "pa-vende");
    assert.equal(await vendet(), 0);
    const [{ statusi }] = await sql`SELECT statusi FROM kerkesat WHERE id = ${id}`;
    assert.equal(statusi, "ne_pritje");
  });

  await prove("ID e pavlefshme ose që s'ekziston", async () => {
    assert.equal(await K.pranoKerkesen(SHOFER, "abc"), "id-pavlefshme"); // Java 12: 400, jo 404
    assert.equal(await K.pranoKerkesen(SHOFER, "999999999"), "nuk-ekziston");
    assert.equal(await K.lexoGjendjen(A, "99"), null);
  });

  console.log(`\nTë gjitha ${ok} provat kaluan.`);
} finally {
  await sql`DELETE FROM udhetimet WHERE id = ${U}`; // kerkesat fshihen me CASCADE
  await sql`DELETE FROM profilet WHERE github_id IN (${SHOFER}, ${A}, ${B})`;
  const mbetur = await sql`SELECT count(*)::int AS n FROM kerkesat WHERE udhetimi_id = ${U}`;
  console.log("Pastrimi: kërkesa fiktive të mbetura =", mbetur[0].n);
}
