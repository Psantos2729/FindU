"""Aplica posiciones del QS World University Rankings a data/universidades/<id>.json.

Uso:  python tools/aplicar_ranking.py <resultado.json> [AAAA-MM-DD]

<resultado.json> es { "<id>": { "anio", "posicion", "fuente", "razon" } }.
Con posición: escribe rankings.mundial y quita su razón de sin_dato.
Sin posición: deja posicion null y anota la razón en sin_dato.
"""
import json
import sys
from datetime import date
from pathlib import Path

from uni_io import leer, guardar


def aplicar(uni, r, hoy):
    sin = uni.setdefault("sin_dato", {})
    if r.get("posicion") is None:
        uni["rankings"]["mundial"] = {"posicion": None}
        sin["rankings.mundial"] = r.get("razon") or "No se encontró en QS WUR"
        return False
    uni["rankings"]["mundial"] = {"sistema": "QS WUR", "anio": r["anio"], "posicion": r["posicion"],
                                  "fuente": r["fuente"], "verificado_en": hoy}
    sin.pop("rankings.mundial", None)
    return True


def main():
    resultado = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    hoy = sys.argv[2] if len(sys.argv) > 2 else date.today().isoformat()
    con, sin = 0, 0
    for uid, r in resultado.items():
        uni, sangria = leer(uid)
        if uni is None:
            print(f"AVISO  no existe {uid}.json")
            continue
        if aplicar(uni, r, hoy):
            con += 1
        else:
            sin += 1
        guardar(uid, uni, sangria)
    print(f"Ranking aplicado: {con} con posición, {sin} sin dato.")


if __name__ == "__main__":
    main()
