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

export async function runOperation(operation: () => Promise<Response>) {
  try {
    return await operation();
  } catch (error) {
    const cause = error instanceof Error ? error.cause ?? error : error;
    const code = (cause as {code?: string} | null)?.code;
    if (code === "23505" || code === "23503" || code === "40001" || code === "40P01")
      return Response.json({error:"Record changed or already exists. Refresh and try again."},{status:409});
    console.error("MECHNOW operation failed", {code});
    return Response.json({error:"Could not complete the request. Refresh before retrying."},{status:500});
  }
}
