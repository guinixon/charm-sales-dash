import { useState, useMemo } from "react";
import { type Order, type Product, type PeriodFilter, TRACKING_STATUSES, EMPTY_ORDER, makeEmptyOrder, filterOrdersByPeriod, fmt, calcOrderProfit, getTrackingStatus } from "@/lib/data";
import { ConfirmDelete } from "./ConfirmDelete";
import { ModalOverlay } from "./ModalOverlay";
import { OrderFormFields } from "./OrderFormFields";

interface OrdersProps {
  orders: Order[];
  addOrder: (o: Omit<Order, "id">) => Promise<void>;
  updateOrder: (o: Order) => Promise<void>;
  deleteOrder: (id: number) => Promise<void>;
  products: Product[];
}

export function Orders({ orders, addOrder, updateOrder, deleteOrder, products }: OrdersProps) {
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<any>(EMPTY_ORDER);
  const [editingOrder, setEditingOrder] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<Order | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState("Todos");
  const [filterPag, setFilterPag] = useState("Todos");
  const [sortBy, setSortBy] = useState<"date" | "alpha">("date");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [searchField, setSearchField] = useState<"comprador" | "idShopee" | "idAmazon" | "conta">("comprador");
  const [searchTerm, setSearchTerm] = useState("");
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>("todos");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const filtered = useMemo(() => {
    const periodFiltered = filterOrdersByPeriod(orders, periodFilter, dateFrom, dateTo);
    const list = periodFiltered.filter((o) => {
      if (filterStatus !== "Todos" && o.status !== filterStatus) return false;
      if (filterPag !== "Todos" && o.statusPag !== filterPag) return false;
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        const value = o[searchField]?.toLowerCase() || "";
        if (!value.includes(term)) return false;
      }
      return true;
    });
    list.sort((a, b) => {
      let cmp = 0;
      if (sortBy === "date") {
        cmp = a.data.localeCompare(b.data);
        if (cmp === 0 && a.createdAt && b.createdAt) {
          cmp = a.createdAt.localeCompare(b.createdAt);
        }
      } else {
        cmp = a.produto.localeCompare(b.produto, "pt-BR", { sensitivity: "base" });
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
    return list;
  }, [orders, filterStatus, filterPag, sortBy, sortDir, searchTerm, searchField, periodFilter, dateFrom, dateTo]);

  const handleAdd = async () => {
    await addOrder({ ...form, pago: +form.pago, custo: +form.custo, taxaR: +form.taxaR, quantidade: Math.max(1, Number(form.quantidade) || 1) } as Omit<Order, "id">);
    setForm(EMPTY_ORDER);
    setShowModal(false);
  };

  const saveEdit = async () => {
    await updateOrder({ ...editingOrder, pago: +editingOrder.pago, custo: +editingOrder.custo, taxaR: +editingOrder.taxaR, quantidade: Math.max(1, Number(editingOrder.quantidade) || 1) });
    setEditingOrder(null);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteOrder(deleteTarget.id);
    setDeleteTarget(null);
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filtered.length && filtered.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map((o) => o.id)));
    }
  };

  const confirmBulkDelete = async () => {
    const ids = Array.from(selectedIds);
    for (const id of ids) {
      await deleteOrder(id);
    }
    setSelectedIds(new Set());
    setBulkDeleteOpen(false);
  };

  return (
    <div className="animate-fade-in">
      <h1 className="text-xl font-bold text-foreground mb-1">Controle de Pedidos</h1>
      <p className="text-sm text-muted-foreground mb-7">Shopee → Amazon — Acompanhamento completo por pedido</p>

      <div className="flex gap-3 mb-5 items-center flex-wrap">
        <button
          className="bg-primary text-primary-foreground px-5 py-2.5 rounded-lg text-sm font-semibold cursor-pointer hover:opacity-85"
          onClick={() => { setForm(makeEmptyOrder()); setShowModal(true); }}
        >
          + Adicionar Pedido
        </button>
        {selectedIds.size > 0 && (
          <button
            className="bg-destructive/10 border border-destructive/25 text-destructive px-4 py-2.5 rounded-lg text-sm font-semibold cursor-pointer hover:opacity-85"
            onClick={() => setBulkDeleteOpen(true)}
          >
            🗑️ Excluir selecionados ({selectedIds.size})
          </button>
        )}
        <div>
          <label className="text-xs text-muted-foreground mr-2 inline font-medium">Período:</label>
          <select
            className="bg-secondary border border-border rounded-lg px-3 py-2 text-foreground text-sm font-mono outline-none focus:border-primary inline-block w-auto"
            value={periodFilter}
            onChange={(e) => setPeriodFilter(e.target.value as PeriodFilter)}
          >
            <option value="todos">Todos</option>
            <option value="dia">📅 Dia (Hoje)</option>
            <option value="mes">📆 Mês Atual</option>
            <option value="ano">🗓️ Ano Atual</option>
            <option value="personalizado">🗂️ Personalizado</option>
          </select>
        </div>
        {periodFilter === "personalizado" && (
          <div className="flex gap-2 items-center">
            <input
              type="date"
              className="bg-secondary border border-border rounded-lg px-3 py-2 text-foreground text-sm font-mono outline-none focus:border-primary"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
            <span className="text-muted-foreground text-xs">até</span>
            <input
              type="date"
              className="bg-secondary border border-border rounded-lg px-3 py-2 text-foreground text-sm font-mono outline-none focus:border-primary"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>
        )}
        <div className="flex gap-2 items-center">
          <select
            className="bg-secondary border border-border rounded-lg px-3 py-2 text-foreground text-sm font-mono outline-none focus:border-primary"
            value={searchField}
            onChange={(e) => setSearchField(e.target.value as "comprador" | "idShopee" | "idAmazon" | "conta")}
          >
            <option value="comprador">👤 Cliente</option>
            <option value="idShopee">🛒 ID Shopee</option>
            <option value="idAmazon">📦 ID Amazon</option>
            <option value="conta">🏷️ Conta</option>
          </select>
          <input
            className="bg-secondary border border-border rounded-lg px-3 py-2 text-foreground text-sm font-mono outline-none focus:border-primary w-48"
            placeholder="Buscar..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-2 ml-auto items-center">
          <div>
            <label className="text-xs text-muted-foreground mr-2 inline font-medium">Ordenar:</label>
            <select
              className="bg-secondary border border-border rounded-lg px-3 py-2 text-foreground text-sm font-mono outline-none focus:border-primary inline-block w-auto"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "date" | "alpha")}
            >
              <option value="date">📅 Data</option>
              <option value="alpha">🔤 Produto (A-Z)</option>
            </select>
          </div>
          <button
            className="bg-secondary border border-border rounded-lg px-3 py-2 text-foreground text-sm font-mono cursor-pointer hover:border-primary transition-colors"
            onClick={() => setSortDir(d => d === "asc" ? "desc" : "asc")}
            title={sortDir === "asc" ? "Crescente" : "Decrescente"}
          >
            {sortDir === "asc" ? "↑ Crescente" : "↓ Decrescente"}
          </button>
          <div>
            <label className="text-xs text-muted-foreground mr-2 inline font-medium">Status Pedido:</label>
            <select
              className="bg-secondary border border-border rounded-lg px-3 py-2 text-foreground text-sm font-mono outline-none focus:border-primary inline-block w-auto"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              {["Todos", ...TRACKING_STATUSES.map((t) => t.value)].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground mr-2 inline font-medium">Pagamento:</label>
            <select
              className="bg-secondary border border-border rounded-lg px-3 py-2 text-foreground text-sm font-mono outline-none focus:border-primary inline-block w-auto"
              value={filterPag}
              onChange={(e) => setFilterPag(e.target.value)}
            >
              {["Todos", "Recebido", "Pendente"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl p-5 overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className="text-left px-3.5 py-2.5 border-b border-border w-8">
                <input
                  type="checkbox"
                  checked={filtered.length > 0 && selectedIds.size === filtered.length}
                  onChange={toggleSelectAll}
                  className="cursor-pointer accent-primary"
                />
              </th>
              {["Data", "Conta", "ID Shopee", "Produto", "Status", "Rastreio", "Comprador", "Pago R$", "ID Amazon", "Custo R$", "Taxa R$", "Lucro R$", "Recebimento", "Pagamento", "Ações"].map((h) => (
                <th key={h} className="text-left px-3.5 py-2.5 text-[11px] font-semibold tracking-wider uppercase text-muted-foreground border-b border-border">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((o) => {
              const lucro = calcOrderProfit(o);
              const ts = getTrackingStatus(o.status);
              return (
                <tr key={o.id} className={`hover:bg-foreground/[0.015] ${selectedIds.has(o.id) ? "bg-primary/[0.04]" : ""}`}>
                  <td className="px-3.5 py-3 border-b border-border/50">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(o.id)}
                      onChange={() => toggleSelect(o.id)}
                      className="cursor-pointer accent-primary"
                    />
                  </td>
                  <td className="px-3.5 py-3 text-[11px] font-mono text-muted-foreground border-b border-border/50">{o.data}</td>
                  <td className="px-3.5 py-3 text-[11px] font-mono border-b border-border/50">{o.conta}</td>
                  <td className="px-3.5 py-3 text-[11px] font-mono text-muted-foreground border-b border-border/50">{o.idShopee}</td>
                  <td className="px-3.5 py-3 text-xs font-sans max-w-[160px] border-b border-border/50">
                    {o.produto}
                    {o.quantidade && o.quantidade > 1 && (
                      <span className="ml-1.5 inline-block px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-mono font-semibold">×{o.quantidade}</span>
                    )}
                  </td>
                  <td className="px-3.5 py-3 border-b border-border/50">
                    <select
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border outline-none cursor-pointer ${ts.bg} ${ts.color} ${ts.border}`}
                      value={o.status}
                      onChange={async (e) => {
                        await updateOrder({ ...o, status: e.target.value });
                      }}
                    >
                      {TRACKING_STATUSES.map((s) => (
                        <option key={s.value} value={s.value}>{s.label}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3.5 py-3 text-[11px] font-mono text-muted-foreground border-b border-border/50">{o.rastreio}</td>
                  <td className="px-3.5 py-3 text-xs font-sans border-b border-border/50">{o.comprador}</td>
                  <td className="px-3.5 py-3 text-sm font-mono text-muted-foreground border-b border-border/50">{fmt(o.pago)}</td>
                  <td className="px-3.5 py-3 text-[11px] font-mono text-muted-foreground border-b border-border/50">{o.idAmazon}</td>
                  <td className="px-3.5 py-3 text-sm font-mono text-destructive border-b border-border/50">{fmt(o.custo)}</td>
                  <td className="px-3.5 py-3 text-sm font-mono text-destructive border-b border-border/50">{fmt(o.taxaR)}</td>
                  <td className="px-3.5 py-3 border-b border-border/50">
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${lucro >= 0 ? "bg-primary/10 text-profit border border-primary/20" : "bg-destructive/10 text-loss border border-destructive/20"}`}>
                      {lucro >= 0 ? "+" : ""}{fmt(lucro)}
                    </span>
                  </td>
                  <td className="px-3.5 py-3 text-[11px] font-mono text-muted-foreground border-b border-border/50">{o.dataRecebimento}</td>
                  <td className="px-3.5 py-3 border-b border-border/50">
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${o.statusPag === "Recebido" ? "bg-primary/10 text-profit border border-primary/20" : "bg-warning/10 text-warning border border-warning/20"}`}>
                      {o.statusPag}
                    </span>
                  </td>
                  <td className="px-3.5 py-3 border-b border-border/50 whitespace-nowrap">
                    <div className="flex gap-1.5">
                      <button className="bg-warning/10 border border-warning/25 text-warning px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer hover:opacity-85" onClick={() => setEditingOrder({ ...o })}>✏️</button>
                      <button className="bg-destructive/10 border border-destructive/25 text-destructive px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer hover:opacity-85" onClick={() => setDeleteTarget(o)}>🗑️</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">Nenhum pedido encontrado com os filtros aplicados.</div>
        )}
      </div>

      {/* Add Modal */}
      {showModal && (
        <ModalOverlay onClose={() => setShowModal(false)}>
          <div className="flex justify-between items-center mb-6">
            <div className="text-lg font-bold">➕ Novo Pedido</div>
            <button className="bg-transparent border-none text-muted-foreground cursor-pointer text-xl" onClick={() => setShowModal(false)}>✕</button>
          </div>
          <OrderFormFields form={form} setForm={setForm} products={products} />
          <div className="mt-6 flex gap-3">
            <button className="bg-primary text-primary-foreground px-5 py-2.5 rounded-lg text-sm font-semibold cursor-pointer hover:opacity-85" onClick={handleAdd}>Salvar Pedido</button>
            <button className="bg-muted-foreground/10 border border-muted-foreground/25 text-muted-foreground px-5 py-2.5 rounded-lg text-sm font-semibold cursor-pointer hover:opacity-85" onClick={() => setShowModal(false)}>Cancelar</button>
          </div>
        </ModalOverlay>
      )}

      {/* Edit Modal */}
      {editingOrder && (
        <ModalOverlay onClose={() => setEditingOrder(null)}>
          <div className="flex justify-between items-center mb-6">
            <div className="text-lg font-bold">✏️ Editar Pedido — <span className="text-primary text-sm">{editingOrder.idShopee}</span></div>
            <button className="bg-transparent border-none text-muted-foreground cursor-pointer text-xl" onClick={() => setEditingOrder(null)}>✕</button>
          </div>
          <OrderFormFields form={editingOrder} setForm={setEditingOrder} products={products} />
          <div className="mt-6 flex gap-3">
            <button className="bg-primary text-primary-foreground px-5 py-2.5 rounded-lg text-sm font-semibold cursor-pointer hover:opacity-85" onClick={saveEdit}>Salvar Alterações</button>
            <button className="bg-muted-foreground/10 border border-muted-foreground/25 text-muted-foreground px-5 py-2.5 rounded-lg text-sm font-semibold cursor-pointer hover:opacity-85" onClick={() => setEditingOrder(null)}>Cancelar</button>
          </div>
        </ModalOverlay>
      )}

      {deleteTarget && (
        <ConfirmDelete
          message={<>Tem certeza que deseja excluir o pedido <strong className="text-foreground">{deleteTarget.idShopee}</strong> de <strong className="text-foreground">{deleteTarget.comprador}</strong>? Esta ação não pode ser desfeita.</>}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {bulkDeleteOpen && (
        <ConfirmDelete
          message={<>Tem certeza que deseja excluir <strong className="text-foreground">{selectedIds.size}</strong> pedido(s) selecionado(s)? Esta ação não pode ser desfeita.</>}
          onConfirm={confirmBulkDelete}
          onCancel={() => setBulkDeleteOpen(false)}
        />
      )}
    </div>
  );
}
