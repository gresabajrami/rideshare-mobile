import Link from "next/link";
import UdhetimiLive from "@/components/UdhetimiLive";
import { lexoUdhetimet, type Udhetim } from "@/lib/udhetimet";

export const dynamic = "force-dynamic";

// /java-10-test?id=4 · shoferi dhe udhëtari hapin të njëjtën adresë në sesione të ndryshme
// (p.sh. dritare normale + dritare private). Kolegu zgjedh një udhëtim tjetër me ?id=.
export default async function Java10Test({
  searchParams,
}: { searchParams: Promise<{ id?: string }> }) {
  const { id = "4" } = await searchParams;

  let te_gjitha: Udhetim[] = [];
  try {
    te_gjitha = await lexoUdhetimet();
  } catch {
    // Lista e lidhjeve mungon, por komponenti vetë provon leximin dhe rilidhjen.
  }

  return (
    <main>
      <p>Faqe prove · të dhëna fiktive · Java 10</p>
      {te_gjitha.length > 0 && (
        <p>
          Zgjidh udhëtimin:{" "}
          {te_gjitha.map((u) => (
            <span key={u.id}>
              <Link href={`/java-10-test?id=${u.id}`} aria-current={u.id === id ? "page" : undefined}>
                {u.id}
              </Link>{" "}
            </span>
          ))}
        </p>
      )}
      <UdhetimiLive key={id} udhetimiId={id} />
      <p className="live-shenim">
        Shoferi pronar dhe udhëtari duhet të jenë dy llogari të ndryshme. Dy skeda normale ndajnë të njëjtin sesion.
      </p>
    </main>
  );
}
