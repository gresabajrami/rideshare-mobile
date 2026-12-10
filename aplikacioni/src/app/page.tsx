import Link from "next/link";
import { Suspense } from "react";
import { KartaUdhetimi } from "@/components/KartaUdhetimi";
import { lexoUdhetimet, type Udhetim } from "@/lib/udhetimet";

// Lexo bazën përsëri në çdo kërkesë për këtë faqe.
export const dynamic = "force-dynamic";

// Java 13: titulli dërgohet menjëherë; lista vjen me streaming kur përgjigjet databaza.
export default function Home() {
  return (
    <main>
      <h1>RideShare · Udhëtimet për AAB</h1>
      <p><Link href="/panel">Hyr / Paneli im</Link></p>
      <p>Burimi: Neon · të dhëna fiktive për ushtrime</p>
      <Suspense fallback={<p aria-busy="true">Po ngarkohen udhëtimet…</p>}>
        <ListaUdhetimeve />
      </Suspense>
    </main>
  );
}

async function ListaUdhetimeve() {
  let udhetimet: Udhetim[];
  try {
    udhetimet = await lexoUdhetimet();
  } catch {
    return (
      <>
        <p role="alert">Nuk u lidhëm me databazën. Provo përsëri.</p>
        <Link className="action" href="/">Provo përsëri</Link>
      </>
    );
  }

  if (udhetimet.length === 0) {
    return <p>Nuk ka udhëtime për momentin.</p>;
  }

  return (
    <div className="trip-list">
      {udhetimet.map((udhetim) => (
        <KartaUdhetimi key={udhetim.id} udhetim={udhetim} />
      ))}
    </div>
  );
}
