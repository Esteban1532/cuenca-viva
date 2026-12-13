-- Borra todos los datos de demostración y deja solo los datos reales.
delete from public.casos where demo;
delete from public.mediciones where demo;
delete from public.cuerpos_agua where demo;
