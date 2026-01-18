-- Create enum for user roles
CREATE TYPE public.app_role AS ENUM ('admin', 'staff', 'courier');

-- Create enum for shipment status
CREATE TYPE public.shipment_status AS ENUM ('pending', 'picked_up', 'in_transit', 'out_for_delivery', 'delivered', 'failed', 'returned');

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create user_roles table (separate from profiles for security)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL DEFAULT 'staff',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  UNIQUE(user_id)
);

-- Create shipments table
CREATE TABLE public.shipments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resi TEXT NOT NULL UNIQUE,
  sender_name TEXT NOT NULL,
  sender_phone TEXT NOT NULL,
  sender_address TEXT NOT NULL,
  receiver_name TEXT NOT NULL,
  receiver_phone TEXT NOT NULL,
  receiver_address TEXT NOT NULL,
  weight DECIMAL(10,2),
  description TEXT,
  status shipment_status NOT NULL DEFAULT 'pending',
  courier_id UUID REFERENCES auth.users(id),
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create shipment_history table for tracking
CREATE TABLE public.shipment_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id UUID NOT NULL REFERENCES public.shipments(id) ON DELETE CASCADE,
  status shipment_status NOT NULL,
  note TEXT,
  updated_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX idx_shipments_resi ON public.shipments(resi);
CREATE INDEX idx_shipments_courier ON public.shipments(courier_id);
CREATE INDEX idx_shipments_status ON public.shipments(status);
CREATE INDEX idx_shipment_history_shipment ON public.shipment_history(shipment_id);

-- Helper function: Check if user is admin
CREATE OR REPLACE FUNCTION public.is_admin(user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = $1 AND role = 'admin'
  )
$$;

-- Helper function: Check if user is staff
CREATE OR REPLACE FUNCTION public.is_staff(user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = $1 AND role = 'staff'
  )
$$;

-- Helper function: Check if user is courier
CREATE OR REPLACE FUNCTION public.is_courier(user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = $1 AND role = 'courier'
  )
$$;

-- Helper function: Get user role
CREATE OR REPLACE FUNCTION public.get_user_role(user_id UUID)
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role::TEXT FROM public.user_roles
  WHERE user_roles.user_id = $1
  LIMIT 1
$$;

-- Helper function: Check if user is assigned courier for shipment
CREATE OR REPLACE FUNCTION public.is_shipment_courier(shipment_id UUID, user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.shipments
    WHERE shipments.id = $1 AND shipments.courier_id = $2
  )
$$;

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipment_history ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Admin can view all profiles"
  ON public.profiles FOR SELECT
  USING (public.is_admin(auth.uid()));

CREATE POLICY "Staff can view all profiles"
  ON public.profiles FOR SELECT
  USING (public.is_staff(auth.uid()));

CREATE POLICY "Courier can view all profiles"
  ON public.profiles FOR SELECT
  USING (public.is_courier(auth.uid()));

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Admin can update all profiles"
  ON public.profiles FOR UPDATE
  USING (public.is_admin(auth.uid()));

-- User roles policies
CREATE POLICY "Admin can view all roles"
  ON public.user_roles FOR SELECT
  USING (public.is_admin(auth.uid()));

CREATE POLICY "Users can view own role"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admin can manage roles"
  ON public.user_roles FOR ALL
  USING (public.is_admin(auth.uid()));

-- Shipments policies
CREATE POLICY "Admin can do everything with shipments"
  ON public.shipments FOR ALL
  USING (public.is_admin(auth.uid()));

CREATE POLICY "Staff can view all shipments"
  ON public.shipments FOR SELECT
  USING (public.is_staff(auth.uid()));

CREATE POLICY "Staff can create shipments"
  ON public.shipments FOR INSERT
  WITH CHECK (public.is_staff(auth.uid()));

CREATE POLICY "Staff can update shipments"
  ON public.shipments FOR UPDATE
  USING (public.is_staff(auth.uid()));

CREATE POLICY "Courier can view assigned shipments"
  ON public.shipments FOR SELECT
  USING (public.is_courier(auth.uid()) AND courier_id = auth.uid());

CREATE POLICY "Courier can update assigned shipments"
  ON public.shipments FOR UPDATE
  USING (public.is_courier(auth.uid()) AND courier_id = auth.uid());

CREATE POLICY "Public can view shipment by resi"
  ON public.shipments FOR SELECT
  USING (true);

-- Shipment history policies
CREATE POLICY "Admin can do everything with history"
  ON public.shipment_history FOR ALL
  USING (public.is_admin(auth.uid()));

CREATE POLICY "Staff can view all history"
  ON public.shipment_history FOR SELECT
  USING (public.is_staff(auth.uid()));

CREATE POLICY "Staff can create history"
  ON public.shipment_history FOR INSERT
  WITH CHECK (public.is_staff(auth.uid()));

CREATE POLICY "Courier can view assigned shipment history"
  ON public.shipment_history FOR SELECT
  USING (
    public.is_courier(auth.uid()) AND 
    public.is_shipment_courier(shipment_id, auth.uid())
  );

CREATE POLICY "Courier can create history for assigned shipments"
  ON public.shipment_history FOR INSERT
  WITH CHECK (
    public.is_courier(auth.uid()) AND 
    public.is_shipment_courier(shipment_id, auth.uid())
  );

CREATE POLICY "Public can view history by shipment"
  ON public.shipment_history FOR SELECT
  USING (true);

-- Function to auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)), NEW.email);
  RETURN NEW;
END;
$$;

-- Trigger to auto-create profile
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_shipments_updated_at
  BEFORE UPDATE ON public.shipments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

-- Function to auto-create history on status change
CREATE OR REPLACE FUNCTION public.handle_shipment_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO public.shipment_history (shipment_id, status, updated_by)
    VALUES (NEW.id, NEW.status, auth.uid());
  END IF;
  RETURN NEW;
END;
$$;

-- Trigger for auto-history on status change
CREATE TRIGGER on_shipment_status_change
  AFTER UPDATE ON public.shipments
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_shipment_status_change();

-- Function to generate resi number
CREATE OR REPLACE FUNCTION public.generate_resi()
RETURNS TEXT
LANGUAGE plpgsql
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