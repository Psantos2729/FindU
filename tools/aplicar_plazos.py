"""Aplica plazos investigados a data/universidades/<id>.json.

Uso:  python tools/aplicar_plazos.py <resultado.json> [...] [--fecha AAAA-MM-DD] [--sumar]

<resultado.json> es { "<id>": { "plazos": [...], "razon": "..." } }. Cada plazo necesita
`tipo`, `nombre`, `fecha` (AAAA-MM-DD) y `fuente`; el que no los trae se descarta.
Reemplaza los plazos propios de la universidad y deja intactos los del país ("origen": "pais").
Con --sumar (segunda pasada) conserva los propios que ya tenía, salvo los de la misma fecha.
Sin cierre de solicitud válido, la razón queda en sin_dato.plazos.
"""
import json
import re
import sys
from datetime import date
from pathlib import Path

from uni_io import leer, guardar

TIPOS = {"solicitud", "apertura", "beca", "documentos"}
CAMPOS = ("tipo", "nombre", "fecha", "ingreso", "referencia", "aproximado", "fuente")


def limpiar(p, hoy):
    """Devuelve el plazo con solo los campos del esquema, o None si no sirve."""
    if p.get("tipo") not in TIPOS or not p.get("nombre") or not p.get("fuente"):
        return None
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(p.get("fecha") or "")):
        return None
    limpio = {k: p[k] for k in CAMPOS if p.get(k) not in (None, False, "")}
    limpio["verificado_en"] = hoy
    return limpio


def aplicar(uid, r, hoy, sumar=False):
    uni, sangria = leer(uid)
    if uni is None:
        return "falta"
    validos = [x for x in (limpiar(p, hoy) for p in r.get("plazos") or []) if x]
    if sumar:
        fechas = {p["fecha"] for p in validos}
        validos += [p for p in uni.get("plazos", []) if p.get("origen") != "pais" and p["fecha"] not in fechas]
    validos.sort(key=lambda p: p["fecha"])
    del_pais = [p for p in uni.get("plazos", []) if p.get("origen") == "pais"]
    uni["plazos"] = validos + del_pais
    sin = uni.setdefault("sin_dato", {})
    if not uni["plazos"]:
        uni.pop("plazos")
    if any(p["tipo"] == "solicitud" for p in validos):
        sin.pop("plazos", None)
    else:
        sin["plazos"] = r.get("razon") or "No se encontró una fecha de cierre publicada."
    guardar(uid, uni, sangria)
    return "con" if validos else "sin"


def main():
    args = sys.argv[1:]
    hoy = date.today().isoformat()
    if "--fecha" in args:
        i = args.index("--fecha")
        hoy = args[i + 1]
        del args[i:i + 2]
    sumar = "--sumar" in args
    args = [a for a in args if a != "--sumar"]
    cuenta = {"con": 0, "sin": 0, "falta": 0}
    for ruta in args:
        for uid, r in json.loads(Path(ruta).read_text(encoding="utf-8")).items():
            resultado = aplicar(uid, r, hoy, sumar)
            cuenta[resultado] += 1
            if resultado == "falta":
                print(f"AVISO  {uid}: no existe data/universidades/{uid}.json")
    print(f"Con plazos: {cuenta['con']}. Sin plazo: {cuenta['sin']}. Ids desconocidos: {cuenta['falta']}.")


if __name__ == "__main__":
    main()
