export function bookingLabel(...parts: (string | null | undefined)[]) {
  return parts.flatMap(part => part?.split("·") ?? [])
    .map(part => part.trim())
    .filter(part => part && !/^(null|undefined)$/i.test(part))
    .join(" · ");
}
