-- =========================================================
-- SalonDesk - Nome visualizzato del collaboratore
-- =========================================================
-- Il nome del membro dello staff viene salvato sulla membership
-- (non solo in auth.users) così da poter essere mostrato anche
-- agli altri utenti del salone, che non possono leggere i
-- metadata delle altre utenze Auth.
-- =========================================================

ALTER TABLE public.memberships
  ADD COLUMN full_name text;
