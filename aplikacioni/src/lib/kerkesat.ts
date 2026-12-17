import "server-only";
import { getSql } from "./db";

export type Statusi = "ne_pritje" | "pranuar";

export type KerkesaPamje = {
  id: string;
  udhetari: string;   // emri; shoferi e sheh, udhëtari sheh vetëm të veten
  statusi: Statusi;
};

// Pamja e lexuar: vetëm ajo që ky sesion ka të drejtë të shohë.
export type GjendjaUdhetimit = {
  udhetimi: {
    id: string;
    nisja: string;
    destinacioni: string;
    ora: string;
    vende: number;
    shoferi: string;
  };
  roli: "pronar" | "udhetar";
  kerkesat: KerkesaPamje[];        // pronari: të gjitha kërkesat e udhëtimit
  kerkesaIme: KerkesaPamje | null; // udhëtari: vetëm kërkesa e vet
  lexuarMe: string;                // ora e serverit kur u lexua
};

export function idValide(id: string) {
  return /^[A-Za-z0-9-]{1,40}$/.test(id);
}

// Leximi nuk ndryshon asgjë: nuk krijon dhe nuk pranon kërkesa.
export async function lexoGjendjen(meId: string, udhetimiId: string): Promise<GjendjaUdhetimit | null> {
  if (!idValide(udhetimiId)) return null;
  const sql = getSql();
  const [udhetimet, kerkesat] = await Promise.all([
    sql`SELECT u.id, u.nisja, u.destinacioni, u.ora, u.vende, u.shofer_id,
          COALESCE(p.emri, 'Shoferi') AS shoferi, now() AS tani
        FROM udhetimet u LEFT JOIN profilet p ON p.github_id = u.shofer_id
        WHERE u.id = ${udhetimiId}`,
    // Filtri i lejes është në SQL: pronari merr të gjitha, të tjerët vetëm të vetat.
    sql`SELECT k.id::text AS id, p.emri AS udhetari, k.statusi, k.udhetar_id
        FROM kerkesat k
        JOIN udhetimet u ON u.id = k.udhetimi_id
        JOIN profilet p ON p.github_id = k.udhetar_id
        WHERE k.udhetimi_id = ${udhetimiId}
          AND (u.shofer_id = ${meId} OR k.udhetar_id = ${meId})
        ORDER BY k.id`,
  ]);
  const u = udhetimet[0];
  if (!u) return null;
  const pronar = u.shofer_id === meId;
  const lista = (kerkesat as (KerkesaPamje & { udhetar_id: string })[]).map(
    ({ id, udhetari, statusi }) => ({ id, udhetari, statusi }),
  );
  const ime = (kerkesat as { udhetar_id: string }[]).findIndex((k) => k.udhetar_id === meId);
  return {
    udhetimi: {
      id: u.id, nisja: u.nisja, destinacioni: u.destinacioni,
      ora: u.ora, vende: u.vende, shoferi: u.shoferi,
    },
    roli: pronar ? "pronar" : "udhetar",
    kerkesat: pronar ? lista : [],
    kerkesaIme: ime >= 0 ? lista[ime] : null,
    lexuarMe: new Date(u.tani).toISOString(),
  };
}

export type RezultatDergimi = "dergua" | "ekzistonte" | "nuk-ekziston" | "pronari" | "pa-vende";

// Udhëtari vjen nga sesioni. Idempotente: e njëjta kërkesa nuk krijohet dy herë.
export async function dergoKerkesen(udhetarId: string, udhetimiId: string): Promise<RezultatDergimi> {
  if (!idValide(udhetimiId)) return "nuk-ekziston";
  const sql = getSql();
  const rows = await sql`SELECT shofer_id, vende FROM udhetimet WHERE id = ${udhetimiId}`;
  const u = rows[0];
  if (!u) return "nuk-ekziston";
  if (u.shofer_id === udhetarId) return "pronari";
  const ekziston = await sql`SELECT 1 FROM kerkesat
    WHERE udhetimi_id = ${udhetimiId} AND udhetar_id = ${udhetarId}`;
  if (ekziston.length) return "ekzistonte";
  if (u.vende <= 0) return "pa-vende";
  const shtuar = await sql`INSERT INTO kerkesat (udhetimi_id, udhetar_id)
    VALUES (${udhetimiId}, ${udhetarId})
    ON CONFLICT (udhetimi_id, udhetar_id) DO NOTHING
    RETURNING id`;
  return shtuar.length ? "dergua" : "ekzistonte";
}

export type RezultatPranimi =
  | "pranuar" | "ishte-pranuar" | "pa-vende" | "ndaluar" | "nuk-ekziston" | "id-pavlefshme";

// Java 14: statusi HTTP që kthen POST /api/kerkesat/[id]/prano për çdo rezultat.
// Është këtu (jo te route.ts) që testet ta provojnë pa sesion dhe pa server.
export const statusiPranimit: Record<RezultatPranimi, number> = {
  pranuar: 200,
  "ishte-pranuar": 200,
  "id-pavlefshme": 400,
  ndaluar: 403,
  "nuk-ekziston": 404,
  "pa-vende": 409,
};

// Java 12: ID e kërkesës është BIGSERIAL, pra vetëm shifra (pa shenjë, pa hapësira, pa "K-").
// Kontrolli bëhet para çdo leximi ose shkrimi në databazë.
export function idKerkeseValide(id: unknown): id is string {
  return typeof id === "string" && /^[1-9]\d{0,17}$/.test(id);
}

// Vetëm pronari i udhëtimit pranon. Statusi dhe vendet ndryshojnë në të njëjtin transaksion:
// 1) bllokon rreshtin e udhëtimit, që dy pranime njëkohësisht të radhiten;
// 2) kalon "ne_pritje" → "pranuar" VETËM nëse ka vende, dhe ul vendet VETËM nëse ky kalim ndodhi.
// Nëse kërkesa është tashmë "pranuar", asgjë nuk ndryshon: vendet nuk ulen sërish.
// Java 11: në të njëjtin transaksion krijohet njoftimi për udhëtarin, VETËM kur kalimi ndodhi.
// Çelësi unik (kerkesa_id, lloji) e mbron edhe nëse dikush e provon dy herë.
// Java 12: hyrja e pavlefshme refuzohet këtu, para transaksionit; skema ka edhe CHECK (vende >= 0)
// si mbrojtje e fundit (schema-java12.sql), por rregulli i saktë është kushti `u.vende > 0` më poshtë.
export async function pranoKerkesen(shoferId: string, kerkesaId: string): Promise<RezultatPranimi> {
  if (!idKerkeseValide(kerkesaId)) return "id-pavlefshme";
  const sql = getSql();
  const [, ndryshuar] = await sql.transaction([
    sql`SELECT u.id FROM udhetimet u JOIN kerkesat k ON k.udhetimi_id = u.id
        WHERE k.id = ${kerkesaId} FOR UPDATE OF u`,
    sql`WITH k AS (
          UPDATE kerkesat SET statusi = 'pranuar', ndryshuar = now()
          FROM udhetimet u
          WHERE kerkesat.id = ${kerkesaId}
            AND kerkesat.statusi = 'ne_pritje'
            AND u.id = kerkesat.udhetimi_id
            AND u.shofer_id = ${shoferId}
            AND u.vende > 0
          RETURNING kerkesat.id, kerkesat.udhetimi_id, kerkesat.udhetar_id
        ),
        v AS (
          UPDATE udhetimet SET vende = vende - 1
          WHERE id IN (SELECT udhetimi_id FROM k)
          RETURNING vende
        ),
        n AS (
          INSERT INTO njoftimet (marresi_id, kerkesa_id, lloji)
          SELECT udhetar_id, id, 'pranuar' FROM k
          ON CONFLICT (kerkesa_id, lloji) DO NOTHING
          RETURNING id
        )
        SELECT vende FROM v`,
  ]);
  if (ndryshuar.length === 1) return "pranuar";

  // Asgjë nuk ndryshoi: shpjego pse, pa shkruar asgjë.
  const rows = await sql`SELECT k.statusi, u.shofer_id, u.vende
    FROM kerkesat k JOIN udhetimet u ON u.id = k.udhetimi_id WHERE k.id = ${kerkesaId}`;
  const r = rows[0];
  if (!r) return "nuk-ekziston";
  if (r.shofer_id !== shoferId) return "ndaluar";
  if (r.statusi === "pranuar") return "ishte-pranuar";
  return "pa-vende";
}

export async function udhetimiIKerkeses(kerkesaId: string): Promise<string | null> {
  if (!/^\d{1,18}$/.test(kerkesaId)) return null;
  const sql = getSql();
  const rows = await sql`SELECT udhetimi_id FROM kerkesat WHERE id = ${kerkesaId}`;
  return (rows[0]?.udhetimi_id as string | undefined) ?? null;
}
