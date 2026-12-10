import { useState } from "react";
import { api } from "../lib/api";

export default function Login({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await api("/api/auth/login", { body: { email, password } });
      onDone();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-sm flex-col justify-center px-6 py-10">
      <img src="/logo-marrone.png" alt="Centro Storico" className="mx-auto w-44" />
      <h1 className="mt-4 text-center font-display text-3xl font-bold">Gestione menu</h1>
      <p className="mt-1 text-center text-[15px] text-brown/70">Accedi per modificare prodotti, prezzi e foto.</p>
      <form onSubmit={submit} className="mt-7 space-y-4">
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" className="field" type="email" autoComplete="username" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div>
          <label htmlFor="pw" className="label">Password</label>
          <input id="pw" className="field" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        {err && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-[15px] font-bold text-red-700">{err}</p>}
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Accesso in corso…" : "Accedi"}</button>
      </form>
      <a href="/" className="mt-6 text-center text-[15px] font-bold text-brown-coffee underline-offset-2 hover:underline">Vai al menu</a>
    </div>
  );
}
