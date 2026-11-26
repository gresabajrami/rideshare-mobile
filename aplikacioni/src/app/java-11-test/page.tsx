import Link from "next/link";
import Njoftimet from "@/components/Njoftimet";
import UdhetimiLive from "@/components/UdhetimiLive";
import { idValide } from "@/lib/kerkesat";
import { lexoUdhetimet, type Udhetim } from "@/lib/udhetimet";

export const dynamic = "force-dynamic";

// /java-11-test?id=4 · shoferi (dritare normale) pranon, udhëtari (dritare private) merr njoftimin.
export default async function Java11Test({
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
      <p>Faqe prove · të dhëna fiktive · Java 11 · njoftimet brenda aplikacionit</p>
      {te_gjitha.length > 0 && (
        <p>
          Zgjidh udhëtimin:{" "}
          {te_gjitha.map((u) => (
            <span key={u.id}>
              <Link href={`/java-11-test?id=${u.id}`} aria-current={u.id === id ? "page" : undefined}>
                {u.id}
              </Link>{" "}
            </span>
          ))}
        </p>
      )}
      <Njoftimet kthimi={`/java-11-test?id=${id}`} />
      <UdhetimiLive key={id} udhetimiId={id} />
      <p className="live-shenim">
        Shoferi pronar dhe udhëtari duhet të jenë dy llogari të ndryshme. Dy skeda normale ndajnë të njëjtin sesion.
      </p>
    </main>
  );
}
