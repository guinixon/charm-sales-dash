import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Order } from "@/lib/data";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";

const toOrder = (row: any): Order => ({
  id: row.id,
  data: row.data,
  conta: row.conta,
  idShopee: row.id_shopee,
  produto: row.produto,
  status: row.status,
  rastreio: row.rastreio,
  comprador: row.comprador,
  endereco: row.endereco,
  pago: Number(row.pago),
  idAmazon: row.id_amazon,
  custo: Number(row.custo),
  taxaR: Number(row.taxa_r),
  dataRecebimento: row.data_recebimento,
  statusPag: row.status_pag,
  quantidade: row.quantidade ?? 1,
  createdAt: row.created_at,
});

const toRow = (o: Partial<Order>) => ({
  ...(o.data !== undefined && { data: o.data }),
  ...(o.conta !== undefined && { conta: o.conta }),
  ...(o.idShopee !== undefined && { id_shopee: o.idShopee }),
  ...(o.produto !== undefined && { produto: o.produto }),
  ...(o.status !== undefined && { status: o.status }),
  ...(o.rastreio !== undefined && { rastreio: o.rastreio }),
  ...(o.comprador !== undefined && { comprador: o.comprador }),
  ...(o.endereco !== undefined && { endereco: o.endereco }),
  ...(o.pago !== undefined && { pago: o.pago }),
  ...(o.idAmazon !== undefined && { id_amazon: o.idAmazon }),
  ...(o.custo !== undefined && { custo: o.custo }),
  ...(o.taxaR !== undefined && { taxa_r: o.taxaR }),
  ...(o.dataRecebimento !== undefined && { data_recebimento: o.dataRecebimento }),
  ...(o.statusPag !== undefined && { status_pag: o.statusPag }),
  ...(o.quantidade !== undefined && { quantidade: o.quantidade }),
});

export function useOrders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = useCallback(async () => {
    if (!user) { setOrders([]); setLoading(false); return; }
    const { data, error } = await supabase.from("orders").select("*").order("id");
    if (error) { toast.error("Erro ao carregar pedidos"); return; }
    setOrders((data || []).map(toOrder));
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const addOrder = async (o: Omit<Order, "id">) => {
    if (!user) return;
    const { error } = await supabase.from("orders").insert({ ...toRow(o), user_id: user.id });
    if (error) { toast.error("Erro ao adicionar pedido"); return; }
    toast.success("Pedido adicionado!");
    fetchOrders();
  };

  const updateOrder = async (o: Order) => {
    const { error } = await supabase.from("orders").update(toRow(o)).eq("id", o.id);
    if (error) { toast.error("Erro ao atualizar pedido"); return; }
    toast.success("Pedido atualizado!");
    fetchOrders();
  };

  const deleteOrder = async (id: number) => {
    const { error } = await supabase.from("orders").delete().eq("id", id);
    if (error) { toast.error("Erro ao excluir pedido"); return; }
    toast.success("Pedido excluído!");
    fetchOrders();
  };

  return { orders, loading, addOrder, updateOrder, deleteOrder };
}
