import { profiliIm } from "@/lib/lejet";
import { lexoGjendjen } from "@/lib/kerkesat";

// Gjendje personale: kurrë statike, kurrë në cache të përbashkët.
export const dynamic = "force-dynamic";
const paCache = { "Cache-Control": "private, no-store", Vary: "Cookie" };

type Ctx = { params: Promise<{ id: string }> };

// Vetëm lexim: ky route nuk krijon dhe nuk pranon kërkesa.
export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  try {
    const p = await profiliIm();
    if (!p) return Response.json({ error: "Hyr në llogari." }, { status: 401, headers: paCache });
    const gjendja = await lexoGjendjen(p.id, id);
    if (!gjendja) return Response.json({ error: "Udhëtimi nuk ekziston." }, { status: 404, headers: paCache });
    return Response.json({ ...gjendja, une: { emri: p.emri } }, { headers: paCache });
  } catch {
    return Response.json({ error: "Nuk u lidhëm me databazën." }, { status: 503, headers: paCache });
  }
}
