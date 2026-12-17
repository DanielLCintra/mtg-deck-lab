#!/usr/bin/env python3
"""Gera auditoria/dados/auditoria.json, auditoria/mtg-deck-lab.html e os relatórios Markdown.

Uso: python3 auditoria/fonte/build.py
"""
import collections
import json
import os
import re
import sys
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
AUD = os.path.dirname(HERE)
ROOT = os.path.dirname(AUD)
CACHE = os.environ.get("MTG_CACHE", "/tmp/mtg_audit/cards.json")
sys.path.insert(0, HERE)

import brackets as B  # noqa: E402
import common  # noqa: E402
import recomendacoes as R  # noqa: E402

DECK_MODULES = ["deck_giada", "deck_yshtola", "deck_sheoldred", "deck_ghalta", "deck_skullbriar", "deck_edgar", "deck_ashling", "deck_kasla", "deck_fantastic"]
REPORT_FILES = {
    "giada": "01-giada-anjos.md", "yshtola": "02-yshtola-esper-final-fantasy.md",
    "sheoldred": "03-sheoldred-mono-preto.md", "ghalta": "04-ghalta-mono-verde.md",
    "skullbriar": "05-skullbriar-golgari.md", "edgar": "06-edgar-markov-vampiros.md",
    "ashling": "08-ashling-elementais.md", "kasla": "09-kasla-jeskai.md", "fantastic": "10-quarteto-fantastico.md",
}
BASICS = {"Plains", "Island", "Swamp", "Mountain", "Forest", "Wastes"}
SCORE_KEYS = ["sinergia", "consistencia", "eficiencia", "velocidade", "interacao", "resiliencia", "vitoria", "originalidade"]
TYPE_ORDER = ["Terreno", "Criatura", "Planeswalker", "Instantânea", "Feitiço", "Artefato", "Encantamento", "Batalha"]
TYPE_MAP = [("Land", "Terreno"), ("Creature", "Criatura"), ("Planeswalker", "Planeswalker"), ("Instant", "Instantânea"),
            ("Sorcery", "Feitiço"), ("Artifact", "Artefato"), ("Enchantment", "Encantamento"), ("Battle", "Batalha")]

errors = []


def err(msg):
    errors.append(msg)


def parse_list(path):
    out = collections.OrderedDict()
    for line in open(path, encoding="utf-8"):
        m = re.match(r"\s*(\d+)x?\s+(.+?)\s*$", line)
        if m:
            name = re.sub(r"\s*\(.*$", "", m.group(2)).strip()
            out[name] = out.get(name, 0) + int(m.group(1))
    return out


def _scryfall_collection(names_batch):
    body = json.dumps({"identifiers": [{"name": n} for n in names_batch]}).encode()
    req = urllib.request.Request("https://api.scryfall.com/cards/collection", data=body, headers={
        "Content-Type": "application/json", "Accept": "application/json", "User-Agent": "mtg-deck-lab/1.0"})
    return json.load(urllib.request.urlopen(req))["data"]


def load_scryfall(names, refresh_prices=True):
    """Carrega cache local; completa faltantes e, por padrão, atualiza preços Scryfall."""
    cards = json.load(open(CACHE)) if os.path.exists(CACHE) else {}
    want = sorted({n.split(" // ")[0] for n in names})
    missing = [n for n in want if n not in cards]
    to_fetch = want if refresh_prices else missing
    for i in range(0, len(to_fetch), 75):
        batch = to_fetch[i:i + 75]
        for c in _scryfall_collection(batch):
            cards[c["name"].split(" // ")[0]] = c
        if i + 75 < len(to_fetch):
            __import__("time").sleep(0.12)
    if to_fetch:
        os.makedirs(os.path.dirname(CACHE), exist_ok=True)
        json.dump(cards, open(CACHE, "w"))
    return cards


def _money(v):
    if v is None or v == "":
        return None
    try:
        return round(float(v), 2)
    except (TypeError, ValueError):
        return None


def card_info(sf):
    faces = sf.get("card_faces") or []
    front = faces[0] if faces else sf
    tl = sf.get("type_line") or front.get("type_line", "")
    main_tl = (front.get("type_line") or tl).split("—")[0]
    ctype = next((pt for en, pt in TYPE_MAP if en in main_tl), "Outro")
    if faces and not sf.get("oracle_text"):
        oracle = "\n\n".join(f"{f['name']}: {f.get('oracle_text', '')}" for f in faces)
    else:
        oracle = sf.get("oracle_text", "")
    img = (sf.get("image_uris") or front.get("image_uris") or {}).get("normal")
    cost = sf.get("mana_cost") or front.get("mana_cost") or ""
    if faces and sf.get("layout") in ("adventure", "split", "omen", "prepare") and not sf.get("mana_cost"):
        cost = " // ".join(f.get("mana_cost", "") for f in faces)
    prices = sf.get("prices") or {}
    return {
        "manaCost": cost, "cmc": sf.get("cmc", 0), "typeLine": tl, "type": ctype, "oracle": oracle,
        "colorIdentity": sf.get("color_identity", []), "image": img, "scryfall": sf.get("scryfall_uri"),
        "legal": sf.get("legalities", {}).get("commander"),
        # Lista oficial WotC 14/12/2026 tem prioridade sobre o flag do Scryfall
        "gameChanger": B.is_game_changer(sf.get("name") or ""),
        "priceUsd": _money(prices.get("usd")),
        "priceEur": _money(prices.get("eur")),
        "priceTix": _money(prices.get("tix")),
        "rarity": sf.get("rarity"),
        "setCode": sf.get("set"),
    }


def pips(cost):
    return {c: cost.count("{" + c + "}") + len(re.findall(r"\{" + c + r"/[A-Z]\}|\{[A-Z]/" + c + r"\}", cost)) for c in "WUBRG"}


def stats(entries):
    curve, types, roles, pip = collections.Counter(), collections.Counter(), collections.Counter(), collections.Counter()
    lands = total = nonland = mv = 0
    for e in entries:
        q = e["qty"]
        total += q
        types[e["type"]] += q
        for r in e["roles"]:
            roles[r] += q
        if e["type"] == "Terreno":
            lands += q
            continue
        nonland += q
        mv += e["cmc"] * q
        curve[min(int(e["cmc"]), 7)] += q
        for c, n in pips(e["manaCost"]).items():
            pip[c] += n * q
    return {"total": total, "lands": lands, "nonland": nonland, "avgMv": round(mv / nonland, 2) if nonland else 0,
            "curve": [curve[i] for i in range(8)], "types": {t: types[t] for t in TYPE_ORDER if types[t]},
            "roles": dict(roles), "pips": {c: pip[c] for c in "WUBRG" if pip[c]}}


def cost_stats(entries, top_n=12):
    """Preços Scryfall (USD/EUR de edição padrão do cache). Não inclui frete/impostos."""
    usd = eur = 0.0
    priced = unpriced = 0
    lines = []
    buckets = {"0-1": 0, "1-5": 0, "5-15": 0, "15-40": 0, "40+": 0, "sem_preco": 0}
    for e in entries:
        q = e.get("qty", 1)
        pu, pe = e.get("priceUsd"), e.get("priceEur")
        if pu is None and pe is None:
            unpriced += q
            buckets["sem_preco"] += q
            continue
        priced += q
        line_usd = (pu or 0) * q
        line_eur = (pe or 0) * q
        usd += line_usd
        eur += line_eur
        unit = pu if pu is not None else pe or 0
        if unit < 1:
            buckets["0-1"] += q
        elif unit < 5:
            buckets["1-5"] += q
        elif unit < 15:
            buckets["5-15"] += q
        elif unit < 40:
            buckets["15-40"] += q
        else:
            buckets["40+"] += q
        lines.append({
            "name": e["name"], "qty": q,
            "priceUsd": pu, "priceEur": pe,
            "lineUsd": round(line_usd, 2) if pu is not None else None,
            "lineEur": round(line_eur, 2) if pe is not None else None,
            "commander": bool(e.get("commander")),
            "gameChanger": bool(e.get("gameChanger")),
        })
    lines.sort(key=lambda x: (-(x["lineUsd"] or x["lineEur"] or 0), x["name"]))
    top = lines[:top_n]
    share_top5 = round(100 * sum((x["lineUsd"] or 0) for x in lines[:5]) / usd, 1) if usd else 0
    return {
        "currency": "USD",
        "totalUsd": round(usd, 2),
        "totalEur": round(eur, 2),
        "avgUsd": round(usd / priced, 2) if priced else 0,
        "priced": priced,
        "unpriced": unpriced,
        "buckets": buckets,
        "top": top,
        "top5SharePct": share_top5,
        "source": "Scryfall prices.usd / prices.eur (edição do cache)",
    }


def main():
    decks = []
    all_names = set()
    raw_lists = {}
    for mod_name in DECK_MODULES:
        mod = __import__(mod_name)
        lst = parse_list(os.path.join(ROOT, mod.DECK["file"]))
        raw_lists[mod.DECK["id"]] = lst
        all_names |= set(lst)
        decks.append((mod.DECK, mod.CARDS, lst))
    sf = load_scryfall(all_names)

    out_decks = []
    for deck, cards, lst in decks:
        did = deck["id"]
        by_name = {c["name"]: c for c in cards}
        if set(by_name) != set(lst):
            err(f"{did}: cobertura — faltam {set(lst) - set(by_name)}; sobram {set(by_name) - set(lst)}")
        cmd_ci = set(card_info(sf[deck["commander"].split(" // ")[0]])["colorIdentity"])
        entries = []
        for name, qty in lst.items():
            meta = by_name.get(name)
            if not meta:
                continue
            info = card_info(sf[name.split(" // ")[0]])
            if "—" == meta["analysis"].strip():
                err(f"{did}: análise vazia em {name}")
            if qty > 1 and name not in BASICS:
                err(f"{did}: {name} com {qty} cópias (singleton)")
            if not set(info["colorIdentity"]) <= cmd_ci:
                err(f"{did}: {name} fora da identidade {sorted(cmd_ci)}")
            if info["legal"] != "legal":
                err(f"{did}: {name} não é legal em Commander ({info['legal']})")
            if meta["rec"] == "Mover" and not meta["alt"]:
                err(f"{did}: {name} marcada Mover sem destino")
            entries.append({**meta, **info, "qty": qty, "commander": name == deck["commander"]})
        sc = deck["scores"]
        overall = round(sum(sc[k] for k in SCORE_KEYS) / len(SCORE_KEYS), 2)
        # Forçar gameChanger com lista oficial (nome da lista do deck)
        for e in entries:
            e["gameChanger"] = B.is_game_changer(e["name"])
        card_names = [e["name"] for e in entries for _ in range(e["qty"])]
        official = B.classify_deck(
            card_names,
            deck.get("combos", []),
            thematic=deck.get("thematic", False),
            estimated_setup_turns=deck.get("estimatedSetupTurns"),
            mass_land_denial=deck.get("massLandDenial", False),
            multiple_extra_turns=deck.get("multipleExtraTurns", False),
            philosophy_note=deck.get("bracketPhilosophy", ""),
            exceptions=deck.get("bracketExceptions", []),
        )
        # Bracket oficial recalculado; nota textual do módulo permanece como justificativa humana
        gcs_names = [g["name"] for g in official["gameChangers"]]
        costs = cost_stats(entries)
        out_decks.append({
            **deck,
            "bracket": str(official["bracket"]),
            "bracketLabel": official["label"],
            "bracketName": official["name"],
            "bracketPt": official["ptName"],
            "overall": overall,
            "gameChangers": gcs_names,
            "gameChangerDetails": official["gameChangers"],
            "officialBracket": official,
            "cards": entries,
            "stats": stats(entries),
            "costs": costs,
            "colorIdentity": sorted(cmd_ci, key="WUBRG".index),
        })

    # --- Métricas derivadas (o que jogadores costumam querer ver) ---
    PKG_KEYS = ["ramp", "compra", "tutor", "remocao", "wipe", "counter", "protecao", "finalizador", "stax", "motor"]
    for d in out_decks:
        st, sc = d["stats"], d["scores"]
        nl = max(1, st["nonland"])
        roles = st["roles"]
        pkgs = {k: round(100 * roles.get(k, 0) / nl, 1) for k in PKG_KEYS}
        infinites = sum(1 for c in d["combos"] if "infinito" in c["type"].lower())
        gcn = len(d["gameChangers"])
        # Poder de mesa ≠ média de construção: pondera letalidade
        threat = round(min(10, 0.40 * d["power"] + 0.25 * sc["vitoria"] + 0.15 * sc["velocidade"]
                           + 0.10 * min(10, infinites * 2.5) + 0.10 * min(10, gcn * 2.5)), 2)
        salt = round(min(10, gcn * 1.6 + infinites * 1.4 + roles.get("stax", 0) * 0.35
                         + roles.get("wipe", 0) * 0.2 + (2 if sc["interacao"] >= 8 else 0)), 2)
        d["packages"] = pkgs
        d["infiniteCount"] = infinites
        d["threat"] = threat
        d["salt"] = salt
        d["headline"] = (d["strategy"]["wincons"][0] if d["strategy"].get("wincons") else d["archetypeDetail"])
        # Qualidade técnica vs experiência de mesa (dois eixos independentes)
        d["technicalQuality"] = d["overall"]
        d["experienceBracket"] = d["bracket"]
        d["costUsd"] = d["costs"]["totalUsd"]
        d["costEur"] = d["costs"]["totalEur"]

    # --- Recomendações: validar operações contra as listas e o fluxo de cópias ---
    ids = {d["id"] for d in out_decks}
    rec_ids = {r["id"] for r in R.RECS}
    for r in R.RECS:
        for dep in r["dependsOn"]:
            if dep not in rec_ids:
                err(f"{r['id']}: dependência inexistente {dep}")
        for did, op in r["ops"].items():
            if did not in ids:
                err(f"{r['id']}: deck {did} inexistente")
                continue
            for name, q in op["remove"]:
                have = raw_lists[did].get(name, 0)
                adds_from_other = any(name == n for rr in R.RECS for dd, oo in rr["ops"].items() if dd == did for n, _ in oo["add"])
                if have < q and not adds_from_other:
                    err(f"{r['id']}: remove {name} de {did}, mas o deck tem {have}")
            for name, q in op["add"]:
                if name in BASICS:
                    if not r.get("pending"):
                        err(f"{r['id']}: adiciona básico {name} sem marcar pendência")
                    continue
                src = r["origin"] if r["origin"] != did else r["dest"]
                if raw_lists.get(src, {}).get(name, 0) < q:
                    err(f"{r['id']}: {name} não existe na origem {src}")
                removed = any(n == name for rr in [r] + [x for x in R.RECS if x["id"] in r["dependsOn"]]
                              for dd, oo in rr["ops"].items() if dd == src for n, _ in oo["remove"])
                if not removed:
                    err(f"{r['id']}: {name} entra em {did} sem sair de {src} (cópia duplicada)")

    # --- Peças de combo/motor não podem ser separadas ---
    sb_path = os.path.join(AUD, "dados", "spellbook.json")
    spellbook = json.load(open(sb_path, encoding="utf-8")) if os.path.exists(sb_path) else {"decks": {}}
    for d in out_decks:
        d["spellbook"] = spellbook["decks"].get(d["id"], [])
        names_in = {e["name"] for e in d["cards"]}
        front = {n.split(" // ")[0]: n for n in names_in}
        groups = [[front.get(n.split(" // ")[0], n) for n in c["cards"]] for c in d["spellbook"]]
        groups += [c["cards"] for c in d["combos"] if c["type"].startswith(("Combo", "Motor", "Interação letal"))]
        d["_protected"] = [[n for n in g if n in names_in] for g in groups]
        for c in d["combos"]:
            for n in c["cards"]:
                if n not in names_in and "(se" not in c["name"]:
                    err(f"{d['id']}: combo '{c['name']}' cita {n}, que não está no deck")
    removed_all = collections.defaultdict(set)
    for r in R.RECS:
        for did, op in r["ops"].items():
            removed_all[did] |= {n for n, _ in op["remove"]} - {n for n, _ in op["add"]}
    for d in out_decks:
        for g in d.pop("_protected"):
            gone = [n for n in g if n in removed_all[d["id"]]]
            if gone and len(gone) < len(g):
                err(f"{d['id']}: recomendações separam peças de combo/motor {g} (saem: {gone})")

    def apply(rec_filter):
        res = {}
        for d in out_decks:
            cnt = collections.Counter({e["name"]: e["qty"] for e in d["cards"]})
            for r in R.RECS:
                if rec_filter(r) and d["id"] in r["ops"]:
                    for n, q in r["ops"][d["id"]]["remove"]:
                        cnt[n] -= q
                    for n, q in r["ops"][d["id"]]["add"]:
                        cnt[n] += q
            res[d["id"]] = cnt
        return res

    for label, flt in [("proposta", lambda r: r["inProposal"]),
                       ("todas", lambda r: True)]:
        for did, cnt in apply(flt).items():
            tot = sum(v for v in cnt.values() if v > 0)
            if any(v < 0 for v in cnt.values()):
                err(f"config {label}/{did}: contagem negativa {[(k, v) for k, v in cnt.items() if v < 0]}")
            if tot != 100:
                err(f"config {label}/{did}: {tot} cartas (esperado 100)")
            dup = [k for k, v in cnt.items() if v > 1 and k not in BASICS]
            if dup:
                err(f"config {label}/{did}: duplicatas {dup}")
    # A mesma carta física não pode estar em dois decks: cada não-básico deve somar o total original.
    for label, flt in [("proposta", lambda r: r["inProposal"]), ("todas", lambda r: True)]:
        before, after = collections.Counter(), collections.Counter()
        for d in out_decks:
            for e in d["cards"]:
                before[e["name"]] += e["qty"]
        for cnt in apply(flt).values():
            after.update({k: v for k, v in cnt.items() if v > 0})
        for k in set(before) | set(after):
            if k not in BASICS and after[k] > before[k]:
                err(f"config {label}: {k} aparece {after[k]}x mas há {before[k]} cópia(s)")

    # --- Impacto de brackets nas recomendações (antes → depois) ---
    deck_by_id = {d["id"]: d for d in out_decks}
    for r in R.RECS:
        impact = {}
        for did, op in r["ops"].items():
            d = deck_by_id[did]
            names = [e["name"] for e in d["cards"] for _ in range(e["qty"])]
            before = d["officialBracket"]
            after = B.classify_after_ops(
                names, d.get("combos", []), op,
                thematic=d.get("thematic", False),
                estimated_setup_turns=d.get("estimatedSetupTurns"),
                mass_land_denial=d.get("massLandDenial", False),
                multiple_extra_turns=d.get("multipleExtraTurns", False),
            )
            impact[did] = {
                "before": {"bracket": before["bracket"], "label": before["label"],
                           "gc": before["flags"]["gameChangers"],
                           "fastMana": before["flags"]["permanentFastMana"],
                           "twoCard": before["flags"]["twoCardCombos"]},
                "after": {"bracket": after["bracket"], "label": after["label"],
                          "gc": after["flags"]["gameChangers"],
                          "fastMana": after["flags"]["permanentFastMana"],
                          "twoCard": after["flags"]["twoCardCombos"]},
                "changed": before["bracket"] != after["bracket"],
                "gcDelta": after["flags"]["gameChangers"] - before["flags"]["gameChangers"],
            }
        r["bracketImpact"] = impact

    if errors:
        print("VALIDAÇÃO FALHOU:")
        for e in errors:
            print(" -", e)
        sys.exit(1)

    arch_cfg_path = os.path.join(ROOT, "archidekt.config.json")
    archidekt = json.load(open(arch_cfg_path, encoding="utf-8")) if os.path.exists(arch_cfg_path) else None

    # Custo da coleção (soma dos decks; cartas repetidas entre decks contam de novo — cópias físicas distintas)
    by_cost = sorted(out_decks, key=lambda d: -d["costs"]["totalUsd"])
    collection_costs = {
        "totalUsd": round(sum(d["costs"]["totalUsd"] for d in out_decks), 2),
        "totalEur": round(sum(d["costs"]["totalEur"] for d in out_decks), 2),
        "priced": sum(d["costs"]["priced"] for d in out_decks),
        "unpriced": sum(d["costs"]["unpriced"] for d in out_decks),
        "avgDeckUsd": round(sum(d["costs"]["totalUsd"] for d in out_decks) / len(out_decks), 2) if out_decks else 0,
        "mostExpensive": [{"id": d["id"], "totalUsd": d["costs"]["totalUsd"], "totalEur": d["costs"]["totalEur"]} for d in by_cost[:3]],
        "cheapest": [{"id": d["id"], "totalUsd": d["costs"]["totalUsd"], "totalEur": d["costs"]["totalEur"]} for d in sorted(out_decks, key=lambda d: d["costs"]["totalUsd"])[:3]],
        "source": "Scryfall (USD/EUR). Snapshot na geração do build. Não inclui frete, impostos nem foil.",
        "asOf": __import__("datetime").date.today().isoformat(),
    }

    data = {
        "app": "MTG DECK LAB",
        "generated": __import__("datetime").date.today().isoformat(),
        "brackets": {
            "source": B.SOURCE,
            "levels": B.BRACKETS,
            "categories": {k: list(v) for k, v in B.CATEGORIES.items()},
            "gameChangerCount": len(B.GAME_CHANGERS),
        },
        "archidekt": archidekt,
        "collectionCosts": collection_costs,
        "classes": common.CLASSES, "roles": common.ROLES, "scoreKeys": SCORE_KEYS, "typeOrder": TYPE_ORDER,
        "deckNames": R.DECK_NAMES, "decks": out_decks, "recs": R.RECS, "keep": R.KEEP, "global": R.GLOBAL,
    }
    os.makedirs(os.path.join(AUD, "dados"), exist_ok=True)
    with open(os.path.join(AUD, "dados", "auditoria.json"), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)

    tpl = open(os.path.join(HERE, "template.html"), encoding="utf-8").read()
    css = open(os.path.join(HERE, "app.css"), encoding="utf-8").read()
    js = open(os.path.join(HERE, "app.js"), encoding="utf-8").read()
    payload = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    html = tpl.replace("/*__CSS__*/", css).replace("/*__JS__*/", js).replace("__DATA__", payload)
    with open(os.path.join(AUD, "mtg-deck-lab.html"), "w", encoding="utf-8") as f:
        f.write(html)

    import reports
    reports.write_all(data, AUD, REPORT_FILES)
    print(f"OK — {len(out_decks)} decks, {sum(d['stats']['total'] for d in out_decks)} cartas, {len(R.RECS)} recomendações.")
    for d in out_decks:
        s = d["stats"]
        print(f"  {d['id']:<11} {s['total']}c | B{d['bracket']} {d['bracketName']:<13} | ${d['costs']['totalUsd']:<8} | nota {d['overall']} | GC {d['gameChangers']}")


if __name__ == "__main__":
    main()
