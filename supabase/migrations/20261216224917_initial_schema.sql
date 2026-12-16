-- =========================================================
-- SalonDesk - Initial schema
-- PostgreSQL / Supabase
-- =========================================================

-- ENUMS
CREATE TYPE public.membership_role AS ENUM ('OWNER', 'ADMIN', 'STAFF');

CREATE TYPE public.appointment_status AS ENUM (
  'SCHEDULED',
  'CONFIRMED',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW'
);

-- =========================================================
-- TABLES
-- =========================================================

CREATE TABLE public.salons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  phone text,
  email text,
  address text,
  timezone text NOT NULL DEFAULT 'Europe/Rome',
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES public.salons(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.membership_role NOT NULL DEFAULT 'STAFF',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT memberships_salon_user_unique UNIQUE (salon_id, user_id),
  CONSTRAINT memberships_id_salon_unique UNIQUE (id, salon_id)
);

CREATE TABLE public.customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES public.salons(id) ON DELETE CASCADE,
  first_name text NOT NULL,
  last_name text,
  phone text,
  email text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT customers_id_salon_unique UNIQUE (id, salon_id)
);

CREATE TABLE public.services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES public.salons(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  duration_minutes integer NOT NULL,
  price numeric(10,2) NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT services_duration_positive CHECK (duration_minutes > 0),
  CONSTRAINT services_price_nonnegative CHECK (price >= 0),
  CONSTRAINT services_id_salon_unique UNIQUE (id, salon_id)
);

CREATE TABLE public.appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES public.salons(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL,
  staff_id uuid,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  status public.appointment_status NOT NULL DEFAULT 'SCHEDULED',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT appointments_valid_period CHECK (ends_at > starts_at),
  CONSTRAINT appointments_id_salon_unique UNIQUE (id, salon_id),
  CONSTRAINT appointments_customer_same_salon
    FOREIGN KEY (customer_id, salon_id)
    REFERENCES public.customers(id, salon_id) ON DELETE RESTRICT,
  CONSTRAINT appointments_staff_same_salon
    FOREIGN KEY (staff_id, salon_id)
    REFERENCES public.memberships(id, salon_id) ON DELETE SET NULL (staff_id)
);

CREATE TABLE public.appointment_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL,
  appointment_id uuid NOT NULL,
  service_id uuid NOT NULL,
  service_name text NOT NULL,
  unit_price numeric(10,2) NOT NULL,
  duration_minutes integer NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  CONSTRAINT appointment_services_price_nonnegative CHECK (unit_price >= 0),
  CONSTRAINT appointment_services_duration_positive CHECK (duration_minutes > 0),
  CONSTRAINT appointment_services_quantity_positive CHECK (quantity > 0),
  CONSTRAINT appointment_services_appointment_same_salon
    FOREIGN KEY (appointment_id, salon_id)
    REFERENCES public.appointments(id, salon_id) ON DELETE CASCADE,
  CONSTRAINT appointment_services_service_same_salon
    FOREIGN KEY (service_id, salon_id)
    REFERENCES public.services(id, salon_id) ON DELETE RESTRICT
);

CREATE TABLE public.staff_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  membership_id uuid NOT NULL,
  salon_id uuid NOT NULL,
  day_of_week integer NOT NULL,
  start_minute integer NOT NULL,
  end_minute integer NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  CONSTRAINT staff_schedules_day_valid CHECK (day_of_week BETWEEN 0 AND 6),
  CONSTRAINT staff_schedules_start_valid CHECK (start_minute BETWEEN 0 AND 1439),
  CONSTRAINT staff_schedules_end_valid CHECK (end_minute BETWEEN 1 AND 1440),
  CONSTRAINT staff_schedules_valid_period CHECK (end_minute > start_minute),
  CONSTRAINT staff_schedules_membership_same_salon
    FOREIGN KEY (membership_id, salon_id)
    REFERENCES public.memberships(id, salon_id) ON DELETE CASCADE
);

CREATE TABLE public.time_off (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  membership_id uuid NOT NULL,
  salon_id uuid NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT time_off_valid_period CHECK (ends_at > starts_at),
  CONSTRAINT time_off_membership_same_salon
    FOREIGN KEY (membership_id, salon_id)
    REFERENCES public.memberships(id, salon_id) ON DELETE CASCADE
);

-- =========================================================
-- INDEXES
-- =========================================================

CREATE INDEX memberships_user_id_idx ON public.memberships(user_id);

CREATE INDEX customers_salon_name_idx
  ON public.customers(salon_id, first_name, last_name);

CREATE INDEX customers_salon_phone_idx
  ON public.customers(salon_id, phone);

CREATE INDEX services_salon_active_idx
  ON public.services(salon_id, is_active);

CREATE INDEX appointments_salon_starts_idx
  ON public.appointments(salon_id, starts_at);

CREATE INDEX appointments_salon_customer_idx
  ON public.appointments(salon_id, customer_id);

CREATE INDEX appointments_staff_starts_idx
  ON public.appointments(staff_id, starts_at);

CREATE INDEX appointment_services_appointment_idx
  ON public.appointment_services(appointment_id);

CREATE INDEX appointment_services_service_idx
  ON public.appointment_services(service_id);

CREATE INDEX staff_schedules_membership_day_idx
  ON public.staff_schedules(membership_id, day_of_week);

CREATE INDEX time_off_membership_period_idx
  ON public.time_off(membership_id, starts_at, ends_at);

-- =========================================================
-- UPDATED_AT TRIGGER
-- =========================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER salons_updated_at
  BEFORE UPDATE ON public.salons
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER memberships_updated_at
  BEFORE UPDATE ON public.memberships
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER customers_updated_at
  BEFORE UPDATE ON public.customers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER services_updated_at
  BEFORE UPDATE ON public.services
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER appointments_updated_at
  BEFORE UPDATE ON public.appointments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =========================================================
-- SECURITY HELPER FUNCTIONS
-- SECURITY DEFINER avoids recursive membership RLS checks.
-- =========================================================

CREATE OR REPLACE FUNCTION public.is_salon_member(p_salon_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.memberships m
    WHERE m.salon_id = p_salon_id
      AND m.user_id = (SELECT auth.uid())
      AND m.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.has_salon_role(
  p_salon_id uuid,
  p_roles public.membership_role[]
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.memberships m
    WHERE m.salon_id = p_salon_id
      AND m.user_id = (SELECT auth.uid())
      AND m.is_active = true
      AND m.role = ANY(p_roles)
  );
$$;

CREATE OR REPLACE FUNCTION public.can_manage_membership(
  p_membership_id uuid,
  p_salon_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    public.has_salon_role(
      p_salon_id,
      ARRAY['OWNER', 'ADMIN']::public.membership_role[]
    )
    OR EXISTS (
      SELECT 1
      FROM public.memberships m
      WHERE m.id = p_membership_id
        AND m.salon_id = p_salon_id
        AND m.user_id = (SELECT auth.uid())
        AND m.is_active = true
    );
$$;

REVOKE ALL ON FUNCTION public.is_salon_member(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_salon_role(uuid, public.membership_role[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_manage_membership(uuid, uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.is_salon_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_salon_role(uuid, public.membership_role[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_manage_membership(uuid, uuid) TO authenticated;

-- =========================================================
-- ROW LEVEL SECURITY
-- =========================================================

ALTER TABLE public.salons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointment_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.time_off ENABLE ROW LEVEL SECURITY;

-- SALONS

CREATE POLICY salons_select_member
  ON public.salons FOR SELECT TO authenticated
  USING (public.is_salon_member(id));

CREATE POLICY salons_insert_creator
  ON public.salons FOR INSERT TO authenticated
  WITH CHECK (created_by = (SELECT auth.uid()));

CREATE POLICY salons_update_admin
  ON public.salons FOR UPDATE TO authenticated
  USING (public.has_salon_role(id, ARRAY['OWNER', 'ADMIN']::public.membership_role[]))
  WITH CHECK (public.has_salon_role(id, ARRAY['OWNER', 'ADMIN']::public.membership_role[]));

CREATE POLICY salons_delete_owner
  ON public.salons FOR DELETE TO authenticated
  USING (public.has_salon_role(id, ARRAY['OWNER']::public.membership_role[]));

-- MEMBERSHIPS

CREATE POLICY memberships_select_member
  ON public.memberships FOR SELECT TO authenticated
  USING (public.is_salon_member(salon_id));

CREATE POLICY memberships_insert
  ON public.memberships FOR INSERT TO authenticated
  WITH CHECK (
    (
      user_id = (SELECT auth.uid())
      AND role = 'OWNER'
      AND EXISTS (
        SELECT 1
        FROM public.salons s
        WHERE s.id = salon_id
          AND s.created_by = (SELECT auth.uid())
      )
    )
    OR (
      public.has_salon_role(
        salon_id,
        ARRAY['OWNER', 'ADMIN']::public.membership_role[]
      )
      AND (
        role <> 'OWNER'
        OR public.has_salon_role(salon_id, ARRAY['OWNER']::public.membership_role[])
      )
    )
  );

CREATE POLICY memberships_update_admin
  ON public.memberships FOR UPDATE TO authenticated
  USING (public.has_salon_role(salon_id, ARRAY['OWNER', 'ADMIN']::public.membership_role[]))
  WITH CHECK (
    public.has_salon_role(salon_id, ARRAY['OWNER', 'ADMIN']::public.membership_role[])
    AND (
      role <> 'OWNER'
      OR public.has_salon_role(salon_id, ARRAY['OWNER']::public.membership_role[])
    )
  );

CREATE POLICY memberships_delete_admin
  ON public.memberships FOR DELETE TO authenticated
  USING (public.has_salon_role(salon_id, ARRAY['OWNER', 'ADMIN']::public.membership_role[]));

-- CUSTOMERS

CREATE POLICY customers_select_member
  ON public.customers FOR SELECT TO authenticated
  USING (public.is_salon_member(salon_id));

CREATE POLICY customers_insert_member
  ON public.customers FOR INSERT TO authenticated
  WITH CHECK (public.is_salon_member(salon_id));

CREATE POLICY customers_update_member
  ON public.customers FOR UPDATE TO authenticated
  USING (public.is_salon_member(salon_id))
  WITH CHECK (public.is_salon_member(salon_id));

CREATE POLICY customers_delete_member
  ON public.customers FOR DELETE TO authenticated
  USING (public.is_salon_member(salon_id));

-- SERVICES

CREATE POLICY services_select_member
  ON public.services FOR SELECT TO authenticated
  USING (public.is_salon_member(salon_id));

CREATE POLICY services_insert_admin
  ON public.services FOR INSERT TO authenticated
  WITH CHECK (public.has_salon_role(salon_id, ARRAY['OWNER', 'ADMIN']::public.membership_role[]));

CREATE POLICY services_update_admin
  ON public.services FOR UPDATE TO authenticated
  USING (public.has_salon_role(salon_id, ARRAY['OWNER', 'ADMIN']::public.membership_role[]))
  WITH CHECK (public.has_salon_role(salon_id, ARRAY['OWNER', 'ADMIN']::public.membership_role[]));

CREATE POLICY services_delete_admin
  ON public.services FOR DELETE TO authenticated
  USING (public.has_salon_role(salon_id, ARRAY['OWNER', 'ADMIN']::public.membership_role[]));

-- APPOINTMENTS

CREATE POLICY appointments_select_member
  ON public.appointments FOR SELECT TO authenticated
  USING (public.is_salon_member(salon_id));

CREATE POLICY appointments_insert_member
  ON public.appointments FOR INSERT TO authenticated
  WITH CHECK (public.is_salon_member(salon_id));

CREATE POLICY appointments_update_member
  ON public.appointments FOR UPDATE TO authenticated
  USING (public.is_salon_member(salon_id))
  WITH CHECK (public.is_salon_member(salon_id));

CREATE POLICY appointments_delete_member
  ON public.appointments FOR DELETE TO authenticated
  USING (public.is_salon_member(salon_id));

-- APPOINTMENT SERVICES

CREATE POLICY appointment_services_select_member
  ON public.appointment_services FOR SELECT TO authenticated
  USING (public.is_salon_member(salon_id));

CREATE POLICY appointment_services_insert_member
  ON public.appointment_services FOR INSERT TO authenticated
  WITH CHECK (public.is_salon_member(salon_id));

CREATE POLICY appointment_services_update_member
  ON public.appointment_services FOR UPDATE TO authenticated
  USING (public.is_salon_member(salon_id))
  WITH CHECK (public.is_salon_member(salon_id));

CREATE POLICY appointment_services_delete_member
  ON public.appointment_services FOR DELETE TO authenticated
  USING (public.is_salon_member(salon_id));

-- STAFF SCHEDULES

CREATE POLICY staff_schedules_select_member
  ON public.staff_schedules FOR SELECT TO authenticated
  USING (public.is_salon_member(salon_id));

CREATE POLICY staff_schedules_insert_manager_or_self
  ON public.staff_schedules FOR INSERT TO authenticated
  WITH CHECK (public.can_manage_membership(membership_id, salon_id));

CREATE POLICY staff_schedules_update_manager_or_self
  ON public.staff_schedules FOR UPDATE TO authenticated
  USING (public.can_manage_membership(membership_id, salon_id))
  WITH CHECK (public.can_manage_membership(membership_id, salon_id));

CREATE POLICY staff_schedules_delete_manager_or_self
  ON public.staff_schedules FOR DELETE TO authenticated
  USING (public.can_manage_membership(membership_id, salon_id));

-- TIME OFF

CREATE POLICY time_off_select_member
  ON public.time_off FOR SELECT TO authenticated
  USING (public.is_salon_member(salon_id));

CREATE POLICY time_off_insert_manager_or_self
  ON public.time_off FOR INSERT TO authenticated
  WITH CHECK (public.can_manage_membership(membership_id, salon_id));

CREATE POLICY time_off_update_manager_or_self
  ON public.time_off FOR UPDATE TO authenticated
  USING (public.can_manage_membership(membership_id, salon_id))
  WITH CHECK (public.can_manage_membership(membership_id, salon_id));

CREATE POLICY time_off_delete_manager_or_self
  ON public.time_off FOR DELETE TO authenticated
  USING (public.can_manage_membership(membership_id, salon_id));

-- =========================================================
-- API PRIVILEGES
-- =========================================================

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.salons,
   public.memberships,
   public.customers,
   public.services,
   public.appointments,
   public.appointment_services,
   public.staff_schedules,
   public.time_off
TO authenticated;



