import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { Coffee, ExternalLink, LayoutList, LogOut, QrCode, Settings as Cog } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { ToastProvider } from "./ui";
import Login from "./Login";
import Products from "./Products";
import Categories from "./Categories";
import QrPage from "./QrPage";
import PrintQr from "./PrintQr";
import SettingsPage from "./Settings";

export type Me = { email: string; publicUrl: string };

const TABS = [
  { path: "/admin/prodotti", label: "Prodotti", Icon: Coffee },
  { path: "/admin/categorie", label: "Categorie", Icon: LayoutList },
  { path: "/admin/qr", label: "QR", Icon: QrCode },
  { path: "/admin/impostazioni", label: "Impostazioni", Icon: Cog },
];

export default function AdminApp() {
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [loc, navigate] = useLocation();

  const check = useCallback(async () => {
    try {
      setMe(await api<Me>("/api/auth/me"));
    } catch (e) {
      if (e instanceof ApiError && e.status !== 401) console.error(e);
      setMe(null);
    }
  }, []);
  useEffect(() => {
    check();
  }, [check]);

  useEffect(() => {
    document.title = "Gestione menu | Centro Storico";
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex,nofollow";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  useEffect(() => {
    if (me && (loc === "/admin" || loc === "/admin/")) navigate("/admin/prodotti", { replace: true });
  }, [me, loc, navigate]);

  if (me === undefined) return <div className="flex min-h-[100dvh] items-center justify-center"><img src="/logo-marrone.png" alt="" className="w-32 animate-pulse" /></div>;
  if (me === null) return <ToastProvider><Login onDone={check} /></ToastProvider>;

  async function logout() {
    await api("/api/auth/logout", { method: "POST", body: {} }).catch(() => {});
    setMe(null);
    navigate("/admin");
  }

  if (loc.startsWith("/admin/stampa-qr")) return <PrintQr me={me} />;

  const page = loc.startsWith("/admin/categorie") ? <Categories /> : loc.startsWith("/admin/qr") ? <QrPage me={me} /> : loc.startsWith("/admin/impostazioni") ? <SettingsPage /> : <Products />;

  return (
    <ToastProvider>
      <div className="mx-auto min-h-[100dvh] max-w-2xl pb-28">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-brown/10 bg-cream/95 px-4 py-3 backdrop-blur">
          <img src="/mark-marrone.png" alt="" width={46} height={40} className="h-10 w-auto" />
          <div className="min-w-0 flex-1">
            <p className="font-display text-xl font-bold leading-none">Centro Storico</p>
            <p className="mt-0.5 truncate text-[12px] font-bold uppercase tracking-widest text-brown-soft">Gestione menu</p>
          </div>
          <a href="/" target="_blank" rel="noopener noreferrer" className="btn btn-soft !min-h-[42px] !px-3.5 !text-[14px]">
            <ExternalLink className="h-4 w-4" aria-hidden /> Menu
          </a>
          <button onClick={logout} aria-label="Esci" className="rounded-xl p-2.5 text-brown-soft hover:bg-brown/10">
            <LogOut className="h-5 w-5" />
          </button>
        </header>
        <main className="px-4 pt-4">{page}</main>
      </div>
      <nav aria-label="Sezioni" className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-brown/10 bg-cream-soft/95 backdrop-blur">
        <ul className="mx-auto grid max-w-2xl grid-cols-4">
          {TABS.map(({ path, label, Icon }) => {
            const on = loc.startsWith(path) || (path === "/admin/prodotti" && (loc === "/admin" || loc === "/admin/"));
            return (
              <li key={path}>
                <Link href={path} aria-current={on ? "page" : undefined} className={`flex min-h-[64px] flex-col items-center justify-center gap-1 text-[12px] font-bold ${on ? "text-brown" : "text-brown/70"}`}>
                  <span className={`flex h-7 w-14 items-center justify-center rounded-full transition ${on ? "bg-sage" : ""}`}>
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </ToastProvider>
  );
}
