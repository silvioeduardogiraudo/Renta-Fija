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
    # En IOL las ONs están dentro de "Bonos", separadas por panel
    for n in ["Bonos"]:
        q = urllib.parse.quote(n)
        pan = get(tk, f"/api/v2/argentina/Titulos/Cotizacion/Paneles/{q}")
        out["paneles"][n] = pan
        lista = [p.get("panel") for p in pan if isinstance(p, dict)] if pan else ["Todos"]
        for p in lista:
            res = get(tk, f"/api/v2/Cotizaciones/{q}/{urllib.parse.quote(p)}/argentina")
            if res and res.get("titulos"):
                for t in res["titulos"]:
                    t["_panel"] = p
                out["titulos"] += res["titulos"]
    print("ONs encontradas:", len(out["titulos"]))
    json.dump(out, open("ons_lista.json", "w"), indent=1, ensure_ascii=False)

if __name__ == "__main__":
    main()
