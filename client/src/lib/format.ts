/** Formato italiano: € 1,20 */
export function formatEuro(cents: number | null | undefined): string {
  if (cents == null) return "";
  const v = (cents / 100).toFixed(2).replace(".", ",");
  return `€ ${v}`;
}

/** Converte "1,20" / "1.2" / "2" in centesimi. Stringa vuota = null. */
export function parsePrice(input: string): number | null | "invalid" {
  const t = input.trim().replace("€", "").replace(/\s/g, "").replace(",", ".");
  if (t === "") return null;
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(t)) return "invalid";
  return Math.round(parseFloat(t) * 100);
}

export const centsToInput = (c: number | null) => (c == null ? "" : (c / 100).toFixed(2).replace(".", ","));

export function mapsUrl(address: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}
export function instagramUrl(v: string) {
  const t = v.trim();
  if (/^https?:\/\//i.test(t)) return t;
  return `https://instagram.com/${t.replace(/^@/, "")}`;
}
export const digits = (v: string) => v.replace(/[^\d+]/g, "");
