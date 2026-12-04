"""Aplica data/paises/<pais>.json (costo de vida y becas de gobierno por país) a cada universidad.

Uso:  python tools/aplicar_paises.py [AAAA-MM-DD]

- Vida: solo llena `costo_anual.vida` si la universidad no publicó la suya. Usa la cifra de
  su ciudad si el país la tiene y la convierte a la moneda de la universidad si hace falta.
  Queda marcada con "origen": "pais".
- Becas y alertas del país se agregan con "origen": "pais"; una beca no se repite si la
  universidad ya tiene una con alguna de sus `claves` en el nombre.
Se puede correr varias veces: primero quita lo que puso antes y luego lo vuelve a poner.
"""
import json
import sys
from datetime import date
from pathlib import Path

from uni_io import UNIS, leer, guardar

DATA = Path(__file__).resolve().parent.parent / "data"


def cargar_paises():
    """Un archivo por país en data/paises/; se busca por `nombre` o por cualquiera de sus `alias`."""
    por_nombre = {}
    for ruta in sorted((DATA / "paises").glob("*.json")):
        p = json.loads(ruta.read_text(encoding="utf-8"))
        for nombre in [p["nombre"], *p.get("alias", [])]:
            por_nombre[nombre.casefold()] = p
    return por_nombre


def convertir(valor, de, a, tasas):
    """Convierte con data/tipos_cambio.json (unidades por USD). None si falta una moneda."""
    if de == a:
        return valor
    if de not in tasas or a not in tasas:
        return None
    return round(valor / tasas[de] * tasas[a])


def aplicar_vida(uni, pais, tasas, hoy):
    ca, sin = uni["costo_anual"], uni["sin_dato"]
    actual = ca.get("vida") or {}
    if actual.get("valor") is not None and actual.get("origen") != "pais":
        return "propia"
    ca.pop("vida", None)
    v = pais.get("vida") or {}
    valor = (v.get("por_ciudad") or {}).get(uni.get("ciudad")) or v.get("valor")
    if valor is None:
        if v.get("razon"):
            sin["costo_anual.vida"] = f"Sin cifra del país: {v['razon']}"
        return "sin"
    moneda_pais = v.get("moneda") or pais["moneda"]
    moneda_uni = ca.get("moneda") or moneda_pais
    convertido = convertir(valor, moneda_pais, moneda_uni, tasas)
    if convertido is None:
        sin["costo_anual.vida"] = f"Hay cifra del país en {moneda_pais}, pero falta su tipo de cambio."
        return "sin"
    nota = f"Referencia del país ({v.get('tipo', 'estimación')}): {v.get('nota') or ''}".strip()
    if moneda_uni != moneda_pais:
        nota += f" Convertido de {moneda_pais} {valor:,} con data/tipos_cambio.json."
    ca["moneda"] = moneda_uni
    ca["vida"] = {"valor": convertido, "fuente": v["fuente"], "verificado_en": hoy,
                  "origen": "pais", "nota": nota}
    if v.get("aproximado"):
        ca["vida"]["aproximado"] = True
    sin.pop("costo_anual.vida", None)
    return "pais"


def aplicar_becas(uni, pais, hoy):
    propias = [b for b in uni["becas"] if b.get("origen") != "pais"]
    nuevas = []
    for b in pais.get("becas") or []:
        if b.get("elegible_guatemala") is False:
            continue
        claves = [c.casefold() for c in b.get("claves") or []]
        iguales = [p for p in propias if any(c in p["nombre"].casefold() for c in claves)]
        if iguales:
            # La universidad ya la tiene: solo se le pasa la marca de INDESGUA.
            for p in iguales:
                p["via_indesgua"] = p.get("via_indesgua") or bool(b.get("via_indesgua"))
            continue
        convocatoria = b.get("convocatoria") or ""
        if b.get("elegible_guatemala") is None:
            convocatoria = f"{convocatoria} (no se confirmó que Guatemala sea elegible)".strip()
        nuevas.append({"nombre": b["nombre"], "cobertura": b.get("cobertura"),
                       "convocatoria": convocatoria, "via_indesgua": bool(b.get("via_indesgua")),
                       "url": b["url"], "verificado_en": hoy, "origen": "pais"})
    uni["becas"] = propias + nuevas
    if uni["becas"]:
        uni["sin_dato"].pop("becas", None)
    return len(nuevas)


def aplicar_alertas(uni, pais):
    propias = [a for a in uni.get("alertas", []) if a.get("origen") != "pais"]
    textos = {a["texto"] for a in propias}
    nuevas = [{"nivel": a["nivel"], "texto": a["texto"], "origen": "pais"}
              for a in pais.get("alertas") or [] if a.get("texto") and a["texto"] not in textos]
    uni["alertas"] = propias + nuevas


def main():
    hoy = sys.argv[1] if len(sys.argv) > 1 else date.today().isoformat()
    paises = cargar_paises()
    tasas = dict(json.loads((DATA / "tipos_cambio.json").read_text(encoding="utf-8"))["por_usd"], USD=1)
    cuenta = {"propia": 0, "pais": 0, "sin": 0, "becas": 0}
    sin_pais = set()
    for ruta in sorted(UNIS.glob("*.json")):
        uni, sangria = leer(ruta.stem)
        pais = paises.get(uni["pais"].casefold())
        if pais is None:
            sin_pais.add(uni["pais"])
            continue
        uni.setdefault("sin_dato", {})
        cuenta[aplicar_vida(uni, pais, tasas, hoy)] += 1
        cuenta["becas"] += aplicar_becas(uni, pais, hoy)
        aplicar_alertas(uni, pais)
        guardar(ruta.stem, uni, sangria)
    print(f"Vida: {cuenta['pais']} con cifra del país, {cuenta['propia']} ya tenían la propia, "
          f"{cuenta['sin']} siguen sin dato. Becas de país agregadas: {cuenta['becas']}.")
    if sin_pais:
        print("AVISO  países sin entrada en data/paises.json:", ", ".join(sorted(sin_pais)))


if __name__ == "__main__":
    main()
