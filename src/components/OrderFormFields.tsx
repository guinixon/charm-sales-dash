import { type Product, TRACKING_STATUSES, ORDER_FIELDS, fmt, fmtPct } from "@/lib/data";

interface OrderFormFieldsProps {
  form: any;
  setForm: React.Dispatch<React.SetStateAction<any>>;
  products: Product[];
}

export function OrderFormFields({ form, setForm, products }: OrderFormFieldsProps) {
  const qty = Math.max(1, Number(form.quantidade) || 1);
  const pago = Number(form.pago) || 0;
  const custo = Number(form.custo) || 0;
  const taxa = Number(form.taxaR) || 0;
  const lucro = pago - custo - taxa;
  const margem = pago > 0 ? lucro / pago : 0;

  const applyProduct = (productName: string, quantity: number) => {
    const selected = products.find((p) => p.name === productName);
    setForm((f: any) => ({
      ...f,
      produto: productName,
      quantidade: quantity,
      ...(selected && {
        pago: +(selected.amazon * quantity).toFixed(2),
        custo: +(selected.fornecedor * quantity).toFixed(2),
        taxaR: +(selected.taxaR * quantity).toFixed(2),
      }),
    }));
  };

  return (
    <div className="grid grid-cols-3 gap-3.5">
      {ORDER_FIELDS.map(([label, key, type]) => {
        if (key === "produto") {
          return (
            <div key={key}>
              <label className="text-xs text-muted-foreground mb-1 block font-medium">{label}</label>
              <select
                className="w-full bg-secondary border border-border rounded-lg px-3 py-2 text-foreground text-sm font-mono outline-none focus:border-primary"
                value={form[key] ?? ""}
                onChange={(e) => applyProduct(e.target.value, qty)}
              >
                <option value="">Selecione um produto</option>
                {products.map((p) => (
                  <option key={p.id} value={p.name}>{p.name}</option>
                ))}
              </select>
            </div>
          );
        }
        return (
          <div key={key}>
            <label className="text-xs text-muted-foreground mb-1 block font-medium">{label}</label>
            <input
              type={type}
              className="w-full bg-secondary border border-border rounded-lg px-3 py-2 text-foreground text-sm font-mono outline-none focus:border-primary"
              value={form[key] ?? ""}
              onChange={(e) => setForm((f: any) => ({ ...f, [key]: e.target.value }))}
            />
          </div>
        );
      })}

      {/* Quantidade */}
      <div>
        <label className="text-xs text-muted-foreground mb-1 block font-medium">Quantidade de Itens</label>
        <input
          type="number"
          min={1}
          className="w-full bg-secondary border border-border rounded-lg px-3 py-2 text-foreground text-sm font-mono outline-none focus:border-primary"
          value={form.quantidade ?? 1}
          onChange={(e) => {
            const newQty = Math.max(1, Number(e.target.value) || 1);
            if (form.produto) {
              applyProduct(form.produto, newQty);
            } else {
              setForm((f: any) => ({ ...f, quantidade: newQty }));
            }
          }}
        />
      </div>

      {/* Resumo calculado */}
      <div className="col-span-full bg-secondary/50 border border-border rounded-lg p-3.5 grid grid-cols-4 gap-3">
        <div>
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">Taxa Total</div>
          <div className="text-sm font-mono text-destructive">{fmt(taxa)}</div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">Custo Total</div>
          <div className="text-sm font-mono text-destructive">{fmt(custo)}</div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">Margem</div>
          <div className={`text-sm font-mono ${margem >= 0 ? "text-profit" : "text-loss"}`}>{fmtPct(margem)}</div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">{lucro >= 0 ? "Lucro" : "Prejuízo"} (x{qty})</div>
          <div className={`text-sm font-mono font-bold ${lucro >= 0 ? "text-profit" : "text-loss"}`}>{fmt(lucro)}</div>
        </div>
      </div>

      {/* Tracking Status */}
      <div className="col-span-full">
        <label className="text-xs text-muted-foreground mb-1 block font-medium">Status de Rastreio</label>
        <div className="flex flex-wrap gap-2 mt-1">
          {TRACKING_STATUSES.map((ts) => {
            const active = form.status === ts.value;
            return (
              <button
                key={ts.value}
                type="button"
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all border ${
                  active
                    ? `${ts.bg} ${ts.color} ${ts.border} shadow-sm`
                    : "bg-secondary border-border text-muted-foreground"
                }`}
                onClick={() => setForm((f: any) => ({ ...f, status: ts.value }))}
              >
                {ts.label}
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <label className="text-xs text-muted-foreground mb-1 block font-medium">Status Pagamento</label>
        <select
          className="w-full bg-secondary border border-border rounded-lg px-3 py-2 text-foreground text-sm font-mono outline-none focus:border-primary"
          value={form.statusPag}
          onChange={(e) => setForm((f: any) => ({ ...f, statusPag: e.target.value }))}
        >
          <option>Pendente</option>
          <option>Recebido</option>
        </select>
      </div>
    </div>
  );
}
