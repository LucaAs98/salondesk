-- Lo slug non viene più usato: l'identificatore univoco del salone è l'id UUID.
ALTER TABLE public.salons DROP COLUMN slug;

-- Il fuso orario è sempre Europe/Rome per tutti i saloni.
UPDATE public.salons
SET timezone = 'Europe/Rome'
WHERE timezone IS DISTINCT FROM 'Europe/Rome';
