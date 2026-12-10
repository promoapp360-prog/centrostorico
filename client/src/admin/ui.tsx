import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, X } from "lucide-react";

/* ---------- Toast ---------- */
type Toast = { id: number; text: string; kind: "ok" | "err" };
const ToastCtx = createContext<(text: string, kind?: "ok" | "err") => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((text: string, kind: "ok" | "err" = "ok") => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x, { id, text, kind }]);
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), kind === "err" ? 5000 : 2600);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-3 z-[70] flex flex-col items-center gap-2 px-4" role="status" aria-live="polite">
        {items.map((t) => (
          <div
            key={t.id}
            className={`anim-sheet pointer-events-auto flex max-w-md items-center gap-2.5 rounded-xl px-4 py-3 text-[15px] font-bold shadow-lg ${
              t.kind === "ok" ? "bg-brown text-cream" : "bg-red-700 text-white"
            }`}
          >
            {t.kind === "ok" ? <CheckCircle2 className="h-5 w-5 shrink-0" /> : <AlertTriangle className="h-5 w-5 shrink-0" />}
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------- Pannello a scorrimento dal basso ---------- */
export function Sheet({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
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
    <div className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-brown/50 sm:items-center" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className="anim-sheet flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-3xl bg-cream-soft shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between px-5 pb-2 pt-4">
          <h2 className="font-display text-2xl font-bold">{title}</h2>
          <button onClick={onClose} aria-label="Chiudi" className="-mr-2 rounded-full p-2.5 text-brown-soft hover:bg-brown/10">
            <X className="h-6 w-6" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 pb-4">{children}</div>
        {footer && <div className="safe-bottom border-t border-brown/10 bg-cream-soft px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

/* ---------- Conferma ---------- */
export function Confirm({
  title, text, confirmLabel, onConfirm, onCancel,
}: { title: string; text: string; confirmLabel: string; onConfirm: () => void; onCancel: () => void }) {
  return (
    <div className="anim-fade fixed inset-0 z-[60] flex items-center justify-center bg-brown/60 p-5" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <div role="alertdialog" aria-modal="true" aria-label={title} className="anim-sheet w-full max-w-sm rounded-3xl bg-cream-soft p-6 shadow-2xl">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-700">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h3 className="font-display text-2xl font-bold">{title}</h3>
        <p className="mt-1.5 text-[15px] text-brown/80">{text}</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button className="btn btn-soft" onClick={onCancel}>Annulla</button>
          <button className="btn bg-red-700 text-white hover:bg-red-800" onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Interruttore ---------- */
export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
      className="flex h-11 w-[60px] shrink-0 items-center justify-center disabled:opacity-50"
    >
      <span className={`relative h-8 w-[54px] rounded-full transition-colors ${checked ? "bg-[#4a6856]" : "bg-brown/30"}`}>
        <span className={`absolute left-1 top-1 h-6 w-6 rounded-full bg-white shadow-[0_1px_3px_rgba(46,40,36,0.35)] transition-transform ${checked ? "translate-x-[22px]" : ""}`} />
      </span>
    </button>
  );
}

export function Spinner() {
  return <div className="mx-auto my-10 h-8 w-8 animate-spin rounded-full border-[3px] border-brown/15 border-t-brown" role="status" aria-label="Caricamento" />;
}

export function Empty({ title, text }: { title: string; text?: string }) {
  return (
    <div className="card px-6 py-10 text-center">
      <p className="font-display text-xl font-bold">{title}</p>
      {text && <p className="mt-1 text-[15px] text-brown/70">{text}</p>}
    </div>
  );
}
