import { contact, findGalleries, gallery, heading, introduction, topLinks, type Gallery } from "./portfolio";
import styles from "./studio.module.css";
import { StudioClock } from "./studio-clock";

function GalleryCard({ item }: { item: Gallery }) {
  return <article className={styles.card}>
    <a className={styles.photo} href={item.href} aria-label={item.title}>
      <img src={"/aym-estudio/" + item.id + ".webp"} alt={item.alt} width={item.width} height={item.height} loading={item.id === "quince" ? "eager" : "lazy"} />
    </a>
    <a className={styles.button} href={item.href}>{item.title}</a>
  </article>;
}

export function AymStudio({ query = "", home }: { query?: string; home: string }) {
  const [inicio, historia, disenos, cursos, contacto] = topLinks;
  const result = findGalleries(query);
  return <div className={styles.studio}>
    <a href="#estudio-principal" className={styles.skip}>Ir al contenido</a>
    <header className={styles.bar}>
      <a className={styles.brand} href={inicio.href}>
        <img src="/aym-estudio/logo.webp" width="88" height="56" alt="" />
        <span>A&amp;M Producciones</span>
      </a>
      <nav aria-label="Navegación del estudio" className={styles.nav}>
        <a href={inicio.href}>{inicio.label}</a>
        <details><summary aria-current="page">Menú</summary>
          <div className={styles.dropdown}>
            <a href={home}>Estudio Fotografico</a>
            {gallery.map((item) => <a key={item.id} href={item.href}>{item.title}</a>)}
          </div>
        </details>
        <a href={historia.href}>{historia.label}</a>
        <a href={disenos.href}>{disenos.label}</a>
        <details><summary>{cursos.label}</summary>
          <div className={styles.dropdown}>
            <a href={cursos.href}>Ver cursos</a>
            <a href="https://sites.google.com/view/sototechsolutions/inicio">Sototech Solutions</a>
            <a href="https://sites.google.com/view/learnenglishwithadrian/inicio">Aprende Ingles Con Adrian</a>
          </div>
        </details>
        <a href={contacto.href}>{contacto.label}</a>
      </nav>
      <details className={styles.search}>
        <summary aria-label="Buscar en el portafolio" title="Buscar">
          <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>
        </summary>
        <form action={home} className={styles.dropdown} role="search">
          <label htmlFor="aym-buscar">Buscar en el portafolio</label>
          <input id="aym-buscar" name="q" type="search" maxLength={100} defaultValue={query} placeholder="Bodas, sesiones…" />
          <button type="submit">Buscar</button>
        </form>
      </details>
    </header>
    <main id="estudio-principal">
      <section className={styles.hero}><div><h1>{heading}</h1><div className={styles.clock}><StudioClock /></div></div></section>
      <section className={styles.intro}><h2>{introduction}</h2></section>
      <div className={styles.work}>
        {query ? <>
          <p className={styles.results} role="status">{result.length ? result.length + (result.length === 1 ? " resultado" : " resultados") : "No hay resultados"} para “{query}”. <a href={home}>Limpiar búsqueda</a></p>
          <section className={styles.firstRow} aria-label="Resultados del portafolio">
            {result.map((item) => <GalleryCard key={item.id} item={item} />)}
          </section>
        </> : <>
          <section className={styles.firstRow} aria-label="Eventos">
            {gallery.slice(0, 3).map((item) => <GalleryCard key={item.id} item={item} />)}
          </section>
          <section className={styles.secondRow} aria-label="Sesiones y baby showers">
            {gallery.slice(3).map((item) => <GalleryCard key={item.id} item={item} />)}
          </section>
        </>}
      </div>
    </main>
    <footer className={styles.footer}>AYM Estudio Fotografico - Telefono {contact.phone}- <a href={"mailto:" + contact.email}>{contact.email}</a> <span aria-hidden="true"> · </span> <a href="/estudio-fotografico/admin">Acceso privado</a></footer>
  </div>;
}
