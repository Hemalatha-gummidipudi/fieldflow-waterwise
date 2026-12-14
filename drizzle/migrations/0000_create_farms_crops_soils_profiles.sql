CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  language text NOT NULL DEFAULT 'en',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT TO authenticated USING (id = (select auth.uid()));
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = (select auth.uid()));
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, language)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name'),
    CASE WHEN NEW.raw_user_meta_data ->> 'language' IN ('en', 'hi', 'te')
         THEN NEW.raw_user_meta_data ->> 'language' ELSE 'en' END
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.crops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  kc_ini numeric NOT NULL,
  kc_mid numeric NOT NULL,
  kc_end numeric NOT NULL,
  root_depth_m numeric NOT NULL,
  depletion_fraction numeric NOT NULL,
  stage_ini_days integer NOT NULL,
  stage_dev_days integer NOT NULL,
  stage_mid_days integer NOT NULL,
  stage_late_days integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.crops TO authenticated;
GRANT ALL ON public.crops TO service_role;
ALTER TABLE public.crops ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users read crops" ON public.crops FOR SELECT TO authenticated USING (true);

CREATE TABLE public.soil_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  field_capacity numeric NOT NULL,
  wilting_point numeric NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.soil_types TO authenticated;
GRANT ALL ON public.soil_types TO service_role;
ALTER TABLE public.soil_types ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users read soil types" ON public.soil_types FOR SELECT TO authenticated USING (true);

CREATE TABLE public.farms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL,
  location_name text NOT NULL,
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  area_acres numeric NOT NULL,
  soil_type_id uuid NOT NULL REFERENCES public.soil_types(id),
  crop_id uuid NOT NULL REFERENCES public.crops(id),
  sowing_date date NOT NULL,
  irrigation_method text NOT NULL CHECK (irrigation_method IN ('drip', 'sprinkler', 'flood')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX farms_user_id_created_at_idx ON public.farms (user_id, created_at DESC);
CREATE INDEX farms_soil_type_id_idx ON public.farms (soil_type_id);
CREATE INDEX farms_crop_id_idx ON public.farms (crop_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.farms TO authenticated;
GRANT ALL ON public.farms TO service_role;
ALTER TABLE public.farms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own farms" ON public.farms FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Users add own farms" ON public.farms FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users update own farms" ON public.farms FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users delete own farms" ON public.farms FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

INSERT INTO public.crops (slug, name, kc_ini, kc_mid, kc_end, root_depth_m, depletion_fraction, stage_ini_days, stage_dev_days, stage_mid_days, stage_late_days) VALUES
  ('tomato', 'Tomato', 0.6, 1.15, 0.8, 0.7, 0.4, 30, 40, 45, 30),
  ('cotton', 'Cotton', 0.35, 1.18, 0.6, 1.2, 0.65, 30, 50, 60, 55),
  ('maize', 'Maize', 0.3, 1.2, 0.5, 1.0, 0.55, 20, 35, 40, 30),
  ('groundnut', 'Groundnut', 0.4, 1.15, 0.6, 0.6, 0.5, 25, 35, 45, 25),
  ('wheat', 'Wheat', 0.35, 1.15, 0.35, 1.2, 0.55, 15, 25, 50, 30);

INSERT INTO public.soil_types (slug, name, field_capacity, wilting_point) VALUES
  ('sandy', 'Sandy', 0.12, 0.05),
  ('loam', 'Loam', 0.25, 0.12),
  ('clay', 'Clay', 0.36, 0.22);