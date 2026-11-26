import { profiliIm } from "@/lib/lejet";
import { lexoNjoftimet } from "@/lib/njoftimet";

// Lista personale: kurrë statike, kurrë në cache të përbashkët.
export const dynamic = "force-dynamic";
const paCache = { "Cache-Control": "private, no-store", Vary: "Cookie" };

// Vetëm lexim: ky route nuk krijon njoftime dhe nuk i shënon si të lexuara.
export async function GET() {
  try {
    const p = await profiliIm();
    if (!p) return Response.json({ error: "Hyr në llogari." }, { status: 401, headers: paCache });
    const lista = await lexoNjoftimet(p.id);
    return Response.json({ ...lista, lexuarMe: new Date().toISOString() }, { headers: paCache });
  } catch {
    return Response.json({ error: "Nuk u lidhëm me databazën." }, { status: 503, headers: paCache });
  }
}
