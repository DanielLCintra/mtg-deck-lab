"""Commander Brackets oficiais (Wizards) — atualização de 14/12/2026.

Fontes:
- https://magic.wizards.com/en/news/announcements/commander-brackets-beta-update-december-14-2026
- https://magic.wizards.com/en/formats/commander

Brackets são ferramenta de comunicação e alinhamento de expectativas, não regra
rígida de construção. Sol Ring não é Game Changer nem Permanent Fast Mana.
"""

SOURCE = {
    "date": "2026-12-14",
    "title": "Commander Brackets Beta Update – December 14, 2026",
    "url": "https://magic.wizards.com/en/news/announcements/commander-brackets-beta-update-december-14-2026",
    "formatUrl": "https://magic.wizards.com/en/formats/commander",
    "note": "Sol Ring não é Game Changer nem Permanent Fast Mana.",
}

CATEGORIES = {
    "Disruption": [
        "Aura Shards", "Braids, Cabal Minion", "Cyclonic Rift", "Drannith Magistrate",
        "Farewell", "Fierce Guardianship", "Force of Will", "Glacial Chasm",
        "Grand Arbiter Augustin IV", "Humility", "Narset, Parter of Veils", "Notion Thief",
        "Opposition Agent", "Orcish Bowmasters", "Teferi's Protection", "Tergrid, God of Fright",
        "The Tabernacle at Pendrell Vale",
    ],
    "Tutors": [
        "Crop Rotation", "Demonic Consultation", "Demonic Tutor", "Enlightened Tutor", "Entomb",
        "Gamble", "Gifts Ungiven", "Imperial Seal", "Intuition", "Mystical Tutor", "Natural Order",
        "Survival of the Fittest", "Tainted Pact", "Vampiric Tutor", "Worldly Tutor",
    ],
    "Resource Advantage": [
        "Bolas's Citadel", "Field of the Dead", "Griselbrand", "Jeska's Will", "Mana Drain",
        "Necropotence", "Rhystic Study", "Seedborn Muse", "Smothering Tithe", "Sylvan Primordial",
        "The One Ring",
    ],
    "Permanent Fast Mana": [
        "Ancient Tomb", "Chrome Mox", "Gaea's Cradle", "Gemstone Caverns", "Grim Monolith",
        "Lion's Eye Diamond", "Mana Vault", "Mishra's Workshop", "Mox Amber", "Mox Diamond",
        "Mox Opal", "Serra's Sanctum",
    ],
    "Combo Pieces": [
        "Ad Nauseam", "Displacer Kitten", "Thassa's Oracle", "Underworld Breach", "Tainted Pact",
    ],
}

GAME_CHANGERS = sorted({n for names in CATEGORIES.values() for n in names} | {
    "Drannith Magistrate", "Enlightened Tutor", "Farewell", "Humility", "Serra's Sanctum",
    "Smothering Tithe", "Teferi's Protection",
    "Cyclonic Rift", "Displacer Kitten", "Fierce Guardianship", "Force of Will", "Gifts Ungiven",
    "Intuition", "Mana Drain", "Mystical Tutor", "Narset, Parter of Veils", "Rhystic Study",
    "Thassa's Oracle",
    "Ad Nauseam", "Bolas's Citadel", "Braids, Cabal Minion", "Demonic Consultation", "Demonic Tutor",
    "Entomb", "Griselbrand", "Imperial Seal", "Necropotence", "Opposition Agent", "Orcish Bowmasters",
    "Tainted Pact", "Tergrid, God of Fright", "Vampiric Tutor",
    "Crop Rotation", "Gaea's Cradle", "Natural Order", "Seedborn Muse", "Survival of the Fittest",
    "Sylvan Primordial", "Worldly Tutor",
    "Ancient Tomb", "Chrome Mox", "Field of the Dead", "Gemstone Caverns", "Glacial Chasm",
    "Grim Monolith", "Lion's Eye Diamond", "Mana Vault", "Mishra's Workshop", "Mox Amber",
    "Mox Diamond", "Mox Opal", "The One Ring", "The Tabernacle at Pendrell Vale",
    "Aura Shards", "Grand Arbiter Augustin IV", "Notion Thief", "Gamble", "Jeska's Will",
    "Underworld Breach",
})

GC_LOOKUP = {}
for n in GAME_CHANGERS:
    GC_LOOKUP[n.lower()] = n
    GC_LOOKUP[n.split(" // ")[0].lower()] = n

CAT_BY_CARD = {}
for cat, names in CATEGORIES.items():
    for n in names:
        CAT_BY_CARD.setdefault(n, [])
        if cat not in CAT_BY_CARD[n]:
            CAT_BY_CARD[n].append(cat)
        front = n.split(" // ")[0]
        CAT_BY_CARD.setdefault(front, [])
        if cat not in CAT_BY_CARD[front]:
            CAT_BY_CARD[front].append(cat)

BRACKETS = {
    1: {
        "id": 1, "name": "Exhibition", "pt": "Exibição", "setupTurns": "~9",
        "intent": "Temático — diversão, criatividade e temática, sem priorizar poder.",
        "limits": {"gameChangers": 0, "permanentFastMana": 0,
                   "twoCardCombos": False, "massLandDenial": False, "multipleExtraTurns": False},
    },
    2: {
        "id": 2, "name": "Battlecruiser", "pt": "Battlecruiser", "setupTurns": "~8",
        "intent": "Casual tradicional — estratégia definida, desenvolvimento gradual, pressão inicial baixa.",
        "limits": {"gameChangers": 0, "permanentFastMana": 0,
                   "twoCardCombos": False, "massLandDenial": False, "multipleExtraTurns": False},
    },
    3: {
        "id": 3, "name": "Clash", "pt": "Confronto", "setupTurns": "~7",
        "intent": "Intermediário/otimizado — mais consistência, interação, disrupção e poder.",
        "limits": {"gameChangers": 3, "permanentFastMana": 0,
                   "twoCardCombos": False, "massLandDenial": False, "multipleExtraTurns": False},
    },
    4: {
        "id": 4, "name": "High-Power", "pt": "Alto poder", "setupTurns": "~5",
        "intent": "Alto poder — decks bem ajustados, explosivos, alto potencial de vitória. Combos e turnos extras permitidos.",
        "limits": {"gameChangers": 6, "permanentFastMana": 3,
                   "twoCardCombos": True, "massLandDenial": False, "multipleExtraTurns": True},
    },
    5: {
        "id": 5, "name": "Unlimited", "pt": "Ilimitado", "setupTurns": "variável",
        "intent": "Poder máximo — prioriza vencer. Inclui cEDH, mas não é só cEDH.",
        "limits": {"gameChangers": None, "permanentFastMana": None,
                   "twoCardCombos": True, "massLandDenial": True, "multipleExtraTurns": True},
    },
}


def is_game_changer(name: str) -> bool:
    front = name.split(" // ")[0]
    return front.lower() in GC_LOOKUP or name.lower() in GC_LOOKUP


def canon(name: str) -> str:
    front = name.split(" // ")[0]
    return GC_LOOKUP.get(name.lower()) or GC_LOOKUP.get(front.lower()) or ""


def categories_for(name: str) -> list:
    front = name.split(" // ")[0]
    return list(CAT_BY_CARD.get(name) or CAT_BY_CARD.get(front) or [])


def classify_gc(card_names):
    found, seen = [], set()
    for n in card_names:
        c = canon(n)
        if not c or c in seen:
            continue
        seen.add(c)
        cats = categories_for(c)
        found.append({
            "name": c,
            "asInDeck": n,
            "categories": cats,
            "permanentFastMana": "Permanent Fast Mana" in cats,
        })
    return found


def has_intentional_two_card_combo(combos) -> bool:
    return any("infinito" in (c.get("type") or "").lower() for c in (combos or []))


def hard_floor(gc_count, fast_mana, two_card, mld, multi_extra) -> int:
    """Menor bracket permitido pelos limites duros oficiais (14/12/2026)."""
    if mld or gc_count > 6 or fast_mana > 3:
        return 5
    if two_card or multi_extra or fast_mana > 0 or gc_count > 3:
        return 4
    if gc_count > 0:
        return 3
    return 2  # Exhibition vs Battlecruiser é filosófico (caller)


def classify_deck(
    card_names,
    combos,
    *,
    thematic=False,
    estimated_setup_turns=None,
    mass_land_denial=False,
    multiple_extra_turns=False,
    philosophy_note="",
    exceptions=None,
):
    gcs = classify_gc(card_names)
    fast = sum(1 for g in gcs if g["permanentFastMana"])
    two_card = has_intentional_two_card_combo(combos)
    floor = hard_floor(len(gcs), fast, two_card, mass_land_denial, multiple_extra_turns)

    if floor >= 3:
        bracket = floor
    else:
        # 0 GC, sem combo 2 cartas, sem MLD, sem multi-extra: 1 ou 2
        bracket = 1 if thematic else 2

    meta = BRACKETS[bracket]
    reasons = []
    if two_card:
        reasons.append(
            "Combo(s) intencional(is) de duas cartas → mínimo Bracket 4 "
            "(atualização 14/12/2026: Clash não permite mais)."
        )
    if fast:
        reasons.append(f"{fast} Game Changer(s) de Permanent Fast Mana → mínimo Bracket 4.")
    if len(gcs) > 3:
        reasons.append(f"{len(gcs)} Game Changers (>3) → mínimo Bracket 4.")
    elif 0 < len(gcs) <= 3 and bracket == 3:
        reasons.append(
            f"{len(gcs)} Game Changer(s), ≤3, sem Permanent Fast Mana → Clash."
        )
    elif len(gcs) == 0 and bracket == 2:
        reasons.append(
            "0 Game Changers, sem combo de duas cartas, sem MLD, sem múltiplos turnos extras → Battlecruiser."
        )
    elif bracket == 1:
        reasons.append("Perfil temático/experimental → Exhibition.")
    if mass_land_denial:
        reasons.append("Destruição massiva de terrenos → Unlimited (ou conversa pré-jogo).")
    if multiple_extra_turns:
        reasons.append("Intenção de múltiplos turnos extras → mínimo Bracket 4.")
    if philosophy_note:
        reasons.append(philosophy_note)

    lim = meta["limits"]
    within = True
    if lim["gameChangers"] is not None and len(gcs) > lim["gameChangers"]:
        within = False
    if lim["permanentFastMana"] is not None and fast > lim["permanentFastMana"]:
        within = False
    if not lim["twoCardCombos"] and two_card:
        within = False
    if not lim["massLandDenial"] and mass_land_denial:
        within = False
    if not lim["multipleExtraTurns"] and multiple_extra_turns:
        within = False

    return {
        "bracket": bracket,
        "code": str(bracket),
        "name": meta["name"],
        "ptName": meta["pt"],
        "label": f"Bracket {bracket} — {meta['name']}",
        "setupTurns": meta["setupTurns"],
        "intent": meta["intent"],
        "gameChangers": gcs,
        "flags": {
            "gameChangers": len(gcs),
            "permanentFastMana": fast,
            "twoCardCombos": two_card,
            "massLandDenial": mass_land_denial,
            "multipleExtraTurns": multiple_extra_turns,
            "withinHardLimits": within,
        },
        "reasons": reasons,
        "estimatedSetupTurns": estimated_setup_turns,
        "source": SOURCE,
        "exceptions": exceptions or [],
        "official": BRACKETS[bracket],
    }


def apply_ops_to_names(card_names, ops):
    names = list(card_names)
    if not ops:
        return names
    for n, q in ops.get("remove", []):
        for _ in range(q):
            if n in names:
                names.remove(n)
    for n, q in ops.get("add", []):
        names.extend([n] * q)
    return names


def filter_combos_after_ops(combos, ops):
    if not ops:
        return list(combos or [])
    rem = {n for n, _ in ops.get("remove", [])}
    add = {n for n, _ in ops.get("add", [])}
    out = []
    for c in combos or []:
        cards = c.get("cards", [])
        if any(x in rem and x not in add for x in cards):
            continue
        out.append(c)
    return out


def classify_after_ops(card_names, combos, ops, **kwargs):
    names = apply_ops_to_names(card_names, ops)
    new_combos = filter_combos_after_ops(combos, ops)
    return classify_deck(names, new_combos, **kwargs)
