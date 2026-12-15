"use client";

import { useState } from "react";
import { ImageDown } from "lucide-react";

export function ExportJpgButton({ filename, targetId }: { filename: string; targetId: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function downloadJpg() {
    if (busy) return;
    const node = document.getElementById(targetId);
    if (!node) { setError(true); return; }
    setBusy(true);
    setError(false);
    try {
      // Dynamic import: no PDF/JPG renderer on the server or on ordinary page visits.
      const { toJpeg } = await import("html-to-image");
      // Lay out a separate, full-width document before measuring the capture.
      // Never resize the visible document or reuse its clipped viewport dimensions.
      const host = document.createElement("div");
      host.style.cssText = "position:fixed;left:-100000px;top:0;width:896px;pointer-events:none;";
      host.setAttribute("aria-hidden", "true");
      const capture = node.cloneNode(true) as HTMLElement;
      Object.assign(capture.style, {
        width: "896px",
        minWidth: "896px",
        maxWidth: "none",
        boxSizing: "border-box",
        margin: "0",
        overflow: "visible",
        height: "auto",
        maxHeight: "none",
      });
      host.appendChild(capture);
      document.body.appendChild(host);
      let dataUrl: string;
      try {
        await document.fonts.ready;
        await Promise.all(Array.from(capture.querySelectorAll("img")).map(
          (img) => img.decode().catch(() => undefined)
        ));
        // Expand horizontal scroll containers only in the export copy.
        const descendants = Array.from(capture.querySelectorAll<HTMLElement>("*"));
        for (const element of descendants) {
          const style = getComputedStyle(element);
          if (["auto", "scroll", "hidden"].includes(style.overflowX) &&
              element.scrollWidth > element.clientWidth + 1) {
            element.style.overflow = "visible";
          }
        }
        const width = Math.ceil(Math.max(capture.offsetWidth, capture.scrollWidth + capture.offsetWidth - capture.clientWidth));
        capture.style.width = width + "px";
        capture.style.minWidth = width + "px";
        host.style.width = width + "px";
        const height = Math.ceil(Math.max(capture.offsetHeight, capture.scrollHeight + capture.offsetHeight - capture.clientHeight));
        dataUrl = await toJpeg(capture, {
          width,
          height,
          quality: 0.94,
          pixelRatio: 2,
          backgroundColor: "#ffffff",
          cacheBust: false,
        });
      } finally {
        host.remove();
      }
      const anchor = document.createElement("a");
      anchor.href = dataUrl;
      anchor.download = filename.replace(/\.pdf$/i, ".jpg").replace(/[^a-zA-Z0-9._-]/g, "_");
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } catch (cause) {
      console.error("Document JPG export failed", cause);
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return <div className="inline-flex flex-col items-start gap-1 print:hidden">
    <button type="button" disabled={busy} onClick={downloadJpg}
      className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-white px-4 py-2 text-sm font-semibold text-blue-800 hover:bg-blue-50 disabled:opacity-60">
      <ImageDown className="h-4 w-4" /> {busy ? "Generando JPG..." : "Exportar JPG"}
    </button>
    {error ? <span role="alert" className="text-xs text-red-700">No se pudo generar el JPG. Probá con PDF.</span> : null}
  </div>;
}
