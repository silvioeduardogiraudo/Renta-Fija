"""Baja precios de IOL (plazo 24hs) y los guarda en prices.json para la página.
Usa los secretos IOL_USER e IOL_PASS configurados en GitHub (nunca escritos en el código)."""
import json, os, sys, datetime, requests

BASE = "https://api.invertironline.com"
USD = ["GD29D","GD30D","GD35D","GD38D","GD41D","GD46D","AL29D","AL30D","AL35D","AE38D","AL41D","AO27D","AO28D","AN29D","AO29D"]
ARS = ["T15E7","S16F7","T30A7","T31Y7","T30J7","S16L7",
       "TZXM7","TZXA7","TZXY7","TZX27","TZXS7","TZXO7","TZXD7","TZXM8","TZX28","TZXS8","TZXD8","TZXM9","TX28","TMG28","D31M7","TMVE8","TMF27","TML27","TMG27","TMF28","TXMJ8","TXMD8","TXMJ9","TXMD9","TXMJ0"]

ONS = ["YMCXD","YM34D","YM38D","YM39D","YM43D","YM44D","VSCXD","VSCVD","VSCRD","VSCPD",
       "MGCRD","MGCOD","MGCMD","MGCND","MGCTD","MGCVD","MGCQD","IRCPD","IRCOD","IRCFD","IRCJD",
       "PLC3D","PLC7D","PLC4D","PLC5D","TTCAD","TTCDD","TTCBD","NPCDD","NPCED","RUCED","RUCDD","DNCAD","DNCBD","TLCPD","TLCTD","TLCMD","PN43D","PN35D","PN37D","TSC4D","TSC3D","GN49D","CACDD","CAC5D"]

SOB_ARS = ["GD29","GD30","GD35","GD38","GD41","GD46","AL29","AL30","AL35","AE38","AL41","AO27","AO28","AN29","AO29"]

def token():
    r = requests.post(f"{BASE}/token", data={
        "username": os.environ["IOL_USER"], "password": os.environ["IOL_PASS"],
        "grant_type": "password"}, timeout=30)
    if r.status_code != 200:
        sys.exit(f"Error de login en IOL ({r.status_code}): revisá usuario/contraseña o que la API esté habilitada.")
    return r.json()["access_token"]

DET = {}  # detalle por ticker: último, monto operado y puntas (compra/venta)

def _punta(j):
    p = j.get("puntas")
    if isinstance(p, list): p = p[0] if p else None
    if not isinstance(p, dict): return None, None
    c, v = p.get("precioCompra"), p.get("precioVenta")
    return (float(c) if c and c > 0 else None), (float(v) if v and v > 0 else None)

def precio(tk, sym):
    h = {"Authorization": f"Bearer {tk}"}
    urls = [f"{BASE}/api/v2/bCBA/Titulos/{sym}/Cotizacion?model.simbolo={sym}&model.mercado=bCBA&model.plazo=t1",
            f"{BASE}/api/v2/bCBA/Titulos/{sym}/Cotizacion"]
    for u in urls:
        try:
            r = requests.get(u, headers=h, timeout=30)
            if r.status_code == 200:
                j = r.json()
                p = j.get("ultimoPrecio")
                if p and p > 0:
                    c, v = _punta(j)
                    DET[sym] = {"p": float(p), "m": float(j.get("montoOperado") or 0), "c": c, "v": v}
                    return float(p)
        except Exception as e:
            print(sym, "error:", e)
    print(sym, "sin precio")
    return None

def canje(tk):
    """Bonos soberanos en sus tres monedas: pesos, MEP (D) y cable (C)."""
    out = {}
    for b in SOB_ARS:
        precio(tk, b + "C")
        d, c, a = DET.get(b + "D"), DET.get(b + "C"), DET.get(b)
        if d and c:
            out[b] = {"d": d, "c": c, "a": a}
    print("Canje C/D:", len(out), "bonos")
    return out

def serie_bcra(var, nombre, atras=40, adelante=40):
    """Serie de una variable del BCRA (30 = CER, 5 = dólar mayorista Com. A 3500)."""
    hoy = datetime.date.today()
    desde, hasta = (hoy - datetime.timedelta(days=atras)).isoformat(), (hoy + datetime.timedelta(days=adelante)).isoformat()
    for ver in ("v4.0", "v3.0"):
        url = f"https://api.bcra.gob.ar/estadisticas/{ver}/monetarias/{var}?desde={desde}&hasta={hasta}&limit=1000"
        for verify in (True, False):
            try:
                r = requests.get(url, timeout=30, verify=verify)
                if r.status_code != 200:
                    print("BCRA", nombre, ver, r.status_code); break
                res = r.json().get("results", [])
                filas = res[0].get("detalle", res) if res and "detalle" in res[0] else res
                serie = {f["fecha"][:10]: float(f["valor"]) for f in filas if "fecha" in f and "valor" in f}
                if serie:
                    print(nombre + ":", len(serie), "datos, último", max(serie), serie[max(serie)])
                    return serie
            except Exception as e:
                print("BCRA", nombre, ver, "verify" if verify else "sin verify", "error:", e)
    print("No se pudo obtener", nombre)
    return {}

def cer():
    return serie_bcra(30, "CER")

def a3500():
    s = serie_bcra(5, "A3500", atras=15, adelante=0)
    if not s: return None
    f = max(s); return {"fecha": f, "valor": s[f]}

def main():
    tk = token()
    usd = {s[:-1]: p for s in USD if (p := precio(tk, s))}
    ars = {s: p for s in ARS if (p := precio(tk, s))}
    ons = {s: p for s in ONS if (p := precio(tk, s))}
    sobars = {s: p for s in SOB_ARS if (p := precio(tk, s))}
    onsars = {s: p for s in ONS if (p := precio(tk, s[:-1] + "O"))}
    cj = canje(tk)
    print("USD:", usd); print("ARS:", ars)
    if not usd and not ars:
        sys.exit("No se obtuvo ningún precio; no se actualiza el archivo.")
    ahora = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=-3)))
    serie = cer()
    if not serie:
        try:  # si el BCRA falla, conservar la última serie guardada
            serie = json.load(open("prices.json")).get("cer", {})
        except Exception:
            serie = {}
    dol = a3500()
    if not dol:
        try:
            dol = json.load(open("prices.json")).get("a3500")
        except Exception:
            dol = None
    with open("prices.json", "w") as f:
        json.dump({"actualizado": ahora.strftime("%d/%m/%Y %H:%M"), "usd": usd, "ars": ars, "ons": ons, "cer": serie, "a3500": dol, "sobars": sobars, "onsars": onsars, "canje": cj}, f, indent=1)
    guardar_historial(ahora, usd, ars, ons, sobars, onsars, dol)

def guardar_historial(ahora, usd, ars, ons, sobars, onsars, dol):
    """Guarda un cierre por día en historial.json: cada corrida pisa el dato del día,
    así queda el último precio de la rueda. Si un precio falta en esta corrida, se conserva el anterior del mismo día."""
    try:
        hist = json.load(open("historial.json"))
    except Exception:
        hist = {}
    dia = ahora.strftime("%Y-%m-%d")
    previo = hist.get(dia, {})
    nuevo = {}
    for clave, datos in (("usd", usd), ("ars", ars), ("ons", ons), ("sobars", sobars), ("onsars", onsars)):
        nuevo[clave] = {**previo.get(clave, {}), **datos}
    nuevo["a3500"] = (dol or {}).get("valor", previo.get("a3500"))
    hist[dia] = nuevo
    with open("historial.json", "w") as f:
        json.dump(dict(sorted(hist.items())), f, separators=(",", ":"))
    print("Historial:", len(hist), "días guardados")

if __name__ == "__main__":
    main()
