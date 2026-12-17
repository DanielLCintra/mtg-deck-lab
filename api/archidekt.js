/**
 * Proxy de leitura da API pública do Archidekt (CORS bloqueia o browser).
 * GET /api/archidekt?deck=12345
 * GET /api/archidekt?user=USERNAME
 */
const UA = "mtg-deck-lab/1.0 (+https://github.com/DanielLCintra/mtg-deck-lab)";

async function archidekt(url) {
  const res = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": UA },
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text.slice(0, 500) };
  }
  return { status: res.status, data };
}

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=600");
  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }
  if (req.method !== "GET") {
    res.status(405).json({ error: "GET only" });
    return;
  }

  const deck = req.query.deck;
  const user = req.query.user;
  let url;
  if (deck && /^\d+$/.test(String(deck))) {
    url = `https://archidekt.com/api/decks/${deck}/`;
  } else if (user && /^[A-Za-z0-9_-]+$/.test(String(user))) {
    url = `https://archidekt.com/api/decks/v3/?ownerUsername=${encodeURIComponent(user)}&pageSize=50`;
  } else {
    res.status(400).json({
      error: "Informe ?deck=ID ou ?user=USERNAME",
      example: ["/api/archidekt?deck=12345", "/api/archidekt?user=seuUser"],
    });
    return;
  }

  try {
    const { status, data } = await archidekt(url);
    res.status(status).json(data);
  } catch (e) {
    res.status(502).json({ error: "Falha ao consultar Archidekt", detail: String(e.message || e) });
  }
};
