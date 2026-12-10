# Recursos de imagen para Search (4 dic 2026)

Pedido de Anna: Google Ads insiste con sumar imágenes a las campañas de Search. Se validó que tiene sentido y se armó
la extracción masiva desde la landing de cada anuncio.

- Script: `scripts/ads_imagenes.py`. Lee los anuncios activos de la API, baja las fotos del cuerpo de cada URL final,
  filtra, recorta a 1:1 y 1,91:1 y escribe un CSV por marca para Google Ads Editor (`Campaign`, `Ad group`, `Image`).
- Salida: `campanas/imagenes-search-2026-12/` (`cu/` y `ps/` separados; las «PCU» de ISO 27001 van con CU porque su
  landing es de Control Union). Las imágenes no se commitean: se regeneran o salen del zip entregado.
- Lo que Google no aprueba y se descarta siempre: logos de programas y sellos, texto o íconos superpuestos, tintes de
  color, ilustraciones, collages. El filtro automático no alcanza: hay que mirar las hojas de contacto (`--hojas`) y
  anotar las decisiones en `revision.json`.
- La importación por Google Ads Editor no funcionó (4 dic 2026): Editor reconoce el CSV como «Imagen (recursos del
  anuncio)» pero rechaza cada fila con «Falta el archivo de imagen o no es válido», con ruta relativa y con ruta
  absoluta. No se encontró la causa. No insistir por ese camino sin un dato nuevo.
- Se sube por la API con `scripts/ads_imagenes_subir.py` (mismo CSV). Sin `--aplicar` solo valida; con `--aplicar`
  escribe en la cuenta en vivo y deja un registro `subida_*.json` para deshacer con `--deshacer`. Cada tanda necesita un
  «sí» explícito de Anna. Subido el 4 dic 2026 con su OK: primero 2 imágenes de prueba en «SMETA compra» y después
  todas las campañas «CU Argentina - » (84 vínculos en 21 grupos, 56 imágenes), todas en revisión de Google. Sin subir,
  a la espera de su decisión: «PCU - Argentina» ISO 27001 (8 vínculos), CU España, Portugal, Canadá y Estados Unidos
  (212) y Peterson Solutions (186).
- 10 dic 2026, con el OK de Anna para «todas las activas», en tandas verificadas (`--solo-activos --verificar`):
  CU España 42 vínculos (15 grupos, 34 imágenes) y CU Portugal 40 (13 grupos, 24 nuevas + 12 reutilizadas de España),
  42/42 y 40/40 en la cuenta. Ese mismo día, con su OK (incluye Canadá Forestry y Aqua, que el brief daba por pausar
  pero siguen activas): CU Canadá 108, CU Estados Unidos 14, PCU Argentina y España ISO 27001 16, y Peterson
  Solutions 186 en corrida aparte. Cierre: CU 304/304 (84 aprobadas, 220 en revisión), PS 186/186 en revisión,
  cero imágenes cruzadas entre marcas. Quedan además 32 imágenes automáticas de Google (25 CU, 7 PS) sin revisar.
- Antes de esa prueba la cuenta no tenía ninguna imagen vinculada a campañas ni grupos.
- Al 9 dic 2026 las 84 están ELIGIBLE (aprobadas) y sirviendo: 303 impresiones y 11 clics del 5 al 9 dic. En la
  interfaz no aparecen dentro del anuncio (el RSA solo tiene títulos y descripciones): son recursos del grupo que Google
  combina al publicar; se ven en Recursos con nivel «Grupo de anuncios». Además Google generó por su cuenta 28 imágenes
  (source AUTOMATICALLY_CREATED, recursos automáticos) en campañas de CU España, Portugal, Canadá, PCU España y PS
  Argentina, y 4 en CU Argentina; no pasaron por nuestro filtro. Se controlan en la configuración de recursos
  automáticos de cada campaña.
- Hallazgos de paso: el anuncio 824719684493 (CU Argentina - Biocombustible, grupo «ISCC plus compra») apunta a una
  página que da 404. El de Regenagri (CU Argentina, 824719684514) y los 8 de PCU España ISO 27001 redirigen (301) a la
  versión en inglés; las versiones en español existen: `/programa-de-certificacion/regenagri/` en argentina y
  `/programa-de-certificacion/iso-27001/` en espana. La de ISO 27001 en español tiene 6 fotos más que la inglesa: si
  se corrige la URL final, conviene volver a correr el script.
- Prueba de importación: `cu/imagenes_editor_cu_prueba.csv` (un solo grupo, «SMETA compra» de CU Argentina - Smeta).
