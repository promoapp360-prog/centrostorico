import { useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "../lib/api";
import { useApi } from "../lib/useApi";
import type { AdminCategory } from "../../../shared/schema";
import { Confirm, Empty, Sheet, Spinner, Switch, useToast } from "./ui";

export default function Categories() {
  const toast = useToast();
  const { data, loading, error, reload } = useApi(() => api<AdminCategory[]>("/api/admin/categories"));
  const [editing, setEditing] = useState<AdminCategory | "new" | null>(null);
  const [toDelete, setToDelete] = useState<AdminCategory | null>(null);

  async function act(fn: () => Promise<unknown>, ok?: string) {
    try {
      await fn();
      if (ok) toast(ok);
      await reload();
    } catch (e) {
      toast((e as Error).message, "err");
    }
  }

  if (loading) return <Spinner />;
  const list = data ?? [];

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">Categorie</h1>
          <p className="text-[14px] text-brown/65">L'ordine qui è l'ordine nel menu.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing("new")}><Plus className="h-5 w-5" aria-hidden /> Nuova</button>
      </div>
      {error && <p role="alert" className="mb-3 rounded-xl bg-red-50 px-4 py-3 font-bold text-red-700">{error}</p>}
      {list.length === 0 ? (
        <Empty title="Nessuna categoria" text="Crea la prima, ad esempio “Colazione”." />
      ) : (
        <ul className="space-y-2.5">
          {list.map((c, i) => (
            <li key={c.id} className="card flex items-center gap-2 p-3">
              <div className="flex flex-col">
                <button aria-label={`Sposta su ${c.name}`} disabled={i === 0} onClick={() => act(() => api(`/api/admin/categories/${c.id}/move`, { body: { dir: "up" } }))} className="rounded-lg p-1.5 text-brown disabled:opacity-25">
                  <ArrowUp className="h-5 w-5" />
                </button>
                <button aria-label={`Sposta giù ${c.name}`} disabled={i === list.length - 1} onClick={() => act(() => api(`/api/admin/categories/${c.id}/move`, { body: { dir: "down" } }))} className="rounded-lg p-1.5 text-brown disabled:opacity-25">
                  <ArrowDown className="h-5 w-5" />
                </button>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[16px] font-bold">{c.name}</p>
                <p className="text-[14px] text-brown/65">
                  {c.productCount} {c.productCount === 1 ? "prodotto" : "prodotti"}
                  {!c.visible && " · nascosta"}
                </p>
              </div>
              <Switch
                checked={c.visible}
                label={`${c.name}: visibile nel menu`}
                onChange={(v) => act(() => api(`/api/admin/categories/${c.id}`, { method: "PATCH", body: { visible: v } }))}
              />
              <button aria-label={`Modifica ${c.name}`} onClick={() => setEditing(c)} className="rounded-xl p-2.5 text-brown hover:bg-brown/10">
                <Pencil className="h-5 w-5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <CategorySheet
          cat={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onDelete={(c) => (setEditing(null), setToDelete(c))}
          onSaved={() => (setEditing(null), reload())}
        />
      )}
      {toDelete && (
        <Confirm
          title="Eliminare la categoria?"
          text={
            toDelete.productCount > 0
              ? `Verranno eliminati anche i ${toDelete.productCount} prodotti al suo interno. Se vuoi solo nasconderla, usa l'interruttore.`
              : `“${toDelete.name}” verrà eliminata.`
          }
          confirmLabel="Elimina"
          onCancel={() => setToDelete(null)}
          onConfirm={() => {
            const c = toDelete;
            setToDelete(null);
            act(() => api(`/api/admin/categories/${c.id}`, { method: "DELETE" }), "Categoria eliminata");
          }}
        />
      )}
    </div>
  );
}

function CategorySheet({ cat, onClose, onSaved, onDelete }: { cat: AdminCategory | null; onClose: () => void; onSaved: () => void; onDelete: (c: AdminCategory) => void }) {
  const toast = useToast();
  const [name, setName] = useState(cat?.name ?? "");
  const [note, setNote] = useState(cat?.note ?? "");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function save() {
    if (!name.trim()) return setErr("Inserisci il nome della categoria");
    setBusy(true);
    try {
      if (cat) await api(`/api/admin/categories/${cat.id}`, { method: "PATCH", body: { name, note } });
      else await api("/api/admin/categories", { body: { name, note, visible: true } });
      toast(cat ? "Modifiche salvate" : "Categoria creata");
      onSaved();
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <Sheet
      title={cat ? "Modifica categoria" : "Nuova categoria"}
      onClose={onClose}
      footer={
        <div className="space-y-2">
          {err && <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-[15px] font-bold text-red-700">{err}</p>}
          <button className="btn btn-primary w-full" onClick={save} disabled={busy}>{busy ? "Salvataggio…" : "Salva"}</button>
        </div>
      }
    >
      <div className="space-y-5 pt-1">
        <div>
          <label className="label" htmlFor="c-name">Nome</label>
          <input id="c-name" className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoFocus />
        </div>
        <div>
          <label className="label" htmlFor="c-note">Nota sotto il titolo (facoltativa)</label>
          <input id="c-note" className="field" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Es. Tutti i giorni dalle 18" />
        </div>
        {cat && (
          <button className="btn btn-danger w-full" onClick={() => onDelete(cat)}>
            <Trash2 className="h-5 w-5" aria-hidden /> Elimina categoria
          </button>
        )}
      </div>
    </Sheet>
  );
}
