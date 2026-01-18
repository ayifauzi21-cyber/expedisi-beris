-- Create app_settings table for storing app name and logo
CREATE TABLE public.app_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  app_name text NOT NULL DEFAULT 'ExpediPro',
  logo_url text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- Allow everyone to read app settings (public info)
CREATE POLICY "Anyone can view app settings"
ON public.app_settings
FOR SELECT
USING (true);

-- Only admin can update app settings
CREATE POLICY "Admin can update app settings"
ON public.app_settings
FOR UPDATE
USING (is_admin(auth.uid()));

-- Only admin can insert app settings
CREATE POLICY "Admin can insert app settings"
ON public.app_settings
FOR INSERT
WITH CHECK (is_admin(auth.uid()));

-- Create trigger for updated_at
CREATE TRIGGER update_app_settings_updated_at
BEFORE UPDATE ON public.app_settings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();

-- Insert default settings
INSERT INTO public.app_settings (app_name, logo_url) VALUES ('ExpediPro', NULL);

-- Create storage bucket for app logo
INSERT INTO storage.buckets (id, name, public) VALUES ('app-assets', 'app-assets', true);

-- Storage policies for app-assets bucket
CREATE POLICY "Public can view app assets"
ON storage.objects
FOR SELECT
USING (bucket_id = 'app-assets');

CREATE POLICY "Admin can upload app assets"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'app-assets' AND is_admin(auth.uid()));

CREATE POLICY "Admin can update app assets"
ON storage.objects
FOR UPDATE
USING (bucket_id = 'app-assets' AND is_admin(auth.uid()));

CREATE POLICY "Admin can delete app assets"
ON storage.objects
FOR DELETE
USING (bucket_id = 'app-assets' AND is_admin(auth.uid()));