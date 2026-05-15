import { useState, useMemo } from "react";
import { type Order, fmt, calcOrderProfit } from "@/lib/data";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

interface Despesa {
  id: string;
  descricao: string;
  valor: number;
  data: string;
}

interface CashFlowProps {
  orders: Order[];
}

function groupProfitByPeriod(orders: Order[], tipo: "dia" | "mes" | "ano") {
  const map: Record<string, number> = {};
  orders.forEach((o) => {
    if (!o.data) return;
    let key: string;
    if (tipo === "dia") key = o.data; // "2025-03-01"
    else if (tipo === "mes") key = o.data.slice(0, 7); // "2025-03"
    else key = o.data.slice(0, 4); // "2025"
    map[key] = (map[key] || 0) + calcOrderProfit(o);
  });
  return Object.entries(map)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([period, profit]) => ({ period, profit }));
}

function formatPeriodLabel(period: string, tipo: "dia" | "mes" | "ano") {
  if (tipo === "dia") {
    const [, m, d] = period.split("-");
    return `${d}/${m}`;
  }
  if (tipo === "mes") {
    const [y, m] = period.split("-");
    const meses = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
    return `${meses[parseInt(m) - 1]}/${y.slice(2)}`;
  }
  return period;
}

export function CashFlow({ orders }: CashFlowProps) {
  const { user } = useAuth();
  const k = (key: string) => `cashflow_${user?.id ?? "anon"}_${key}`;

  const [saldoInicial, setSaldoInicial] = useState(() => {
    const saved = localStorage.getItem(k("saldoInicial"));
    return saved !== null ? +saved : 0;
  });
  const [meta, setMeta] = useState(() => localStorage.getItem(k("meta")) || "");
  const [periodoTipo, setPeriodoTipo] = useState<"dia" | "mes" | "ano">(() => {
    return (localStorage.getItem(k("periodoTipo")) as "dia" | "mes" | "ano") || "mes";
  });
  const [periodoQtd, setPeriodoQtd] = useState(() => {
    const saved = localStorage.getItem(k("periodoQtd"));
    return saved ? +saved : 3;
  });
  const [despesas, setDespesas] = useState<Despesa[]>(() => {
    const saved = localStorage.getItem(k("despesas"));
    return saved ? JSON.parse(saved) : [];
  });
  const [novaDespesa, setNovaDespesa] = useState({ descricao: "", valor: "", data: "" });
  const [hasUnsaved, setHasUnsaved] = useState(false);

  const totalDespesas = useMemo(() => despesas.reduce((s, d) => s + d.valor, 0), [despesas]);

  const handleSave = () => {
    localStorage.setItem(k("saldoInicial"), String(saldoInicial));
    localStorage.setItem(k("meta"), meta);
    localStorage.setItem(k("periodoTipo"), periodoTipo);
    localStorage.setItem(k("periodoQtd"), String(periodoQtd));
    localStorage.setItem(k("despesas"), JSON.stringify(despesas));
    setHasUnsaved(false);
    toast({ title: "Salvo!", description: "Configurações do fluxo de caixa salvas." });
  };

  const addDespesa = () => {
    const val = parseFloat(novaDespesa.valor);
    if (!novaDespesa.descricao.trim() || !val || val <= 0) {
      toast({ title: "Preencha descrição e valor", variant: "destructive" });
      return;
    }
    setDespesas((prev) => [...prev, { id: crypto.randomUUID(), descricao: novaDespesa.descricao.trim(), valor: val, data: novaDespesa.data || new Date().toISOString().slice(0, 10) }]);
    setNovaDespesa({ descricao: "", valor: "", data: "" });
    setHasUnsaved(true);
  };

  const removeDespesa = (id: string) => {
    setDespesas((prev) => prev.filter((d) => d.id !== id));
    setHasUnsaved(true);
  };

  const { recebido, aReceber } = useMemo(() => {
    let recebido = 0, aReceber = 0;
    orders.forEach((o) => {
      const l = calcOrderProfit(o);
      if (o.statusPag === "Recebido") recebido += l;
      else aReceber += l;
    });
    return { recebido, aReceber };
  }, [orders]);

  const lucroPorPeriodo = useMemo(
    () => groupProfitByPeriod(orders, periodoTipo),
    [orders, periodoTipo]
  );

  const saldoAtual = saldoInicial + recebido - totalDespesas;
  const saldoProjetado = saldoAtual + aReceber;
  const metaVal = parseFloat(meta) || 0;
  const faltaMeta = Math.max(0, metaVal - saldoAtual);
  const metaAtingida = metaVal > 0 && saldoAtual >= metaVal;
  const progressoPct = metaVal > 0 ? Math.min(100, (saldoAtual / metaVal) * 100) : 0;

  const lucroTotalAtual = recebido + aReceber;
  const lucroMensalEstimado = lucroTotalAtual > 0 ? lucroTotalAtual : 1;
  const fatorPorPeriodo = periodoTipo === "dia" ? 1 / 30 : periodoTipo === "mes" ? 1 : 12;
  const lucroNoPeriodo = lucroMensalEstimado * fatorPorPeriodo * periodoQtd;
  const saldoAoFimPeriodo = saldoAtual + lucroNoPeriodo;
  const metaNosPeriodos = metaVal > 0
    ? saldoAoFimPeriodo >= metaVal
      ? "✅ Meta atingida dentro do prazo!"
      : `Faltarão ${fmt(Math.max(0, metaVal - saldoAoFimPeriodo))} ao final do prazo`
    : null;

  let tempoEstimado: string | null = null;
  if (metaVal > 0 && !metaAtingida && lucroMensalEstimado > 0) {
    const mesesNecessarios = faltaMeta / lucroMensalEstimado;
    if (periodoTipo === "dia") tempoEstimado = `~${Math.ceil(mesesNecessarios * 30)} dia(s)`;
    else if (periodoTipo === "mes") tempoEstimado = `~${Math.ceil(mesesNecessarios)} mês(es)`;
    else tempoEstimado = `~${(mesesNecessarios / 12).toFixed(1)} ano(s)`;
  }

  const periodoLabel: Record<string, string> = { dia: "Dias", mes: "Meses", ano: "Anos" };

  const barsBase = [
    { label: "Saldo Inicial", value: saldoInicial, cls: "bg-muted-foreground" },
    { label: "Já Recebido", value: recebido, cls: "bg-primary" },
    { label: "A Receber", value: aReceber, cls: "bg-warning" },
    ...(totalDespesas > 0 ? [{ label: "Despesas", value: totalDespesas, cls: "bg-destructive" }] : []),
    { label: "Saldo Atual", value: saldoAtual, cls: "bg-violet-400" },
    { label: "Saldo Projetado", value: saldoProjetado, cls: "bg-sky-400" },
    ...(metaVal > 0 ? [{ label: "Meta", value: metaVal, cls: "bg-pink-400", dashed: true }] : []),
  ];
  const maxVal = Math.max(...barsBase.map((b) => Math.abs(b.value)), 1);
  const barHeight = 180;

  const periodPresets = periodoTipo === "dia" ? [7, 14, 30, 60, 90] : periodoTipo === "mes" ? [1, 2, 3, 6, 12] : [1, 2, 3, 5, 10];

  return (
    <div className="animate-fade-in">
      <h1 className="text-xl font-bold text-foreground mb-1">Fluxo de Caixa</h1>
       <p className="text-sm text-muted-foreground mb-7">Projeção, controle e metas do fluxo financeiro</p>

      {hasUnsaved && (
        <div className="mb-4 flex items-center gap-3">
          <button
            onClick={handleSave}
            className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors"
          >
            💾 Salvar Alterações
          </button>
          <span className="text-xs text-muted-foreground">Você tem alterações não salvas</span>
        </div>
      )}

      {/* Top metrics */}
      <div className="grid grid-cols-5 gap-4 mb-6">
        <div className="bg-card border border-border rounded-xl p-5">
          <div className="text-[11px] font-semibold tracking-wider uppercase text-muted-foreground mb-2">Saldo Inicial</div>
          <input
            type="number"
            className="text-[22px] font-bold font-mono text-muted-foreground bg-transparent border-b border-dashed border-muted-foreground/30 outline-none w-full p-0 focus:border-primary transition-colors"
            value={saldoInicial}
            onChange={(e) => { setSaldoInicial(+e.target.value); setHasUnsaved(true); }}
            placeholder="0.00"
          />
        </div>
        <div className="bg-card border border-border rounded-xl p-5">
          <div className="text-[11px] font-semibold tracking-wider uppercase text-muted-foreground mb-2">Já Recebido (Lucro)</div>
          <div className="text-2xl font-bold font-mono text-profit">{fmt(recebido)}</div>
        </div>
        <div className="bg-card border border-border rounded-xl p-5">
          <div className="text-[11px] font-semibold tracking-wider uppercase text-muted-foreground mb-2">A Receber (Lucro)</div>
          <div className="text-2xl font-bold font-mono text-warning">{fmt(aReceber)}</div>
        </div>
        <div className="bg-card border border-border rounded-xl p-5">
          <div className="text-[11px] font-semibold tracking-wider uppercase text-muted-foreground mb-2">Despesas Extras</div>
          <div className="text-2xl font-bold font-mono text-destructive">{fmt(totalDespesas)}</div>
        </div>
        <div className="bg-card border border-border rounded-xl p-5">
          <div className="text-[11px] font-semibold tracking-wider uppercase text-muted-foreground mb-2">Saldo Atual</div>
          <div className="text-2xl font-bold font-mono text-violet-400">{fmt(saldoAtual)}</div>
        </div>
      </div>

      {/* Saldo projetado banner */}
      <div className="bg-background border border-border rounded-xl p-5 mb-6 flex justify-between items-center">
        <div className="text-[11px] font-semibold tracking-wider uppercase text-muted-foreground">Saldo Projetado (com pendentes)</div>
        <div className="text-[28px] font-bold font-mono text-sky-400">{fmt(saldoProjetado)}</div>
      </div>

      {/* Despesas Adicionais */}
      <div className="bg-card border border-border rounded-xl p-5 mb-6">
        <div className="text-sm font-semibold text-muted-foreground mb-5 flex items-center gap-2">
          💸 Despesas Adicionais
          {despesas.length > 0 && (
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-destructive/10 text-destructive border border-destructive/20">
              {despesas.length} despesa{despesas.length > 1 ? "s" : ""}
            </span>
          )}
        </div>

        {/* Add new expense */}
        <div className="grid grid-cols-[1fr_120px_130px_auto] gap-3 mb-4">
          <input
            type="text"
            placeholder="Descrição (ex: Aluguel, Embalagens...)"
            className="bg-secondary border border-border rounded-lg px-3 py-2 text-foreground text-sm outline-none focus:border-primary"
            value={novaDespesa.descricao}
            onChange={(e) => setNovaDespesa((p) => ({ ...p, descricao: e.target.value }))}
            onKeyDown={(e) => e.key === "Enter" && addDespesa()}
          />
          <input
            type="number"
            placeholder="Valor (R$)"
            className="bg-secondary border border-border rounded-lg px-3 py-2 text-foreground text-sm font-mono outline-none focus:border-primary"
            value={novaDespesa.valor}
            onChange={(e) => setNovaDespesa((p) => ({ ...p, valor: e.target.value }))}
            onKeyDown={(e) => e.key === "Enter" && addDespesa()}
          />
          <input
            type="date"
            className="bg-secondary border border-border rounded-lg px-3 py-2 text-foreground text-sm font-mono outline-none focus:border-primary"
            value={novaDespesa.data}
            onChange={(e) => setNovaDespesa((p) => ({ ...p, data: e.target.value }))}
          />
          <button
            type="button"
            onClick={addDespesa}
            className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors"
          >
            + Adicionar
          </button>
        </div>

        {/* Expense list */}
        {despesas.length === 0 ? (
          <div className="text-sm text-muted-foreground/50 text-center py-4">Nenhuma despesa adicionada</div>
        ) : (
          <div className="space-y-2">
            {despesas.map((d) => (
              <div key={d.id} className="flex items-center gap-3 bg-background border border-border rounded-lg px-4 py-2.5">
                <span className="text-xs font-mono text-muted-foreground w-20 shrink-0">{d.data}</span>
                <span className="flex-1 text-sm text-foreground">{d.descricao}</span>
                <span className="text-sm font-mono font-semibold text-destructive">{fmt(d.valor)}</span>
                <button
                  type="button"
                  onClick={() => removeDespesa(d.id)}
                  className="text-muted-foreground hover:text-destructive transition-colors text-xs px-2 py-1 rounded hover:bg-destructive/10"
                >
                  ✕
                </button>
              </div>
            ))}
            <div className="flex justify-between pt-2 border-t border-border mt-3">
              <span className="text-xs font-semibold text-muted-foreground">Total Despesas</span>
              <span className="text-sm font-bold font-mono text-destructive">{fmt(totalDespesas)}</span>
            </div>
          </div>
        )}
      </div>

      {/* Meta Section */}
      <div className={`bg-card border rounded-xl p-5 mb-6 ${metaAtingida ? "border-primary/40" : "border-border"}`}>
        <div className="text-sm font-semibold text-muted-foreground mb-5 flex items-center gap-2">
          🎯 Meta Financeira
          {metaAtingida && (
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-primary/10 text-profit border border-primary/20">Meta Atingida!</span>
          )}
        </div>

        <div className="grid grid-cols-3 gap-4 mb-6">
          <div>
            <label className="text-xs text-muted-foreground mb-1 block font-medium">Meta Total (R$)</label>
            <input
              type="number"
              className="w-full bg-secondary border border-border rounded-lg px-3 py-2 text-foreground text-sm font-mono outline-none focus:border-primary"
              value={meta}
              placeholder="Ex: 10000"
              onChange={(e) => { setMeta(e.target.value); setHasUnsaved(true); }}
            />
            {metaVal > 0 && !metaAtingida && (
              <div className="mt-1 text-[11px] font-mono text-destructive">Faltam {fmt(faltaMeta)} para a meta</div>
            )}
          </div>

          <div>
            <label className="text-xs text-muted-foreground mb-1 block font-medium">Unidade de Tempo</label>
            <div className="flex gap-2 mt-0.5">
              {([["dia", "📅 Dia"], ["mes", "📆 Mês"], ["ano", "🗓️ Ano"]] as const).map(([val, lbl]) => (
                <button
                  key={val}
                  type="button"
                  className={`flex-1 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-all border ${
                    periodoTipo === val
                      ? "bg-warning/10 border-warning text-warning shadow-sm"
                      : "bg-secondary border-border text-muted-foreground"
                  }`}
                  onClick={() => { setPeriodoTipo(val); setHasUnsaved(true); }}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs text-muted-foreground mb-1 block font-medium">Quantidade de {periodoLabel[periodoTipo]}</label>
            <div className="flex gap-1.5 flex-wrap mt-0.5">
              {periodPresets.map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`px-3.5 py-[7px] rounded-lg text-[13px] font-mono font-semibold cursor-pointer transition-all border ${
                    periodoQtd === n
                      ? "bg-primary/10 border-primary text-primary shadow-sm"
                      : "bg-secondary border-border text-muted-foreground"
                  }`}
                  onClick={() => { setPeriodoQtd(n); setHasUnsaved(true); }}
                >
                  {n}
                </button>
              ))}
              <input
                type="number"
                min="1"
                className="bg-secondary border border-border rounded-lg px-2.5 py-[7px] text-[13px] font-mono outline-none focus:border-primary w-16"
                value={periodoQtd}
                onChange={(e) => { setPeriodoQtd(Math.max(1, +e.target.value || 1)); setHasUnsaved(true); }}
              />
            </div>
          </div>
        </div>

        {/* Lucro por Período */}
        <div className="bg-background border border-border rounded-xl p-5 mb-6">
          <div className="text-[11px] font-semibold tracking-wider uppercase text-muted-foreground mb-4">
            📊 Lucro por {periodoTipo === "dia" ? "Dia" : periodoTipo === "mes" ? "Mês" : "Ano"}
          </div>
          {lucroPorPeriodo.length === 0 ? (
            <div className="text-sm text-muted-foreground/50">Nenhum pedido encontrado</div>
          ) : (
            <div className="space-y-2">
              {lucroPorPeriodo.map(({ period, profit }) => {
                const maxProfit = Math.max(...lucroPorPeriodo.map((p) => Math.abs(p.profit)), 1);
                const pct = Math.min(100, (Math.abs(profit) / maxProfit) * 100);
                return (
                  <div key={period} className="flex items-center gap-3">
                    <span className="text-xs font-mono text-muted-foreground w-16 shrink-0">
                      {formatPeriodLabel(period, periodoTipo)}
                    </span>
                    <div className="flex-1 h-6 bg-secondary rounded overflow-hidden">
                      <div
                        className={`h-full rounded transition-all duration-500 ${profit >= 0 ? "bg-primary/60" : "bg-destructive/60"}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className={`text-xs font-mono font-semibold w-24 text-right ${profit >= 0 ? "text-primary" : "text-destructive"}`}>
                      {fmt(profit)}
                    </span>
                  </div>
                );
              })}
              <div className="flex justify-between pt-2 border-t border-border mt-3">
                <span className="text-xs font-semibold text-muted-foreground">Total</span>
                <span className="text-sm font-bold font-mono text-primary">
                  {fmt(lucroPorPeriodo.reduce((s, p) => s + p.profit, 0))}
                </span>
              </div>
            </div>
          )}
        </div>

        {metaVal > 0 && (
          <div className={`bg-background border rounded-xl p-5 ${metaAtingida || saldoAoFimPeriodo >= metaVal ? "border-primary/30" : "border-border"}`}>
            <div className="grid grid-cols-3 gap-5 mb-5">
              <div>
                <div className="text-[11px] font-semibold tracking-wider uppercase text-muted-foreground mb-2">Lucro Estimado no Período</div>
                <div className="text-xl font-bold text-profit font-mono">{fmt(lucroNoPeriodo)}</div>
                <div className="text-[11px] text-muted-foreground/50 mt-1">em {periodoQtd} {periodoLabel[periodoTipo].toLowerCase()}</div>
              </div>
              <div>
                <div className="text-[11px] font-semibold tracking-wider uppercase text-muted-foreground mb-2">Saldo ao Final do Prazo</div>
                <div className={`text-xl font-bold font-mono ${saldoAoFimPeriodo >= metaVal ? "text-profit" : "text-warning"}`}>
                  {fmt(saldoAoFimPeriodo)}
                </div>
                <div className="text-[11px] text-muted-foreground/50 mt-1">projeção c/ ritmo atual</div>
              </div>
              <div>
                <div className="text-[11px] font-semibold tracking-wider uppercase text-muted-foreground mb-2">Tempo Estimado p/ Meta</div>
                <div className={`text-xl font-bold font-mono ${metaAtingida ? "text-profit" : "text-violet-400"}`}>
                  {metaAtingida ? "✅ Atingida!" : tempoEstimado || "—"}
                </div>
                <div className="text-[11px] text-muted-foreground/50 mt-1">com base no lucro atual</div>
              </div>
            </div>

            {/* Progress bar */}
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-xs text-muted-foreground">Progresso em direção à meta</span>
                <span className={`text-xs font-bold font-mono ${metaAtingida ? "text-profit" : "text-warning"}`}>
                  {progressoPct.toFixed(1)}%
                </span>
              </div>
              <div className="h-2.5 bg-secondary rounded-full overflow-hidden border border-border">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${metaAtingida ? "bg-gradient-to-r from-primary to-emerald-400 shadow-[0_0_12px_hsl(var(--primary)/0.6)]" : "bg-gradient-to-r from-violet-400 to-warning"}`}
                  style={{ width: `${progressoPct}%` }}
                />
              </div>
              <div className="flex justify-between mt-1.5">
                <span className="text-[10px] text-muted-foreground/30 font-mono">{fmt(saldoAtual)}</span>
                <span className="text-[10px] text-muted-foreground/30 font-mono">🎯 {fmt(metaVal)}</span>
              </div>
            </div>

            {metaNosPeriodos && (
              <div className={`mt-4 px-4 py-2.5 rounded-lg text-[13px] font-semibold ${
                saldoAoFimPeriodo >= metaVal
                  ? "bg-primary/10 border border-primary/20 text-profit"
                  : "bg-destructive/10 border border-destructive/20 text-loss"
              }`}>
                {metaNosPeriodos}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bar Chart */}
      <div className="bg-card border border-border rounded-xl p-5">
        <div className="text-sm font-semibold text-muted-foreground mb-5">📊 Visualização do Fluxo</div>
        <div className="flex items-end gap-4 px-2" style={{ height: barHeight + 60 }}>
          {barsBase.map((b) => {
            const h = Math.max(4, (Math.abs(b.value) / maxVal) * barHeight);
            return (
              <div key={b.label} className="flex-1 flex flex-col items-center gap-2">
                <div className="font-mono text-[11px] font-semibold text-center text-foreground/70">
                  {fmt(b.value)}
                </div>
                <div
                  className={`relative w-full rounded-t-md transition-all duration-500 ${b.cls}/25 border ${(b as any).dashed ? "border-dashed" : ""} border-current`}
                  style={{ height: h, color: `var(--tw-bg-opacity, 1)` }}
                >
                  <div className={`absolute bottom-0 left-0 right-0 ${b.cls} rounded-b h-1.5`} />
                </div>
                <div className="text-[10px] text-muted-foreground text-center leading-snug">{b.label}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
