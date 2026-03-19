import { loadTrades } from "./storage.js";

function fmtCurrency(value, currency="USD"){
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  return new Intl.NumberFormat(undefined, { style:"currency", currency, maximumFractionDigits: 2 }).format(n);
}

function escapeHtml(str){
  return String(str)
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#039;");
}

function computeStats(trades){
  const totalTrades = trades.length;
  let wins = 0;
  let losses = 0;
  let totalProfit = 0;

  for (const t of trades){
    const pnl = Number(t.pnl) || 0;
    totalProfit += pnl;
    if (pnl > 0) wins++;
    else if (pnl < 0) losses++;
  }

  const winRate = totalTrades ? (wins / totalTrades) : 0;
  const avgProfit = totalTrades ? (totalProfit / totalTrades) : 0;

  return { totalTrades, wins, losses, winRate, totalProfit, avgProfit };
}

function buildTradeCard(trade){
  const pnl = Number(trade.pnl) || 0;
  const dt = trade.datetime ? new Date(trade.datetime) : null;
  const dateLabel = dt && !Number.isNaN(dt.getTime())
    ? dt.toLocaleString()
    : String(trade.datetime || "—");

  const pillClass = pnl > 0 ? "pill ok" : pnl < 0 ? "pill bad" : "pill";
  const pnlLabel = `${pnl > 0 ? "+" : ""}${fmtCurrency(pnl)}`;

  const setup = trade.setup ? ` • ${trade.setup}` : "";
  const title = `${trade.symbol || "—"} • ${trade.direction || "—"}${setup}`;

  return `
    <div class="trade-item">
      <div class="trade-top">
        <div class="trade-main">
          <strong>${escapeHtml(title)}</strong>
          <span>${escapeHtml(dateLabel)}</span>
          <span>Lot: ${escapeHtml(trade.lotSize ?? "—")} • Entry: ${escapeHtml(trade.entry ?? "—")} • Exit: ${escapeHtml(trade.exit ?? "—")}</span>
        </div>
        <div style="display:flex; flex-direction:column; gap:8px; align-items:flex-end;">
          <div class="${pillClass}">${pnlLabel}</div>
        </div>
      </div>
    </div>
  `;
}

function hydrate(){
  const trades = loadTrades();
  trades.sort((a,b) => (b.datetime || "").localeCompare(a.datetime || ""));

  const stats = computeStats(trades);

  const elWinRate = document.getElementById("statWinRate");
  const elWinRateTrend = document.getElementById("statWinRateTrend");
  const elTotalTrades = document.getElementById("statTotalTrades");
  const elTotalProfit = document.getElementById("statTotalProfit");

  const elTradesTrend = document.getElementById("statTradesTrend");
  const elProfitTrend = document.getElementById("statProfitTrend");

  if (elWinRate) elWinRate.textContent = `${(stats.winRate * 100).toFixed(1)}%`;
  if (elWinRateTrend) elWinRateTrend.textContent = `Wins: ${stats.wins} • Losses: ${stats.losses}`;

  if (elTotalTrades) elTotalTrades.textContent = String(stats.totalTrades);
  if (elTradesTrend) elTradesTrend.textContent = stats.totalTrades ? `Avg/trade: ${fmtCurrency(stats.avgProfit)}` : "Add trades in Journal";

  if (elTotalProfit) elTotalProfit.textContent = fmtCurrency(stats.totalProfit);
  if (elProfitTrend) elProfitTrend.textContent = stats.totalTrades ? `Net P/L (${fmtCurrency(stats.totalProfit)})` : "—";

  const list = document.getElementById("recentTrades");
  if (!list) return;

  list.innerHTML = "";
  const recent = trades.slice(0, 12);
  if (!recent.length){
    list.innerHTML = `<div class="note">No trades yet. Add one in <b>Journal</b>.</div>`;
    return;
  }
  list.innerHTML = recent.map(buildTradeCard).join("");
}

document.addEventListener("DOMContentLoaded", hydrate);

