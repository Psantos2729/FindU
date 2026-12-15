"""Lista los huecos de datos de cada universidad, para investigar solo lo que falta.

Uso:  python tools/faltantes.py [id ...] [--pack <id_pack>] [--campo <campo>]

- Sin argumentos revisa todas las fichas de data/universidades/.
- Con ids o con --pack revisa solo esas fichas.
- Con --campo muestra solo las fichas a las que les falta ese campo.
Imprime un resumen por campo y luego una línea por ficha: `id: campo1, campo2…`.
Un hueco con razón en `sin_dato` se marca con `*` (ya se buscó y no se encontró).
"""
import json
import sys
from pathlib import Path

from uni_io import UNIS

PACKS = UNIS.parent / "packs"


def _vacio(valor):
    return valor is None or valor == [] or valor == {}


def huecos(uni):
    """Devuelve {campo: clave_sin_dato} de los datos que faltan en la ficha."""
    costo = uni.get("costo_anual") or {}
    req = uni.get("requisitos") or {}
    rango = costo.get("matricula_rango") or {}
    revisar = {
        "matricula": ("costo_anual.matricula", (costo.get("matricula") or {}).get("valor") is None
                      and rango.get("min") is None),
        "vida": ("costo_anual.vida", (costo.get("vida") or {}).get("valor") is None),
        "aceptacion": ("aceptacion.tasa_pct",
                       ((uni.get("aceptacion") or {}).get("tasa_pct") or {}).get("valor") is None),
        "ingles": ("requisitos.ingles", _vacio((req.get("ingles") or {}).get("minimo"))
                   and _vacio((req.get("ingles") or {}).get("ielts"))),
        "tipo_admision": ("requisitos.tipo_admision", _vacio(req.get("tipo_admision"))),
        "becas": ("becas", _vacio(uni.get("becas"))),
        "plazos": ("plazos", _vacio(uni.get("plazos"))),
        "fotos": ("fotos", _vacio(uni.get("fotos"))),
        "ranking": ("rankings.mundial", _vacio((uni.get("rankings") or {}).get("mundial"))),
    }
    return {campo: clave for campo, (clave, falta) in revisar.items() if falta}


def _ids(args):
    if "--pack" in args:
        pack = json.loads((PACKS / f"{args[args.index('--pack') + 1]}.json").read_text(encoding="utf-8"))
        return [Path(r).stem for r in pack["universidades"]]
    propios = [a for a in args if not a.startswith("--")]
    if "--campo" in args:
        propios.remove(args[args.index("--campo") + 1])
    return propios or sorted(p.stem for p in UNIS.glob("*.json"))


def main(args):
    campo = args[args.index("--campo") + 1] if "--campo" in args else None
    conteo, lineas = {}, []
    for uid in _ids(args):
        uni = json.loads((UNIS / f"{uid}.json").read_text(encoding="utf-8"))
        sin = uni.get("sin_dato") or {}
        faltan = huecos(uni)
        if campo and campo not in faltan:
            continue
        for c in faltan:
            conteo[c] = conteo.get(c, 0) + 1
        if faltan:
            marcas = [c + ("*" if clave in sin else "") for c, clave in faltan.items()]
            lineas.append(f"{uid}: {', '.join(marcas)}")
    print("Faltan por campo: " + ", ".join(f"{c} {n}" for c, n in sorted(conteo.items())))
    print("\n".join(lineas) or "Sin huecos.")


if __name__ == "__main__":
    main(sys.argv[1:])
