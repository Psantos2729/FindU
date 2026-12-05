"""Aplica promedio de referencia y costo de vida propio a data/universidades/<id>.json.

Uso:  python tools/aplicar_extra.py <resultado.json> [...] [--fecha AAAA-MM-DD]

<resultado.json> es { "<id>": { "gpa": {...} | {"razon"}, "vida": {...} | {"razon"} } }.
- gpa: { valor, escala, fuente, nota?, aproximado? } va a requisitos.gpa_referencia.
- vida: { valor, anio?, fuente, nota? } en la moneda de la universidad va a costo_anual.vida
  y reemplaza la referencia del país; aplicar_paises.py ya no la toca porque es propia.
Sin valor, la razón queda en sin_dato (requisitos.gpa_referencia o costo_anual.vida).
"""
import json
import sys
from datetime import date
from pathlib import Path

from uni_io import leer, guardar


def dato(d, hoy, extra=()):
    nuevo = {"valor": d["valor"], **{k: d[k] for k in extra if d.get(k) is not None},
             "fuente": d["fuente"], "verificado_en": hoy}
    if d.get("nota"):
        nuevo["nota"] = d["nota"]
    if d.get("aproximado"):
        nuevo["aproximado"] = True
    return nuevo


def aplicar(uid, r, hoy):
    uni, sangria = leer(uid)
    if uni is None:
        return []
    sin = uni.setdefault("sin_dato", {})
    hecho = []
    g = r.get("gpa")
    if g and g.get("valor") is not None and g.get("fuente") and g.get("escala"):
        uni["requisitos"]["gpa_referencia"] = dato(g, hoy, ("escala",))
        sin.pop("requisitos.gpa_referencia", None)
        hecho.append("gpa")
    elif g and g.get("razon"):
        sin["requisitos.gpa_referencia"] = g["razon"]
    v = r.get("vida")
    if v and v.get("valor") is not None and v.get("fuente"):
        nota = v.get("nota") or ""
        if v.get("anio"):
            nota = f"{v['anio']}: {nota}".strip(": ")
        uni["costo_anual"]["vida"] = dato({**v, "nota": nota}, hoy)
        sin.pop("costo_anual.vida", None)
        hecho.append("vida")
    elif v and v.get("razon"):
        sin["costo_anual.vida"] = v["razon"]
    guardar(uid, uni, sangria)
    return hecho


def main():
    args = sys.argv[1:]
    hoy = date.today().isoformat()
    if "--fecha" in args:
        i = args.index("--fecha")
        hoy = args[i + 1]
        del args[i:i + 2]
    cuenta = {"gpa": 0, "vida": 0}
    for ruta in args:
        for uid, r in json.loads(Path(ruta).read_text(encoding="utf-8")).items():
            for campo in aplicar(uid, r, hoy):
                cuenta[campo] += 1
    print(f"Promedio de referencia: {cuenta['gpa']}. Costo de vida propio: {cuenta['vida']}.")


if __name__ == "__main__":
    main()
