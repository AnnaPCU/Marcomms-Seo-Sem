---
name: sesiones-nube
description: Entorno de nube «SEO-SEM» probado de punta a punta el 26 nov 2026; tareas programadas en la nube con PR a main; qué sigue dependiendo de una persona
metadata:
  type: project
---
**Prueba (26 nov 2026):** sesión nueva en el entorno «SEO-SEM» con todo andando solo. El hook instaló nada (el setup
script ya dejó las dependencias), descomprimió los 6 CSV y armó los 5 archivos de acceso. Accesos OK: Google Ads
(1606422184, ARS), Search Console (argentina.controlunion.com: 150 clics / 13.149 impresiones del 18 al 24 nov), GA4
(512118948: 596 sesiones del 19 al 25 nov), Meta (2 cuentas) y Supabase por el conector (74 campañas). Sin bloqueos de
red. `entrega_paid.py --mes 2026-10 --forzar --sin-meta` regeneró octubre en un clon común de MarComms-Reports y validó
(43 campañas, ARS 4.040.805,59, igual que lo entregado).

**Decisiones (26 nov 2026, pedido de Anna):** que todo pueda correr sin la compu de Felipe prendida.
- Las tareas recurrentes pasan a tareas programadas de claude.ai en el entorno «SEO-SEM» (`nube/TAREAS.md`): semanal
  (lunes), entrega Paid (día 3), cierre de mes (día 4), recomendaciones (día 5). Cada una abre un PR a `main` con lo
  que genera; no se mergea sola.
- `vercel.json` tiene `ignoreCommand`: los commits que solo tocan `analisis/` no despliegan.
- La VM está en UTC: `nube/sesion.sh` fija `TZ=America/Argentina/Buenos_Aires` con `CLAUDE_ENV_FILE`.
- `nube/chequear_accesos.py` prueba las 4 fuentes sin reescribir tokens; las tareas lo corren primero.
- `ads_export.py --test` ya no escribe en `datos/ads/api/log_ads_*.jsonl` (es un archivo del repo).
- Supabase en la nube solo por el conector (SQL de `publicar.py --sql`); `SEOSEM_SUPABASE_SERVICE` no hace falta.
- Meta se puede renovar sin la compu con la variable `META_ACCESS_TOKEN` (texto); Google no: la reautorización
  necesita un navegador y una compu cualquiera con el repo (ver «Renovar un acceso» en `nube/LEEME.md`).

**Primera corrida (30 nov 2026):** la tarea semanal arrancó sin el repo (el entorno no tenía repositorios) y sin
`add_repo`; lo clonó anónimo, vio que el PR #1 no estaba mergeado y frenó bien. Desde entonces, sin el repo la tarea
frena y avisa. El `ignoreCommand` de Vercel quedó comprobado en el PR #1: el commit que tocaba la web desplegó y los
que solo tocaban `analisis/` quedaron «Canceled by Ignored Build Step».

**Segunda corrida (30 nov 2026, semanal manual):** con el repo y el conector de Supabase anduvo de punta a punta.
Dos lecciones: (1) en la imagen `pip` es de Python 3.13 y `python3` es 3.11, así que el hook instalaba en el Python
equivocado y `chequear_accesos.py` daba FALLA por módulos faltantes; además el PyYAML de Debian no se deja desinstalar.
`nube/sesion.sh` ahora usa `python3 -m pip ... --ignore-installed PyYAML`. (2) Una campaña nueva (PS Argentina - Evento
TecnoManí, 24528071024) no estaba en `seo_sem.campanas`, y el `join` de `metricas_dia`/`cambios_ads` descarta sus filas
sin avisar: siempre verificar filas por día contra el JSON; si faltan, cargar esa campaña desde
`publicar.py --solo campanas` (solo su fila) y reenviar. Para ahorrar, antes de mandar todo conviene comparar en la base
(sumas por día de `metricas_dia`, md5 por evento de `cambios_ads`) y mandar solo lo que falta o cambió.

**Entrega Paid (3 dic 2026, programada):** accesos OK (Ads y Meta), pero la sesión no tenía la herramienta `add_repo`
y el acceso a GitHub estaba limitado a Marcomms-Seo-Sem, así que no se pudo clonar MarComms-Reports con push y no se
entregó noviembre. Arreglo (persona): agregar **AnnaPCU/MarComms-Reports** a los repositorios del entorno «SEO-SEM»
(Settings → Repositories), así la sesión lo trae clonado con push (`/home/user/marcomms-reports`, que
`entrega_paid.py` ya busca). Después, correr la entrega a mano o esperar a la del mes siguiente (`--mes 2026-11`).

**Cierre de mes (4 dic 2026, programada):** anduvo de punta a punta con el conector. El entorno bloquea
`api.bcra.gob.ar` (403 del proxy): `ads_historico.py` ahora toma del `informe/tipo_cambio_eur_ars.json` anterior los
meses en euros ya cerrados y solo va al BCRA por los que falten (no debería faltar ninguno: la cuenta en euros ya no
gasta). Para ahorrar tokens se comparó cada tabla contra la base antes de mandar: campañas (estado y presupuesto),
`metricas_dia` por día, GA4 por md5 de `datos` y `cambios_ads` por md5 de `resumen` por evento; solo se mandaron las
filas que faltaban, recortando el SQL de `publicar.py` (las sentencias de campañas/grupos del `historico.sql` son
`on conflict do nothing` y se saltean si ya existen). El paso 6 ter se calculó replicando `src/utils/impacto.ts` en una
consulta SQL (resultado en `informe/cierre_2026-11.md`).

**Lo que hace una persona, no Claude:**
- Agregar AnnaPCU/Marcomms-Seo-Sem y AnnaPCU/MarComms-Reports a los repositorios del entorno «SEO-SEM» (obligatorio) y el conector de Supabase
  a las tareas semanal, cierre y recomendaciones (desde una sesión no se pueden guardar conectores en esta org).
- Las reglas de permiso de `.claude/settings.json` (el clasificador no deja que Claude se las agregue): bloque listo en
  `nube/TAREAS.md`, «Permisos».
- Desactivar en la app de escritorio las tareas viejas para que no corran dos veces.
- Google Cloud: el proyecto vence ~15 dic 2026 ([[prueba-google-cloud]]). Meta: regenerar el token que se pegó en el
  chat el 10 nov ([[integracion-meta-ads]]).
Ver [[mapa-del-proyecto]], [[marcomms-seo-sem-dashboard]], [[entrega-paid-marcomms-reports]].

**Merges (desde el 1 dic 2026):** Anna pidió no mergear más ella. La conversación «padre» del proyecto revisa y mergea
todos los PR a `main` (tareas programadas, subconversaciones y los propios), con `gh api -X PUT .../pulls/N/merge`.
Antes de mergear: que solo toque lo que corresponde, que no mezcle marcas, y si toca la web, `npm run verificar` en
verde; después, comprobar que el deploy de Vercel (proyecto `marcomms-seo-sem`) quede en success. Las tareas y las
subconversaciones siguen sin mergear sus propios PR. Le pregunta a Anna antes de mergear solo lo que no se puede deshacer
fácil (migraciones de esquema, borrado de datos) o una decisión de negocio.
