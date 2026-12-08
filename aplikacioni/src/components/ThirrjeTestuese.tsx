"use client";

import { useState } from "react";

// Java 12 · panel prove: thërret rrugën e serverit jashtë butonit normal.
// - Rasti 2: nga sesioni i udhëtarit, ose me ID të pavlefshme → serveri duhet ta refuzojë.
// - Rasti 3: nis disa pranime NJËKOHËSISHT (Promise.all, pa pritur të parin).
// Përgjigjet shfaqen pa token/cookies; gjendja e vërtetë lexohet pastaj nga serveri.
type Pergjigje = { id: string; status: number; rezultati?: string; error?: string; ms: number };

export default function ThirrjeTestuese() {
  const [ids, setIds] = useState("");
  const [rezultatet, setRezultatet] = useState<Pergjigje[] | null>(null);
  const [duke, setDuke] = useState(false);

  async function nis() {
    const lista = ids.split(",").map((s) => s.trim().replace(/^K-/i, "")).filter((s) => s !== "");
    if (lista.length === 0 || duke) return;
    setDuke(true);
    setRezultatet(null);
    const t0 = performance.now();
    // Të gjitha thirrjet nisen në të njëjtin tik, para se ndonjëra të përgjigjet.
    const pergjigjet = await Promise.all(
      lista.map(async (id): Promise<Pergjigje> => {
        try {
          const res = await fetch(`/api/kerkesat/${encodeURIComponent(id)}/prano`, {
            method: "POST",
            cache: "no-store",
            // Telefoni "gënjen" qëllimisht: serveri nuk e lexon trupin.
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ roli: "shofer", ownerId: "une", vende: 99 }),
          });
          const data = await res.json().catch(() => ({}));
          return { id, status: res.status, rezultati: data.rezultati, error: data.error, ms: Math.round(performance.now() - t0) };
        } catch {
          return { id, status: 0, error: "Pa lidhje", ms: Math.round(performance.now() - t0) };
        }
      }),
    );
    setRezultatet(pergjigjet);
    setDuke(false);
  }

  return (
    <section className="live-telefon" aria-labelledby="thirrje-titulli">
      <h2 id="thirrje-titulli" className="live-titulli">Thirrje testuese nga jashtë UI-së</h2>
      <p className="live-shenim">
        Një ID → Rasti 2 (provoje si udhëtar, pa hyrje ose me “abc”). Dy ID me presje, p.sh. <code>21, 22</code> →
        Rasti 3: nisen njëkohësisht. Trupi dërgon qëllimisht <code>roli/ownerId/vende</code> të rreme.
      </p>
      <label>
        ID e kërkesave{" "}
        <input value={ids} onChange={(e) => setIds(e.target.value)} placeholder="21, 22" inputMode="text" />
      </label>
      <button type="button" className="live-buton" onClick={nis} disabled={duke} aria-busy={duke}>
        {duke ? "Po pritet serveri…" : "Provo thirrjen"}
      </button>
      {rezultatet && (
        <ul role="status">
          {rezultatet.map((r, i) => (
            <li key={i}>
              K-{r.id}: <strong>{r.status || "—"}</strong> · {r.rezultati ?? "—"}
              {r.error ? ` · ${r.error}` : ""} · {r.ms} ms
            </li>
          ))}
        </ul>
      )}
      <p className="live-shenim">Pas thirrjes, shiko “Vende të lira” te telefoni pas rileximit (≤5 s) dhe kontrollo në Neon.</p>
    </section>
  );
}
