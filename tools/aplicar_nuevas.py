"""Vuelca a data/universidades/ lo que devolvieron los ayudantes (formato de tools/BRIEF_INVESTIGACION.md).

Uso:  python tools/aplicar_nuevas.py <resultado.json> [...] [--fecha AAAA-MM-DD] [--area ciberseguridad,computer-science]

- Si la universidad no existe, crea su ficha desde `base` y la deja lista para el barrido.
- Agrega el programa investigado como carrera, con las áreas de --area separadas por coma
  (sin --area: computer-science),
  salvo que ya exista una carrera con la misma URL.
- Reutiliza aplicar_lote.py (costos, inglés, becas, alertas) y aplicar_plazos.py (plazos, --sumar).
- `once_anios` se vuelve una alerta: "tomar-en-cuenta" si se acepta, "riesgo" si no o sin confirmar.
- `rankings.mundial` y `fotos` solo se escriben en fichas nuevas.
Después: python tools/aplicar_paises.py y python scripts/validate_pack.py.
"""
import json
import sys
from datetime import date
from pathlib import Path

import aplicar_lote as lote
import aplicar_plazos as plazos
from uni_io import leer, guardar, ruta_de

PREFIJO_ONCE = "Bachillerato de 11 años"


def ficha_nueva(uid, base, hoy):
    return {
        "id": uid, "nombre": base["nombre"], "ciudad": base["ciudad"], "pais": base["pais"],
        "sitio_web": base.get("sitio_web"), "carreras": [],
        "costo_anual": {"matricula": {"valor": None}, "moneda": None, "anio_academico": None, "nota": None},
        "aceptacion": {"tasa_pct": {"valor": None}, "ambito": None},
        "rankings": {"mundial": {"posicion": None}, "especialidad": {"posicion": None}},
        "requisitos": {"sat": {}, "ingles": {}, "gpa_referencia": None, "tipo_admision": None, "nota": None},
        "becas": [], "fotos_busqueda": f"{base['nombre']} campus", "fotos": [], "alertas": [],
        "sin_dato": {
            "costo_anual": "Pendiente de investigar.",
            "aceptacion.tasa_pct": "Pendiente de investigar.",
            "rankings.especialidad": "No aparece en los rankings QS por especialidad consultados.",
            "becas": "Pendiente de investigar.",
        },
    }


def carrera(uni, p, area):
    if not p or not p.get("nombre") or any(c.get("url") == p.get("url") for c in uni["carreras"]):
        return
    areas = area.split(",") if area else ["computer-science"]
    nueva = {"nombre": p["nombre"], "areas": areas, "idioma": p.get("idioma"),
             "duracion_anios": p.get("duracion_anios"), "url": p.get("url")}
    uni["carreras"].insert(0, nueva)


def ranking(uni, r, hoy):
    m = (r or {}).get("mundial") or {}
    if m.get("posicion") is not None and m.get("fuente"):
        uni["rankings"]["mundial"] = {"sistema": m.get("sistema", "QS WUR"), "anio": m.get("anio"),
                                      "posicion": m["posicion"], "fuente": m["fuente"], "verificado_en": hoy}
        uni["sin_dato"].pop("rankings.mundial", None)
    else:
        uni["sin_dato"]["rankings.mundial"] = "No aparece en el ranking QS mundial consultado."


def once_anios(uni, o):
    if not o or not o.get("texto"):
        return
    uni["alertas"] = [a for a in uni["alertas"] if not a["texto"].startswith(PREFIJO_ONCE)]
    estado = {True: "se acepta", False: "no se acepta"}.get(o.get("acepta"), "sin confirmar")
    nivel = "tomar-en-cuenta" if o.get("acepta") is True else "riesgo"
    uni["alertas"].insert(0, {"nivel": nivel, "texto": f"{PREFIJO_ONCE}: {estado}. {o['texto']}"})


def fotos(uni, lista):
    for i, f in enumerate(lista or []):
        if f.get("url_remota") and f.get("autor") and f.get("licencia"):
            uni["fotos"].append({"archivo": f"assets/campus/{uni['id']}/{i + 1:02d}.jpg", "alt": f.get("alt"),
                                 "autor": f["autor"], "licencia": f["licencia"],
                                 "url_origen": f.get("url_origen"), "url_remota": f["url_remota"]})


def aplicar(uid, r, hoy, area):
    nueva = not ruta_de(uid).is_file()
    if nueva:
        guardar(uid, ficha_nueva(uid, r["base"], hoy))
    uni, sangria = leer(uid)
    carrera(uni, r.get("programa"), area)
    lote.costo(uni, r.get("matricula"), r.get("vida"), hoy)
    lote.aceptacion(uni, r.get("aceptacion"), hoy)
    lote.requisitos(uni, r, hoy)
    lote.becas(uni, r, hoy)
    lote.alertas(uni, r.get("alertas"))
    once_anios(uni, r.get("once_anios"))
    if nueva:
        ranking(uni, r.get("rankings"), hoy)
        fotos(uni, r.get("fotos"))
    guardar(uid, uni, sangria)
    plazos.aplicar(uid, {"plazos": r.get("plazos"), "razon": r.get("plazos_razon")}, hoy, sumar=not nueva)
    return "nueva" if nueva else "actualizada"


def main():
    args = sys.argv[1:]
    hoy, area = date.today().isoformat(), None
    for opcion in ("--fecha", "--area"):
        if opcion in args:
            i = args.index(opcion)
            valor = args[i + 1]
            del args[i:i + 2]
            hoy, area = (valor, area) if opcion == "--fecha" else (hoy, valor)
    for ruta in args:
        for uid, r in json.loads(Path(ruta).read_text(encoding="utf-8")).items():
            print(f"{aplicar(uid, r, hoy, area).upper():12} {uid}")


if __name__ == "__main__":
    main()
