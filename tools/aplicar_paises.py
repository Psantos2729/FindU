"""Aplica data/paises/<pais>.json (costo de vida y becas de gobierno por país) a cada universidad.

Uso:  python tools/aplicar_paises.py [AAAA-MM-DD]

- Vida: solo llena `costo_anual.vida` si la universidad no publicó la suya. Usa la cifra de
  su ciudad si el país la tiene y la convierte a la moneda de la universidad si hace falta.
  Queda marcada con "origen": "pais".
- Becas y alertas del país se agregan con "origen": "pais"; una beca no se repite si la
  universidad ya tiene una con alguna de sus `claves` en el nombre.
- Plazos del país (sistema nacional de solicitud, becas de gobierno) se agregan con
  "origen": "pais". Un cierre de solicitud del país no se pone si la universidad tiene el suyo;
  el de una beca, solo si la universidad tiene esa beca (por sus `claves`) y no publicó
  su propio plazo para ella. Ninguno se pone si la universidad ya tiene uno del mismo tipo y fecha.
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
    # Si la cifra y la fuente no cambiaron, se conserva cuándo se verificó: correr el script no la verifica.
    igual = actual.get("origen") == "pais" and actual.get("valor") == convertido and actual.get("fuente") == v["fuente"]
    verificado = actual.get("verificado_en") if igual else (v.get("verificado_en") or hoy)
    ca["vida"] = {"valor": convertido, "fuente": v["fuente"], "verificado_en": verificado,
                  "origen": "pais", "nota": nota}
    if v.get("aproximado"):
        ca["vida"]["aproximado"] = True
    sin.pop("costo_anual.vida", None)
    return "pais"


def aplicar_becas(uni, pais, hoy):
    propias = [b for b in uni["becas"] if b.get("origen") != "pais"]
    previas = {(b["nombre"], b.get("url")): b.get("verificado_en") for b in uni["becas"] if b.get("origen") == "pais"}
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
                       "url": b["url"], "verificado_en": previas.get((b["nombre"], b["url"])) or hoy,
                       "origen": "pais"})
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


def aplicar_plazos(uni, pais, hoy):
    propios = [p for p in uni.get("plazos", []) if p.get("origen") != "pais"]
    tiene_cierre = any(p["tipo"] == "solicitud" for p in propios)
    becas = " ".join(b["nombre"] for b in uni["becas"]).casefold()
    plazos_beca = " ".join(p["nombre"] for p in propios if p["tipo"] == "beca").casefold()
    nuevos = []
    for p in pais.get("plazos") or []:
        if p.get("aplica_a") and uni["id"] not in p["aplica_a"]:
            continue
        if p.get("excepto") and uni["id"] in p["excepto"]:
            continue
        if p["tipo"] == "solicitud" and tiene_cierre:
            continue
        if any(q["tipo"] == p["tipo"] and q["fecha"] == p["fecha"] for q in propios):
            continue  # la universidad ya publicó ese mismo plazo
        claves = [c.casefold() for c in p.get("claves") or []]
        if p["tipo"] == "beca" and (not any(c in becas for c in claves) or any(c in plazos_beca for c in claves)):
            continue
        nuevo = {k: v for k, v in p.items() if k not in ("aplica_a", "excepto", "claves")}
        nuevos.append({**nuevo, "verificado_en": p.get("verificado_en") or hoy, "origen": "pais"})
    uni["plazos"] = propios + nuevos
    if not uni["plazos"]:
        uni.pop("plazos")
    elif any(p["tipo"] == "solicitud" for p in uni["plazos"]):
        uni["sin_dato"].pop("plazos", None)
    return len(nuevos)


def main():
    hoy = sys.argv[1] if len(sys.argv) > 1 else date.today().isoformat()
    paises = cargar_paises()
    tasas = dict(json.loads((DATA / "tipos_cambio.json").read_text(encoding="utf-8"))["por_usd"], USD=1)
    cuenta = {"propia": 0, "pais": 0, "sin": 0, "becas": 0, "plazos": 0}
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
        cuenta["plazos"] += aplicar_plazos(uni, pais, hoy)
        guardar(ruta.stem, uni, sangria)
    print(f"Vida: {cuenta['pais']} con cifra del país, {cuenta['propia']} ya tenían la propia, "
          f"{cuenta['sin']} siguen sin dato. Becas de país agregadas: {cuenta['becas']}. "
          f"Plazos de país: {cuenta['plazos']}.")
    if sin_pais:
        print("AVISO  países sin entrada en data/paises.json:", ", ".join(sorted(sin_pais)))


if __name__ == "__main__":
    main()
