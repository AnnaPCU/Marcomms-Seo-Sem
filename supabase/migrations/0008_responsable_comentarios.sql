-- ════════════════════════════════════════════════════════════════════
-- 0008_responsable_comentarios.sql — Marcomms SEO-SEM
-- Responsable de cada tarjeta SEM (Tomas Misrahi o Felipe Señorans; vacío por defecto) y comentarios libres de las
-- tarjetas (la zona de comentarios de «en proceso» y el comentario opcional al pasar a «hecha»).
-- Las SEM ya hechas al 9 dic 2026 quedan a cargo de Tomas Misrahi (pedido de Anna).
-- Las cargas mensuales (publicar.py, aplicar_revision.py) no tocan estas columnas. Idempotente. Solo esquema seo_sem.
-- ════════════════════════════════════════════════════════════════════

alter table seo_sem.recomendaciones add column if not exists responsable text;
alter table seo_sem.recomendaciones drop constraint if exists recomendaciones_responsable_check;
alter table seo_sem.recomendaciones add constraint recomendaciones_responsable_check
  check (responsable is null or responsable in ('Tomas Misrahi', 'Felipe Señorans'));

update seo_sem.recomendaciones set responsable = 'Tomas Misrahi'
 where tipo = 'SEM' and estado = 'hecha' and responsable is null;

create table if not exists seo_sem.recomendacion_comentarios (
  id                uuid primary key default gen_random_uuid(),
  recomendacion_id  uuid not null references seo_sem.recomendaciones (id) on delete cascade,
  texto             text not null check (length(trim(texto)) > 0),
  estado            text,                        -- estado de la tarjeta cuando se escribió
  usuario           text,
  created_at        timestamptz not null default now()
);
create index if not exists recomendacion_comentarios_rec_idx on seo_sem.recomendacion_comentarios (recomendacion_id, created_at);

grant all on seo_sem.recomendacion_comentarios to anon, authenticated, service_role;
alter table seo_sem.recomendacion_comentarios enable row level security;
drop policy if exists "grupo acceso total" on seo_sem.recomendacion_comentarios;
create policy "grupo acceso total" on seo_sem.recomendacion_comentarios for all to authenticated
  using (seo_sem.es_del_grupo()) with check (seo_sem.es_del_grupo());

notify pgrst, 'reload schema';
