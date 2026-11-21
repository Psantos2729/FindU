"""Leer y guardar data/universidades/<id>.json respetando la sangría de cada archivo."""
import json
from pathlib import Path

UNIS = Path(__file__).resolve().parent.parent / "data" / "universidades"


def ruta_de(uid):
    return UNIS / f"{uid}.json"


def leer(uid):
    """Devuelve (uni, sangria) o (None, None) si el archivo no existe."""
    ruta = ruta_de(uid)
    if not ruta.is_file():
        return None, None
    texto = ruta.read_text(encoding="utf-8")
    lineas = texto.splitlines()
    sangria = len(lineas[1]) - len(lineas[1].lstrip(" ")) if len(lineas) > 1 else 2
    return json.loads(texto), sangria or 2


def guardar(uid, uni, sangria=2):
    ruta_de(uid).write_text(json.dumps(uni, ensure_ascii=False, indent=sangria) + "\n", encoding="utf-8")
