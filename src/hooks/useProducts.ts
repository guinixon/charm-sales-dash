import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Product } from "@/lib/data";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";

const toProduct = (row: any): Product => ({
  id: row.id,
  name: row.name,
  fornecedor: Number(row.fornecedor),
  amazon: Number(row.amazon),
  taxaR: Number(row.taxa_r),
  link: row.link,
  asin: row.asin,
  variacao: row.variacao ?? "",
  freteAmazon: row.frete_amazon != null ? Number(row.frete_amazon) : 0,
  freteShopee: row.frete_shopee != null ? Number(row.frete_shopee) : 0,
});

const toRow = (p: Partial<Product>) => ({
  ...(p.name !== undefined && { name: p.name }),
  ...(p.fornecedor !== undefined && { fornecedor: p.fornecedor }),
  ...(p.amazon !== undefined && { amazon: p.amazon }),
  ...(p.taxaR !== undefined && { taxa_r: p.taxaR }),
  ...(p.link !== undefined && { link: p.link }),
  ...(p.asin !== undefined && { asin: p.asin }),
  ...(p.variacao !== undefined && { variacao: p.variacao }),
  ...(p.freteAmazon !== undefined && { frete_amazon: p.freteAmazon }),
  ...(p.freteShopee !== undefined && { frete_shopee: p.freteShopee }),
});

export function useProducts() {
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchProducts = useCallback(async () => {
    if (!user) { setProducts([]); setLoading(false); return; }
    const { data, error } = await supabase.from("products").select("*").order("id");
    if (error) { toast.error("Erro ao carregar produtos"); return; }
    setProducts((data || []).map(toProduct));
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const addProduct = async (p: Omit<Product, "id">) => {
    if (!user) return;
    const { error } = await supabase.from("products").insert({ ...toRow(p), user_id: user.id });
    if (error) { toast.error("Erro ao adicionar produto"); return; }
    toast.success("Produto adicionado!");
    fetchProducts();
  };

  const updateProduct = async (p: Product) => {
    const { error } = await supabase.from("products").update(toRow(p)).eq("id", p.id);
    if (error) { toast.error("Erro ao atualizar produto"); return; }
    toast.success("Produto atualizado!");
    fetchProducts();
  };

  const deleteProduct = async (id: number) => {
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) { toast.error("Erro ao excluir produto"); return; }
    toast.success("Produto excluído!");
    fetchProducts();
  };

  return { products, loading, addProduct, updateProduct, deleteProduct };
}
