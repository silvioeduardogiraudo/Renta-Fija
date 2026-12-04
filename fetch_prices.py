"""Baja precios de IOL (plazo 24hs) y los guarda en prices.json para la página.
Usa los secretos IOL_USER e IOL_PASS configurados en GitHub (nunca escritos en el código)."""
import json, os, sys, datetime, requests

BASE = "https://api.invertironline.com"
USD = ["GD29D","GD30D","GD35D","GD38D","GD41D","GD46D","AL29D","AL30D","AL35D","AE38D","AL41D","AO27D","AO28D","AN29D","AO29D"]
ARS = ["T15E7","S16F7","T30A7","T31Y7","T30J7","S16L7"]

def token():
    r = requests.post(f"{BASE}/token", data={
        "username": os.environ["IOL_USER"], "password": os.environ["IOL_PASS"],
        "grant_type": "password"}, timeout=30)
    if r.status_code != 200:
        sys.exit(f"Error de login en IOL ({r.status_code}): revisá usuario/contraseña o que la API esté habilitada.")
    return r.json()["access_token"]

def precio(tk, sym):
    h = {"Authorization": f"Bearer {tk}"}
    urls = [f"{BASE}/api/v2/bCBA/Titulos/{sym}/Cotizacion?model.simbolo={sym}&model.mercado=bCBA&model.plazo=t1",
            f"{BASE}/api/v2/bCBA/Titulos/{sym}/Cotizacion"]
    for u in urls:
        try:
            r = requests.get(u, headers=h, timeout=30)
            if r.status_code == 200:
                p = r.json().get("ultimoPrecio")
                if p and p > 0:
                    return float(p)
        except Exception as e:
            print(sym, "error:", e)
    print(sym, "sin precio")
    return None

def main():
    tk = token()
    usd = {s[:-1]: p for s in USD if (p := precio(tk, s))}
    ars = {s: p for s in ARS if (p := precio(tk, s))}
    print("USD:", usd); print("ARS:", ars)
    if not usd and not ars:
        sys.exit("No se obtuvo ningún precio; no se actualiza el archivo.")
    ahora = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=-3)))
    with open("prices.json", "w") as f:
        json.dump({"actualizado": ahora.strftime("%d/%m/%Y %H:%M"), "usd": usd, "ars": ars}, f, indent=1)

if __name__ == "__main__":
    main()
