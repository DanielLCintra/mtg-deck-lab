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

Na Vercel:
- Proxy de leitura: `/api/archidekt?deck=ID` ou `/api/archidekt?user=USERNAME`
- Sync (usado pelos botões do dashboard): `POST /api/sync` com `{ "all": true }` ou `{ "deck": "giada" }`
- Opcional: env `GITHUB_TOKEN` (repo scope) + `GITHUB_REPO=DanielLCintra/mtg-deck-lab` para o botão **Salvar no GitHub** gravar os `.txt` no repositório

No app: **↻ Sync Archidekt** no dashboard (todos) ou **↻ Sync este deck** na página do deck.

## Deploy

Push para `main` neste repositório; a Vercel publica `public/index.html` gerado no build.
