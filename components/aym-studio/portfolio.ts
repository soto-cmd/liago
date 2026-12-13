const origin = "https://sites.google.com/view/aymproducciones";
export const originalPortfolio = origin + "/men%C3%BA";
export const heading = "Estudio Fotografico";
export const introduction = "Sumérgete en nuestras historias. Hacé clic en cada imagen para vivir la experiencia.";
export const contact = { email: "email.adrian.soto@gmail.com", phone: "0976-828-608" };

export const gallery = [
  { id: "quince", title: "15 Años", alt: "Retrato de quince años al atardecer", href: originalPortfolio + "/sesi%C3%B3n-pre-15", width: 1000, height: 1445, tags: "quince quinceañera pre 15", },
  { id: "bodas", title: "Bodas", alt: "Novios en su boda", href: originalPortfolio + "/bodas", width: 1000, height: 1458, tags: "casamiento novios", },
  { id: "infantiles", title: "Infantiles", alt: "Vista aérea de juegos en un cumpleaños infantil", href: originalPortfolio + "/cumplea%C3%B1os-infantiles", width: 783, height: 1152, tags: "cumpleaños infantil niños", },
  { id: "sesiones", title: "Sesion de fotos", alt: "Retrato de una sesión de fotos al aire libre", href: originalPortfolio + "/sesiones", width: 1000, height: 1441, tags: "sesiones sesión retrato", },
  { id: "baby-showers", title: "Baby Showers", alt: "Detalle de una sesión de maternidad", href: originalPortfolio + "/baby-showers", width: 1000, height: 1138, tags: "maternidad embarazo", },
] as const;
export type Gallery = typeof gallery[number];

export const topLinks = [
  { label: "Inicio", href: origin + "/inicio" },
  { label: "Nuestra Historia", href: origin + "/nuestra-historia" },
  { label: "Diseños", href: origin + "/dise%C3%B1os" },
  { label: "Cursos", href: origin + "/cursos" },
  { label: "Contacto", href: origin + "/contacto" },
] as const;
const fold = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
export function findGalleries(query: string) {
  const terms = fold(query).split(/\s+/).filter(Boolean);
  return gallery.filter((item) => terms.every((term) => fold(item.title + " " + item.tags).includes(term)));
}
