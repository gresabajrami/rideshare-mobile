// Ekzekuton një skedar .sql në Neon (DATABASE_URL nga .env.local), deklaratë pas deklarate.
// Përdorimi: node --env-file=.env.local scripts/apliko-skemen.mjs schema-java10.sql
import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";
const sql = neon(process.env.DATABASE_URL);
const tekst = readFileSync(process.argv[2], "utf8").replace(/^\s*--.*$/gm, "");
for (const d of tekst.split(";").map((s) => s.trim()).filter(Boolean)) {
  const rows = await sql.query(d);
  if (/^select/i.test(d)) console.table(rows);
}
