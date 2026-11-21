"""Aplica un lote de investigación a data/universidades/<id>.json.

Uso:  python tools/aplicar_lote.py <resultado.json> [AAAA-MM-DD]

<resultado.json> es { "<id>": { programa, matricula, vida, aceptacion, ingles, sat,
tipo_admision, requisitos_nota, becas, becas_razon, alertas } } (formato del barrido).
Solo escribe datos con fuente; lo que llega vacío queda null con su razón en sin_dato.
"""
import json
import sys
from datetime import date
from pathlib import Path

from uni_io import leer, guardar

PENDIENTE = "por confirmar"
FICHA_BASE = "Ficha base"
TIPOS = {"numerica", "holistica", "prueba-propia", "abierta"}


def dato(valor, fuente, hoy, aproximado=False):
    d = {"valor": valor, "fuente": fuente, "verificado_en": hoy}
    if aproximado:
        d["aproximado"] = True
    return d


def programa(uni, p):
    """Reemplaza la carrera provisional de computación por el programa encontrado."""
    if not p or not p.get("nombre"):
        return
    for c in uni["carreras"]:
        if PENDIENTE in c["nombre"] and "computer-science" in c.get("areas", []):
            c.update({k: p[k] for k in ("nombre", "idioma", "duracion_anios", "url") if p.get(k)})
            return


def costo(uni, m, v, hoy):
    ca, sin = uni["costo_anual"], uni["sin_dato"]
    if m and m.get("fuente") and (m.get("valor") is not None or m.get("min") is not None):
        ca["matricula"] = dato(m.get("valor"), m["fuente"], hoy, m.get("aproximado"))
        ca["moneda"], ca["anio_academico"] = m["moneda"], m.get("anio_academico")
        ca["nota"] = m.get("nota") or ca.get("nota")
        if m.get("valor") is None:
            ca["matricula_rango"] = {"min": m["min"], "max": m.get("max") or m["min"], "nota": m.get("nota")}
            sin["costo_anual"] = f"No hay cifra única; rango oficial {m['min']}–{m.get('max')} {m['moneda']}."
        else:
            sin.pop("costo_anual", None)
            ca.pop("matricula_rango", None)
    elif m and m.get("razon"):
        sin["costo_anual"] = m["razon"]
    if v and v.get("valor") is not None and v.get("fuente"):
        ca["vida"] = dato(v["valor"], v["fuente"], hoy)
        sin.pop("costo_anual.vida", None)
    elif v and v.get("razon"):
        sin["costo_anual.vida"] = v["razon"]


def aceptacion(uni, a, hoy):
    if a and a.get("valor") is not None and a.get("fuente"):
        uni["aceptacion"] = {"tasa_pct": dato(a["valor"], a["fuente"], hoy, a.get("aproximado")),
                             "ambito": a.get("ambito")}
        uni["sin_dato"].pop("aceptacion.tasa_pct", None)
    elif a and a.get("razon"):
        uni["sin_dato"]["aceptacion.tasa_pct"] = a["razon"]


def normalizar_ingles(ing):
    """`minimo` es siempre TOEFL iBT e `ielts` el de IELTS; la lista completa va en `aceptados`."""
    salida = {k: ing.get(k) for k in ("minimo", "escala", "minimo_escala_anterior", "ielts")}
    texto = ing.get("aceptados") or ing.get("examen")
    if salida["minimo"] is None and salida["minimo_escala_anterior"] is not None:
        # Solo se publicó la escala 0–120: queda como mínimo en esa escala.
        salida.update(minimo=salida["minimo_escala_anterior"], escala=None, minimo_escala_anterior=None)
    if salida["minimo"] is not None or salida["minimo_escala_anterior"] is not None:
        salida["examen"] = "TOEFL iBT"
    elif salida["ielts"] is not None:
        salida["examen"] = "IELTS"
    else:
        salida["examen"] = texto
    salida["aceptados"] = texto
    return salida


def requisitos(uni, r, hoy):
    req = uni["requisitos"]
    ing = r.get("ingles") or {}
    if ing.get("fuente") and (ing.get("minimo") is not None or ing.get("ielts") is not None or ing.get("examen")):
        req["ingles"] = normalizar_ingles(ing)
        req["ingles"].update({"fuente": ing["fuente"], "verificado_en": hoy})
    sat = r.get("sat") or {}
    if sat.get("requerido") is not None or sat.get("minimo") is not None:
        req["sat"] = {k: sat.get(k) for k in ("requerido", "minimo", "p25", "p75")}
        req["sat"].update({"fuente": sat.get("fuente"), "verificado_en": hoy if sat.get("fuente") else None})
    if r.get("tipo_admision") in TIPOS:
        req["tipo_admision"] = r["tipo_admision"]
    notas = [r.get("requisitos_nota"), ing.get("nota")]
    nueva = " ".join(n for n in notas if n)
    if nueva:
        vieja = req.get("nota")
        req["nota"] = nueva if not vieja or "pendientes" in vieja else f"{vieja} {nueva}"


def becas(uni, r, hoy):
    nuevas = [b for b in r.get("becas") or [] if b.get("nombre") and b.get("url")]
    existentes = {b["nombre"] for b in uni["becas"]}
    for b in nuevas:
        if b["nombre"] not in existentes:
            uni["becas"].append({"nombre": b["nombre"], "cobertura": b.get("cobertura"),
                                 "convocatoria": b.get("convocatoria"), "via_indesgua": False,
                                 "url": b["url"], "verificado_en": hoy})
    if uni["becas"]:
        uni["sin_dato"].pop("becas", None)
    elif r.get("becas_razon"):
        uni["sin_dato"]["becas"] = r["becas_razon"]


def alertas(uni, nuevas):
    lista = [a for a in uni.get("alertas", []) if not a["texto"].startswith(FICHA_BASE)]
    textos = {a["texto"] for a in lista}
    lista += [a for a in nuevas or [] if a.get("texto") and a["texto"] not in textos]
    uni["alertas"] = lista


def main():
    resultado = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    hoy = sys.argv[2] if len(sys.argv) > 2 else date.today().isoformat()
    for uid, r in resultado.items():
        uni, sangria = leer(uid)
        if uni is None:
            print(f"AVISO  no existe {uid}.json")
            continue
        uni.setdefault("sin_dato", {})
        programa(uni, r.get("programa"))
        costo(uni, r.get("matricula"), r.get("vida"), hoy)
        aceptacion(uni, r.get("aceptacion"), hoy)
        requisitos(uni, r, hoy)
        becas(uni, r, hoy)
        alertas(uni, r.get("alertas"))
        guardar(uid, uni, sangria)
        print(f"OK  {uid}")


if __name__ == "__main__":
    main()
