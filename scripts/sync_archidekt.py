#!/usr/bin/env python3
"""Sincroniza listas .txt a partir dos decks públicos no Archidekt.

Uso:
  python3 scripts/sync_archidekt.py              # baixa listas mapeadas
  python3 scripts/sync_archidekt.py --discover   # lista decks do usuário e tenta casar por comandante
  python3 scripts/sync_archidekt.py --dry-run    # mostra diff sem gravar
  python3 scripts/sync_archidekt.py --rebuild    # após sync, regenera o dashboard

Fontes (API não oficial / leitura pública):
  https://archidekt.com/api/decks/v3/?ownerUsername=USER
  https://archidekt.com/api/decks/{id}/
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONFIG_PATH = os.path.join(ROOT, "archidekt.config.json")
UA = "mtg-deck-lab/1.0 (+https://github.com/DanielLCintra/mtg-deck-lab)"


def get(url: str, retries: int = 5):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    delay = 3.0
    for attempt in range(retries):
        try:
            with urllib.request.urlopen(req, timeout=45) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code in (429, 503) and attempt < retries - 1:
                time.sleep(delay)
                delay = min(delay * 1.6, 45)
                continue
            body = e.read().decode("utf-8", "replace")[:200]
            raise SystemExit(f"HTTP {e.code} em {url}: {body}") from e
        except urllib.error.URLError as e:
            if attempt < retries - 1:
                time.sleep(delay)
                continue
            raise SystemExit(f"Falha de rede em {url}: {e}") from e


def load_config():
    cfg = json.load(open(CONFIG_PATH, encoding="utf-8"))
    if not cfg.get("username"):
        raise SystemExit(
            "Defina 'username' em archidekt.config.json (seu user do Archidekt).\n"
            "Depois rode: python3 scripts/sync_archidekt.py --discover"
        )
    return cfg


def list_user_decks(username: str):
    url = f"https://archidekt.com/api/decks/v3/?ownerUsername={urllib.parse.quote(username)}&pageSize=50"
    out = []
    while url:
        if url.startswith("http://"):
            url = "https://" + url[len("http://"):]
        data = get(url)
        if data.get("message") and not data.get("results"):
            raise SystemExit(f"Archidekt: {data['message']}")
        out.extend(data.get("results") or [])
        url = data.get("next")
        time.sleep(1.2)
    return out


def fetch_deck(deck_id: int):
    time.sleep(1.2)
    return get(f"https://archidekt.com/api/decks/{deck_id}/")


def categories_included(payload) -> dict:
    return {c["name"]: c.get("includedInDeck", True) is not False for c in (payload.get("categories") or [])}


def card_name(entry) -> str:
    card = entry.get("card") or {}
    oracle = card.get("oracleCard") or card.get("oracle_card") or {}
    return (oracle.get("name") or card.get("displayName") or card.get("name") or "").strip()


def deck_to_lines(payload) -> list[str]:
    included = categories_included(payload)
    counts = {}
    for entry in payload.get("cards") or []:
        cats = entry.get("categories") or []
        if cats and included:
            if not any(included.get(c, True) for c in cats):
                continue
        name = card_name(entry)
        if not name:
            continue
        qty = int(entry.get("quantity") or entry.get("qty") or 1)
        counts[name] = counts.get(name, 0) + qty
    lines = [f"{q} {n}" for n, q in sorted(counts.items(), key=lambda x: x[0].lower())]
    return lines


def commanders_of(payload) -> list[str]:
    names = []
    for entry in payload.get("cards") or []:
        cats = [c.lower() for c in (entry.get("categories") or [])]
        if "commander" in cats or "comandante" in cats:
            n = card_name(entry)
            if n:
                names.append(n)
    return names


def write_list(path: str, lines: list[str], dry: bool):
    text = "\n".join(lines) + ("\n" if lines else "")
    if dry:
        print(f"  [dry-run] {path} → {len(lines)} linhas")
        return
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    print(f"  gravou {path} ({len(lines)} linhas)")


def discover(cfg):
    username = cfg["username"]
    print(f"Decks públicos de @{username}:")
    decks = list_user_decks(username)
    if not decks:
        print("  (nenhum deck público encontrado)")
        return
    for d in decks:
        print(f"  {d['id']:>10}  size={d.get('size')}  {d.get('name')}")

    # Auto-match por comandante (baixa cada deck — lento / rate-limit)
    print("\nCasando com archidekt.config.json por nome de comandante…")
    mapping = {d["id"]: d for d in cfg["decks"]}
    updates = 0
    for remote in decks:
        payload = fetch_deck(remote["id"])
        cmds = commanders_of(payload)
        cmd_l = {c.lower() for c in cmds}
        for local in cfg["decks"]:
            for m in local.get("match") or []:
                if m.lower() in cmd_l or any(m.lower() in c for c in cmd_l):
                    if local.get("archidektId") != remote["id"]:
                        print(f"  {local['id']}: {local.get('archidektId')} → {remote['id']} ({remote['name']}) via {m}")
                        local["archidektId"] = remote["id"]
                        updates += 1
                    break
    if updates:
        json.dump(cfg, open(CONFIG_PATH, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        print(f"\nAtualizei {updates} mapeamento(s) em archidekt.config.json")
    else:
        print("Nenhum mapeamento novo. Preencha archidektId manualmente se precisar.")


def sync(cfg, dry: bool):
    missing = [d for d in cfg["decks"] if not d.get("archidektId")]
    if missing:
        print("Sem archidektId para:", ", ".join(d["id"] for d in missing))
        print("Rode --discover ou cole o ID da URL do Archidekt no config.")
    for d in cfg["decks"]:
        aid = d.get("archidektId")
        if not aid:
            continue
        print(f"\n{d['id']} ← Archidekt #{aid}")
        payload = fetch_deck(int(aid))
        lines = deck_to_lines(payload)
        path = os.path.join(ROOT, d["file"])
        write_list(path, lines, dry)


def main():
    ap = argparse.ArgumentParser(description="Sync listas MTG Deck Lab ↔ Archidekt")
    ap.add_argument("--discover", action="store_true", help="Listar decks do user e casar por comandante")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--rebuild", action="store_true", help="Rodar build.py após sync")
    args = ap.parse_args()
    cfg = load_config()
    if args.discover:
        discover(cfg)
        return
    sync(cfg, dry=args.dry_run)
    if args.rebuild and not args.dry_run:
        os.system(f"{sys.executable} {os.path.join(ROOT, 'auditoria', 'fonte', 'build.py')}")
        os.system(f"{sys.executable} {os.path.join(ROOT, 'scripts', 'prepare_public.py')}")


if __name__ == "__main__":
    main()
