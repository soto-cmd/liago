"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { createSaleAction } from "@/app/app/sales/actions";
import { CustomerPicker } from "@/components/customers/customer-picker";

type Product = { id: string; code: string; name: string; sale_price: number; tax_rate: number; unit: string };
type Customer = { id: string; name: string; customer_code: string | null };
type Branch = { id: string; name: string };
type SaleItem = { product_id: string; code: string; name: string; quantity: number; unit_price: number; discount: number; tax_rate: number };
type SaleType = "CASH" | "PARTIAL" | "CREDIT";

function round2(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function NewSaleForm({ products, customers, branches }: { products: Product[]; customers: Customer[]; branches: Branch[] }) {
  const [items, setItems] = useState<SaleItem[]>([]);
  const [selected, setSelected] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [saleType, setSaleType] = useState<SaleType>("CASH");
  const [customerId, setCustomerId] = useState("");
  const [partialPaid, setPartialPaid] = useState("");

  const total = useMemo(() => items.reduce((sum, item) => {
    const subtotal = round2(item.quantity * item.unit_price);
    const discount = Math.min(Math.max(item.discount, 0), subtotal);
    const tax = round2((subtotal - discount) * item.tax_rate / 100);
    return sum + subtotal - discount + tax;
  }, 0), [items]);

  const partialValue = Number(partialPaid) || 0;
  const partialValid = saleType !== "PARTIAL" || (partialValue > 0 && partialValue < total);
  const itemsValid = items.every(i => Number.isFinite(i.quantity) && i.quantity > 0 && Number.isFinite(i.unit_price) && i.unit_price >= 0 && Number.isFinite(i.discount) && i.discount >= 0 && i.discount <= i.quantity*i.unit_price);
  const canSubmit = items.length > 0 && Boolean(customerId) && total > 0 && itemsValid && partialValid;

  function addItem() {
    const product = products.find((p) => p.id === selected);
    if (!product || quantity <= 0) return;
    setItems((current) => {
      const existing = current.find((i) => i.product_id === product.id);
      if (existing) return current.map((i) => i.product_id === product.id ? { ...i, quantity: i.quantity + quantity } : i);
      return [...current, { product_id: product.id, code: product.code, name: product.name, quantity, unit_price: Number(product.sale_price), discount: 0, tax_rate: Number(product.tax_rate) }];
    });
    setSelected("");
    setQuantity(1);
  }

  function patch(index: number, key: keyof SaleItem, value: number) {
    setItems((current) => current.map((item, i) => i === index ? { ...item, [key]: value } : item));
  }

  return <form action={createSaleAction} className="space-y-3">
    <input type="hidden" name="items_json" value={JSON.stringify(items.map(({ product_id, quantity, unit_price, discount, tax_rate }) => ({ product_id, quantity, unit_price, discount, tax_rate })))} />

    <section className="rounded-xl border border-slate-200 bg-white p-3 md:p-4">
      <h3 className="mb-3 text-sm font-bold text-slate-900">1. Cliente y operación</h3>
      <div className="grid items-start gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
      <div className="sm:row-span-2 xl:row-span-2"><CustomerPicker customers={customers} value={customerId} onChange={setCustomerId}/></div>
      <div className="sm:col-start-2 xl:col-start-2"><label className="mb-1 block text-xs font-semibold text-slate-600">Sucursal *</label><select name="branch_id" required defaultValue={branches.length===1?branches[0].id:""} className="liago-input w-full"><option value="">Seleccionar sucursal</option>{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
      <div><label className="mb-1 block text-xs font-semibold text-slate-600">Tipo de venta</label><select name="sale_type" value={saleType} onChange={(e) => { setSaleType(e.target.value as SaleType); setPartialPaid(""); }} className="liago-input w-full">
        <option value="CASH">Contado</option><option value="PARTIAL">Pago parcial</option><option value="CREDIT">Crédito</option>
      </select></div>
      <div className="sm:col-span-1"><label className="mb-1 block text-xs font-semibold text-slate-600">{saleType === "CASH" ? "Forma de cobro" : "Vencimiento"}</label>{saleType === "CASH" ? <p className="rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700">Cobro total automático</p> : <input name="due_date" type="date" className="liago-input w-full" />}</div>
      </div>
    </section>



    <section className="rounded-xl border border-slate-200 bg-white p-3 md:p-4">
      <h3 className="mb-2 text-sm font-bold text-slate-900">2. Productos o servicios</h3>
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_95px_auto]">
        <select value={selected} onChange={(e) => setSelected(e.target.value)} className="rounded-lg border bg-white px-3 py-2 text-sm"><option value="">Seleccionar producto o servicio</option>{products.map((p) => <option key={p.id} value={p.id}>{p.code} · {p.name} · Gs. {Number(p.sale_price).toLocaleString("es-PY")}</option>)}</select>
        <input type="number" min="0.001" step="0.001" value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} className="rounded-lg border bg-white px-3 py-2 text-sm" />
        <button type="button" onClick={addItem} className="flex items-center justify-center gap-2 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white"><Plus className="h-4 w-4" /> Agregar</button>
      </div>
    </section>

    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white"><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-neutral-50"><tr><th className="px-3 py-2">Código</th><th className="px-3 py-2">Producto / servicio</th><th className="px-3 py-2">Cantidad</th><th className="px-3 py-2">Precio</th><th className="px-3 py-2">Desc.</th><th className="px-3 py-2">Total</th><th /></tr></thead><tbody className="divide-y">
      {items.length ? items.map((item, index) => { const subtotal = round2(item.quantity * item.unit_price); const discount = Math.min(Math.max(item.discount,0),subtotal); const tax = round2((subtotal-discount)*item.tax_rate/100); const rowTotal = subtotal-discount+tax; return <tr key={item.product_id}><td className="px-3 py-2 font-mono">{item.code}</td><td className="px-3 py-2 font-medium">{item.name}</td><td className="px-3 py-2"><input type="number" min="0.001" step="0.001" value={item.quantity} onChange={(e) => patch(index,"quantity",Number(e.target.value))} className="w-24 rounded border px-2 py-1" /></td><td className="px-3 py-2"><input type="number" min="0" step="0.01" value={item.unit_price} onChange={(e) => patch(index,"unit_price",Number(e.target.value))} className="w-28 rounded border px-2 py-1" /></td><td className="px-3 py-2"><input type="number" min="0" step="0.01" value={item.discount} onChange={(e) => patch(index,"discount",Number(e.target.value))} className="w-24 rounded border px-2 py-1" /></td><td className="px-3 py-2 font-medium">Gs. {rowTotal.toLocaleString("es-PY")}</td><td className="px-3 py-2"><button type="button" onClick={() => setItems((current) => current.filter((_,i) => i!==index))} className="rounded p-1 hover:bg-red-50"><Trash2 className="h-4 w-4 text-red-600" /></button></td></tr>; }) : <tr><td colSpan={7} className="px-3 py-8 text-center text-neutral-500">Agregá al menos un producto o servicio.</td></tr>}
    </tbody></table></div></div>

    <section className="rounded-xl border border-slate-200 bg-white p-3 md:p-4"><h3 className="mb-2 text-sm font-bold text-slate-900">3. Cobro y observaciones</h3>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {saleType === "PARTIAL" ? <input name="amount_paid" type="number" min="1" max={Math.max(total - 1, 1)} step="1" value={partialPaid} onChange={(e) => setPartialPaid(e.target.value)} required placeholder="Monto cobrado ahora *" className="rounded-lg border px-3 py-2 text-sm" /> : <input type="hidden" name="amount_paid" value={saleType === "CREDIT" ? "0" : total} />}
      {saleType !== "CREDIT" ? <select name="payment_method" className="rounded-lg border px-3 py-2 text-sm"><option value="CASH">Efectivo</option><option value="TRANSFER">Transferencia</option><option value="CARD">Tarjeta</option><option value="OTHER">Otro</option></select> : <input type="hidden" name="payment_method" value="" />}
      <input name="notes" placeholder="Observaciones" className={`rounded-lg border px-3 py-2 text-sm ${saleType === "CREDIT" ? "md:col-span-3" : "md:col-span-2"}`} />
    </div></section>

    {saleType === "PARTIAL" && partialPaid && !partialValid ? <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">El pago parcial debe ser mayor a Gs. 0 y menor al total de la venta.</div> : null}

    <div className="sticky bottom-2 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-lg md:p-4"><div><div className="text-sm text-neutral-500">Total</div><div className="text-2xl font-semibold">Gs. {total.toLocaleString("es-PY")}</div><div className="mt-1 text-xs text-neutral-500">{saleType === "CASH" ? "Se registrará como pagada en su totalidad." : saleType === "CREDIT" ? "El total quedará como saldo del cliente." : `Saldo estimado: Gs. ${Math.max(total-partialValue,0).toLocaleString("es-PY")}`}</div></div><button disabled={!canSubmit} className="rounded-lg bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-40">{saleType==="CASH"?"Confirmar venta y cobro":"Confirmar venta"}</button></div>
  </form>;
}
