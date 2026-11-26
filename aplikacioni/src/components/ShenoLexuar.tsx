"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Gjendja = "duke" | "ok" | "gabim";

// Shënon njoftimin si të lexuar pasi detajet e kërkesës u hapën.
// Suksesi tregohet vetëm pas konfirmimit të serverit; kur dështon, njoftimi mbetet i palexuar.
export default function ShenoLexuar({ njoftimiId }: { njoftimiId: string }) {
  const [gjendja, setGjendja] = useState<Gjendja>("duke");
  const [gabimi, setGabimi] = useState("");
  const nisur = useRef(false);

  const sheno = useCallback(async () => {
    setGjendja("duke");
    try {
      const res = await fetch(`/api/njoftimet/${encodeURIComponent(njoftimiId)}/lexuar`, {
        method: "POST",
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setGabimi(data.error ?? "Leximi nuk u ruajt.");
        setGjendja("gabim");
        return;
      }
      setGjendja("ok");
    } catch {
      setGabimi("Nuk u lidhëm me serverin.");
      setGjendja("gabim");
    }
  }, [njoftimiId]);

  useEffect(() => {
    if (nisur.current) return;
    nisur.current = true;
    sheno();
  }, [sheno]);

  if (gjendja === "duke") {
    return <p className="live-shenim" role="status" aria-busy="true">Po shënohet si i lexuar…</p>;
  }
  if (gjendja === "ok") {
    return <p data-tipi="sukses" role="status" data-testid="lexuar">Njoftimi N-{njoftimiId} u shënua si i lexuar.</p>;
  }
  return (
    <div role="alert">
      <p data-tipi="gabim">{gabimi} Njoftimi N-{njoftimiId} mbetet i palexuar.</p>
      <button type="button" className="link-buton" onClick={sheno}>Provo përsëri</button>
    </div>
  );
}
