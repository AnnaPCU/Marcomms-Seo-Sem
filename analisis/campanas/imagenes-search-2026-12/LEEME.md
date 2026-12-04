# Recursos de imagen para las campañas de Search — diciembre 2026

Fotos sacadas de la landing de cada anuncio activo (su URL final), listas para cargar como recursos de imagen a nivel
grupo de anuncios con Google Ads Editor. Generado el 4 dic 2026 con `scripts/ads_imagenes.py`.

Las dos marcas van separadas y no se mezclan: `cu/` (Control Union, incluye las campañas «PCU» de ISO 27001, cuya
landing es de Control Union) y `ps/` (Peterson Solutions). Cada carpeta se importa por separado.

## Qué hay en cada carpeta

| Archivo | Para qué |
|---|---|
| `imagenes_editor_<marca>.csv` | El archivo que se importa en Editor: `Campaign`, `Ad group`, `Image` (ruta relativa) |
| `imagenes/` | Los JPG. Tienen que quedar al lado del CSV, con ese nombre de carpeta |
| `manifiesto_<marca>.csv` | Trazabilidad: de qué landing y de qué imagen original sale cada archivo, y qué se descartó y por qué |
| `grupos_sin_imagen_<marca>.csv` | Grupos activos cuya landing no tiene ninguna foto utilizable |

Las imágenes no se guardan en el repo (pesan unos 39 MB): se regeneran con el script o se bajan del zip entregado.

## Cómo subirlas

La importación por Editor (abajo) no funcionó en la prueba del 4 dic 2026: Editor rechaza cada imagen con «Falta el
archivo de imagen o no es válido». Se suben por la API, con el mismo CSV:

```
python scripts/ads_imagenes_subir.py campanas/imagenes-search-2026-12/cu/imagenes_editor_cu.csv            (simula)
python scripts/ads_imagenes_subir.py <csv> --grupo "Campaña|Grupo" --aplicar                               (sube ese grupo)
python scripts/ads_imagenes_subir.py --deshacer campanas/imagenes-search-2026-12/cu/subida_<fecha>.json    (quita los vínculos)
```

Con `--aplicar` escribe en la cuenta en vivo: hace falta el visto bueno de quien administra la cuenta para cada tanda.

## Cómo importar en Google Ads Editor (no funcionó; queda como referencia)

1. Descomprimir el zip de la marca en una carpeta de la compu. El CSV y la carpeta `imagenes/` tienen que quedar juntos.
2. En Editor, bajar los cambios recientes de la cuenta (Get recent changes).
3. Account > Import > From file, y elegir `imagenes_editor_<marca>.csv`.
4. En la vista previa, confirmar que las tres columnas quedaron mapeadas como Campaign, Ad group e Image.
5. Revisar los cambios propuestos (deberían aparecer como recursos de imagen nuevos en cada grupo) y aceptarlos.
6. Post. Google revisa cada imagen antes de mostrarla; el estado de aprobación se ve después en Recursos.

Conviene probar primero con un solo grupo: dejar en una copia del CSV el encabezado y las filas de un grupo, importar y
verificar que Editor crea el recurso. Si funciona, importar el archivo completo.

Si Editor no encuentra una imagen («Your asset is missing an image») es porque la ruta relativa no coincide: el CSV se
movió sin la carpeta `imagenes/`.

## Especificaciones aplicadas

- Dos formatos por foto: cuadrado 1:1 (obligatorio para Google) y horizontal 1,91:1 (opcional, recomendado).
- Tamaño de salida: 1200 x 1200 y 1200 x 628, los recomendados por Google. Nunca se agranda: si el original es más
  chico, sale a su tamaño real, siempre por encima del mínimo (300 x 300 y 600 x 314).
- JPG progresivo, sRGB, sin metadatos, calidad 72 a 88 según haga falta para quedar cerca de 400 KB. El tope de Google
  es 5120 KB; el archivo más pesado del paquete tiene 535 KB.
- Recorte automático hacia la zona con más detalle, con preferencia por el centro; cuatro fotos se corrigieron a mano.
- Originales de lado corto menor a 600 px se descartan: cumplen el mínimo de Google pero se ven mal.

## Qué se descartó y por qué

Google no aprueba recursos de imagen con logos, texto o gráficos superpuestos, collages ni fondos en blanco. Por eso
quedaron afuera los logos de los programas (FSC, GOTS, ISCC, SMETA, etc.), los sellos de Control Union, las imágenes con
tinte de color o íconos encima, las ilustraciones y las fotos de eventos con cartelería. También las imágenes de bloques
que apuntan a otra página (notas del blog, programas relacionados, descargas).

Cada descarte está en el manifiesto con su motivo. Los que se decidieron a ojo están en `revision.json`: para
rehabilitar una foto alcanza con borrar su línea y volver a correr el script.

## Cómo regenerarlo

```
python scripts/ads_imagenes.py --salida campanas/imagenes-search-2026-12 --hojas <carpeta para las hojas de contacto>
```

Lee los anuncios activos de la API de Google Ads y las landings en vivo. No sube ni cambia nada en la cuenta.
En la nube necesita que el entorno «SEO-SEM» permita los sitios de las landings (ver `nube/LEEME.md`).
