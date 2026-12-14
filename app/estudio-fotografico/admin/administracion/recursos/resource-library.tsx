"use client";

import { useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { matchesResource, resourceBucket, resourceCategories, resourceFileLimit, resourceFileTypes, resourceLink, type StudioResource, type ResourceCategory } from "@/components/aym-studio/resources";

const ctl = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm";
const primary = "rounded-lg bg-teal-800 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50";
const fields = ["id","title","category","body","source_url","file_path","file_name","favorite","updated_at"].join(",");
const blank = { title:"", category:"flyers" as ResourceCategory, body:"", url:"", favorite:false };
type Notice = { text: string; error?: boolean };

export function ResourceLibrary({ initial }: { initial: StudioResource[] }) {
  const [items, setItems] = useState(initial);
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [favorites, setFavorites] = useState(false);
  const [draft, setDraft] = useState<typeof blank | null>(null);
  const [editing, setEditing] = useState<StudioResource | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const visible = useMemo(() => items.filter(i => matchesResource(i,category,search,favorites))
    .sort((a,b) => Number(b.favorite)-Number(a.favorite) || b.updated_at.localeCompare(a.updated_at)), [items,category,search,favorites]);

  function open(row: StudioResource | null) {
    setEditing(row); setFile(null); setNotice(null);
    setDraft(row ? { title:row.title, category:row.category, body:row.body, url:row.source_url ?? "", favorite:row.favorite }
      : { ...blank, category: category && Object.hasOwn(resourceCategories, category) ? category as ResourceCategory : "flyers" });
  }
  function change<K extends keyof typeof blank>(key: K, value: (typeof blank)[K]) {
    setDraft(old => old ? { ...old, [key]: value } : old);
  }
  async function save() {
    if (!draft || saving.current) return;
    const url = resourceLink(draft.url), title = draft.title.trim(), body = draft.body.trim();
    if (!title || url === undefined || (!body && !url && !file && !editing?.file_path)) {
      setNotice({text:"Ingresá un título y agregá texto, un enlace HTTPS o un archivo.",error:true}); return;
    }
    const ext = file && resourceFileTypes[file.type as keyof typeof resourceFileTypes];
    if (file && (!ext || !file.size || file.size > resourceFileLimit)) {
      setNotice({text:"Elegí un PDF, JPG, PNG o WebP de hasta 10 MB.",error:true}); return;
    }
    saving.current=true; setBusy(true); setNotice(null);
    const supabase=createClient(), storage=supabase.storage.from(resourceBucket);
    let uploaded: string | null = null;
    try {
      if (file && ext) {
        const path = crypto.randomUUID() + "." + ext;
        const {error} = await storage.upload(path,file,{contentType:file.type,upsert:false});
        if (error) { setNotice({text:"No se pudo subir el archivo. Volvé a intentar.",error:true}); return; }
        uploaded = path;
      }
      const row = {title, category:draft.category, body, source_url:url, favorite:draft.favorite,
        file_path:uploaded ?? editing?.file_path ?? null,
        file_name:uploaded && file ? file.name.slice(0,180) : editing?.file_name ?? null, updated_at:new Date().toISOString()};
      const base=supabase.from("aym_studio_resources");
      const {data,error}=await (editing ? base.update(row).eq("id",editing.id) : base.insert(row)).select(fields).single();
      if (error || !data) {
        if (uploaded) await storage.remove([uploaded]);
        setNotice({text:error?.code==="23505" ? "Ese nombre o enlace ya está guardado en la biblioteca." : "No se pudo guardar el recurso.",error:true}); return;
      }
      const saved=data as unknown as StudioResource;
      setItems(old=>[saved,...old.filter(x=>x.id!==saved.id)]);
      if (uploaded && editing?.file_path) await storage.remove([editing.file_path]);
      setDraft(null); setEditing(null); setNotice({text:"Recurso guardado."});
    } catch { setNotice({text:"Se interrumpió el guardado. Verificá la lista antes de volver a intentar.",error:true}); }
    finally { saving.current=false; setBusy(false); }
  }
  async function favorite(row: StudioResource) {
    const {data,error}=await createClient().from("aym_studio_resources").update({favorite:!row.favorite}).eq("id",row.id).select(fields).single();
    if (error || !data) { setNotice({text:"No se pudo cambiar el favorito.",error:true}); return; }
    setItems(old=>old.map(i=>i.id===row.id ? data as unknown as StudioResource : i));
  }
  async function download(row: StudioResource) {
    if (!row.file_path) return;
    const { data, error } = await createClient().storage.from(resourceBucket).download(row.file_path);
    if (error || !data) {setNotice({text:"No se pudo descargar el archivo.",error:true});return;}
    const url=URL.createObjectURL(data), link=document.createElement("a");
    link.href=url; link.download=row.file_name ?? row.title; link.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function copy(body: string) {
    try { await navigator.clipboard.writeText(body); setNotice({text:"Texto copiado."}); }
    catch { setNotice({text:"No se pudo copiar. Podés seleccionar el texto del recurso.",error:true}); }
  }

  return <div className="space-y-3">
    <div className="flex flex-wrap gap-2">
      <select aria-label="Categoría" value={category} onChange={e=>setCategory(e.target.value)} className={ctl}>
        <option value="">Todas las categorías</option>{Object.entries(resourceCategories).map(([key,label])=><option key={key} value={key}>{label}</option>)}
      </select>
      <input aria-label="Buscar recursos" type="search" className={ctl+" min-w-40 flex-1"} placeholder="Buscar por título o texto…" value={search} onChange={e=>setSearch(e.target.value)} />
      <button type="button" className={ctl} aria-pressed={favorites} onClick={()=>setFavorites(!favorites)}>{favorites?"Favoritos ✓":"Favoritos"}</button>
      <button type="button" className={primary} onClick={()=>open(null)} disabled={busy}>Agregar recurso</button>
    </div>
    {notice ? <p className={notice.error?"text-sm text-red-800":"text-sm text-teal-800"} role={notice.error?"alert":"status"}>{notice.text}</p> : null}
    {draft ? <form className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2" onSubmit={e=>{e.preventDefault();void save();}}>
      <h2 className="font-bold sm:col-span-2">{editing?"Editar recurso":"Nuevo recurso"}</h2>
      <label className="grid gap-1 text-sm">Título<input className={ctl} required maxLength={120} value={draft.title} onChange={e=>change("title",e.target.value)} /></label>
      <label className="grid gap-1 text-sm">Categoría<select className={ctl} value={draft.category} onChange={e=>change("category",e.target.value as ResourceCategory)}>{Object.entries(resourceCategories).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
      <label className="grid gap-1 text-sm sm:col-span-2">Texto para reutilizar<textarea className={ctl} rows={3} maxLength={12000} value={draft.body} onChange={e=>change("body",e.target.value)} /></label>
      <label className="grid gap-1 text-sm">Enlace de Canva, Drive u otro origen<input className={ctl} type="url" maxLength={1500} value={draft.url} onChange={e=>change("url",e.target.value)} /></label>
      <label className="grid gap-1 text-sm">{editing?.file_name?"Reemplazar archivo (opcional)":"Adjuntar imagen o PDF"}<input key={editing?.id??"new"} className={ctl} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={e=>setFile(e.target.files?.[0]??null)} /></label>
      <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
        <label className="mr-auto text-sm"><input type="checkbox" checked={draft.favorite} onChange={e=>change("favorite",e.target.checked)} /> Marcar como favorito</label>
        <button type="button" className={ctl} disabled={busy} onClick={()=>setDraft(null)}>Cancelar</button><button className={primary} disabled={busy}>{busy?"Guardando…":"Guardar"}</button>
      </div>
    </form> : null}
    {visible.length ? <ul className="grid gap-2 lg:grid-cols-2">{visible.map(row=><li key={row.id} className="min-w-0 rounded-xl border border-slate-200 bg-white p-3">
      <p className="text-xs font-semibold text-teal-800">{resourceCategories[row.category]}</p><h2 className="break-words font-bold">{row.title}</h2>
      {row.body ? <details className="mt-1 text-sm"><summary className="cursor-pointer text-slate-700">Ver texto</summary><p className="mt-2 whitespace-pre-wrap break-words">{row.body}</p></details> : null}
      <div className="mt-2 flex flex-wrap gap-2">
        {row.source_url && resourceLink(row.source_url) ? <a className={ctl} href={row.source_url} target="_blank" rel="noopener noreferrer">Abrir original</a> : null}
        {row.file_path ? <button type="button" className={ctl} onClick={()=>void download(row)}>Descargar</button> : null}
        {row.body ? <button type="button" className={ctl} onClick={()=>void copy(row.body)}>Copiar texto</button> : null}
        <button type="button" className={ctl} aria-pressed={row.favorite} onClick={()=>void favorite(row)}>{row.favorite?"Quitar favorito":"Marcar favorito"}</button>
        <button type="button" className={ctl} disabled={busy} onClick={()=>open(row)}>Editar</button>
      </div>
    </li>)}</ul> : <p className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">No hay recursos {items.length?"que coincidan con el filtro.":"guardados todavía."}</p>}
  </div>;
}
