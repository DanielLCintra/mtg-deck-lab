/**
 * Sincroniza listas a partir do Archidekt (leitura pública).
 *
 * GET  /api/sync?deck=giada
 * GET  /api/sync?all=1
 * POST /api/sync  { "deck": "giada" } | { "all": true, "persist": true }
 *
 * persist=true grava os .txt no GitHub se GITHUB_TOKEN estiver configurado.
 */
const fs = require("fs");
const path = require("path");

const UA = "mtg-deck-lab/1.0 (+https://github.com/DanielLCintra/mtg-deck-lab)";
const REPO = process.env.GITHUB_REPO || "DanielLCintra/mtg-deck-lab";
const TOKEN = process.env.GITHUB_TOKEN || process.env.SYNC_GITHUB_TOKEN || "";

function loadConfig() {
  const candidates = [
    path.join(process.cwd(), "archidekt.config.json"),
    path.join(__dirname, "..", "archidekt.config.json"),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, "utf8"));
  }
  throw new Error("archidekt.config.json não encontrado");
}

async function archGet(url, attempt = 0) {
  const res = await fetch(url, { headers: { Accept: "application/json", "User-Agent": UA } });
  if ((res.status === 429 || res.status === 503) && attempt < 5) {
    await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
    return archGet(url, attempt + 1);
  }
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Archidekt HTTP ${res.status}: ${t.slice(0, 180)}`);
  }
  return res.json();
}

function cardName(entry) {
  const card = entry.card || {};
  const oracle = card.oracleCard || card.oracle_card || {};
  return (oracle.name || card.displayName || card.name || "").trim();
}

function deckToCards(payload) {
  const included = Object.fromEntries(
    (payload.categories || []).map((c) => [c.name, c.includedInDeck !== false])
  );
  const counts = new Map();
  for (const entry of payload.cards || []) {
    const cats = entry.categories || [];
    if (cats.length && Object.keys(included).length) {
      if (!cats.some((c) => included[c] !== false)) continue;
    }
    const name = cardName(entry);
    if (!name) continue;
    const qty = Number(entry.quantity || entry.qty || 1);
    counts.set(name, (counts.get(name) || 0) + qty);
  }
  const cards = [...counts.entries()]
    .map(([name, qty]) => ({ name, qty }))
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
  const lines = cards.map((c) => `${c.qty} ${c.name}`);
  const total = cards.reduce((a, c) => a + c.qty, 0);
  return { cards, lines, total, name: payload.name || "", updatedAt: payload.updatedAt || null };
}

function diffLists(currentCards, remoteCards) {
  const cur = new Map((currentCards || []).map((c) => [c.name, c.qty]));
  const rem = new Map(remoteCards.map((c) => [c.name, c.qty]));
  const added = [], removed = [], qtyChanged = [];
  for (const [name, qty] of rem) {
    if (!cur.has(name)) added.push({ name, qty });
    else if (cur.get(name) !== qty) qtyChanged.push({ name, from: cur.get(name), to: qty });
  }
  for (const [name, qty] of cur) {
    if (!rem.has(name)) removed.push({ name, qty });
  }
  return { added, removed, qtyChanged, changed: added.length + removed.length + qtyChanged.length > 0 };
}

async function fetchMappedDeck(entry, currentCards) {
  const payload = await archGet(`https://archidekt.com/api/decks/${entry.archidektId}/`);
  const remote = deckToCards(payload);
  return {
    id: entry.id,
    file: entry.file,
    archidektId: entry.archidektId,
    archidektName: remote.name,
    archidektUpdatedAt: remote.updatedAt,
    total: remote.total,
    cards: remote.cards,
    lines: remote.lines,
    currentTotal: (currentCards || []).reduce((a, c) => a + (c.qty || 1), 0),
    diff: diffLists(currentCards, remote.cards),
  };
}

async function githubGetFile(filePath) {
  const url = `https://api.github.com/repos/${REPO}/contents/${encodeURIComponent(filePath).replace(/%2F/g, "/")}`;
  const res = await fetch(url, {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${TOKEN}`,
      "User-Agent": UA,
    },
  });
  if (res.status === 404) return { sha: null };
  if (!res.ok) throw new Error(`GitHub GET ${filePath}: ${res.status}`);
  return res.json();
}

async function githubPutFile(filePath, content, message) {
  const existing = await githubGetFile(filePath);
  const body = {
    message,
    content: Buffer.from(content, "utf8").toString("base64"),
    branch: process.env.GITHUB_BRANCH || "main",
  };
  if (existing.sha) body.sha = existing.sha;
  const url = `https://api.github.com/repos/${REPO}/contents/${filePath.split("/").map(encodeURIComponent).join("/")}`;
  const res = await fetch(url, {
    method: "PUT",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${TOKEN}`,
      "User-Agent": UA,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`GitHub PUT ${filePath}: ${res.status} ${t.slice(0, 200)}`);
  }
  return res.json();
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET" && req.method !== "POST") {
    return res.status(405).json({ error: "GET ou POST" });
  }

  try {
    const cfg = loadConfig();
    const body = req.method === "POST" ? req.body || {} : {};
    const q = req.query || {};
    const all = q.all === "1" || q.all === "true" || body.all === true;
    const deckId = q.deck || body.deck || null;
    const persist = body.persist === true || q.persist === "1";
    const currents = body.currents || {}; // { deckId: [{name, qty}] }

    let targets = cfg.decks || [];
    if (!all) {
      if (!deckId) return res.status(400).json({ error: "Informe ?deck=id ou ?all=1" });
      targets = targets.filter((d) => d.id === deckId);
      if (!targets.length) return res.status(404).json({ error: `Deck desconhecido: ${deckId}` });
    }
    targets = targets.filter((d) => d.archidektId);
    if (!targets.length) return res.status(400).json({ error: "Nenhum deck com archidektId no config" });

    const results = [];
    for (let i = 0; i < targets.length; i++) {
      if (i) await sleep(900);
      results.push(await fetchMappedDeck(targets[i], currents[targets[i].id]));
    }

    let persisted = null;
    if (persist) {
      if (!TOKEN) {
        persisted = { ok: false, error: "GITHUB_TOKEN não configurado na Vercel" };
      } else {
        const commits = [];
        for (const r of results) {
          if (!r.diff.changed && r.currentTotal === r.total) {
            commits.push({ id: r.id, skipped: true, reason: "sem alterações" });
            continue;
          }
          const content = r.lines.join("\n") + "\n";
          const out = await githubPutFile(
            r.file,
            content,
            `sync(archidekt): ${r.id} ← #${r.archidektId}`
          );
          commits.push({ id: r.id, skipped: false, path: r.file, commit: out.commit && out.commit.sha });
        }
        persisted = { ok: true, commits, repo: REPO };
      }
    }

    return res.status(200).json({
      ok: true,
      syncedAt: new Date().toISOString(),
      username: cfg.username,
      folderUrl: cfg.folderUrl || null,
      canPersist: Boolean(TOKEN),
      results,
      persisted,
    });
  } catch (e) {
    return res.status(500).json({ ok: false, error: String(e.message || e) });
  }
};

module.exports.config = { maxDuration: 60 };
