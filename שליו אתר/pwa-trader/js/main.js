import { loadTrades } from "./storage.js";

function fmtCurrency(value, currency="USD"){
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  return new Intl.NumberFormat(undefined, { style:"currency", currency, maximumFractionDigits: 2 }).format(n);
}

function fmtPercent(value){
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  return new Intl.NumberFormat(undefined, { style:"percent", maximumFractionDigits: 1 }).format(n);
}

function setActiveNav(){
  const links = Array.from(document.querySelectorAll("[data-nav-link]"));
  const file = location.pathname.split("/").pop() || "index.html";
  for (const a of links){
    const href = (a.getAttribute("href") || "").split("/").pop();
    if (href === file) a.classList.add("active");
    else a.classList.remove("active");
  }
}

function wireInstallChip(){
  const chip = document.querySelector("[data-install-chip]");
  if (!chip) return;

  // Simple hint when service worker is ready.
  chip.innerHTML = `Offline-ready <b>✓</b>`;
}

async function registerServiceWorker(){
  if (!("serviceWorker" in navigator)) return;
  try{
    await navigator.serviceWorker.register("./sw.js");
  }catch(e){
    // Don't block the app if SW fails (e.g., file://).
    console.warn("Service worker registration failed:", e);
  }
}

async function hydrateDashboardHeader(){
  const el = document.querySelector("[data-dashboard-summary]");
  if (!el) return;
  const trades = loadTrades();
  const totalProfit = trades.reduce((sum,t)=> sum + (Number(t.pnl) || 0), 0);
  const wins = trades.filter(t => Number(t.pnl) > 0).length;
  const winRate = trades.length ? wins / trades.length : 0;
  el.innerHTML = `
    <span class="chip"><span class="muted">Win rate:</span> <b>${(winRate*100).toFixed(1)}%</b></span>
    <span class="chip"><span class="muted">Total profit:</span> <b>${fmtCurrency(totalProfit)}</b></span>
  `;
}

document.addEventListener("DOMContentLoaded", () => {
  setActiveNav();
  wireInstallChip();
  hydrateDashboardHeader();
});

registerServiceWorker();

export { fmtCurrency, fmtPercent };

