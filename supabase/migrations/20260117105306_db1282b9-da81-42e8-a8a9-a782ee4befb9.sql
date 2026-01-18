-- Fix search_path for update_updated_at function
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Fix search_path for generate_resi function
CREATE OR REPLACE FUNCTION public.generate_resi()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_resi TEXT;
  resi_exists BOOLEAN;
BEGIN
  LOOP
    new_resi := 'EXP' || TO_CHAR(NOW(), 'YYYYMMDD') || LPAD(FLOOR(RANDOM() * 100000)::TEXT, 5, '0');
    SELECT EXISTS(SELECT 1 FROM public.shipments WHERE resi = new_resi) INTO resi_exists;
    EXIT WHEN NOT resi_exists;
  END LOOP;
  RETURN new_resi;
END;
$$;