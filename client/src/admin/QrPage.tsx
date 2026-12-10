import { useState } from "react";
import { Link } from "wouter";
import { Check, Copy, Download, Printer } from "lucide-react";
import type { Me } from "./AdminApp";
import { useToast } from "./ui";

export default function QrPage({ me }: { me: Me }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const url = me.publicUrl + "/";

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast("Non riesco a copiare: selezionalo a mano", "err");
    }
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-bold">QR del menu</h1>
      <p className="text-[14px] text-brown/65">Stampalo e mettilo sui tavoli e al bancone. Il QR non cambia mai: aggiorni il menu da qui e si aggiorna da solo.</p>

      <div className="card mt-4 p-5 text-center">
        <img src="/api/admin/qr" alt="QR code del menu" width={240} height={240} className="mx-auto h-60 w-60 rounded-xl border border-brown/10" />
        <p className="mt-3 break-all text-[14px] font-bold text-brown/70">{url}</p>
        <button onClick={copy} className="btn btn-soft mt-3 !min-h-[42px] !text-[14px]">
          {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />} {copied ? "Copiato" : "Copia il link"}
        </button>
      </div>

      <div className="mt-4 grid gap-3">
        <Link href="/admin/stampa-qr" className="btn btn-primary">
          <Printer className="h-5 w-5" aria-hidden /> Stampa il cartoncino
        </Link>
        <div className="grid grid-cols-2 gap-3">
          <a className="btn btn-soft" href="/api/admin/qr?format=png&download=1"><Download className="h-5 w-5" aria-hidden /> PNG</a>
          <a className="btn btn-soft" href="/api/admin/qr?format=svg&download=1"><Download className="h-5 w-5" aria-hidden /> SVG</a>
        </div>
      </div>
      <p className="mt-4 text-[13px] text-brown/60">
        Il link punta a <strong>{me.publicUrl}</strong>. Se il locale avrà un indirizzo web definitivo, il QR va rigenerato e ristampato.
      </p>
    </div>
  );
}
