export function slugify(s: string): string {
  return (
    s
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "item"
  );
}

/** Only allow our own uploaded images (/img/<id>) and http(s) URLs. Returns null if unsafe/empty. */
export function safeImageUrl(input: string | null | undefined): string | null | undefined {
  const t = (input ?? "").trim();
  if (!t) return null;
  if (/^\/img\/\d+$/.test(t)) return t;
  try {
    const u = new URL(t);
    if (u.protocol !== "https:" && u.protocol !== "http:") return undefined;
    if (t.length > 1000) return undefined;
    return u.toString();
  } catch {
    return undefined; // invalid
  }
}
