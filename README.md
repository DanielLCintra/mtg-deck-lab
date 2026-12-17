# MTG Deck Lab

Auditoria e otimização dos meus decks Commander — só com cartas que já tenho — mais classificação oficial **Commander Brackets** (Wizards, 14/12/2026).

Dashboard: [`auditoria/mtg-deck-lab.html`](auditoria/mtg-deck-lab.html) (também publicado na Vercel).

## Desenvolvimento

```bash
python3 auditoria/fonte/build.py   # regenera JSON, HTML e Markdown
python3 scripts/prepare_public.py  # copia HTML → public/index.html
```

## Sync com Archidekt

As listas `.txt` na raiz são a fonte da auditoria. O Archidekt é a fonte da verdade das listas físicas.

1. Edite [`archidekt.config.json`](archidekt.config.json): coloque seu `username` e, se souber, o `archidektId` de cada deck (número da URL `https://archidekt.com/decks/ID/...`).
2. Descubra / case automaticamente por comandante:

```bash
python3 scripts/sync_archidekt.py --discover
```

3. Baixe as listas e regenere o lab:

```bash
python3 scripts/sync_archidekt.py --rebuild
```

Na Vercel, o proxy de leitura fica em `/api/archidekt?deck=ID` ou `/api/archidekt?user=USERNAME` (a API do Archidekt bloqueia CORS no browser).

## Deploy

Push para `main` neste repositório; a Vercel publica `public/index.html` gerado no build.
