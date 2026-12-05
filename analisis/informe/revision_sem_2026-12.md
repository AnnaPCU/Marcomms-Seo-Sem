# Recomendaciones · 2026-12

Tarea programada «Recomendaciones mensuales SEO-SEM» (nube, 5 dic 2026). Pasos 3 a 7 de
`RUTINA_REVISION_MENSUAL_SEM.md`. Mes analizado: noviembre 2026 (M); mes de la revisión: diciembre 2026 (R).

## Datos usados

Los del cierre de mes del 4 dic (PR #8, ya en `main`); no se volvió a extraer nada.

| Fuente | Hasta |
|---|---|
| Google Ads: términos, keywords, anuncios y recursos de oct y nov | 30 nov 2026 |
| Google Ads: estructura (campañas, grupos, keywords, negativas, anuncios) | snapshot del 4 dic 2026 |
| Google Ads: histórico mensual y gasto por día | 30 nov 2026 |
| Google Ads: historial de cambios | 5 nov – 4 dic 2026 |
| Search Console | 2 dic 2026 (final) |
| Páginas de los sitios, leídas en vivo | 5 dic 2026 |

Accesos al empezar: Google Ads, Search Console, GA4 y Meta en OK.

## Qué se cargó al tablero

`informe/revision_sem_2026-12.json` → `aplicar_revision.py` → `revision_sem_2026-12.sql`, ejecutado por el conector de
Supabase en 11 tandas. Verificado después leyendo las 13 tarjetas de la base y comparándolas campo por campo con el
JSON local (título, detalle, prioridad, campaña y evidencia completa): sin diferencias.

| | SEM | SEO |
|---|---|---|
| Nuevas (en «propuesta») | 9 | 0 |
| Ajustadas | 4 (2 propuestas, 2 en proceso) | 0 |
| Descartadas | 0 | 0 |
| Verificadas | 16 | 14 |

## SEM · tarjetas nuevas (9)

| Prioridad | Campaña | Qué propone | Dato |
|---|---|---|---|
| alta | CU Canada - Smeta | Pasar a frase la amplia «sedex certification», comprar [smeta] y 7 negativas | La amplia es el 96% del gasto de nov (ARS 52.420 de 54.568). ARS 14.748 en nov son búsquedas de nuestra marca, que en orgánico ya está en posición 1–2 |
| alta | CU Canada - Forestry | Cambiar las 3 amplias y 14 negativas | ARS 538.111 desde agosto con 1 conversión (agosto). Las amplias, con nivel de calidad 1–2, son el 46% de nov |
| media | CU Canada - Canada Gap | 3 negativas exactas para la tienda Gap, «fda» y pausar las 3 amplias que quedaron | La exacta [canada gap], cargada por la tarjeta anterior, toma «gap canada»: ARS 18.682 en nov (34%). La tarjeta lo dice como corrección nuestra |
| media | CU Portugal - Bioenergia | Pasar a frase «certificação iscc plus» y 7 negativas | ARS 23.849 de oct–nov en búsquedas que no nombran ISCC; «iscc certificates» ARS 19.674 |
| media | CU Portugal - Smeta | Pasar a frase «sedex smeta» y 10 negativas | La amplia es el 57% de nov; ARS 33.636 de oct–nov en ISO, calidad, ESG y otras certificadoras |
| alta | CUC USA - Competidores USDA NOP | Ver por qué no publica desde el 25 nov, tope de CPC, pausar «wsda organic», 1 negativa | 11–24 nov: ARS 185.147 por 11 clics (CPC ARS 16.832, el doble que la campaña principal), 0 conversiones |
| media | CUC USA - Organic USDA NOP | 6 negativas nuevas | ARS 47.107 y 6 clics de oct–nov en la base del USDA, OMRI y otras certificadoras |
| alta | PS Argentina - Bioenergía | Pausar «bioenergia sostenible» (frase), 9 negativas y decidir a los 14 días | Una sola keyword se lleva el 100%: ARS 123.444 en oct–nov, con biogás y energía de biomasa |
| alta | PS Argentina - CeSu | Pausar «auditoria interna certificaciones», 6 negativas y decidir a los 14 días | 95% del gasto (ARS 79.770 de 84.145) en búsquedas de cursos de auditor interno |

Las dos de Peterson retoman lo que el equipo dijo al descartar la pausa en noviembre («pausar quien se esté llevando
todo el presupuesto»). En las dos, casi todas las keywords que quedan figuran con poco volumen de búsquedas: al pausar
la que gasta, la campaña va a gastar muy poco. Qué hacer con ese presupuesto es una decisión de la unidad.

## SEM · tarjetas ajustadas (4)

- **CU España - Bioenergia** (propuesta): el anuncio volvió a estar aprobado y ese paso quedó como resuelto. En nov
  «iscc certificate» (amplia, nivel de calidad 1) subió al 80% del gasto (ARS 45.954 de 57.636). Título y detalle
  nuevos.
- **CU España - Plasticos** (propuesta): los dos anuncios figuran aprobados y la campaña publicó en nov. Paso resuelto
  y prioridad de alta a media; quedan los cambios de texto.
- **PS Argentina - ESG / Reportes** (en proceso): se suman las negativas «306» y «302» (indicadores GRI nuevos con
  clic en nov, ARS 5.078). Al 4 dic no se aplicó ninguno de los 13 ítems.
- **PS Argentina - Agricultura regenerativa** (en proceso): se suman 4 negativas («koppert», «caligenia», «agribio»,
  «transgenicos»; ARS 4.393 en nov). Las dos amplias siguen activas (83% del gasto de nov). Al 4 dic no se aplicó
  ninguno de los 35 ítems.

## SEM · propuestas sin cambios (7)

Las otras siete propuestas de CU España (CAEs, Forestal, IFS, Smeta, GMP+, ISO 45001 y Textile) siguen vigentes: en la
estructura del 4 dic no hay ningún ítem aplicado y noviembre repite el problema. No se tocaron para no marcarlas como
«actualizadas» sin novedad.

| Campaña | Keyword que se lleva el gasto en nov |
|---|---|
| CU España - CAEs | «certificado de eficiencia energetica» (amplia): ARS 35.313 de 65.452 (54%) |
| CU España - Forestal | «pefc certification» (amplia): ARS 27.431 de 55.059 (50%) |
| CU España - Smeta | «smeta auditoria» (amplia): ARS 43.737 de 56.514 (77%) |
| CU España - Textile | «gots certificado» y «ropa certificado gots» (amplias): ARS 35.895 de 56.370 (64%); sigue entrando OEKO-TEX |
| CU España - IFS | «certificación seguridad alimentaria» (frase): ARS 39.648 de 54.090 (73%); sigue sin keywords de IFS |
| CU España - GMP+ | 8 clics por ARS 43.187; «gmp+ certified companies» ARS 10.578 |

Ninguna campaña de CU España tuvo conversiones en noviembre.

## SEM · «en proceso» que parecen frenadas

- **PS Argentina - Huella de agua**: la campaña no tiene impresiones desde el 8 nov aunque figura activa (nov: ARS
  12.907, 5 clics). «gestion del agua industrial» sigue habilitada y no se cargó ninguna negativa (0 de 16 ítems). El
  24 nov se cambiaron keywords del grupo «Riesgo hidrico». Conviene que alguien mire en Google Ads por qué no publica.
- **PS Argentina - Huella de carbono**: el 26 nov el equipo cambió keywords y anuncios (sumó «ISO 14040», «ISO 14044»,
  «analisis ciclo de vida»), pero las tres amplias de la tarjeta siguen activas (98% del gasto de nov) y no hay
  ninguna de las 21 negativas (1 de 43 ítems).
- **Enlaces del pie de PS Argentina** (ficha SEO dentro de SEM): no se pudo comprobar nada nuevo.

## SEM · «hechas» verificadas (16)

Contra la estructura del 4 dic: las 15 con campaña tienen más de la mitad de los ítems aplicados (entre 3 de 4 y 13 de
13); cada una quedó con la nota de qué ítems no se ven. Además, «SMETA Argentina ya existe» (la campaña publica: 35
clics, ARS 72.564 y 1 conversión en nov). Queda sin verificar «Negativos de definición — EUDR», que no tiene ítems
comprobables.

Ítems pendientes que valen la pena: las tres amplias de Canada Gap (van en la tarjeta nueva). El resto son títulos de
marca («Control Union Portugal», «Organismo de Certificação») y negativas sueltas.

Del impacto del cierre (6 ter): **GHG Argentina** y **Agro sostenible** dieron negativo. No se abrió tarjeta de ajuste:
en GHG lo que queda son búsquedas informativas de la norma («normas iso 14064», ARS 11.451 por 4 clics en nov) y en
Agro sostenible los términos son los correctos (RTRS). En las dos cambió el presupuesto en la ventana. Si en diciembre
GHG sigue igual, conviene una tarjeta de negativas («norma», «normas»).

## SEO

Search Console, noviembre contra octubre:

| Sitio | Clics oct → nov | Impresiones oct → nov |
|---|---|---|
| Argentina | 700 → 710 | 45.643 → 69.372 |
| España | 489 → 491 | 65.026 → 70.789 |
| Portugal | 267 → 182 | 16.712 → 18.646 |
| Norteamérica | 135 → 140 | 10.139 → 15.723 |
| Brasil | 545 → 494 | 24.553 → 28.047 |
| México | 222 → 168 | 17.400 → 21.072 |
| Chile | 142 → 127 | 9.015 → 10.973 |
| Perú | 1.255 → 1.132 | 73.865 → 69.412 |
| Américas (PS) | 138 → 134 | 7.857 → 7.039 |
| Iberia (PS) | 107 → 135 | 6.292 → 8.343 |

- **Sin tarjetas SEO nuevas.** La novedad del mes es VISEC en Argentina (16.582 → 41.653 impresiones, CTR 0,37%), y
  ya tiene su informe de landing del 30 nov con los cambios escritos; una tarjeta lo duplicaría.
- **Candidata para el mes que viene**: GRS en Brasil (501 → 2.567 impresiones, 3 clics, posición 7,8). No se armó
  porque desde la nube no se puede leer ese sitio para copiar el title y la meta actuales.
- **14 «hechas» verificadas** leyendo las páginas: title, meta description y H1 propuestos están publicados
  (Argentina, España, México, Norteamérica, Portugal y Américas). No se comprobaron redirecciones, enlaces internos ni
  secciones nuevas.
- **7 «hechas» donde no se ve la mayoría de los textos propuestos**, sin verificar: depósito fiscal (0 de 3: la página
  responde con el título en inglés «Logistics, Storage, and Warehouses») e inspecciones (0 de 2) en Argentina; ISO
  27001 España (el H1 sigue «ISO 27001»); forestal en Norteamérica (2 de 5); OCS y PEFC en Portugal (2 de 6); español
  para Argentina (4 de 12; varios difieren solo en «Peterson Solutions» en vez de «Peterson») y RED III (0 de 3) en
  Américas. Felipe marca «hecha» cuando aplicó la mayor parte, así que puede haberse aplicado lo que este chequeo no
  mira.
- **9 «hechas» y 1 propuesta que no se pudieron leer**: Brasil (3), Chile (2), Perú (3) e Iberia (1 hecha y la
  propuesta «marca e idioma»). El entorno de nube no deja llegar a esos cuatro sitios.

## Problemas de datos o de acceso

- La red del entorno «SEO-SEM» bloquea `brasil.controlunion.com`, `chile.controlunion.com`, `peru.controlunion.com`
  e `iberia.peterson-solutions.com` (403 del proxy). Argentina, España, Portugal, México, Norteamérica y Américas
  responden. Para verificar las tarjetas SEO de esos sitios hay que sumarlos a los dominios permitidos del entorno.
- El historial de cambios de la API no dice qué se editó el 24 nov a las 12:07 en la configuración de 29 campañas.
  Desde el día siguiente «Competidores USDA NOP» no publica.
- Solo una parte del gasto tiene término de búsqueda visible (32% en USDA NOP, 53% en Bioenergía de Peterson): las
  negativas salen de esa muestra. Con las conversiones que hay (5 en toda la cuenta en nov) no hay base para decidir
  por costo por conversión: todo se decidió por intención de búsqueda.
