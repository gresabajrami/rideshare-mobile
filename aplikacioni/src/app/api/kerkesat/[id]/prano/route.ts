import { profiliIm } from "@/lib/lejet";
import { lexoGjendjen, pranoKerkesen, udhetimiIKerkeses } from "@/lib/kerkesat";

export const dynamic = "force-dynamic";
const paCache = { "Cache-Control": "private, no-store" };

type Ctx = { params: Promise<{ id: string }> };

const gabimet = {
  "nuk-ekziston": [404, "Kërkesa nuk ekziston."],
  ndaluar: [403, "Vetëm shoferi pronar e pranon këtë kërkesë."],
  "pa-vende": [409, "Nuk ka vende të lira. Kërkesa mbetet në pritje."],
} as const;

// Shoferi vjen nga sesioni; pronësinë e kontrollon pranoKerkesen() nga udhëtimi.
export async function POST(_req: Request, { params }: Ctx) {
  const { id } = await params;
  try {
    const p = await profiliIm();
    if (!p) return Response.json({ error: "Hyr në llogari." }, { status: 401, headers: paCache });
    const rezultati = await pranoKerkesen(p.id, id);
    if (rezultati !== "pranuar" && rezultati !== "ishte-pranuar") {
      const [status, error] = gabimet[rezultati];
      return Response.json({ error, rezultati }, { status, headers: paCache });
    }
    const udhetimiId = await udhetimiIKerkeses(id);
    const gjendja = udhetimiId ? await lexoGjendjen(p.id, udhetimiId) : null;
    return Response.json({ rezultati, gjendja }, { headers: paCache });
  } catch {
    return Response.json({ error: "Nuk u lidhëm me databazën." }, { status: 503, headers: paCache });
  }
}
