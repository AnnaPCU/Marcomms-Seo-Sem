-- ════════════════════════════════════════════════════════════════════
-- 0009_responsable_descartadas.sql — Marcomms SEO-SEM
-- Las SEM descartadas al 10 dic 2026 también quedan a cargo de Tomas Misrahi (pedido de Anna; completa el criterio
-- de 0008, que lo hizo con las hechas). Solo toca las que no tienen responsable. Idempotente. Solo esquema seo_sem.
-- ════════════════════════════════════════════════════════════════════

update seo_sem.recomendaciones set responsable = 'Tomas Misrahi'
 where tipo = 'SEM' and estado = 'descartada' and responsable is null;
