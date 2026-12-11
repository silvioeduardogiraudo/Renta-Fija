"""Descarga de IOL la lista completa de ONs (con precio y volumen) y la guarda en ons_lista.json.
Se corre a mano desde la pestaña Acciones. Usa los mismos secretos IOL_USER e IOL_PASS."""
import json, urllib.parse, requests
from fetch_prices import token, BASE

def get(tk, path):
    r = requests.get(BASE + path, headers={"Authorization": f"Bearer {tk}"}, timeout=60)
    print(r.status_code, path)
    return r.json() if r.status_code == 200 else None

def main():
    tk = token()
    out = {"instrumentos": None, "paneles": {}, "titulos": []}
    inst = get(tk, "/api/v2/argentina/Titulos/Cotizacion/Instrumentos")
    out["instrumentos"] = inst
    nombres = []
    for i in inst or []:
        n = i.get("instrumento") if isinstance(i, dict) else str(i)
        if n and "bligac" in n.lower():
            nombres.append(n)
    if not nombres:
        nombres = ["obligacionesNegociables", "Obligaciones Negociables"]
    for n in nombres:
        q = urllib.parse.quote(n)
        pan = get(tk, f"/api/v2/argentina/Titulos/Cotizacion/Paneles/{q}")
        out["paneles"][n] = pan
        lista = [p.get("panel") for p in pan if isinstance(p, dict)] if pan else ["Todos", "todos"]
        for p in lista:
            res = get(tk, f"/api/v2/Cotizaciones/{q}/{urllib.parse.quote(p)}/argentina")
            if res and res.get("titulos"):
                out["titulos"] += res["titulos"]
    print("ONs encontradas:", len(out["titulos"]))
    json.dump(out, open("ons_lista.json", "w"), indent=1, ensure_ascii=False)

if __name__ == "__main__":
    main()
