import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Coffee, EyeOff, Plus, Search, X } from "lucide-react";
import { api } from "../lib/api";
import { useApi } from "../lib/useApi";
import { formatEuro } from "../lib/format";
import type { AdminCategory, AdminProduct } from "../../../shared/schema";
import { Empty, Spinner, Switch, useToast } from "./ui";
import ProductSheet from "./ProductSheet";

type Page = { items: AdminProduct[]; total: number };
const PAGE = 60;

export default function Products() {
  const toast = useToast();
  const cats = useApi(() => api<AdminCategory[]>("/api/admin/categories"));
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [catId, setCatId] = useState<number | null>(null);
  const [items, setItems] = useState<AdminProduct[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<AdminProduct | "new" | null>(null);
  const [reorder, setReorder] = useState(false);
  const itemsLen = useRef(0);
  itemsLen.current = items.length;

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);

  const fetchPage = useCallback(
    async (offset: number, limit: number) => {
      const p = new URLSearchParams({ limit: String(limit), offset: String(offset) });
      if (debounced) p.set("q", debounced);
      if (catId) p.set("categoryId", String(catId));
      return api<Page>(`/api/admin/products?${p}`);
    },
    [debounced, catId],
  );

  // Ricarica da capo (mantiene quanti elementi erano già caricati)
  const refresh = useCallback(async () => {
    try {
      const r = await fetchPage(0, Math.min(100, Math.max(PAGE, itemsLen.current)));
      setItems(r.items);
      setTotal(r.total);
    } catch (e) {
      toast((e as Error).message, "err");
    } finally {
      setLoading(false);
    }
  }, [fetchPage, toast]);

  useEffect(() => {
    setLoading(true);
    setItems([]);
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchPage]);

  async function more() {
    try {
      const r = await fetchPage(items.length, PAGE);
      setItems((x) => [...x, ...r.items]);
      setTotal(r.total);
    } catch (e) {
      toast((e as Error).message, "err");
    }
  }

  async function toggleAvailable(p: AdminProduct, v: boolean) {
    setItems((x) => x.map((i) => (i.id === p.id ? { ...i, available: v } : i)));
    try {
      await api(`/api/admin/products/${p.id}`, { method: "PATCH", body: { available: v } });
      toast(v ? `${p.name}: di nuovo disponibile` : `${p.name}: segnato come esaurito`);
    } catch (e) {
      setItems((x) => x.map((i) => (i.id === p.id ? { ...i, available: !v } : i)));
      toast((e as Error).message, "err");
    }
  }

  async function move(p: AdminProduct, dir: "up" | "down") {
    try {
      await api(`/api/admin/products/${p.id}/move`, { body: { dir } });
      await refresh();
    } catch (e) {
      toast((e as Error).message, "err");
    }
  }

  const canReorder = catId !== null && !debounced;
  useEffect(() => {
    if (!canReorder) setReorder(false);
  }, [canReorder]);

  const list = cats.data ?? [];

  return (
    <div>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-brown/40" aria-hidden />
          <input className="field !pl-11 !pr-10" type="search" placeholder="Cerca un prodotto" aria-label="Cerca un prodotto" value={q} onChange={(e) => setQ(e.target.value)} />
          {q && (
            <button aria-label="Cancella la ricerca" onClick={() => setQ("")} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-2 text-brown/50">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <button className="btn btn-primary !px-4" onClick={() => setEditing("new")}>
          <Plus className="h-5 w-5" aria-hidden /> <span className="hidden min-[400px]:inline">Nuovo</span>
        </button>
      </div>

      <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <Chip on={catId === null} onClick={() => setCatId(null)}>Tutte</Chip>
        {list.map((c) => (
          <Chip key={c.id} on={catId === c.id} onClick={() => setCatId(c.id)}>
            {c.name}
          </Chip>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between">
        <p className="text-[14px] font-bold text-brown/70">{loading ? "Caricamento…" : `${total} ${total === 1 ? "prodotto" : "prodotti"}`}</p>
        {canReorder && items.length > 1 && (
          <button className="text-[14px] font-bold text-brown-coffee underline-offset-2 hover:underline" onClick={() => setReorder((r) => !r)}>
            {reorder ? "Fine riordino" : "Riordina"}
          </button>
        )}
      </div>

      {loading ? (
        <Spinner />
      ) : items.length === 0 ? (
        <div className="mt-3">
          <Empty title={debounced ? "Nessun risultato" : "Ancora nessun prodotto"} text={debounced ? "Prova con un altro nome." : "Tocca “Nuovo” per aggiungere il primo."} />
        </div>
      ) : (
        <ul className="mt-2 space-y-2.5">
          {items.map((p, i) => (
            <li key={p.id}>
              <div
                role="button"
                tabIndex={0}
                onClick={() => !reorder && setEditing(p)}
                onKeyDown={(e) => !reorder && (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setEditing(p))}
                className="card flex w-full cursor-pointer items-center gap-3 p-3 text-left transition active:bg-cream-soft"
              >
                <div className="flex h-[54px] w-[54px] shrink-0 items-center justify-center overflow-hidden rounded-xl bg-sage-soft text-sage-deep">
                  {p.hasImage ? (
                    <img src={`/api/images/${p.id}?v=${p.imageVersion}&size=thumb`} alt="" className="h-full w-full object-cover" loading="lazy" />
                  ) : (
                    <Coffee className="h-6 w-6" aria-hidden />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className={`line-clamp-2 text-[16px] font-bold leading-tight ${p.available ? "" : "text-brown/60 line-through"}`}>{p.name}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 truncate text-[14px] text-brown/65">
                    <span className="font-bold text-brown">{p.priceCents == null ? "Senza prezzo" : formatEuro(p.priceCents)}</span>
                    <span aria-hidden>·</span>
                    <span className="truncate text-[13px]">{p.categoryName}</span>
                  </p>
                  {!p.visible && (
                    <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-brown/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-brown/70">
                      <EyeOff className="h-3 w-3" aria-hidden /> Nascosto
                    </span>
                  )}
                </div>
                {reorder ? (
                  <div className="flex gap-1.5">
                    <button aria-label={`Sposta su ${p.name}`} disabled={i === 0} onClick={() => move(p, "up")} className="btn btn-soft !min-h-[44px] !w-11 !px-0 disabled:opacity-30">
                      <ArrowUp className="h-5 w-5" />
                    </button>
                    <button aria-label={`Sposta giù ${p.name}`} disabled={i === items.length - 1} onClick={() => move(p, "down")} className="btn btn-soft !min-h-[44px] !w-11 !px-0 disabled:opacity-30">
                      <ArrowDown className="h-5 w-5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex w-[76px] flex-col items-center">
                    <Switch checked={p.available} onChange={(v) => toggleAvailable(p, v)} label={`${p.name}: disponibile`} />
                    <span className={`-mt-1 text-[11px] font-bold uppercase tracking-wider ${p.available ? "text-[#3f5c4b]" : "text-brown/65"}`}>
                      {p.available ? "Disponibile" : "Esaurito"}
                    </span>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {!loading && items.length < total && (
        <button className="btn btn-soft mt-4 w-full" onClick={more}>Mostra altri ({total - items.length})</button>
      )}

      {editing && (
        <ProductSheet
          product={editing === "new" ? null : editing}
          categories={list}
          defaultCategoryId={catId ?? list[0]?.id ?? null}
          onClose={() => setEditing(null)}
          onChanged={() => {
            setEditing(null);
            refresh();
            cats.reload();
          }}
        />
      )}
    </div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      className={`shrink-0 rounded-full px-4 py-2.5 text-[14px] font-bold transition ${on ? "bg-brown text-cream" : "bg-white text-brown ring-1 ring-brown/15"}`}
    >
      {children}
    </button>
  );
}
