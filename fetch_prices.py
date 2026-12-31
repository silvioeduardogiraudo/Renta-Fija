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

FCI_CATS = {"mm": "mercadoDinero", "rf": "rentaFija", "rm": "rentaMixta", "rv": "rentaVariable"}
FCI_API = "https://api.argentinadatos.com/v1/finanzas/fci"

def _fci_lista(cat, fecha):
    try:
        r = requests.get(f"{FCI_API}/{cat}/{fecha}", timeout=25)
        if r.status_code == 200 and isinstance(r.json(), list) and r.json():
            return r.json()
    except Exception as e:
        print("FCI", cat, fecha, "error:", e)
    return None

def _fci_atras(cat, f0, dias):
    """Lista del primer día con datos, yendo para atrás desde f0 - dias."""
    for k in range(0, 8):
        d = f0 - datetime.timedelta(days=dias + k)
        l = _fci_lista(cat, d.strftime("%Y/%m/%d"))
        if l:
            return l, (f0 - d).days
    return None, None

def _norm(s):
    return "".join(ch for ch in str(s).lower() if ch.isalnum())

def _fci_detalles():
    """Ficha de cada fondo: administradora, benchmark, horizonte, moneda, plazo de rescate, honorarios."""
    try:
        r = requests.get(f"{FCI_API}/fondos", timeout=60)
        if r.status_code != 200:
            print("FCI detalles", r.status_code); return {}
        j = r.json()
        lst = j.get("fondos", j) if isinstance(j, dict) else j
        out = {}
        for x in lst or []:
            n = x.get("nombre")
            if not n:
                continue
            h = x.get("honorarios") or {}
            out[_norm(n)] = {"adm": x.get("administradora") or "", "bench": x.get("benchmark") or "",
                             "hor": x.get("horizonte") or "", "dur": x.get("duracion") or "",
                             "mon": x.get("moneda") or "", "liq": x.get("plazoLiquidacionDias"),
                             "min": x.get("inversionMinima"), "fee": h.get("honorarioGerente"),
                             "tipo": x.get("tipoRenta") or ""}
        print("FCI detalles:", len(out), "fondos")
        return out
    except Exception as e:
        print("FCI detalles error:", e)
        return {}

def fci(prev):
    """Rendimientos de los fondos más grandes de cada tipo (CNV vía ArgentinaDatos).
    Los valores de cuotaparte son diarios: se recalcula cada 3 horas como mucho."""
    ahora = datetime.datetime.now(datetime.timezone.utc)
    if prev and prev.get("calc") and prev.get("fondos"):
        try:
            if (ahora - datetime.datetime.fromisoformat(prev["calc"])).total_seconds() < 3 * 3600:
                return prev
        except Exception:
            pass
    out, fecha = {}, None
    det = _fci_detalles()
    for clave, cat in FCI_CATS.items():
        ult = _fci_lista(cat, "ultimo")
        if not ult:
            continue
        f0s = max(str(x.get("fecha", ""))[:10] for x in ult)
        try:
            f0 = datetime.date.fromisoformat(f0s)
        except Exception:
            continue
        fecha = max(fecha or f0s, f0s)
        l7, d7 = _fci_atras(cat, f0, 7)
        l30, d30 = _fci_atras(cat, f0, 30)
        v7 = {x["fondo"]: x.get("vcp") for x in (l7 or []) if x.get("fondo")}
        v30 = {x["fondo"]: x.get("vcp") for x in (l30 or []) if x.get("fondo")}
        filas = []
        for x in ult:
            n, v, pat = x.get("fondo"), x.get("vcp"), x.get("patrimonio") or 0
            if not n or not v or v <= 0 or not v30.get(n):
                continue
            r30 = v / v30[n] - 1
            if abs(r30) > 0.6:      # dato raro: se descarta
                continue
            r7 = v / v7[n] - 1 if v7.get(n) else None
            d = det.get(_norm(n), {})
            mon = str(d.get("mon", "")).upper()
            if mon:
                usd = ("USD" in mon) or ("DOL" in mon) or ("U$S" in mon)
            else:
                usd = any(k in n.lower() for k in ("dólar", "dolar", "usd", "u$s", "u$d", "dollar"))
            fila = {"f": n, "m": "USD" if usd else "ARS", "r30": round(r30, 6), "d30": d30,
                    "r7": round(r7, 6) if r7 is not None else None, "d7": d7, "pat": float(pat),
                    "h": d.get("hor") or x.get("horizonte") or ""}
            for k in ("adm", "bench", "dur", "liq", "min", "fee"):
                if d.get(k) not in (None, ""):
                    fila[k] = d[k]
            filas.append(fila)
        filas.sort(key=lambda z: -z["pat"])
        ars = [z for z in filas if z["m"] == "ARS"][:60]
        usdl = [z for z in filas if z["m"] == "USD"][:25]
        out[clave] = ars + usdl
        print("FCI", cat, len(ult), "fondos,", len(out[clave]), "guardados")
    if not out:
        print("FCI: sin datos, se conserva lo anterior")
        return prev
    return {"fecha": fecha, "calc": ahora.isoformat(), "fondos": out}

def tasas(prev):
    """Plazo fijo por banco y cauciones en pesos (ArgentinaDatos). Se recalcula cada 3 horas como mucho."""
    ahora = datetime.datetime.now(datetime.timezone.utc)
    if prev and prev.get("calc"):
        try:
            if (ahora - datetime.datetime.fromisoformat(prev["calc"])).total_seconds() < 3 * 3600:
                return prev
        except Exception:
            pass
    out = {"calc": ahora.isoformat()}
    try:
        r = requests.get("https://api.argentinadatos.com/v1/finanzas/tasas/plazoFijo", timeout=30)
        if r.status_code == 200:
            out["pf"] = [{"e": x.get("entidad"), "c": x.get("tnaClientes"), "n": x.get("tnaNoClientes")}
                         for x in r.json() if x.get("entidad") and (x.get("tnaClientes") or x.get("tnaNoClientes"))]
    except Exception as e:
        print("Plazo fijo error:", e)
    try:
        r = requests.get("https://api.argentinadatos.com/v1/finanzas/cauciones/ars", timeout=30)
        if r.status_code == 200:
            out["cau"] = [{"p": x.get("plazo"), "t": x.get("tasaActual"), "f": x.get("fechaOperacion")}
                          for x in r.json() if x.get("plazo") and x.get("tasaActual")]
    except Exception as e:
        print("Cauciones error:", e)
    print("Tasas:", len(out.get("pf", [])), "bancos,", len(out.get("cau", [])), "plazos de caución")
    if not out.get("pf") and not out.get("cau"):
        return prev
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
    try:
        fci_prev = json.load(open("prices.json")).get("fci")
    except Exception:
        fci_prev = None
    try:
        tasas_prev = json.load(open("prices.json")).get("tasas")
    except Exception:
        tasas_prev = None
    try:
        ts = tasas(tasas_prev)
    except Exception as e:
        print("Tasas error:", e); ts = tasas_prev
    try:
        fondos = fci(fci_prev)
    except Exception as e:
        print("FCI error:", e); fondos = fci_prev
    with open("prices.json", "w") as f:
        json.dump({"actualizado": ahora.strftime("%d/%m/%Y %H:%M"), "usd": usd, "ars": ars, "ons": ons, "cer": serie, "a3500": dol, "sobars": sobars, "onsars": onsars, "canje": cj, "fci": fondos, "tasas": ts}, f, indent=1)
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
