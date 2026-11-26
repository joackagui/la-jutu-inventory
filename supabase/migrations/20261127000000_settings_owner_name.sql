-- Name of the business owner, shown in the PDF and the WhatsApp message.
-- Filled in from the app (Datos de tu negocio), never in a migration.
alter table public.settings add column owner_name text;
