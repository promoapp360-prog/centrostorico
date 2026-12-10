import { useEffect, useState } from "react";
import { FileDown, KeyRound } from "lucide-react";
import { api } from "../lib/api";
import { useApi } from "../lib/useApi";
import type { SettingsMap } from "../../../shared/schema";
import { Spinner, useToast } from "./ui";

export default function SettingsPage() {
  const toast = useToast();
  const { data, loading } = useApi(() => api<SettingsMap>("/api/admin/settings"));
  const [f, setF] = useState<SettingsMap | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (data) setF(data);
  }, [data]);

  if (loading || !f) return <Spinner />;
  const set = (k: keyof SettingsMap) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      setF(await api<SettingsMap>("/api/admin/settings", { method: "PUT", body: f }));
      toast("Impostazioni salvate");
    } catch (er) {
      toast((er as Error).message, "err");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <form onSubmit={save} className="space-y-5">
        <div>
          <h1 className="font-display text-2xl font-bold">Informazioni del locale</h1>
          <p className="text-[14px] text-brown/65">Compaiono in fondo al menu. I campi vuoti non vengono mostrati.</p>
        </div>

        <div className="card border-sage-deep/40 bg-sage-soft p-4">
          <label className="label" htmlFor="s-notice">Avviso in evidenza</label>
          <textarea id="s-notice" className="field min-h-[72px] resize-none" maxLength={240} placeholder="Es. Domenica 25 dicembre siamo chiusi" value={f.notice} onChange={set("notice")} />
          <p className="mt-1.5 text-[13px] text-brown/65">Appare in alto nel menu. Lascialo vuoto per toglierlo.</p>
        </div>

        <Section title="Il locale">
          <Field id="s-name" label="Nome del locale" value={f.name} onChange={set("name")} />
          <Field id="s-tag" label="Frase sotto il logo" value={f.tagline} onChange={set("tagline")} />
          <Field id="s-addr" label="Indirizzo" value={f.address} onChange={set("address")} />
        </Section>

        <Section title="Orari e chiusure">
          <div>
            <label className="label" htmlFor="s-hours">Orari di apertura</label>
            <textarea id="s-hours" className="field min-h-[104px]" maxLength={400} placeholder={"Lun–Sab 6:00–21:00\nDomenica 7:00–14:00"} value={f.hours} onChange={set("hours")} />
            <p className="mt-1.5 text-[13px] text-brown/65">Una riga per ogni fascia.</p>
          </div>
          <div>
            <label className="label" htmlFor="s-closed">Giorni di chiusura</label>
            <textarea id="s-closed" className="field min-h-[80px]" maxLength={300} placeholder={"Chiuso il lunedì\n25 dicembre e 1 gennaio"} value={f.closed} onChange={set("closed")} />
            <p className="mt-1.5 text-[13px] text-brown/65">Giorni di riposo, ferie e festivi. Una riga per ogni voce.</p>
          </div>
        </Section>

        <Section title="Contatti">
          <Field id="s-phone" label="Telefono" value={f.phone} onChange={set("phone")} inputMode="tel" autoComplete="tel" placeholder="081 000 0000" />
          <Field id="s-wa" label="WhatsApp" value={f.whatsapp} onChange={set("whatsapp")} inputMode="tel" placeholder="+39 333 000 0000" />
          <Field id="s-ig" label="Instagram" value={f.instagram} onChange={set("instagram")} placeholder="@nomeprofilo" />
        </Section>

        <Section title="Informazioni">
          <div>
            <label className="label" htmlFor="s-info">Informazioni generiche</label>
            <textarea id="s-info" className="field min-h-[120px]" maxLength={600} placeholder={"Es. Pagamenti con carta accettati. Wi-Fi gratuito. Si accettano prenotazioni per gruppi."} value={f.info} onChange={set("info")} />
            <p className="mt-1.5 text-[13px] text-brown/65">Compaiono in fondo al menu, sotto gli orari.</p>
          </div>
        </Section>

        <div className="sticky bottom-3 z-10"><button className="btn btn-primary w-full shadow-lg" disabled={busy}>{busy ? "Salvataggio…" : "Salva impostazioni"}</button></div>
      </form>

      <section className="space-y-3">
        <h2 className="font-display text-2xl font-bold">Esporta</h2>
        <a className="btn btn-soft w-full" href="/api/admin/export.csv"><FileDown className="h-5 w-5" aria-hidden /> Scarica i prodotti (Excel/CSV)</a>
      </section>

      <PasswordForm />
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card space-y-4 p-4">
      <h2 className="font-display text-xl font-bold">{title}</h2>
      {children}
    </section>
  );
}

function Field({ id, label, ...rest }: { id: string; label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <input id={id} className="field" {...rest} />
    </div>
  );
}

function PasswordForm() {
  const toast = useToast();
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/api/admin/password", { body: { current: cur, next } });
      toast("Password cambiata");
      setCur("");
      setNext("");
    } catch (er) {
      toast((er as Error).message, "err");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <h2 className="font-display text-2xl font-bold">Cambia password</h2>
      <div>
        <label className="label" htmlFor="pw-cur">Password attuale</label>
        <input id="pw-cur" type="password" autoComplete="current-password" className="field" value={cur} onChange={(e) => setCur(e.target.value)} required />
      </div>
      <div>
        <label className="label" htmlFor="pw-new">Nuova password (almeno 5 caratteri)</label>
        <input id="pw-new" type="password" autoComplete="new-password" className="field" minLength={5} value={next} onChange={(e) => setNext(e.target.value)} required />
      </div>
      <button className="btn btn-soft w-full" disabled={busy}><KeyRound className="h-5 w-5" aria-hidden /> {busy ? "Salvataggio…" : "Cambia password"}</button>
    </form>
  );
}
