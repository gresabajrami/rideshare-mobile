"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

type Njoftim = {
  id: string;
  kerkesaId: string;
  udhetimiId: string;
  lloji: "pranuar";
  teksti: string;
  krijuar: string;
  lexuar: string | null;
};
type Lista = { njoftimet: Njoftim[]; palexuara: number; lexuarMe: string };

const INTERVALI = 5000;
const KOHA_TOAST = 6000;

// Njoftimet brenda aplikacionit. Leximi periodik është i njëjti model si te Java 10:
// zinxhir setTimeout, lexim i menjëhershëm kur kthehet rrjeti, pamja e fundit ruhet kur dështon.
export default function Njoftimet({ kthimi }: { kthimi?: string }) {
  const [lista, setLista] = useState<Lista | null>(null);
  const [lidhja, setLidhja] = useState<"duke-lexuar" | "ok" | "rilidhje">("duke-lexuar");
  const [paHyrje, setPaHyrje] = useState(false);
  const [toast, setToast] = useState<Njoftim | null>(null);

  const nePritje = useRef(false);
  const kontrolluesi = useRef<AbortController | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timerToast = useRef<ReturnType<typeof setTimeout> | null>(null);
  const aktiv = useRef(true);
  // ID-të që ky sesion i hapur i ka parë. null = historia ende s'është ngarkuar:
  // leximi i parë i suksesshëm vetëm e mbush, pa toast (hapja fillestare ose pas Refresh).
  const tePara = useRef<Set<string> | null>(null);

  const lexo = useCallback(async () => {
    if (nePritje.current) return;
    nePritje.current = true;
    const ac = new AbortController();
    kontrolluesi.current = ac;
    try {
      const res = await fetch("/api/njoftimet", { cache: "no-store", signal: ac.signal });
      if (res.status === 401) { setPaHyrje(true); return; }
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as Lista;
      if (!aktiv.current) return;

      if (tePara.current === null) {
        tePara.current = new Set(data.njoftimet.map((n) => n.id));
      } else {
        // Toast vetëm për një ID të re, një herë. Një lexim i përsëritur s'e shfaq sërish.
        const teReja = data.njoftimet.filter((n) => !tePara.current!.has(n.id));
        teReja.forEach((n) => tePara.current!.add(n.id));
        const ePalexuar = teReja.find((n) => !n.lexuar);
        if (ePalexuar) {
          setToast(ePalexuar);
          if (timerToast.current) clearTimeout(timerToast.current);
          timerToast.current = setTimeout(() => setToast(null), KOHA_TOAST);
        }
      }
      setLista(data);
      setPaHyrje(false);
      setLidhja("ok");
    } catch (e) {
      if ((e as Error).name === "AbortError" || !aktiv.current) return;
      setLidhja("rilidhje");
    } finally {
      nePritje.current = false;
      if (kontrolluesi.current === ac) kontrolluesi.current = null;
    }
  }, []);

  useEffect(() => {
    aktiv.current = true;
    const cikli = async () => {
      await lexo();
      if (aktiv.current) timer.current = setTimeout(cikli, INTERVALI);
    };
    cikli();
    const tani = () => {
      if (timer.current) clearTimeout(timer.current);
      cikli();
    };
    const kurShfaqet = () => { if (document.visibilityState === "visible") tani(); };
    window.addEventListener("online", tani);
    document.addEventListener("visibilitychange", kurShfaqet);
    return () => {
      aktiv.current = false;
      if (timer.current) clearTimeout(timer.current);
      if (timerToast.current) clearTimeout(timerToast.current);
      kontrolluesi.current?.abort();
      window.removeEventListener("online", tani);
      document.removeEventListener("visibilitychange", kurShfaqet);
    };
  }, [lexo]);

  const lidhjaKerkeses = (n: Njoftim) => {
    const q = new URLSearchParams({ njoftimi: n.id });
    if (kthimi) q.set("kthimi", kthimi);
    return `/kerkesat/${n.kerkesaId}?${q}`;
  };

  if (paHyrje) {
    return (
      <section className="live-telefon">
        <h2 className="live-titulli">Njoftimet</h2>
        <p><Link href="/panel">Hyr në llogari</Link> për të parë njoftimet e tua.</p>
      </section>
    );
  }

  const offline = lidhja === "rilidhje";

  return (
    <section className="live-telefon" data-testid="njoftimet" data-lidhja={lidhja}>
      <div className="njoftim-koka">
        <h2 className="live-titulli">Njoftimet</h2>
        <span className="njoftim-zile" data-testid="palexuara"
          aria-label={`${lista?.palexuara ?? 0} njoftime të palexuara`}>
          🔔 {lista?.palexuara ?? 0}
        </span>
      </div>

      {toast && (
        <div className="njoftim-toast" role="status" data-testid="toast">
          <span>{toast.teksti} · Kërkesa K-{toast.kerkesaId}</span>
          <button type="button" className="link-buton" onClick={() => setToast(null)}>Mbyll</button>
        </div>
      )}

      {!lista ? (
        <p className={offline ? "live-paralajmerim" : undefined} role="status">
          {offline ? "Pa lidhje · njoftimet ende nuk u lexuan" : "Po lexohen njoftimet…"}
        </p>
      ) : lista.njoftimet.length === 0 ? (
        <p className="njoftim-bosh">🔔 Ende pa njoftime</p>
      ) : (
        <ul className="njoftim-lista">
          {lista.njoftimet.map((n) => (
            <li key={n.id} className="njoftim" data-lexuar={n.lexuar ? "po" : "jo"} data-testid={`njoftimi-${n.id}`}>
              <p className="live-etikete">N-{n.id} · {n.lexuar ? "I LEXUAR" : "I PALEXUAR"}</p>
              <p className="njoftim-teksti">{n.teksti}</p>
              <p className="live-shenim">Kërkesa K-{n.kerkesaId} · udhëtimi {n.udhetimiId}</p>
              <Link className="live-buton njoftim-hap" href={lidhjaKerkeses(n)}>
                Hap kërkesën K-{n.kerkesaId}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {offline ? (
        <div role="alert">
          <p className="live-paralajmerim">Pa lidhje · pamja e fundit</p>
          <p className="live-shenim">Rilexo pas rikthimit të rrjetit</p>
        </div>
      ) : lista ? (
        <div>
          <p className="live-ok">Njoftimet u lexuan nga serveri</p>
          <p className="live-shenim">
            Përditësim çdo 5 sekonda ·{" "}
            <time dateTime={lista.lexuarMe}>{new Date(lista.lexuarMe).toLocaleTimeString("sq-AL")}</time>
          </p>
        </div>
      ) : null}
    </section>
  );
}
