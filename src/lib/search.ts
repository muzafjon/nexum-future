export function idSearch(s: Record<string, unknown>): { id?: string } {
  const v = s["id"];
  return typeof v === "string" && v ? { id: v } : {};
}
