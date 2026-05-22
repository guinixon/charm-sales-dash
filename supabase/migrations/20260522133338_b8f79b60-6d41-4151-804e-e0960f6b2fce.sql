ALTER TABLE public.products
ADD COLUMN frete_amazon numeric NOT NULL DEFAULT 0,
ADD COLUMN frete_shopee numeric NOT NULL DEFAULT 0;