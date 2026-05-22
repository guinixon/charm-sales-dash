import { useMemo, useState } from "react";
import { type Order, type PeriodFilter, fmt, fmtPct, filterOrdersByPeriod } from "@/lib/data";

interface FinancialProps {
  orders: Order[];
}

export function Financial({ orders }: FinancialProps) {
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>("todos");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const filteredOrders = useMemo(
    () => filterOrdersByPeriod(orders, periodFilter, dateFrom, dateTo),
    [orders, periodFilter, dateFrom, dateTo]
  );

  const stats = useMemo(() => {
    let faturado = 0, lucro = 0, taxas = 0, custos = 0;
    const byProd: Record<string, { qtd: number; fat: number; custo: number; lucro: number }> = {};
    filteredOrders.forEach((o) => {
      const t = o.taxaR || 0;
      const l = o.pago - o.custo - t;
      faturado += o.pago; lucro += l; taxas += t; custos += o.custo;
      if (!byProd[o.produto]) byProd[o.produto] = { qtd: 0, fat: 0, custo: 0, lucro: 0 };
      byProd[o.produto].qtd++;
      byProd[o.produto].fat += o.pago;
      byProd[o.produto].custo += o.custo;
      byProd[o.produto].lucro += l;
    });
    return { faturado, lucro, taxas, custos, qtd: filteredOrders.length, ticket: faturado / (filteredOrders.length || 1), margemMedia: faturado > 0 ? lucro / faturado : 0, byProd };
  }, [filteredOrders]);

  const metricCards = [
    { label: "Total Faturado", value: fmt(stats.faturado), cls: "text-muted-foreground" },
    { label: "Total de Lucro", value: fmt(stats.lucro), cls: "text-profit" },
    { label: "Taxas Pagas Amazon", value: fmt(stats.taxas), cls: "text-loss" },
    { label: "Custo de Produtos", value: fmt(stats.custos), cls: "text-loss" },
    { label: "Qtd. de Pedidos", value: stats.qtd.toString(), cls: "text-muted-foreground" },
    { label: "Ticket Médio", value: fmt(stats.ticket), cls: "text-warning" },
    { label: "Margem Média", value: fmtPct(stats.margemMedia), cls: stats.margemMedia >= 0 ? "text-profit" : "text-loss" },
  ];

  return (
    <div className="animate-fade-in">
      <h1 className="text-xl font-bold text-foreground mb-1">Financeiro</h1>
      <p className="text-sm text-muted-foreground mb-7">Resumo financeiro calculado automaticamente dos pedidos cadastrados</p>

      <div className="flex gap-3 mb-5 items-center flex-wrap">
        <label className="text-xs text-muted-foreground font-medium">Período:</label>
        <div className="flex gap-2">
          {([["todos", "Todos"], ["dia", "📅 Dia (Hoje)"], ["mes", "📆 Mês Atual"], ["ano", "🗓️ Ano Atual"], ["personalizado", "🗂️ Personalizado"]] as const).map(([val, lbl]) => (
            <button
              key={val}
              type="button"
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all border ${
                periodFilter === val
                  ? "bg-primary/10 border-primary text-primary shadow-sm"
                  : "bg-secondary border-border text-muted-foreground"
              }`}
              onClick={() => setPeriodFilter(val)}
            >
              {lbl}
            </button>
          ))}
        </div>
        {periodFilter === "personalizado" && (
          <div className="flex gap-2 items-center">
            <input
              type="date"
              className="bg-secondary border border-border rounded-lg px-3 py-1.5 text-foreground text-xs font-mono outline-none focus:border-primary"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
            <span className="text-muted-foreground text-xs">até</span>
            <input
              type="date"
              className="bg-secondary border border-border rounded-lg px-3 py-1.5 text-foreground text-xs font-mono outline-none focus:border-primary"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>
        )}
      </div>

      <div className="grid grid-cols-4 gap-4 mb-7">
        {metricCards.map((m) => (
          <div key={m.label} className="bg-card border border-border rounded-xl p-5">
            <div className="text-[11px] font-semibold tracking-wider uppercase text-muted-foreground mb-2">{m.label}</div>
            <div className={`text-[22px] font-bold font-mono ${m.cls}`}>{m.value}</div>
          </div>
        ))}
      </div>

      <div className="bg-card border border-border rounded-xl p-5">
        <div className="text-sm font-semibold text-muted-foreground mb-4">📊 Breakdown por Produto</div>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              {["Produto", "Qtd. Vendida", "Faturamento", "Custo Total", "Lucro Total", "Margem %"].map((h) => (
                <th key={h} className="text-left px-3.5 py-2.5 text-[11px] font-semibold tracking-wider uppercase text-muted-foreground border-b border-border">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Object.entries(stats.byProd).map(([prod, d]) => {
              const m = d.fat > 0 ? d.lucro / d.fat : 0;
              return (
                <tr key={prod} className="hover:bg-foreground/[0.015]">
                  <td className="px-3.5 py-3 text-sm font-sans font-medium border-b border-border/50">{prod}</td>
                  <td className="px-3.5 py-3 text-sm font-mono border-b border-border/50">{d.qtd}</td>
                  <td className="px-3.5 py-3 text-sm font-mono border-b border-border/50">{fmt(d.fat)}</td>
                  <td className="px-3.5 py-3 text-sm font-mono text-destructive border-b border-border/50">{fmt(d.custo)}</td>
                  <td className={`px-3.5 py-3 text-sm font-mono border-b border-border/50 ${d.lucro >= 0 ? "text-profit" : "text-loss"}`}>{fmt(d.lucro)}</td>
                  <td className={`px-3.5 py-3 text-sm font-mono border-b border-border/50 ${m >= 0 ? "text-profit" : "text-loss"}`}>{fmtPct(m)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
