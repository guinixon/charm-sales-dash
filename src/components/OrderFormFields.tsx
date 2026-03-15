import { type Order, type Product, TRACKING_STATUSES, ORDER_FIELDS } from "@/lib/data";

interface OrderFormFieldsProps {
  form: any;
  setForm: React.Dispatch<React.SetStateAction<any>>;
  products: Product[];
}

export function OrderFormFields({ form, setForm, products }: OrderFormFieldsProps) {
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
                onChange={(e) => {
                  const selected = products.find((p) => p.name === e.target.value);
                  setForm((f: any) => ({
                    ...f,
                    produto: e.target.value,
                    ...(selected && {
                      pago: selected.amazon,
                      custo: selected.fornecedor,
                      taxaR: selected.taxaR,
                      idAmazon: selected.asin,
                    }),
                  }));
                }}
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
