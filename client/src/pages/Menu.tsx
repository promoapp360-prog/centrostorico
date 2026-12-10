import { useEffect, useMemo, useRef, useState } from "react";
import { MapPin, MessageCircle, Phone, Clock, X, Info, Lock } from "lucide-react";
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
      <nav aria-label="Categorie" className="sticky top-0 z-30 border-y border-brown/10 bg-cream/95 backdrop-blur-md">
        <div ref={navRef} className="fade-edge-r mx-auto flex max-w-2xl gap-6 overflow-x-auto px-5 pt-1 [&>a]:pt-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {categories.map((c) => (
            <a
              key={c.id}
              data-chip={c.id}
              href={`#cat-${c.id}`}
              onClick={(e) => {
                e.preventDefault();
                document.getElementById(`cat-${c.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className={`shrink-0 border-b-2 pb-2 font-display text-[1.12rem] font-semibold tracking-wide transition ${
                active === c.id ? "border-brown text-brown" : "border-transparent text-brown/75 hover:text-brown"
              }`}
            >
              {c.name}
            </a>
          ))}
        </div>
      </nav>

      <main className="mx-auto max-w-2xl px-5 pb-6 pt-4">
        {categories.map((c) => (
          <section key={c.id} id={`cat-${c.id}`} className="scroll-mt-14 pt-10">
            <div className="text-center">
              <Ornament />
              <h2 className="mt-3 font-display text-[1.85rem] font-semibold leading-tight tracking-wide text-brown-coffee sm:text-[2.2rem]">{c.name}</h2>
              {c.note && <p className="mt-1 font-display text-[1.05rem] italic text-brown-soft">{c.note}</p>}
            </div>
            <ul className="mt-4 divide-y divide-brown/[0.07]">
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

function Ornament({ className = "", light = false }: { className?: string; light?: boolean }) {
  return (
    <div className={`flex items-center justify-center gap-3 ${light ? "text-cream/55" : "text-brown/40"} ${className}`} aria-hidden>
      <span className="h-px w-14 bg-gradient-to-r from-transparent to-current" />
      <svg viewBox="0 0 12 12" className={`h-2.5 w-2.5 rotate-45 ${light ? "fill-amber" : "fill-rose"}`}><rect width="12" height="12" /></svg>
      <span className="h-px w-14 bg-gradient-to-l from-transparent to-current" />
    </div>
  );
}

function Hero({ name, tagline }: { name: string; tagline: string }) {
  return (
    <header className="relative">
      {/* Parete di muschio stabilizzato, come in sala */}
      <div className="relative overflow-hidden bg-forest bg-cover bg-center text-cream" style={{ backgroundImage: "url(/muschio.webp)" }}>
        <div className="absolute inset-0 bg-gradient-to-b from-forest/70 via-forest/45 to-forest/80" aria-hidden />
        <div className="relative mx-auto flex max-w-2xl flex-col items-center px-5 pb-40 pt-9 text-center">
          <img src="/logo-crema.png" alt={name} width={592} height={534} fetchPriority="high" className="anim-rise w-[168px] drop-shadow-[0_2px_10px_rgba(20,28,22,0.45)] sm:w-[210px]" />
          <h1 className="sr-only">Menu {name}</h1>
          <p className="anim-rise anim-rise-2 mt-2 font-script text-[2.3rem] leading-none text-amber drop-shadow-[0_1px_6px_rgba(20,28,22,0.5)] sm:text-[2.8rem]">{tagline}</p>
          <Ornament light className="anim-rise anim-rise-3 mt-5" />
          <p className="anim-rise anim-rise-3 mt-3 font-display text-[1.25rem] italic text-cream/90">Colazione, caffè e aperitivi</p>
        </div>
      </div>
      <div className="relative z-10 -mt-36 flex justify-center px-5 pb-9">
        <figure className="anim-rise anim-rise-3 rounded-t-[130px] rounded-b-xl bg-cream p-1.5 shadow-[0_22px_40px_-18px_rgba(20,28,22,0.7)] ring-1 ring-oak/35">
          <img
            src="/scugnizzi-quadro.webp"
            alt="Dipinto di tre scugnizzi che ridono su una scalinata di Napoli: uno porta un cesto di pane, uno beve un caffè"
            width={640}
            height={730}
            loading="eager"
            className="block w-[236px] select-none rounded-t-[124px] rounded-b-lg sm:w-[270px]"
          />
        </figure>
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
                <span key={t} className="rounded-full border border-sage-deep/50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#3f5c4b]">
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
    <footer className="fluted relative mt-12 overflow-hidden text-cream">
      <div className="led" aria-hidden />
      <div className="mx-auto max-w-2xl px-5 pb-10 pt-12">
        <img src="/logo-crema.png" alt={s.name} className="w-36" />
        <p className="mt-5 flex items-start gap-3 text-[16px]">
          <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-amber" aria-hidden />
          <span>{s.address}</span>
        </p>
        {hours.length > 0 && (
          <div className="mt-3 flex items-start gap-3 text-[16px]">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber" aria-hidden />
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
        <p className="mt-9 border-t border-cream/15 pt-5 text-[13px] text-cream/75">
          Per allergie e intolleranze chiedi al personale.
          <br />
          Realizzato da{" "}
          <a href="https://promoapp.it" target="_blank" rel="noopener noreferrer" className="font-bold text-cream underline-offset-2 hover:underline">
            PromoApp
          </a>
        </p>
        <a href="/admin" className="mt-4 inline-flex min-h-[44px] items-center gap-2 text-[14px] font-bold text-cream/75 underline-offset-2 transition hover:text-cream hover:underline">
          <Lock className="h-4 w-4" aria-hidden /> Area gestione
        </a>
      </div>
    </footer>
  );
}
