import { useEffect, useMemo, useRef, useState } from "react";
import { Coffee, MapPin, MessageCircle, Phone, Clock, X, Info } from "lucide-react";
import { api } from "../lib/api";
import { useApi } from "../lib/useApi";
import { digits, formatEuro, instagramUrl, mapsUrl } from "../lib/format";
import { TAGS, type PublicMenu, type PublicProduct } from "../../../shared/schema";

export default function Menu() {
  const { data, error, loading, reload } = useApi(() => api<PublicMenu>("/api/menu"));
  const [active, setActive] = useState<number | null>(null);
  const [zoom, setZoom] = useState<PublicProduct | null>(null);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (data) document.title = `Menu | ${data.settings.name}`;
  }, [data]);

  // Evidenzia nella barra la categoria che si sta leggendo.
  useEffect(() => {
    if (!data) return;
    const sections = data.categories.map((c) => document.getElementById(`cat-${c.id}`)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (vis[0]) setActive(Number(vis[0].target.id.replace("cat-", "")));
      },
      { rootMargin: "-25% 0px -65% 0px" },
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [data]);

  useEffect(() => {
    const chip = navRef.current?.querySelector<HTMLElement>(`[data-chip="${active}"]`);
    if (chip && navRef.current) {
      const box = navRef.current;
      box.scrollTo({ left: chip.offsetLeft - box.clientWidth / 2 + chip.clientWidth / 2, behavior: "smooth" });
    }
  }, [active]);

  if (loading) return <Splash />;
  if (error || !data)
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
        <img src="/logo-marrone.png" alt="Centro Storico" className="w-40" />
        <p className="font-display text-xl">Il menu non si carica in questo momento.</p>
        <button className="btn btn-primary" onClick={reload}>Riprova</button>
      </div>
    );

  const { settings: s, categories } = data;

  return (
    <div className="min-h-screen">
      <Hero name={s.name} tagline={s.tagline} />

      {s.notice && (
        <div className="mx-auto -mt-1 max-w-2xl px-5">
          <div className="flex items-start gap-3 rounded-2xl border border-sage-deep/30 bg-sage-soft px-4 py-3 text-[15px]">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-sage-deep" aria-hidden />
            <p>{s.notice}</p>
          </div>
        </div>
      )}

      {/* Barra categorie */}
      <nav aria-label="Categorie" className="sticky top-0 z-30 mt-5 border-y border-brown/10 bg-cream/90 backdrop-blur-md">
        <div ref={navRef} className="fade-edge-r mx-auto flex max-w-2xl gap-2 overflow-x-auto px-5 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {categories.map((c) => (
            <a
              key={c.id}
              data-chip={c.id}
              href={`#cat-${c.id}`}
              onClick={(e) => {
                e.preventDefault();
                document.getElementById(`cat-${c.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className={`shrink-0 rounded-full px-4 py-2 text-[14px] font-bold transition ${
                active === c.id ? "bg-brown text-cream" : "bg-sage-soft text-brown hover:bg-sage/60"
              }`}
            >
              {c.name}
            </a>
          ))}
        </div>
      </nav>

      <main className="mx-auto max-w-2xl px-5 pb-6 pt-4">
        {categories.map((c) => (
          <section key={c.id} id={`cat-${c.id}`} className="scroll-mt-16 pt-6">
            <div className="flex items-center gap-4">
              <h2 className="flex min-w-0 items-center gap-2.5 rounded-xl bg-sage-soft px-3.5 py-2 font-display text-[1.12rem] font-bold uppercase leading-tight tracking-wide text-brown-coffee sm:text-[1.3rem]">
                <Coffee className="h-5 w-5 shrink-0" aria-hidden />
                {c.name}
              </h2>
              <span className="h-px min-w-3 flex-1 bg-brown/20" aria-hidden />
            </div>
            {c.note && <p className="mt-2 font-display text-[1.05rem] italic text-brown-soft">{c.note}</p>}
            <ul className="mt-2 divide-y divide-brown/[0.07]">
              {c.products.map((p) => (
                <Item key={p.id} p={p} onZoom={() => setZoom(p)} />
              ))}
            </ul>
          </section>
        ))}
      </main>

      <Footer s={s} />

      {zoom && <Lightbox p={zoom} onClose={() => setZoom(null)} />}
    </div>
  );
}

function Instagram({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </svg>
  );
}

function Splash() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <img src="/logo-marrone.png" alt="Centro Storico" className="w-44 animate-pulse" />
    </div>
  );
}

function Hero({ name, tagline }: { name: string; tagline: string }) {
  return (
    <header className="relative overflow-hidden">
      <div className="relative mx-auto max-w-2xl">
        <img
          src="/chiesa.png"
          alt=""
          aria-hidden
          width={624}
          height={572}
          className="pointer-events-none absolute -right-14 top-3 w-[270px] max-w-none select-none opacity-60 [mask-image:linear-gradient(to_right,transparent_0%,#000_55%)] sm:right-0 sm:w-[360px] sm:[mask-image:linear-gradient(to_right,transparent_0%,#000_40%,#000_90%,transparent_100%)]"
        />
        <div className="relative flex flex-col px-5 pb-6 pt-7">
          <img src="/logo-marrone.png" alt={name} width={592} height={534} fetchPriority="high" className="anim-rise w-[150px] sm:w-[190px]" />
          <h1 className="sr-only">Menu {name}</h1>
          <p className="anim-rise anim-rise-2 mt-3 font-script text-[2.1rem] leading-none text-brown-coffee sm:text-[2.5rem]">{tagline}</p>
          <div className="anim-rise anim-rise-3 mt-4 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.28em] text-brown-soft">
            <span>Colazione</span><span aria-hidden>•</span><span>Caffè</span><span aria-hidden>•</span><span>Aperitivi</span>
          </div>
        </div>
      </div>
    </header>
  );
}

function Item({ p, onZoom }: { p: PublicProduct; onZoom: () => void }) {
  const out = !p.available;
  return (
    <li className="py-3.5">
      <div className="flex gap-3.5">
        {p.thumbUrl && (
          <button
            type="button"
            onClick={onZoom}
            aria-label={`Ingrandisci la foto: ${p.name}`}
            className="h-[78px] w-[78px] shrink-0 overflow-hidden rounded-2xl bg-cream-deep ring-1 ring-brown/10"
          >
            <img src={p.thumbUrl} alt={p.name} loading="lazy" width={78} height={78} className="h-full w-full object-cover" />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-end gap-2">
            <h3 className={`font-display text-[1.18rem] font-semibold leading-snug ${out ? "text-brown/55 line-through decoration-brown/30" : ""}`}>{p.name}</h3>
            {p.priceCents != null && (
              <>
                <span className="leader mb-1.5 min-w-3 flex-1" aria-hidden />
                <span className={`shrink-0 font-display text-[1.2rem] font-bold [font-variant-numeric:lining-nums_tabular-nums] ${out ? "text-brown/55" : ""}`}>{formatEuro(p.priceCents)}</span>
              </>
            )}
          </div>
          {p.description && <p className="mt-0.5 text-[14px] leading-snug text-brown/70">{p.description}</p>}
          {(out || p.tags.length > 0) && (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {out && <span className="rounded-full bg-brown px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-cream">Esaurito</span>}
              {p.tags.map((t) => (
                <span key={t} className="rounded-full border border-sage-deep/50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#566040]">
                  {TAGS[t]}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

function Lightbox({ p, onClose }: { p: PublicProduct; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label={p.name} className="anim-fade fixed inset-0 z-50 flex items-center justify-center bg-brown/85 p-5" onClick={onClose}>
      <button autoFocus className="absolute right-4 top-4 rounded-full bg-cream/15 p-3 text-cream" aria-label="Chiudi" onClick={onClose}>
        <X className="h-6 w-6" />
      </button>
      <figure className="max-w-lg" onClick={(e) => e.stopPropagation()}>
        <img src={p.imageUrl!} alt={p.name} className="max-h-[75vh] w-full rounded-2xl object-contain" />
        <figcaption className="mt-3 text-center font-display text-xl text-cream">
          {p.name} {p.priceCents != null && <span className="ml-2 font-bold">{formatEuro(p.priceCents)}</span>}
        </figcaption>
      </figure>
    </div>
  );
}

function Footer({ s }: { s: PublicMenu["settings"] }) {
  const link = "inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-cream/25 px-4 text-[15px] font-bold text-cream transition hover:bg-cream/10";
  const hours = useMemo(() => s.hours.split("\n").filter(Boolean), [s.hours]);
  return (
    <footer className="relative mt-10 overflow-hidden bg-brown text-cream">
      <svg className="absolute -top-px left-0 w-full text-cream" viewBox="0 0 1440 60" preserveAspectRatio="none" height="34" aria-hidden>
        <path d="M0 0h1440v20c-240 40-480 40-720 20S240 10 0 40z" fill="currentColor" />
      </svg>
      <div className="mx-auto max-w-2xl px-5 pb-10 pt-16">
        <img src="/logo-crema.png" alt={s.name} className="w-36" />
        <p className="mt-5 flex items-start gap-3 text-[16px]">
          <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-sage" aria-hidden />
          <span>{s.address}</span>
        </p>
        {hours.length > 0 && (
          <div className="mt-3 flex items-start gap-3 text-[16px]">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-sage" aria-hidden />
            <div>{hours.map((l, i) => <p key={i}>{l}</p>)}</div>
          </div>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          <a className={link} href={mapsUrl(s.address)} target="_blank" rel="noopener noreferrer">
            <MapPin className="h-5 w-5" aria-hidden /> Come arrivare
          </a>
          {s.phone && (
            <a className={link} href={`tel:${digits(s.phone)}`}>
              <Phone className="h-5 w-5" aria-hidden /> Chiama
            </a>
          )}
          {s.whatsapp && (
            <a className={link} href={`https://wa.me/${digits(s.whatsapp).replace("+", "")}`} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="h-5 w-5" aria-hidden /> WhatsApp
            </a>
          )}
          {s.instagram && (
            <a className={link} href={instagramUrl(s.instagram)} target="_blank" rel="noopener noreferrer">
              <Instagram className="h-5 w-5" aria-hidden /> Instagram
            </a>
          )}
        </div>
        <p className="mt-9 border-t border-cream/15 pt-5 text-[13px] text-cream/60">
          Per allergie e intolleranze chiedi al personale.
          <br />
          Realizzato da{" "}
          <a href="https://promoapp.it" target="_blank" rel="noopener noreferrer" className="font-bold text-cream underline-offset-2 hover:underline">
            PromoApp
          </a>
        </p>
      </div>
    </footer>
  );
}
