"""Descarga de IOL la lista completa de ONs (con precio y volumen) y la guarda en ons_lista.json.
Se corre a mano desde la pestaña Acciones. Usa los mismos secretos IOL_USER e IOL_PASS.
Prueba varias formas de pedir los paneles y anota en "log" qué respondió cada una."""
import json, urllib.parse, requests
from fetch_prices import token, BASE

LOG = []

def get(tk, path):
    try:
        r = requests.get(BASE + path, headers={"Authorization": f"Bearer {tk}"}, timeout=60)
        js = r.json() if r.status_code == 200 else None
    except Exception as e:
        LOG.append([path, "error", str(e)[:100]]); return None
    n = len(js.get("titulos", [])) if isinstance(js, dict) else (len(js) if isinstance(js, list) else 0)
    LOG.append([path, r.status_code, n])
    print(r.status_code, n, path)
    return js

def main():
    tk = token()
    q = urllib.parse.quote
    vistos = {}
    def sumar(res, etiqueta):
        for t in (res or {}).get("titulos", []) if isinstance(res, dict) else []:
            t["_panel"] = etiqueta
            vistos.setdefault(t.get("simbolo"), t)
    paneles = ["Bonos corporativos en dólares", "Bonos corporativos en pesos",
               "Obligaciones Negociables", "obligacionesNegociables", "Todos", "todos"]
    pan = get(tk, "/api/v2/argentina/Titulos/Cotizacion/Paneles/Bonos")
    if isinstance(pan, list):
        paneles = [p.get("panel") for p in pan if isinstance(p, dict)] + paneles
    for instr in ["Bonos", "bonos", "obligacionesNegociables", "ObligacionesNegociables", "Obligaciones Negociables", "ON"]:
        for p in dict.fromkeys(paneles):
            sumar(get(tk, f"/api/v2/Cotizaciones/{q(instr)}/{q(p)}/argentina"), f"{instr} / {p}")
            sumar(get(tk, f"/api/v2/Cotizaciones/{q(instr)}/argentina/{q(p)}"), f"{instr} / {p} (b)")
    titulos = list(vistos.values())
    print("Títulos encontrados:", len(titulos))
    json.dump({"titulos": titulos, "log": LOG}, open("ons_lista.json", "w"), indent=1, ensure_ascii=False)

if __name__ == "__main__":
    main()
