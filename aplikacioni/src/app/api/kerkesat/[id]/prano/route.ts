import { profiliIm } from "@/lib/lejet";
import { idKerkeseValide, lexoGjendjen, pranoKerkesen, udhetimiIKerkeses } from "@/lib/kerkesat";

export const dynamic = "force-dynamic";
const paCache = { "Cache-Control": "private, no-store" };

type Ctx = { params: Promise<{ id: string }> };

const gabimet = {
  "id-pavlefshme": [400, "ID e kërkesës nuk është e vlefshme. Përdor numrin e kërkesës, p.sh. 42."],
  "nuk-ekziston": [404, "Kërkesa nuk ekziston."],
  ndaluar: [403, "Pranimi kërkon shoferin pronar."],
  "pa-vende": [409, "Nuk ka vende të lira. Kërkesa mbetet në pritje."],
} as const;

// Java 12 · rendi i kontrolleve: sesioni → ID → kërkesa → pronari → ndryshimi.
// Trupi i kërkesës nuk lexohet fare: role, ownerId ose vende nga telefoni injorohen.
// Shoferi vjen nga sesioni; pronarin dhe vendet i lexon pranoKerkesen() nga databaza.
export async function POST(_req: Request, { params }: Ctx) {
  const { id } = await params;
  try {
    const p = await profiliIm();
    if (!p) return Response.json({ error: "Hyr në llogari.", rezultati: "pa-sesion" }, { status: 401, headers: paCache });
    if (!idKerkeseValide(id)) {
      const [status, error] = gabimet["id-pavlefshme"];
      return Response.json({ error, rezultati: "id-pavlefshme" }, { status, headers: paCache });
    }
    const rezultati = await pranoKerkesen(p.id, id);
    if (rezultati !== "pranuar" && rezultati !== "ishte-pranuar") {
      const [status, error] = gabimet[rezultati];
      return Response.json({ error, rezultati }, { status, headers: paCache });
    }
    const udhetimiId = await udhetimiIKerkeses(id);
    const gjendja = udhetimiId ? await lexoGjendjen(p.id, udhetimiId) : null;
    return Response.json({ rezultati, gjendja }, { headers: paCache });
  } catch {
    // Gabimi i databazës nuk është kurrë sukses: transaksioni është anuluar, asgjë s'u ruajt.
    return Response.json({ error: "Nuk u lidhëm me databazën. Asgjë nuk u ruajt; provo përsëri." }, { status: 503, headers: paCache });
  }
}
