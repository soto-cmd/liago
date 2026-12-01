"use client";
import { useState } from "react";

export function DocumentLogo({src, fallback, className}: {src?: string | null; fallback?: string | null; className?: string}) {
  const [failed, setFailed] = useState<string[]>([]);
  const current = [src, fallback].find(value => value && !failed.includes(value));
  if (!current) return null;
  return <img src={current} alt="Logotipo de la empresa" className={className} onError={() => setFailed(previous => [...previous, current])}/>;
}
