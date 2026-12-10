import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, Coffee, CupSoda, Info, Lock, MapPin, Martini, Phone, Search, Snowflake, Wine, X, MessageCircle, Clock, CalendarOff, type LucideIcon } from "lucide-react";
import { api } from "../lib/api";
import { useApi } from "../lib/useApi";
import { digits, formatEuro, instagramUrl, mapsUrl } from "../lib/format";
import { TAGS, type PublicMenu, type PublicProduct } from "../../../shared/schema";

const plain = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Icona della categoria, scelta dal nome (solo icone lucide, mai emoji). */
function categoryIcon(name: string): LucideIcon {
  const n = plain(name);
  if (/spritz|aperitiv/.test(n)) return Martini;
  if (/long|drink|cocktail|vino/.test(n)) return Wine;
  if (/fredd|shake|ghiacc/.test(n)) return Snowflake;
  if (/ciocc|infus|te |tisan/.test(n)) return CupSoda;
  return Coffee;
}

export default function Menu() {
  const { data, error, loading, reload } = useApi(() => api<PublicMenu>("/api/menu"));
  const [cat, setCat] = useState<number | null>(null);
  const [q, setQ] = useState("");
  const [zoom, setZoom] = useState<PublicProduct | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (data) document.title = `Menu | ${data.settings.name}`;
  }, [data]);

  const query = plain(q.trim());
  const shown = useMemo(() => {
    if (!data) return [];
    return data.categories
      .filter((c) => cat == null || c.id === cat)
      .map((c) => ({
        ...c,
        products: query ? c.products.filter((p) => plain(`${p.name} ${p.description ?? ""}`).includes(query)) : c.products,
      }))
      .filter((c) => c.products.length > 0);
  }, [data, cat, query]);

  if (loading) return <Splash />;
  if (error || !data)
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
        <img src="/logo-marrone.png" alt="Centro Storico" className="w-40" />
        <p className="font-display text-xl">Il menu non si è caricato. Riproviamo insieme?</p>
        <button className="btn btn-primary" onClick={reload}>Ricarica il menu</button>
      </div>
    );

  const { settings: s, categories } = data;
  const goTop = () => window.scrollTo({ top: 0, behavior: "smooth" });
  const pick = (id: number | null) => {
    setCat(id);
    requestAnimationFrame(() => {
      const top = (listRef.current?.getBoundingClientRect().top ?? 0) + window.scrollY - 70;
      window.scrollTo({ top: Math.max(top, 0), behavior: "smooth" });
    });
  };
  const focusSearch = () => {
    goTop();
    setTimeout(() => searchRef.current?.focus(), 350);
  };

  return (
    <div className="min-h-screen bg-sage-soft/60 sm:py-6">
      <div className="mx-auto min-h-screen max-w-[480px] overflow-hidden bg-cream pb-[76px] sm:min-h-0 sm:rounded-[2rem] sm:shadow-[0_30px_80px_-30px_rgba(46,40,36,0.5)]">
        <Hero name={s.name} tagline={s.tagline} />

        <div className="flex items-center gap-4 px-5 pt-9">
          <figure className="shrink-0 rounded-t-full rounded-b-lg bg-cream p-1 shadow-[0_10px_22px_-12px_rgba(46,40,36,0.6)] ring-1 ring-oak/35">
            <img
              src="/scugnizzi-quadro.webp"
              alt="Dipinto di tre scugnizzi che ridono su una scalinata di Napoli"
              width={640}
              height={730}
              className="block h-[84px] w-[74px] rounded-t-full rounded-b-md object-cover object-top"
            />
          </figure>
          <div className="min-w-0">
            <p className="font-display text-[1.35rem] font-semibold italic text-brown-soft">Colazione, Caffè e Aperitivi</p>
          </div>
        </div>

        {s.notice && (
          <div className="mx-5 mt-5">
            <div className="flex items-start gap-3 rounded-2xl border border-sage-deep/30 bg-sage-soft px-4 py-3 text-[15px]">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-sage-deep" aria-hidden />
              <p>{s.notice}</p>
            </div>
          </div>
        )}

        {/* Ricerca */}
        <div className="px-5 pt-6">
          <label className="relative block">
            <span className="sr-only">Cerca nel menu</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-brown/50" aria-hidden />
            <input
              ref={searchRef}
              type="search"
              inputMode="search"
              enterKeyHint="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cosa ti va oggi?" aria-label="Cerca nel menu"
              className="h-12 w-full rounded-full border border-brown/15 bg-white/80 pl-12 pr-11 text-[16px] text-brown placeholder:text-brown/55 focus:border-sage-deep focus:outline-none"
            />
            {q && (
              <button type="button" onClick={() => setQ("")} aria-label="Cancella la ricerca" className="absolute right-1.5 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full text-brown/60">
                <X className="h-5 w-5" aria-hidden />
              </button>
            )}
          </label>
        </div>

        {/* Categorie */}
        <nav aria-label="Categorie" className="sticky top-0 z-30 mt-3 bg-cream/95 backdrop-blur-md">
          <div className="fade-edge-r flex gap-2 overflow-x-auto px-5 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {[{ id: null as number | null, name: "Tutti" }, ...categories.map((c) => ({ id: c.id as number | null, name: c.name }))].map((c) => (
              <button
                key={c.id ?? "tutti"}
                type="button"
                aria-pressed={cat === c.id}
                onClick={() => pick(c.id)}
                className={`shrink-0 rounded-full px-4 py-2.5 text-[15px] font-semibold transition ${
                  cat === c.id ? "bg-sage-deep text-white shadow-[0_6px_14px_-6px_rgba(74,104,86,0.8)]" : "border border-brown/15 bg-white/80 text-brown hover:bg-white"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </nav>

        <main ref={listRef} className="space-y-5 px-5 pb-6 pt-2">
          {shown.length === 0 && (
            <div className="rounded-2xl border border-brown/10 bg-white/70 px-5 py-8 text-center">
              <p className="font-display text-xl">Qui non troviamo niente di simile</p>
              <p className="mt-1 text-[15px] text-brown/70">Prova con un'altra parola, oppure sfoglia tutto il menu.</p>
              <button className="btn btn-soft mt-4" onClick={() => { setQ(""); setCat(null); }}>Sfoglia tutto il menu</button>
            </div>
          )}
          {shown.map((c) => {
            const Icon = categoryIcon(c.name);
            return (
              <section key={c.id} id={`cat-${c.id}`} aria-labelledby={`h-${c.id}`} className="overflow-hidden rounded-2xl border border-brown/10 bg-white/85 shadow-[0_10px_26px_-18px_rgba(46,40,36,0.5)]">
                <div className="border-b border-brown/10 bg-[#EFE6D6] px-4 py-3">
                  <h2 id={`h-${c.id}`} className="flex items-center gap-2.5 font-display text-[1.2rem] font-bold uppercase leading-tight tracking-wide text-brown">
                    <Icon className="h-5 w-5 shrink-0 text-sage-deep" aria-hidden />
                    {c.name}
                  </h2>
                  {c.note && <p className="mt-0.5 font-display text-[1rem] italic text-brown-soft">{c.note}</p>}
                </div>
                <ul className="divide-y divide-brown/[0.08] px-4">
                  {c.products.map((p) => (
                    <Item key={p.id} p={p} onZoom={() => setZoom(p)} />
                  ))}
                </ul>
              </section>
            );
          })}
        </main>

        <Footer s={s} />
      </div>

      {/* Barra in basso, pensata per il telefono */}
      <nav aria-label="Azioni rapide" className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-brown/10 bg-cream/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[480px] justify-around">
          <BarButton icon={BookOpen} label="Menu" active onClick={goTop} />
          <BarButton icon={Search} label="Cerca" onClick={focusSearch} />
          {s.phone && <BarLink icon={Phone} label="Chiama" href={`tel:${digits(s.phone)}`} />}
          <BarLink icon={MapPin} label="Dove siamo" href={mapsUrl(s.address)} external />
        </div>
      </nav>

      {zoom && <Lightbox p={zoom} onClose={() => setZoom(null)} />}
    </div>
  );
}

function BarButton({ icon: Icon, label, onClick, active }: { icon: LucideIcon; label: string; onClick: () => void; active?: boolean }) {
  return (
    <button type="button" onClick={onClick} className={`relative flex min-h-[60px] flex-1 flex-col items-center justify-center gap-1 text-[12.5px] font-semibold ${active ? "text-sage-deep" : "text-brown/75"}`}>
      {active && <span className="absolute inset-x-6 top-0 h-[3px] rounded-b-full bg-sage-deep" aria-hidden />}
      <Icon className="h-6 w-6" aria-hidden />
      {label}
    </button>
  );
}
function BarLink({ icon: Icon, label, href, external }: { icon: LucideIcon; label: string; href: string; external?: boolean }) {
  return (
    <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="flex min-h-[60px] flex-1 flex-col items-center justify-center gap-1 text-[12.5px] font-semibold text-brown/75">
      <Icon className="h-6 w-6" aria-hidden />
      {label}
    </a>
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
    <header className="relative">
      <div className="bg-forest py-2 text-center text-[11px] font-bold uppercase tracking-[0.3em] text-cream/80">Menu digitale</div>
      {/* Doghe di rovere ai lati, parete di muschio a forma di arco */}
      <div className="wood-slats pt-3">
        <div
          className="relative overflow-hidden rounded-[50%_50%_0_0/70px_70px_0_0] bg-forest bg-cover bg-center"
          style={{ backgroundImage: "url(/muschio.webp)" }}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-forest/75 via-forest/50 to-forest/80" aria-hidden />
          <div className="relative flex flex-col items-center px-5 pb-12 pt-12 text-center">
            <img src="/logo-crema.png" alt={name} width={592} height={534} fetchPriority="high" className="anim-rise w-[158px] drop-shadow-[0_2px_10px_rgba(20,28,22,0.5)]" />
            <h1 className="sr-only">Menu {name}</h1>
          </div>
        </div>
      </div>
      <p className="absolute bottom-0 left-1/2 z-10 -translate-x-1/2 translate-y-1/2 whitespace-nowrap rounded-full bg-copper px-7 pb-1.5 pt-1 font-script text-[1.9rem] leading-[1.25] tracking-[0.01em] text-white shadow-[0_10px_20px_-8px_rgba(91,45,25,0.7)]">
        {tagline}
      </p>
    </header>
  );
}

function Item({ p, onZoom }: { p: PublicProduct; onZoom: () => void }) {
  const out = !p.available;
  return (
    <li className="flex gap-3.5 py-3.5">
      {p.thumbUrl && (
        <button
          type="button"
          onClick={onZoom}
          aria-label={`Ingrandisci la foto: ${p.name}`}
          className="h-[72px] w-[72px] shrink-0 overflow-hidden rounded-xl bg-cream-deep ring-1 ring-brown/10"
        >
          <img src={p.thumbUrl} alt={p.name} loading="lazy" width={72} height={72} className="h-full w-full object-cover" />
        </button>
      )}
      <div className="min-w-0 flex-1">
        <h3 className={`text-[17px] font-semibold leading-snug ${out ? "text-brown/55 line-through decoration-brown/30" : "text-brown"}`}>{p.name}</h3>
        {p.description && <p className="mt-0.5 text-[14.5px] leading-[1.4] text-brown/70">{p.description}</p>}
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
      {p.priceCents != null && (
        <span className={`shrink-0 pt-px text-[17px] font-bold [font-variant-numeric:lining-nums_tabular-nums] ${out ? "text-brown/55" : "text-copper"}`}>{formatEuro(p.priceCents)}</span>
      )}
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
  const closed = useMemo(() => s.closed.split("\n").filter(Boolean), [s.closed]);
  return (
    <footer className="fluted relative mt-12 overflow-hidden text-cream">
      <div className="led" aria-hidden />
      <div className="mx-auto max-w-2xl px-5 pb-10 pt-12">
        <img src="/logo-crema.png" alt={s.name} className="w-36" />
        <p className="mt-5 flex items-start gap-3 text-[16px]">
          <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-amber" aria-hidden />
          <span>{s.address}</span>
        </p>
        {s.phone && (
          <p className="mt-3 flex items-start gap-3 text-[16px]">
            <Phone className="mt-0.5 h-5 w-5 shrink-0 text-amber" aria-hidden />
            <a href={`tel:${digits(s.phone)}`} className="underline-offset-2 hover:underline">{s.phone}</a>
          </p>
        )}
        {hours.length > 0 && (
          <div className="mt-3 flex items-start gap-3 text-[16px]">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber" aria-hidden />
            <div>{hours.map((l, i) => <p key={i}>{l}</p>)}</div>
          </div>
        )}
        {closed.length > 0 && (
          <div className="mt-3 flex items-start gap-3 text-[16px]">
            <CalendarOff className="mt-0.5 h-5 w-5 shrink-0 text-amber" aria-hidden />
            <div><p className="font-bold">Giorni di chiusura</p>{closed.map((l, i) => <p key={i}>{l}</p>)}</div>
          </div>
        )}
        {s.info && (
          <div className="mt-3 flex items-start gap-3 text-[16px]">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber" aria-hidden />
            <p className="whitespace-pre-line">{s.info}</p>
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
          Hai allergie o intolleranze? Chiedi pure al nostro personale.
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
