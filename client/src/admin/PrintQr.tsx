import { Link } from "wouter";
import { ArrowLeft, Printer } from "lucide-react";
import type { Me } from "./AdminApp";

// Cartoncino pronto da stampare (Ctrl/Cmd+P → "Salva come PDF" per ottenere il PDF).
export default function PrintQr({ me }: { me: Me }) {
  return (
    <div className="min-h-[100dvh] bg-cream-deep print:bg-white">
      <div className="no-print mx-auto flex max-w-xl items-center justify-between gap-3 px-4 py-4">
        <Link href="/admin/qr" className="btn btn-soft"><ArrowLeft className="h-5 w-5" aria-hidden /> Indietro</Link>
        <button className="btn btn-primary" onClick={() => window.print()}><Printer className="h-5 w-5" aria-hidden /> Stampa / PDF</button>
      </div>
      <div className="mx-auto max-w-xl px-4 pb-10 print:max-w-none print:p-0">
        <div className="mx-auto flex w-full max-w-[148mm] flex-col items-center gap-8 rounded-3xl border-2 border-brown/20 bg-cream px-8 py-10 text-center print:h-[210mm] print:w-[148mm] print:max-w-none print:justify-between print:gap-0 print:rounded-none print:border-0">
          <img src="/logo-marrone.png" alt="Centro Storico" className="w-40" />
          <div>
            <p className="pt-2 font-script text-5xl leading-[1.15] text-brown-coffee">Il nostro menu</p>
            <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.3em] text-brown-soft">Inquadra con la fotocamera</p>
          </div>
          <img src="/api/admin/qr" alt="QR code del menu" className="w-56 rounded-2xl bg-white p-3 ring-1 ring-brown/15" />
          <div>
            <p className="font-display text-lg font-semibold">Via Santa Maria 47, Quarto (NA)</p>
            <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.3em] text-brown-soft">Colazione • Caffè • Aperitivi</p>
          </div>
        </div>
      </div>
      <style>{`@page { size: A5 portrait; margin: 0 }`}</style>
    </div>
  );
}
