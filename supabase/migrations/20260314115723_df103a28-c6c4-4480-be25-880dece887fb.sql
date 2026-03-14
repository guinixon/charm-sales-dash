
-- Create products table
CREATE TABLE public.products (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL,
  fornecedor NUMERIC NOT NULL DEFAULT 0,
  amazon NUMERIC NOT NULL DEFAULT 0,
  taxa_r NUMERIC NOT NULL DEFAULT 0,
  link TEXT NOT NULL DEFAULT '',
  asin TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create orders table
CREATE TABLE public.orders (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  data TEXT NOT NULL DEFAULT '',
  conta TEXT NOT NULL DEFAULT '',
  id_shopee TEXT NOT NULL DEFAULT '',
  produto TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Processando',
  rastreio TEXT NOT NULL DEFAULT '',
  comprador TEXT NOT NULL DEFAULT '',
  endereco TEXT NOT NULL DEFAULT '',
  pago NUMERIC NOT NULL DEFAULT 0,
  id_amazon TEXT NOT NULL DEFAULT '',
  custo NUMERIC NOT NULL DEFAULT 0,
  taxa_r NUMERIC NOT NULL DEFAULT 0,
  data_recebimento TEXT NOT NULL DEFAULT '',
  status_pag TEXT NOT NULL DEFAULT 'Pendente',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- Allow all access (no auth required for now)
CREATE POLICY "Allow all access to products" ON public.products FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to orders" ON public.orders FOR ALL USING (true) WITH CHECK (true);
