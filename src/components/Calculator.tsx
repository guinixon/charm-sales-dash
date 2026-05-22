import { useState, useMemo } from "react";
import { type Product, calcProduct, fmt, fmtPct, fmtPctRaw } from "@/lib/data";
import { ConfirmDelete } from "./ConfirmDelete";
import { ModalOverlay } from "./ModalOverlay";

interface CalculatorProps {
  products: Product[];
  addProduct: (p: Omit<Product, "id">) => Promise<void>;
  updateProduct: (p: Product) => Promise<void>;
  deleteProduct: (id: number) => Promise<void>;
}

const PRODUCT_FIELDS: [string, string, string][] = [
  ["Nome do Produto", "name", "text"],
  ["Variação (ex: cinza - M)", "variacao", "text"],
  ["Preço Fornecedor (R$)", "fornecedor", "number"],
  ["Preço Venda Amazon (R$)", "amazon", "number"],
  ["Taxa Amazon (R$)", "taxaR", "number"],
  ["Frete Amazon Recebido (R$)", "freteAmazon", "number"],
  ["Frete Shopee Pago (R$)", "freteShopee", "number"],
  ["Link do Fornecedor", "link", "text"],
  ["ASIN", "asin", "text"],
];

export function Calculator({ products, addProduct, updateProduct, deleteProduct }: CalculatorProps) {
  const empty = { name: "", variacao: "", fornecedor: "", amazon: "", taxaR: "", freteAmazon: "", freteShopee: "", link: "", asin: "" };
  const [form, setForm] = useState<Record<string, string>>(empty);
  const [simMode, setSimMode] = useState<"margin" | "price">("margin");
  const [simInput, setSimInput] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [sortBy, setSortBy] = useState<"alpha" | "id">("id");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const sortedProducts = useMemo(() => {
    const list = [...products];
    list.sort((a, b) => {
      let cmp = 0;
      if (sortBy === "alpha") {
        cmp = a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" });
      } else {
        cmp = a.id - b.id;
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
    return list;
  }, [products, sortBy, sortDir]);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedId) || products[0],
    [products, selectedId]
  );

  const simResult = useMemo(() => {
    if (!selectedProduct || !simInput) return null;
    const { taxaPct } = calcProduct(selectedProduct);
    if (simMode === "margin") {
      const m = parseFloat(simInput) / 100;
      const suggestedPrice = selectedProduct.fornecedor / (1 - taxaPct - m);
      return { label: "Preço Sugerido de Venda", value: fmt(suggestedPrice) };
    } else {
      const price = parseFloat(simInput);
      const lucroR = price - selectedProduct.fornecedor - (selectedProduct.taxaR || 0);
      const margin = price > 0 ? (lucroR / price) * 100 : 0;
      return { label: "Margem Resultante", value: fmtPctRaw(margin) };
    }
  }, [selectedProduct, simMode, simInput]);

  const handleAdd = async () => {
    if (!form.name || !form.fornecedor) return;
    await addProduct({ name: form.name, variacao: form.variacao, fornecedor: +form.fornecedor, amazon: +form.amazon, taxaR: +form.taxaR, freteAmazon: +form.freteAmazon, freteShopee: +form.freteShopee, link: form.link, asin: form.asin });
    setForm(empty);
  };

  const saveEdit = async () => {
    if (!editingProduct.name || !editingProduct.fornecedor) return;
    await updateProduct({ ...editingProduct, fornecedor: +editingProduct.fornecedor, amazon: +editingProduct.amazon, taxaR: +editingProduct.taxaR, freteAmazon: +editingProduct.freteAmazon, freteShopee: +editingProduct.freteShopee });
    setEditingProduct(null);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteProduct(deleteTarget.id);
    if (selectedId === deleteTarget.id) setSelectedId(null);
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
    if (selectedIds.size === sortedProducts.length && sortedProducts.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(sortedProducts.map((p) => p.id)));
    }
  };

  const confirmBulkDelete = async () => {
    const ids = Array.from(selectedIds);
    for (const id of ids) {
      await deleteProduct(id);
      if (selectedId === id) setSelectedId(null);
    }
    setSelectedIds(new Set());
    setBulkDeleteOpen(false);
  };

  return (
    <div className="animate-fade-in">
      <h1 className="text-xl font-bold text-foreground mb-1">Calculadora de Preços</h1>
      <p className="text-sm text-muted-foreground mb-7">Amazon — Análise de Margem e Rentabilidade por Produto</p>

      {/* Add Product Form */}
      <div className="bg-card border border-border rounded-xl p-5 mb-6">
        <div className="text-sm font-semibold text-muted-foreground mb-4">➕ Novo Produto</div>
        <div className="grid grid-cols-3 gap-3 mb-3">
          {PRODUCT_FIELDS.map(([label, key, type]) => {
            const isTaxa = key === "taxaR";
            const taxaPctHint =
              isTaxa && +form.amazon > 0 && +form.taxaR > 0
                ? ((+form.taxaR / +form.amazon) * 100).toFixed(2) + "% do preço de venda"
                : null;
            return (
              <div key={key}>
                <label className="text-xs text-muted-foreground mb-1 block font-medium">{label}</label>
                <input
                  type={type}
                  value={form[key]}
                  className="w-full bg-secondary border border-border rounded-lg px-3 py-2 text-foreground text-sm font-mono outline-none transition-colors focus:border-primary"
                  placeholder={type === "number" ? "0.00" : ""}
                  onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                />
                {isTaxa && (
                  <div className={`mt-1 text-[11px] font-mono min-h-[16px] transition-colors ${taxaPctHint ? "text-warning" : "text-muted-foreground/30"}`}>
                    {taxaPctHint || "≈ 0.00% do preço de venda"}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <button
          className="bg-primary text-primary-foreground px-5 py-2.5 rounded-lg cursor-pointer text-sm font-semibold transition-all hover:opacity-85"
          onClick={handleAdd}
        >
          Adicionar Produto
        </button>
      </div>

      {/* Products Table */}
      <div className="bg-card border border-border rounded-xl p-5 mb-6 overflow-x-auto">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="text-sm font-semibold text-muted-foreground">📦 Produtos Cadastrados</div>
            {selectedIds.size > 0 && (
              <button
                className="bg-destructive/10 border border-destructive/25 text-destructive px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer hover:opacity-85"
                onClick={() => setBulkDeleteOpen(true)}
              >
                🗑️ Excluir selecionados ({selectedIds.size})
              </button>
            )}
          </div>
          <div className="flex gap-2 items-center">
            <label className="text-xs text-muted-foreground font-medium">Ordenar:</label>
            <select
              className="bg-secondary border border-border rounded-lg px-3 py-2 text-foreground text-sm font-mono outline-none focus:border-primary w-auto"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "alpha" | "id")}
            >
              <option value="id">📅 Ordem de cadastro</option>
              <option value="alpha">🔤 Nome (A-Z)</option>
            </select>
            <button
              className="bg-secondary border border-border rounded-lg px-3 py-2 text-foreground text-sm font-mono cursor-pointer hover:border-primary transition-colors"
              onClick={() => setSortDir(d => d === "asc" ? "desc" : "asc")}
              title={sortDir === "asc" ? "Crescente" : "Decrescente"}
            >
              {sortDir === "asc" ? "↑ Crescente" : "↓ Decrescente"}
            </button>
          </div>
        </div>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className="text-left px-3.5 py-2.5 border-b border-border w-8">
                <input
                  type="checkbox"
                  checked={sortedProducts.length > 0 && selectedIds.size === sortedProducts.length}
                  onChange={toggleSelectAll}
                  className="cursor-pointer accent-primary"
                />
              </th>
              {["Produto", "ASIN", "Fornec.", "Venda", "Taxa Amz.", "Frete Amz.", "Frete Shp.", "Margem %", "Margem R$", "Preço Mín.", "Lucro/Prej.", "Ações"].map((h) => (
                <th key={h} className="text-left px-3.5 py-2.5 text-[11px] font-semibold tracking-wider uppercase text-muted-foreground border-b border-border">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sortedProducts.map((p) => {
              const { taxaR, lucroR, margemR, precoMin } = calcProduct(p);
              const profit = lucroR >= 0;
              return (
                <tr key={p.id} className={`hover:bg-foreground/[0.015] ${selectedId === p.id ? "bg-primary/[0.04]" : selectedIds.has(p.id) ? "bg-primary/[0.04]" : ""}`}>
                  <td className="px-3.5 py-3 border-b border-border/50">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(p.id)}
                      onChange={() => toggleSelect(p.id)}
                      className="cursor-pointer accent-primary"
                    />
                  </td>
                  <td className="px-3.5 py-3 text-sm font-medium font-sans max-w-[180px] border-b border-border/50">
                    {p.name}
                    {p.variacao && <div className="text-[11px] text-muted-foreground font-normal mt-0.5">{p.variacao}</div>}
                  </td>
                  <td className="px-3.5 py-3 text-[11px] font-mono text-muted-foreground border-b border-border/50">{p.asin}</td>
                  <td
                    className="px-3.5 py-3 text-sm font-mono border-b border-border/50 cursor-pointer hover:text-primary transition-colors"
                    title={p.link ? "Clique para copiar link do fornecedor" : ""}
                    onClick={() => {
                      if (p.link) {
                        navigator.clipboard.writeText(p.link);
                        import("sonner").then(({ toast }) => toast.success("Link do fornecedor copiado!"));
                      }
                    }}
                  >
                    {fmt(p.fornecedor)}
                  </td>
                  <td className={`px-3.5 py-3 text-sm font-mono border-b border-border/50 ${p.amazon < precoMin ? "text-destructive font-semibold" : ""}`}>{fmt(p.amazon)}</td>
                  <td className="px-3.5 py-3 text-sm font-mono text-destructive border-b border-border/50">
                    <div>{fmt(taxaR)}</div>
                    <div className="text-[10px] text-destructive/70 mt-0.5">
                      {p.amazon > 0 ? ((taxaR / p.amazon) * 100).toFixed(2) + "%" : "—"}
                    </div>
                  </td>
                  <td className="px-3.5 py-3 text-sm font-mono text-muted-foreground border-b border-border/50">{fmt(p.freteAmazon || 0)}</td>
                  <td className="px-3.5 py-3 text-sm font-mono text-muted-foreground border-b border-border/50">{fmt(p.freteShopee || 0)}</td>
                  <td className={`px-3.5 py-3 text-sm font-mono border-b border-border/50 ${profit ? "text-profit" : "text-loss"}`}>{fmtPct(margemR)}</td>
                  <td className={`px-3.5 py-3 text-sm font-mono border-b border-border/50 ${profit ? "text-profit" : "text-loss"}`}>{fmt(lucroR)}</td>
                  <td className="px-3.5 py-3 text-sm font-mono text-warning border-b border-border/50">{fmt(precoMin)}</td>
                  <td className="px-3.5 py-3 border-b border-border/50">
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${profit ? "bg-primary/10 text-profit border border-primary/20" : "bg-destructive/10 text-loss border border-destructive/20"}`}>
                      {profit ? "+" : ""}{fmt(lucroR)}
                    </span>
                  </td>
                  <td className="px-3.5 py-3 border-b border-border/50 whitespace-nowrap">
                    <div className="flex gap-1.5">
                      <button className="bg-primary/10 border border-primary/25 text-primary px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer hover:opacity-85" onClick={() => setSelectedId(p.id)}>Simular</button>
                      <button className="bg-warning/10 border border-warning/25 text-warning px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer hover:opacity-85" onClick={() => setEditingProduct({ ...p })}>✏️</button>
                      <button className="bg-destructive/10 border border-destructive/25 text-destructive px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer hover:opacity-85" onClick={() => setDeleteTarget(p)}>🗑️</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Simulator */}
      <div className="bg-card border border-border rounded-xl p-5">
        <div className="text-sm font-semibold text-muted-foreground mb-4">🔬 Simulador de Preços</div>
        {selectedProduct && (
          <div className="mb-4 px-4 py-3 bg-background rounded-lg border border-border">
            <span className="text-xs text-muted-foreground">Produto selecionado: </span>
            <span className="text-sm font-semibold text-primary">{selectedProduct.name}</span>
            <span className="text-xs text-muted-foreground ml-4">Fornecedor: {fmt(selectedProduct.fornecedor)} · Taxa Amazon: {fmt(selectedProduct.taxaR)}</span>
          </div>
        )}
        <div className="flex gap-3 mb-5">
          {[
            ["margin" as const, "📐 Simular por Margem Desejada"],
            ["price" as const, "💰 Simular por Preço Desejado"],
          ].map(([m, label]) => (
            <button
              key={m}
              className={`px-5 py-2.5 rounded-lg text-sm font-semibold cursor-pointer transition-all ${
                simMode === m
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted-foreground/10 border border-muted-foreground/25 text-muted-foreground"
              }`}
              onClick={() => { setSimMode(m as "margin" | "price"); setSimInput(""); }}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex gap-4 items-end">
          <div className="flex-1">
            <label className="text-xs text-muted-foreground mb-1 block font-medium">
              {simMode === "margin" ? "Margem Desejada (%)" : "Preço Desejado de Venda (R$)"}
            </label>
            <input
              type="number"
              className="w-full bg-secondary border border-border rounded-lg px-3 py-2 text-foreground text-sm font-mono outline-none focus:border-primary"
              value={simInput}
              placeholder="Ex: 30"
              onChange={(e) => setSimInput(e.target.value)}
            />
          </div>
          {simResult && (
            <div className="bg-background border border-border rounded-xl px-6 py-3.5 min-w-[220px]">
              <div className="text-[11px] font-semibold tracking-wider uppercase text-muted-foreground mb-2">{simResult.label}</div>
              <div className="text-2xl font-bold text-primary font-mono">{simResult.value}</div>
            </div>
          )}
        </div>
      </div>

      {/* Edit Product Modal */}
      {editingProduct && (
        <ModalOverlay onClose={() => setEditingProduct(null)}>
          <div className="flex justify-between items-center mb-6">
            <div className="text-lg font-bold">✏️ Editar Produto</div>
            <button className="bg-transparent border-none text-muted-foreground cursor-pointer text-xl" onClick={() => setEditingProduct(null)}>✕</button>
          </div>
          <div className="grid grid-cols-6 gap-3.5">
            {PRODUCT_FIELDS.map(([label, key, type]) => {
              const isTaxa = key === "taxaR";
              const taxaPctHint =
                isTaxa && +editingProduct.amazon > 0 && +editingProduct.taxaR > 0
                  ? ((+editingProduct.taxaR / +editingProduct.amazon) * 100).toFixed(2) + "% do preço de venda"
                  : null;
              return (
                <div key={key}>
                  <label className="text-xs text-muted-foreground mb-1 block font-medium">{label}</label>
                  <input
                    type={type}
                    className="w-full bg-secondary border border-border rounded-lg px-3 py-2 text-foreground text-sm font-mono outline-none focus:border-primary"
                    value={editingProduct[key] ?? ""}
                    onChange={(e) => setEditingProduct((p: any) => ({ ...p, [key]: e.target.value }))}
                  />
                  {isTaxa && (
                    <div className={`mt-1 text-[11px] font-mono min-h-[16px] ${taxaPctHint ? "text-warning" : "text-muted-foreground/30"}`}>
                      {taxaPctHint || "≈ 0.00% do preço de venda"}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-6 flex gap-3">
            <button className="bg-primary text-primary-foreground px-5 py-2.5 rounded-lg text-sm font-semibold cursor-pointer hover:opacity-85" onClick={saveEdit}>Salvar Alterações</button>
            <button className="bg-muted-foreground/10 border border-muted-foreground/25 text-muted-foreground px-5 py-2.5 rounded-lg text-sm font-semibold cursor-pointer hover:opacity-85" onClick={() => setEditingProduct(null)}>Cancelar</button>
          </div>
        </ModalOverlay>
      )}

      {deleteTarget && (
        <ConfirmDelete
          message={<>Tem certeza que deseja excluir o produto <strong className="text-foreground">{deleteTarget.name}</strong>? Esta ação não pode ser desfeita.</>}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {bulkDeleteOpen && (
        <ConfirmDelete
          message={<>Tem certeza que deseja excluir <strong className="text-foreground">{selectedIds.size}</strong> produto(s) selecionado(s)? Esta ação não pode ser desfeita.</>}
          onConfirm={confirmBulkDelete}
          onCancel={() => setBulkDeleteOpen(false)}
        />
      )}
    </div>
  );
}
