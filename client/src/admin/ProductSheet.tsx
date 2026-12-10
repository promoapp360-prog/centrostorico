import { useRef, useState } from "react";
import { Camera, ImageOff, Trash2 } from "lucide-react";
import { api } from "../lib/api";
import { centsToInput, parsePrice } from "../lib/format";
import { prepareImage } from "../lib/image";
import { TAGS, type AdminCategory, type AdminProduct, type TagKey } from "../../../shared/schema";
import { Confirm, Sheet, Switch, useToast } from "./ui";

type Props = {
  product: AdminProduct | null;
  categories: AdminCategory[];
  defaultCategoryId: number | null;
  onClose: () => void;
  onChanged: () => void;
};

export default function ProductSheet({ product, categories, defaultCategoryId, onClose, onChanged }: Props) {
  const toast = useToast();
  const isNew = !product;
  const [name, setName] = useState(product?.name ?? "");
  const [price, setPrice] = useState(centsToInput(product?.priceCents ?? null));
  const [categoryId, setCategoryId] = useState<number | "">(product?.categoryId ?? defaultCategoryId ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [tags, setTags] = useState<TagKey[]>(product?.tags ?? []);
  const [available, setAvailable] = useState(product?.available ?? true);
  const [visible, setVisible] = useState(product?.visible ?? true);
  const [pending, setPending] = useState<{ full: string; thumb: string } | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [busy, setBusy] = useState(false);
  const [askDelete, setAskDelete] = useState(false);
  const [err, setErr] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const preview = pending?.thumb ?? (!removeImage && product?.hasImage ? `/api/images/${product.id}?v=${product.imageVersion}&size=thumb` : null);

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      setPending(await prepareImage(f));
      setRemoveImage(false);
    } catch (er) {
      toast((er as Error).message, "err");
    }
  }

  async function save() {
    setErr("");
    if (!name.trim()) return setErr("Inserisci il nome del prodotto");
    if (categoryId === "") return setErr("Scegli una categoria");
    const cents = parsePrice(price);
    if (cents === "invalid") return setErr("Il prezzo non è valido. Esempio: 1,20");
    setBusy(true);
    try {
      const body = { name, description, priceCents: cents, categoryId, available, visible, tags };
      const saved = isNew
        ? await api<AdminProduct>("/api/admin/products", { body })
        : await api<AdminProduct>(`/api/admin/products/${product.id}`, { method: "PATCH", body });
      try {
        if (pending) await api(`/api/admin/products/${saved.id}/image`, { method: "PUT", body: pending });
        else if (removeImage && product?.hasImage) await api(`/api/admin/products/${saved.id}/image`, { method: "DELETE" });
      } catch (e) {
        toast(`Prodotto salvato, ma la foto no: ${(e as Error).message}`, "err");
        return onChanged();
      }
      toast(isNew ? "Prodotto aggiunto" : "Modifiche salvate");
      onChanged();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await api(`/api/admin/products/${product!.id}`, { method: "DELETE" });
      toast("Prodotto eliminato");
      onChanged();
    } catch (e) {
      toast((e as Error).message, "err");
      setBusy(false);
      setAskDelete(false);
    }
  }

  return (
    <>
      <Sheet
        title={isNew ? "Nuovo prodotto" : "Modifica prodotto"}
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
            <label className="label" htmlFor="p-name">Nome</label>
            <input id="p-name" className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} autoFocus={isNew} autoComplete="off" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="p-price">Prezzo (€)</label>
              <input id="p-price" className="field" inputMode="decimal" placeholder="1,20" value={price} onChange={(e) => setPrice(e.target.value)} autoFocus={!isNew} onFocus={(e) => !isNew && e.target.select()} />
            </div>
            <div>
              <label className="label" htmlFor="p-cat">Categoria</label>
              <select id="p-cat" className="field" value={categoryId} onChange={(e) => setCategoryId(Number(e.target.value))}>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <span className="label">Foto</span>
            <div className="flex items-center gap-4">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-sage-soft text-sage-deep">
                {preview ? <img src={preview} alt="Anteprima della foto" className="h-full w-full object-cover" /> : <ImageOff className="h-7 w-7" aria-hidden />}
              </div>
              <div className="flex flex-col gap-2">
                <button type="button" className="btn btn-soft !min-h-[44px]" onClick={() => fileRef.current?.click()}>
                  <Camera className="h-5 w-5" aria-hidden /> {preview ? "Cambia foto" : "Aggiungi foto"}
                </button>
                {preview && (
                  <button type="button" className="text-left text-[14px] font-bold text-red-700 underline-offset-2 hover:underline" onClick={() => (setPending(null), setRemoveImage(true))}>
                    Rimuovi foto
                  </button>
                )}
              </div>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={pick} />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="p-desc">Descrizione (facoltativa)</label>
            <textarea id="p-desc" className="field min-h-[84px] resize-none" maxLength={400} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>

          <div>
            <span className="label">Etichette</span>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(TAGS) as TagKey[]).map((t) => {
                const on = tags.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setTags((x) => (on ? x.filter((k) => k !== t) : [...x, t]))}
                    className={`rounded-full px-3.5 py-2 text-[14px] font-bold transition ${on ? "bg-sage-deep text-white" : "bg-white text-brown ring-1 ring-brown/15"}`}
                  >
                    {TAGS[t]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="card divide-y divide-brown/10">
            <Row title="Disponibile" text={available ? "Si può ordinare" : "Mostrato come esaurito"}>
              <Switch checked={available} onChange={setAvailable} label="Disponibile" />
            </Row>
            <Row title="Visibile nel menu" text={visible ? "I clienti lo vedono" : "Nascosto ai clienti"}>
              <Switch checked={visible} onChange={setVisible} label="Visibile nel menu" />
            </Row>
          </div>

          {!isNew && (
            <button type="button" className="btn btn-danger w-full" onClick={() => setAskDelete(true)}>
              <Trash2 className="h-5 w-5" aria-hidden /> Elimina prodotto
            </button>
          )}
        </div>
      </Sheet>
      {askDelete && (
        <Confirm
          title="Eliminare il prodotto?"
          text={`“${product!.name}” sparirà dal menu. Se vuoi solo toglierlo per un po', usa “Disponibile” o “Visibile nel menu”.`}
          confirmLabel="Elimina"
          onCancel={() => setAskDelete(false)}
          onConfirm={remove}
        />
      )}
    </>
  );
}

function Row({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3.5">
      <div>
        <p className="text-[16px] font-bold">{title}</p>
        <p className="text-[14px] text-brown/65">{text}</p>
      </div>
      {children}
    </div>
  );
}
