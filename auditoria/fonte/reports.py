"""Relatórios Markdown gerados a partir dos mesmos dados do dashboard."""
import os

SCORE_LABEL = {"sinergia": "Sinergia", "consistencia": "Consistência", "eficiencia": "Eficiência", "velocidade": "Velocidade",
               "interacao": "Interação", "resiliencia": "Resiliência", "vitoria": "Potencial de vitória",
               "originalidade": "Originalidade", "recuperacao": "Recuperação", "dependencia": "Dependência do comandante"}


def fmt(x):
    return f"{x:.2f}".rstrip("0").rstrip(".").replace(".", ",") if isinstance(x, float) else str(x)


def cell(s):
    return str(s).replace("|", "\\|").replace("\n", " ")


def deck_report(d, data):
    names = data["deckNames"]
    s = d["stats"]
    L = [f"# {d['name']} — {d['commander']}", "",
         "> Gerado automaticamente a partir de `auditoria/fonte/`. As notas são estimativas do auditor; ver a seção de critérios no relatório geral.", "",
         "## Identidade", "",
         f"- **Cores:** {d['colors']} · **Arquétipo:** {d['archetypeDetail']}",
         f"- **Construção:** {d['build']}",
         f"- **Commander Bracket oficial (WotC 14/12/2026):** {d.get('bracketLabel', 'Bracket ' + str(d['bracket']))}",
         f"- **Justificativa:** {d['bracketNote']}",
         f"- **Game Changers:** {', '.join(d['gameChangers']) or 'nenhum'}"
         + ("" if not d.get("gameChangerDetails") else
            " — " + "; ".join(f"{g['name']} ({', '.join(g['categories']) or '—'})" for g in d["gameChangerDetails"])),
         f"- **Permanent Fast Mana (GC):** {d.get('officialBracket', {}).get('flags', {}).get('permanentFastMana', 0)}",
         f"- **Combos de duas cartas:** {'sim' if d.get('officialBracket', {}).get('flags', {}).get('twoCardCombos') else 'não'}",
         f"- **Qualidade técnica (média dos 8):** {fmt(d['overall'])}/10 · **Ameaça:** {fmt(d.get('threat', 0))}/10 · **Poder (auxiliar):** {fmt(d['power'])}/10",
         f"- **Custo estimado (Scryfall):** USD {fmt(d.get('costs', {}).get('totalUsd', 0))} · EUR {fmt(d.get('costs', {}).get('totalEur', 0))}"
         + ("" if not d.get("costs", {}).get("top") else
            " · mais caras: " + ", ".join(f"{t['name']} (${fmt(t['priceUsd'])})" for t in d["costs"]["top"][:5] if t.get("priceUsd") is not None)),
         "", d["summary"], "",
         "## Estratégia", "",
         f"- **Plano principal:** {d['strategy']['main']}",
         *[f"- **Secundário:** {x}" for x in d["strategy"]["secondary"]],
         f"- **Condições de vitória:** {'; '.join(d['strategy']['wincons'])}",
         f"- **Início:** {d['strategy']['early']}",
         f"- **Meio:** {d['strategy']['mid']}",
         f"- **Final:** {d['strategy']['late']}",
         f"- **Dependência do comandante:** {d['strategy']['dependency']}", "",
         "## Estrutura (calculada a partir do Scryfall)", "",
         f"- **Cartas:** {s['total']} · **Terrenos:** {s['lands']} · **MV médio (sem terrenos):** {fmt(s['avgMv'])}",
         f"- **Curva (MV 0–7+):** " + " · ".join(f"{i if i < 7 else '7+'}: {n}" for i, n in enumerate(s["curve"])),
         f"- **Tipos:** " + " · ".join(f"{k}: {v}" for k, v in s["types"].items()),
         f"- **Símbolos de mana:** " + " · ".join(f"{k}: {v}" for k, v in s["pips"].items()),
         f"- **Funções (uma carta pode ter várias):** " + " · ".join(f"{data['roles'][k]}: {v}" for k, v in sorted(s["roles"].items(), key=lambda x: -x[1])),
         "", "## Notas", "", "| Critério | Nota |", "|---|---|",
         *[f"| {SCORE_LABEL[k]} | {d['scores'][k]} |" for k in SCORE_LABEL],
         "", f"Dependência do comandante: quanto maior, mais o deck depende dele. **Veredito:** {d['verdict']}", "",
         "## Pontos fortes", "", *[f"- {x}" for x in d["strengths"]], "",
         "## Pontos fracos", "", *[f"- {x}" for x in d["weaknesses"]], "",
         f"**Bom contra:** {d['goodAgainst']}  ", f"**Ruim contra:** {d['badAgainst']}", "",
         "## Combos e interações (verificados no Oracle)", ""]
    for c in d["combos"]:
        L += [f"### {c['name']} ({c['type']})", "", f"- **Cartas:** {', '.join(c['cards'])}", f"- **Como funciona:** {c['how']}",
              f"- **Condições:** {c['conditions']}", f"- **Resultado:** {c['result']}", ""]
    L += ["### Catalogados no Commander Spellbook (consulta de 17/12/2026)", ""]
    L += [f"- {' + '.join(c['cards'])} → {'; '.join(c['produces'])}" for c in d["spellbook"]] or ["- Nenhum combo catalogado nesta lista."]
    L += ["", "Nenhuma recomendação separa peças de combo ou de motor; o script de build valida isso.", ""]
    L += ["## Problemas", "", "| Prioridade | Tipo | Problema | Impacto |", "|---|---|---|---|",
          *[f"| {p['priority']} | {p['kind']} | {cell(p['title'])} | {cell(p['impact'])} |" for p in d["problems"]], ""]
    recs = [r for r in data["recs"] if d["id"] in r["ops"]]
    L += ["## Recomendações que envolvem este deck", ""]
    if not recs:
        L += ["Nenhuma. O deck fica como está.", ""]
    for r in recs:
        op = r["ops"][d["id"]]
        tag = "" if r["inProposal"] else " _(opcional, fora da proposta)_"
        L += [f"- **{r['id']} — {r['title']}** · {r['category']} · prioridade {r['priority']}{tag}",
              f"  - Sai: {', '.join(f'{q}× {n}' for n, q in op['remove']) or '—'} · Entra: {', '.join(f'{q}× {n}' for n, q in op['add']) or '—'}",
              f"  - {r['fields']['justificativa']} **Recomendação:** {r['fields']['recomendacao']}"]
        bi = (r.get("bracketImpact") or {}).get(d["id"])
        if bi:
            arrow = " → " if bi["changed"] else " (=) "
            L.append(
                f"  - Bracket: B{bi['before']['bracket']}{arrow}B{bi['after']['bracket']} "
                f"· GC {bi['before']['gc']}→{bi['after']['gc']}"
            )
        if r.get("pending"):
            L.append(f"  - ⚠️ Pendência: {r['pending']}")
    L += ["", "## Análise carta a carta", "", "| Carta | Qtd | MV | Classificação | Função | Análise | Recomendação |", "|---|---|---|---|---|---|---|"]
    order = {c: i for i, c in enumerate(data["classes"])}
    for e in sorted(d["cards"], key=lambda e: (order[e["class"]], e["name"])):
        rec = e["rec"] + (f" → {names[e['alt']]}" if e.get("alt") else "")
        L.append(f"| {cell(e['name'])} | {e['qty']} | {fmt(e['cmc'])} | {e['class']} | {cell(e['function'])} | {cell(e['analysis'])} | {rec} |")
    return "\n".join(L) + "\n"


def overview(data):
    g = data["global"]
    names = data["deckNames"]
    ranked = sorted(data["decks"], key=lambda d: -d["overall"])
    L = ["# MTG DECK LAB — Visão geral da coleção", "",
         "> Gerado automaticamente. Nenhuma carta externa foi sugerida: todas as recomendações usam apenas cartas das suas seis listas. O dashboard interativo está em `auditoria/mtg-deck-lab.html`.", "",
         g["overview"], "", "## Ranking (estimativas)", "", g["scoreNote"], "",
         "| # | Deck | " + " | ".join(SCORE_LABEL[k] for k in data["scoreKeys"]) + " | Construção | Bracket oficial | Ameaça | USD |",
         "|---|---|" + "---|" * (len(data["scoreKeys"]) + 4)]
    for i, d in enumerate(ranked, 1):
        L.append(f"| {i} | {names[d['id']]} | " + " | ".join(str(d["scores"][k]) for k in data["scoreKeys"]) +
                 f" | **{fmt(d['overall'])}** | {d.get('bracketLabel', d['bracket'])} | {fmt(d.get('threat', 0))} | {fmt(d.get('costs', {}).get('totalUsd', 0))} |")
    src = (data.get("brackets") or {}).get("source") or {}
    cc = data.get("collectionCosts") or {}
    L += ["", "## Critérios", "", *[f"- **{SCORE_LABEL[k]}:** {v}" for k, v in g["criteria"].items()], "",
          "## Commander Brackets (oficial WotC)", "",
          f"Fonte: [{src.get('title', 'Commander Brackets')}]({src.get('url', 'https://magic.wizards.com/en/formats/commander')}) "
          f"({src.get('date', '2026-12-14')}).", "",
          "Qualidade técnica e Bracket oficial são eixos independentes.", "",
          "## Custos (Scryfall)", "",
          f"- **Coleção:** USD {fmt(cc.get('totalUsd', 0))} · EUR {fmt(cc.get('totalEur', 0))} · média {fmt(cc.get('avgDeckUsd', 0))}/deck",
          f"- **Fonte:** {cc.get('source', 'Scryfall')} ({cc.get('asOf', '')})", "",
          "| Deck | USD | EUR | Top carta |", "|---|---:|---:|---|"]
    for d in sorted(data["decks"], key=lambda x: -x.get("costs", {}).get("totalUsd", 0)):
        top = (d.get("costs") or {}).get("top") or [{}]
        t0 = top[0] if top else {}
        L.append(f"| {names[d['id']]} | {fmt(d.get('costs', {}).get('totalUsd', 0))} | {fmt(d.get('costs', {}).get('totalEur', 0))} | "
                 f"{t0.get('name', '—')} ({fmt(t0.get('priceUsd')) if t0.get('priceUsd') is not None else '—'}) |")
    L += ["", "## Diversidade", "", g["diversity"], "", "**Lacunas da coleção (não são recomendações de compra):**", "",
          *[f"- {x}" for x in g["gaps"]], "", "## Pendências", "", *[f"- {x}" for x in g["pending"]], ""]
    return "\n".join(L) + "\n"


def optimization(data):
    names = data["deckNames"]
    L = ["# Central de Otimização — movimentações entre decks", "",
         "> Nenhuma movimentação é aplicada automaticamente. Use o dashboard para marcar cada uma como \"Quero implementar\", \"Não quero implementar\" ou \"Preciso avaliar\".", "",
         "Regras respeitadas: só cartas das listas; cada carta física é usada em um único deck; toda movimentação retira a carta do deck de origem; identidade de cor, singleton e 100 cartas validados pelo script de build.", ""]
    for r in data["recs"]:
        dest = names[r["dest"]] if r["dest"] else "reserva / mesmo deck"
        L += [f"## {r['id']} — {r['title']}", "",
              f"**Categoria:** {r['category']} · **Prioridade:** {r['priority']} · **Na proposta do auditor:** {'sim' if r['inProposal'] else 'não (opcional)'}"
              + (f" · **Depende de:** {', '.join(r['dependsOn'])}" if r["dependsOn"] else ""), "",
              "| Campo | Detalhe |", "|---|---|",
              f"| Carta | {cell(r['card'])} |", f"| Origem | {names[r['origin']]} |", f"| Destino | {dest} |"]
        F = r["fields"]
        for k, lab in [("sinergiaAtual", "Sinergia atual"), ("sinergiaDestino", "Sinergia no destino"), ("beneficio", "Benefício"),
                       ("prejuizo", "Prejuízo"), ("substitutos", "Substitutos na origem"), ("curva", "Impacto na curva"),
                       ("consistencia", "Impacto na consistência e nas vitórias"), ("justificativa", "Justificativa"),
                       ("recomendacao", "Recomendação final")]:
            L.append(f"| {lab} | {cell(F[k])} |")
        if r.get("pending"):
            L += ["", f"⚠️ **Pendência:** {r['pending']}"]
        L.append("")
    L += ["## Manter onde está (avaliadas e descartadas)", "", "| Carta | Deck atual | Destino considerado | Motivo |", "|---|---|---|---|"]
    for k in data["keep"]:
        origin = " / ".join(names.get(x.strip(), x) for x in k["origin"].split("/"))
        L.append(f"| {cell(k['card'])} | {origin} | {' / '.join(names.get(x.strip(), x) for x in k['considered'].split('/')) if k['considered'] else '—'} | {cell(k['reason'])} |")
    return "\n".join(L) + "\n"


def write_all(data, aud_dir, files):
    for d in data["decks"]:
        with open(os.path.join(aud_dir, files[d["id"]]), "w", encoding="utf-8") as f:
            f.write(deck_report(d, data))
    with open(os.path.join(aud_dir, "00-visao-geral.md"), "w", encoding="utf-8") as f:
        f.write(overview(data))
    with open(os.path.join(aud_dir, "07-otimizacao.md"), "w", encoding="utf-8") as f:
        f.write(optimization(data))
