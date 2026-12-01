"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { compressBrandImage } from "@/lib/media/compress-brand-image";

export function CompanyLogoField({ organizationId, initialLogo, canEdit }: { organizationId: string; initialLogo: string; canEdit: boolean }) {
  const [url, setUrl] = useState(initialLogo);
  const [status, setStatus] = useState<"empty"|"checking"|"valid"|"invalid">(initialLogo ? "checking" : "empty");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const field = input.current;
    if (!field) return;
    if (busy) { field.setCustomValidity("Esperá a que termine la carga."); return; }
    const value = url.trim();
    if (!value) { setStatus("empty"); field.setCustomValidity(""); return; }
    setStatus("checking");
    field.setCustomValidity("Esperá la verificación de la imagen.");
    let active = true;
    const image = new Image();
    image.crossOrigin = "anonymous";
    const finish = (ok: boolean) => {
      if (!active) return;
      setStatus(ok ? "valid" : "invalid");
      field.setCustomValidity(ok ? "" : "El enlace no permite cargar o exportar la imagen. Subí un archivo o usá otro enlace.");
    };
    image.onload = () => finish(image.naturalWidth > 0);
    image.onerror = () => finish(false);
    const timeout = window.setTimeout(() => finish(false), 10000);
    try {
      const parsed = new URL(value, window.location.origin);
      if (parsed.protocol !== "https:" && parsed.origin !== window.location.origin) { finish(false); }
      else if (parsed.username || parsed.password) { finish(false); }
      else image.src = parsed.href;
    } catch { finish(false); }
    return () => { active = false; window.clearTimeout(timeout); image.onload = null; image.onerror = null; };
  }, [url, busy]);

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || busy || !canEdit) return;
    input.current?.setCustomValidity("Esperá a que termine la carga.");
    setBusy(true); setNotice("");
    try {
      if (!file.type.startsWith("image/") || file.size > 25 * 1024 * 1024) throw Error("Elegí una imagen válida de hasta 25 MB.");
      const image = await compressBrandImage(file);
      const db = createClient();
      const path = organizationId + "/empresa/logo.webp";
      const { error } = await db.storage.from("liago-store-media").upload(path, image, { contentType: "image/webp", cacheControl: "60", upsert: true });
      if (error) throw Error("No se pudo subir el logotipo: " + error.message);
      const { data } = db.storage.from("liago-store-media").getPublicUrl(path);
      setUrl(data.publicUrl + "?v=" + Date.now());
      setNotice("Imagen optimizada y cargada. Guardá los datos para usarla en tus documentos.");
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : "No se pudo cargar el logotipo.");
    } finally { setBusy(false); }
  }
  return <div className="space-y-3 sm:col-span-2">
    <span className="block text-sm font-semibold">Logotipo de la empresa</span>
    <div className="flex min-h-24 items-center justify-center rounded-xl border bg-slate-50 p-3">
      {status === "valid" ? <img crossOrigin="anonymous" src={url.trim()} alt="Vista previa del logotipo" className="max-h-24 max-w-full object-contain"/> :
        <span className="text-sm text-slate-500">{status === "checking" ? "Verificando imagen…" : status === "invalid" ? "No se pudo cargar la imagen." : "Sin logotipo personalizado"}</span>}
    </div>
    {canEdit && <label className="liago-btn-secondary inline-flex cursor-pointer">
      {busy ? "Subiendo imagen…" : "Subir imagen desde el dispositivo"}
      <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" disabled={busy} onChange={upload} className="sr-only"/>
    </label>}
    <label className="block text-sm">O pegar un enlace directo a una imagen
      <input ref={input} className="liago-input mt-1" name="logo_url" type="text" value={url} onChange={e => { e.target.setCustomValidity(e.target.value.trim() ? "Esperá la verificación de la imagen." : ""); setUrl(e.target.value); }} placeholder="https://…/logo.png" maxLength={2048} disabled={!canEdit}/>
    </label>
    {canEdit && url && <button type="button" className="text-sm text-blue-700 underline" onClick={() => { setUrl(""); setNotice(""); }} disabled={busy}>Quitar logotipo personalizado</button>}
    {status === "invalid" && <p role="alert" className="text-xs text-red-700">El enlace no devuelve una imagen pública exportable. Subí el archivo directamente.</p>}
    {notice && <p role="status" className="text-xs text-slate-700">{notice}</p>}
    <p className="text-xs text-slate-500">Se optimiza a WebP (hasta 245 KB), sin crear almacenamiento adicional.</p>
  </div>;
}
