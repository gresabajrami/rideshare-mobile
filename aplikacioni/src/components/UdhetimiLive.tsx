"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

type Statusi = "ne_pritje" | "pranuar";
type Kerkesa = { id: string; udhetari: string; statusi: Statusi };
type Gjendja = {
  udhetimi: { id: string; nisja: string; destinacioni: string; ora: string; vende: number; shoferi: string };
  roli: "pronar" | "udhetar";
  kerkesat: Kerkesa[];
  kerkesaIme: Kerkesa | null;
  lexuarMe: string;
  une?: { emri: string };
};

const INTERVALI = 5000;

const etiketaStatusit: Record<Statusi | "asnje", string> = {
  asnje: "Pa kërkesë",
  ne_pritje: "Në pritje",
  pranuar: "U pranua",
};

export default function UdhetimiLive({ udhetimiId }: { udhetimiId: string }) {
  // Gjendja e fundit e konfirmuar nga serveri. Nuk fshihet kur leximi dështon.
  const [gjendja, setGjendja] = useState<Gjendja | null>(null);
  const [lidhja, setLidhja] = useState<"duke-lexuar" | "ok" | "rilidhje">("duke-lexuar");
  const [paHyrje, setPaHyrje] = useState(false);
  const [gabimFatal, setGabimFatal] = useState<string | null>(null);
  // Veprimi që pret serverin (dërgim ose pranim i një kërkese).
  const [neVeprim, setNeVeprim] = useState<string | null>(null);
  const [mesazh, setMesazh] = useState<{ tekst: string; tipi: "sukses" | "gabim" } | null>(null);

  const nePritje = useRef(false);            // a pret një lexim
  const kontrolluesi = useRef<AbortController | null>(null);
  const brezi = useRef(0);                   // rritet pas çdo veprimi: anulon përgjigjet e vjetra
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const aktiv = useRef(true);

  const lexo = useCallback(async () => {
    // Mos nis një lexim të dytë ndërsa i pari ende pret.
    if (nePritje.current) return;
    nePritje.current = true;
    const brezIFillimit = brezi.current;
    const ac = new AbortController();
    kontrolluesi.current = ac;
    try {
      const res = await fetch(`/api/udhetimet/${encodeURIComponent(udhetimiId)}/gjendja`, {
        cache: "no-store",
        signal: ac.signal,
      });
      if (res.status === 401) { setPaHyrje(true); return; }
      if (res.status === 404) { setGabimFatal("Udhëtimi nuk ekziston."); return; }
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as Gjendja;
      // Një veprim përfundoi ndërkohë: kjo përgjigje mund të jetë më e vjetër se ajo e veprimit.
      if (brezIFillimit !== brezi.current || !aktiv.current) return;
      setGjendja(data);
      setPaHyrje(false);
      // Paralajmërimi hiqet vetëm pas një përgjigjeje të suksesshme.
      setLidhja("ok");
    } catch (e) {
      if ((e as Error).name === "AbortError" || !aktiv.current) return;
      // Ruaj vlerat e fundit; vetëm trego që po rilidhemi.
      setLidhja("rilidhje");
    } finally {
      nePritje.current = false;
      if (kontrolluesi.current === ac) kontrolluesi.current = null;
    }
  }, [udhetimiId]);

  useEffect(() => {
    aktiv.current = true;
    // Zinxhir setTimeout: leximi i radhës planifikohet vetëm pasi mbaron ky.
    const cikli = async () => {
      await lexo();
      if (aktiv.current) timer.current = setTimeout(cikli, INTERVALI);
    };
    cikli();

    // Kur rrjeti kthehet ose skeda shfaqet, lexo menjëherë.
    const tani = () => {
      if (timer.current) clearTimeout(timer.current);
      cikli();
    };
    const kurShfaqet = () => { if (document.visibilityState === "visible") tani(); };
    window.addEventListener("online", tani);
    document.addEventListener("visibilitychange", kurShfaqet);

    // Pastrimi kur largohesh nga faqja.
    return () => {
      aktiv.current = false;
      if (timer.current) clearTimeout(timer.current);
      kontrolluesi.current?.abort();
      window.removeEventListener("online", tani);
      document.removeEventListener("visibilitychange", kurShfaqet);
    };
  }, [lexo]);

  async function vepro(celesi: string, url: string, suksesi: (r: string) => string) {
    if (neVeprim) return;
    setNeVeprim(celesi);
    setMesazh(null);
    brezi.current += 1;
    kontrolluesi.current?.abort(); // leximi në vazhdim mund të sjellë gjendjen e para veprimit
    try {
      const res = await fetch(url, { method: "POST", cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMesazh({ tekst: data.error ?? "Veprimi nuk u ruajt. Provo përsëri.", tipi: "gabim" });
        return;
      }
      // Suksesi shfaqet vetëm pas konfirmimit të serverit.
      brezi.current += 1;
      if (data.gjendja) setGjendja((g) => ({ ...data.gjendja, une: g?.une }));
      setLidhja("ok");
      setMesazh({ tekst: suksesi(data.rezultati), tipi: "sukses" });
    } catch {
      setLidhja("rilidhje");
      setMesazh({ tekst: "Nuk u lidhëm me serverin. Asgjë nuk u ruajt.", tipi: "gabim" });
    } finally {
      setNeVeprim(null);
    }
  }

  if (paHyrje) {
    return (
      <section className="live-telefon">
        <h2 className="live-titulli">RideShare</h2>
        <p><Link href="/panel">Hyr në llogari</Link> për të parë dhe dërguar kërkesa për këtë udhëtim.</p>
      </section>
    );
  }
  if (gabimFatal) {
    return <section className="live-telefon"><p role="alert">{gabimFatal}</p></section>;
  }
  if (!gjendja) {
    return (
      <section className="live-telefon" aria-busy="true">
        <h2 className="live-titulli">RideShare</h2>
        <p className={lidhja === "rilidhje" ? "live-paralajmerim" : undefined} role="status">
          {lidhja === "rilidhje" ? "Po rilidhemi · gjendja ende nuk u lexua" : "Po lexohet gjendja nga serveri…"}
        </p>
      </section>
    );
  }

  const { udhetimi, roli } = gjendja;
  const offline = lidhja === "rilidhje";
  const pronar = roli === "pronar";

  return (
    <section className="live-telefon" data-testid="live" data-roli={roli} data-lidhja={lidhja}>
      <h2 className="live-titulli">RideShare</h2>
      <p className="live-roli">{gjendja.une?.emri ?? "Ti"} · {pronar ? "Shofer" : "Udhëtar"}</p>
      <p className="live-etikete">UDHËTIMI {udhetimi.id}</p>

      <div className="live-karta">
        <p className="live-rruga">{udhetimi.nisja} → {udhetimi.destinacioni}</p>
        <p className="live-nisja">Nisja {udhetimi.ora}</p>
        <p>{udhetimi.shoferi}</p>
        <div className="live-rreshti">
          <div>
            <span>Vende të lira</span>
            <strong data-testid="vende">{udhetimi.vende}</strong>
          </div>
          <div className="live-djathtas">
            <span>Statusi</span>
            <strong>{udhetimi.vende > 0 ? "Aktiv" : "Plot"}</strong>
          </div>
        </div>
      </div>

      {pronar ? (
        gjendja.kerkesat.length === 0 ? (
          <>
            <KutiaKerkeses titulli="KËRKESAT" statusi="asnje" />
            <button type="button" className="live-buton" disabled>Ende pa kërkesë</button>
          </>
        ) : (
          gjendja.kerkesat.map((k) => {
            const duke = neVeprim === k.id;
            const pranuar = k.statusi === "pranuar";
            return (
              <div key={k.id}>
                <KutiaKerkeses titulli={`KËRKESA K-${k.id} · ${k.udhetari.toUpperCase()}`} statusi={k.statusi} />
                <button
                  type="button"
                  className="live-buton"
                  data-testid={`prano-${k.id}`}
                  // Butoni i çaktivizuar ndihmon ndërfaqen; rregulli "vetëm një herë" është në server.
                  disabled={pranuar || duke || offline || (neVeprim !== null) || udhetimi.vende <= 0}
                  aria-busy={duke}
                  onClick={() =>
                    vepro(k.id, `/api/kerkesat/${k.id}/prano`, (r) =>
                      r === "ishte-pranuar" ? "Kjo kërkesa ishte pranuar më parë. Vendet nuk u ulën sërish." : "Pranimi u ruajt në server.")
                  }
                >
                  {pranuar ? "Pranimi u ruajt" : duke ? "Po pranohet…" : udhetimi.vende <= 0 ? "Nuk ka vende" : "Prano kërkesën"}
                </button>
              </div>
            );
          })
        )
      ) : (
        <>
          <KutiaKerkeses
            titulli={gjendja.kerkesaIme ? `KËRKESA IME · K-${gjendja.kerkesaIme.id}` : "KËRKESA IME"}
            statusi={gjendja.kerkesaIme?.statusi ?? "asnje"}
          />
          <button
            type="button"
            className="live-buton"
            data-testid="kerko"
            disabled={gjendja.kerkesaIme !== null || neVeprim !== null || offline || udhetimi.vende <= 0}
            aria-busy={neVeprim === "kerko"}
            onClick={() =>
              vepro("kerko", `/api/udhetimet/${encodeURIComponent(udhetimi.id)}/kerkesa`, (r) =>
                r === "ekzistonte" ? "Kërkesa jote ishte ruajtur më parë." : "Kërkesa u ruajt në server.")
            }
          >
            {gjendja.kerkesaIme?.statusi === "pranuar"
              ? "Vendi u konfirmua"
              : gjendja.kerkesaIme
                ? "Kërkesa u dërgua"
                : neVeprim === "kerko"
                  ? "Po dërgohet…"
                  : udhetimi.vende <= 0 ? "Nuk ka vende" : "Kërko një vend"}
          </button>
        </>
      )}

      {mesazh && <p data-tipi={mesazh.tipi} role="status">{mesazh.tekst}</p>}

      {offline ? (
        <div role="alert">
          <p className="live-paralajmerim">Po rilidhemi · të dhënat mund të jenë të vjetra</p>
          <p className="live-shenim">Veprimet që kërkojnë rrjet janë të bllokuara</p>
        </div>
      ) : (
        <div>
          <p className="live-ok">Gjendja u lexua nga serveri</p>
          <p className="live-shenim">
            Përditësim automatik çdo 5 sekonda ·{" "}
            <time dateTime={gjendja.lexuarMe}>{new Date(gjendja.lexuarMe).toLocaleTimeString("sq-AL")}</time>
          </p>
        </div>
      )}
    </section>
  );
}

function KutiaKerkeses({ titulli, statusi }: { titulli: string; statusi: Statusi | "asnje" }) {
  return (
    <div className="live-kerkesa">
      <p className="live-etikete">{titulli}</p>
      <p className="live-statusi" data-statusi={statusi} data-testid="statusi-kerkeses">
        {etiketaStatusit[statusi]}
      </p>
    </div>
  );
}
