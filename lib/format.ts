export const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

/** Local date as yyyy-mm-dd (never toISOString, which shifts to UTC). */
export function localISO(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function parseLocal(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export const shortDate = (iso: string) =>
  parseLocal(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export const monthName = (d = new Date()) => d.toLocaleDateString("en-IN", { month: "long" });

export const monthYear = (d = new Date()) => d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });

export function joinNames(names: string[]): string {
  if (names.length <= 1) return names.join("");
  return names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
}

export function waLink(text: string, phone = ""): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export function upiLink(vpa: string, name: string, amount: number): string {
  return `upi://pay?pa=${encodeURIComponent(vpa)}&pn=${encodeURIComponent(name)}&am=${Math.round(amount)}&cu=INR`;
}
