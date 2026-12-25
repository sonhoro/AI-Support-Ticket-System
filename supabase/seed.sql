-- Seed categories for AI Support Ticket System
insert into public.categories (id, name, color, description)
values
  ('c-billing', 'Billing', '#8b5cf6', 'Pagos, suscripciones y facturas'),
  ('c-technical', 'Technical', '#38bdf8', 'Errores, bugs y rendimiento'),
  ('c-general', 'General', '#f59e0b', 'Consultas generales'),
  ('c-security', 'Security', '#ef4444', 'Seguridad y control de accesos'),
  ('c-feature', 'Feature Request', '#10b981', 'Solicitudes de mejora')
on conflict (id) do update
set name = excluded.name,
    color = excluded.color,
    description = excluded.description;
