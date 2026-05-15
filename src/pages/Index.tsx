import { useState } from "react";
import { useProducts } from "@/hooks/useProducts";
import { useOrders } from "@/hooks/useOrders";
import { useAuth } from "@/hooks/useAuth";
import { Calculator } from "@/components/Calculator";
import { Orders } from "@/components/Orders";
import { Financial } from "@/components/Financial";
import { CashFlow } from "@/components/CashFlow";

const NAV_ITEMS = [
  { id: "calculator", icon: "📦", label: "Calculadora" },
  { id: "orders", icon: "📋", label: "Pedidos" },
  { id: "financial", icon: "💰", label: "Financeiro" },
  { id: "cashflow", icon: "🌊", label: "Fluxo de Caixa" },
];

const Index = () => {
  const [section, setSection] = useState("calculator");
  const { products, loading: loadingProducts, addProduct, updateProduct, deleteProduct } = useProducts();
  const { orders, loading: loadingOrders, addOrder, updateOrder, deleteOrder } = useOrders();
  const { displayName, signOut } = useAuth();

  return (
    <div className="flex min-h-screen bg-background font-sans text-foreground">
      {/* Sidebar */}
      <div className="w-[220px] bg-card border-r border-border flex flex-col fixed top-0 left-0 h-screen z-[100] shadow-[4px_0_24px_rgba(0,0,0,0.4)]">
        <div className="px-5 pt-7 pb-6 border-b border-border">
          <div className="text-[13px] font-bold tracking-[0.12em] uppercase text-primary mb-0.5">MktPlace</div>
          <div className="text-[10px] text-muted-foreground/50 tracking-[0.06em]">GESTÃO DE VENDAS</div>
        </div>
        <nav className="flex-1 p-3 flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const active = section === item.id;
            return (
              <div
                key={item.id}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer text-[13px] transition-all border ${
                  active
                    ? "bg-primary/10 text-primary border-primary/20 font-semibold"
                    : "text-muted-foreground border-transparent hover:bg-muted/50"
                }`}
                onClick={() => setSection(item.id)}
              >
                <span className="text-base w-5 text-center">{item.icon}</span>
                <span>{item.label}</span>
              </div>
            );
          })}
        </nav>
        <div className="px-4 py-4 border-t border-border space-y-3">
          <div className="px-1">
            <div className="text-[11px] text-foreground font-semibold truncate">{displayName}</div>
            <div className="text-[10px] text-muted-foreground/50 tracking-[0.06em]">
              <span className="text-primary">● </span>Sistema Ativo
            </div>
          </div>
          <button
            onClick={signOut}
            className="w-full text-[12px] py-2 rounded-lg border border-border text-muted-foreground hover:text-destructive hover:border-destructive/40 transition-colors"
          >
            ⎋ Sair
          </button>
        </div>
      </div>

      {/* Main */}
      <main className="ml-[220px] flex-1 p-8 min-h-screen" key={section}>
        {section === "calculator" && (
          <Calculator products={products} addProduct={addProduct} updateProduct={updateProduct} deleteProduct={deleteProduct} />
        )}
        {section === "orders" && (
          <Orders orders={orders} addOrder={addOrder} updateOrder={updateOrder} deleteOrder={deleteOrder} products={products} />
        )}
        {section === "financial" && <Financial orders={orders} />}
        {section === "cashflow" && <CashFlow orders={orders} />}
      </main>
    </div>
  );
};

export default Index;
