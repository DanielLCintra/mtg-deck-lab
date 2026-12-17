CLASSES = [
    "Essencial",
    "Muito importante",
    "Sinérgica",
    "Funcional",
    "Situacional",
    "Questionável",
    "Candidata a corte",
]

ES, MI, SI, FU, ST, QU, CC = CLASSES

ROLES = {
    "terreno": "Terreno",
    "ramp": "Ramp",
    "compra": "Compra / vantagem",
    "tutor": "Tutor",
    "remocao": "Remoção pontual",
    "wipe": "Remoção global",
    "counter": "Counter",
    "protecao": "Proteção",
    "recursao": "Recursão",
    "finalizador": "Condição de vitória",
    "motor": "Motor / engine",
    "ameaca": "Ameaça",
    "stax": "Stax / punição",
    "utilitario": "Utilitário",
}


def c(name, cls, func, roles, analysis, rec="Manter", alt=None):
    assert cls in CLASSES, (name, cls)
    for r in roles:
        assert r in ROLES, (name, r)
    return {
        "name": name,
        "class": cls,
        "function": func,
        "roles": roles,
        "analysis": analysis,
        "rec": rec,
        "alt": alt,
    }
