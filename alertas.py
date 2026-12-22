"""Revisa las alertas activas y manda un mail cuando se cumplen.
Corre después de fetch_prices.py, con los precios recién guardados en prices.json.
Necesita los secretos SUPABASE_SERVICE_KEY, ALERT_MAIL y ALERT_PASS (contraseña de aplicación de Gmail)."""
import os, json, smtplib, datetime, sys
from email.mime.text import MIMEText
import requests

SUPABASE_URL = "https://naabxiwwbuhoapouhwxf.supabase.co"
SITIO = "https://silvioeduardogiraudo.github.io/Renta-Fija/#plan-pro"
def _limpio(nombre):
    # quita espacios y saltos de línea que se cuelan al pegar los secretos
    return "".join((os.environ.get(nombre) or "").split()) or None
KEY, MAIL, PASS = _limpio("SUPABASE_SERVICE_KEY"), _limpio("ALERT_MAIL"), _limpio("ALERT_PASS")

def main():
    if not (KEY and MAIL and PASS):
        print("Alertas: faltan secretos, no se revisan."); return
    H = {"apikey": KEY, "Content-Type": "application/json"}
    if not KEY.startswith("sb_"):
        H["Authorization"] = "Bearer " + KEY  # clave service_role vieja (JWT)
    r = requests.get(f"{SUPABASE_URL}/rest/v1/alertas?activa=eq.true&select=*", headers=H, timeout=30)
    if r.status_code != 200:
        print("Alertas: no se pudieron leer", r.status_code, r.text[:200]); return
    alertas = r.json()
    precios = json.load(open("prices.json"))
    print("Alertas activas:", len(alertas))
    cumplidas = []
    for a in alertas:
        p = (precios.get(a["grupo"]) or {}).get(a["ticker"])
        if not p:
            continue
        u = float(a["precio_umbral"])
        if (a["direccion"] == "menor" and p <= u) or (a["direccion"] == "mayor" and p >= u):
            cumplidas.append((a, p))
    if not cumplidas:
        return
    smtp = smtplib.SMTP_SSL("smtp.gmail.com", 465, timeout=30)
    smtp.login(MAIL, PASS)
    ahora = datetime.datetime.now(datetime.timezone.utc).isoformat()
    for a, p in cumplidas:
        if not a.get("email"):
            continue
        cuerpo = (f"Hola,\n\nSe cumplió tu alerta: {a['descripcion']}.\n"
                  f"Precio de {a['ticker']} en la última actualización: {p:,.2f}\n\n"
                  f"Mirá el detalle en la plataforma: {SITIO}\n\n"
                  "La alerta quedó cumplida. Si querés volver a recibirla, reactivala desde \"Mis alertas\".\n\n"
                  "Renta Fija Argentina · Silvio Giraudo, Agente Productor registrado en CNV.\n"
                  "Este aviso es informativo y no constituye una recomendación de inversión.")
        msg = MIMEText(cuerpo, "plain", "utf-8")
        msg["Subject"] = f"Alerta Renta Fija: {a['descripcion']}"
        msg["From"] = f"Renta Fija Argentina <{MAIL}>"
        msg["To"] = a["email"]
        try:
            smtp.sendmail(MAIL, [a["email"]], msg.as_string())
            requests.patch(f"{SUPABASE_URL}/rest/v1/alertas?id=eq.{a['id']}", headers=H,
                           json={"activa": False, "cumplida_en": ahora, "precio_cumplida": p}, timeout=30)
            print("Alerta enviada:", a["id"], a["ticker"])
        except Exception as e:
            print("Alerta", a["id"], "error:", e)
    smtp.quit()

if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print("Alertas: error general", e)
    sys.exit(0)
