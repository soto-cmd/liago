export const resourceCategories = { flyers: "Flyers", avisos: "Avisos", condiciones: "Condiciones", politicas: "Políticas" } as const;
export type ResourceCategory = keyof typeof resourceCategories;
export type StudioResource = {
  id: string; title: string; category: ResourceCategory; body: string; source_url: string | null;
  file_path: string | null; file_name: string | null; favorite: boolean; updated_at: string;
};
export const resourceBucket = "aym-studio-resources";
export const resourceFileLimit = 10 * 1024 * 1024;
export const resourceFileTypes = { "application/pdf": "pdf", "image/png": "png", "image/webp": "webp", "image/jpeg": "jpg" } as const;
export function matchesResource(item: StudioResource, category: string, text: string, favorites: boolean) {
  const key = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("es").trim();
  return (!category || item.category === category) && (!favorites || item.favorite)
    && key([item.title, item.body, item.file_name ?? ""].join(" ")).includes(key(text));
}
export function resourceLink(raw: string) {
  const value = raw.trim();
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password && url.href.length <= 1500) return url.href;
  } catch {}
  return undefined;
}
