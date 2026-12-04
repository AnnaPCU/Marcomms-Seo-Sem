# -*- coding: utf-8 -*-
"""
ads_imagenes.py — recursos de imagen para las campañas de Search, sacados de la landing de cada anuncio.

Para cada grupo de anuncios activo lee la URL final de sus anuncios, baja las fotos del cuerpo de esa página, descarta
lo que Google no acepta como recurso de imagen (logos, gráficos, imágenes con texto, piezas chicas) y deja cada foto
recortada en los dos formatos de Search: cuadrado 1:1 (obligatorio) y horizontal 1,91:1 (opcional, recomendado).
Escribe un CSV por marca para importar en Google Ads Editor (Account > Import > From file), con la ruta relativa a
cada archivo. Las dos marcas van en carpetas y archivos separados.

  python scripts/ads_imagenes.py                      (desde analisis/; usa la API de Ads y la web)
  python scripts/ads_imagenes.py --salida campanas/imagenes-search-2026-12 --hojas /tmp/hojas

Solo lee: no sube ni cambia nada en la cuenta. Las decisiones tomadas a ojo (qué foto se descarta y por qué, o hacia
dónde se corre un recorte) viven en `revision.json` de la carpeta de salida, para que volver a correrlo dé lo mismo.

Especificaciones de Google para recursos de imagen de Search (ayuda de Google Ads, consultada el 4 dic 2026):
cuadrada mínimo 300x300 y recomendado 1200x1200; horizontal mínimo 600x314 y recomendado 1200x628; JPG o PNG; hasta
5120 KB; lo importante dentro del 80% central. Sin texto ni gráficos superpuestos, sin logos, sin collages.
"""
import argparse, csv, hashlib, io, json, os, re, sys, time, unicodedata, urllib.parse, warnings

import numpy as np
import requests
from bs4 import BeautifulSoup
from PIL import Image, ImageOps

warnings.filterwarnings("ignore")
Image.MAX_IMAGE_PIXELS = 120_000_000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

FORMATOS = {"1x1": (1.0, 1200, 1200, 300, 300), "1.91x1": (1200 / 628, 1200, 628, 600, 314)}
LADO_MINIMO = 600          # lado corto mínimo de la foto original para considerarla (Google pide 300; con menos se ve mal)
PESO_OBJETIVO_KB = 400     # muy por debajo del tope de 5120 KB: pesa menos y no pierde calidad visible
MAX_POR_GRUPO = 20         # tope de Google por campaña o grupo
MARCAS = {"controlunion.com": "cu", "peterson-solutions.com": "ps"}
# bloques de la plantilla del sitio cuyas imágenes no ilustran esta landing sino otra página o un archivo
BLOQUES_AJENOS = {
    "exp-insight-latest-slider": "tarjeta de una nota del blog (otro tema)",
    "exp-related-certification-programs": "logo de un programa relacionado",
    "exp-single-download": "miniatura de un archivo para descargar",
    "exp-banner": "banner que promociona otra página",
}
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36"


def slug(texto, largo=40):
    t = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")[:largo].strip("-")


def marca_de(url):
    host = urllib.parse.urlsplit(url).netloc
    for dominio, marca in MARCAS.items():
        if host.endswith(dominio):
            return marca
    return None


# ---------- 1. anuncios y URL finales ----------

def anuncios_activos():
    from google.ads.googleads.client import GoogleAdsClient
    cid = str(json.load(open(os.path.join(ROOT, "google-ads.cuentas.json"), encoding="utf-8"))["cuentas"]["principal"])
    svc = GoogleAdsClient.load_from_storage(os.path.join(ROOT, "google-ads.yaml")).get_service("GoogleAdsService")
    q = """SELECT campaign.name, campaign.status, ad_group.name, ad_group.status, ad_group_ad.status,
                  ad_group_ad.ad.id, ad_group_ad.ad.final_urls
           FROM ad_group_ad
           WHERE campaign.status != 'REMOVED' AND ad_group.status != 'REMOVED' AND ad_group_ad.status != 'REMOVED'"""
    filas = []
    for lote in svc.search_stream(customer_id=cid, query=q):
        for r in lote.results:
            filas.append({"campana": r.campaign.name, "grupo": r.ad_group.name, "anuncio": r.ad_group_ad.ad.id,
                          "activo": (r.campaign.status.name == r.ad_group.status.name == r.ad_group_ad.status.name
                                     == "ENABLED"),
                          "urls": list(r.ad_group_ad.ad.final_urls)})
    return filas


# ---------- 2. fotos de cada landing ----------

def mayor_de_srcset(img):
    mejor, ancho = None, 0
    for parte in (img.get("data-srcset") or img.get("srcset") or "").split(","):
        trozos = parte.strip().split()
        if len(trozos) == 2 and trozos[1].endswith("w") and trozos[1][:-1].isdigit() and int(trozos[1][:-1]) > ancho:
            mejor, ancho = trozos[0], int(trozos[1][:-1])
    return mejor


def fotos_de_pagina(sesion, url):
    """Devuelve (estado, url_final, [ {src, alt, seccion} ]) con las <img> del cuerpo, sin cabecera, pie ni menús."""
    r = sesion.get(url, timeout=60)
    sopa = BeautifulSoup(r.content, "lxml")
    fotos, vistos = [], set()
    for img in sopa.find_all("img"):
        if any(p.name in ("header", "footer", "nav") and "image-header" not in (p.get("class") or [])
               for p in img.parents):
            continue
        src = mayor_de_srcset(img) or img.get("data-src") or img.get("data-lazy-src") or img.get("src")
        if not src or src.startswith("data:"):
            continue
        src = urllib.parse.urljoin(r.url, src)
        if src in vistos:
            continue
        vistos.add(src)
        seccion = next((" ".join(p.get("class") or []) for p in img.parents if p.name in ("section", "header")), "")
        fotos.append({"src": src, "alt": (img.get("alt") or "").strip(), "seccion": seccion})
    return r.status_code, r.url, fotos


# ---------- 3. filtro automático ----------

def motivo_descarte(src, alt, seccion, im):
    """Motivo por el que la imagen no sirve como recurso, o None. Lo dudoso se resuelve a ojo en revision.json."""
    nombre = os.path.basename(urllib.parse.urlsplit(src).path).lower()
    if nombre.endswith((".svg", ".gif")):
        return "formato no admitido (svg/gif)"
    if "logo" in nombre or "logo" in alt.lower():
        return "logo"
    bloque = seccion.split()[0] if seccion else ""
    if bloque in BLOQUES_AJENOS:
        return BLOQUES_AJENOS[bloque]
    ancho, alto = im.size
    if min(ancho, alto) < LADO_MINIMO:
        return f"chica ({ancho}x{alto})"
    if im.mode in ("RGBA", "LA", "P"):
        alfa = np.asarray(im.convert("RGBA"))[..., 3]
        if (alfa < 250).mean() > 0.02:
            return "fondo transparente (gráfico o logo)"
    mini = np.asarray(im.convert("RGB").resize((160, 160)), dtype=np.int16)
    blanco = (mini.min(axis=2) > 240).mean()
    if blanco > 0.45:
        return f"fondo blanco {blanco:.0%} (gráfico o logo; Google no acepta espacio en blanco)"
    colores = len(np.unique((mini // 24).reshape(-1, 3), axis=0))
    if colores < 40:
        return f"gráfico plano ({colores} tonos)"
    return None


# ---------- 4. recorte y exportación ----------

def ventana(energia, largo, sesgo=0.35):
    """Posición de la ventana de `largo` que junta más detalle, con preferencia por el centro."""
    total = len(energia)
    if largo >= total:
        return 0
    acum = np.concatenate([[0.0], np.cumsum(energia)])
    sumas = acum[largo:] - acum[:-largo]
    pos = np.arange(len(sumas))
    centro = (total - largo) / 2
    puntaje = sumas / (sumas.max() or 1) - sesgo * np.abs(pos - centro) / max(centro, 1)
    return int(pos[np.argmax(puntaje)])


def recortar(im, relacion, ajuste=None):
    """Recorta a la relación pedida. `ajuste` (0 a 1) fija a mano la posición sobre el eje que sobra; None = automática."""
    ancho, alto = im.size
    if ancho / alto > relacion:
        nuevo_ancho, nuevo_alto = int(round(alto * relacion)), alto
    else:
        nuevo_ancho, nuevo_alto = ancho, int(round(ancho / relacion))
    gris = np.asarray(im.convert("L").resize((max(ancho // 8, 1), max(alto // 8, 1))), dtype=np.float32)
    borde = np.abs(np.diff(gris, axis=1))[:-1, :] + np.abs(np.diff(gris, axis=0))[:, :-1]
    if nuevo_ancho < ancho:
        x = int(ajuste * (ancho - nuevo_ancho)) if ajuste is not None else \
            ventana(borde.sum(axis=0), max(nuevo_ancho // 8, 1)) * 8
        x = min(max(x, 0), ancho - nuevo_ancho)
        return im.crop((x, 0, x + nuevo_ancho, alto))
    y = int(ajuste * (alto - nuevo_alto)) if ajuste is not None else \
        ventana(borde.sum(axis=1), max(nuevo_alto // 8, 1)) * 8
    y = min(max(y, 0), alto - nuevo_alto)
    return im.crop((0, y, ancho, y + nuevo_alto))


def exportar(im, destino_ancho, destino_alto, ruta):
    """Reduce (nunca agranda) con Lanczos y guarda JPG progresivo en sRGB sin metadatos, cerca del peso objetivo."""
    if im.width > destino_ancho:
        im = im.resize((destino_ancho, destino_alto), Image.LANCZOS)
    for calidad in (88, 84, 80, 76, 72):
        buf = io.BytesIO()
        im.save(buf, "JPEG", quality=calidad, optimize=True, progressive=True, subsampling="4:2:0")
        if buf.tell() <= PESO_OBJETIVO_KB * 1024:
            break
    open(ruta, "wb").write(buf.getvalue())
    return im.size, buf.tell(), calidad


def a_srgb(im):
    im = ImageOps.exif_transpose(im)
    perfil = im.info.get("icc_profile")
    if perfil:
        try:
            from PIL import ImageCms
            im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(perfil)),
                                           ImageCms.createProfile("sRGB"), outputMode="RGB")
        except Exception:  # noqa: BLE001 — perfil roto: se convierte sin gestión de color
            pass
    if im.mode != "RGB":
        fondo = Image.new("RGB", im.size, (255, 255, 255))
        fondo.paste(im.convert("RGBA"), mask=im.convert("RGBA").split()[3])
        im = fondo
    return im


# ---------- principal ----------

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--salida", default="campanas/imagenes-search-2026-12")
    ap.add_argument("--hojas", help="carpeta donde dejar hojas de contacto para revisar a ojo")
    ap.add_argument("--con-pausadas", action="store_true", help="incluir anuncios de campañas o grupos en pausa")
    a = ap.parse_args()
    salida = os.path.join(ROOT, a.salida)
    os.makedirs(salida, exist_ok=True)
    ruta_rev = os.path.join(salida, "revision.json")
    revision = json.load(open(ruta_rev, encoding="utf-8")) if os.path.exists(ruta_rev) else {}
    descartes, ajustes = revision.get("descartes", {}), revision.get("recortes", {})

    anuncios = [x for x in anuncios_activos() if a.con_pausadas or x["activo"]]
    grupos = {}
    for x in anuncios:
        grupos.setdefault((x["campana"], x["grupo"]), set()).update(x["urls"])
    urls = sorted({u for us in grupos.values() for u in us})
    print(f"{len(anuncios)} anuncios · {len(grupos)} grupos · {len(urls)} URL finales")

    sesion = requests.Session()
    sesion.headers["User-Agent"] = UA
    paginas, originales = {}, {}
    for u in urls:
        if not marca_de(u):
            paginas[u] = {"estado": "fuera de los sitios de marca", "fotos": []}
            continue
        try:
            estado, final, fotos = fotos_de_pagina(sesion, u)
        except Exception as e:  # noqa: BLE001
            paginas[u] = {"estado": f"error: {str(e)[:120]}", "fotos": []}
            continue
        paginas[u] = {"estado": estado, "final": final, "fotos": fotos if estado == 200 else []}
        time.sleep(0.3)

    # descarga cada original una sola vez
    for u, p in paginas.items():
        for f in p["fotos"]:
            if f["src"] in originales:
                continue
            try:
                r = sesion.get(f["src"], timeout=90)
                r.raise_for_status()
                im = Image.open(io.BytesIO(r.content))
                im.load()
                originales[f["src"]] = {"im": im, "bytes": len(r.content), "sha": hashlib.sha1(r.content).hexdigest()}
            except Exception as e:  # noqa: BLE001
                originales[f["src"]] = {"error": str(e)[:120]}

    # una misma foto puede estar subida en varios sitios con otra URL: las decisiones a ojo valen para todas sus copias
    sha_de = {src: o["sha"] for src, o in originales.items() if "sha" in o}
    descartes_sha = {sha_de[s]: m for s, m in descartes.items() if s in sha_de}
    ajustes_sha = {sha_de[s]: v for s, v in ajustes.items() if s in sha_de}

    for marca in sorted(set(MARCAS.values())):
        carpeta = os.path.join(salida, marca)
        os.makedirs(os.path.join(carpeta, "imagenes"), exist_ok=True)
        for viejo in os.listdir(os.path.join(carpeta, "imagenes")):
            os.remove(os.path.join(carpeta, "imagenes", viejo))
        hechas, manifiesto, filas_csv, sin_imagen = {}, [], [], []
        for (campana, grupo), us in sorted(grupos.items()):
            us = sorted(u for u in us if marca_de(u) == marca)
            if not us:
                continue
            usadas = 0
            for u in us:
                p = paginas[u]
                for f in p["fotos"]:
                    o = originales[f["src"]]
                    base = {"campana": campana, "grupo": grupo, "url_final": u, "origen": f["src"], "alt": f["alt"]}
                    if "error" in o:
                        manifiesto.append({**base, "resultado": "descartada", "motivo": "no se pudo bajar: " + o["error"]})
                        continue
                    motivo = descartes_sha.get(o["sha"]) or motivo_descarte(f["src"], f["alt"], f["seccion"], o["im"])
                    if motivo:
                        manifiesto.append({**base, "resultado": "descartada", "motivo": motivo,
                                           "original": "%dx%d" % o["im"].size})
                        continue
                    if o["sha"] not in hechas:
                        im = a_srgb(o["im"])
                        nombre = slug(os.path.splitext(os.path.basename(urllib.parse.urlsplit(f["src"]).path))[0]
                                      .replace("-scaled", ""), 48) + "-" + o["sha"][:6]
                        archivos = []
                        for clave, (rel, w, h, wmin, hmin) in FORMATOS.items():
                            rec = recortar(im, rel, ajustes_sha.get(o["sha"], {}).get(clave))
                            if rec.width < wmin or rec.height < hmin:
                                continue
                            ruta = f"imagenes/{marca}_{nombre}_{clave.replace('.', '')}.jpg"
                            tam, peso, calidad = exportar(rec, w, h, os.path.join(carpeta, ruta))
                            archivos.append({"ruta": ruta, "formato": clave, "px": "%dx%d" % tam,
                                             "kb": round(peso / 1024), "calidad": calidad})
                        hechas[o["sha"]] = archivos
                    for arch in hechas[o["sha"]]:
                        if usadas >= MAX_POR_GRUPO:
                            break
                        if (campana, grupo, arch["ruta"]) in {(x[0], x[1], x[2]) for x in filas_csv}:
                            continue
                        filas_csv.append((campana, grupo, arch["ruta"]))
                        usadas += 1
                        manifiesto.append({**base, "resultado": "lista", "archivo": arch["ruta"],
                                           "formato": arch["formato"], "px": arch["px"], "kb": arch["kb"],
                                           "original": "%dx%d" % o["im"].size})
            if not usadas:
                sin_imagen.append((campana, grupo, "; ".join(f"{u} [{paginas[u]['estado']}]" for u in us)))

        with open(os.path.join(carpeta, f"imagenes_editor_{marca}.csv"), "w", newline="", encoding="utf-8") as fh:
            w = csv.writer(fh)
            w.writerow(["Campaign", "Ad group", "Image"])
            w.writerows(filas_csv)
        campos = ["campana", "grupo", "url_final", "resultado", "archivo", "formato", "px", "kb", "original", "motivo",
                  "alt", "origen"]
        with open(os.path.join(carpeta, f"manifiesto_{marca}.csv"), "w", newline="", encoding="utf-8") as fh:
            w = csv.DictWriter(fh, fieldnames=campos, extrasaction="ignore")
            w.writeheader()
            w.writerows(manifiesto)
        with open(os.path.join(carpeta, f"grupos_sin_imagen_{marca}.csv"), "w", newline="", encoding="utf-8") as fh:
            w = csv.writer(fh)
            w.writerow(["campana", "grupo", "url_final [estado]"])
            w.writerows(sin_imagen)
        n_arch = len(os.listdir(os.path.join(carpeta, "imagenes")))
        grupos_ok = len({(x[0], x[1]) for x in filas_csv})
        print(f"{marca.upper()}: {n_arch} archivos · {len(filas_csv)} vínculos en {grupos_ok} grupos · "
              f"{len(sin_imagen)} grupos sin imagen")

    if a.hojas:
        hojas(a.hojas, paginas, originales, descartes_sha, ajustes_sha)
    json.dump({u: {k: v for k, v in p.items() if k != "fotos"} | {"fotos": len(p["fotos"])} for u, p in paginas.items()},
              open(os.path.join(salida, "paginas.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)


def hojas(carpeta, paginas, originales, descartes, ajustes):
    """Hojas de contacto: original + los dos recortes de cada foto, con su número, para revisar a ojo."""
    from PIL import ImageDraw
    os.makedirs(carpeta, exist_ok=True)
    orden, vistos = [], set()
    for u, p in sorted(paginas.items()):
        for f in p["fotos"]:
            o = originales[f["src"]]
            if "error" in o or o["sha"] in vistos:
                continue
            vistos.add(o["sha"])
            orden.append((f, o))
    indice = []
    for hoja in range(0, len(orden), 8):
        lienzo = Image.new("RGB", (1500, 8 * 250), (255, 255, 255))
        d = ImageDraw.Draw(lienzo)
        for i, (f, o) in enumerate(orden[hoja:hoja + 8]):
            n = hoja + i + 1
            im = a_srgb(o["im"])
            motivo = descartes.get(o["sha"]) or motivo_descarte(f["src"], f["alt"], f["seccion"], o["im"])
            y = i * 250
            mini = im.copy()
            mini.thumbnail((420, 235))
            lienzo.paste(mini, (60, y + 8))
            for k, (clave, x) in enumerate((("1x1", 500), ("1.91x1", 760))):
                rec = recortar(im, FORMATOS[clave][0], ajustes.get(o["sha"], {}).get(clave))
                rec.thumbnail((440, 235))
                lienzo.paste(rec, (x, y + 8))
            d.text((8, y + 8), str(n), fill=(200, 0, 0))
            d.text((1230, y + 8), ("DESCARTE: " + motivo[:38]) if motivo else "ok", fill=(200, 0, 0) if motivo else (0, 120, 0))
            d.text((1230, y + 28), "%dx%d" % o["im"].size, fill=(0, 0, 0))
            d.text((1230, y + 48), f["alt"][:42], fill=(0, 0, 0))
            indice.append({"n": n, "src": f["src"], "motivo": motivo, "px": "%dx%d" % o["im"].size})
        lienzo.save(os.path.join(carpeta, f"hoja_{hoja // 8 + 1:02d}.jpg"), quality=80)
    json.dump(indice, open(os.path.join(carpeta, "indice.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"{len(orden)} fotos distintas en {len(range(0, len(orden), 8))} hojas → {carpeta}")


if __name__ == "__main__":
    sys.exit(main())
