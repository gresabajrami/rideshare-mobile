import { profiliIm } from "@/lib/lejet";
import { shenoSiTeLexuar } from "@/lib/njoftimet";

export const dynamic = "force-dynamic";
const paCache = { "Cache-Control": "private, no-store" };

type Ctx = { params: Promise<{ id: string }> };

// Marrësi vjen nga sesioni. Njoftimi i dikujt tjetër kthen 404, njësoj si një ID që s'ekziston.
export async function POST(_req: Request, { params }: Ctx) {
  const { id } = await params;
  try {
    const p = await profiliIm();
    if (!p) return Response.json({ error: "Hyr në llogari." }, { status: 401, headers: paCache });
    const r = await shenoSiTeLexuar(p.id, id);
    if (r.rezultati === "nuk-ekziston") {
      return Response.json({ error: "Njoftimi nuk ekziston." }, { status: 404, headers: paCache });
    }
    return Response.json(r, { headers: paCache });
  } catch {
    return Response.json({ error: "Nuk u lidhëm me databazën." }, { status: 503, headers: paCache });
  }
}
