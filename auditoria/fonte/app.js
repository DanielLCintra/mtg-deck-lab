(function () {
"use strict";

const D = JSON.parse(document.getElementById("data").textContent);
const DECKS = D.decks;
const BY_ID = Object.fromEntries(DECKS.map(d => [d.id, d]));
const RECS = D.recs;
const REC_BY_ID = Object.fromEntries(RECS.map(r => [r.id, r]));
const BASICS = new Set(["Plains", "Island", "Swamp", "Mountain", "Forest", "Wastes"]);
const COLOR = { W: "#f4e6bd", U: "#4ea6e0", B: "#a78ac0", R: "#e5603b", G: "#46b07a", C: "#b9bcc6" };
const COLOR_NAME = { W: "Branco", U: "Azul", B: "Preto", R: "Vermelho", G: "Verde" };
const SERIES = ["#f1d58a", "#4ea6e0", "#e5603b", "#46b07a", "#a78ac0", "#f29a94", "#7fdcaa", "#9ab8f0", "#f0b866"];
const SCORE_LABEL = { sinergia: "Sinergia", consistencia: "Consistência", eficiencia: "Eficiência", velocidade: "Velocidade",
  interacao: "Interação", resiliencia: "Resiliência", vitoria: "Potencial de vitória", originalidade: "Originalidade",
  recuperacao: "Recuperação", dependencia: "Dependência do comandante" };
const DECISION_LABEL = { sim: "Quero implementar", nao: "Não quero implementar", avaliar: "Preciso avaliar" };
const LS_KEY = "mtgdecklab.decisions.v1";
const LS_MODE = "mtgdecklab.finalMode.v1";
const CLASS_IDX = Object.fromEntries(D.classes.map((c, i) => [c, i]));

const app = document.getElementById("app");
const state = { deckTab: {}, cardFilter: {}, sort: {}, compare: null, optFilter: { cat: "", deck: "", dec: "" }, lib: { colors: [], arch: "", power: 0, build: "", bracket: "" }, rankBy: "threat" };
const PKG_LABEL = { ramp: "Ramp", compra: "Compra", tutor: "Tutor", remocao: "Remoção", wipe: "Wipe", counter: "Counter", protecao: "Proteção", finalizador: "Finisher", stax: "Stax", motor: "Motor" };
const PKG_SHOW = ["ramp", "compra", "remocao", "wipe", "counter", "protecao", "finalizador", "stax", "tutor"];
const BRACKET_META = (D.brackets && D.brackets.levels) || {};
const BRACKET_SRC = (D.brackets && D.brackets.source) || {};
const ARCH = D.archidekt || null;
const LS_SYNC = "mtgdecklab.archidektSync.v1";
let syncBusy = false;
let lastSyncPayload = null;

/* ---------- utilidades ---------- */
const h = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = n => (Math.round(n * 100) / 100).toLocaleString("pt-BR");
const money = (n, cur = "USD") => n == null || n === "" ? "—" : (cur === "EUR" ? "€" : "$") + Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const deckName = id => D.deckNames[id] || id;
const pipsHtml = cols => `<span class="pips">${(cols.length ? cols : ["C"]).map(c => `<i class="pip ${c}" title="${COLOR_NAME[c] || "Incolor"}"></i>`).join("")}</span>`;
const clsBadge = c => `<span class="cls cls-${CLASS_IDX[c]}">${h(c)}</span>`;
const prioBadge = p => `<span class="prio prio-${h(p)}">${h(p)}</span>`;
const catClass = c => c === "Altamente recomendada" ? "alta" : c === "Interessante" ? "int" : "aj";
const catBadge = c => `<span class="cat cat-${catClass(c)}">${h(c)}</span>`;
const deckChip = id => id ? `<a class="deckchip" href="#/deck/${id}">${pipsHtml(BY_ID[id].colorIdentity)} ${h(deckName(id))}</a>` : `<span class="deckchip">Reserva</span>`;
const cmdOf = d => d.cards.find(c => c.commander) || d.cards[0];
const scryfallSize = (url, size) => url ? url.replace(/\/(small|normal|large|art_crop|png)\//, `/${size}/`) : "";
function cmdArt(d, size, cls) {
  const c = cmdOf(d);
  const src = scryfallSize(c && c.image, size || "art_crop");
  if (!src) return `<span class="cmd-art missing ${cls || ""}" aria-hidden="true"></span>`;
  return `<img class="cmd-art ${cls || ""}" src="${h(src)}" alt="" loading="lazy" decoding="async" width="146" height="204">`;
}
const bracketBadge = (n, label) => {
  const id = String(n);
  const name = label || (BRACKET_META[id] && BRACKET_META[id].name) || (BRACKET_META[+id] && BRACKET_META[+id].name) || "";
  const short = name ? `B${id} · ${name}` : `Bracket ${id}`;
  return `<span class="br br-${id}" title="${h(short)}">${h(short)}</span>`;
};
function flagIcon(ok, yes, no) { return ok ? `<span class="flag-bad">${yes}</span>` : `<span class="flag-ok">${no}</span>`; }
function bracketPanel(d) {
  const ob = d.officialBracket || {};
  const f = ob.flags || {};
  const lim = (ob.official && ob.official.limits) || (BRACKET_META[d.bracket] && BRACKET_META[d.bracket].limits) || {};
  const gcs = d.gameChangerDetails || [];
  const reasons = (ob.reasons || []).map(x => `<li>${h(x)}</li>`).join("") || `<li>${h(d.bracketNote)}</li>`;
  const gcList = gcs.length
    ? `<ul class="list">${gcs.map(g => `<li><b>${h(g.name)}</b> · ${h((g.categories || []).join(", ") || "—")}${g.permanentFastMana ? ' <span class="chip">Permanent Fast Mana</span>' : ""}</li>`).join("")}</ul>`
    : '<p class="muted small">Nenhum Game Changer.</p>';
  const compliance = [
    ["Game Changers", `${f.gameChangers || 0}${lim.gameChangers != null ? " / ≤" + lim.gameChangers : ""}`],
    ["Permanent Fast Mana", `${f.permanentFastMana || 0}${lim.permanentFastMana != null ? " / ≤" + lim.permanentFastMana : ""}`],
    ["Combo 2 cartas", f.twoCardCombos ? "sim" : "não"],
    ["Múltiplos turnos extras", f.multipleExtraTurns ? "sim" : "não"],
    ["MLD", f.massLandDenial ? "sim" : "não"],
    ["Setup estimado", h(d.estimatedSetupTurns || ob.estimatedSetupTurns || ob.setupTurns || "—")],
    ["Expectativa oficial", h(ob.setupTurns || "—") + " turnos"],
    ["Dentro dos limites duros", f.withinHardLimits ? "sim" : "exceções — converse pré-jogo"],
  ];
  return `<div class="panel bracket-panel">
    <div class="row" style="margin-bottom:8px"><h3 style="margin:0">Commander Bracket oficial</h3>${bracketBadge(d.bracket, d.bracketName)}</div>
    <p class="small muted">${h(ob.intent || "")}</p>
    <p>${h(d.bracketNote)}</p>
    <h4>Por que este bracket</h4><ul class="list">${reasons}</ul>
    <h4>Game Changers (${gcs.length})</h4>${gcList}
    <h4>Conformidade</h4>
    <table class="small"><tbody>${compliance.map(([l, v]) => `<tr><td class="muted">${h(l)}</td><td>${h(v)}</td></tr>`).join("")}</tbody></table>
    <p class="small dim" style="margin-top:8px">Fonte: <a href="${h(BRACKET_SRC.url || "https://magic.wizards.com/en/formats/commander")}" target="_blank" rel="noopener">${h(BRACKET_SRC.title || "WotC Commander Brackets")}</a> · ${h(BRACKET_SRC.date || "2026-12-14")}. Bracket ≠ qualidade técnica.</p>
  </div>`;
}
function bracketImpactHtml(r) {
  const bi = r.bracketImpact;
  if (!bi || !Object.keys(bi).length) return "";
  const rows = Object.entries(bi).map(([id, x]) => {
    const ch = x.changed ? `<span class="br-change">B${x.before.bracket} → B${x.after.bracket}</span>` : `<span class="muted">B${x.before.bracket} (=)</span>`;
    return `<div class="small"><b>${h(deckName(id))}:</b> ${ch} · GC ${x.before.gc}→${x.after.gc}${x.after.fastMana ? ` · Fast Mana ${x.after.fastMana}` : ""}</div>`;
  }).join("");
  return `<div class="bracket-impact"><h4>Impacto no Bracket oficial</h4>${rows}</div>`;
}
function mana(cost) {
  if (!cost) return "";
  return cost.split(" // ").map(part => (part.match(/\{[^}]+\}/g) || []).map(t => {
    const s = t.slice(1, -1);
    if (/^[WUBRG]$/.test(s)) return `<span class="ms ${s}">${s}</span>`;
    if (/^[WUBRG]\/[WUBRGP]$/.test(s)) { const [a, b] = s.split("/"); return `<span class="ms" style="background:linear-gradient(135deg,${COLOR[a]} 50%,${COLOR[b] || "#888"} 50%)">${s}</span>`; }
    return `<span class="ms">${h(s)}</span>`;
  }).join("")).join(" // ");
}
function loadDecisions() { try { return JSON.parse(localStorage.getItem(LS_KEY)) || {}; } catch (e) { return {}; } }
let DEC = loadDecisions();
function setDecision(id, v) {
  if (DEC[id] === v) delete DEC[id]; else DEC[id] = v;
  try { localStorage.setItem(LS_KEY, JSON.stringify(DEC)); } catch (e) { /* armazenamento indisponível */ }
}
function decisionWidget(id) {
  return `<div class="decide" data-rec="${id}">${Object.entries(DECISION_LABEL).map(([k, l]) =>
    `<button data-decide="${k}" class="${k}${DEC[id] === k ? " on" : ""}" aria-pressed="${DEC[id] === k}">${l}</button>`).join("")}</div>`;
}
const findEntry = name => { for (const d of DECKS) { const e = d.cards.find(c => c.name === name); if (e) return { deck: d, entry: e }; } return null; };

/* ---------- estatísticas (mesma lógica do build) ---------- */
function pipCount(cost) {
  const out = {};
  for (const c of "WUBRG") {
    const re = new RegExp(`\\{(${c}|${c}/[A-Z]|[A-Z]/${c})\\}`, "g");
    out[c] = (cost.match(re) || []).length;
  }
  return out;
}
function stats(cards) {
  const s = { total: 0, lands: 0, nonland: 0, mv: 0, curve: Array(8).fill(0), types: {}, roles: {}, pips: {} };
  for (const e of cards) {
    const q = e.qty; s.total += q;
    s.types[e.type] = (s.types[e.type] || 0) + q;
    for (const r of e.roles) s.roles[r] = (s.roles[r] || 0) + q;
    if (e.type === "Terreno") { s.lands += q; continue; }
    s.nonland += q; s.mv += e.cmc * q; s.curve[Math.min(Math.floor(e.cmc), 7)] += q;
    const p = pipCount(e.manaCost || "");
    for (const c in p) if (p[c]) s.pips[c] = (s.pips[c] || 0) + p[c] * q;
  }
  s.avgMv = s.nonland ? s.mv / s.nonland : 0;
  return s;
}

/* ---------- gráficos SVG próprios ---------- */
function barChart(values, labels, opts = {}) {
  const W = 360, H = 170, pad = 24, max = Math.max(1, ...values, ...(opts.compare || [])), bw = (W - pad * 2) / values.length;
  let out = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${h(opts.label || "Gráfico")}">`;
  values.forEach((v, i) => {
    const x = pad + i * bw, hh = (H - 44) * v / max;
    if (opts.compare) {
      const c = opts.compare[i], ch = (H - 44) * c / max;
      out += `<rect x="${x + bw * .12}" y="${H - 24 - ch}" width="${bw * .36}" height="${ch}" rx="3" fill="#5b6275"><title>Original: ${c}</title></rect>`;
      out += `<rect x="${x + bw * .52}" y="${H - 24 - hh}" width="${bw * .36}" height="${hh}" rx="3" fill="${opts.color || "#d8b25a"}"><title>Final: ${v}</title></rect>`;
      out += `<text x="${x + bw / 2}" y="${H - 28 - Math.max(hh, ch)}" text-anchor="middle">${c === v ? v : c + "→" + v}</text>`;
    } else {
      out += `<rect x="${x + bw * .15}" y="${H - 24 - hh}" width="${bw * .7}" height="${hh}" rx="4" fill="${opts.color || "#d8b25a"}"><title>${h(labels[i])}: ${v}</title></rect>`;
      out += `<text x="${x + bw / 2}" y="${H - 28 - hh}" text-anchor="middle">${v}</text>`;
    }
    out += `<text x="${x + bw / 2}" y="${H - 8}" text-anchor="middle">${h(labels[i])}</text>`;
  });
  return out + "</svg>";
}
function donut(map, colors) {
  const entries = Object.entries(map).filter(([, v]) => v > 0), tot = entries.reduce((a, [, v]) => a + v, 0) || 1;
  const R = 60, r = 36, cx = 80, cy = 80; let a0 = -Math.PI / 2, out = `<svg class="chart" viewBox="0 0 160 160" style="max-width:180px" role="img" aria-label="Distribuição">`;
  if (entries.length === 1) out += `<circle cx="${cx}" cy="${cy}" r="${(R + r) / 2}" fill="none" stroke="${colors[entries[0][0]]}" stroke-width="${R - r}"/>`;
  else for (const [k, v] of entries) {
    const a1 = a0 + 2 * Math.PI * v / tot, big = a1 - a0 > Math.PI ? 1 : 0;
    const p = (ang, rad) => `${cx + rad * Math.cos(ang)},${cy + rad * Math.sin(ang)}`;
    out += `<path d="M${p(a0, R)} A${R},${R} 0 ${big} 1 ${p(a1, R)} L${p(a1, r)} A${r},${r} 0 ${big} 0 ${p(a0, r)}Z" fill="${colors[k] || "#888"}"><title>${h(k)}: ${v}</title></path>`;
    a0 = a1;
  }
  out += `<text x="${cx}" y="${cy + 4}" text-anchor="middle" style="font-size:14px;fill:#e7e9ee">${tot}</text></svg>`;
  const legend = `<div class="legend">${entries.map(([k, v]) => `<span><i style="background:${colors[k]}"></i>${h(COLOR_NAME[k] || k)}: ${v} (${Math.round(100 * v / tot)}%)</span>`).join("")}</div>`;
  return `<div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">${out}${legend}</div>`;
}
function hbars(rows, color) {
  const max = Math.max(1, ...rows.map(r => r[1]));
  return `<div class="grid" style="gap:7px">${rows.map(([l, v]) => `<div style="display:grid;grid-template-columns:150px 1fr 34px;gap:8px;align-items:center"><span class="small muted">${h(l)}</span><div class="bar"><i style="width:${100 * v / max}%;${color ? "background:" + color : ""}"></i></div><span class="small num">${v}</span></div>`).join("")}</div>`;
}
function radar(series, keys, size = 320) {
  const c = size / 2, R = size / 2 - 52, n = keys.length;
  const pt = (i, v) => { const a = -Math.PI / 2 + 2 * Math.PI * i / n; return [c + R * v / 10 * Math.cos(a), c + R * v / 10 * Math.sin(a)]; };
  let out = `<svg class="chart" viewBox="-60 0 ${size + 120} ${size}" style="max-width:${size + 160}px;margin:auto" role="img" aria-label="Radar de notas">`;
  for (const lv of [2, 4, 6, 8, 10]) out += `<polygon points="${keys.map((_, i) => pt(i, lv).join(",")).join(" ")}" fill="none" stroke="#2a2f40"/>`;
  keys.forEach((k, i) => {
    const [x, y] = pt(i, 10), [lx, ly] = pt(i, 12.1);
    out += `<line x1="${c}" y1="${c}" x2="${x}" y2="${y}" stroke="#2a2f40"/><text x="${lx}" y="${ly + 4}" text-anchor="middle">${h(SCORE_LABEL[k])}</text>`;
  });
  series.forEach(s => {
    out += `<polygon points="${keys.map((k, i) => pt(i, s.values[k]).join(",")).join(" ")}" fill="${s.color}" fill-opacity=".14" stroke="${s.color}" stroke-width="2"><title>${h(s.name)}</title></polygon>`;
  });
  return out + "</svg>";
}

/* ---------- configuração final ---------- */
function appliedRecs(mode) {
  return RECS.filter(r => mode === "proposta" ? r.inProposal : DEC[r.id] === "sim");
}
function computeFinal(mode) {
  const applied = appliedRecs(mode), res = {};
  for (const d of DECKS) {
    const m = new Map(d.cards.map(e => [e.name, { ...e, from: null }]));
    const added = [], removed = [];
    for (const r of applied) {
      const op = r.ops[d.id]; if (!op) continue;
      for (const [n, q] of op.remove) {
        const e = m.get(n);
        if (e) { e.qty -= q; removed.push({ name: n, qty: q, rec: r.id, entry: e }); if (e.qty <= 0) m.delete(n); }
        else removed.push({ name: n, qty: q, rec: r.id, missing: true });
      }
      for (const [n, q] of op.add) {
        const src = r.origin !== d.id ? r.origin : r.dest;
        const ex = m.get(n);
        if (ex) ex.qty += q;
        else { const f = (BY_ID[src] && BY_ID[src].cards.find(c => c.name === n)) || (findEntry(n) || {}).entry; m.set(n, { ...f, qty: q, from: src, rec: "Manter", alt: null }); }
        added.push({ name: n, qty: q, rec: r.id, from: BASICS.has(n) ? null : src });
      }
    }
    const cards = [...m.values()];
    res[d.id] = { cards, added, removed, stats: stats(cards) };
  }
  const warnings = [];
  for (const r of applied) for (const dep of r.dependsOn) if (!applied.includes(REC_BY_ID[dep]))
    warnings.push(`${r.id} depende de ${dep}, que não está aplicada.`);
  const orig = {}, fin = {};
  for (const d of DECKS) for (const e of d.cards) orig[e.name] = (orig[e.name] || 0) + e.qty;
  for (const id in res) for (const e of res[id].cards) fin[e.name] = (fin[e.name] || 0) + e.qty;
  const dupes = Object.keys(fin).filter(n => !BASICS.has(n) && fin[n] > (orig[n] || 0));
  const pending = applied.filter(r => r.pending);
  return { res, applied, warnings, dupes, pending };
}

/* ---------- KPIs ---------- */
function best(key) {
  const max = Math.max(...DECKS.map(key));
  return DECKS.filter(d => key(d) === max);
}
function namesOf(arr) { return arr.map(d => deckName(d.id)).join(" · "); }
function meter(v, color) {
  return `<div class="meter"><div class="bar"><i style="width:${Math.min(100, v * 10)}%;${color ? "background:" + color : ""}"></i></div><b class="num">${fmt(v)}</b></div>`;
}
function pkgDots(d) {
  return PKG_SHOW.map(k => {
    const v = (d.packages && d.packages[k]) || 0;
    const lvl = v >= 18 ? "hi" : v >= 10 ? "mid" : v > 0 ? "lo" : "zero";
    return `<span class="pkgdot ${lvl}" title="${PKG_LABEL[k]}: ${v}% das mágicas">${PKG_LABEL[k].slice(0, 3)}</span>`;
  }).join("");
}
function rankRows(mode) {
  const key = { threat: d => d.threat, power: d => d.power, overall: d => d.overall, salt: d => d.salt, velocidade: d => d.scores.velocidade, vitoria: d => d.scores.vitoria, bracket: d => +d.bracket, cost: d => (d.costs && d.costs.totalUsd) || 0 }[mode] || (d => d.threat);
  return [...DECKS].sort((a, b) => key(b) - key(a) || b.power - a.power);
}
function costSection(collection) {
  const cc = collection || D.collectionCosts || {};
  const ranked = rankRows("cost");
  const max = ranked[0] && ranked[0].costs ? ranked[0].costs.totalUsd : 1;
  return `<section class="dash-section">
    <div class="dash-section-head">
      <h2>Custos da coleção</h2>
      <p>Preços Scryfall USD/EUR (edição do cache)· snapshot ${h(cc.asOf || D.generated)}. Não inclui frete, impostos nem foil.</p>
    </div>
    <div class="cost-kpis">
      <div><div class="l">Total (9 decks)</div><div class="v">${money(cc.totalUsd)}</div><div class="s">${money(cc.totalEur, "EUR")} · média ${money(cc.avgDeckUsd)}/deck</div></div>
      <div><div class="l">Com preço</div><div class="v">${fmt(cc.priced || 0)}</div><div class="s">${fmt(cc.unpriced || 0)} sem cotação USD/EUR</div></div>
      <div><div class="l">Mais caro</div><div class="v small-v">${cc.mostExpensive && cc.mostExpensive[0] ? h(deckName(cc.mostExpensive[0].id)) : "—"}</div><div class="s">${cc.mostExpensive && cc.mostExpensive[0] ? money(cc.mostExpensive[0].totalUsd) : ""}</div></div>
      <div><div class="l">Mais barato</div><div class="v small-v">${cc.cheapest && cc.cheapest[0] ? h(deckName(cc.cheapest[0].id)) : "—"}</div><div class="s">${cc.cheapest && cc.cheapest[0] ? money(cc.cheapest[0].totalUsd) : ""}</div></div>
    </div>
    <div class="cost-bars">${ranked.map(d => `
      <a class="cost-bar-row" href="#/deck/${d.id}">
        <span class="cost-bar-label">${pipsHtml(d.colorIdentity)} ${h(deckName(d.id))}</span>
        <span class="cost-bar-track"><i style="width:${max ? Math.max(3, 100 * d.costs.totalUsd / max) : 0}%"></i></span>
        <span class="cost-bar-val">${money(d.costs.totalUsd)}</span>
      </a>`).join("")}</div>
  </section>`;
}

function playRows() {
  const byThreat = rankRows("threat");
  const control = [...DECKS].sort((a, b) => b.scores.interacao - a.scores.interacao)[0];
  const fun = [...DECKS].sort((a, b) => b.scores.originalidade - a.scores.originalidade)[0];
  const casual = [...DECKS].filter(d => d.bracket === "2").sort((a, b) => a.salt - b.salt)[0];
  const spicy = [...DECKS].sort((a, b) => b.salt - a.salt)[0];
  return [
    ["Quer fechar o jogo", byThreat[0], `Ameaça ${fmt(byThreat[0].threat)} · ${byThreat[0].headline}`],
    ["Mesa interativa", control, `Interação ${control.scores.interacao}/10`],
    ["Casual / Battlecruiser", casual, `Sal ${fmt(casual.salt)} · ${casual.bracketLabel || "B" + casual.bracket}`],
    ["Experiência única", fun, `Originalidade ${fun.scores.originalidade}/10`],
    ["Sal / High-Power", spicy, `${spicy.bracketLabel || "B" + spicy.bracket} · ${spicy.gameChangers.length} GC · ${spicy.infiniteCount}∞`],
  ];
}

function packageMatrix() {
  return `<div style="overflow:auto">
    <table class="matrix"><thead><tr><th>Deck</th>${PKG_SHOW.map(k => `<th class="num">${PKG_LABEL[k]}</th>`).join("")}<th class="num">MV</th><th class="num">Terr.</th></tr></thead><tbody>
    ${rankRows("threat").map(d => `<tr class="click" data-go="#/deck/${d.id}"><td>${pipsHtml(d.colorIdentity)} <b>${h(deckName(d.id))}</b></td>
      ${PKG_SHOW.map(k => { const v = d.packages[k] || 0; return `<td class="num ${v >= 18 ? "hot" : v >= 10 ? "warm" : ""}">${v || "·"}</td>`; }).join("")}
      <td class="num">${fmt(d.stats.avgMv)}</td><td class="num">${d.stats.lands}</td></tr>`).join("")}
    </tbody></table></div>`;
}

/* ---------- Archidekt sync ---------- */
function toast(msg, kind) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.hidden = false;
  el.className = "toast show" + (kind ? " " + kind : "");
  el.textContent = msg;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { el.hidden = true; el.classList.remove("show"); }, 4200);
}
function archEntry(deckId) {
  return (ARCH && ARCH.decks || []).find(d => d.id === deckId) || null;
}
function currentsPayload(ids) {
  const out = {};
  (ids || DECKS.map(d => d.id)).forEach(id => {
    const d = BY_ID[id];
    if (d) out[id] = d.cards.map(c => ({ name: c.name, qty: c.qty }));
  });
  return out;
}
function downloadTxt(filename, lines) {
  const blob = new Blob([lines.join("\n") + "\n"], { type: "text/plain" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function syncResultHtml(data) {
  const rows = (data.results || []).map(r => {
    const d = r.diff || {};
    const status = d.changed
      ? `<span class="prio prio-Média">+${(d.added || []).length} / −${(d.removed || []).length} / qty ${(d.qtyChanged || []).length}</span>`
      : `<span class="prio" style="background:#163222;color:#7fdcaa">igual</span>`;
    const bits = [];
    (d.added || []).slice(0, 6).forEach(c => bits.push(`<li class="tag-add">+ ${c.qty} ${h(c.name)}</li>`));
    (d.removed || []).slice(0, 6).forEach(c => bits.push(`<li class="tag-rem">− ${c.qty} ${h(c.name)}</li>`));
    (d.qtyChanged || []).slice(0, 4).forEach(c => bits.push(`<li class="muted">${h(c.name)}: ${c.from}→${c.to}</li>`));
    const more = (d.added || []).length + (d.removed || []).length + (d.qtyChanged || []).length - bits.length;
    return `<div class="sync-row">
      <div class="sync-row-head">
        <b>${h(deckName(r.id))}</b> ${status}
        <span class="muted small">${r.currentTotal || "?"} → <b>${r.total}</b> cartas · Archidekt #${r.archidektId}</span>
      </div>
      ${bits.length ? `<ul class="list sync-diff">${bits.join("")}${more > 0 ? `<li class="muted">+${more} outras…</li>` : ""}</ul>` : `<p class="muted small">Sem diferenças em relação à auditoria atual.</p>`}
      <div class="sync-row-actions">
        <button class="btn" data-sync-dl="${h(r.id)}">Baixar .txt</button>
        <a class="btn" href="https://archidekt.com/decks/${r.archidektId}" target="_blank" rel="noopener">Abrir no Archidekt</a>
      </div>
    </div>`;
  }).join("");
  const persistNote = data.persisted
    ? (data.persisted.ok
      ? `<div class="alert ok">Listas gravadas no GitHub (${h(data.persisted.repo)}). Faça redeploy / aguarde o deploy automático para atualizar a auditoria completa.</div>`
      : `<div class="alert warn">Não foi possível gravar no GitHub: ${h(data.persisted.error)}</div>`)
    : (data.canPersist
      ? `<p class="small muted">Para gravar os .txt no repositório, use <b>Salvar no GitHub</b>.</p>`
      : `<p class="small muted">Para persistir no repo a partir do app, configure a env <code>GITHUB_TOKEN</code> na Vercel. Enquanto isso, baixe os .txt ou rode <code>python3 scripts/sync_archidekt.py --rebuild</code> localmente.</p>`);
  return `<div class="sync-modal">
    <h2>Sync Archidekt</h2>
    <p class="muted small">@${h(data.username || (ARCH && ARCH.username) || "—")} · ${h(data.syncedAt || "")}${data.folderUrl ? ` · <a href="${h(data.folderUrl)}" target="_blank" rel="noopener">pasta</a>` : ""}</p>
    ${persistNote}
    <div class="sync-list">${rows}</div>
    <div class="decide" style="margin-top:14px">
      ${data.canPersist && !(data.persisted && data.persisted.ok) ? `<button class="btn primary" data-sync-persist>Salvar no GitHub</button>` : ""}
      <button class="btn" data-close>Fechar</button>
    </div>
  </div>`;
}
function showSyncModal(data) {
  lastSyncPayload = data;
  try { localStorage.setItem(LS_SYNC, JSON.stringify({ at: data.syncedAt, results: data.results })); } catch (e) { /* ignore */ }
  document.getElementById("modal-body").innerHTML = syncResultHtml(data);
  document.getElementById("modal").hidden = false;
}
async function runArchidektSync({ deckId = null, all = false, persist = false } = {}) {
  if (syncBusy) { toast("Sync já em andamento…", "warn"); return; }
  if (!ARCH || !(ARCH.decks || []).length) {
    toast("Config Archidekt ausente no build.", "bad");
    return;
  }
  syncBusy = true;
  document.querySelectorAll("[data-sync-all],[data-sync-deck]").forEach(b => b.classList.add("syncing"));
  toast(all ? "Sincronizando todos os decks…" : `Sincronizando ${deckName(deckId)}…`);
  const ids = all ? DECKS.map(d => d.id) : [deckId];
  try {
    const res = await fetch("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: !!all, deck: deckId || undefined, persist: !!persist, currents: currentsPayload(ids) }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
    const changed = (data.results || []).filter(r => r.diff && r.diff.changed).length;
    toast(changed ? `${changed} deck(s) com diferenças` : "Tudo igual ao Archidekt", changed ? "warn" : "ok");
    showSyncModal(data);
  } catch (e) {
    toast("Falha no sync: " + (e.message || e), "bad");
  } finally {
    syncBusy = false;
    document.querySelectorAll("[data-sync-all],[data-sync-deck]").forEach(b => b.classList.remove("syncing"));
  }
}

/* ---------- páginas ---------- */
function pageDashboard() {
  if (!state.rankBy) state.rankBy = "threat";
  const ranked = rankRows(state.rankBy);
  const total = DECKS.reduce((a, d) => a + d.stats.total, 0);
  const gcs = DECKS.reduce((a, d) => a + d.gameChangers.length, 0);
  const inf = DECKS.reduce((a, d) => a + d.infiniteCount, 0);
  const legal = DECKS.filter(d => d.stats.total === 100).length;
  const counts = { sim: 0, nao: 0, avaliar: 0 };
  RECS.forEach(r => { if (DEC[r.id]) counts[DEC[r.id]]++; });
  const decided = counts.sim + counts.nao + counts.avaliar;
  const undecided = RECS.length - decided;
  const top = RECS.filter(r => r.priority === "Alta" && r.inProposal);
  const modes = [["threat", "Ameaça"], ["cost", "Custo"], ["bracket", "Bracket"], ["overall", "Construção"], ["vitoria", "Finisher"], ["salt", "Sal"]];
  const metric = d => ({ threat: d.threat, power: d.power, overall: d.overall, salt: d.salt, velocidade: d.scores.velocidade, vitoria: d.scores.vitoria, bracket: +d.bracket, cost: (d.costs && d.costs.totalUsd) || 0 }[state.rankBy]);
  const byBracket = [5, 4, 3, 2, 1].map(n => {
    const meta = BRACKET_META[n] || BRACKET_META[String(n)] || {};
    return { n, name: meta.name || ("Bracket " + n), decks: DECKS.filter(d => +d.bracket === n) };
  }).filter(x => x.decks.length);
  const progressPct = RECS.length ? Math.round(100 * decided / RECS.length) : 0;

  const featured = rankRows("threat");
  return `<div class="dash">
    <header class="dash-hero dash-hero-split">
      <div class="dash-hero-copy">
        <div class="eyebrow">Auditoria Commander · ${h(D.generated)}</div>
        <h1>MTG Deck Lab</h1>
        <p class="lede">Nove listas, uma cópia física por deck, só cartas que você já tem. Classificação oficial por Commander Brackets — construção técnica à parte.</p>
        <div class="dash-hero-meta">
          <span><b>${DECKS.length}</b> decks</span>
          <span><b>${total}</b> cartas</span>
          <span><b>${legal}</b> legais (100)</span>
          <span><b>${gcs}</b> Game Changers</span>
          <span><b>${inf}</b> infinitos</span>
          <span><b>${money((D.collectionCosts || {}).totalUsd)}</b> coleção</span>
          <span>WotC ${h(BRACKET_SRC.date || "14/12/2026")}</span>
        </div>
        <div class="dash-hero-actions">
          <a class="btn primary" href="#/otimizacao">Abrir otimização</a>
          <button type="button" class="btn" data-sync-all title="Buscar listas atuais no Archidekt">↻ Sync Archidekt</button>
          <a class="btn" href="#/biblioteca">Biblioteca</a>
          <div class="dash-progress" title="${decided} de ${RECS.length} recomendações com decisão">
            <span>Decisões</span>
            <span class="track"><i style="width:${progressPct}%"></i></span>
            <span>${decided}/${RECS.length}</span>
          </div>
        </div>
        ${ARCH ? `<p class="small muted" style="margin:10px 0 0">Fonte das listas: <a href="${h(ARCH.folderUrl || "https://archidekt.com/u/" + ARCH.username)}" target="_blank" rel="noopener">Archidekt @${h(ARCH.username)}</a></p>` : ""}
      </div>
      <div class="dash-hero-art" aria-label="Comandantes da coleção">
        ${featured.map((d, i) => `
          <a class="hero-cmd" href="#/deck/${d.id}" style="--i:${i}" title="${h(d.commander)}">
            ${cmdArt(d, "normal", "hero-cmd-img")}
            <span class="hero-cmd-cap">${h(deckName(d.id))}</span>
          </a>`).join("")}
      </div>
    </header>

    ${costSection()}

    <section class="dash-section">
      <div class="dash-section-head">
        <h2>Brackets da coleção</h2>
        <p>Experiência de mesa esperada — não é nota de qualidade. Clique no deck para abrir.</p>
      </div>
      <div class="bracket-lanes">${byBracket.map(({ n, name, decks }) => `
        <div class="bracket-lane">
          <div class="lane-label"><span class="lane-num">${n}</span><span class="lane-name">${h(name)}</span></div>
          <div class="lane-decks">${decks.map(d => `
            <a class="lane-deck has-art" href="#/deck/${d.id}">
              ${cmdArt(d, "art_crop", "lane-thumb")}
              <span class="lane-deck-text">
                <span class="lane-deck-name">${pipsHtml(d.colorIdentity)} ${h(deckName(d.id))}</span>
                <span class="sub">${h(d.commander.split(",")[0])} · ${money(d.costs && d.costs.totalUsd)} · ${d.gameChangers.length ? d.gameChangers.length + " GC" : "0 GC"}${d.infiniteCount ? " · " + d.infiniteCount + "∞" : ""}</span>
              </span>
            </a>`).join("")}</div>
        </div>`).join("")}</div>
    </section>

    <section class="dash-section">
      <div class="dash-split">
        <div>
          <div class="dash-section-head">
            <h2>Ranking</h2>
            <div class="seg" role="group">${modes.map(([k, l]) => `<button data-rank="${k}" class="${state.rankBy === k ? "on" : ""}">${l}</button>`).join("")}</div>
          </div>
          <table class="rank-table"><thead><tr><th>#</th><th>Deck</th><th>Como vence</th><th>Bracket</th><th class="num">USD</th><th>Métrica</th></tr></thead><tbody>
          ${ranked.map((d, i) => `<tr class="click" data-go="#/deck/${d.id}">
            <td>${i + 1}</td>
            <td class="deck-cell">
              <span class="rank-cmd">${cmdArt(d, "art_crop", "rank-thumb")}</span>
              <span><b>${h(deckName(d.id))}</b><span class="dim small" style="display:block">${h(d.commander)}</span></span>
            </td>
            <td class="win-cell">${h(d.headline)}</td>
            <td>${bracketBadge(d.bracket, d.bracketName)}</td>
            <td class="num small">${money(d.costs && d.costs.totalUsd)}</td>
            <td style="min-width:110px">${state.rankBy === "bracket" ? "—" : state.rankBy === "cost" ? money(d.costs.totalUsd) : meter(metric(d))}</td>
          </tr>`).join("")}
          </tbody></table>
        </div>
        <div class="dec-block">
          <div class="dash-section-head"><h2>Decisões</h2></div>
          <div class="dec-nums">
            <span class="ok"><b>${counts.sim}</b><span class="lab">Implementar</span></span>
            <span class="no"><b>${counts.nao}</b><span class="lab">Não</span></span>
            <span class="maybe"><b>${counts.avaliar}</b><span class="lab">Avaliar</span></span>
            <span class="wait"><b>${undecided}</b><span class="lab">Pendentes</span></span>
          </div>
          <h4>Prioridade alta</h4>
          <ul class="alta-list">${top.slice(0, 5).map(r => `<li><a href="#/otimizacao/${r.id}">${h(r.id)}</a> — ${h(r.title)}</li>`).join("")}
            ${top.length > 5 ? `<li class="muted">+${top.length - 5} na Central</li>` : ""}</ul>
          <p style="margin-top:14px"><a class="btn" href="#/otimizacao">Ver todas</a></p>
        </div>
      </div>
    </section>

    <section class="dash-section">
      <div class="dash-section-head">
        <h2>O que jogar</h2>
        <p>Sugestão rápida conforme o clima da mesa — não substitui o feeling.</p>
      </div>
      <div class="play-list">${playRows().map(([when, deck, why]) => `
        <div class="play-row" data-go="#/deck/${deck.id}">
          <div class="when">${h(when)}</div>
          <div class="play-deck">${cmdArt(deck, "art_crop", "play-thumb")} ${pipsHtml(deck.colorIdentity)} <b>${h(deckName(deck.id))}</b></div>
          <div class="why">${h(why)}</div>
        </div>`).join("")}</div>
    </section>

    <section class="dash-section">
      <div class="dash-section-head">
        <h2>Pacotes</h2>
        <p>Densidade de funções nas mágicas — finisher/stax altos = mais pressão; counter/remoção = mais controle.</p>
      </div>
      ${packageMatrix()}
    </section>

    <p class="dash-footnote">${h(D.global.scoreNote)}</p>
  </div>`;
}

function deckCard(d) {
  const stripe = d.colorIdentity.map(c => COLOR[c]);
  return `<div class="panel deck-card has-cover" data-go="#/deck/${d.id}" tabindex="0" role="link">
    <div class="deck-cover">${cmdArt(d, "art_crop", "deck-cover-img")}<div class="stripe" style="background:linear-gradient(90deg,${stripe.length > 1 ? stripe.join(",") : stripe[0] + "," + stripe[0]})"></div></div>
    <div class="deck-card-body">
      <div class="row"><h3 style="margin:0">${h(d.name)}</h3>${pipsHtml(d.colorIdentity)}</div>
      <div class="muted small">${h(d.commander)}</div>
      <div class="small" style="margin:4px 0 8px">${h(d.headline)}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap"><span class="chip">${h(d.archetype)}</span>${bracketBadge(d.bracket, d.bracketName)}
        ${d.infiniteCount ? `<span class="chip">${d.infiniteCount}∞</span>` : ""} ${d.gameChangers.length ? `<span class="chip">${d.gameChangers.length} GC</span>` : ""}</div>
      <div class="row small" style="margin-top:10px"><span class="muted">${money(d.costs && d.costs.totalUsd)} · Ameaça ${fmt(d.threat)} · Construção ${fmt(d.overall)}</span>
        ${d.stats.total !== 100 ? `<span class="prio prio-Alta">${d.stats.total}</span>` : `<span class="prio" style="background:#163222;color:#7fdcaa">100 ✓</span>`}</div>
    </div>
  </div>`;
}
function pageLibrary() {
  const f = state.lib, archs = [...new Set(DECKS.map(d => d.archetype))], builds = [...new Set(DECKS.map(d => d.build))];
  const list = DECKS.filter(d => f.colors.every(c => d.colorIdentity.includes(c)) && (!f.arch || d.archetype === f.arch) && d.power >= f.power && (!f.build || d.build === f.build) && (!f.bracket || d.bracket === f.bracket));
  return `<div class="page-head"><div><h1>Biblioteca de decks</h1><p class="muted">Filtre por Bracket oficial, cores, arquétipo e construção.</p></div></div>
    <div class="filters panel tight">
      <span class="muted">Cores (contém):</span>${"WUBRG".split("").map(c => `<button class="btn${f.colors.includes(c) ? " on" : ""}" data-libcolor="${c}" aria-pressed="${f.colors.includes(c)}">${pipsHtml([c])} ${COLOR_NAME[c]}</button>`).join("")}
      <label>Bracket <select data-lib="bracket"><option value="">Todos</option>${[1, 2, 3, 4, 5].map(n => {
        const meta = BRACKET_META[n] || BRACKET_META[String(n)] || {};
        const count = DECKS.filter(d => +d.bracket === n).length;
        return `<option value="${n}"${String(n) === String(f.bracket) ? " selected" : ""}>B${n} ${meta.name || ""}${count ? ` (${count})` : ""}</option>`;
      }).join("")}</select></label>
      <label>Arquétipo <select data-lib="arch"><option value="">Todos</option>${archs.map(a => `<option${a === f.arch ? " selected" : ""}>${h(a)}</option>`).join("")}</select></label>
      <label>Poder ≥ <select data-lib="power">${[0, 5, 6, 7].map(p => `<option value="${p}"${p === f.power ? " selected" : ""}>${p || "qualquer"}</option>`).join("")}</select></label>
      <label>Construção <select data-lib="build"><option value="">Todas</option>${builds.map(b => `<option${b === f.build ? " selected" : ""}>${h(b)}</option>`).join("")}</select></label>
      <button class="btn" data-libreset>Limpar filtros</button>
    </div>
    ${list.length ? `<div class="grid g3">${list.map(deckCard).join("")}</div>` : `<div class="panel empty">Nenhum deck corresponde aos filtros.</div>`}`;
}

function cardImg(e, cls) {
  const fb = `<div class="noimg ${cls || ""}"><b>${h(e.name)}</b><span>${mana(e.manaCost)}</span><span class="muted">${h(e.typeLine)}</span><span>${h(e.oracle)}</span><span class="dim small">Imagem indisponível (offline ou Scryfall fora do ar).</span></div>`;
  if (!e.image) return fb;
  return `<img src="${h(e.image)}" alt="${h(e.name)}" loading="lazy" data-fallback="${h(fb)}">`;
}

const DECK_TABS = [["visao", "Visão geral"], ["estrutura", "Estrutura"], ["cartas", "Cartas"], ["combos", "Combos"], ["problemas", "Problemas"], ["recs", "Recomendações"]];
function pageDeck(id, tab) {
  const d = BY_ID[id]; if (!d) return `<div class="panel empty">Deck não encontrado.</div>`;
  tab = tab || state.deckTab[id] || "visao"; state.deckTab[id] = tab;
  const cmd = d.cards.find(c => c.commander) || d.cards[0];
  const body = { visao: deckOverview, estrutura: deckStructure, cartas: deckCards, combos: deckCombos, problemas: deckProblems, recs: deckRecs }[tab](d);
  return `<div class="hero">
      <div data-card="${h(cmd.name)}" data-deck="${d.id}" style="cursor:pointer">${cardImg(cmd)}</div>
      <div><div class="muted small"><a href="#/biblioteca">Biblioteca</a> / ${h(d.name)}</div>
        <h1>${h(d.name)} ${pipsHtml(d.colorIdentity)}</h1>
        <div class="muted">${h(d.commander)} · ${h(d.archetypeDetail)}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin:10px 0">
          ${bracketBadge(d.bracket, d.bracketName)}
          <span class="chip">${money(d.costs && d.costs.totalUsd)}</span>
          <span class="chip">Ameaça ${fmt(d.threat)}/10</span>
          <span class="chip">Construção ${fmt(d.overall)}/10</span>
          <span class="chip">Poder ${fmt(d.power)}/10</span>
          <span class="chip">Sal ${fmt(d.salt)}/10</span>
          ${d.infiniteCount ? `<span class="chip">${d.infiniteCount} infinito(s)</span>` : ""}
          <span class="chip">${d.gameChangers.length} GC</span>
          <span class="chip">${h(d.build)}</span>
        </div>
        <p class="small"><b>Como vence:</b> ${h((d.strategy.wincons || []).join(" · "))}</p>
        <p>${h(d.summary)}</p>
        <p class="small muted"><b>Veredito:</b> ${h(d.verdict)}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
          ${archEntry(d.id) ? `<button type="button" class="btn" data-sync-deck="${d.id}">↻ Sync este deck</button>
          <a class="btn" href="https://archidekt.com/decks/${archEntry(d.id).archidektId}" target="_blank" rel="noopener">Archidekt</a>` : `<span class="chip">Sem mapeamento Archidekt</span>`}
        </div>
      </div></div>
    <div class="tabs" role="tablist">${DECK_TABS.map(([k, l]) => `<button role="tab" class="${k === tab ? "on" : ""}" data-go="#/deck/${id}/${k}">${l}</button>`).join("")}</div>
    ${body}`;
}
function deckCostPanel(d) {
  const c = d.costs || {};
  const top = c.top || [];
  const buckets = c.buckets || {};
  const costRank = rankRows("cost").findIndex(x => x.id === d.id) + 1;
  return `<div class="panel">
    <h3>Custo do deck</h3>
    <div class="grid g2" style="gap:10px">
      <div class="statbox"><div class="l">Total USD</div><div class="v">${money(c.totalUsd)}</div><div class="s">#${costRank} na coleção</div></div>
      <div class="statbox"><div class="l">Total EUR</div><div class="v">${money(c.totalEur, "EUR")}</div><div class="s">média ${money(c.avgUsd)}/carta cotada</div></div>
    </div>
    <p class="small muted" style="margin-top:8px">${fmt(c.priced || 0)} com preço · ${fmt(c.unpriced || 0)} sem cotação · top 5 = ${fmt(c.top5SharePct || 0)}% do valor</p>
    <h4>Faixas (USD por carta)</h4>
    ${hbars([["< $1", buckets["0-1"] || 0], ["$1–5", buckets["1-5"] || 0], ["$5–15", buckets["5-15"] || 0], ["$15–40", buckets["15-40"] || 0], ["$40+", buckets["40+"] || 0], ["Sem preço", buckets.sem_preco || 0]])}
    <h4 style="margin-top:12px">Cartas mais caras</h4>
    <table class="small"><thead><tr><th>Carta</th><th class="num">USD</th><th class="num">Linha</th></tr></thead><tbody>
      ${top.slice(0, 10).map(t => `<tr class="click" data-card="${h(t.name)}" data-deck="${d.id}"><td>${h(t.name)}${t.gameChanger ? ' <span class="chip">GC</span>' : ""}</td><td class="num">${money(t.priceUsd)}</td><td class="num">${money(t.lineUsd)}</td></tr>`).join("")}
    </tbody></table>
    <p class="small dim" style="margin-top:8px">${h(c.source || "Scryfall")}</p>
  </div>`;
}
function deckOverview(d) {
  const s = d.strategy;
  const threatRank = rankRows("threat").findIndex(x => x.id === d.id) + 1;
  const buildRank = rankRows("overall").findIndex(x => x.id === d.id) + 1;
  return `<div class="grid g2">
    <div class="panel">
      <h3>Números que importam na mesa</h3>
      <div class="grid g2" style="gap:10px">
        <div class="statbox"><div class="l">Ameaça</div><div class="v">${fmt(d.threat)}</div><div class="s">#${threatRank} na coleção</div></div>
        <div class="statbox"><div class="l">Poder</div><div class="v">${fmt(d.power)}</div><div class="s">estimativa de mesa</div></div>
        <div class="statbox"><div class="l">Construção</div><div class="v">${fmt(d.overall)}</div><div class="s">#${buildRank} na média dos 8</div></div>
        <div class="statbox"><div class="l">Sal</div><div class="v">${fmt(d.salt)}</div><div class="s">GC + infinitos + stax</div></div>
      </div>
      <div class="sep"></div>
      <h4>Pacotes (% das mágicas)</h4>
      ${hbars(PKG_SHOW.map(k => [PKG_LABEL[k], d.packages[k] || 0]), "linear-gradient(90deg,#b98f35,#f1d58a)")}
      <p class="small muted" style="margin-top:8px">${d.stats.lands} terrenos · MV médio ${fmt(d.stats.avgMv)} · ${d.infiniteCount} infinito(s) · ${d.gameChangers.length} Game Changer(s) · ${money(d.costs && d.costs.totalUsd)}</p>
    </div>
    ${deckCostPanel(d)}
    <div class="panel"><h3>Estratégia</h3><p><b>Plano principal:</b> ${h(s.main)}</p><ul class="list">${s.secondary.map(x => `<li>${h(x)}</li>`).join("")}</ul>
      <div class="sep"></div><p><b>Início:</b> ${h(s.early)}</p><p><b>Meio:</b> ${h(s.mid)}</p><p><b>Final:</b> ${h(s.late)}</p><p><b>Dependência do comandante:</b> ${h(s.dependency)}</p>
      <h4>Condições de vitória</h4><ul class="list">${s.wincons.map(x => `<li>${h(x)}</li>`).join("")}</ul></div>
    <div class="panel"><h3>Vetores de construção</h3>${radar([{ name: d.name, color: "#f1d58a", values: d.scores }], D.scoreKeys, 300)}
      ${hbars([...D.scoreKeys, "recuperacao", "dependencia"].map(k => [SCORE_LABEL[k], d.scores[k]]))}
      <p class="small muted" style="margin-top:8px">A média (construção) trata originalidade igual a vitória. A ameaça na mesa pondera poder, finisher, velocidade, infinitos e Game Changers.</p></div>
    <div class="panel"><h3>Pontos fortes</h3><ul class="list">${d.strengths.map(x => `<li>${h(x)}</li>`).join("")}</ul>
      <h3 style="margin-top:12px">Pontos fracos</h3><ul class="list">${d.weaknesses.map(x => `<li>${h(x)}</li>`).join("")}</ul>
      <h3 style="margin-top:12px">Posicionamento</h3><p><b>Bom contra:</b> ${h(d.goodAgainst)}</p><p><b>Ruim contra:</b> ${h(d.badAgainst)}</p></div>
    ${bracketPanel(d)}
  </div>`;
}
function deckStructure(d) {
  const s = d.stats;
  const classCount = D.classes.map(c => [c, d.cards.filter(e => e.class === c).reduce((a, e) => a + e.qty, 0)]);
  return `<div class="grid g2">
    <div class="panel"><h3>Curva de mana (sem terrenos)</h3>${barChart(s.curve, ["0", "1", "2", "3", "4", "5", "6", "7+"], { label: "Curva" })}
      <p class="small muted">MV médio ${fmt(s.avgMv)} · ${s.nonland} mágicas · ${s.lands} terrenos · ${s.total} cartas</p></div>
    <div class="panel"><h3>Símbolos de mana</h3>${donut(s.pips, COLOR)}<p class="small muted">Contagem de símbolos coloridos nos custos (híbridos contam para as duas cores).</p></div>
    <div class="panel"><h3>Tipos de carta</h3>${hbars(D.typeOrder.filter(t => s.types[t]).map(t => [t, s.types[t]]))}</div>
    <div class="panel"><h3>Funções</h3>${hbars(Object.entries(s.roles).sort((a, b) => b[1] - a[1]).map(([k, v]) => [D.roles[k], v]), "linear-gradient(90deg,#2a6577,#7fd2e6)")}
      <p class="small muted">Uma carta pode ter mais de uma função. Contagem a partir das marcações do auditor.</p></div>
    <div class="panel"><h3>Classificação das cartas</h3>${hbars(classCount)}</div>
  </div>`;
}
function cardRows(d) {
  const f = state.cardFilter[d.id] || (state.cardFilter[d.id] = { q: "", cls: "", type: "", role: "", rec: "" });
  const so = state.sort[d.id] || (state.sort[d.id] = { k: "class", dir: 1 });
  const q = f.q.toLowerCase();
  let rows = d.cards.filter(e => (!q || (e.name + " " + e.oracle + " " + e.function + " " + e.analysis).toLowerCase().includes(q)) &&
    (!f.cls || e.class === f.cls) && (!f.type || e.type === f.type) && (!f.role || e.roles.includes(f.role)) && (!f.rec || e.rec === f.rec));
  const key = { name: e => e.name, cmc: e => e.cmc, type: e => e.type, class: e => CLASS_IDX[e.class] * 1000 + e.cmc, rec: e => e.rec, qty: e => e.qty, price: e => e.priceUsd == null ? -1 : e.priceUsd }[so.k];
  rows.sort((a, b) => { const x = key(a), y = key(b); return (x > y ? 1 : x < y ? -1 : a.name.localeCompare(b.name)) * so.dir; });
  return { f, so, rows };
}
function deckCards(d) {
  const { f, so, rows } = cardRows(d);
  const th = (k, l, cls) => `<th class="sort ${cls || ""}" data-sort="${k}" data-deck="${d.id}">${l}${so.k === k ? (so.dir > 0 ? " ▲" : " ▼") : ""}</th>`;
  const types = D.typeOrder.filter(t => d.stats.types[t]);
  return `<div class="filters">
      <input type="search" placeholder="Buscar nome, texto ou análise…" data-cf="q" data-deck="${d.id}" value="${h(f.q)}" style="min-width:240px">
      <select data-cf="cls" data-deck="${d.id}"><option value="">Todas as classificações</option>${D.classes.map(c => `<option${c === f.cls ? " selected" : ""}>${h(c)}</option>`).join("")}</select>
      <select data-cf="type" data-deck="${d.id}"><option value="">Todos os tipos</option>${types.map(t => `<option${t === f.type ? " selected" : ""}>${h(t)}</option>`).join("")}</select>
      <select data-cf="role" data-deck="${d.id}"><option value="">Todas as funções</option>${Object.entries(D.roles).map(([k, l]) => `<option value="${k}"${k === f.role ? " selected" : ""}>${h(l)}</option>`).join("")}</select>
      <select data-cf="rec" data-deck="${d.id}"><option value="">Qualquer recomendação</option>${["Manter", "Cortar", "Mover"].map(r => `<option${r === f.rec ? " selected" : ""}>${r}</option>`).join("")}</select>
      <span class="muted small">${rows.length} de ${d.cards.length} · deck ${money(d.costs && d.costs.totalUsd)}</span>
    </div>
    <div class="table-wrap"><table><thead><tr>${th("name", "Carta")}${th("qty", "Qtd", "num")}${th("cmc", "MV", "num")}${th("price", "USD", "num")}<th>Mana</th>${th("type", "Tipo")}${th("class", "Classificação")}<th>Função</th>${th("rec", "Recomendação")}</tr></thead>
    <tbody>${rows.map(e => `<tr class="click" data-card="${h(e.name)}" data-deck="${d.id}"><td><b>${h(e.name)}</b>${e.gameChanger ? ' <span class="chip" title="Game Changer">GC</span>' : ""}</td><td class="num">${e.qty}</td><td class="num">${e.type === "Terreno" ? "—" : fmt(e.cmc)}</td><td class="num">${money(e.priceUsd)}</td><td>${mana(e.manaCost)}</td><td class="small">${h(e.type)}</td><td>${clsBadge(e.class)}</td><td class="small">${h(e.function)}</td>
      <td class="small">${e.rec === "Mover" ? `Mover → ${h(deckName(e.alt))}` : h(e.rec)}</td></tr>`).join("") || `<tr><td colspan="9" class="empty">Nenhuma carta corresponde aos filtros.</td></tr>`}</tbody></table></div>`;
}
function comboBlock(c, deckId) {
  return `<div class="panel"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><h3>${h(c.name)}</h3><span class="chip">${h(c.type)}</span></div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">${c.cards.map(n => `<button class="chip" style="cursor:pointer" data-card="${h(n)}" data-deck="${deckId}">${h(n)}</button>`).join("")}</div>
    <p><b>Como funciona:</b> ${h(c.how)}</p><p><b>Condições:</b> ${h(c.conditions)}</p><p><b>Resultado:</b> ${h(c.result)}</p></div>`;
}
function deckCombos(d) {
  const sb = d.spellbook.length
    ? `<table><thead><tr><th>Cartas</th><th>Resultado</th></tr></thead><tbody>${d.spellbook.map(c => `<tr><td>${c.cards.map(n => `<button class="chip" style="cursor:pointer" data-card="${h(n)}" data-deck="${d.id}">${h(n)}</button>`).join(" ")}</td><td class="small">${h(c.produces.join("; "))}</td></tr>`).join("")}</tbody></table>`
    : '<p class="muted">Nenhum combo catalogado nesta lista.</p>';
  return `<p class="muted small">Todas as interações foram conferidas no texto Oracle. "Combo infinito" só é usado quando o laço é determinístico. Peças de combo e de motor nunca são separadas pelas recomendações (o build valida isso).</p><div class="grid g2">${d.combos.map(c => comboBlock(c, d.id)).join("")}</div>
    <div class="panel" style="margin-top:14px"><h3>Combos catalogados no Commander Spellbook</h3><p class="small muted">Consulta automática da lista completa em 17/12/2026. Os resultados estão em inglês, como no Spellbook.</p>${sb}</div>`;
}
function deckProblems(d) {
  const order = { Alta: 0, "Média": 1, Baixa: 2 };
  return `<p class="muted small">"Problema real" é técnico. "Escolha estratégica válida" e "Preferência pessoal" não exigem mudança.</p>
    <div class="grid">${[...d.problems].sort((a, b) => order[a.priority] - order[b.priority]).map(p => `<div class="panel tight"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${prioBadge(p.priority)}<span class="chip">${h(p.kind)}</span><b>${h(p.title)}</b></div><p style="margin:.5em 0 0">${h(p.impact)}</p></div>`).join("")}</div>`;
}
function deckRecs(d) {
  const recs = RECS.filter(r => r.ops[d.id]);
  if (!recs.length) return `<div class="panel empty">Nenhuma recomendação envolve este deck. Ele pode ficar como está.</div>`;
  return `<div class="grid">${recs.map(r => recBlock(r, d.id)).join("")}</div>`;
}
function opsHtml(r, only) {
  return Object.entries(r.ops).filter(([id]) => !only || id === only).map(([id, op]) => `<div class="small"><b>${h(deckName(id))}:</b>
    ${op.remove.map(([n, q]) => `<span class="tag-rem">− ${q > 1 ? q + "× " : ""}${h(n)}</span>`).join(" ")} ${op.add.map(([n, q]) => `<span class="tag-add">+ ${q > 1 ? q + "× " : ""}${h(n)}</span>`).join(" ")}</div>`).join("");
}
const FIELD_LABELS = [["sinergiaAtual", "Sinergia atual"], ["sinergiaDestino", "Sinergia no destino"], ["beneficio", "Benefício"], ["prejuizo", "Prejuízo"], ["substitutos", "Substitutos na origem"], ["curva", "Impacto na curva"], ["consistencia", "Consistência e vitórias"], ["justificativa", "Justificativa"], ["recomendacao", "Recomendação final"]];
function recBlock(r, only, open) {
  const deps = r.dependsOn.length ? `<div class="small muted">Depende de: ${r.dependsOn.map(x => `<a href="#/otimizacao/${x}">${x}</a>`).join(", ")}${r.dependsOn.some(x => DEC[r.id] === "sim" && DEC[x] !== "sim") ? ' <span class="prio prio-Alta">dependência não marcada</span>' : ""}</div>` : "";
  return `<div class="panel rec c-${catClass(r.category)}" id="rec-${r.id}">
    <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b>${h(r.id)}</b>${catBadge(r.category)}${prioBadge(r.priority)}${r.inProposal ? "" : '<span class="chip">Opcional — fora da proposta</span>'}</div>
      ${DEC[r.id] ? `<span class="small muted">Sua decisão: <b>${DECISION_LABEL[DEC[r.id]]}</b></span>` : '<span class="small dim">Sem decisão</span>'}</div>
    <h3 style="margin:8px 0">${h(r.title)}</h3>
    <div class="flow">${deckChip(r.origin)}<span class="arrow">${r.kind === "swap" ? "⇄" : "→"}</span>${r.dest ? deckChip(r.dest) : `<span class="deckchip">${r.kind === "land" ? "Ajuste de base de mana" : "Reserva (sai do deck)"}</span>`}</div>
    <div style="margin-top:8px">${opsHtml(r, only)}</div>${deps}
    ${r.pending ? `<div class="alert warn">Pendência: ${h(r.pending)}</div>` : ""}
    ${bracketImpactHtml(r)}
    <details${open ? " open" : ""}><summary>Análise completa (12 campos)</summary><dl class="fields"><dt>Carta</dt><dd>${h(r.card)}</dd><dt>Origem</dt><dd>${h(deckName(r.origin))}</dd><dt>Destino</dt><dd>${r.dest ? h(deckName(r.dest)) : "Reserva / mesmo deck"}</dd>
      ${FIELD_LABELS.map(([k, l]) => `<dt>${l}</dt><dd>${h(r.fields[k])}</dd>`).join("")}</dl></details>
    ${decisionWidget(r.id)}</div>`;
}

function pageCompare() {
  if (!state.compare) state.compare = [...DECKS].sort((a, b) => b.overall - a.overall).slice(0, 2).map(d => d.id);
  const sel = state.compare.map(id => BY_ID[id]);
  const rows = [["Comandante", d => h(d.commander)], ["Arquétipo", d => h(d.archetype)],
    ["Bracket oficial", d => bracketBadge(d.bracket, d.bracketName)],
    ["Custo USD", d => `<b>${money(d.costs && d.costs.totalUsd)}</b>`],
    ["Custo EUR", d => money(d.costs && d.costs.totalEur, "EUR")],
    ["Carta mais cara", d => { const t = d.costs && d.costs.top && d.costs.top[0]; return t ? `${h(t.name)} (${money(t.priceUsd)})` : "—"; }],
    ["Qualidade técnica", d => `<b>${fmt(d.overall)}</b>`],
    ["Ameaça na mesa", d => fmt(d.threat)],
    ["Poder (auxiliar)", d => fmt(d.power)],
    ...D.scoreKeys.map(k => [SCORE_LABEL[k], d => d.scores[k]]), ["Recuperação", d => d.scores.recuperacao], ["Dependência do comandante", d => d.scores.dependencia],
    ["Cartas", d => d.stats.total], ["Terrenos", d => d.stats.lands], ["MV médio", d => fmt(d.stats.avgMv)],
    ["Game Changers", d => d.gameChangers.length ? d.gameChangers.map(h).join(", ") : "0"],
    ["Permanent Fast Mana", d => (d.officialBracket && d.officialBracket.flags && d.officialBracket.flags.permanentFastMana) || 0],
    ["Combos 2 cartas", d => (d.officialBracket && d.officialBracket.flags && d.officialBracket.flags.twoCardCombos) ? "sim" : "não"],
    ["Infinitos", d => d.infiniteCount],
    ["Remoção pontual", d => d.stats.roles.remocao || 0], ["Remoção global", d => d.stats.roles.wipe || 0], ["Compra", d => d.stats.roles.compra || 0], ["Ramp", d => d.stats.roles.ramp || 0], ["Proteção", d => d.stats.roles.protecao || 0]];
  let shared = "";
  if (sel.length >= 2) {
    const sets = sel.map(d => new Set(d.cards.filter(c => !BASICS.has(c.name)).map(c => c.name)));
    const common = [...sets[0]].filter(n => sets.every(s => s.has(n)));
    shared = `<div class="panel" style="margin-top:14px"><h3>Cartas em comum (não-básicas)</h3>${common.length ? `<p>${common.map(h).join(" · ")}</p><p class="small muted">Você tem uma cópia física em cada deck.</p>` : '<p class="muted">Nenhuma.</p>'}</div>`;
  }
  return `<div class="page-head"><div><h1>Comparar decks</h1><p class="muted">Selecione dois ou mais decks.</p></div></div>
    <div class="filters panel tight">${DECKS.map(d => `<label><input type="checkbox" data-cmp="${d.id}"${state.compare.includes(d.id) ? " checked" : ""}> ${pipsHtml(d.colorIdentity)} ${h(deckName(d.id))}</label>`).join("")}</div>
    ${sel.length < 2 ? `<div class="panel empty">Selecione pelo menos dois decks.</div>` : `
    <div class="grid g2"><div class="panel"><h3>Radar (estimativas)</h3>${radar(sel.map(d => ({ name: deckName(d.id), color: SERIES[DECKS.indexOf(d)], values: d.scores })), D.scoreKeys, 360)}
      <div class="legend" style="justify-content:center">${sel.map(d => `<span><i style="background:${SERIES[DECKS.indexOf(d)]}"></i>${h(deckName(d.id))}</span>`).join("")}</div></div>
    <div class="panel" style="overflow:auto"><table><thead><tr><th></th>${sel.map(d => `<th>${h(deckName(d.id))}</th>`).join("")}</tr></thead><tbody>
      ${rows.map(([l, f]) => `<tr><td class="muted small">${l}</td>${sel.map(d => `<td>${f(d)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></div>
    <div class="grid g2" style="margin-top:14px">${sel.map(d => `<div class="panel"><h3>Curva — ${h(deckName(d.id))}</h3>${barChart(d.stats.curve, ["0", "1", "2", "3", "4", "5", "6", "7+"], { color: SERIES[DECKS.indexOf(d)] })}</div>`).join("")}</div>
    ${shared}`}`;
}

function pageOptimize(focus) {
  const f = state.optFilter;
  const list = RECS.filter(r => (!f.cat || r.category === f.cat) && (!f.deck || r.ops[f.deck]) && (!f.dec || (f.dec === "none" ? !DEC[r.id] : DEC[r.id] === f.dec)));
  const cats = [...new Set(RECS.map(r => r.category))];
  return `<div class="page-head"><div><h1>Central de Otimização</h1><p class="muted">Cortes, ajustes e movimentações entre seus decks. Nada é aplicado automaticamente: marque cada recomendação e veja o efeito em <a href="#/final">Configuração final</a>.</p></div></div>
    <div class="alert info">Regras: só cartas das suas listas; peças de combo e de motor nunca são separadas; cada cópia física fica em um único deck; mover uma carta a retira do deck de origem; identidade de cor e singleton validados.</div>
    <div class="filters panel tight">
      <label>Categoria <select data-of="cat"><option value="">Todas</option>${cats.map(c => `<option${c === f.cat ? " selected" : ""}>${h(c)}</option>`).join("")}</select></label>
      <label>Deck <select data-of="deck"><option value="">Todos</option>${DECKS.map(d => `<option value="${d.id}"${d.id === f.deck ? " selected" : ""}>${h(deckName(d.id))}</option>`).join("")}</select></label>
      <label>Decisão <select data-of="dec"><option value="">Todas</option><option value="none"${f.dec === "none" ? " selected" : ""}>Sem decisão</option>${Object.entries(DECISION_LABEL).map(([k, l]) => `<option value="${k}"${k === f.dec ? " selected" : ""}>${l}</option>`).join("")}</select></label>
      <span class="legend"><span><i style="background:#46b07a"></i>Altamente recomendada</span><span><i style="background:#4ea6e0"></i>Interessante</span><span><i style="background:#7d8598"></i>Ajuste interno</span></span>
      <button class="btn" data-cleardec>Limpar todas as decisões</button>
    </div>
    <div class="grid">${list.map(r => recBlock(r, null, r.id === focus)).join("") || '<div class="panel empty">Nenhuma recomendação com esses filtros.</div>'}</div>
    <h2 style="margin-top:28px">Manter onde está</h2><p class="muted">Movimentações avaliadas e descartadas. Às vezes o melhor é não mexer.</p>
    <div class="table-wrap"><table><thead><tr><th>Carta</th><th>Deck atual</th><th>Destino considerado</th><th>Motivo</th></tr></thead><tbody>
      ${D.keep.map(k => `<tr><td><b>${h(k.card)}</b></td><td class="small">${k.origin.split("/").map(x => h(deckName(x.trim()))).join(" / ")}</td><td class="small">${k.considered ? k.considered.split("/").map(x => h(deckName(x.trim()))).join(" / ") : "—"}</td><td class="small">${h(k.reason)}</td></tr>`).join("")}</tbody></table></div>`;
}

function exportList(deck, cards) {
  const lines = [...cards].sort((a, b) => (b.commander - a.commander) || a.name.localeCompare(b.name)).map(e => `${e.qty} ${e.name}`);
  const blob = new Blob([lines.join("\n") + "\n"], { type: "text/plain" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${deck.id}-final.txt`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function pageFinal() {
  let mode = localStorage.getItem(LS_MODE) || "proposta";
  const F = computeFinal(mode);
  const dec = Object.values(DEC).filter(v => v === "sim").length;
  const deckBlocks = DECKS.map(d => {
    const r = F.res[d.id], s = r.stats, o = d.stats;
    const ok = s.total === 100;
    let fix = "";
    if (!ok) {
      const cand = r.cards.filter(e => (e.class === "Candidata a corte" || e.class === "Questionável") && !e.commander).map(e => e.name);
      fix = s.total > 100
        ? `<div class="alert bad">${s.total} cartas: faltam ${s.total - 100} corte(s). Candidatas no próprio deck: ${cand.length ? cand.map(h).join(", ") : "nenhuma marcada"}.</div>`
        : `<div class="alert bad">${s.total} cartas: faltam ${100 - s.total}. Verifique as dependências das recomendações aceitas.</div>`;
    }
    const gc = r.cards.filter(e => e.gameChanger).map(e => e.name);
    const changed = r.added.length || r.removed.length;
    return `<div class="panel"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center"><h3 style="margin:0">${pipsHtml(d.colorIdentity)} ${h(deckName(d.id))}</h3>
        <div style="display:flex;gap:6px;align-items:center">${ok ? '<span class="prio" style="background:#163222;color:#7fdcaa">100 ✓</span>' : `<span class="prio prio-Alta">${s.total} cartas</span>`}
        <button class="btn" data-export="${d.id}">Exportar lista (.txt)</button></div></div>
      ${fix}
      <div class="grid g2" style="margin-top:10px"><div>
        <h4>Removidas</h4>${r.removed.length ? `<ul class="list">${r.removed.map(x => `<li class="tag-rem">− ${x.qty > 1 ? x.qty + "× " : ""}${h(x.name)} <span class="dim small">(${x.rec})</span></li>`).join("")}</ul>` : '<p class="muted small">Nenhuma.</p>'}
        <h4>Adicionadas</h4>${r.added.length ? `<ul class="list">${r.added.map(x => `<li class="tag-add">+ ${x.qty > 1 ? x.qty + "× " : ""}${h(x.name)} <span class="dim small">(${x.rec}${x.from ? ", de " + h(deckName(x.from)) : ""})</span></li>`).join("")}</ul>` : '<p class="muted small">Nenhuma.</p>'}
        <table class="small" style="margin-top:8px"><tbody>
          <tr><td class="muted">Cartas</td><td>${o.total} → <b>${s.total}</b></td></tr><tr><td class="muted">Terrenos</td><td>${o.lands} → <b>${s.lands}</b></td></tr>
          <tr><td class="muted">MV médio</td><td>${fmt(o.avgMv)} → <b>${fmt(s.avgMv)}</b></td></tr>
          <tr><td class="muted">Game Changers</td><td>${d.gameChangers.length} → <b>${gc.length}</b>${gc.length > 3 ? " (piso B4)" : gc.length && !d.gameChangers.length ? " (piso B3)" : ""}</td></tr>
          <tr><td class="muted">Bracket atual</td><td>${bracketBadge(d.bracket, d.bracketName)}</td></tr>
          ${[...BASICS].map(n => [n, (d.cards.find(e => e.name === n) || { qty: 0 }).qty, (r.cards.find(e => e.name === n) || { qty: 0 }).qty]).filter(([, a, b]) => a !== b)
            .map(([n, a, b]) => `<tr><td class="muted">${n}</td><td>${a} → <b>${b}</b></td></tr>`).join("")}
        </tbody></table></div>
        <div><h4>Curva: original (cinza) × final</h4>${changed ? barChart(s.curve, ["0", "1", "2", "3", "4", "5", "6", "7+"], { compare: o.curve, color: SERIES[DECKS.indexOf(d)] }) : '<p class="muted small">Sem alterações neste modo.</p>'}</div></div></div>`;
  });
  return `<div class="page-head"><div><h1>Configuração final</h1><p class="muted">O sistema de ${DECKS.length} decks depois das recomendações. As listas originais não são alteradas.</p></div>
      <div class="seg" role="group" aria-label="Modo"><button data-mode="proposta" class="${mode === "proposta" ? "on" : ""}">Proposta do auditor</button><button data-mode="minhas" class="${mode === "minhas" ? "on" : ""}">Minhas decisões (${dec})</button></div></div>
    ${mode === "minhas" && !dec ? '<div class="alert info">Você ainda não marcou nenhuma recomendação como "Quero implementar". Abra a <a href="#/otimizacao">Central de Otimização</a>.</div>' : ""}
    <div class="panel tight"><b>${F.applied.length}</b> recomendações aplicadas neste modo: ${F.applied.map(r => `<a href="#/otimizacao/${r.id}">${r.id}</a>`).join(", ") || "nenhuma"}.</div>
    ${F.warnings.map(w => `<div class="alert warn">${h(w)}</div>`).join("")}
    ${F.dupes.length ? `<div class="alert bad">Cópia física usada em dois decks: ${F.dupes.map(h).join(", ")}. Aplique também a recomendação que retira a carta da origem.</div>` : (F.applied.length ? '<div class="alert ok">Nenhuma cópia física está em dois decks ao mesmo tempo.</div>' : "")}
    ${F.pending.map(r => `<div class="alert warn">${r.id}: ${h(r.pending)}</div>`).join("")}
    <div class="grid g2" style="margin-top:10px">${deckBlocks.join("")}</div>`;
}

function pageGlobal() {
  const g = D.global;
  return `<div class="page-head"><div><h1>Análise global</h1></div></div>
    <div class="grid g2"><div class="panel"><h3>Visão geral</h3><p>${h(g.overview)}</p></div>
      <div class="panel"><h3>Diversidade</h3><p>${h(g.diversity)}</p><h4>Lacunas da coleção</h4><ul class="list">${g.gaps.map(x => `<li>${h(x)}</li>`).join("")}</ul><p class="small muted">Lacunas são uma descrição da coleção, não sugestões de compra.</p></div>
      <div class="panel"><h3>Critérios de pontuação</h3><dl class="fields">${Object.entries(g.criteria).map(([k, v]) => `<dt>${SCORE_LABEL[k]}</dt><dd>${h(v)}</dd>`).join("")}</dl><p class="small muted" style="margin-top:10px">${h(g.scoreNote)} A nota geral é a média simples dos 8 critérios.</p></div>
      <div class="panel"><h3>Pendências e informações incompletas</h3><ul class="list">${g.pending.map(x => `<li>${h(x)}</li>`).join("")}</ul></div></div>
    <div class="panel" style="margin-top:14px"><h3>Resumo por deck</h3><div class="table-wrap" style="max-height:none"><table><thead><tr><th>Deck</th><th>Bracket oficial</th><th class="num">USD</th><th class="num">Construção</th><th class="num">Ameaça</th><th>Veredito</th></tr></thead><tbody>
      ${[...DECKS].sort((a, b) => ((b.costs && b.costs.totalUsd) || 0) - ((a.costs && a.costs.totalUsd) || 0)).map(d => `<tr class="click" data-go="#/deck/${d.id}"><td>${pipsHtml(d.colorIdentity)} <b>${h(deckName(d.id))}</b></td><td>${bracketBadge(d.bracket, d.bracketName)}</td><td class="num">${money(d.costs && d.costs.totalUsd)}</td><td class="num">${fmt(d.overall)}</td><td class="num">${fmt(d.threat)}</td><td class="small">${h(d.verdict)}</td></tr>`).join("")}</tbody></table></div></div>`;
}

/* ---------- modal de carta ---------- */
function openCard(name, deckId) {
  const d = BY_ID[deckId] || (findEntry(name) || {}).deck;
  const e = d && d.cards.find(c => c.name === name) || (findEntry(name) || {}).entry;
  if (!e) return;
  const others = DECKS.filter(x => x.id !== d.id && x.cards.some(c => c.name === name));
  const combos = DECKS.flatMap(x => x.combos.filter(c => c.cards.includes(name)).map(c => ({ c, x })));
  const recs = RECS.filter(r => Object.values(r.ops).some(op => [...op.add, ...op.remove].some(([n]) => n === name)));
  document.getElementById("modal-body").innerHTML = `<div class="card-modal"><div>${cardImg(e)}${e.scryfall ? `<p class="small" style="margin-top:8px"><a href="${h(e.scryfall)}" target="_blank" rel="noopener">Abrir no Scryfall ↗</a></p>` : ""}</div>
    <div><h2>${h(e.name)}</h2><div>${mana(e.manaCost)} <span class="muted">· ${h(e.typeLine)} · MV ${fmt(e.cmc)}</span></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin:10px 0">${clsBadge(e.class)}${e.roles.map(r => `<span class="chip">${h(D.roles[r])}</span>`).join("")}${e.gameChanger ? '<span class="chip">Game Changer</span>' : ""}<span class="chip">${h(deckName(d.id))}</span>
        <span class="chip">${money(e.priceUsd)}${e.priceEur != null ? " · " + money(e.priceEur, "EUR") : ""}</span></div>
      <h4>Texto Oracle</h4><div class="oracle">${h(e.oracle)}</div>
      <h4 style="margin-top:12px">Análise no deck</h4><p><b>${h(e.function)}.</b> ${h(e.analysis)}</p>
      <p><b>Recomendação:</b> ${e.rec === "Mover" ? `Mover para ${h(deckName(e.alt))}` : h(e.rec)}</p>
      ${others.length ? `<p class="small muted">Também nas listas: ${others.map(x => h(deckName(x.id))).join(", ")} (cópias físicas separadas).</p>` : ""}
      ${combos.length ? `<h4>Combos e interações</h4><ul class="list">${combos.map(({ c, x }) => `<li>${h(c.name)} <span class="dim small">(${h(deckName(x.id))})</span></li>`).join("")}</ul>` : ""}
      ${recs.length ? `<h4>Recomendações</h4><ul class="list">${recs.map(r => `<li><a href="#/otimizacao/${r.id}" data-close>${r.id}</a> — ${h(r.title)}</li>`).join("")}</ul>` : ""}
    </div></div>`;
  document.getElementById("modal").hidden = false;
  bindImages(document.getElementById("modal-body"));
}
function closeModal() { document.getElementById("modal").hidden = true; }

/* ---------- busca global ---------- */
const gs = document.getElementById("gsearch"), gr = document.getElementById("gresults");
gs.addEventListener("input", () => {
  const q = gs.value.trim().toLowerCase();
  if (q.length < 2) { gr.hidden = true; return; }
  const decks = DECKS.filter(d => (d.name + " " + d.commander + " " + deckName(d.id)).toLowerCase().includes(q)).slice(0, 5);
  const cards = DECKS.flatMap(d => d.cards.filter(c => c.name.toLowerCase().includes(q)).map(c => ({ c, d }))).slice(0, 25);
  gr.innerHTML = [...decks.map(d => `<button data-go="#/deck/${d.id}"><span>${pipsHtml(d.colorIdentity)} <b>${h(d.name)}</b></span><span class="small muted">deck</span></button>`),
    ...cards.map(({ c, d }) => `<button data-card="${h(c.name)}" data-deck="${d.id}"><span>${h(c.name)}</span><span class="small muted">${h(deckName(d.id))}</span></button>`)].join("")
    || `<div class="empty small">Nada encontrado nas suas listas.</div>`;
  gr.hidden = false;
});
gs.addEventListener("keydown", ev => { if (ev.key === "Escape") { gr.hidden = true; gs.blur(); } if (ev.key === "ArrowDown") { const b = gr.querySelector("button"); if (b) { ev.preventDefault(); b.focus(); } } });

/* ---------- eventos ---------- */
function bindImages(root) {
  root.querySelectorAll("img[data-fallback]").forEach(img => {
    const fail = () => { const t = document.createElement("div"); t.innerHTML = img.dataset.fallback; img.replaceWith(t.firstChild); };
    if (img.complete && img.naturalWidth === 0) fail(); else img.addEventListener("error", fail, { once: true });
  });
}
document.addEventListener("click", ev => {
  const t = ev.target;
  if (t.closest("[data-close]")) { closeModal(); if (!t.closest("a")) return; }
  if (!t.closest(".search")) gr.hidden = true;
  const card = t.closest("[data-card]");
  if (card) { gr.hidden = true; openCard(card.dataset.card, card.dataset.deck); return; }
  const go = t.closest("[data-go]");
  if (go) { gr.hidden = true; location.hash = go.dataset.go; return; }
  const decide = t.closest("[data-decide]");
  if (decide) { setDecision(decide.closest("[data-rec]").dataset.rec, decide.dataset.decide); render(true); return; }
  const sort = t.closest("[data-sort]");
  if (sort) { const s = state.sort[sort.dataset.deck]; s.dir = s.k === sort.dataset.sort ? -s.dir : 1; s.k = sort.dataset.sort; render(true); return; }
  const lc = t.closest("[data-libcolor]");
  if (lc) { const c = lc.dataset.libcolor, a = state.lib.colors; state.lib.colors = a.includes(c) ? a.filter(x => x !== c) : [...a, c]; render(true); return; }
  if (t.closest("[data-libreset]")) { state.lib = { colors: [], arch: "", power: 0, build: "", bracket: "" }; render(true); return; }
  const rank = t.closest("[data-rank]");
  if (rank) { state.rankBy = rank.dataset.rank; render(true); return; }
  const mode = t.closest("[data-mode]");
  if (mode) { try { localStorage.setItem(LS_MODE, mode.dataset.mode); } catch (e) { /* ignore */ } render(true); return; }
  const ex = t.closest("[data-export]");
  if (ex) { const m = localStorage.getItem(LS_MODE) || "proposta"; exportList(BY_ID[ex.dataset.export], computeFinal(m).res[ex.dataset.export].cards); return; }
  if (t.closest("[data-cleardec]")) { if (confirm("Apagar todas as suas decisões salvas neste navegador?")) { DEC = {}; try { localStorage.removeItem(LS_KEY); } catch (e) { /* ignore */ } render(true); } }
  if (t.closest("[data-sync-all]")) { runArchidektSync({ all: true }); return; }
  const syncOne = t.closest("[data-sync-deck]");
  if (syncOne) { runArchidektSync({ deckId: syncOne.dataset.syncDeck }); return; }
  if (t.closest("[data-sync-persist]")) {
    const ids = (lastSyncPayload && lastSyncPayload.results || []).map(r => r.id);
    runArchidektSync({ all: ids.length !== 1, deckId: ids.length === 1 ? ids[0] : null, persist: true });
    return;
  }
  const dl = t.closest("[data-sync-dl]");
  if (dl && lastSyncPayload) {
    const r = (lastSyncPayload.results || []).find(x => x.id === dl.dataset.syncDl);
    if (r) downloadTxt(r.file || (r.id + ".txt"), r.lines || []);
    return;
  }
});
document.addEventListener("keydown", ev => {
  if (ev.key === "Escape") closeModal();
  if (ev.key === "Enter" && ev.target.matches(".deck-card")) location.hash = ev.target.dataset.go;
});
document.addEventListener("input", ev => {
  const t = ev.target;
  if (t.dataset.cf) {
    state.cardFilter[t.dataset.deck][t.dataset.cf] = t.value;
    const pos = t.selectionStart; render(true);
    const el = app.querySelector(`[data-cf="${t.dataset.cf}"]`); if (el && t.tagName === "INPUT") { el.focus(); el.setSelectionRange(pos, pos); }
  }
});
document.addEventListener("change", ev => {
  const t = ev.target;
  if (t.dataset.lib) { state.lib[t.dataset.lib] = t.dataset.lib === "power" ? +t.value : t.value; render(true); }
  if (t.dataset.of !== undefined) { state.optFilter[t.dataset.of] = t.value; render(true); }
  if (t.dataset.cmp) { const id = t.dataset.cmp; state.compare = t.checked ? [...state.compare, id] : state.compare.filter(x => x !== id); render(true); }
});

/* ---------- roteador ---------- */
function render(keepScroll) {
  const y = window.scrollY;
  const [route, a, b] = (location.hash.replace(/^#\/?/, "") || "dashboard").split("/");
  const pages = { dashboard: pageDashboard, biblioteca: pageLibrary, comparar: pageCompare, otimizacao: () => pageOptimize(a), final: pageFinal, global: pageGlobal, deck: () => pageDeck(a, b) };
  app.innerHTML = (pages[route] || pageDashboard)();
  const activeRoute = route === "deck" ? "biblioteca" : (route || "dashboard");
  document.querySelectorAll("#nav a, #nav-bottom a").forEach(x => {
    x.classList.toggle("active", x.dataset.route === activeRoute || (route === "dashboard" && x.dataset.route === "dashboard" && !location.hash));
  });
  bindImages(app);
  if (keepScroll) window.scrollTo(0, y);
  else if (route === "otimizacao" && a) { const el = document.getElementById("rec-" + a); if (el) el.scrollIntoView({ block: "start" }); else window.scrollTo(0, 0); }
  else window.scrollTo(0, 0);
}
window.addEventListener("hashchange", () => { closeModal(); render(false); });
render(false);
})();
