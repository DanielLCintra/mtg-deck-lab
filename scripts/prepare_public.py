#!/usr/bin/env python3
"""Copia o dashboard gerado para public/ (output da Vercel)."""
import os
import shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "auditoria", "mtg-deck-lab.html")
OUT = os.path.join(ROOT, "public")
os.makedirs(OUT, exist_ok=True)
if not os.path.exists(SRC):
    raise SystemExit(f"Falta {SRC}. Rode: python3 auditoria/fonte/build.py")
shutil.copy2(SRC, os.path.join(OUT, "index.html"))
cfg = os.path.join(ROOT, "archidekt.config.json")
if os.path.exists(cfg):
    shutil.copy2(cfg, os.path.join(OUT, "archidekt.config.json"))
# favicon mínimo
open(os.path.join(OUT, "favicon.ico"), "wb").close()
print(f"OK — public/index.html ({os.path.getsize(SRC)} bytes)")
