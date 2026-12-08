import Link from "next/link";
import ThirrjeTestuese from "@/components/ThirrjeTestuese";
import UdhetimiLive from "@/components/UdhetimiLive";
import { idValide } from "@/lib/kerkesat";
import { lexoUdhetimet, type Udhetim } from "@/lib/udhetimet";

export const dynamic = "force-dynamic";

// /java-12-test?id=4 (Rasti 1–2) dhe ?id=6 (Rasti 3, 1 vend) · shoferi pronar në dritare normale, udhëtarët në dritare private.
export default async function Java12Test({
  searchParams,
}: { searchParams: Promise<{ id?: string }> }) {
  const { id: kerkuar = "4" } = await searchParams;
  const id = idValide(kerkuar) ? kerkuar : "4";

  let te_gjitha: Udhetim[] = [];
  try {
    te_gjitha = await lexoUdhetimet();
  } catch {
    // Lista e lidhjeve mungon; komponentët vetë provojnë leximin dhe rilidhjen.
  }

  return (
    <main>
      <p>Faqe prove · të dhëna fiktive · Java 12 · validimi, pronari dhe vendi i fundit</p>
      {te_gjitha.length > 0 && (
        <p>
          Zgjidh udhëtimin:{" "}
          {te_gjitha.map((u) => (
            <span key={u.id}>
              <Link href={`/java-12-test?id=${u.id}`} aria-current={u.id === id ? "page" : undefined}>
                {u.id}
              </Link>{" "}
            </span>
          ))}
        </p>
      )}
      <UdhetimiLive key={id} udhetimiId={id} />
      <ThirrjeTestuese />
      <p className="live-shenim">
        Shoferi pronar dhe udhëtari duhet të jenë dy llogari të ndryshme. Dy skeda normale ndajnë të njëjtin sesion.
      </p>
    </main>
  );
}
