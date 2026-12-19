export async function readForm(request: Request, multiple: string[] = [], uploads: string[] = []) {
  const form = await request.formData().catch(() => null);
  if (!form) return null;
  const seen = new Set<string>();
  for (const [key, value] of form) {
    if (seen.has(key) && !multiple.includes(key)) return null;
    seen.add(key);
    if (typeof value !== "string" ? !uploads.includes(key) : value.includes("\0")) return null;
  }
  return form;
}
