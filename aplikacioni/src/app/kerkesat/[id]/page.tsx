import Link from "next/link";
import { notFound } from "next/navigation";
import ShenoLexuar from "@/components/ShenoLexuar";
import { profiliIm } from "@/lib/lejet";
import { lexoKerkesen } from "@/lib/njoftimet";

export const dynamic = "force-dynamic";

const statuset = { ne_pritje: "Në pritje", pranuar: "U pranua" } as const;

// Detajet e kërkesës sipas ID-së së ruajtur në njoftim.
// Serveri kontrollon që ky sesion është udhëtari i kërkesës ose shoferi pronar.
export default async function DetajetKerkeses({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ njoftimi?: string; kthimi?: string }>;
}) {
  const { id } = await params;
  const { njoftimi, kthimi } = await searchParams;

  const p = await profiliIm();
  if (!p) {
    return (
      <main>
        <section className="live-telefon">
          <p><Link href="/panel">Hyr në llogari</Link> për të parë këtë kërkesë.</p>
        </section>
      </main>
    );
  }

  const k = await lexoKerkesen(p.id, id);
  if (!k) notFound();

  // Vetëm adresa të brendshme për kthim; jo një URL arbitrare nga jashtë.
  const kthehu = kthimi && /^\/[A-Za-z0-9/?=&_-]*$/.test(kthimi) && !kthimi.startsWith("//")
    ? kthimi
    : `/java-11-test?id=${encodeURIComponent(k.udhetimiId)}`;
  const njoftimiValid = njoftimi && /^\d{1,18}$/.test(njoftimi) ? njoftimi : null;

  return (
    <main>
      <section className="live-telefon" data-testid="detajet-kerkeses">
        <h2 className="live-titulli">RideShare</h2>
        <p className="live-roli">{p.emri} · {k.roli === "udhetar" ? "Udhëtar" : "Shofer"}</p>
        <p className="live-etikete">DETAJET · K-{k.id}</p>

        <div className="live-karta">
          <p className="live-etikete">KËRKESA K-{k.id} · UDHËTIMI {k.udhetimiId}</p>
          <p className="live-nisja">Kërkesa e {k.udhetari}</p>
          <p>{k.nisja} → {k.destinacioni} · {k.ora}</p>
          <p>Shoferi: <strong>{k.shoferi}</strong></p>
          <p>Statusi: <strong data-testid="statusi">{statuset[k.statusi]}</strong></p>
          <p>Vende të lira: <strong>{k.vende}</strong></p>
          {njoftimiValid && <ShenoLexuar njoftimiId={njoftimiValid} />}
          <Link className="live-buton njoftim-hap" href={kthehu}>← Kthehu te njoftimet</Link>
        </div>
      </section>
    </main>
  );
}
