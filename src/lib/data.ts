// ─── Types ────────────────────────────────────────────────────────────────────
export interface Product {
  id: number;
  name: string;
  fornecedor: number;
  amazon: number;
  taxaR: number;
  link: string;
  asin: string;
  variacao?: string;
}

export interface Order {
  id: number;
  data: string;
  conta: string;
  idShopee: string;
  produto: string;
  status: string;
  rastreio: string;
  comprador: string;
  endereco: string;
  pago: number;
  idAmazon: string;
  custo: number;
  taxaR: number;
  dataRecebimento: string;
  statusPag: string;
  quantidade?: number;
  createdAt?: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
export const fmt = (n: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n || 0);
export const fmtPct = (n: number) => `${(n * 100).toFixed(2)}%`;
export const fmtPctRaw = (n: number) => `${Number(n).toFixed(2)}%`;

export const calcProduct = (p: Product) => {
  const taxaR = p.taxaR || 0;
  const lucroR = p.amazon - p.fornecedor - taxaR;
  const margemR = p.amazon > 0 ? lucroR / p.amazon : 0;
  const taxaPct = p.amazon > 0 ? taxaR / p.amazon : 0;
  const precoMin = p.fornecedor * 1.3;
  return { taxaR, lucroR, margemR, precoMin, taxaPct };
};

const ZERO_PROFIT_STATUSES = ["Devolvido", "Cancelado", "Reembolsado"];
export const calcOrderProfit = (o: Order) =>
  ZERO_PROFIT_STATUSES.includes(o.status) ? 0 : o.pago - o.custo - (o.taxaR || 0);

// ─── Tracking Statuses ───────────────────────────────────────────────────────
export const TRACKING_STATUSES = [
  { value: "Processando", label: "⚙️ Processando", color: "text-violet-400", bg: "bg-violet-400/10", border: "border-violet-400/30" },
  { value: "Aguardando Envio", label: "📦 Aguardando Envio", color: "text-muted-foreground", bg: "bg-muted", border: "border-muted-foreground/30" },
  { value: "Em Trânsito", label: "🚚 Em Trânsito", color: "text-sky-400", bg: "bg-sky-400/10", border: "border-sky-400/30" },
  { value: "Saiu para Entrega", label: "🛵 Saiu para Entrega", color: "text-warning", bg: "bg-warning/10", border: "border-warning/30" },
  { value: "A Caminho", label: "📍 A Caminho", color: "text-warning", bg: "bg-warning/10", border: "border-warning/30" },
  { value: "Entregue", label: "✅ Entregue", color: "text-primary", bg: "bg-primary/10", border: "border-primary/30" },
  { value: "Tentativa Falha", label: "⚠️ Tentativa Falha", color: "text-orange-400", bg: "bg-orange-400/10", border: "border-orange-400/30" },
  { value: "Devolvido", label: "↩️ Devolvido", color: "text-destructive", bg: "bg-destructive/10", border: "border-destructive/30" },
  { value: "Cancelado", label: "🚫 Cancelado", color: "text-destructive", bg: "bg-destructive/10", border: "border-destructive/30" },
  { value: "Reembolsado", label: "💰 Reembolsado", color: "text-destructive", bg: "bg-destructive/10", border: "border-destructive/30" },
];

export const getTrackingStatus = (s: string) => TRACKING_STATUSES.find((t) => t.value === s) || TRACKING_STATUSES[0];

// ─── Mock Data ────────────────────────────────────────────────────────────────
export const INIT_PRODUCTS: Product[] = [
  { id: 1, name: "Suporte Articulado Monitor", fornecedor: 89.9, amazon: 189.9, taxaR: 28.49, link: "https://pt.aliexpress.com/item/suporte", asin: "B08XYZ1234" },
  { id: 2, name: "Cabo USB-C 2m Trançado", fornecedor: 12.5, amazon: 49.9, taxaR: 5.99, link: "https://pt.aliexpress.com/item/cabo", asin: "B07ABC5678" },
  { id: 3, name: "Mouse Sem Fio Ergonômico", fornecedor: 45.0, amazon: 119.9, taxaR: 15.59, link: "https://pt.aliexpress.com/item/mouse", asin: "B09DEF9012" },
  { id: 4, name: "Webcam Full HD 1080p", fornecedor: 78.0, amazon: 189.0, taxaR: 28.35, link: "https://pt.aliexpress.com/item/webcam", asin: "B0AGHI3456" },
  { id: 5, name: "Teclado Mecânico Compacto", fornecedor: 120.0, amazon: 229.9, taxaR: 34.49, link: "https://pt.aliexpress.com/item/teclado", asin: "B0BJKL7890" },
];

export const INIT_ORDERS: Order[] = [
  { id: 1, data: "2025-03-01", conta: "Conta Principal", idShopee: "SPE-2025030101", produto: "Suporte Articulado Monitor", status: "Entregue", rastreio: "BR123456789BR", comprador: "Carlos Mendes", endereco: "Rua das Flores, 123 - SP", pago: 189.9, idAmazon: "B08XYZ1234", custo: 89.9, taxaR: 28.49, dataRecebimento: "2025-03-15", statusPag: "Recebido" },
  { id: 2, data: "2025-03-02", conta: "Conta Principal", idShopee: "SPE-2025030201", produto: "Cabo USB-C 2m Trançado", status: "Entregue", rastreio: "BR234567890BR", comprador: "Ana Souza", endereco: "Av. Brasil, 456 - RJ", pago: 49.9, idAmazon: "B07ABC5678", custo: 12.5, taxaR: 5.99, dataRecebimento: "2025-03-18", statusPag: "Recebido" },
  { id: 3, data: "2025-03-03", conta: "Conta Secundária", idShopee: "SPE-2025030301", produto: "Mouse Sem Fio Ergonômico", status: "Saiu para Entrega", rastreio: "BR345678901BR", comprador: "Pedro Lima", endereco: "Rua 7 de Setembro, 789 - BH", pago: 119.9, idAmazon: "B09DEF9012", custo: 45.0, taxaR: 15.59, dataRecebimento: "2025-03-20", statusPag: "Pendente" },
  { id: 4, data: "2025-03-04", conta: "Conta Principal", idShopee: "SPE-2025030401", produto: "Webcam Full HD 1080p", status: "Entregue", rastreio: "BR456789012BR", comprador: "Julia Costa", endereco: "Al. Santos, 321 - SP", pago: 189.0, idAmazon: "B0AGHI3456", custo: 78.0, taxaR: 28.35, dataRecebimento: "2025-03-22", statusPag: "Recebido" },
  { id: 5, data: "2025-03-05", conta: "Conta Secundária", idShopee: "SPE-2025030501", produto: "Teclado Mecânico Compacto", status: "Em Trânsito", rastreio: "BR567890123BR", comprador: "Rodrigo Alves", endereco: "R. Augusta, 654 - SP", pago: 229.9, idAmazon: "B0BJKL7890", custo: 120.0, taxaR: 34.49, dataRecebimento: "2025-03-25", statusPag: "Pendente" },
  { id: 6, data: "2025-03-06", conta: "Conta Principal", idShopee: "SPE-2025030601", produto: "Cabo USB-C 2m Trançado", status: "Entregue", rastreio: "BR678901234BR", comprador: "Fernanda Rocha", endereco: "Rua XV, 111 - CTB", pago: 49.9, idAmazon: "B07ABC5678", custo: 12.5, taxaR: 5.99, dataRecebimento: "2025-03-19", statusPag: "Recebido" },
  { id: 7, data: "2025-03-07", conta: "Conta Principal", idShopee: "SPE-2025030701", produto: "Mouse Sem Fio Ergonômico", status: "Processando", rastreio: "BR789012345BR", comprador: "Lucas Barbosa", endereco: "Av. Paulista, 999 - SP", pago: 119.9, idAmazon: "B09DEF9012", custo: 45.0, taxaR: 15.59, dataRecebimento: "2025-03-21", statusPag: "Pendente" },
  { id: 8, data: "2025-03-08", conta: "Conta Secundária", idShopee: "SPE-2025030801", produto: "Suporte Articulado Monitor", status: "Entregue", rastreio: "BR890123456BR", comprador: "Marcela Nunes", endereco: "R. Consolação, 222 - SP", pago: 189.9, idAmazon: "B08XYZ1234", custo: 89.9, taxaR: 28.49, dataRecebimento: "2025-03-16", statusPag: "Recebido" },
];

export const ORDER_FIELDS: [string, keyof Order, string][] = [
  ["Data do Pedido", "data", "date"],
  ["Conta Utilizada", "conta", "text"],
  ["ID Pedido (Shopee)", "idShopee", "text"],
  ["Nome do Produto", "produto", "text"],
  ["Código de Rastreio", "rastreio", "text"],
  ["Nome do Comprador", "comprador", "text"],
  ["Endereço", "endereco", "text"],
  ["Preço Pago (R$)", "pago", "number"],
  ["ID Pedido (Amazon)", "idAmazon", "text"],
  ["Custo do Produto (R$)", "custo", "number"],
  ["Taxa Amazon (R$)", "taxaR", "number"],
  ["Data Prev. Recebimento", "dataRecebimento", "date"],
];

export const todayISO = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

export const EMPTY_ORDER = {
  data: "", conta: "", idShopee: "", produto: "", status: "Processando",
  rastreio: "", comprador: "", endereco: "", pago: "", idAmazon: "",
  custo: "", taxaR: "", dataRecebimento: "", statusPag: "Pendente", quantidade: 1,
};

export const makeEmptyOrder = () => ({ ...EMPTY_ORDER, data: todayISO() });

export type PeriodFilter = "todos" | "dia" | "mes" | "ano" | "personalizado";

export const filterOrdersByPeriod = (
  orders: Order[],
  period: PeriodFilter,
  from?: string,
  to?: string,
): Order[] => {
  if (period === "todos") return orders;
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();
  return orders.filter((o) => {
    if (!o.data) return false;
    if (period === "personalizado") {
      if (from && o.data < from) return false;
      if (to && o.data > to) return false;
      return true;
    }
    const [oy, om, od] = o.data.split("-").map(Number);
    if (period === "ano") return oy === y;
    if (period === "mes") return oy === y && om === m + 1;
    if (period === "dia") return oy === y && om === m + 1 && od === d;
    return true;
  });
};

export const filterOrdersByPeriod = (orders: Order[], period: PeriodFilter): Order[] => {
  if (period === "todos") return orders;
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();
  return orders.filter((o) => {
    if (!o.data) return false;
    const [oy, om, od] = o.data.split("-").map(Number);
    if (period === "ano") return oy === y;
    if (period === "mes") return oy === y && om === m + 1;
    if (period === "dia") return oy === y && om === m + 1 && od === d;
    return true;
  });
};
