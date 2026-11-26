import "server-only";
import { getSql } from "./db";

export type Njoftim = {
  id: string;
  kerkesaId: string;
  udhetimiId: string;
  lloji: "pranuar";
  teksti: string;
  krijuar: string;          // created_at
  lexuar: string | null;    // read_at: null deri në hapje
};

export type ListaNjoftimeve = { njoftimet: Njoftim[]; palexuara: number };

const idNumerike = (id: string) => /^\d{1,18}$/.test(id);

// Teksti ndërtohet nga lloji dhe emri i shoferit; lidhja mbetet ID-ja e kërkesës, jo një URL.
const tekstet = { pranuar: (shoferi: string) => `${shoferi} e pranoi kërkesën` } as const;

type Rresht = {
  id: string; kerkesa_id: string; udhetimi_id: string; lloji: "pranuar";
  shoferi: string; created_at: string; read_at: string | null;
};

function pamja(r: Rresht): Njoftim {
  return {
    id: r.id,
    kerkesaId: r.kerkesa_id,
    udhetimiId: r.udhetimi_id,
    lloji: r.lloji,
    teksti: tekstet[r.lloji](r.shoferi),
    krijuar: new Date(r.created_at).toISOString(),
    lexuar: r.read_at ? new Date(r.read_at).toISOString() : null,
  };
}

// Vetëm lexim: nuk krijon dhe nuk shënon asgjë. Marrësi vjen nga sesioni.
export async function lexoNjoftimet(meId: string): Promise<ListaNjoftimeve> {
  const sql = getSql();
  const rows = await sql`
    SELECT n.id::text AS id, n.kerkesa_id::text AS kerkesa_id, k.udhetimi_id, n.lloji,
      COALESCE(p.emri, 'Shoferi') AS shoferi, n.created_at, n.read_at
    FROM njoftimet n
    JOIN kerkesat k ON k.id = n.kerkesa_id
    JOIN udhetimet u ON u.id = k.udhetimi_id
    LEFT JOIN profilet p ON p.github_id = u.shofer_id
    WHERE n.marresi_id = ${meId}
    ORDER BY n.id DESC
    LIMIT 50`;
  const njoftimet = (rows as Rresht[]).map(pamja);
  const [{ n }] = await sql`SELECT count(*)::int AS n FROM njoftimet
    WHERE marresi_id = ${meId} AND read_at IS NULL`;
  return { njoftimet, palexuara: n as number };
}

export type RezultatLeximi =
  | { rezultati: "lexuar"; njoftimi: Njoftim; palexuara: number }
  | { rezultati: "nuk-ekziston" };

// ID-ja e njoftimit nuk mjafton: rreshti ndryshon vetëm nëse marrësi është ky sesion.
// COALESCE ruan kohën e leximit të parë; leximi i përsëritur nuk prek kërkesën as vendet.
export async function shenoSiTeLexuar(meId: string, njoftimiId: string): Promise<RezultatLeximi> {
  if (!idNumerike(njoftimiId)) return { rezultati: "nuk-ekziston" };
  const sql = getSql();
  const rows = await sql`
    UPDATE njoftimet n SET read_at = COALESCE(n.read_at, now())
    FROM kerkesat k
    JOIN udhetimet u ON u.id = k.udhetimi_id
    LEFT JOIN profilet p ON p.github_id = u.shofer_id
    WHERE n.id = ${njoftimiId} AND n.marresi_id = ${meId} AND k.id = n.kerkesa_id
    RETURNING n.id::text AS id, n.kerkesa_id::text AS kerkesa_id, k.udhetimi_id, n.lloji,
      COALESCE(p.emri, 'Shoferi') AS shoferi, n.created_at, n.read_at`;
  if (rows.length !== 1) return { rezultati: "nuk-ekziston" };
  const [{ n }] = await sql`SELECT count(*)::int AS n FROM njoftimet
    WHERE marresi_id = ${meId} AND read_at IS NULL`;
  return { rezultati: "lexuar", njoftimi: pamja(rows[0] as Rresht), palexuara: n as number };
}

export type DetajetKerkeses = {
  id: string;
  udhetimiId: string;
  nisja: string;
  destinacioni: string;
  ora: string;
  vende: number;
  statusi: "ne_pritje" | "pranuar";
  udhetari: string;
  shoferi: string;
  roli: "udhetar" | "pronar";
};

// Detajet hapen sipas ID-së së ruajtur, vetëm për udhëtarin e kërkesës ose shoferin pronar.
export async function lexoKerkesen(meId: string, kerkesaId: string): Promise<DetajetKerkeses | null> {
  if (!idNumerike(kerkesaId)) return null;
  const sql = getSql();
  const rows = await sql`
    SELECT k.id::text AS id, k.udhetimi_id, u.nisja, u.destinacioni, u.ora, u.vende, k.statusi,
      pu.emri AS udhetari, COALESCE(ps.emri, 'Shoferi') AS shoferi, k.udhetar_id
    FROM kerkesat k
    JOIN udhetimet u ON u.id = k.udhetimi_id
    JOIN profilet pu ON pu.github_id = k.udhetar_id
    LEFT JOIN profilet ps ON ps.github_id = u.shofer_id
    WHERE k.id = ${kerkesaId} AND (k.udhetar_id = ${meId} OR u.shofer_id = ${meId})`;
  const r = rows[0];
  if (!r) return null;
  return {
    id: r.id, udhetimiId: r.udhetimi_id, nisja: r.nisja, destinacioni: r.destinacioni,
    ora: r.ora, vende: r.vende, statusi: r.statusi, udhetari: r.udhetari, shoferi: r.shoferi,
    roli: r.udhetar_id === meId ? "udhetar" : "pronar",
  };
}
