// Keep custom event details; normalize only known redundant photography labels.
export function cleanServiceDescription(value: string): string {
  return value
    .replace(/^\s*fotograf[ií]a(?:\s*[-–—:]\s*|\s+)servicio de cobertura fotogr[aá]fica\b/i, "Cobertura fotográfica")
    .replace(/^\s*servicio de cobertura fotogr[aá]fica\b/i, "Cobertura fotográfica")
    .replace(/^\s*servicio de fotograf[ií]a\b/i, "Fotografía")
    .replace(/^\s*fotograf[ií]a(?:\s*[-–—:]\s*|\s+)fotograf[ií]a(?=\s|$|[.,:;])/i, "Fotografía")
    .trim();
}
