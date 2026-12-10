# -*- coding: utf-8 -*-
"""
ads_imagenes_subir.py — sube a Google Ads los recursos de imagen que armó ads_imagenes.py y los vincula a cada grupo.

Lee el mismo CSV que se pensó para Editor (`Campaign`, `Ad group`, `Image`), crea cada imagen una sola vez como recurso
de la cuenta y la vincula al grupo como imagen del anuncio (AD_IMAGE). Las dos marcas se suben por separado, cada una
con su CSV.

  python scripts/ads_imagenes_subir.py campanas/imagenes-search-2026-12/cu/imagenes_editor_cu.csv
        simula: valida contra Google sin escribir nada
  python scripts/ads_imagenes_subir.py <csv> --grupo "CU Argentina - Smeta - Search|SMETA compra" --aplicar
        sube de verdad, solo ese grupo
  python scripts/ads_imagenes_subir.py <csv> --prefijo "CU Argentina - " --aplicar
        sube de verdad las campañas cuyo nombre empieza así
  python scripts/ads_imagenes_subir.py <csv> --prefijo "CU España - " --solo-activos --verificar
        solo lectura: compara lo que pide el CSV con lo que hay en la cuenta (faltan, de más, estado)

--solo-activos deja afuera los grupos que hoy no tienen campaña, grupo y al menos un anuncio habilitados.

ESCRIBE EN LA CUENTA EN VIVO cuando lleva --aplicar: hace falta un «sí» explícito de quien administra la cuenta para
cada tanda. Sin --aplicar no cambia nada. Es idempotente: no repite imágenes ni vínculos que ya existen. Cada corrida
con --aplicar deja un registro en la carpeta del CSV (`subida_AAAAMMDD_HHMMSS.json`) con lo que creó, para poder
deshacerlo con --deshacer <registro>, que quita los vínculos (las imágenes quedan en la biblioteca, sin uso).
"""
import argparse, csv, datetime as dt, json, os, sys, warnings

warnings.filterwarnings("ignore")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOTE = 10  # imágenes por pedido: cada una viaja entera dentro del pedido


def cliente():
    from google.ads.googleads.client import GoogleAdsClient
    cid = str(json.load(open(os.path.join(ROOT, "google-ads.cuentas.json"), encoding="utf-8"))["cuentas"]["principal"])
    c = GoogleAdsClient.load_from_storage(os.path.join(ROOT, "google-ads.yaml"))
    return c, cid, c.get_service("GoogleAdsService")


def consulta(svc, cid, q):
    for lote in svc.search_stream(customer_id=cid, query=q):
        yield from lote.results


def errores(e):
    return [f"{err.error_code}".strip().replace("\n", " ") + " | " + err.message for err in e.failure.errors]


def deshacer(ruta):
    from google.ads.googleads.errors import GoogleAdsException
    c, cid, svc = cliente()
    registro = json.load(open(ruta, encoding="utf-8"))
    ops = []
    for v in registro["vinculos"]:
        op = c.get_type("MutateOperation")
        op.ad_group_asset_operation.remove = v["recurso"]
        ops.append(op)
    if not ops:
        print("El registro no tiene vínculos.")
        return 0
    try:
        svc.mutate(customer_id=cid, mutate_operations=ops)
    except GoogleAdsException as e:
        print("FALLA:", *errores(e), sep="\n  ")
        return 1
    print(f"Quitados {len(ops)} vínculos. Las imágenes quedan en la biblioteca de recursos, sin uso.")
    return 0


def verificar(svc, cid, filas):
    """Solo lectura: lo que pide el CSV contra los vínculos AD_IMAGE que hay en la cuenta para esos grupos."""
    import collections
    nombre = lambda ruta: os.path.splitext(os.path.basename(ruta))[0]  # noqa: E731
    esperado = {(f["Campaign"], f["Ad group"], nombre(f["Image"])) for f in filas}
    grupos = {(f["Campaign"], f["Ad group"]) for f in filas}
    hay, estados, automaticas = set(), collections.Counter(), 0
    for r in consulta(svc, cid, "SELECT campaign.name, ad_group.name, asset.name, ad_group_asset.source, "
                                "ad_group_asset.primary_status FROM ad_group_asset WHERE ad_group_asset.field_type = "
                                "'AD_IMAGE' AND ad_group_asset.status != 'REMOVED'"):
        if (r.campaign.name, r.ad_group.name) not in grupos:
            continue
        if r.ad_group_asset.source.name != "ADVERTISER":
            automaticas += 1
            continue
        k = (r.campaign.name, r.ad_group.name, r.asset.name)
        hay.add(k)
        if k in esperado:
            estados[r.ad_group_asset.primary_status.name] += 1
    faltan, sobran = sorted(esperado - hay), sorted(hay - esperado)
    print(f"Verificación · {len(grupos)} grupos · esperados {len(esperado)} · en la cuenta {len(esperado & hay)} · "
          f"faltan {len(faltan)} · de más {len(sobran)} · automáticas de Google en esos grupos {automaticas}")
    print("  estado de los vínculos:", dict(estados))
    for k in faltan[:20]:
        print("  falta:", " | ".join(k))
    for k in sobran[:20]:
        print("  de más:", " | ".join(k))
    return 1 if faltan or sobran else 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("csv", nargs="?")
    ap.add_argument("--grupo", action="append", help='limitar a "Campaña|Grupo" (se puede repetir)')
    ap.add_argument("--prefijo", help='limitar a las campañas cuyo nombre empieza así, p. ej. "CU Argentina - "')
    ap.add_argument("--aplicar", action="store_true", help="escribir en la cuenta; sin esto solo valida")
    ap.add_argument("--solo-activos", action="store_true",
                    help="solo grupos con campaña, grupo y al menos un anuncio habilitados hoy")
    ap.add_argument("--verificar", action="store_true", help="solo lectura: compara el CSV con la cuenta")
    ap.add_argument("--deshacer", help="registro de una subida anterior: quita los vínculos que creó")
    a = ap.parse_args()
    if a.deshacer:
        return deshacer(a.deshacer)
    if not a.csv:
        ap.error("falta el CSV")
    from google.ads.googleads.errors import GoogleAdsException
    carpeta = os.path.dirname(os.path.abspath(a.csv))
    filas = list(csv.DictReader(open(a.csv, encoding="utf-8")))
    if a.grupo:
        pedidos = {tuple(g.split("|", 1)) for g in a.grupo}
        filas = [f for f in filas if (f["Campaign"], f["Ad group"]) in pedidos]
        faltan = pedidos - {(f["Campaign"], f["Ad group"]) for f in filas}
        if faltan:
            sys.exit(f"No están en el CSV: {sorted(faltan)}")
    if a.prefijo:
        filas = [f for f in filas if f["Campaign"].startswith(a.prefijo)]
    if not filas:
        sys.exit("No hay filas para subir.")

    c, cid, svc = cliente()
    grupos = {(r.campaign.name, r.ad_group.name): r.ad_group.resource_name for r in consulta(
        svc, cid, "SELECT campaign.name, ad_group.name, ad_group.resource_name FROM ad_group "
                  "WHERE campaign.status != 'REMOVED' AND ad_group.status != 'REMOVED'")}
    if a.solo_activos:
        activos = {(r.campaign.name, r.ad_group.name) for r in consulta(
            svc, cid, "SELECT campaign.name, ad_group.name FROM ad_group_ad WHERE campaign.status = 'ENABLED' "
                      "AND ad_group.status = 'ENABLED' AND ad_group_ad.status = 'ENABLED'")}
        fuera = sorted({(f["Campaign"], f["Ad group"]) for f in filas} - activos)
        for g in fuera:
            print(f"  fuera (no activo hoy): {g[0]} | {g[1]}")
        filas = [f for f in filas if (f["Campaign"], f["Ad group"]) in activos]
        if not filas:
            sys.exit("No hay filas de grupos activos.")
    if a.verificar:
        return verificar(svc, cid, filas)
    sin_grupo = sorted({(f["Campaign"], f["Ad group"]) for f in filas} - set(grupos))
    if sin_grupo:
        sys.exit(f"Grupos del CSV que no existen en la cuenta: {sin_grupo}")
    for f in filas:
        if not os.path.exists(os.path.join(carpeta, f["Image"])):
            sys.exit(f"No está el archivo {f['Image']} al lado del CSV.")

    nombre = lambda ruta: os.path.splitext(os.path.basename(ruta))[0]  # noqa: E731
    existentes = {r.asset.name: r.asset.resource_name for r in consulta(
        svc, cid, "SELECT asset.name, asset.resource_name FROM asset WHERE asset.type = 'IMAGE'")}
    ya_vinculado = {(r.ad_group_asset.ad_group, r.ad_group_asset.asset) for r in consulta(
        svc, cid, "SELECT ad_group_asset.ad_group, ad_group_asset.asset FROM ad_group_asset "
                  "WHERE ad_group_asset.field_type = 'AD_IMAGE' AND ad_group_asset.status != 'REMOVED'")}

    archivos = sorted({f["Image"] for f in filas})
    nuevos = [x for x in archivos if nombre(x) not in existentes]
    modo = "SUBIDA REAL" if a.aplicar else "simulación (no escribe)"
    print(f"{modo} · cuenta {cid} · {len(filas)} vínculos en {len({(f['Campaign'], f['Ad group']) for f in filas})} "
          f"grupos · {len(archivos)} imágenes, {len(nuevos)} nuevas")

    registro = {"cuenta": cid, "csv": os.path.relpath(a.csv, ROOT), "fecha": dt.datetime.now().isoformat(timespec="seconds"),
                "imagenes": [], "vinculos": []}
    recurso = {nombre(x): existentes[nombre(x)] for x in archivos if nombre(x) in existentes}
    fallas = 0
    for i in range(0, len(archivos), LOTE):
        tanda = archivos[i:i + LOTE]
        ops, temporales, vinculos_tanda = [], {}, []
        for k, x in enumerate(tanda):
            if nombre(x) in recurso:
                continue
            temp = f"customers/{cid}/assets/{-(k + 1)}"
            op = c.get_type("MutateOperation")
            asset = op.asset_operation.create
            asset.resource_name, asset.name, asset.type_ = temp, nombre(x), c.enums.AssetTypeEnum.IMAGE
            asset.image_asset.data = open(os.path.join(carpeta, x), "rb").read()
            ops.append(op)
            temporales[nombre(x)] = temp
        for f in filas:
            if f["Image"] not in tanda:
                continue
            ag = grupos[(f["Campaign"], f["Ad group"])]
            ref = recurso.get(nombre(f["Image"])) or temporales[nombre(f["Image"])]
            if (ag, ref) in ya_vinculado:
                continue
            op = c.get_type("MutateOperation")
            v = op.ad_group_asset_operation.create
            v.ad_group, v.asset, v.field_type = ag, ref, c.enums.AssetFieldTypeEnum.AD_IMAGE
            ops.append(op)
            vinculos_tanda.append(f)
        if not ops:
            continue
        req = c.get_type("MutateGoogleAdsRequest")
        req.customer_id, req.validate_only = cid, not a.aplicar
        req.mutate_operations.extend(ops)
        try:
            resp = svc.mutate(request=req)
        except GoogleAdsException as e:
            fallas += 1
            print(f"FALLA en la tanda {i // LOTE + 1} ({', '.join(tanda)[:120]}):", *errores(e), sep="\n  ")
            continue
        if a.aplicar:
            creados = [r for r in resp.mutate_operation_responses]
            n_img = len(temporales)
            for x, r in zip(temporales, creados[:n_img]):
                recurso[x] = r.asset_result.resource_name
                registro["imagenes"].append({"nombre": x, "recurso": r.asset_result.resource_name})
            for f, r in zip(vinculos_tanda, creados[n_img:]):
                registro["vinculos"].append({"campana": f["Campaign"], "grupo": f["Ad group"], "imagen": f["Image"],
                                             "recurso": r.ad_group_asset_result.resource_name})
        print(f"  tanda {i // LOTE + 1}: {len(temporales)} imágenes, {len(vinculos_tanda)} vínculos "
              + ("subidos" if a.aplicar else "validados"))
    if a.aplicar and (registro["imagenes"] or registro["vinculos"]):
        ruta = os.path.join(carpeta, "subida_" + dt.datetime.now().strftime("%Y%m%d_%H%M%S") + ".json")
        json.dump(registro, open(ruta, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print(f"Registro: {os.path.relpath(ruta, ROOT)} · {len(registro['imagenes'])} imágenes, "
              f"{len(registro['vinculos'])} vínculos")
    elif not a.aplicar:
        print("Nada se escribió. Para subir de verdad, repetir con --aplicar.")
    return 1 if fallas else 0


if __name__ == "__main__":
    sys.exit(main())
