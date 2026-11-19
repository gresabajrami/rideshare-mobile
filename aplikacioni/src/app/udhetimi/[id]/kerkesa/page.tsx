import Link from "next/link";
import UdhetimiLive from "@/components/UdhetimiLive";

export const dynamic = "force-dynamic";

// Java 10: kërkesa ruhet realisht në Neon dhe gjendja lexohet çdo 5 sekonda.
export default async function Kerkesa({
  params,
}: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <main>
      <Link href={`/udhetimi/${id}`}>← Kthehu te detajet</Link>
      <UdhetimiLive udhetimiId={id} />
    </main>
  );
}
