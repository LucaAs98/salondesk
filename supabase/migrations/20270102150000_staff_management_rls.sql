-- =========================================================
-- SalonDesk - RLS gestione orari e assenze dipendenti
-- =========================================================
-- Nel MVP solo OWNER/ADMIN possono creare, modificare o
-- eliminare orari settimanali e assenze. I membri STAFF
-- possono consultare orari e assenze di tutti i colleghi
-- del salone in sola lettura.
-- =========================================================

DROP POLICY IF EXISTS staff_schedules_insert_manager_or_self ON public.staff_schedules;
CREATE POLICY staff_schedules_insert_manager
  ON public.staff_schedules FOR INSERT TO authenticated
  WITH CHECK (
    public.has_salon_role(salon_id, ARRAY['OWNER', 'ADMIN']::public.membership_role[])
  );

DROP POLICY IF EXISTS staff_schedules_update_manager_or_self ON public.staff_schedules;
CREATE POLICY staff_schedules_update_manager
  ON public.staff_schedules FOR UPDATE TO authenticated
  USING (public.has_salon_role(salon_id, ARRAY['OWNER', 'ADMIN']::public.membership_role[]))
  WITH CHECK (public.has_salon_role(salon_id, ARRAY['OWNER', 'ADMIN']::public.membership_role[]));

DROP POLICY IF EXISTS staff_schedules_delete_manager_or_self ON public.staff_schedules;
CREATE POLICY staff_schedules_delete_manager
  ON public.staff_schedules FOR DELETE TO authenticated
  USING (public.has_salon_role(salon_id, ARRAY['OWNER', 'ADMIN']::public.membership_role[]));

DROP POLICY IF EXISTS time_off_insert_manager_or_self ON public.time_off;
CREATE POLICY time_off_insert_manager
  ON public.time_off FOR INSERT TO authenticated
  WITH CHECK (
    public.has_salon_role(salon_id, ARRAY['OWNER', 'ADMIN']::public.membership_role[])
  );

DROP POLICY IF EXISTS time_off_update_manager_or_self ON public.time_off;
CREATE POLICY time_off_update_manager
  ON public.time_off FOR UPDATE TO authenticated
  USING (public.has_salon_role(salon_id, ARRAY['OWNER', 'ADMIN']::public.membership_role[]))
  WITH CHECK (public.has_salon_role(salon_id, ARRAY['OWNER', 'ADMIN']::public.membership_role[]));

DROP POLICY IF EXISTS time_off_delete_manager_or_self ON public.time_off;
CREATE POLICY time_off_delete_manager
  ON public.time_off FOR DELETE TO authenticated
  USING (public.has_salon_role(salon_id, ARRAY['OWNER', 'ADMIN']::public.membership_role[]));
