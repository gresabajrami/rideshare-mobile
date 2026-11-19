import { profiliIm } from "@/lib/lejet";
import { dergoKerkesen, lexoGjendjen } from "@/lib/kerkesat";

export const dynamic = "force-dynamic";
const paCache = { "Cache-Control": "private, no-store" };

type Ctx = { params: Promise<{ id: string }> };

const gabimet = {
  "nuk-ekziston": [404, "Udhëtimi nuk ekziston."],
  pronari: [403, "Shoferi nuk mund të kërkojë vend në udhëtimin e vet."],
  "pa-vende": [409, "Nuk ka vende të lira."],
} as const;

// Udhëtari vjen nga sesioni; telefoni dërgon vetëm ID-në e udhëtimit (në URL).
export async function POST(_req: Request, { params }: Ctx) {
  const { id } = await params;
  try {
    const p = await profiliIm();
    if (!p) return Response.json({ error: "Hyr në llogari." }, { status: 401, headers: paCache });
    const rezultati = await dergoKerkesen(p.id, id);
    if (rezultati !== "dergua" && rezultati !== "ekzistonte") {
      const [status, error] = gabimet[rezultati];
      return Response.json({ error, rezultati }, { status, headers: paCache });
    }
    const gjendja = await lexoGjendjen(p.id, id);
    return Response.json({ rezultati, gjendja }, { headers: paCache });
  } catch {
    return Response.json({ error: "Nuk u lidhëm me databazën." }, { status: 503, headers: paCache });
  }
}
