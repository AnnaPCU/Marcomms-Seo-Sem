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
- Las columnas del CSV salen de la ayuda de Google Ads Editor citada por el buscador; la página no se pudo abrir desde
  la nube. Falta confirmar con una importación real (probar primero con un grupo).
- Al 4 dic 2026 la cuenta no tenía ninguna imagen vinculada a campañas ni grupos. Si se suben, la subida la hace una
  persona desde Editor: el script solo lee.
- Hallazgos de paso: el anuncio 824719684493 (CU Argentina - Biocombustible, grupo «ISCC plus compra») apunta a una
  página que da 404. El de Regenagri (CU Argentina, 824719684514) y los 8 de PCU España ISO 27001 redirigen (301) a la
  versión en inglés; las versiones en español existen: `/programa-de-certificacion/regenagri/` en argentina y
  `/programa-de-certificacion/iso-27001/` en espana. La de ISO 27001 en español tiene 6 fotos más que la inglesa: si
  se corrige la URL final, conviene volver a correr el script.
- Prueba de importación: `cu/imagenes_editor_cu_prueba.csv` (un solo grupo, «SMETA compra» de CU Argentina - Smeta).
